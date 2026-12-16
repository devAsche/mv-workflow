"""pachi_parts.py - pachinko / slot machine parts as build_kinetic.jsx layers (脳内777, 2026-12-16), song-neutral.

What real machines do (studied 2026-12-16: p-town.dmm.com/specials/2183, 1geki.jp): reels spin, stop one by one and line
up (図柄揃い), the colour of a 予告 climbs 白 < 青 < 緑 < 赤 < 金 < 虹, 保留 balls change colour, step-up frames
(SU1-4), cut-ins, the PUSH button grows, everything shakes and flashes on a hit.

Pictures are made in the cloud (PIL) from the lettering PNGs (Illustrator, pc/autopilot/mv/ai/lettering.jsx):
  reel_strip(symbols, order, out, cell=(320, 190))   a tall transparent strip of symbols, one per cell, for one reel
  reel_window(out, w, h)                             the reel window: dark cylinder (behind) and a shading overlay (front)
Layers:
  reels(name, t0, t1, cols, strip_paths, ...)        three (or more) spinning reels that stop one by one on given cells.
      Each strip is ONE image layer with the Offset effect (wraps around, so the strip scrolls for ever) and a
      Directional Blur while it spins; a shared hidden rectangle is the track matte (the window). Stops overshoot a
      little and settle (2 frames), like the bounce of a real reel.
"""
import math, random

FPS = 24.0
F = 1.0 / FPS
W, H = 1920, 1080


def snapf(t):
    return round(round(t * FPS) / FPS, 5)


def frames(t0, t1):
    out, t = [], snapf(t0)
    while t < t1 - 1e-6:
        out.append(t)
        t = snapf(t + F)
    return out


# ------------------------------------------------------------------ pictures (cloud)
def reel_strip(symbols, order, out, cell=(320, 190), sym_h=150):
    """symbols: {key: (png_path, (anchor_x, anchor_y) of the glyph centre in that PNG, ink height in px)}
    order: [key, ...] top to bottom. Each symbol is scaled to sym_h ink height and centred in its cell."""
    from PIL import Image
    cw, ch = cell
    strip = Image.new("RGBA", (cw, ch * len(order)), (0, 0, 0, 0))
    cache = {}
    for i, k in enumerate(order):
        path, (ax, ay), ink_h = symbols[k]
        if k not in cache:
            cache[k] = Image.open(path).convert("RGBA")
        im = cache[k]
        s = sym_h / ink_h
        im2 = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
        x = int(cw / 2 - ax * s)
        y = int(ch * i + ch / 2 - ay * s)
        layer = Image.new("RGBA", strip.size, (0, 0, 0, 0))
        layer.paste(im2, (x, y), im2)                                  # paste clips negative offsets
        strip = Image.alpha_composite(strip, layer)
    strip.save(out)
    return strip.size


def reel_window(out_back, out_front, w, h, n=3, gap=26, col_w=320, colour=(24, 6, 10)):
    """back: n dark cylinders side by side (lighter in the middle row); front: shading at the top and bottom of each
    cylinder plus a thin gold frame. Both w x h, transparent outside the cylinders."""
    import numpy as np
    from PIL import Image, ImageDraw
    back = np.zeros((h, w, 4), np.uint8)
    front = np.zeros((h, w, 4), np.uint8)
    x0 = (w - (n * col_w + (n - 1) * gap)) // 2
    yy = np.linspace(-1, 1, h)[:, None]
    shade = np.clip(np.abs(yy) ** 1.6, 0, 1)                         # 0 in the middle, 1 at the edges
    for i in range(n):
        xa = x0 + i * (col_w + gap)
        cyl = (1 - 0.55 * shade)
        for c in range(3):
            back[:, xa:xa + col_w, c] = np.clip(colour[c] + 70 * cyl * (1 if c == 0 else 0.35), 0, 255).astype(np.uint8)
        back[:, xa:xa + col_w, 3] = 255
        front[:, xa:xa + col_w, 3] = np.clip(255 * (shade ** 1.3) * 0.95, 0, 255).astype(np.uint8)
    b = Image.fromarray(back, "RGBA")
    f = Image.fromarray(front, "RGBA")
    d = ImageDraw.Draw(f)
    for i in range(n):
        xa = x0 + i * (col_w + gap)
        d.rectangle([xa - 4, 0, xa + col_w + 3, h - 1], outline=(255, 206, 80, 255), width=4)
    b.save(out_back)
    f.save(out_front)
    return [x0 + i * (col_w + gap) + col_w / 2 for i in range(n)]


def hold_ball(out, kind, size=120):
    """one 保留 ball (the queued spins shown under a pachinko screen): kind white / blue / green / red / gold / rainbow.
    A ball with a black rim, a soft highlight top-left; gold is a metal gradient, rainbow sweeps the hue round."""
    import colorsys
    import numpy as np
    from PIL import Image
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    c = (size - 1) / 2.0
    r = np.hypot(xx - c, yy - c)
    R = size * 0.43
    base = {"white": (235, 235, 240), "blue": (40, 110, 255), "green": (40, 210, 80), "red": (232, 0, 26)}
    rgb = np.zeros((size, size, 3), np.float32)
    if kind in base:
        rgb[:] = base[kind]
    elif kind == "gold":
        v = (yy - (c - R)) / (2 * R)
        stops = [(0, (255, 251, 224)), (0.3, (255, 200, 40)), (0.52, (122, 60, 0)), (0.62, (255, 216, 74)), (1, (184, 106, 0))]
        for ch in range(3):
            rgb[..., ch] = np.interp(v, [s_[0] for s_ in stops], [s_[1][ch] for s_ in stops])
    elif kind == "rainbow":
        ang = (np.arctan2(yy - c, xx - c) / (2 * np.pi)) % 1.0
        for (i, j), a_ in np.ndenumerate(ang):
            rgb[i, j] = [255 * v_ for v_ in colorsys.hsv_to_rgb(float(a_), 0.85, 1.0)]
    else:
        raise ValueError(kind)
    shade = np.clip(1.0 - 0.35 * (r / R) ** 2, 0, 1)[..., None]                       # darker towards the rim
    hl = np.exp(-((xx - (c - R * 0.38)) ** 2 + (yy - (c - R * 0.42)) ** 2) / (2 * (R * 0.22) ** 2))[..., None]
    rgb = np.clip(rgb * shade + 255 * 0.85 * hl, 0, 255)
    rim = (r > R - size * 0.05) & (r <= R)
    rgb[rim] = 0
    a = np.clip((R + 0.5 - r), 0, 1) * 255
    Image.fromarray(np.dstack([rgb, a]).astype(np.uint8), "RGBA").save(out)


def rainbow_frame(out, w=960, h=540, angle=20):
    """a full-frame rainbow (hue sweeps across, tilted by `angle` degrees) for the レインボー flash on a big hit."""
    import colorsys
    import numpy as np
    from PIL import Image
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    t = (xx * math.cos(math.radians(angle)) + yy * math.sin(math.radians(angle)))
    t = (t - t.min()) / (t.max() - t.min()) * 0.83                                    # red .. violet
    lut = np.array([[255 * v for v in colorsys.hsv_to_rgb(k / 255 * 0.83, 0.9, 1.0)] for k in range(256)], np.uint8)
    rgb = lut[np.clip((t / 0.83 * 255).astype(int), 0, 255)]
    Image.fromarray(np.dstack([rgb, np.full((h, w), 255, np.uint8)]), "RGBA").save(out)


# ------------------------------------------------------------------ layers
def reels(name, t0, t1, cols, strip_paths, strip_size, window, cell_h=190, speed=5200.0, back=None, front=None,
          blur=60, bounce=0.22, center=None):
    """cols: [(x, t_stop, stop_cell), ...] screen x of each reel, the time it stops, and the strip cell that ends in the
    window's middle row. strip_paths: PC path of each reel's strip PNG (same order as cols); strip_size: (w, h) px.
    window: (x0, y0, x1, y1) on screen. back / front: PC paths of reel_window() pictures (w x h of the window).
    The strip scrolls downwards (symbols come from the top) at `speed` px/s until t_stop - 0.1 s, then eases in."""
    wx0, wy0, wx1, wy1 = window
    cy = (wy0 + wy1) / 2 if center is None else center
    sw, sh = strip_size
    out = []
    if back:
        out.append({"name": f"{name}_back", "kind": "image", "t0": snapf(t0), "t1": snapf(t1), "image": {"path": back},
                    "tr": {"anchor": [(wx1 - wx0) / 2, (wy1 - wy0) / 2], "pos": [(wx0 + wx1) / 2, (wy0 + wy1) / 2], "scale": [100, 100]}})
    out.append({"name": f"{name}_win", "kind": "shape", "t0": snapf(t0), "t1": snapf(t1), "hidden": True,
                "shape": {"groups": [{"rings": [[[wx0, wy0], [wx1, wy0], [wx1, wy1], [wx0, wy1]]], "fill": "#ffffff"}]},
                "tr": {"pos": [0, 0]}})
    for i, (x, t_stop, cell) in enumerate(cols):
        # Offset "shift centre to": y = sh/2 + shift; the strip cell `cell` sits in the middle of the layer when
        # shift = sh/2 - (cell + 0.5) * cell_h (mod sh)
        final = (sh / 2 - (cell + 0.5) * cell_h) % sh
        keys, blur_keys = [], []
        t_brake = t_stop - 0.12
        for t in frames(t0, t1):
            if t < t_brake:
                y = final - speed * (t_brake - t) - 0.12 * speed * 0.5       # keeps the motion continuous into the brake
                b = blur
            elif t < t_stop:
                u = (t - t_brake) / (t_stop - t_brake)                       # eases into the stop
                y = final - 0.12 * speed * 0.5 * (1 - u) ** 2
                b = blur * (1 - u)
            else:
                k = round((t - t_stop) * FPS)
                y = final + (cell_h * bounce if k == 0 else (cell_h * bounce * -0.35 if k == 1 else 0))
                b = 0
            keys.append([t, [sw / 2, round(sh / 2 + (y % sh), 2)], "hold"])
            blur_keys.append([t, round(b, 1), "hold"])
        out.append({"name": f"{name}_strip{i}", "kind": "image", "t0": snapf(t0), "t1": snapf(t1),
                    "image": {"path": strip_paths[i]},
                    "tr": {"anchor": [sw / 2, sh / 2], "pos": [x, cy], "scale": [100, 100]},
                    "fx": [{"m": "ADBE Offset", "p": {"ADBE Offset-0001": keys}},
                           {"m": "ADBE Motion Blur", "p": {"ADBE Motion Blur-0001": 0, "ADBE Motion Blur-0002": blur_keys}}],
                    "matte": {"layer": f"{name}_win", "kind": "alpha"}})
    if front:
        out.append({"name": f"{name}_front", "kind": "image", "t0": snapf(t0), "t1": snapf(t1), "image": {"path": front},
                    "tr": {"anchor": [(wx1 - wx0) / 2, (wy1 - wy0) / 2], "pos": [(wx0 + wx1) / 2, (wy0 + wy1) / 2], "scale": [100, 100]}})
    return out
