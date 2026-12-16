"""melt_frames.py - frames of a flat picture melting downwards (cloud, numpy, no model). 2026-12-16 (脳内777 「溶けてく諭吉」).

Every column of the picture sags by its own amount: a smooth uneven base plus narrow drips that run much further. The top edge
only sinks a little, the lower part is stretched most, so the paper seems to soften and run. Where it is stretched a lot the
colour turns into a glossy liquid of `--liquid` colour (the jacket's pink paint), smeared along the run.

The frames share one canvas: the picture's top-left corner stays at (0, 0) and the canvas is taller by the longest run, so in a
compositor every frame goes at the same position.

usage: python3 melt_frames.py in_rgba.png out_dir [--frames 31] [--width 1400] [--run 1.15] [--drips 13] [--seed 3]
       [--ease 1.7] [--liquid #ff3fae]
out_dir/melt_00.png ... (frame 0 is the untouched picture), out_dir/melt.json (canvas size, picture box, progress per frame).
"""
import argparse, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def column_runs(w, drips, seed):
    """relative run length of each column: 0.35-0.8 smooth base, plus narrow drips up to about 1.0 more."""
    rnd = np.random.default_rng(seed)
    x = np.arange(w)
    base = np.zeros(w)
    for k in range(4):                                   # a few slow waves
        f = rnd.uniform(0.6, 3.5) / w
        base += rnd.uniform(0.4, 1.0) * np.sin(2 * np.pi * f * x + rnd.uniform(0, 6.3))
    base = 0.35 + 0.45 * (base - base.min()) / (np.ptp(base) + 1e-9)
    run = base.copy()
    for _ in range(drips):
        c, wd = rnd.uniform(0.04, 0.96) * w, rnd.uniform(0.006, 0.02) * w
        run += rnd.uniform(0.35, 1.0) * np.exp(-0.5 * ((x - c) / wd) ** 2)
    return run


def melt(rgba, p, run, run_px, liquid, top=0.22, power=1.6):
    """rgba HxWx4 uint8 picture, p 0..1 progress -> canvas (H+run_px)xWx4 uint8."""
    h, w = rgba.shape[:2]
    H = h + run_px
    v = np.arange(h, dtype=np.float32)[:, None] / h
    drop = (p * run * run_px).astype(np.float32)[None, :]           # px each column's bottom has run
    g = top + (1 - top) * v ** power                                # share of the run at each height
    Y = np.arange(h, dtype=np.float32)[:, None] + drop * g          # where source row y lands (monotonic)
    stretch = 1 + drop * (1 - top) * power * np.maximum(v, 1e-3) ** (power - 1) / h
    out_y = np.arange(H, dtype=np.float32)
    src = np.full((H, w), -1.0, dtype=np.float32)
    st = np.ones((H, w), dtype=np.float32)
    for c in range(w):
        col = Y[:, c]
        inside = (out_y >= col[0]) & (out_y <= col[-1])
        src[inside, c] = np.interp(out_y[inside], col, np.arange(h, dtype=np.float32))
        st[inside, c] = np.interp(out_y[inside], col, stretch[:, c])
    valid = src >= 0
    y0 = np.clip(np.floor(src).astype(np.int32), 0, h - 1)
    y1 = np.clip(y0 + 1, 0, h - 1)
    fy = np.clip(src - y0, 0, 1)[..., None]
    xs = np.broadcast_to(np.arange(w)[None, :], (H, w))
    a = rgba[y0, xs].astype(np.float32)
    b = rgba[y1, xs].astype(np.float32)
    img = a * (1 - fy) + b * fy
    img[~valid] = 0
    # liquid: where a source row is pulled over many output rows it is no longer paper but paint
    k = np.clip((st - 1.4) / 3.0, 0, 1)[..., None] * min(1.0, p * 1.6)
    if k.max() > 0:
        smear = ndi.uniform_filter1d(img, size=9, axis=0)
        lc = np.array(liquid + (255,), dtype=np.float32)
        lum = (img[..., :3].mean(axis=2, keepdims=True) / 255.0)
        paint = np.concatenate([lc[None, None, :3] * (0.55 + 0.6 * lum), smear[..., 3:4]], axis=2)
        img = img * (1 - k) + paint * k
        # a glossy streak down the middle of each run
        gl = np.clip((st - 3.0) / 6.0, 0, 1) * min(1.0, p * 1.6)
        gx = ndi.uniform_filter1d(gl, size=3, axis=1)
        img[..., :3] = np.minimum(255, img[..., :3] + 70 * (gx - ndi.uniform_filter1d(gl, size=15, axis=1)).clip(0)[..., None])
    return np.clip(img, 0, 255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inp")
    ap.add_argument("out")
    ap.add_argument("--frames", type=int, default=31)
    ap.add_argument("--width", type=int, default=1400)
    ap.add_argument("--run", type=float, default=1.15, help="longest run (a drip at full length) as a share of the picture height")
    ap.add_argument("--drips", type=int, default=13)
    ap.add_argument("--seed", type=int, default=3)
    ap.add_argument("--ease", type=float, default=1.7, help="progress = u ** ease (slow start, then it runs)")
    ap.add_argument("--liquid", default="#ff3fae")
    a = ap.parse_args()
    im = Image.open(a.inp).convert("RGBA")
    if im.width != a.width:
        im = im.resize((a.width, round(im.height * a.width / im.width)), Image.LANCZOS)
    rgba = np.asarray(im)
    h, w = rgba.shape[:2]
    run = column_runs(w, a.drips, a.seed)
    run_px = int(np.ceil(a.run * h * run.max() / run.max()))
    run = run / run.max()
    liquid = tuple(int(a.liquid[i:i + 2], 16) for i in (1, 3, 5))
    os.makedirs(a.out, exist_ok=True)
    prog = []
    for i in range(a.frames):
        u = i / max(1, a.frames - 1)
        p = u ** a.ease
        prog.append(round(p, 4))
        Image.fromarray(melt(rgba, p, run, run_px, liquid)).save(os.path.join(a.out, f"melt_{i:02d}.png"))
    json.dump({"canvas": [w, h + run_px], "picture": [0, 0, w, h], "progress": prog}, open(os.path.join(a.out, "melt.json"), "w"))
    print(a.frames, "frames", w, "x", h + run_px)


if __name__ == "__main__":
    main()
