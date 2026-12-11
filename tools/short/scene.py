#!/usr/bin/env python3
"""Measure where the singer is in the footage, so the lyric can stay off the face and out of the Shorts buttons.

    python tools/short/scene.py proxy.mp4 [--mask matte_small.mp4] -o scene.json [--fps 4] [--sheet sheet.jpg]

Runs on a small copy of the footage (any size; a 540x960 proxy is plenty) on the CPU.
  * person: the grey matte of the short_prep job (--mask; RT-DETR v2 + SAM 2.1 on the PC, follows the singer from
    behind too). Without --mask, MediaPipe's selfie_multiclass_256x256 segmenter is used, which only works on people
    facing the camera in good light (it missed most of a dark back view, 2026-12-11).
  * face: MediaPipe blaze_face_short_range (Apache-2.0) for frontal faces (boxes, eye points); with a matte, the top of
    each person's mask (the head) counts as face too, so a back view keeps the lyric off the head as well.
The .tflite files are downloaded once from storage.googleapis.com/mediapipe-models into --models (default
~/.cache/mv-short/models).

Output scene.json, all coordinates as fractions of the frame (0..1):
  {"fps", "duration", "w", "h", "grid": [gw, gh],
   "samples": [{"t", "person": [x0, y0, x1, y1] | null, "face": [x0, y0, x1, y1] | null, "eyes": [[x, y], ...]}],
   "heat": {"person": gh x gw, "face": gh x gw, "luma": gh x gw, "busy": gh x gw}   (means over the whole clip)
   "windows": [{"t0", "t1", "person", "face", "luma"} per 1 s]  (grids per second, for planning cut by cut)}
"""
import argparse, json, os, sys, urllib.request

import numpy as np

MODELS = {
    'seg': 'image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
    'face': 'face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite',
}
BASE = 'https://storage.googleapis.com/mediapipe-models/'


def model(path_dir, key):
    os.makedirs(path_dir, exist_ok=True)
    p = os.path.join(path_dir, os.path.basename(MODELS[key]))
    if not os.path.exists(p):
        urllib.request.urlretrieve(BASE + MODELS[key], p + '.part')
        os.replace(p + '.part', p)
    return p


def bbox(mask, thr=0.5):
    ys, xs = np.nonzero(mask > thr)
    if len(xs) < 20:
        return None
    h, w = mask.shape
    return [round(float(np.percentile(xs, 1)) / w, 4), round(float(np.percentile(ys, 1)) / h, 4),
            round(float(np.percentile(xs, 99)) / w, 4), round(float(np.percentile(ys, 99)) / h, 4)]


def head_of(person, frac=0.16):
    """the head of every person in a matte: the top part of each blob (frac of the frame height at most, and at most
    a third of the blob), widened a little"""
    import cv2
    h, w = person.shape
    m = (person > 0.5).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    out = np.zeros_like(person)
    for k in range(1, n):
        x, y, bw, bh, area = stats[k]
        if area < 0.01 * h * w:
            continue
        hh = int(min(frac * h, bh / 3))
        rows = lab[y:y + hh] == k
        cols = np.nonzero(rows.any(0))[0]
        if len(cols) == 0:
            continue
        x0, x1 = max(0, cols.min() - int(0.03 * w)), min(w, cols.max() + int(0.03 * w))
        out[max(0, y - int(0.02 * h)):y + hh, x0:x1] = 1.0
    return out


def pool(a, gw, gh):
    h, w = a.shape
    ys = np.linspace(0, h, gh + 1).astype(int)
    xs = np.linspace(0, w, gw + 1).astype(int)
    return np.array([[a[ys[j]:ys[j + 1], xs[i]:xs[i + 1]].mean() for i in range(gw)] for j in range(gh)], dtype=np.float32)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video')
    ap.add_argument('-o', '--out', required=True)
    ap.add_argument('--fps', type=float, default=4.0)
    ap.add_argument('--grid', default='18x32', help='cells across x down (default 18x32: 60 px cells at 1080x1920)')
    ap.add_argument('--models', default=os.path.expanduser('~/.cache/mv-short/models'))
    ap.add_argument('--mask', help='grey person matte video of the same footage (matte_small.mp4 of short_prep)')
    ap.add_argument('--sheet', help='write a contact sheet of the measured frames (jpg)')
    a = ap.parse_args()

    import cv2
    import mediapipe as mp
    from mediapipe.tasks.python import vision, BaseOptions

    seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
        base_options=BaseOptions(model_asset_path=model(a.models, 'seg')), output_category_mask=False,
        output_confidence_masks=True))
    fd = vision.FaceDetector.create_from_options(vision.FaceDetectorOptions(
        base_options=BaseOptions(model_asset_path=model(a.models, 'face')), min_detection_confidence=0.55))

    mcap = cv2.VideoCapture(a.mask) if a.mask else None
    cap = cv2.VideoCapture(a.video)
    vfps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    W, H = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    gw, gh = (int(x) for x in a.grid.split('x'))
    step = max(1, int(round(vfps / a.fps)))
    samples, grids, thumbs = [], [], []
    fi = 0
    while True:
        ok = cap.grab()
        mok = mcap.grab() if mcap is not None else True
        if not ok:
            break
        if fi % step == 0:
            ok, fr = cap.retrieve()
            if not ok:
                break
            sm = cv2.resize(fr, (360, int(360 * H / W))) if W > 360 else fr
            rgb = cv2.cvtColor(sm, cv2.COLOR_BGR2RGB)
            img = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
            if mcap is not None:
                mo, mf = mcap.retrieve() if mok else (False, None)
                person = (cv2.resize(cv2.cvtColor(mf, cv2.COLOR_BGR2GRAY), (sm.shape[1], sm.shape[0])).astype(np.float32) / 255.0
                          if mo else np.zeros(sm.shape[:2], np.float32))
                face = head_of(person)
            else:
                cm = seg.segment(img).confidence_masks         # 0 bg, 1 hair, 2 body skin, 3 face skin, 4 clothes, 5 other
                cms = [np.squeeze(m.numpy_view()).astype(np.float32) for m in cm]
                person = 1.0 - cms[0]
                face = cms[3] + 0.5 * cms[1] * (cms[3] > 0.05)
            det = fd.detect(img).detections
            if mcap is not None and det:      # with a matte, a face must sit on a person (drops faces on posters, screens)
                h2, w2 = rgb.shape[:2]
                keep = []
                for d in det:
                    b = d.bounding_box
                    cx, cy = int(b.origin_x + b.width / 2), int(b.origin_y + b.height / 2)
                    if 0 <= cy < h2 and 0 <= cx < w2 and person[min(cy, person.shape[0] - 1), min(cx, person.shape[1] - 1)] > 0.5:
                        keep.append(d)
                det = keep
            fb, eyes = None, []
            if det:
                d = max(det, key=lambda d: d.bounding_box.width * d.bounding_box.height)
                b = d.bounding_box
                h2, w2 = rgb.shape[:2]
                fb = [round(b.origin_x / w2, 4), round(b.origin_y / h2, 4), round((b.origin_x + b.width) / w2, 4),
                      round((b.origin_y + b.height) / h2, 4)]
                eyes = [[round(k.x, 4), round(k.y, 4)] for k in d.keypoints[:2]]
                fm = np.zeros_like(face)
                x0, y0, x1, y1 = (int(fb[0] * w2), int(fb[1] * h2), int(fb[2] * w2), int(fb[3] * h2))
                fm[max(0, y0):y1, max(0, x0):x1] = 1.0
                face = np.maximum(face, fm)
            gray = cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
            edges = cv2.Canny(cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY), 60, 160).astype(np.float32) / 255.0
            t = fi / vfps
            fbox = bbox(face, 0.5) if fb is None else fb
            samples.append({'t': round(t, 3), 'person': bbox(person), 'face': fbox, 'eyes': eyes})
            grids.append((t, pool(person, gw, gh), pool(np.clip(face, 0, 1), gw, gh), pool(gray, gw, gh), pool(edges, gw, gh)))
            if a.sheet:
                th = cv2.resize(sm, (120, int(120 * H / W)))
                ov = th.copy()
                pm = cv2.resize((person > 0.5).astype(np.uint8) * 255, (th.shape[1], th.shape[0]))
                ov[pm > 0] = (0.5 * ov[pm > 0] + [0, 90, 0]).astype(np.uint8)
                if fbox:
                    cv2.rectangle(ov, (int(fbox[0] * th.shape[1]), int(fbox[1] * th.shape[0])),
                                  (int(fbox[2] * th.shape[1]), int(fbox[3] * th.shape[0])), (0, 0, 255), 1)
                thumbs.append(ov)
        fi += 1
    cap.release()
    if mcap is not None:
        mcap.release()
    seg.close()
    fd.close()
    dur = fi / vfps
    P = np.stack([g[1] for g in grids]); F = np.stack([g[2] for g in grids])
    Lm = np.stack([g[3] for g in grids]); B = np.stack([g[4] for g in grids])
    ts = np.array([g[0] for g in grids])
    windows = []
    for s in range(int(np.ceil(dur))):
        m = (ts >= s) & (ts < s + 1)
        if not m.any():
            continue
        windows.append({'t0': s, 't1': min(dur, s + 1), 'person': np.round(P[m].max(0), 3).tolist(),
                        'face': np.round(F[m].max(0), 3).tolist(), 'luma': np.round(Lm[m].mean(0), 3).tolist()})
    res = {'video': os.path.basename(a.video), 'fps': vfps, 'duration': round(dur, 3), 'w': W, 'h': H, 'grid': [gw, gh],
           'samples': samples,
           'heat': {'person': np.round(P.mean(0), 3).tolist(), 'face': np.round(F.max(0), 3).tolist(),
                    'luma': np.round(Lm.mean(0), 3).tolist(), 'busy': np.round(B.mean(0), 3).tolist()},
           'windows': windows}
    json.dump(res, open(a.out, 'w'), indent=0)
    faces = sum(1 for s in samples if s['face'])
    print(f"{len(samples)} frames measured ({a.fps}/s), person in {sum(1 for s in samples if s['person'])}, face in {faces} -> {a.out}")
    if a.sheet and thumbs:
        cols = 12
        rows = int(np.ceil(len(thumbs) / cols))
        th_h, th_w = thumbs[0].shape[:2]
        sheet = np.zeros((rows * th_h, cols * th_w, 3), np.uint8)
        for k, im in enumerate(thumbs):
            r, c = divmod(k, cols)
            sheet[r * th_h:(r + 1) * th_h, c * th_w:(c + 1) * th_w] = im[:th_h, :th_w]
        cv2.imwrite(a.sheet, sheet, [cv2.IMWRITE_JPEG_QUALITY, 80])


if __name__ == '__main__':
    sys.exit(main())
