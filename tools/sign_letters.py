"""sign_letters.py - lettering in the looks of a gambling floor's own signage, drawn in the cloud from fonts (no model).

Built for 脳内777 (2026-12-16) after 凌さん said the white paint-drip brush letters were used for everything. Each look
comes from a real object of the place the words are about, so the words can change look by meaning while staying in
one world (magenta x black x gold):

  plain()    clean gothic for small lines and credit labels (the quiet voice)
  neon()     a glass tube from a mono-line rounded font: hot core, coloured tube, inner and wide outer glow
             (the usual neon recipe: GIMP's Neon logo script / python-neon-text = tube + stacked blurs)
  led()      a dot-matrix panel from a pixel font rendered on its own grid: lit dots with glow, unlit dots, black housing
             (slot machine / boat-race / odds boards)
  sprites()  the same dot grid drawn with objects (silver pachinko balls, medals) instead of dots
  pachi()    pachinko cut-in letters ("パチ文字"): metallic gradient with a sharp horizon line, bevel light, dark inner line,
             a coloured or white rim, black outer edge and a drop shadow; colour steps white < blue < green < red < gold
  newsprint()black heavy letters printed on an off-white paper slip with halftone grain and a mis-registered red plate
             (a racing paper headline)
  stripes()  heavy italic white letters with a black edge over six frame-colour stripes (boat-race frame colours)
  speed()    heavy italic letters with fading motion copies behind (a fast pass)
  crt()      screen letters: RGB split, scan lines, glow (looking at a monitor)
  pockets()  one glyph per roulette pocket (alternating colours, gold divider), for a ring of words

Every function returns {"letters": RGBA, "drips": None, "info": {...}} and, with per_glyph, "glyphs": [(RGBA, None), ...]
on the same canvas, the same shape as grunge_letters.make(), so a timeline can swap one for the other. info.ink_box is
the box of the letter bodies only (glow, panels and shadows lie outside it), so a given display height gives the same
letter height in every look.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi


# ------------------------------------------------------------------ shared
def _hex(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def _layout(text, f, tracking):
    xs, x = [], 0.0
    for c in text:
        xs.append(x)
        x += f.getlength(c) + tracking
    return xs, x - tracking


def text_mask(text, font_path, size, pad, tracking=0.0, shear=0.0, aa=True):
    """-> float mask (H, W) in 0..1, body box (x0, y0, x1, y1), glyph x bounds [(lo, hi)] in canvas pixels."""
    f = ImageFont.truetype(font_path, size)
    xs, adv = _layout(text, f, tracking)
    tops = [f.getbbox(c)[1] for c in text if c.strip()]
    bots = [f.getbbox(c)[3] for c in text if c.strip()]
    top, bot = min(tops), max(bots)
    sh_extra = int(abs(shear) * (bot - top)) + 2
    W, H = int(adv) + 2 * pad + sh_extra, int(bot - top) + 2 * pad
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    if not aa:
        d.fontmode = "1"
    for c, cx in zip(text, xs):
        d.text((pad + cx, pad - top), c, font=f, fill=255)
    a = np.asarray(im).astype(np.float32) / 255.0
    bounds = [(pad + xs[i], pad + (xs[i + 1] if i + 1 < len(xs) else adv)) for i in range(len(text))]
    if shear:  # italic: the top leans right, the baseline stays put
        yb = pad + (bot - top)
        a = ndi.affine_transform(a, [[1, 0], [shear, 1]], offset=[0, -shear * yb], order=1)
    return a, bounds


def _crop_info(alpha, body, pad_px=2):
    """crop canvas to everything visible; ink box = body mask box in the cropped canvas."""
    ys, xs = np.nonzero(alpha > 0.004)
    y0, y1 = max(0, ys.min() - pad_px), min(alpha.shape[0], ys.max() + 1 + pad_px)
    x0, x1 = max(0, xs.min() - pad_px), min(alpha.shape[1], xs.max() + 1 + pad_px)
    bys, bxs = np.nonzero(body > 0.5)
    ink = [int(bxs.min() - x0), int(bys.min() - y0), int(bxs.max() + 1 - x0), int(bys.max() + 1 - y0)]
    return (y0, y1, x0, x1), {"size": [int(x1 - x0), int(y1 - y0)], "ink_box": ink, "ink_h": int(ink[3] - ink[1])}


def _to_img(rgb, a, crop):
    y0, y1, x0, x1 = crop
    arr = np.zeros((y1 - y0, x1 - x0, 4), np.uint8)
    arr[..., :3] = np.clip(rgb[y0:y1, x0:x1], 0, 255).astype(np.uint8)
    arr[..., 3] = np.clip(a[y0:y1, x0:x1] * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


class _Comp:
    """premultiplied 'over' compositing on a float canvas."""

    def __init__(self, shape):
        self.c = np.zeros(shape + (3,), np.float32)
        self.a = np.zeros(shape, np.float32)

    def over(self, rgb, a):
        a = np.clip(a, 0, 1)
        rgb = np.broadcast_to(np.asarray(rgb, np.float32), self.c.shape)
        self.c = rgb * a[..., None] + self.c * (1 - a[..., None])
        self.a = a + self.a * (1 - a)

    def add(self, rgb, a):
        """light: adds colour, alpha grows like screen."""
        a = np.clip(a, 0, 1)
        rgb = np.broadcast_to(np.asarray(rgb, np.float32), self.c.shape)
        self.c = np.minimum(255.0, self.c + rgb * a[..., None])
        self.a = 1 - (1 - self.a) * (1 - a)

    def straight(self):
        return self.c / np.maximum(self.a, 1e-4)[..., None], self.a


def _blur(a, sigma):
    """wide blurs at quarter size."""
    if sigma < 6:
        return ndi.gaussian_filter(a, sigma)
    q = 4
    h, w = a.shape
    small = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((max(1, w // q), max(1, h // q)), Image.BILINEAR),
                       np.float32) / 255.0
    small = ndi.gaussian_filter(small, sigma / q)
    return np.asarray(Image.fromarray((small * 255).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BILINEAR),
                      np.float32) / 255.0


def _grow(m, r):
    """anti-aliased dilation of a mask by r pixels (distance transform)."""
    d = ndi.distance_transform_edt(m < 0.5)
    return np.clip(r + 0.5 - d, 0, 1)


def _glyph_split(out, layers_fn, bounds, crop, shape):
    """per-glyph images: run layers_fn with a column mask for each glyph (and its index: a board belongs to glyph 0)."""
    cols = np.arange(shape[1])[None, :]
    gl = []
    for gi, (lo, hi) in enumerate(bounds):
        cm = ((cols >= lo - 1) & (cols < hi + 1)).astype(np.float32)
        rgb, a = layers_fn(cm, gi)
        gl.append((_to_img(rgb, a, crop), None))
    out["glyphs"] = gl


def _glyph_boxes(body, bounds, crop):
    y0, _, x0, _ = crop
    cols = np.arange(body.shape[1])[None, :]
    boxes = []
    for lo, hi in bounds:
        m = (body > 0.5) & (cols >= lo - 1) & (cols < hi + 1)
        ys, xs = np.nonzero(m)
        boxes.append([int(xs.min() - x0), int(ys.min() - y0), int(xs.max() + 1 - x0), int(ys.max() + 1 - y0)] if len(xs) else None)
    return boxes


def _finish(body, layers_fn, bounds, per_glyph):
    rgb, a = layers_fn(np.ones_like(body), None)
    crop, info = _crop_info(a, body)
    out = {"letters": _to_img(rgb, a, crop), "drips": None, "info": info}
    if per_glyph:
        _glyph_split(out, layers_fn, bounds, crop, body.shape)
        info["glyph_boxes"] = _glyph_boxes(body, bounds, crop)
    return out


# ------------------------------------------------------------------ looks
def plain(text, font_path, size, color="#ffffff", tracking=0.0, per_glyph=False, halo=0.0):
    """clean letters; halo > 0 adds a faint dark soft edge (alpha) for busy backgrounds."""
    pad = int(size * 0.3)
    m, bounds = text_mask(text, font_path, size, pad, tracking)

    def layers(cm, gi=None):
        c = _Comp(m.shape)
        if halo:
            c.over((0, 0, 0), _blur(m * cm, size * 0.08) * halo)
        c.over(_hex(color), m * cm)
        return c.straight()
    return _finish(m, layers, bounds, per_glyph)


def neon(text, font_path, size, tube="#ff3fc8", core="#fff0fb", glow=1.0, tracking=0.0, per_glyph=False, backing=0.0,
         glow_rgb=None):
    """glass tube neon. backing > 0 lays a soft dark plate behind the glow (a sign board), alpha = backing.
    glow_rgb: colour of the light around the tube (default = tube); a pale tube with a saturated glow reads best on a
    background of the same hue."""
    sw_guess = size * 0.09
    pad = int(size * 0.75)
    m, bounds = text_mask(text, font_path, size, pad, tracking)
    dist = ndi.distance_transform_edt(m > 0.5)
    sw = max(2.0, 2.0 * np.percentile(dist[m > 0.5], 90)) if (m > 0.5).any() else sw_guess
    core_m = np.clip((dist - sw * 0.28) / max(1.0, sw * 0.12), 0, 1)
    core_m = ndi.gaussian_filter(core_m, max(0.6, sw * 0.08))
    t = _hex(tube)
    gc = _hex(glow_rgb) if glow_rgb else t

    def layers(cm, gi=None):
        mm = m * cm
        c = _Comp(m.shape)
        if backing:
            c.over((8, 0, 6), _blur(_grow(mm, sw * 3.0), sw * 2.5) * backing)
        c.add(gc, _blur(mm, sw * 4.5) * 0.85 * glow)               # wide room glow
        c.add(gc, _blur(mm, sw * 1.4) * 0.9 * glow)                # glow hugging the tube
        c.over(np.minimum(255, t * 1.08 + 18), mm)                 # the tube
        c.over(_hex(core), core_m * cm * 0.95)                     # white-hot middle of the tube
        return c.straight()
    out = _finish(m, layers, bounds, per_glyph)
    out["info"]["stroke"] = round(float(sw), 1)
    return out


def _grid(text, font_path, grid, tracking_cells=1):
    """the text on the pixel font's own grid -> bool cells (h, w) and glyph column bounds in cells."""
    f = ImageFont.truetype(font_path, grid)
    xs, adv = _layout(text, f, tracking_cells)
    top = min(f.getbbox(c)[1] for c in text if c.strip())
    bot = max(f.getbbox(c)[3] for c in text if c.strip())
    im = Image.new("L", (int(adv) + 2, bot - top + 2), 0)
    d = ImageDraw.Draw(im)
    d.fontmode = "1"
    for c, cx in zip(text, xs):
        d.text((1 + cx, 1 - top), c, font=f, fill=255)
    g = np.asarray(im) > 127
    ys, xs_ = np.nonzero(g)
    g = g[ys.min():ys.max() + 1]
    bounds = [(1 + xs[i], 1 + (xs[i + 1] if i + 1 < len(xs) else adv)) for i in range(len(text))]
    return g, bounds


def _stamp(cell, r_frac, soft=1.2):
    yy, xx = np.mgrid[0:cell, 0:cell].astype(np.float32) + 0.5 - cell / 2.0
    r = np.sqrt(xx ** 2 + yy ** 2)
    return np.clip((cell * r_frac - r) / soft + 0.5, 0, 1)


def led(text, font_path, cell=14, on="#ffb020", off_alpha=0.16, grid=16, tracking_cells=1, margin_cells=1.5,
        panel=0.82, glow=1.0, per_glyph=False):
    """dot-matrix board. cell = pixel pitch of one dot at the final size (scale the layer to fit the display height)."""
    g, gb = _grid(text, font_path, grid, tracking_cells)
    mc = int(round(margin_cells * cell))
    pad = mc + int(cell * 2.5)
    gh, gw = g.shape
    H, W = gh * cell + 2 * pad, gw * cell + 2 * pad
    st = _stamp(cell, 0.40)
    lit = np.zeros((H, W), np.float32)
    unl = np.zeros((H, W), np.float32)
    lit[pad:pad + gh * cell, pad:pad + gw * cell] = np.kron(g.astype(np.float32), st)
    unl[pad:pad + gh * cell, pad:pad + gw * cell] = np.kron((~g).astype(np.float32), st)
    hot = np.zeros((H, W), np.float32)
    hot[pad:pad + gh * cell, pad:pad + gw * cell] = np.kron(g.astype(np.float32), _stamp(cell, 0.18, 1.6))
    box = np.zeros((H, W), np.float32)
    box[pad - mc:pad + gh * cell + mc, pad - mc:pad + gw * cell + mc] = 1.0
    box = ndi.gaussian_filter(box, 1.0)
    col = _hex(on)
    bounds = [(pad + lo * cell, pad + hi * cell) for lo, hi in gb]
    body = ndi.binary_closing(lit > 0.5, structure=np.ones((cell + 1, cell + 1)))

    def layers(cm, gi=None):
        c = _Comp((H, W))
        if panel and gi in (None, 0):                               # the board comes with the first glyph
            c.over((10, 6, 12), box * panel)
            c.over((40, 30, 44), unl * off_alpha * 3.0 * box)       # unlit dots on the housing
        c.add(col, _blur(lit * cm, cell * 1.1) * 0.7 * glow)
        c.over(col, lit * cm)
        c.over(np.minimum(255, col * 0.35 + 180), hot * cm * 0.85)
        return c.straight()
    out = _finish(body.astype(np.float32), layers, bounds, per_glyph)
    out["info"]["cell"] = cell
    return out


def sprites(text, font_path, sprite_path, cell=30, grid=16, tracking_cells=2, jitter=0.10, size_jitter=0.10,
            rotate=False, seed=1, shadow=0.55, per_glyph=False):
    """the dot grid drawn with objects (silver balls, medals); per_glyph gives one image per character."""
    rng = np.random.default_rng(seed)
    g, gb = _grid(text, font_path, grid, tracking_cells)
    spr = Image.open(sprite_path).convert("RGBA")
    pad = cell * 2
    gh, gw = g.shape
    H, W = gh * cell + 2 * pad, gw * cell + 2 * pad
    rgb_l, a_l, body = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    owner = np.full((H, W), -1, np.int32)
    cell_bounds = [(lo, hi) for lo, hi in gb]
    order = [(y, x) for y in range(gh) for x in range(gw) if g[y, x]]
    rng.shuffle(order)                                           # random stacking order: objects overlap naturally
    pieces = []
    for y, x in order:
        s = cell * (1.12 + rng.uniform(-size_jitter, size_jitter))
        im = spr.resize((int(s), int(s)), Image.LANCZOS)
        if rotate:
            im = im.rotate(float(rng.uniform(0, 360)), resample=Image.BICUBIC)
        cx = pad + (x + 0.5 + rng.uniform(-jitter, jitter)) * cell
        cy = pad + (y + 0.5 + rng.uniform(-jitter, jitter)) * cell
        gi = next((i for i, (lo, hi) in enumerate(cell_bounds) if lo - 1 <= x < hi - 1), len(cell_bounds) - 1)
        pieces.append((im, int(cx - im.width / 2), int(cy - im.height / 2), gi))
    bounds = [(pad + (lo - 1) * cell, pad + (hi - 1) * cell) for lo, hi in gb]

    def layers(cm, gi=None):
        keep = cm[0] > 0.5
        c = _Comp((H, W))
        sh = np.zeros((H, W), np.float32)
        for im, px, py, gi in pieces:
            if not keep[min(W - 1, max(0, px + im.width // 2))]:
                continue
            a = np.asarray(im, np.float32)[..., 3] / 255.0
            sh[py + int(cell * 0.12):py + int(cell * 0.12) + im.height, px:px + im.width] = np.maximum(
                sh[py + int(cell * 0.12):py + int(cell * 0.12) + im.height, px:px + im.width], a)
        c.over((0, 0, 0), _blur(sh, cell * 0.25) * shadow)
        for im, px, py, gi in pieces:
            if not keep[min(W - 1, max(0, px + im.width // 2))]:
                continue
            arr = np.asarray(im, np.float32)
            sub = _Comp(arr.shape[:2])
            sub.c, sub.a = c.c[py:py + im.height, px:px + im.width], c.a[py:py + im.height, px:px + im.width]
            sub.over(arr[..., :3], arr[..., 3] / 255.0)
            c.c[py:py + im.height, px:px + im.width], c.a[py:py + im.height, px:px + im.width] = sub.c, sub.a
        return c.straight()
    for im, px, py, gi in pieces:
        body[py + im.height // 6:py + im.height * 5 // 6, px + im.width // 6:px + im.width * 5 // 6] = 1.0
    return _finish(body, layers, bounds, per_glyph)


PACHI = {   # fill stops (top -> bottom, sharp horizon at 50 %), inner line, rim
    "white": (["#ffffff", "#f2f2f6", "#c9c9d6", "#8d8da2", "#ffffff", "#d8d8e4"], "#2a2a3a", "#ffffff"),
    "blue": (["#e8f7ff", "#7fd0ff", "#2c86ff", "#0b2a8a", "#8fe0ff", "#2a64e0"], "#06124a", "#ffffff"),
    "green": (["#eaffea", "#8ff59a", "#20c84a", "#065a22", "#9cff9c", "#18a83e"], "#032a10", "#ffffff"),
    "pink": (["#ffe6f7", "#ff8ad8", "#f703ae", "#6a0048", "#ff9be2", "#e0109e"], "#3a0026", "#ffffff"),
    "gold": (["#fffbe0", "#ffe680", "#ffc21a", "#7a4600", "#fff0a0", "#e0a010"], "#3a1f00", "#fff6d0"),
}


def _metal(shape, y0, y1, stops):
    """vertical metal: stops at 0, 0.2, 0.49 | 0.51 (horizon), 0.75, 1.0 of the letter height."""
    H, W = shape
    ps = [0.0, 0.22, 0.495, 0.505, 0.78, 1.0]
    u = np.clip((np.arange(H, dtype=np.float32) - y0) / max(1.0, (y1 - y0)), 0, 1)
    cols = np.stack([np.interp(u, ps, [_hex(s)[ch] for s in stops]) for ch in range(3)], -1)
    return np.broadcast_to(cols[:, None, :], (H, W, 3)).astype(np.float32)


def pachi(text, font_path, size, color="gold", tracking=0.0, shear=0.0, per_glyph=False, rim=None, edge="#0a0008"):
    stops, inner, rim_c = PACHI[color]
    rim_c = rim or rim_c
    r1, r2, r3 = size * 0.022, size * 0.055, size * 0.085
    pad = int(size * 0.3 + r3)
    m, bounds = text_mask(text, font_path, size, pad, tracking, shear)
    ys = np.nonzero(m.max(axis=1) > 0.5)[0]
    fill = _metal(m.shape, ys.min(), ys.max() + 1, stops)
    # bevel: light from the upper left on the blurred letter as a height field
    hgt = ndi.gaussian_filter(m, size * 0.03)
    gy, gx = np.gradient(hgt)
    shade = np.clip(0.5 + (-gx * -0.7 + -gy * -0.7) * size * 0.06, 0, 1)
    fill = np.clip(fill * (0.82 + 0.36 * shade[..., None]), 0, 255)
    g1, g2, g3 = _grow(m, r1), _grow(m, r2), _grow(m, r3)
    sh = np.roll(np.roll(g3, int(size * 0.05), 0), int(size * 0.03), 1)

    def layers(cm, gi=None):
        c = _Comp(m.shape)
        c.over((0, 0, 0), _blur(sh * cm, size * 0.03) * 0.7)
        c.over(_hex(edge), g3 * cm)
        c.over(_hex(rim_c), g2 * cm)
        c.over(_hex(inner), g1 * cm)
        c.over(fill, m * cm)
        gloss = m * cm * np.clip(1.0 - (np.arange(m.shape[0])[:, None] - ys.min()) / max(1, (ys.max() - ys.min()) * 0.45), 0, 1) * 0.28
        c.over((255, 255, 255), gloss)
        return c.straight()
    return _finish(m, layers, bounds, per_glyph)


def newsprint(text, font_path, size, ink="#111111", plate="#f703ae", paper="#efe8da", tracking=0.0, seed=3, per_glyph=False):
    """black letters on a paper slip; a second plate (pink) printed a few pixels off; halftone grain on the paper."""
    rng = np.random.default_rng(seed)
    pad = int(size * 0.32)
    m, bounds = text_mask(text, font_path, size, pad, tracking)
    H, W = m.shape
    ys, xs = np.nonzero(m > 0.5)
    slip = np.zeros_like(m)
    slip[max(0, ys.min() - int(size * 0.16)):ys.max() + int(size * 0.16), max(0, xs.min() - int(size * 0.2)):xs.max() + int(size * 0.2)] = 1
    slip = ndi.gaussian_filter(slip, 0.8)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dots = (np.sin(xx * 0.9) * np.sin(yy * 0.9) > 0.55).astype(np.float32)
    grain = ndi.gaussian_filter(rng.random((H, W)).astype(np.float32), 1.0)
    paper_rgb = _hex(paper)[None, None, :] * (0.93 + 0.1 * grain[..., None]) - dots[..., None] * 14
    off = np.roll(np.roll(m, int(size * 0.035), 1), int(size * 0.02), 0)
    ink_m = np.clip(m - (grain < 0.35) * 0.25 * m, 0, 1)

    def layers(cm, gi=None):
        c = _Comp(m.shape)
        c.over((0, 0, 0), _blur(np.roll(slip, int(size * 0.05), 0) * cm[:1].repeat(H, 0), size * 0.05) * 0.55)
        c.over(paper_rgb, slip * cm)
        c.over(_hex(plate), off * cm * 0.9)
        c.over(_hex(ink), ink_m * cm)
        return c.straight()
    return _finish(m, layers, bounds, per_glyph)


BOAT = ["#ffffff", "#111111", "#e8202a", "#1e5ee6", "#ffd400", "#1fa64a"]   # frame colours 1..6


def stripes(text, font_path, size, fill="#ffffff", edge="#0a0008", shear=0.22, tracking=0.0, per_glyph=False):
    pad = int(size * 1.7)
    m, bounds = text_mask(text, font_path, size, pad, tracking, shear)
    H, W = m.shape
    ys, xs = np.nonzero(m > 0.5)
    band = np.zeros((H, W, 3), np.float32)
    band_a = np.zeros((H, W), np.float32)
    y0, y1 = ys.min() + (ys.max() - ys.min()) * 0.30, ys.min() + (ys.max() - ys.min()) * 0.86
    hstep = (y1 - y0) / 6.0
    for i, col in enumerate(BOAT):
        a, b = int(y0 + i * hstep), int(y0 + (i + 1) * hstep)
        band[a:b, :] = _hex(col)
        band_a[a:b, max(0, xs.min() - int(size * 1.0)):xs.max() + int(size * 0.4)] = 1
    fade = np.clip((np.arange(W) - (xs.min() - size * 1.0)) / (size * 0.6), 0, 1)[None, :]
    band_a = band_a * fade
    g = _grow(m, size * 0.06)

    def layers(cm, gi=None):
        c = _Comp(m.shape)
        c.over((0, 0, 0), _blur(np.roll(g, int(size * 0.04), 0) * cm, size * 0.03) * 0.6)
        c.over(band, band_a * cm * 0.92)
        c.over(_hex(edge), g * cm)
        c.over(_hex(fill), m * cm)
        return c.straight()
    return _finish(m, layers, bounds, per_glyph)


def speed(text, font_path, size, fill="#ffffff", trail="#f703ae", edge="#0a0008", shear=0.2, copies=5, step=0.17,
          tracking=0.0, per_glyph=False):
    pad = int(size * 0.3 + size * step * copies)
    m, bounds = text_mask(text, font_path, size, pad, tracking, shear)
    g = _grow(m, size * 0.045)

    def layers(cm, gi=None):
        c = _Comp(m.shape)
        for k in range(copies, 0, -1):
            sm = np.roll(m * cm, -int(size * step * k), 1)
            sm = ndi.uniform_filter1d(sm, int(size * step * 1.4) + 1, axis=1)
            c.over(_hex(trail), sm * (0.95 - 0.16 * k))
        c.over(_hex(edge), g * cm)
        c.over(_hex(fill), m * cm)
        return c.straight()
    return _finish(m, layers, bounds, per_glyph)


def crt(text, font_path, size, color="#eafcff", split=0.022, line_px=4, tracking=0.0, per_glyph=False):
    pad = int(size * 0.45)
    m, bounds = text_mask(text, font_path, size, pad, tracking)
    H, W = m.shape
    dx = max(2, int(size * split))
    scan = (0.62 + 0.38 * ((np.arange(H) // max(1, line_px // 2)) % 2 == 0))[:, None].astype(np.float32)
    col = _hex(color)

    def layers(cm, gi=None):
        mm = m * cm
        c = _Comp(m.shape)
        c.over((0, 0, 0), _blur(_grow(mm, size * 0.04), size * 0.05) * 0.55)
        c.add(col * np.array([0.3, 0.9, 1.0]), _blur(mm, size * 0.12) * 0.55)
        c.add((255, 30, 90), np.roll(mm, -dx, 1) * scan)
        c.add((40, 255, 120), mm * scan * 0.9)
        c.add((40, 110, 255), np.roll(mm, dx, 1) * scan)
        c.over(col, mm * scan * 0.55)
        return c.straight()
    return _finish(m, layers, bounds, per_glyph)


def pockets(text, font_path, size, colors=("#f703ae", "#141014"), divider="#e5b84a", ink="#ffffff", gap=0.10):
    """one glyph per roulette pocket; always per glyph (a ring places each pocket on its own)."""
    f = ImageFont.truetype(font_path, size)
    cw, ch = int(size * 1.18), int(size * 1.42)
    n = len(text)
    pad = int(size * 0.2)
    W, H = n * cw + int((n - 1) * size * gap) + 2 * pad, ch + 2 * pad
    body = np.zeros((H, W), np.float32)
    canv = []
    bounds = []
    for i, chr_ in enumerate(text):
        x0 = pad + i * (cw + int(size * gap))
        bounds.append((x0, x0 + cw))
        im = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(im)
        bb = f.getbbox(chr_)
        d.text((x0 + (cw - (bb[2] - bb[0])) / 2 - bb[0], pad + (ch - (bb[3] - bb[1])) / 2 - bb[1]), chr_, font=f, fill=255)
        gm = np.asarray(im, np.float32) / 255.0
        pocket = np.zeros((H, W), np.float32)
        pocket[pad:pad + ch, x0:x0 + cw] = 1.0
        canv.append((gm, ndi.gaussian_filter(pocket, 0.8), colors[i % len(colors)]))
        body = np.maximum(body, gm)
    bw = max(2, int(size * 0.06))

    def layers(cm, gi=None):
        c = _Comp((H, W))
        for gm, pocket, colr in canv:
            if (pocket * cm).max() < 0.5:
                continue
            c.over(_hex(divider), _grow(pocket, bw) * cm)
            c.over(_hex(colr), pocket * cm)
            c.over(_hex(ink), gm * cm)
        return c.straight()
    out = _finish(body, layers, bounds, True)
    return out


def banner(text, font_path, size, ink="#ffffff", band="#0a0008", rule="#ffffff", shear=0.18, tracking=0.0, seed=5,
           tilt=0.0, per_glyph=False):
    """white italic letters on a black slanted band with ragged brushed ends and thin white rules along it
    (the credit band of the 脳内777 jacket)."""
    rng = np.random.default_rng(seed)
    pad = int(size * 0.9)
    m, bounds = text_mask(text, font_path, size, pad, tracking, shear)
    H, W = m.shape
    ys, xs = np.nonzero(m > 0.5)
    y0, y1 = ys.min() - size * 0.22, ys.max() + size * 0.22
    x0, x1 = xs.min() - size * 0.45, xs.max() + size * 0.45
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    sl = ((y0 + y1) / 2 - yy) * shear                      # the band's ends lean with the letters
    edge = ndi.gaussian_filter1d(rng.normal(0, 1, H).astype(np.float32), 2.0) * size * 0.06
    inside_x = (xx - sl >= x0 + edge[:, None]) & (xx - sl <= x1 - edge[::-1, None])
    inside_y = (yy >= y0) & (yy <= y1)
    b = (inside_x & inside_y).astype(np.float32)
    # dry-brush streaks along the band near its ends
    streak = ndi.gaussian_filter(rng.random((H, W)).astype(np.float32), (0.8, 18))
    endzone = np.clip(1 - np.minimum(np.abs(xx - sl - x0), np.abs(xx - sl - x1)) / (size * 0.5), 0, 1)
    b = np.clip(b - (streak < 0.47) * endzone * b, 0, 1)
    b = ndi.gaussian_filter(b, 0.7)
    lw = max(2, int(size * 0.035))
    rules = np.zeros_like(b)
    for yc in (y0 - size * 0.08, y1 + size * 0.08):
        rules[int(yc):int(yc) + lw, :] = 1
    rules *= ((xx - sl >= x0 + size * 0.15) & (xx - sl <= x1 - size * 0.15)).astype(np.float32)

    def layers(cm, gi=None):
        c = _Comp(m.shape)
        if gi in (None, 0):
            c.over(_hex(band), b * 0.92)
            c.over(_hex(rule), rules * 0.9)
        c.over(_hex(ink), m * cm)
        return c.straight()
    return _finish(m, layers, bounds, per_glyph)
