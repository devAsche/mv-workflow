"""hue_regrade.py - move one band of hues to another (e.g. crimson -> hot pink) and leave every other colour untouched.

Built for 脳内777 (2026-12-16): the character pictures were drawn crimson (about 345 deg), the jacket art is hot pink
(median 322 deg, measured on its saturated pixels). Only pixels whose hue lies in the band move; gold (40-50 deg),
white, grey and black keep their exact RGB values, because pixels with zero weight are copied from the source.

The weight is 1 within `full` degrees of `src` and falls to 0 (cosine) at `fade` degrees. Saturation and value of the
moved pixels can be scaled too (the jacket pinks are less saturated and darker than the pictures' reds).
Hue math runs on 256-entry lookup tables, so a 3072x1728 picture takes about a second.

usage: python3 hue_regrade.py in.png out.png [--src 345] [--dst 322] [--full 20] [--fade 35] [--sat 1.0] [--val 1.0]
"""
import argparse
import numpy as np
from PIL import Image


def _weight_lut(src, full, fade):
    hue = np.arange(256) * 360.0 / 256.0
    d = np.abs((hue - src + 180.0) % 360.0 - 180.0)
    w = np.where(d <= full, 1.0, np.where(d >= fade, 0.0, 0.5 + 0.5 * np.cos(np.pi * (d - full) / (fade - full))))
    return w


def regrade(rgb, src=345.0, dst=322.0, full=20.0, fade=35.0, sat=1.0, val=1.0, min_sat=24):
    """rgb: HxWx3 uint8 -> HxWx3 uint8."""
    im = Image.fromarray(rgb)
    hsv = np.asarray(im.convert("HSV"))
    w_lut = _weight_lut(src, full, fade)
    shift = (dst - src) * 256.0 / 360.0
    h_lut = np.round(np.arange(256) + w_lut * shift).astype(np.int32) % 256
    w = w_lut[hsv[..., 0]]
    w = np.where(hsv[..., 1] < min_sat, 0.0, w)  # near-grey pixels: hue is noise, leave them
    moved = w > 0
    out = rgb.copy()
    if not moved.any():
        return out
    h2 = h_lut[hsv[..., 0][moved]].astype(np.uint8)
    ww = w[moved]
    s2 = np.clip(hsv[..., 1][moved] * (1.0 + (sat - 1.0) * ww), 0, 255).astype(np.uint8)
    v2 = np.clip(hsv[..., 2][moved] * (1.0 + (val - 1.0) * ww), 0, 255).astype(np.uint8)
    tile = np.stack([h2, s2, v2], axis=1)[None]
    rgb2 = np.asarray(Image.fromarray(tile, "HSV").convert("RGB"))[0]
    out[moved] = rgb2
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--src-hue", type=float, default=345.0)
    ap.add_argument("--dst-hue", type=float, default=322.0)
    ap.add_argument("--full", type=float, default=20.0)
    ap.add_argument("--fade", type=float, default=35.0)
    ap.add_argument("--sat", type=float, default=1.0)
    ap.add_argument("--val", type=float, default=1.0)
    a = ap.parse_args()
    img = Image.open(a.src)
    alpha = img.getchannel("A") if img.mode == "RGBA" else None
    rgb = regrade(np.asarray(img.convert("RGB")), a.src_hue, a.dst_hue, a.full, a.fade, a.sat, a.val)
    out = Image.fromarray(rgb)
    if alpha is not None:
        out.putalpha(alpha)
    out.save(a.out)
    print(a.out)
