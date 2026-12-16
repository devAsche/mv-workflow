"""grunge_letters.py - rough paint-marker lettering with paint drips, drawn in the cloud from any font (no model).

Built for 脳内777 (2026-12-16) to match the jacket title: white strokes laid down with a loaded marker/brush (ragged
edges, a few dry streaks and pinholes, specks of paint around the edges) and paint drips running down from the
bottoms of the strokes. The drips come out as their own mask so they can be another colour (the jacket's hot pink)
and be revealed downward in After Effects (Linear Wipe), i.e. the paint runs after the word lands.

Steps (all on boolean masks at the final pixel size):
  render()  font -> coverage, optional thickening (Stick is a thin font; the jacket strokes are fat)
  rough()   edges: blur + two octaves of noise, threshold at 0.5; dry streaks: long thin noise along the brush
            angle, cut mostly near the edges; pinholes; specks just outside the edges
  drips()   seeds on the bottom edges of strokes that are wide enough; each drip = a meniscus neck, a column that
            narrows and wobbles a little, and a round bulb; joined by blur + threshold (metaball-like), lengths are
            mixed (about a third are short stubs). Technique after the tapering-circle streak splats in
            cosmicpoi's "Paint Splatter Effect" devlog and common paint-drip lettering tutorials.

usage (as a module): make(text, font, size, ...) -> {"letters": RGBA, "drips": RGBA or None, "info": {...}, "glyphs": ...}.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi


def render(text, font_path, size, thicken=0, pad=None, tracking=0, shear=0.0):
    f = ImageFont.truetype(font_path, size)
    pad = pad if pad is not None else int(size * 0.5)
    widths = [f.getbbox(c)[2] - f.getbbox(c)[0] if c.strip() else size * 0.4 for c in text]
    xs, x = [], 0
    for c, w in zip(text, widths):
        xs.append(x)
        adv = f.getlength(c)
        x += adv + tracking
    top = min(f.getbbox(c)[1] for c in text if c.strip())
    bottom = max(f.getbbox(c)[3] for c in text if c.strip())
    W = int(x - tracking) + 2 * pad
    H = int(bottom - top) + 2 * pad + int(size * 0.9)  # room below for drips
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    for c, cx in zip(text, xs):
        d.text((pad + cx, pad - top), c, font=f, fill=255)
    a = np.asarray(im).astype(np.float32) / 255.0
    if thicken:
        a = ndi.grey_dilation(a, footprint=_disk(thicken))
    if shear:  # italic: x' = x + shear * (y_base - y), leaning right
        yb = pad + (bottom - top)
        a = ndi.affine_transform(a, [[1, 0], [-shear, 1]], offset=[0, shear * yb], order=1)
    return a, (pad, pad, W - pad, pad + int(bottom - top))


def _disk(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return (x * x + y * y) <= r * r


def _noise(shape, sigma, seed):
    n = ndi.gaussian_filter(np.random.default_rng(seed).standard_normal(shape).astype(np.float32), sigma)
    return n / (n.std() + 1e-6)


def _streak_noise(shape, angle, seed, along=16.0, across=1.1):
    H, W = shape
    S = int(np.hypot(H, W)) + 8
    n = ndi.gaussian_filter(np.random.default_rng(seed).standard_normal((S, S)).astype(np.float32), (across, along))
    n = ndi.rotate(n, angle, reshape=False, order=1, mode="reflect")
    y0, x0 = (S - H) // 2, (S - W) // 2
    n = n[y0:y0 + H, x0:x0 + W]
    return n / (n.std() + 1e-6)


def rough(a, seed=1, scale=1.0, edge=0.10, streaks=2.5, angle=-62, holes=2.5, specks=2.55, streak_len=9.0):
    """a: float coverage -> (ink mask, clean mask). Bigger `streaks`/`holes`/`specks` thresholds = fewer of them."""
    base = ndi.gaussian_filter(a, 1.6 * scale) > 0.5
    b = ndi.gaussian_filter(a, 2.0 * scale)
    n = _noise(a.shape, 2.0 * scale, seed) * edge + _noise(a.shape, 7.0 * scale, seed + 1) * edge
    m = ((b + n) > 0.5) & ndi.binary_dilation(base, structure=_disk(max(1, int(6 * scale))))
    dist = ndi.distance_transform_edt(m)
    near = np.clip(1 - dist / (16 * scale), 0, 1)
    st = _streak_noise(a.shape, angle, seed + 2, along=streak_len * scale, across=1.1 * scale)
    cut = (st > streaks - 0.8 * near) & (dist > 0)
    m &= ~cut
    m &= ~(_noise(a.shape, 1.0 * scale, seed + 3) > holes)
    out = ndi.distance_transform_edt(~base)
    sp = (_noise(a.shape, 1.3 * scale, seed + 4) > specks) & (out > 2 * scale) & (out < 16 * scale)
    return m | sp, base


def drips(base, seed=1, per100=1.2, maxlen=220, width=(14, 30), min_stroke=12, spacing=55, short=0.35, clear_below=110,
          low_only=0.0):
    """base: clean letter mask -> drip mask (only the part outside the letters, plus the neck overlap)."""
    r = np.random.default_rng(seed)
    H, W = base.shape
    core = ndi.binary_opening(base, iterations=2)
    below = np.zeros_like(core)
    below[:-1] = core[1:]
    bot = core & ~below
    solid = np.zeros_like(core)
    solid[8:] = ndi.binary_erosion(core, structure=np.ones((9, 1)))[:-8]  # ink at least ~8px above this pixel
    clear = int(clear_below) if clear_below else 0
    if clear:  # only the lowest edges drip: no ink further down the same column within `clear` px
        ink = core.astype(np.int32)
        below_sum = np.flipud(np.cumsum(np.flipud(ink), axis=0))  # ink at or below each row
        ahead = np.zeros_like(below_sum)
        ahead[:-clear] = below_sum[clear:]
        nxt = np.zeros_like(below_sum)
        nxt[:-1] = below_sum[1:]
        bot &= (nxt - ahead) == 0
    if low_only:  # seeds only in the lower part of the ink (a 7's top bar must not drip, or it reads as a Π)
        iy = np.nonzero(core.any(axis=1))[0]
        cut_y = iy.min() + low_only * (iy.max() - iy.min())
        bot[:int(cut_y)] = False
    ys, xs = np.nonzero(bot & solid)
    if len(xs) == 0:
        return np.zeros_like(base)
    n = max(2, int((xs.max() - xs.min()) / 100.0 * per100))
    chosen = []
    for i in r.permutation(len(xs)):
        x, y = int(xs[i]), int(ys[i])
        if any(abs(x - c) < spacing for c, _, _ in chosen):
            continue
        row = core[max(y - 2, 0)]
        lft, rgt = x, x
        while lft > 0 and row[lft - 1]:
            lft -= 1
        while rgt < W - 1 and row[rgt + 1]:
            rgt += 1
        sw = rgt - lft + 1
        if sw < min_stroke:
            continue
        chosen.append((x, y, sw))
        if len(chosen) >= n:
            break
    field = np.zeros((H, W), bool)
    for x, y, sw in chosen:
        w = min(sw * 0.6, r.uniform(*width))
        L = (r.uniform(0.10, 0.28) if r.random() < short else r.uniform(0.35, 1.0)) * maxlen
        L = max(4.0, min(L, H - y - w - 4))
        y0, y1 = max(0, int(y - 8)), min(H, int(y + L + w + 2))
        x0, x1 = max(0, int(x - w * 2)), min(W, int(x + w * 2))
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        t = ((yy - y) / L).clip(0, 1)
        ph = r.uniform(0, 6.28)
        wob = 2.5 * np.sin((yy - y) / 33.0 + ph) * t
        half = w / 2 * (1 - 0.3 * t)
        col = (np.abs(xx - x - wob) < half) & (yy >= y - 6) & (yy <= y + L)
        wob_end = 2.5 * np.sin(L / 33.0 + ph)
        bulb = ((xx - x - wob_end) ** 2 + (yy - (y + L)) ** 2) < (w * 0.6) ** 2
        neck = (np.abs(xx - x) < w * (0.95 - 0.55 * ((yy - y) / (w * 1.3)).clip(0, 1))) & (yy >= y - 6) & (yy <= y + w * 1.3)
        field[y0:y1, x0:x1] |= col | bulb | neck
    sm = ndi.gaussian_filter(field.astype(np.float32), 2.0) > 0.5
    return sm


def _fill(shape, ink):
    """ink: (r, g, b) or {"stops": [[hex, pct], ...], "angle": deg} (0 = left to right, -90 = top to bottom)."""
    H, W = shape
    if isinstance(ink, dict):
        stops = [(int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), p / 100.0) for h, p in ink["stops"]]
        ang = np.radians(ink.get("angle", 0))
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        u = (xx / max(W - 1, 1)) * np.cos(ang) - (yy / max(H - 1, 1)) * np.sin(ang)
        u = (u - u.min()) / (np.ptp(u) + 1e-6)
        out = np.zeros((H, W, 3), np.float32)
        ps = [p for *_, p in stops]
        for ch in range(3):
            out[..., ch] = np.interp(u, ps, [st[ch] for st in stops])
        return out.astype(np.uint8)
    out = np.zeros((H, W, 3), np.uint8)
    out[:] = ink
    return out


def make(text, font_path, size, seed=1, thicken=0, tracking=0, ink=(250, 238, 245), drip_rgb=(247, 3, 174),
         drip_kw=None, rough_kw=None, drips_on=True, per_glyph=False, shear=0.0):
    """-> dict: letters (RGBA), drips (RGBA or None), info; with per_glyph also 'glyphs': [(letters, drips)] on the same canvas."""
    a, box = render(text, font_path, size, thicken, tracking=tracking, shear=shear)
    scale = size / 240.0
    m, base = rough(a, seed=seed, scale=scale, **(rough_kw or {}))
    dk = dict(maxlen=220 * scale, width=(14 * scale, 30 * scale), min_stroke=12 * scale, spacing=55 * scale,
              clear_below=110 * scale)
    dk.update(drip_kw or {})
    d = drips(base, seed=seed + 50, **dk) if drips_on else np.zeros_like(base)
    ys, xs = np.nonzero(m | d)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    y0, x0 = max(0, y0 - 4), max(0, x0 - 4)
    y1, x1 = min(m.shape[0], y1 + 4), min(m.shape[1], x1 + 4)
    rgb_ink = _fill((y1 - y0, x1 - x0), ink)
    rgb_drip = _fill((y1 - y0, x1 - x0), drip_rgb)

    def rgba(mask, rgb):
        mk = ndi.gaussian_filter(mask.astype(np.float32), 0.6)[y0:y1, x0:x1]
        arr = np.zeros(mk.shape + (4,), np.uint8)
        arr[..., :3] = rgb
        arr[..., 3] = (mk * 255).clip(0, 255).astype(np.uint8)
        return Image.fromarray(arr, "RGBA")

    bys, bxs = np.nonzero(base)
    info = {"size": [int(x1 - x0), int(y1 - y0)],
            "ink_box": [int(bxs.min() - x0), int(bys.min() - y0), int(bxs.max() + 1 - x0), int(bys.max() + 1 - y0)],
            "ink_h": int(bys.max() + 1 - bys.min())}
    out = {"letters": rgba(m, rgb_ink), "drips": rgba(d, rgb_drip) if drips_on else None, "info": info}
    if per_glyph:
        lab, n = ndi.label(ndi.binary_dilation(base, structure=np.ones((1, 3))))
        # glyph regions: split the canvas by the advance of each character
        f = ImageFont.truetype(font_path, size)
        pad = int(size * 0.5)
        xs_adv, x = [], 0.0
        for c in text:
            xs_adv.append(x)
            x += f.getlength(c) + tracking
        xs_adv.append(x - tracking)
        bounds = [pad + v for v in xs_adv]
        cols = np.arange(m.shape[1])
        glyphs, gboxes = [], []
        for i in range(len(text)):
            lo, hi = bounds[i], bounds[i + 1]
            colmask = ((cols >= lo - 2) & (cols < hi + 2))[None, :]
            gm, gd = m & colmask, d & colmask
            glyphs.append((rgba(gm, rgb_ink), rgba(gd, rgb_drip) if drips_on else None))
            gys, gxs = np.nonzero(base & colmask)
            gboxes.append([int(gxs.min() - x0), int(gys.min() - y0), int(gxs.max() + 1 - x0), int(gys.max() + 1 - y0)]
                          if len(gxs) else None)
        out["glyphs"] = glyphs
        info["glyph_boxes"] = gboxes
    return out
