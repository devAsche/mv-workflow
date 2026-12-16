"""paint_splash.py - flat paint splats (blob + tapering streaks + droplets) for splash wipes and decoration (cloud, no model).

Built for 脳内777 (2026-12-16): the cuts are joined by hot-pink paint splashes instead of white flashes.
Shape: a lumpy core (polar radius with a few random harmonics), streaks that leave the core as chains of circles
that shrink and slow down (after cosmicpoi's "Paint Splatter Effect" devlog: start radius, decaying step, shrinking
size, optional curl), droplets thrown past the streak tips, and specks; everything is joined by blur + threshold so
the joins look liquid.

The core radius is `core` x size/2, so scaling the picture until core x size/2 x scale >= the half-diagonal of the
frame (1101 px at 1920x1080) covers the whole frame; splash_cover_scale() returns that scale in percent.

usage: python3 paint_splash.py out_dir [--n 6] [--size 2048] [--rgb 247,3,174]
"""
import argparse
import math
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi


def splash_mask(size=2048, seed=1, core=0.42, streaks=(18, 32), droplets=70, specks=220, curl=0.5):
    r = np.random.default_rng(seed)
    S = size
    c = S / 2.0
    R = core * S / 2.0
    im = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(im)
    # lumpy core
    th = np.linspace(0, 2 * np.pi, 720, endpoint=False)
    rad = np.ones_like(th)
    for k in range(2, 9):
        rad += r.uniform(0.02, 0.07) / (k ** 0.4) * np.sin(k * th + r.uniform(0, 6.28))
    for k in range(11, 30, 3):
        rad += r.uniform(0.005, 0.02) * np.sin(k * th + r.uniform(0, 6.28))
    pts = [(c + R * q * math.cos(a), c + R * q * math.sin(a)) for a, q in zip(th, rad)]
    d.polygon(pts, fill=255)
    # streaks: mostly short thick spikes, a few long thin ones; drawn as dense circle chains so they taper smoothly
    n_st = int(r.integers(*streaks))
    for i in range(n_st):
        ang = r.uniform(0, 2 * np.pi)
        x, y = c + R * 0.85 * math.cos(ang), c + R * 0.85 * math.sin(ang)
        long_one = r.random() < 0.15
        rr = (r.uniform(0.025, 0.05) if long_one else r.uniform(0.04, 0.10)) * S / 2
        length = (r.uniform(0.7, 1.4) if long_one else r.uniform(0.15, 0.55)) * R
        dth = r.uniform(-curl, curl)
        travelled = 0.0
        while travelled < length and rr > S * 0.0015:
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=255)
            step = max(1.0, rr * 0.35)
            x += step * math.cos(ang)
            y += step * math.sin(ang)
            travelled += step
            rr *= 1.0 - 0.35 * step / length * (1.6 if not long_one else 1.0)
            ang += dth * step / length
        for _ in range(r.integers(0, 4)):
            dist = r.uniform(0.03, 0.25) * R
            dr = r.uniform(0.003, 0.012) * S / 2
            px, py = x + dist * math.cos(ang), y + dist * math.sin(ang)
            d.ellipse([px - dr, py - dr, px + dr, py + dr], fill=255)
    # loose droplets and specks around the core
    for n, (lo, hi), (rlo, rhi) in ((droplets, (1.0, 1.9), (0.006, 0.028)), (specks, (1.0, 2.3), (0.0015, 0.006))):
        for _ in range(n):
            a = r.uniform(0, 2 * np.pi)
            dist = R * r.uniform(lo, hi)
            dr = r.uniform(rlo, rhi) * S / 2
            px, py = c + dist * math.cos(a), c + dist * math.sin(a)
            if 0 < px < S and 0 < py < S:
                d.ellipse([px - dr, py - dr, px + dr, py + dr], fill=255)
    a = np.asarray(im).astype(np.float32) / 255.0
    a = ndi.gaussian_filter(a, S / 700.0)
    m = a > 0.42
    return m


def splash_rgba(mask, rgb=(247, 3, 174), soft=0.8):
    al = ndi.gaussian_filter(mask.astype(np.float32), soft)
    arr = np.zeros(mask.shape + (4,), np.uint8)
    arr[..., :3] = rgb
    arr[..., 3] = (al * 255).clip(0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def splash_cover_scale(size=2048, core=0.42, frame=(1920, 1080), margin=1.12):
    """percent scale at which the core alone covers the whole frame (with the lumps' inward dents allowed for)."""
    return 100.0 * margin * math.hypot(frame[0] / 2, frame[1] / 2) / (core * size / 2 * 0.82)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--n", type=int, default=6)
    ap.add_argument("--size", type=int, default=2048)
    ap.add_argument("--rgb", default="247,3,174")
    a = ap.parse_args()
    rgb = tuple(int(v) for v in a.rgb.split(","))
    os.makedirs(a.out, exist_ok=True)
    for i in range(a.n):
        splash_rgba(splash_mask(a.size, seed=101 + i), rgb).save(os.path.join(a.out, "splash_%d.png" % i))
    print("cover scale %.0f%%" % splash_cover_scale(a.size))
