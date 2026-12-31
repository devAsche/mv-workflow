"""画面がブラウン管のガラスのように割れて、手前へ飛び散る（1曲で1回だけ使う）。黒地の mp4。
当たりの時刻ごとに ひび→次のひび→全部飛ぶ の3段。破片は中心からの放射＋円のひびで割る（本物のガラスの割れ方）。
usage: from glass_shatter import shatter; shatter(out.mp4, picture, t0, t1, cracks=[t,...], burst=t, center=(x, y))"""
import math, os, subprocess
import cv2
import numpy as np

W, H, FPS = 1920, 1080, 24


class Out:
    def __init__(self, path, w, h, crf=14):
        self.p = path
        self.f = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", str(crf), "-preset", "medium",
                                   "-pix_fmt", "yuv420p", path], stdin=subprocess.PIPE)

    def close(self): self.f.stdin.close(); self.f.wait(); return self.p


def cover(p):
    a = cv2.imdecode(np.fromfile(p, np.uint8), 1); h, w = a.shape[:2]; s = max(W / w, H / h); a = cv2.resize(a, (math.ceil(w * s), math.ceil(h * s)), interpolation=cv2.INTER_AREA); y, x = (a.shape[0] - H) // 2, (a.shape[1] - W) // 2
    return a[y:y + H, x:x + W]


def shards(center, seed=5, rays=19):
    """polygons between jittered rays and rings"""
    r = np.random.default_rng(seed); an = np.sort(np.linspace(0, 2 * np.pi, rays, endpoint=False) + r.uniform(-.15, .15, rays)); rad = [0, 70, 190, 430, 860, 1500, 2500]; P = []
    J = np.array([[q * r.uniform(.62, 1.38) if 0 < i < len(rad) - 1 else q for i, q in enumerate(rad)] for _ in range(rays)])
    for k in range(rays):
        k2 = (k + 1) % rays
        for i in range(len(rad) - 1):
            q = [(an[k], J[k, i]), (an[k], J[k, i + 1]), (an[k2], J[k2, i + 1]), (an[k2], J[k2, i])]
            p = np.array([[center[0] + d * math.cos(a), center[1] + d * math.sin(a)] for a, d in q]); P += [(p[[0, 1, 2]], i), (p[[0, 2, 3]], i)] if (r.random() < .5 and i > 1) else [(p, i)]
    return [(p, i) for p, i in P if p[:, 0].max() > 0 and p[:, 0].min() < W and p[:, 1].max() > 0 and p[:, 1].min() < H]


def shatter(name, pic, t0, t1, cracks, burst, center=(1000, 520), seed=5, behind=None, crf=14, sub=9):
    img = cover(pic).astype(np.float32) if isinstance(pic, str) else pic.astype(np.float32); bg = cover(behind).astype(np.float32) if behind else np.zeros_like(img); S = shards(center, seed); r = np.random.default_rng(seed + 1)
    st = []
    for p, i in S:
        c = p.mean(0); d = (c - center) / (np.linalg.norm(c - center) + 1); v = r.uniform(.7, 1.35)
        st.append(dict(p=p, c=c, d=d, i=i, vz=v * (1.55 if i < 3 else 1.05), vx=d * r.uniform(300, 900) * v, rot=r.uniform(-1, 1, 3) * np.array([5, 5, 3]), delay=i * .012 + r.uniform(0, .03), lit=r.uniform(.75, 1.35)))
    st.sort(key=lambda s: s["vz"]); o = Out(name, W, H, crf); line = np.zeros((H, W), np.float32); lv = []
    for n, tc in enumerate(cracks):          # each hit draws the cracks further out
        m = np.zeros((H, W), np.float32); lim = [2, 3, 4][min(n, 2)] if n < len(cracks) - 1 else 9; q = np.random.default_rng(seed + 9)
        for p, i in S:
            keep = q.random(4); k = len(p)
            for e in range(k):                    # radial edges mostly, ring edges only here and there; each crack thins out along its way
                a, b = p[e], p[(e + 1) % k]; rad = abs(np.linalg.norm(a - center) - np.linalg.norm(b - center)) > .45 * np.linalg.norm(a - b)
                if i < lim and keep[e] < (.62 if rad else .30): mid = (a + b) / 2 + q.normal(0, .045, 2) * np.linalg.norm(a - b); cv2.polylines(m, [np.round(np.array([a, mid, b]) * 8).astype(np.int32)], False, float(q.uniform(.45, 1)), 2 if i < 2 and q.random() < .5 else 1, cv2.LINE_AA, 3)
        lv.append((tc, m))

    def draw(t):
        f = bg.copy() if t >= burst else img.copy()
        if t < burst:
            cur = [m for tc, m in lv if t >= tc - 1e-6]
            if cur:
                m = cur[-1]; sh = cv2.GaussianBlur(m, (0, 0), 1.2); off = np.roll(img, (3 * len(cur), -4 * len(cur)), (0, 1)); f = f * (1 - .35 * sh[..., None]) + off * .35 * sh[..., None]; f = f * (1 - m[..., None] * .2) + 255 * m[..., None] * .85
            return f
        for s in st:
            u = t - burst - s["delay"]
            if u < 0: u = 0
            z = 1 / max(.12, 1 - s["vz"] * (u * .55 + u * u * 1.2)); q = s["p"] - s["c"]; ax, ay, az = s["rot"] * (u * 1.0 + u * u * 1.5); R = cv2.Rodrigues(np.array([ax, ay, az * .6]))[0]
            P3 = np.c_[q, np.zeros(len(q))] @ R.T; k = 1100 / (1100 + P3[:, 2] / 1.0); pr = np.stack([W / 2 + ((s["c"][0] + s["vx"][0] * u + P3[:, 0] * k) - W / 2) * z, H / 2 + ((s["c"][1] + s["vx"][1] * u + 420 * u * u + P3[:, 1] * k) - H / 2) * z], 1)
            if z > 7.5 or pr[:, 0].max() < 0 or pr[:, 0].min() > W or pr[:, 1].max() < 0 or pr[:, 1].min() > H: continue
            M = cv2.getAffineTransform(s["p"][:3].astype(np.float32), pr[:3].astype(np.float32)); x0, y0 = np.maximum(pr.min(0).astype(int) - 2, 0); x1, y1 = np.minimum(pr.max(0).astype(int) + 3, [W, H])
            if x1 - x0 < 2 or y1 - y0 < 2: continue
            M2 = M.copy(); M2[:, 2] -= [x0, y0]; pt = cv2.warpAffine(img, M2, (int(x1 - x0), int(y1 - y0)), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); mk = np.zeros((y1 - y0, x1 - x0), np.float32); g = np.round((pr - [x0, y0]) * 8).astype(np.int32); cv2.fillPoly(mk, [g], 1.0, cv2.LINE_AA, 3)
            glint = max(0, R[2, 2] * .6 + .4 * math.sin(ax * 3)) if u > 0 else 0; lit = 1 + (s["lit"] - 1 + .7 * max(0, glint - .75) * 2) * min(1, u * 8); pt = np.clip(pt * lit, 0, 255); e = np.zeros_like(mk); cv2.polylines(e, [g], True, 1.0, 2, cv2.LINE_AA, 3); f[y0:y1, x0:x1] = f[y0:y1, x0:x1] * (1 - mk[..., None]) + pt * mk[..., None]; f[y0:y1, x0:x1] = f[y0:y1, x0:x1] * (1 - e[..., None] * .5) + np.array([255, 240, 244]) * e[..., None] * .5
        return f
    for i in range(int(round((t1 - t0) * FPS))):
        t = t0 + i / FPS; k = sub if t >= burst else 1; f = sum(draw(t + j / FPS / k * .6) for j in range(k)) / k; o.f.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
    return o.close()


def grid_clip(name, t0, t1, pics, steps=((0, 1), (.42, 2), (.79, 4), (1.16, 8))):
    """同じ絵が拍ごとに 1→4→16→64 枚に増える（退屈な日常）。最後のコマを <name>_last.png に残す"""
    a = [cover(p).astype(np.float32) for p in pics]; a = [(.35 * x + .65 * x.mean(2, keepdims=True)) * .92 for x in a]; o = Out(name, W, H, 14); big = {}
    for n in (1, 2, 4, 8):
        g = np.zeros((H, W, 3), np.float32); cw, ch = W / n, H / n
        for r in range(n):
            for c in range(n):
                p = a[0]; x0, x1, y0, y1 = round(c * cw), round((c + 1) * cw), round(r * ch), round((r + 1) * ch); m = 3 if n > 1 else 0; t = cv2.resize(p, (x1 - x0 - m, y1 - y0 - m), interpolation=cv2.INTER_AREA); g[y0:y0 + t.shape[0], x0:x0 + t.shape[1]] = t
        big[n] = g
    f = None
    for i in range(int(round((t1 - t0) * FPS))):
        t = i / FPS; n = [k for s, k in steps if t >= s - 1e-6][-1]; z = 1.0 + .035 * t; M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, z); f = cv2.warpAffine(big[n], M, (W, H)); o.f.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
    cv2.imencode(".png", np.clip(f, 0, 255).astype(np.uint8))[1].tofile(os.path.join(N.PARTS, name + "_last.png")); return o.close()


if __name__ == "__main__":
    import sys
    print(shatter(sys.argv[2], sys.argv[1], 0.0, 1.5, [0.05, 0.3, 0.4], 0.7))
