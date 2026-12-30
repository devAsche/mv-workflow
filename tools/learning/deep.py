"""Deep measure of a reference clip: cuts, flashes, camera motion (similarity transform per frame), colour.
usage: python -I deep.py <video> <outdir>
"""
import sys, os, json, math
import numpy as np, cv2
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
CROP = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else None
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS)
W = 480
prev = None; prevpts = None; rows = []; i = 0
while True:
    ok, f = cap.read()
    if not ok: break
    if CROP:
        H0, W0 = f.shape[:2]; f = f[int(CROP[1]*H0):int(CROP[3]*H0), int(CROP[0]*W0):int(CROP[2]*W0)]
    h = int(f.shape[0] * W / f.shape[1])
    s = cv2.resize(f, (W, h), interpolation=cv2.INTER_AREA)
    g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(s, cv2.COLOR_BGR2HSV)
    r = {"i": i, "t": round(i / fps, 3), "Y": float(g.mean()), "S": float(hsv[..., 1].mean() / 255),
         "dark": float((g < 40).mean()), "bright": float((g > 215).mean())}
    # hue histogram of saturated px
    m = hsv[..., 1] > 60
    if m.mean() > 0.02:
        hh = np.bincount((hsv[..., 0][m] // 15).ravel(), minlength=12)
        r["hue"] = int(hh.argmax() * 30 + 15)  # degrees
    else:
        r["hue"] = None
    r["sat_share"] = float(m.mean())
    if prev is not None:
        a = cv2.resize(prev, (64, 36)).astype(np.int16); b = cv2.resize(g, (64, 36)).astype(np.int16)
        r["diff"] = float(np.abs(a - b).mean())
        # camera motion
        p0 = cv2.goodFeaturesToTrack(prev, 400, 0.01, 8)
        if p0 is not None and len(p0) >= 12:
            p1, st, err = cv2.calcOpticalFlowPyrLK(prev, g, p0, None, winSize=(21, 21), maxLevel=3)
            ok2 = st.ravel() == 1
            if ok2.sum() >= 12:
                M, inl = cv2.estimateAffinePartial2D(p0[ok2], p1[ok2], method=cv2.RANSAC, ransacReprojThreshold=2.0)
                if M is not None:
                    sc = math.hypot(M[0, 0], M[1, 0]); rot = math.degrees(math.atan2(M[1, 0], M[0, 0]))
                    # translation of the frame centre
                    cx, cy = W / 2, h / 2
                    nx = M[0, 0] * cx + M[0, 1] * cy + M[0, 2]; ny = M[1, 0] * cx + M[1, 1] * cy + M[1, 2]
                    r.update({"scale": sc, "rot": rot, "tx": (nx - cx) * 1920 / W, "ty": (ny - cy) * 1920 / W,
                              "inl": float(inl.mean()) if inl is not None else 0, "npts": int(ok2.sum())})
                    flow = (p1[ok2] - p0[ok2]).reshape(-1, 2)
                    r["flow_med"] = float(np.median(np.linalg.norm(flow, axis=1)) * 1920 / W)
    rows.append(r); prev = g; i += 1
n = i
D = np.array([r.get("diff", 0) for r in rows]); Y = np.array([r["Y"] for r in rows])
cuts = []
for j in range(1, n):
    w = np.median(D[max(1, j - 10):j + 10])
    if D[j] > 12 and D[j] > 3.0 * w + 4:
        if not cuts or j - cuts[-1] > 3: cuts.append(j)
flashes = [j for j in range(1, n - 1) if Y[j] - max(Y[j - 1], Y[j + 1]) > 25 or (rows[j]["bright"] > 0.6 and rows[j-1]["bright"] < 0.3)]
json.dump({"fps": fps, "n": n, "dur": n / fps, "cuts": cuts, "cut_t": [round(c / fps, 3) for c in cuts], "flashes": flashes, "rows": rows},
          open(os.path.join(out, "deep.json"), "w"))
# shot table
bounds = [0] + cuts + [n]
print(f"{src} {sys.argv[3] if CROP else ''}: {n} frames {fps:.3f}fps {n/fps:.2f}s  cuts={len(cuts)}  mean shot={n/fps/(len(cuts)+1):.2f}s")
for k in range(len(bounds) - 1):
    a, b = bounds[k], bounds[k + 1]
    seg = rows[a + 1:b]
    def med(key):
        v = [r[key] for r in seg if key in r]; return float(np.median(v)) if v else float('nan')
    def tot(key):
        v = [r[key] for r in seg if key in r]; return float(np.sum(v)) if v else float('nan')
    zs = np.prod([r["scale"] for r in seg if "scale" in r]) if seg else 1
    rotsum = tot("rot"); txs = tot("tx"); tys = tot("ty")
    print(f"  shot{k:02d} {a/fps:6.2f}-{b/fps:6.2f} ({(b-a)/fps:5.2f}s, {b-a:3d}f) Y={np.mean([r['Y'] for r in rows[a:b]]):5.1f} S={np.mean([r['S'] for r in rows[a:b]]):.2f} "
          f"zoom={zs:5.3f} rot={rotsum:+6.2f}deg pan=({txs:+7.0f},{tys:+7.0f})px@1920 flow_med={med('flow_med'):5.1f} inl={med('inl'):.2f}")
print("  flashes(frames):", flashes[:40])
