#!/usr/bin/env python3
"""ab_compare.py - put a reference clip and our rebuild side by side (or stacked), same timing, for replication checks.

    python3 ab_compare.py REF.mp4 OURS.mp4 OUT.mp4 --ref-start 56.25 --dur 4.625 [--ours-start 0] [--stack v] [--w 960]
    python3 ab_compare.py REF.mp4 OURS.mp4 SHEET.jpg --ref-start 56.25 --dur 4.625 --sheet 12   (frame pairs as a contact sheet)

Both are scaled to the same width, labelled "REF" / "OURS" with the reference time, audio from the reference.
The sheet mode takes N evenly spaced frame pairs (or --times) so a still review can be read without playing video.
"""
import argparse, os, subprocess, tempfile


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ref"); ap.add_argument("ours"); ap.add_argument("out")
    ap.add_argument("--ref-start", type=float, required=True); ap.add_argument("--dur", type=float, required=True)
    ap.add_argument("--ours-start", type=float, default=0.0); ap.add_argument("--stack", default="h")
    ap.add_argument("--w", type=int, default=960); ap.add_argument("--fps", type=float, default=24)
    ap.add_argument("--sheet", type=int, default=0); ap.add_argument("--times", default="")
    a = ap.parse_args()
    h = a.w * 9 // 16
    if a.sheet or a.times:
        from PIL import Image, ImageDraw
        ts = [float(t) for t in a.times.split(",")] if a.times else [a.ref_start + a.dur * (i + 0.5) / a.sheet for i in range(a.sheet)]
        tmp = tempfile.mkdtemp()
        rows = []
        for i, t in enumerate(ts):
            pr, po = os.path.join(tmp, f"r{i}.png"), os.path.join(tmp, f"o{i}.png")
            run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.4f}", "-i", a.ref, "-frames:v", "1", "-vf", f"scale={a.w}:{h}", pr])
            run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t - a.ref_start + a.ours_start:.4f}", "-i", a.ours, "-frames:v", "1",
                 "-vf", f"scale={a.w}:{h}", po])
            row = Image.new("RGB", (a.w * 2 + 6, h + 22), (30, 30, 30))
            row.paste(Image.open(pr).convert("RGB"), (0, 22)); row.paste(Image.open(po).convert("RGB"), (a.w + 6, 22))
            d = ImageDraw.Draw(row)
            d.text((4, 4), f"REF {t:.3f}s", fill=(255, 255, 0)); d.text((a.w + 10, 4), "OURS", fill=(0, 255, 255))
            rows.append(row)
        sheet = Image.new("RGB", (rows[0].width, sum(r.height for r in rows)))
        y = 0
        for r in rows:
            sheet.paste(r, (0, y)); y += r.height
        sheet.save(a.out, quality=88)
        return
    lay = "hstack=inputs=2" if a.stack == "h" else "vstack=inputs=2"
    fc = (f"[0:v]fps={a.fps},scale={a.w}:{h},drawtext=text='REF':x=8:y=8:fontcolor=yellow:fontsize=22[r];"
          f"[1:v]fps={a.fps},scale={a.w}:{h},drawtext=text='OURS':x=8:y=8:fontcolor=cyan:fontsize=22[o];[r][o]{lay}[v]")
    run(["ffmpeg", "-y", "-v", "error", "-ss", str(a.ref_start), "-t", str(a.dur), "-i", a.ref,
         "-ss", str(a.ours_start), "-t", str(a.dur), "-i", a.ours, "-filter_complex", fc, "-map", "[v]", "-map", "0:a?",
         "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", a.out])


if __name__ == "__main__":
    main()
