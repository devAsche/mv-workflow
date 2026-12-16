"""noise_frames.py - radio / analogue-TV noise frames (PNG, RGBA) for cut transitions, drawn on the cloud.

Made for 脳内777 (2026-12-16: "ギターの瞬間はラジオノイズをトランジションに"), song-neutral. Three kinds:
  full   the whole frame is static (grey snow with horizontal smear and a few bright scan lines)
  bands  horizontal bands of static with clear gaps between them (the picture shows through), band heights random
  roll   a thin bright roll bar plus faint snow, for the frame after a cut
Each frame is drawn at half size (static is chunky anyway); AE scales it 200 % (image tr.scale is absolute).
A tint colour can be given (the MV is black / red / white with gold), so the snow is not plain grey.

usage: python3 noise_frames.py OUTDIR --n 8 --tint "#ff2a3a" --seed 7
"""
import argparse, os

import numpy as np
from PIL import Image

W, H = 960, 540


def _snow(rng, h, w, smear=6):
    """grainy static with a horizontal smear (analogue snow is stretched along the scan line)."""
    a = rng.random((h, w // smear + 1)).astype(np.float32)
    a = np.repeat(a, smear, axis=1)[:, :w]
    fine = rng.random((h, w)).astype(np.float32)
    return np.clip(0.6 * a + 0.4 * fine, 0, 1)


def _lines(rng, img, alpha, n=6):
    for _ in range(n):
        y = rng.integers(0, H)
        t = rng.integers(1, 3)
        img[y:y + t] = 1.0
        alpha[y:y + t] = 1.0


def frame(kind, rng, tint=(1.0, 0.16, 0.23), tint_amt=0.35):
    if kind == "full":
        v = _snow(rng, H, W)
        al = np.full((H, W), 0.92, np.float32)
        _lines(rng, v, al, 8)
    elif kind == "bands":
        v = _snow(rng, H, W)
        al = np.zeros((H, W), np.float32)
        y = 0
        while y < H:
            h = int(rng.integers(6, 70))
            if rng.random() < 0.5:
                al[y:y + h] = rng.uniform(0.55, 0.95)
                shift = int(rng.integers(-60, 60))
                v[y:y + h] = np.roll(v[y:y + h], shift, axis=1)
            y += h + int(rng.integers(4, 60))
        _lines(rng, v, al, 4)
    else:                                                          # roll
        v = _snow(rng, H, W) * 0.6
        al = np.full((H, W), 0.18, np.float32)
        y = int(rng.integers(0, H - 40))
        h = int(rng.integers(14, 40))
        prof = np.sin(np.linspace(0, np.pi, h))[:, None]
        v[y:y + h] = np.clip(v[y:y + h] + 0.7 * prof, 0, 1)
        al[y:y + h] = np.clip(0.18 + 0.7 * prof, 0, 1)
    t = np.array(tint, np.float32)[None, None, :]
    rgb = v[:, :, None] * ((1 - tint_amt) + tint_amt * t)
    out = np.dstack([np.clip(rgb * 255, 0, 255).astype(np.uint8), (al * 255).astype(np.uint8)])
    return Image.fromarray(out, "RGBA")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("outdir")
    ap.add_argument("--n", type=int, default=6, help="frames of each kind")
    ap.add_argument("--tint", default="#ff2a3a")
    ap.add_argument("--amt", type=float, default=0.35)
    ap.add_argument("--seed", type=int, default=7)
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    rng = np.random.default_rng(a.seed)
    h = a.tint.lstrip("#")
    tint = tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    for kind in ("full", "bands", "roll"):
        for i in range(a.n):
            frame(kind, rng, tint, a.amt).save(os.path.join(a.outdir, f"noise_{kind}_{i:02d}.png"))
    print(a.outdir, 3 * a.n, "frames")


if __name__ == "__main__":
    main()
