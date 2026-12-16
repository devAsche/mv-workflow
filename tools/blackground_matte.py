"""blackground_matte.py - cut a character out of a picture generated on a black ground (cloud, no model).

The black ground is the near-black area reachable from the top, left and right edges once thin black lines are broken
(erosion), grown back a little. The bottom edge is not a seed, because bodies are cut off there and their dark clothes
touch it. Black parts inside the character (jacket lining, shadows, the outline itself) stay, which BEN3 got wrong on
these pictures (脳内777, 2026-12-16: BEN3 made the black lining of the jacket see-through).

usage: python3 blackground_matte.py in.png out.png [--thr 14] [--erode 5]
"""
import argparse
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def matte(rgb, thr=14, er=5, half=True):
    """rgb: HxWx3 uint8 -> alpha HxW uint8 (255 = character)."""
    im = Image.fromarray(rgb)
    s = 2 if half else 1
    small = np.asarray(im.resize((im.width // s, im.height // s), Image.BOX)) if s > 1 else rgb
    dark = small.max(axis=2) <= thr
    de = ndi.binary_erosion(dark, iterations=er, border_value=1)
    lab, _ = ndi.label(de)
    seeds = np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, seeds[seeds > 0])
    bg = ndi.binary_dilation(bg, iterations=er + 1) & dark
    fg = ndi.binary_dilation(~bg, iterations=1)
    al = Image.fromarray((fg * 255).astype(np.uint8))
    if s > 1:
        al = al.resize(im.size, Image.BILINEAR)
    al = ndi.gaussian_filter(np.asarray(al).astype(np.float32), 1.2)
    return al.clip(0, 255).astype(np.uint8)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--thr", type=int, default=14)
    ap.add_argument("--erode", type=int, default=5)
    a = ap.parse_args()
    rgb = np.asarray(Image.open(a.src).convert("RGB"))
    al = matte(rgb, a.thr, a.erode)
    Image.fromarray(np.dstack([rgb, al]), "RGBA").save(a.out)
    print(a.out, "character %.1f%%" % (al.mean() / 2.55))
