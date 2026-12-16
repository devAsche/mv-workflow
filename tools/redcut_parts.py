"""redcut_parts.py - motion parts for the red / black / white "cut-heavy" vocaloid-MV look, as build_kinetic.jsx layers.

Worked out on 2026-12-16 from a frame-by-frame study of a reference MV (24 fps): what happens on a cut, how the big
lettering enters and leaves, the grey flicker, the red posterised silhouette, the white one-frame flash, the vertical
self-displacement glitch, the letterbox. Song-neutral: no lyrics in here. Times are song seconds.

Parts (each returns a list of layers, bottom first)
  set_fps(fps)                          24 for this look (the reference is 24 fps; hard, slightly stepped motion)
  letterbox(t0, t1, bar=0.036)          black bars top and bottom (3.6 % of the height each in the reference)
  drift(t0, t1, ...)                    slow push of everything below (adjustment layer Transform): scale s0 -> s1, a little rotation
  grey(t, frames=2)                     the whole frame drops to grey for a couple of frames (Tint 100 %) - used on both sides of a cut
  flash(t, frames=1)                    a pure white frame (the reference puts one on the first frame of many intro cuts)
  red_poster(t0, t1, level)             threshold to black / red (Threshold, then Tint black->black white->red)
  vglitch(t0, t1, amount)               vertical self-displacement (the picture displaced by its own luminance, vertical only)
  tear_fx(t0, t1, height)               vertical tearing in strips (Wave Warp noise) for one layer, e.g. a word as it leaves
  blade(word_geom, ...)                 big white lettering from blade_type geometry, hard-cut in, optional slide in / out
  star4(x, y, r, ...)                   a 4-point star (concave diamond), white or black, with a 2-frame twinkle
Effect parameters are addressed by matchName (AE UI is Japanese); the indices were read on the PC with fx_names.jsx.
"""
import math, random

FPS = 24.0
F = 1.0 / FPS
W, H = 1920, 1080


def set_fps(fps):
    global FPS, F
    FPS, F = float(fps), 1.0 / float(fps)


def snapf(t):
    return round(round(t * FPS) / FPS, 5)


def gblur(px):
    return {"m": "ADBE Gaussian Blur 2", "p": {"ADBE Gaussian Blur 2-0001": px, "ADBE Gaussian Blur 2-0003": 1}}


def tear_fx(t0, t1, height=(0, 60), width=90, speed=3.0, wave=2):
    """Vertical tearing (columns pushed up and down): Wave Warp travelling sideways so the displacement is vertical.
    wave 2 = square (chunky strips, closest to the reference), 8 = noise (thin strands). Pinning 1 = none (AE 25)."""
    return {"m": "ADBE Wave Warp", "p": {"ADBE Wave Warp-0001": wave, "ADBE Wave Warp-0003": width, "ADBE Wave Warp-0004": 90,
                                         "ADBE Wave Warp-0005": speed, "ADBE Wave Warp-0006": 1,
                                         "ADBE Wave Warp-0002": [[snapf(t0), height[0], "hold"], [snapf(t0 + F), height[1] * 0.4, "hold"],
                                                                 [snapf(t0 + 2 * F), height[1], "hold"]]}}


def adj(name, t0, t1, fx):
    return {"name": name, "kind": "solid", "adjustLayer": True, "solid": {"color": "#ffffff"}, "t0": snapf(t0), "t1": snapf(t1), "fx": fx}


def letterbox(t0, t1, name="letterbox", bar=0.036):
    b = round(H * bar)
    return [{"name": f"{name}_{k}", "kind": "shape", "t0": t0, "t1": t1,
             "shape": {"rect": {"size": [W + 40, b * 2]}, "fill": "#000000"}, "tr": {"pos": [W / 2, y]}}
            for k, y in (("top", 0), ("bot", H))]


def drift(t0, t1, name, s0=100.0, s1=104.0, r0=0.0, r1=0.6, pos0=(W / 2, H / 2), pos1=None):
    """Transform effect on an adjustment layer: everything below pushes in slowly (linear, never stops)."""
    pos1 = pos1 or pos0
    return [adj(name, t0, t1, [{"m": "ADBE Geometry2", "p": {
        "ADBE Geometry2-0002": [[t0, list(pos0), "linear"], [t1, list(pos1), "linear"]],
        "ADBE Geometry2-0003": [[t0, s0, "linear"], [t1, s1, "linear"]],
        "ADBE Geometry2-0007": [[t0, r0, "linear"], [t1, r1, "linear"]]}}])]


def grey(t, name, frames=2):
    """Everything below goes grey for `frames` frames (Tint, amount 100 %)."""
    return [adj(name, t, t + frames * F, [{"m": "ADBE Tint", "p": {"ADBE Tint-0003": 100}}])]


def flash(t, name, frames=1, color="#ffffff"):
    return [{"name": name, "kind": "solid", "solid": {"color": color}, "t0": snapf(t), "t1": snapf(t + frames * F)}]


def red_poster(t0, t1, name, level=110, red="#e8001a", blur=0):
    """Hard two-tone silhouette: Threshold then Tint (black stays black, white becomes red).
    level is on the 0-255 scale of the effect panel; AE 25's scripting takes it as 0-1 (fx_names.jsx: default 0.5).
    blur: px of Gaussian blur before the threshold, so the shapes come out chunky (the reference's look) and not line art."""
    pre = [gblur(blur)] if blur else []
    return [adj(name, t0, t1, pre + [{"m": "ADBE Threshold2", "p": {"ADBE Threshold2-0001": round(level / 255.0, 4)}},
                               {"m": "ADBE Tint", "p": {"ADBE Tint-0002": red, "ADBE Tint-0003": 100}}])]


def vglitch(t0, t1, name, amount=(0, 400), layer_index=None):
    """Self displacement, vertical only (frog96's 'self displacement map'): the picture below is displaced by its own
    luminance. amount: max vertical displacement at t0 and at t1 (eased in)."""
    # popup values (AE 25, checked with fx_names.jsx): 1 red 2 green 3 blue 4 alpha 5 luminance ... 11 off
    p = {"ADBE Displacement Map-0002": 11,       # use for horizontal: off
         "ADBE Displacement Map-0003": 0,        # max horizontal
         "ADBE Displacement Map-0004": 5,        # use for vertical: luminance
         "ADBE Displacement Map-0005": [[t0, amount[0], "in"], [t1, amount[1], "linear"]]}
    if layer_index is not None:
        p["ADBE Displacement Map-0001"] = layer_index
    return [adj(name, t0, t1, [{"m": "ADBE Displacement Map", "p": p}])]


def star4(x, y, r, name, t0, t1, color="#ffffff", waist=0.18, twinkle=None, rot=0, blur=0):
    """4-point star: tips at r, waist at r*waist (concave sides). twinkle: [t...] times where it pops 140 % for 2 frames."""
    pts = []
    for k in range(8):
        a = math.pi / 4 * k - math.pi / 2
        rr = r if k % 2 == 0 else r * waist
        pts.append([round(rr * math.cos(a), 2), round(rr * math.sin(a), 2)])
    L = {"name": name, "kind": "shape", "t0": t0, "t1": t1,
         "shape": {"groups": [{"rings": [pts], "fill": color}]}, "tr": {"pos": [x, y], "rot": rot}}
    if blur:
        L["fx"] = [gblur(blur)]
    if twinkle:
        keys = [[t0, [100, 100], "hold"]]
        for tt in twinkle:
            keys += [[snapf(tt), [140, 140], "hold"], [snapf(tt + 2 * F), [100, 100], "hold"]]
        L["tr"]["scale"] = keys
    return [L]


def rings_from(geom, dx, dy):
    from shapely.geometry import Polygon
    out = []
    polys = [geom] if isinstance(geom, Polygon) else list(getattr(geom, "geoms", []))
    for p in polys:
        p = p.simplify(0.3)
        out.append([[round(x - dx, 1), round(y - dy, 1)] for x, y in p.exterior.coords[:-1]])
        out += [[[round(x - dx, 1), round(y - dy, 1)] for x, y in r.coords[:-1]] for r in p.interiors]
    return [r for r in out if len(r) >= 3]


def blade(geom, name, t0, t1, pos, color="#ffffff", slide_in=None, slide_out=None, jitter=0.0, seed=1, tear_out=None):
    """Lettering (blade_type geometry, y down, any origin) as one shape layer centred on pos. Hard cut in at t0.
    slide_in: (dx, dy, frames) - comes from pos+(dx,dy) in `frames` frames (linear, frame-stepped like the reference).
    slide_out: (dx, dy, frames) - leaves towards pos+(dx,dy) ending at t1. jitter: px of 1-frame position jitter (2 Hz)."""
    minx, miny, maxx, maxy = geom.bounds
    cx, cy = (minx + maxx) / 2, (miny + maxy) / 2
    L = {"name": name, "kind": "shape", "t0": snapf(t0), "t1": snapf(t1),
         "shape": {"groups": [{"rings": rings_from(geom, cx, cy), "fill": color, "evenodd": True}]},
         "tr": {"pos": list(pos)}}
    keys = []
    if slide_in:
        dx, dy, n = slide_in
        for i in range(n + 1):
            u = i / n
            keys.append([snapf(t0 + i * F), [pos[0] + dx * (1 - u), pos[1] + dy * (1 - u)], "hold"])
    if jitter:
        rnd = random.Random(seed)
        tt = snapf(t0 + (slide_in[2] if slide_in else 0) * F)
        end = t1 - (slide_out[2] if slide_out else 0) * F
        while tt < end:
            keys.append([tt, [pos[0] + rnd.uniform(-jitter, jitter), pos[1] + rnd.uniform(-jitter, jitter)], "hold"])
            tt = snapf(tt + 0.5)
    if slide_out:
        dx, dy, n = slide_out
        ts = t1 - n * F
        for i in range(n + 1):
            u = i / n
            keys.append([snapf(ts + i * F), [pos[0] + dx * u, pos[1] + dy * u], "hold"])
    if keys:
        keys.sort(key=lambda k: k[0])
        L["tr"]["pos"] = keys
    if tear_out:                                   # (frames, height px): the word tears into vertical strips as it leaves
        n, hgt = tear_out
        L["fx"] = [tear_fx(t1 - n * F, t1, (0, hgt))]
    return [L]


# ------------------------------------------------------------------ card-suit cut-out banners (background shapes)
def suit(kind, r):
    """shapely polygon of a card suit centred on 0,0 (y down), about 2r tall."""
    from shapely.geometry import Polygon, Point
    from shapely.ops import unary_union
    if kind == "diamond":
        return Polygon([(0, -r), (0.72 * r, 0), (0, r), (-0.72 * r, 0)])
    heart = Polygon([(16 * math.sin(t) ** 3 / 17 * r,
                      -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17 * r)
                     for t in [2 * math.pi * i / 72 for i in range(72)]])
    if kind == "heart":
        return heart
    stem = Polygon([(-0.12 * r, 0.2 * r), (0.12 * r, 0.2 * r), (0.38 * r, 1.0 * r), (-0.38 * r, 1.0 * r)])
    if kind == "spade":
        from shapely import affinity
        return unary_union([affinity.translate(affinity.scale(heart, 1, -1, origin=(0, 0)), 0, -0.15 * r), stem])
    if kind == "club":
        return unary_union([Point(0, -0.45 * r).buffer(0.42 * r), Point(-0.45 * r, 0.1 * r).buffer(0.42 * r),
                            Point(0.45 * r, 0.1 * r).buffer(0.42 * r), stem])
    raise ValueError(kind)


def banner(name, t0, t1, poly, holes, color="#d4001c", pos=(0, 0), rot=0, sway=None, blur=0):
    """A big flat cloth shape (poly: [(x, y)...] in px) with card-suit holes [(kind, x, y, r, angle)], filled even-odd.
    sway: (deg, period s) slow rotation swing."""
    from shapely.geometry import Polygon
    from shapely import affinity
    from shapely.ops import unary_union
    g = Polygon(poly)
    cut = [affinity.rotate(affinity.translate(suit(k, r), x, y), a, origin=(x, y)) for k, x, y, r, a in holes]
    if cut:
        g = g.difference(unary_union(cut))
    L = {"name": name, "kind": "shape", "t0": t0, "t1": t1,
         "shape": {"groups": [{"rings": rings_from(g, 0, 0), "fill": color, "evenodd": True}]},
         "tr": {"pos": list(pos), "rot": rot}}
    if blur:
        L["fx"] = [gblur(blur)]
    if sway:
        deg, per = sway
        keys, tt = [], t0
        while tt <= t1 + per / 2:
            k = round((tt - t0) / (per / 2))
            keys.append([round(tt, 4), rot + (deg if k % 2 else -deg), "inout"])
            tt += per / 2
        L["tr"]["rot"] = keys
    return [L]


# ------------------------------------------------------------------ measured-motion parts (2026-12-16, second pass)
def _interp(keys, t):
    """piecewise-linear value of [(t, v), ...] (v a number or a tuple) at t; held before the first / after the last key."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (ta, va), (tb, vb) in zip(keys, keys[1:]):
        if t <= tb:
            u = (t - ta) / (tb - ta) if tb > ta else 1.0
            if isinstance(va, (tuple, list)):
                return tuple(a + (b - a) * u for a, b in zip(va, vb))
            return va + (vb - va) * u
    return keys[-1][1]


def frames(t0, t1):
    n = int(round((t1 - t0) * FPS))
    return [snapf(t0 + i * F) for i in range(n + 1)]


def _uncam(q, t, under):
    """Where to put a point in layer space so that, after the cam() Transform above it, it lands on screen point q."""
    ax, ay = under["anchor"]
    s = _interp(under["scale"], t) / 100.0
    th = math.radians(-_interp(under["rot"], t))
    dx, dy = (q[0] - ax) / s, (q[1] - ay) / s
    return (ax + dx * math.cos(th) - dy * math.sin(th), ay + dx * math.sin(th) + dy * math.cos(th))


def glyphs(parts, name, t0, t1, pos, motion=None, fall=None, color="#ffffff", opacity=None, seed=1, under=None, mb=False):
    """One shape layer per glyph (blade_type.cell_word parts, baseline at y=0), so glyphs can leave one by one.
    pos: (x of the word's left edge, y of its baseline) in comp px.
    motion: [(t, (dx, dy)), ...] shared by every glyph, sampled on every frame (the reference steps on 24 fps frames).
    fall: {"t": start, "spread": s, "accel": px/s^2, "order": "random" | "left" | "right", "dx": px/s} - each glyph starts
          to drop at t + its share of spread and accelerates down (y = a/2 * dt^2) until it is off screen.
          or {"table": [(t, dy), ...], "lag": s per rank, "order": ...} - a measured drop curve, each glyph lagging by rank.
    opacity: K for every glyph (e.g. a one-frame ghost before a cut).
    under: {"anchor", "scale", "rot"} of a cam() layer ABOVE these glyphs: positions are mapped back so the glyphs still
           land on the measured screen positions (the word sits behind the character but moves on its own).
    mb: motion blur on (the reference's falling glyphs smear)."""
    rnd = random.Random(seed)
    n = len(parts)
    order = list(range(n))
    if fall and fall.get("order") == "random":
        rnd.shuffle(order)
    elif fall and fall.get("order") == "right":
        order = order[::-1]
    starts = {}
    if fall and "table" in fall:
        for rank, gi in enumerate(order):
            starts[gi] = rank * fall.get("lag", 0.0)
    elif fall:
        for rank, gi in enumerate(order):
            starts[gi] = fall["t"] + (fall.get("spread", 0.0) * (rank / max(1, n - 1))) + rnd.uniform(0, fall.get("jitter", 0.0))
    out = []
    for gi, (ch, g, box) in enumerate(parts):
        minx, miny, maxx, maxy = g.bounds
        cx, cy = (minx + maxx) / 2, (miny + maxy) / 2
        keys = []
        for t in frames(t0, t1):
            dx, dy = _interp(motion, t) if motion else (0.0, 0.0)
            if fall and "table" in fall:
                dy += _interp(fall["table"], t - starts[gi])
            elif fall and t > starts[gi]:
                dt = t - starts[gi]
                dy += 0.5 * fall["accel"] * dt * dt
                dx += fall.get("dx", 0.0) * dt
            q = (pos[0] + cx + dx, pos[1] + cy + dy)
            if under:
                q = _uncam(q, t, under)
            keys.append([t, [round(q[0], 2), round(q[1], 2)], "linear"])
        L = {"name": f"{name}_{gi}", "kind": "shape", "t0": snapf(t0), "t1": snapf(t1),
             "shape": {"groups": [{"rings": rings_from(g, cx, cy), "fill": color, "evenodd": True}]},
             "tr": {"pos": keys}}
        if opacity is not None:
            L["tr"]["opacity"] = opacity
        if mb:
            L["motionBlur"] = True
        out.append(L)
    return out


def vlines(name, t0, nframes, seed=1, color="#d0102a", n=40, opacity=55, wmax=3.0, y0=0, y1=None, xr=(0, None)):
    """Thin vertical streaks over the whole frame, a new random set on every frame (the reference's grey cut frames)."""
    rnd = random.Random(seed)
    y1 = H if y1 is None else y1
    xa, xb = xr[0], (W if xr[1] is None else xr[1])
    out = []
    for i in range(nframes):
        rings = []
        for _ in range(n):
            x = rnd.uniform(xa, xb); w = rnd.uniform(0.8, wmax)
            ya = rnd.uniform(y0, y0 + (y1 - y0) * 0.4); yb = rnd.uniform(ya + (y1 - y0) * 0.3, y1)
            rings.append([[round(x, 1), round(ya, 1)], [round(x + w, 1), round(ya, 1)], [round(x + w, 1), round(yb, 1)], [round(x, 1), round(yb, 1)]])
        out.append({"name": f"{name}_{i}", "kind": "shape", "t0": snapf(t0 + i * F), "t1": snapf(t0 + (i + 1) * F),
                    "shape": {"groups": [{"rings": rings, "fill": color}]}, "tr": {"pos": [0, 0], "opacity": opacity}})
    return out


def sparks(name, t0, t1, boxes, seed=1, colors=("#9a4dff", "#5a5cff"), every=2, prob=0.75, per=4, length=(120, 320),
           sw=2.0, glow=True, blend="add"):
    """Thin jagged electric lines (random walks with sharp turns) that flicker: a new set every `every` frames, sometimes
    none. boxes: [(x0, y0, x1, y1), ...] where they may appear (the background areas)."""
    rnd = random.Random(seed)
    out, t, k = [], t0, 0
    while t < t1 - 1e-6:
        te = min(t1, snapf(t + every * F))
        if rnd.random() < prob:
            groups = []
            for _ in range(per):
                x0, y0, x1, y1 = rnd.choice(boxes)
                x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
                ang = rnd.uniform(0, 2 * math.pi); pts = [[round(x, 1), round(y, 1)]]
                total = rnd.uniform(*length); s = 0.0
                while s < total:
                    ang += rnd.choice([-1, 1]) * rnd.uniform(0.6, 1.6) if rnd.random() < 0.45 else rnd.uniform(-0.3, 0.3)
                    step = rnd.uniform(5, 14)
                    x += math.cos(ang) * step; y += math.sin(ang) * step; s += step
                    pts.append([round(x, 1), round(y, 1)])
                groups.append({"rings": [pts], "open": True, "fill": None, "stroke": rnd.choice(colors), "sw": sw})
            L = {"name": f"{name}_{k}", "kind": "shape", "t0": snapf(t), "t1": te, "shape": {"groups": groups}, "tr": {"pos": [0, 0]}}
            if blend != "normal":
                L["blend"] = blend
            if glow:
                L["fx"] = [{"m": "ADBE Glo2", "p": {"ADBE Glo2-0002": 60, "ADBE Glo2-0003": 9, "ADBE Glo2-0004": 1.6}}]
            out.append(L)
        t, k = te, k + 1
    return out


def cam(name, t0, t1, anchor, scale_keys, rot_keys, jitter=1.2, seed=3):
    """The whole illustration below moves as one picture (Transform on an adjustment layer): scale and rotation keys
    [(t, v)...] interpolated per frame, plus a fresh random offset of up to `jitter` px on every frame (hand-held shake)."""
    rnd = random.Random(seed)
    pk, sk, rk = [], [], []
    for t in frames(t0, t1):
        pk.append([t, [round(anchor[0] + rnd.uniform(-jitter, jitter), 2), round(anchor[1] + rnd.uniform(-jitter, jitter), 2)], "linear"])
        sk.append([t, round(_interp(scale_keys, t), 3), "linear"])
        rk.append([t, round(_interp(rot_keys, t), 3), "linear"])
    return [adj(name, t0, t1, [{"m": "ADBE Geometry2", "p": {"ADBE Geometry2-0001": list(anchor), "ADBE Geometry2-0002": pk,
                                                             "ADBE Geometry2-0003": sk, "ADBE Geometry2-0007": rk}}])]


def noise_tex(name, t0, t1, color="#8a46ff", scale=45, contrast=260, bright=-38, complexity=7, step=2, seed=1,
              opacity=85, matte=None, blend=None, ftype=5):
    """Marbled turbulent noise tinted one colour, re-drawn every `step` frames (Fractal Noise evolution jumps), for the
    textured patches the reference paints into the dark parts of its background. matte: {layer, kind} to keep it there."""
    L = {"name": name, "kind": "solid", "solid": {"color": "#000000"}, "t0": snapf(t0), "t1": snapf(t1),
         "tr": {"opacity": opacity},
         "fx": [{"m": "ADBE Fractal Noise", "p": {
             "ADBE Fractal Noise-0001": ftype, "ADBE Fractal Noise-0004": contrast, "ADBE Fractal Noise-0005": bright,
             "ADBE Fractal Noise-0010": scale, "ADBE Fractal Noise-0015": complexity,
             "ADBE Fractal Noise-0023": {"expr": f"Math.floor(time*{FPS}/{step})*137+{seed * 53}", "value": 0},
             "ADBE Fractal Noise-0027": seed}},
             {"m": "ADBE Tint", "p": {"ADBE Tint-0001": "#000000", "ADBE Tint-0002": color, "ADBE Tint-0003": 100}}]}
    if matte:
        L["matte"] = matte
    if blend:
        L["blend"] = blend
    return [L]


# ------------------------------------------------------------------ radio noise (脳内777 intro, 2026-12-16)
def htear_fx(t0, heights, band=60, wave=8, speed=0.0):
    """Horizontal tearing (rows pushed sideways): Wave Warp travelling up, so the displacement is horizontal.
    heights: px of displacement on each frame from t0 (hold keys), e.g. (140, 70, 20, 0)."""
    keys = [[snapf(t0 + i * F), h, "hold"] for i, h in enumerate(heights)]
    return {"m": "ADBE Wave Warp", "p": {"ADBE Wave Warp-0001": wave, "ADBE Wave Warp-0003": band, "ADBE Wave Warp-0004": 0,
                                         "ADBE Wave Warp-0005": speed, "ADBE Wave Warp-0006": 1, "ADBE Wave Warp-0002": keys}}


def radio_noise(t, name, frames_dir, seq=("full", "bands", "bands"), tear=(160, 90, 40, 12, 0), roll=3, seed=1,
                opacity=(100, 85, 70), sep="\\"):
    """A radio / analogue-TV noise hit on a cut at t (song s): noise frames from tools/noise_frames.py (half size, shown
    200 %), one per frame in `seq`, then `roll` frames of faint roll bars; the picture below tears sideways (tear px per
    frame). Put it ABOVE the shots it should cover; the tear is an adjustment layer, so it bends everything below."""
    rnd = random.Random(seed)
    out = [adj(f"{name}_tear", t, t + len(tear) * F, [htear_fx(t, tear)])]
    kinds = list(seq) + ["roll"] * roll
    for i, kind in enumerate(kinds):
        k = rnd.randrange(6)
        op = opacity[i] if i < len(opacity) else 60
        out.append({"name": f"{name}_n{i}", "kind": "image", "t0": snapf(t + i * F), "t1": snapf(t + (i + 1) * F),
                    "image": {"path": f"{frames_dir}{sep}noise_{kind}_{k:02d}.png", "fit": [W, H]},
                    "tr": {"scale": [200, 200], "opacity": op,
                           "pos": [W / 2 + rnd.uniform(-30, 30), H / 2 + rnd.uniform(-12, 12)]}})
    return out
