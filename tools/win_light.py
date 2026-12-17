"""Light parts for a pachinko-style "the button lit up = you won" moment (no words): the button itself lights through a
mask of its shape, a soft glow, a conic rainbow that turns inside the mask (the LED colours running round), a shock ring
and the machine's frame lamps along the picture edges.

How the parts are used in AE (build_kinetic layers, see songs' make_*.py):
  - the mask (drawn on the picture's own canvas) is parented to the shot, hidden, and used as a track matte;
  - a solid (gold) or the conic (rainbow) goes over the shot in OVERLAY through the mask: white highlights and black line
    art stay as they are, the mid tones take the colour; the same again in ADD at ~30 % makes it read as emitted light;
  - a black solid through the wide mask (inverted) dims everything but the button;
  - glow / ring / shock in ADD, parented to the shot; the frame lamps in ADD over the whole frame.

    python3 win_light.py OUT_DIR [--mask spec.json] [--size W H]
spec.json: {"cx": 1495, "dome": {"cy": 1290, "a": 630, "b": 420, "n": 2.6},
            "band": {"y0": 1290, "y1": 1420, "x0": 862, "x1": 2128, "cy": 1420, "a": 633, "b": 100},
            "wide": {"cy": 1250, "a": 760, "b": 450}}
  dome: upper half of a superellipse (the dome silhouette); band: the LED ring below it (a box and the lower half of an
  ellipse); wide: an ellipse round the whole button and bezel, feathered, for the dimming.
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter


def hsv_to_rgb(h, s, v):
    i = np.floor(h * 6).astype(int) % 6
    f = h * 6 - np.floor(h * 6)
    p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
    return (np.choose(i, [v, q, p, p, t, v]), np.choose(i, [t, v, v, q, p, p]), np.choose(i, [p, p, t, v, v, q]))


def save_rgba(rgb, alpha, path):
    arr = np.dstack([np.clip(c, 0, 1) for c in rgb] + [np.clip(alpha, 0, 1)])
    Image.fromarray((arr * 255 + 0.5).astype(np.uint8), "RGBA").save(path)


def button_masks(spec, size, out_dir, feather=6, wide_feather=40):
    """btn_mask.png (dome + band) and btn_mask_wide.png (feathered ellipse round the button): white, shape in alpha."""
    W, H = size
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, D, B, Wd = spec["cx"], spec["dome"], spec["band"], spec["wide"]
    dome = (((np.abs(xx - cx) / D["a"]) ** D["n"] + (np.abs(yy - D["cy"]) / D["b"]) ** D["n"]) <= 1) & (yy <= D["cy"])
    band = (xx >= B["x0"]) & (xx <= B["x1"]) & (yy >= B["y0"]) & (yy <= B["y1"])
    low = ((((xx - cx) / B["a"]) ** 2 + ((yy - B["cy"]) / B["b"]) ** 2) <= 1) & (yy >= B["cy"])
    wide = ((((xx - cx) / Wd["a"]) ** 2 + ((yy - Wd["cy"]) / Wd["b"]) ** 2) <= 1)
    out = []
    for m, fe, name in (((dome | band | low), feather, "btn_mask.png"), (wide, wide_feather, "btn_mask_wide.png")):
        a = Image.fromarray((m * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(fe))
        rgba = Image.new("RGBA", (W, H), (255, 255, 255, 0))
        rgba.putalpha(a)
        rgba.save(os.path.join(out_dir, name))
        out.append(a)
    return out


def radial(path, size=1024, sigma=0.38, color=(255, 190, 40), core=(255, 250, 220)):
    """soft round glow: colour, alpha a gaussian of the radius, a whiter centre."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    r = np.hypot(xx - size / 2, yy - size / 2) / (size / 2)
    a = np.exp(-(r / sigma) ** 2 / 2)
    a[r > 1] = 0
    rgb = [np.full_like(a, c / 255.0) for c in color]
    if core:
        k = np.exp(-(r / (sigma * 0.35)) ** 2 / 2)
        rgb = [c * (1 - k) + k * (cc / 255.0) for c, cc in zip(rgb, core)]
    save_rgba(rgb, a, path)


def conic(path, size=2048, sat=0.9):
    """opaque rainbow by angle round the centre; turned (layer rotation) the colours run round."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    h = (np.arctan2(yy - size / 2, xx - size / 2) / (2 * math.pi)) % 1.0
    save_rgba(hsv_to_rgb(h, np.full_like(h, sat), np.ones_like(h)), np.ones_like(h), path)


def ring(path, size=1024, r0=0.78, width=0.06, rainbow=True):
    """soft ring at radius r0 (of the half size): rainbow by angle, or warm white (a shock ring)."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    r = np.hypot(xx - size / 2, yy - size / 2) / (size / 2)
    a = np.exp(-((r - r0) / width) ** 2 / 2)
    if rainbow:
        h = (np.arctan2(yy - size / 2, xx - size / 2) / (2 * math.pi)) % 1.0
        rgb = hsv_to_rgb(h, np.full_like(h, 0.75), np.ones_like(h))
    else:
        rgb = [np.ones_like(a), np.full_like(a, 0.97), np.full_like(a, 0.85)]
    save_rgba(rgb, a, path)


def frame_lamps(path, w=1920, h=1080, rainbow=True, color=(255, 200, 40), d1=34.0, d2=110.0):
    """light along the four edges falling off inwards (a narrow bright strip + a wider faint one); centre clear."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy])
    a = np.exp(-d / d1) * 0.95 + np.exp(-d / d2) * 0.3
    if rainbow:
        ang = (np.arctan2((yy - h / 2) / h, (xx - w / 2) / w) / (2 * math.pi)) % 1.0
        rgb = hsv_to_rgb(ang, np.full_like(ang, 0.85), np.ones_like(ang))
    else:
        rgb = [np.full_like(a, c / 255.0) for c in color]
    save_rgba(rgb, a, path)


def make_all(out_dir, spec=None, size=(3072, 1728)):
    os.makedirs(out_dir, exist_ok=True)
    masks = button_masks(spec, size, out_dir) if spec else None
    radial(os.path.join(out_dir, "glow_gold.png"))
    radial(os.path.join(out_dir, "glow_white.png"), color=(255, 255, 255), core=(255, 255, 255))
    conic(os.path.join(out_dir, "conic_rb.png"))
    ring(os.path.join(out_dir, "ring_rb.png"))
    ring(os.path.join(out_dir, "shock.png"), r0=0.86, width=0.035, rainbow=False)
    frame_lamps(os.path.join(out_dir, "frame_gold.png"), rainbow=False)
    frame_lamps(os.path.join(out_dir, "frame_rb.png"))
    return masks


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    spec = json.load(open(args[args.index("--mask") + 1])) if "--mask" in args else None
    size = (int(args[args.index("--size") + 1]), int(args[args.index("--size") + 2])) if "--size" in args else (3072, 1728)
    make_all(args[0], spec, size)
    print(sorted(os.listdir(args[0])))
