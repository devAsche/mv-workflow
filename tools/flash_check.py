"""明滅の点検: 1秒の窓の中で、画面の25%以上が「相対輝度0.1以上の上がり下がり」を3往復より多く繰り返す所を探す（WCAG 2.3.1 / ITU-R BT.1702 の一般の明滅の考え方。区画ごとの近似で、認証ではない）。
usage: python flash_check.py movie.mp4 [offset秒]"""
import subprocess, sys
import numpy as np


def run(p, off=0.0, fps=24, gw=32, gh=18, th=.10, area=.25):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", f"scale={gw}:{gh}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    a = np.frombuffer(b, np.uint8).reshape(-1, gh * gw) / 255.0; Y = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); n, m = Y.shape
    ev = np.zeros((n, m), bool); ext = Y[0].copy(); d = np.zeros(m, int)            # ev: 向きが変わる 0.1 以上の変化が成立したコマ
    for i in range(1, n):
        up, dn = (Y[i] - ext >= th) & (d <= 0), (ext - Y[i] >= th) & (d >= 0); up &= ext < .8; dn &= Y[i] < .8; h = up | dn; ev[i] = h
        d = np.where(up, 1, np.where(dn, -1, d)); ext = np.where(h, Y[i], np.where(d > 0, np.maximum(ext, Y[i]), np.where(d < 0, np.minimum(ext, Y[i]), ext)))
    c = np.cumsum(ev, 0); w = np.vstack([c[fps:] - c[:-fps]]) if n > fps else c[-1:]
    fl = w / 2.0; frac = (fl > 3).mean(1); med = np.percentile(fl, 75, axis=1); bad = np.where(frac >= area)[0]; out = []
    for i in bad:
        if out and i - out[-1][1] <= 3: out[-1][1] = i; out[-1][2] = max(out[-1][2], frac[i]); out[-1][3] = max(out[-1][3], med[i])
        else: out.append([i, i, frac[i], med[i]])
    print(p.replace("\\", "/").split("/")[-1], "最大の往復/秒（画面の1/4以上）", round(float(med.max()), 1), "" if out else "OK")
    for s, e, f, m_ in out: print(f"   {off + s / fps:.2f}〜{off + e / fps + 1:.2f} 秒  面積 {f:.0%}  往復 {m_:.1f}/秒")
    return out


if __name__ == "__main__": run(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0.0)
