"""BEN3 の形（mask）＋ 無地グレー背景の色差で、髪の隙間まで抜く。縁に混ざった灰色は引き算で取り除く。
人物は「plain, flat, even medium-grey surface (#8c8c94)」の背景で描かせておく（黒い服も白い髪も背景と区別できる）。
usage: python cut_refine.py picture.png mask.png out.png"""
import os, sys
import cv2
import numpy as np



def rd(p, f=1): return cv2.imdecode(np.fromfile(p, np.uint8), f)


def cut(picture, mask, out_path):
    im = rd(picture).astype(np.float32); m = rd(mask, 0).astype(np.float32) / 255; h, w = im.shape[:2]
    if m.shape != (h, w): m = cv2.resize(m, (w, h), interpolation=cv2.INTER_CUBIC)
    # background plate: the flat grey, slowly varying -> blur of the sure background
    sure = (cv2.dilate((m > .03).astype(np.uint8), np.ones((25, 25), np.uint8)) == 0).astype(np.float32); s = 8; a = cv2.resize(im * sure[..., None], (w // s, h // s), interpolation=cv2.INTER_AREA); b = cv2.resize(sure, (w // s, h // s), interpolation=cv2.INTER_AREA)
    num, den = a, b
    for g in (6, 24, 80):
        A, B = cv2.GaussianBlur(num, (0, 0), g), cv2.GaussianBlur(den, (0, 0), g); f = (B > .02)[..., None]; plate = np.where(f, A / np.maximum(B, 1e-4)[..., None], 0) if g == 6 else np.where((plate.sum(2) > 0)[..., None], plate, np.where(f, A / np.maximum(B, 1e-4)[..., None], 0))
    plate = np.where((plate.sum(2) > 0)[..., None], plate, im[sure > 0].mean(0) if sure.any() else 140); bg = cv2.resize(cv2.GaussianBlur(plate.astype(np.float32), (0, 0), 3), (w, h), interpolation=cv2.INTER_CUBIC)
    d = np.abs(im - bg).max(2); key = np.clip((d - 7) / 26, 0, 1)                       # how different from the grey
    inner = cv2.erode((m > .97).astype(np.uint8), np.ones((61, 61), np.uint8)); inner = cv2.GaussianBlur(inner.astype(np.float32), (0, 0), 12)   # deep inside: never open holes (grey metal, skin shadow)
    hair_gap = key; al = np.maximum(np.minimum(m, hair_gap), inner * m); core = cv2.GaussianBlur((key > .85).astype(np.float32), (0, 0), 1.0); al = np.maximum(al, np.minimum(m, core))
    # 人物の中（m が確か）で薄くなった所のうち、色が背景の灰色と違うもの（顔の影・歯・金具）は埋める。同じ色のものだけが本当の髪の隙間
    n, lab, st, _ = cv2.connectedComponentsWithStats(((al < .75) & (m > .90)).astype(np.uint8), connectivity=4); ds = cv2.GaussianBlur(d, (0, 0), 1.2); fill = np.zeros(n, np.float32)
    order = np.argsort(lab.ravel(), kind="stable"); cuts = np.searchsorted(lab.ravel()[order], np.arange(n + 1)); dr = ds.ravel()
    for i in range(1, n): fill[i] = float(np.percentile(dr[order[cuts[i]:cuts[i + 1]]], 25) > 5.0)
    f2 = cv2.GaussianBlur(cv2.dilate(fill[lab].astype(np.float32), np.ones((3, 3), np.uint8)), (0, 0), .8); al = np.maximum(al, np.minimum(m, f2))
    al = np.clip((al - .04) / .92, 0, 1); fg = np.where(al[..., None] > .02, (im - (1 - al[..., None]) * bg) / np.maximum(al[..., None], .15), im); fg = np.clip(fg, 0, 255)
    n, lab, st, _ = cv2.connectedComponentsWithStats((al > .15).astype(np.uint8), 8); keep = np.isin(lab, [i for i in range(1, n) if st[i][4] > 900]); keep = cv2.dilate(keep.astype(np.uint8), np.ones((5, 5), np.uint8)); al *= keep
    out = np.dstack([fg, al * 255]).astype(np.uint8); cv2.imencode(".png", out)[1].tofile(out_path); ys, xs = np.where(al > .3); return out, (round(xs.min() / w, 3), round(ys.min() / h, 3), round(xs.max() / w, 3), round(ys.max() / h, 3))


if __name__ == "__main__":
    print("ink box", cut(*sys.argv[1:4])[1])
