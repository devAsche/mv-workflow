"""pachi_parts.py - pachinko / slot machine parts as build_kinetic.jsx layers (脳内777, 2026-12-16), song-neutral.

What real machines do (studied 2026-12-16: p-town.dmm.com/specials/2183, 1geki.jp): reels spin, stop one by one and line
up (図柄揃い), the colour of a 予告 climbs 白 < 青 < 緑 < 赤 < 金 < 虹, 保留 balls change colour, step-up frames
(SU1-4), cut-ins, the PUSH button grows, everything shakes and flashes on a hit.

Pictures are made in the cloud (PIL) from the lettering PNGs (Illustrator, pc/autopilot/mv/ai/lettering.jsx):
  reel_strip(symbols, order, out, cell=(320, 190))   a tall transparent strip of symbols, one per cell, for one reel
  reel_window(out, w, h)                             the reel window: dark cylinder (behind) and a shading overlay (front)
  rays(out, kind=gold|rainbow|red)                   a sunburst (fever background), square, rotate it in AE
  coin(out) / silver_ball(out)                        a gold medal / a chrome pachinko ball
  step_frame(out, w, h, kind)                         a ステップアップ panel frame (blue / red / gold / rainbow)
  cutin_band(out, kind)                               a カットイン band with gold rails and speed streaks
  zebra(out)                                          ゼブラ stripes, used through lettering as a matte
  metal_band(out, kind)                               a gold / silver / red plate band across the screen
  speedlines(out, seed)                               集中線 (transparent), swap 2-3 seeds every 2 frames
Layers:
  swarm(name, t0, t1, sprites, n, emit, vel, ...)    flying coins / balls with gravity, spin and coin flip (群, payout)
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


def _hue_lut(sat=0.9, val=1.0, span=1.0):
    import colorsys
    import numpy as np
    return np.array([[255 * v for v in colorsys.hsv_to_rgb(k / 255 * span, sat, val)] for k in range(256)], np.float32)


def _save(arr, out):
    import numpy as np
    from PIL import Image
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA").save(out)


def rays(out, size=2400, n=24, kind="gold", inner=0.0, fade=0.85):
    """a sunburst (the 確変 / fever background): n wedges alternating light and dark round the centre, brightest in the
    middle and darker outwards. kind gold (yellow / deep orange), rainbow (each light wedge a hue), red (red / black).
    Opaque, square: rotate it in AE (keep the centre on screen) and scale so the corners stay covered."""
    import numpy as np
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    c = (size - 1) / 2.0
    ang = (np.arctan2(yy - c, xx - c) / (2 * np.pi)) % 1.0
    r = np.hypot(xx - c, yy - c) / (size / 2.0)
    u = (ang * n) % 1.0                                        # place inside the wedge pair
    edge = np.maximum(r * size * math.pi / n, 1.0)             # px per wedge at this radius, for a 1 px soft edge
    light = np.clip((np.minimum(u, 1 - u) * 2 - 0.5) * edge * 0.5 + 0.5, 0, 1)   # 1 in the light half of the pair
    glow = np.clip(1.0 - fade * r, 0.15, 1.0)[..., None]
    if kind == "gold":
        hi, lo = np.array([255, 214, 70], np.float32), np.array([200, 70, 0], np.float32)
        rgb = lo + (hi - lo) * light[..., None]
    elif kind == "red":
        hi, lo = np.array([232, 0, 26], np.float32), np.array([20, 0, 4], np.float32)
        rgb = lo + (hi - lo) * light[..., None]
    elif kind == "rainbow":
        lut = _hue_lut(0.85, 1.0, 0.83)
        wedge = np.floor(ang * n).astype(int)
        hue = ((wedge // 2) % 7) / 7.0
        rgb = lut[np.clip((hue * 255).astype(int), 0, 255)] * light[..., None] + np.array([40, 8, 60], np.float32) * (1 - light[..., None])
    else:
        raise ValueError(kind)
    core = np.exp(-(r / 0.22) ** 2)[..., None] * 255           # a white-hot centre
    rgb = np.clip(rgb * glow + core * 0.9, 0, 255)
    if inner:
        rgb[r < inner] = 255
    _save(np.dstack([rgb, np.full((size, size), 255, np.float32)]), out)


def coin(out, size=160):
    """a gold medal (the slot machine's coin): rim, raised inner ring, a star in the middle, a highlight top-left."""
    import numpy as np
    from PIL import Image, ImageDraw
    ss = 3
    S_ = size * ss
    yy, xx = np.mgrid[0:S_, 0:S_].astype(np.float32)
    c = (S_ - 1) / 2.0
    r = np.hypot(xx - c, yy - c) / (S_ / 2.0)
    v = (yy + xx) / (2.0 * S_)                                 # diagonal metal gradient
    stops = [(0, (255, 248, 200)), (0.35, (255, 196, 40)), (0.55, (150, 80, 0)), (0.7, (255, 210, 70)), (1, (170, 96, 0))]
    rgb = np.dstack([np.interp(v, [s_[0] for s_ in stops], [s_[1][ch] for s_ in stops]) for ch in range(3)])
    ring = (r > 0.70) & (r < 0.78)
    rgb[ring] = rgb[ring] * 0.55
    rim = r > 0.92
    rgb[rim] = rgb[rim] * 0.45
    a = np.clip((0.985 - r) * S_ / 2, 0, 1) * 255
    im = Image.fromarray(np.dstack([rgb, a]).astype(np.uint8), "RGBA")
    d = ImageDraw.Draw(im)
    pts = []
    for k in range(10):
        rr = (0.42 if k % 2 == 0 else 0.18) * S_ / 2
        t = math.pi / 5 * k - math.pi / 2
        pts.append((c + rr * math.cos(t), c + rr * math.sin(t)))
    d.polygon(pts, fill=(255, 244, 190, 255), outline=(120, 60, 0, 255))
    hl = np.exp(-((xx - c * 0.62) ** 2 + (yy - c * 0.58) ** 2) / (2 * (S_ * 0.13) ** 2))
    arr = np.array(im).astype(np.float32)
    arr[..., :3] = np.clip(arr[..., :3] + 120 * hl[..., None], 0, 255)
    Image.fromarray(arr.astype(np.uint8), "RGBA").resize((size, size), Image.LANCZOS).save(out)


def silver_ball(out, size=110):
    """a pachinko ball: chrome sphere (dark horizon band, white sky highlight, black rim)."""
    import numpy as np
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    c = (size - 1) / 2.0
    R = size * 0.46
    nx, ny = (xx - c) / R, (yy - c) / R
    r2 = nx ** 2 + ny ** 2
    nz = np.sqrt(np.clip(1 - r2, 0, 1))
    refl = ny * 0.9 - nz * 0.1                                 # what the surface sees: sky above, floor below
    stops = [(-1, 250), (-0.25, 200), (0.05, 70), (0.25, 150), (1, 90)]
    g = np.interp(refl, [s_[0] for s_ in stops], [s_[1] for s_ in stops])
    hl = np.exp(-((nx + 0.35) ** 2 + (ny + 0.45) ** 2) / (2 * 0.12 ** 2)) * 255
    g = np.clip(g * (0.75 + 0.25 * nz) + hl, 0, 255)
    rgb = np.dstack([g * 0.97, g * 0.98, g])
    a = np.clip((1.0 - np.sqrt(r2)) * R + 0.5, 0, 1) * 255
    _save(np.dstack([rgb, a]), out)


def _bevel_frame(w, h, t, base, out_alpha_inside=0):
    """metal frame t px thick: light outer edge, dark inner edge, base colour gradient along y."""
    import numpy as np
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))     # distance to the outer border
    inside = d >= t
    u = np.clip(d / t, 0, 1)                                                     # 0 outer .. 1 inner edge
    v = yy / h
    hi, mid, lo = [np.array(c_, np.float32) for c_ in base]
    col = np.where((v < 0.5)[..., None], hi + (mid - hi) * (v / 0.5)[..., None], mid + (lo - mid) * ((v - 0.5) / 0.5)[..., None])
    prof = 1.25 - 0.9 * np.abs(u - 0.35) * 1.6                                   # a ridge a third of the way in
    rgb = np.clip(col * prof[..., None], 0, 255)
    rgb[(u < 0.06) | ((u > 0.9) & ~inside)] = 0                                  # black hairlines at both edges
    a = np.where(inside, out_alpha_inside, 255).astype(np.float32)
    return rgb, a, d, inside


def step_frame(out, w=1280, h=740, kind="blue", t=34):
    """a ステップアップ予告 panel frame: bevelled metal border with diamond studs at the corners, transparent inside.
    kind blue / red / gold / rainbow (the colour ladder of the 予告)."""
    import numpy as np
    from PIL import Image, ImageDraw
    base = {"blue": ((150, 210, 255), (20, 90, 230), (0, 30, 110)), "red": ((255, 150, 150), (232, 0, 26), (90, 0, 10)),
            "gold": ((255, 250, 210), (255, 190, 30), (130, 60, 0)), "green": ((180, 255, 190), (30, 200, 70), (0, 80, 20))}
    if kind == "rainbow":
        rgb, a, d, inside = _bevel_frame(w, h, t, base["gold"])
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        lut = _hue_lut(0.8, 1.0, 0.83)
        hue = ((xx + yy) / (w + h) * 255).astype(int)
        rgb = np.clip(rgb * 0.45 + lut[np.clip(hue, 0, 255)] * 0.75, 0, 255)
        rgb[(d < t * 0.06) | ((d > t * 0.9) & ~inside)] = 0
    else:
        rgb, a, d, inside = _bevel_frame(w, h, t, base[kind])
    im = Image.fromarray(np.dstack([rgb, a]).astype(np.uint8), "RGBA")
    dr = ImageDraw.Draw(im)
    s = t * 1.15
    for cx, cy in ((t / 2, t / 2), (w - t / 2, t / 2), (t / 2, h - t / 2), (w - t / 2, h - t / 2)):
        dr.polygon([(cx, cy - s), (cx + s, cy), (cx, cy + s), (cx - s, cy)], fill=(255, 255, 255, 255), outline=(0, 0, 0, 255))
        dr.polygon([(cx, cy - s * 0.5), (cx + s * 0.5, cy), (cx, cy + s * 0.5), (cx - s * 0.5, cy)], fill=(255, 220, 90, 255))
    im.save(out)


def cutin_band(out, w=2800, h=520, kind="red", seed=1):
    """a カットイン band: dark-to-colour gradient with gold rails top and bottom and horizontal speed streaks.
    Rotate it in AE (about -10 degrees) and slide it in from the side."""
    import numpy as np
    rnd = random.Random(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = np.abs(yy / h - 0.5) * 2                                                 # 0 centre .. 1 edges
    col = {"red": ((232, 0, 26), (40, 0, 6)), "gold": ((255, 196, 40), (90, 40, 0)), "black": ((70, 0, 12), (0, 0, 0))}[kind]
    c0, c1 = np.array(col[0], np.float32), np.array(col[1], np.float32)
    rgb = c1 + (c0 - c1) * np.clip(1 - v ** 1.5, 0, 1)[..., None]
    streak = np.zeros((h, w), np.float32)
    for _ in range(int(h / 6)):
        y = rnd.uniform(0, h); th = rnd.uniform(1, 4); x0 = rnd.uniform(-w * 0.3, w); ln = rnd.uniform(w * 0.15, w * 0.7)
        m = (np.abs(yy - y) < th) & (xx > x0) & (xx < x0 + ln)
        streak[m] = np.maximum(streak[m], rnd.uniform(0.25, 0.7))
    rgb = np.clip(rgb + 255 * streak[..., None] * 0.6, 0, 255)
    rail = 26
    gold = np.array([255, 206, 60], np.float32)
    for y0 in (0, h - rail):
        band = slice(y0, y0 + rail)
        g = np.linspace(1.3, 0.6, rail)[:, None, None] if y0 == 0 else np.linspace(0.6, 1.3, rail)[:, None, None]
        rgb[band] = np.clip(gold * g, 0, 255)
        rgb[y0 if y0 == 0 else h - 1] = 0
    rgb[rail:rail + 3] = 0
    rgb[h - rail - 3:h - rail] = 0
    _save(np.dstack([rgb, np.full((h, w), 255, np.float32)]), out)


def zebra(out, w=3600, h=720, period=64, angle=35, colours=((255, 255, 255), (0, 0, 0))):
    """ゼブラ柄 (the strongest hint on a pachinko text): diagonal stripes. Use it through the lettering as an alpha matte
    and slide it sideways (one period = seamless)."""
    import numpy as np
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    t = xx * math.cos(math.radians(angle)) + yy * math.sin(math.radians(angle))
    u = (t / period) % 1.0
    k = np.clip((np.minimum(u, 1 - u) * 2 - 0.5) * period * 0.5 + 0.5, 0, 1)[..., None]
    a_, b_ = np.array(colours[0], np.float32), np.array(colours[1], np.float32)
    rgb = b_ + (a_ - b_) * k
    _save(np.dstack([rgb, np.full((h, w), 255, np.float32)]), out)


def metal_band(out, w=2200, h=280, kind="gold"):
    """a metal plate band across the screen (the line that wins): dark-light-dark across its height, thin bright edges,
    a diagonal sheen. kind gold / silver / red."""
    import numpy as np
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = yy / (h - 1)
    st = {"gold": [(0, (120, 60, 0)), (0.12, (255, 236, 150)), (0.35, (255, 196, 40)), (0.6, (170, 96, 0)), (0.85, (255, 214, 80)), (1, (100, 50, 0))],
          "silver": [(0, (60, 60, 66)), (0.12, (250, 250, 255)), (0.4, (190, 190, 200)), (0.6, (100, 100, 110)), (0.85, (220, 220, 230)), (1, (50, 50, 56))],
          "red": [(0, (60, 0, 6)), (0.12, (255, 120, 120)), (0.4, (232, 0, 26)), (0.65, (120, 0, 10)), (0.85, (240, 40, 50)), (1, (40, 0, 4))]}[kind]
    rgb = np.dstack([np.interp(v, [s_[0] for s_ in st], [s_[1][ch] for s_ in st]) for ch in range(3)])
    sheen = np.exp(-(((xx - yy * 1.2) % (w * 0.5) - w * 0.25) / (w * 0.035)) ** 2)
    rgb = np.clip(rgb + 90 * sheen[..., None], 0, 255)
    rgb[:4] = 0
    rgb[-4:] = 0
    _save(np.dstack([rgb, np.full((h, w), 255, np.float32)]), out)


def speedlines(out, w=2400, h=1400, n=140, inner=0.34, seed=1, colour=(255, 255, 255)):
    """集中線: thin white wedges from outside the frame towards the centre, stopping at a ring (inner x the half
    diagonal) so the middle stays clear. Transparent. Make 2-3 seeds and swap them every 2 frames for the flicker."""
    from PIL import Image, ImageDraw
    rnd = random.Random(seed)
    ss = 2
    im = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(im)
    cx, cy = w * ss / 2, h * ss / 2
    R = math.hypot(cx, cy) * 1.05
    for _ in range(n):
        a = rnd.uniform(0, 2 * math.pi)
        r0 = R * rnd.uniform(inner, inner + 0.22)
        wid = rnd.uniform(0.002, 0.012)
        pts = [(cx + R * math.cos(a - wid), cy + R * math.sin(a - wid)), (cx + R * math.cos(a + wid), cy + R * math.sin(a + wid)),
               (cx + r0 * math.cos(a), cy + r0 * math.sin(a))]
        d.polygon(pts, fill=int(rnd.uniform(150, 255)))
    a_ = im.resize((w, h), Image.LANCZOS)
    rgb = Image.new("RGB", (w, h), colour)
    out_im = Image.merge("RGBA", (*rgb.split(), a_))
    out_im.save(out)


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


def swarm(name, t0, t1, sprites, n, emit, vel, gravity=2600.0, spin=(-720, 720), size=(60, 110), flip=True, seed=1,
          stagger=0.0, blend=None):
    """flying coins / balls (群予告, a payout): n image layers, each launched from a point in `emit` (x0, y0, x1, y1) with a
    velocity drawn from vel ((vx0, vx1), (vy0, vy1)) px/s, falling with `gravity` px/s2, spinning (deg/s) and, with flip,
    turning over (x scale follows |cos|, a coin seen edge-on). sprites: [(pc_path, px_size), ...] chosen at random.
    stagger: launches spread over that many seconds after t0. Per-frame linear keys; a sprite is cut when it leaves."""
    rnd = random.Random(seed)
    out = []
    for i in range(n):
        path, px = rnd.choice(sprites)
        sz = rnd.uniform(*size) / px * 100
        x, y = rnd.uniform(emit[0], emit[2]), rnd.uniform(emit[1], emit[3])
        vx, vy = rnd.uniform(*vel[0]), rnd.uniform(*vel[1])
        w_ = rnd.uniform(*spin)
        fl = rnd.uniform(3, 9) * (1 if rnd.random() < 0.5 else -1)          # turns per second
        ph = rnd.uniform(0, 1)
        ts = snapf(t0 + rnd.uniform(0, stagger))
        pk, rk, sk = [], [], []
        tend = t1
        for t in frames(ts, t1):
            dt = t - ts
            px_, py_ = x + vx * dt, y + vy * dt + 0.5 * gravity * dt * dt
            if py_ > H + 200 or px_ < -200 or px_ > W + 200:
                tend = t
                break
            pk.append([t, [round(px_, 1), round(py_, 1)], "linear"])
            rk.append([t, round(w_ * dt, 1), "linear"])
            if flip:
                sx = max(0.08, abs(math.cos(2 * math.pi * (fl * dt + ph))))
                sk.append([t, [round(sz * sx, 2), round(sz, 2)], "linear"])
        if len(pk) < 2:
            continue
        L = {"name": f"{name}_{i}", "kind": "image", "t0": ts, "t1": snapf(tend), "image": {"path": path},
             "tr": {"anchor": [px / 2, px / 2], "pos": pk, "rot": rk, "scale": sk if flip else [sz, sz]}}
        if blend:
            L["blend"] = blend
        out.append(L)
    return out
