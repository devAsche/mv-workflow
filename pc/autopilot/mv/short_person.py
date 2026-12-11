# Person matte for a live-action short, run inside venv-mv by the short_prep job (mv_short.py).
#
# 1. RT-DETR v2 (PekingU/rtdetr_v2_r50vd, Apache-2.0) finds the people at the start of every chunk of the footage.
# 2. SAM 2.1 (facebook/sam2.1-hiera-large, Apache-2.0) follows each of them through the chunk, frame by frame
#    (transformers Sam2VideoModel). Chunks keep the memory small: the frames of one chunk only.
# 3. Every frame's soft masks (all people together) are written as a grey matte video at full size (white = person),
#    and a small copy for planning in the cloud.
#
# Output in --outdir:
#   matte.mp4        full size, 8-bit grey in yuv420p h264 (crf 12), same frame count and rate as the footage
#   matte_small.mp4  270 px wide copy (for tools/short/scene.py --mask)
#   person.json      per frame: people found (boxes at chunk starts), mask area and box per frame, timings
import argparse, json, os, subprocess, sys, time

os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

import numpy as np

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def probe(path, ffprobe):
    out = subprocess.check_output([ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries",
                                   "stream=width,height,r_frame_rate,nb_frames:format=duration", "-of", "json", path])
    j = json.loads(out)
    s = j["streams"][0]
    num, den = (int(x) for x in s["r_frame_rate"].split("/"))
    return int(s["width"]), int(s["height"]), num / den, float(j["format"]["duration"])


def read_frames(path, w, h, ffmpeg, scale_w):
    """yields RGB frames (scaled to scale_w wide) one by one"""
    sh = int(round(h * scale_w / w / 2) * 2)
    p = subprocess.Popen([ffmpeg, "-v", "error", "-i", path, "-vf", f"scale={scale_w}:{sh}", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = scale_w * sh * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(sh, scale_w, 3)
    p.wait()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--cache", required=True)
    ap.add_argument("--ffmpeg", default="ffmpeg")
    ap.add_argument("--ffprobe", default="ffprobe")
    ap.add_argument("--sam", default="facebook/sam2.1-hiera-large")
    ap.add_argument("--detector", default="PekingU/rtdetr_v2_r50vd")
    ap.add_argument("--work-width", type=int, default=720, help="frames are tracked at this width")
    ap.add_argument("--chunk", type=float, default=4.0, help="seconds per tracking chunk")
    ap.add_argument("--min-score", type=float, default=0.5)
    ap.add_argument("--min-area", type=float, default=0.02, help="ignore people smaller than this part of the frame")
    ap.add_argument("--max-people", type=int, default=4)
    ap.add_argument("--device", default="auto")
    a = ap.parse_args()

    import torch
    from transformers import AutoImageProcessor, AutoModelForObjectDetection, Sam2VideoModel, Sam2VideoProcessor

    dev = a.device if a.device != "auto" else ("cuda" if torch.cuda.is_available() else "cpu")
    dt = torch.bfloat16 if dev == "cuda" else torch.float32
    log("loading", a.detector, "and", a.sam, "on", dev)
    dproc = AutoImageProcessor.from_pretrained(a.detector, cache_dir=a.cache)
    det = AutoModelForObjectDetection.from_pretrained(a.detector, cache_dir=a.cache).to(dev).eval()
    person_ids = [i for i, n in det.config.id2label.items() if str(n).lower() == "person"]
    sproc = Sam2VideoProcessor.from_pretrained(a.sam, cache_dir=a.cache)
    sam = Sam2VideoModel.from_pretrained(a.sam, cache_dir=a.cache, dtype=dt).to(dev).eval()

    W, H, fps, dur = probe(a.video, a.ffprobe)
    ww = a.work_width
    wh = int(round(H * ww / W / 2) * 2)
    os.makedirs(a.outdir, exist_ok=True)
    full = subprocess.Popen([a.ffmpeg, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{ww}x{wh}",
                             "-r", f"{fps}", "-i", "-", "-vf", f"scale={W}:{H}:flags=bicubic", "-c:v", "libx264", "-crf", "12",
                             "-pix_fmt", "yuv420p", os.path.join(a.outdir, "matte.mp4")], stdin=subprocess.PIPE)
    small = subprocess.Popen([a.ffmpeg, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{ww}x{wh}",
                              "-r", f"{fps}", "-i", "-", "-vf", "scale=270:-2", "-c:v", "libx264", "-crf", "18",
                              "-pix_fmt", "yuv420p", os.path.join(a.outdir, "matte_small.mp4")], stdin=subprocess.PIPE)

    def detect(frame):
        inp = dproc(images=frame, return_tensors="pt").to(dev)
        with torch.inference_mode():
            out = det(**inp)
        r = dproc.post_process_object_detection(out, target_sizes=[(frame.shape[0], frame.shape[1])], threshold=a.min_score)[0]
        boxes = []
        for s, l, b in zip(r["scores"].tolist(), r["labels"].tolist(), r["boxes"].tolist()):
            if l in person_ids:
                x0, y0, x1, y1 = b
                if (x1 - x0) * (y1 - y0) >= a.min_area * frame.shape[0] * frame.shape[1]:
                    boxes.append((s, [x0, y0, x1, y1]))
        boxes.sort(key=lambda x: -(x[1][2] - x[1][0]) * (x[1][3] - x[1][1]))
        return boxes[: a.max_people]

    per = []                 # per frame: area, box
    chunks = []
    step = max(1, int(round(a.chunk * fps)))
    t0 = time.time()
    buf = []
    fi = 0

    def run_chunk(frames, f0):
        boxes, k0 = detect(frames[0]), 0
        if not boxes:           # nobody at the chunk start: look a little later in the chunk (tracked from there on)
            for k in (len(frames) // 3, 2 * len(frames) // 3):
                boxes = detect(frames[k])
                if boxes:
                    k0 = k
                    break
        chunks.append({"frame": f0 + k0, "people": [[round(v, 1) for v in b] for _, b in boxes],
                       "scores": [round(s, 3) for s, _ in boxes]})
        masks = np.zeros((len(frames), wh, ww), np.float32)
        if boxes:
            sess = sproc.init_video_session(video=frames, inference_device=dev, video_storage_device="cpu",
                                            processing_device="cpu", dtype=dt)
            ids = list(range(1, len(boxes) + 1))
            sproc.add_inputs_to_inference_session(inference_session=sess, frame_idx=k0, obj_ids=ids,
                                                  input_boxes=[[b for _, b in boxes]])
            with torch.inference_mode():
                for o in sam.propagate_in_video_iterator(sess, start_frame_idx=k0):
                    m = sproc.post_process_masks([o.pred_masks], original_sizes=[[wh, ww]], binarize=False)[0]
                    m = torch.sigmoid(m.float()).amax(dim=(0, 1)) if m.ndim == 4 else torch.sigmoid(m.float()).amax(dim=0)
                    masks[o.frame_idx] = m.cpu().numpy()
        for k in range(len(frames)):
            g = (np.clip(masks[k], 0, 1) * 255).astype(np.uint8)
            full.stdin.write(g.tobytes())
            small.stdin.write(g.tobytes())
            ys, xs = np.nonzero(g > 127)
            per.append({"f": f0 + k, "area": round(float(len(xs)) / (ww * wh), 4),
                        "box": None if len(xs) < 20 else [round(xs.min() / ww, 4), round(ys.min() / wh, 4),
                                                          round(xs.max() / ww, 4), round(ys.max() / wh, 4)]})

    for fr in read_frames(a.video, W, H, a.ffmpeg, ww):
        buf.append(fr)
        if len(buf) == step:
            run_chunk(buf, fi - len(buf) + 1)
            log(f"frames up to {fi + 1}, {len(chunks[-1]['people'])} people, {time.time() - t0:.0f} s")
            buf = []
        fi += 1
    if buf:
        run_chunk(buf, fi - len(buf))
    full.stdin.close(); small.stdin.close()
    full.wait(); small.wait()
    info = {"video": os.path.basename(a.video), "w": W, "h": H, "fps": fps, "frames": fi, "work": [ww, wh],
            "sam": a.sam, "detector": a.detector, "device": dev, "seconds": round(time.time() - t0, 1),
            "chunks": chunks, "frames_info": per}
    json.dump(info, open(os.path.join(a.outdir, "person.json"), "w"), indent=0)
    log("done", fi, "frames in", info["seconds"], "s")


if __name__ == "__main__":
    sys.exit(main())
