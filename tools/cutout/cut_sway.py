"""切り抜き1枚 → 髪と裾が風で揺れ続ける短い輪（色の mp4 ＋ 形の mp4）。2コマ打ち、輪は 4 秒。
拍で弾ませるのではなく、根元が止まって毛先ほど遅れて大きく動く波（親子の遅れ）で動かす。
usage: python cut_sway.py cut.png out_prefix params.json   → out_prefix_c.mp4（色）・out_prefix_m.mp4（形。AE では luma matte）"""
import json, os, subprocess, sys
import cv2
import numpy as np

# head: 顔の中心(0-1) r: 動かさない半径(高さ比)  hair/coat: 毛先・裾の最大の動き(高さ比)  wind: 風下の向き(度, 0=右 90=下)  hold: 動かさない四角
def rd(p): return cv2.imdecode(np.fromfile(p, np.uint8), -1)


def make(src, prefix, H=1728, secs=4.0, **o):
    P = {**dict(head=(.5, .2), r=.10, hair=.020, coat=.010, wind=180, hold=[], reach=.45, waves=2, cyc=(2, 3)), **o}
    a = rd(src); h0, w0 = a.shape[:2]; k = H / h0; W = int(w0 * k) // 2 * 2; H = H // 2 * 2
    a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32); al = a[..., 3] / 255; rgb = a[..., :3]
    lum = rgb.max(2); sat = (rgb.max(2) - rgb.min(2)) / (lum + 1); hair = ((lum > 120) & (sat < .30) & (al > .5)).astype(np.float32)
    hair = cv2.GaussianBlur(cv2.morphologyEx(hair, cv2.MORPH_OPEN, np.ones((3, 3))), (0, 0), H * .012); hair = np.clip(hair * 2.2, 0, 1)
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32); hx, hy = P["head"][0] * W, P["head"][1] * H; d = np.hypot(X - hx, Y - hy) / H
    u = np.clip((d - P["r"]) / P["reach"], 0, 1); u = u * u * (3 - 2 * u); amp = (hair * P["hair"] + (1 - hair) * P["coat"]) * u * H
    for x0, y0, x1, y1 in P["hold"]:
        m = np.zeros((H, W), np.float32); m[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = 1; amp *= 1 - cv2.GaussianBlur(m, (0, 0), H * .03)
    th = np.radians(P["wind"]); wx, wy = np.cos(th), np.sin(th); s = d * P["waves"] * 2 * np.pi; per = Y / H * 3.1 + X / W * 1.7
    # colour bled outside the shape so the moving edge never shows the old background
    solid = (al > .9).astype(np.uint8); fill = rgb.copy(); inv = 1 - solid
    _, lab = cv2.distanceTransformWithLabels(inv, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); idx = np.zeros(lab.max() + 1, np.int64); ys, xs = np.where(solid > 0); idx[lab[ys, xs]] = ys * W + xs; fill = rgb.reshape(-1, 3)[idx[lab]].reshape(H, W, 3); fill = np.where(solid[..., None] > 0, rgb, fill)
    enc = [subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", pf, "-s", f"{W}x{H}", "-r", "24", "-i", "-", "-c:v", "libx264", "-crf", "13", "-preset", "medium", "-pix_fmt", "yuv420p", f"{prefix}_{n}.mp4"], stdin=subprocess.PIPE) for pf, n in (("bgr24", "c"), ("gray", "m"))]
    n = int(secs * 12)
    for i in range(n):
        p = 2 * np.pi * i / n; c1, c2 = P["cyc"]
        f = np.sin(c1 * p - s + per) + .45 * np.sin((c1 + c2) * p - 1.7 * s + 1.3 * per + 1.0); g = np.cos(c1 * p - s + per * 1.2)
        dx = amp * (wx * (.55 + .45 * f) - wy * .55 * g); dy = amp * (wy * (.55 + .45 * f) + wx * .55 * g)
        mx, my = (X - dx).astype(np.float32), (Y - dy).astype(np.float32); c = cv2.remap(fill, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); m = cv2.remap(al, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        for _ in range(2): enc[0].stdin.write(np.clip(c, 0, 255).astype(np.uint8).tobytes()); enc[1].stdin.write(np.clip(m * 255, 0, 255).astype(np.uint8).tobytes())
    for e in enc: e.stdin.close(); e.wait()
    print(prefix, W, H)


if __name__ == "__main__":
    make(sys.argv[1], sys.argv[2], **(json.load(open(sys.argv[3], encoding="utf-8")) if len(sys.argv) > 3 else {}))
