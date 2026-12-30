"""Summarize a reference MV: beats (librosa), shot lengths in beats, cut-on-beat rate, cuts per 15s, camera stats, shot sheet.
usage: python -I summarize.py <video> <outdir>   (expects <outdir>/deep.json from deep.py)
"""
import sys, os, json, subprocess, math
import numpy as np, cv2, librosa
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
D = json.load(open(os.path.join(out, "deep.json")))
fps, n = D["fps"], D["n"]; cuts = D["cuts"]; rows = D["rows"]
wav = os.path.join(out, "audio.wav")
if not os.path.exists(wav):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "22050", wav], check=True)
y, sr = librosa.load(wav, sr=22050)
tempo, bf = librosa.beat.beat_track(y=y, sr=sr)
beats = librosa.frames_to_time(bf, sr=sr)
tempo = float(np.atleast_1d(tempo)[0])
bp = 60.0 / tempo if tempo > 0 else 0.5
ct = np.array([c / fps for c in cuts])
bounds = [0.0] + list(ct) + [n / fps]
shots = np.diff(bounds)
sb = shots / bp
# cut-on-beat: within 2 frames of a beat (or half-beat)
half = np.sort(np.concatenate([beats, beats[:-1] + np.diff(beats) / 2])) if len(beats) > 1 else beats
def near(t, arr, tol):
    return len(arr) and np.min(np.abs(arr - t)) <= tol
tol = 2.0 / fps
on_beat = float(np.mean([near(t, beats, tol) for t in ct])) if len(ct) else 0
on_half = float(np.mean([near(t, half, tol) for t in ct])) if len(ct) else 0
dur = n / fps
per15 = np.histogram(ct, bins=np.arange(0, dur + 15, 15))[0].tolist()
# camera per second
sc = [r.get("scale", 1) for r in rows]; rot = [abs(r.get("rot", 0)) for r in rows]
tx = [math.hypot(r.get("tx", 0), r.get("ty", 0)) for r in rows]
cutset = set(cuts)
ok = [i for i, r in enumerate(rows) if "scale" in r and i not in cutset and r.get("inl", 0) > 0.5]
zps = np.array([abs(math.log(rows[i]["scale"])) * fps * 100 for i in ok])
rps = np.array([abs(rows[i]["rot"]) * fps for i in ok]); tps = np.array([math.hypot(rows[i]["tx"], rows[i]["ty"]) * fps for i in ok])
static = float(np.mean((zps < 0.2) & (rps < 0.1) & (tps < 3))) if len(ok) else float('nan')
Y = np.array([r["Y"] for r in rows]); S = np.array([r["S"] for r in rows])
summ = {
    "video": src, "dur": round(dur, 2), "fps": fps, "tempo": round(tempo, 1), "cuts": len(cuts),
    "mean_shot_s": round(float(shots.mean()), 2), "median_shot_beats": round(float(np.median(sb)), 2),
    "share_le1beat": round(float(np.mean(sb <= 1.1)), 2), "share_ge8beats": round(float(np.mean(sb >= 7.9)), 2),
    "cut_on_beat": round(on_beat, 2), "cut_on_halfbeat": round(on_half, 2),
    "cuts_per_15s": per15, "flashes": len(D["flashes"]),
    "camera_static_share": round(static, 2),
    "zoom_pct_per_s_p50_p90": [round(float(np.percentile(zps, q)), 2) for q in (50, 90)] if len(zps) else None,
    "rot_deg_per_s_p50_p90": [round(float(np.percentile(rps, q)), 2) for q in (50, 90)] if len(rps) else None,
    "pan_px_per_s_p50_p90": [round(float(np.percentile(tps, q)), 1) for q in (50, 90)] if len(tps) else None,
    "luma_mean": round(float(Y.mean()), 1), "sat_mean": round(float(S.mean()), 2),
    "luma_per10s": [round(float(Y[int(a*fps):int((a+10)*fps)].mean()), 0) for a in range(0, int(dur), 10)],
    "sat_per10s": [round(float(S[int(a*fps):int((a+10)*fps)].mean()), 2) for a in range(0, int(dur), 10)],
}
json.dump(summ, open(os.path.join(out, "summary.json"), "w"), ensure_ascii=False, indent=1)
json.dump({"tempo": tempo, "beats": [round(float(b), 3) for b in beats]}, open(os.path.join(out, "beats.json"), "w"))
# shot sheet: one thumb per shot (at 40% into the shot), label start time & beats
def _jpfont(size):
    # Linux (cloud) first, then the fonts every Windows 11 PC has
    for p in ("/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf", "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", "C:/Windows/Fonts/YuGothM.ttc", "C:/Windows/Fonts/meiryo.ttc", "C:/Windows/Fonts/msgothic.ttc"):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()
F = _jpfont(15)
cap = cv2.VideoCapture(src)
tw, cols, per = 288, 6, 42
thumbs = []
for k in range(len(shots)):
    t = bounds[k] + shots[k] * 0.4
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(t * fps))
    ok2, f = cap.read()
    if not ok2: continue
    th = int(f.shape[0] * tw / f.shape[1])
    im = Image.fromarray(cv2.cvtColor(cv2.resize(f, (tw, th), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB))
    d = ImageDraw.Draw(im); lab = f"#{k} {bounds[k]:.2f}s {sb[k]:.1f}b"
    d.rectangle((0, 0, 140, 17), fill=(0, 0, 0)); d.text((3, 1), lab, font=F, fill=(255, 255, 0))
    thumbs.append(im)
th = thumbs[0].height
for s in range(0, len(thumbs), per):
    ch = thumbs[s:s + per]; rr = (len(ch) + cols - 1) // cols
    sh = Image.new("RGB", (cols * (tw + 4), rr * (th + 4)), (40, 40, 40))
    for j, im in enumerate(ch): sh.paste(im, ((j % cols) * (tw + 4), (j // cols) * (th + 4)))
    sh.save(os.path.join(out, f"shots_{s//per:02d}.jpg"), quality=82)
print(json.dumps(summ, ensure_ascii=False))
