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
