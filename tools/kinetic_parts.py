"""Reusable motion parts for build_kinetic.jsx (After Effects), written as Python that returns layer dicts.

Each part returns a list of layers (bottom first) in the format build_kinetic.jsx reads (see its header). Times are song
seconds. The parts carry the settings worked out from the learning notes (knowledge/learn_20261203_0*_techniques.md), so a
song script only says what happens when. Made for NEON ADDICTION (2026-12-04), kept song-neutral: no lyrics in here.

Parts
  image(path, t0, t1, ...)              still picture, cover-fit, slow camera or a push (zoom keys)
  swap(paths, times, t0, t1)            same picture in states (neon on / off): hold-switch between them on given times
  stomp(word, t, ...)                   English word that lands on a beat: 2 frames in the Expanded cut, then the Condensed cut
                                        with a decaying-sine overshoot (Dan Ebberts: freq 3, decay 5)
  chars_pop(chars, ...)                 Japanese word(s): every character appears at its own sung time (文字PVの見せ場)
  line_box(text, t0, t1, ...)           a whole line on a neon box that follows the text size (sourceRectAtTime expression)
  rgb_hit(path, t, dur, amp)            the picture split into R, G, B copies (Shift Channels) that jump apart and snap back
  slice_glitch(path, t, dur, n)         horizontal strips of the picture jump sideways for a few frames (block glitch)
  shake(t, dur, amp)                    adjustment layer with Transform: a decaying jolt (only on strong beats)
  flash(t, color, dur, peak)            full-frame colour that fades out
  lens_out(t, dur)                      transition: the frame bulges into a ball and vanishes (Optics Compensation 0->180, 20 f)
                                        with a light burst on the edge (learning note C2)
  flare_sweep(t)                        transition: a lens flare crosses the frame and burns out to white at the cut (note C3)
  blinds_in(path, t, ...)               transition: the next picture comes in through crossing blinds at 45 / -45 (note C1)
"""
import math

FPS = 30.0
F = 1.0 / FPS
W, H = 1920, 1080


def _frames(t0, t1):
    n = max(1, int(round((t1 - t0) * FPS)))
    return [t0 + i * F for i in range(n + 1)]


def decay_sine(amp, freq=3.0, decay=5.0, dur=0.6, base=100.0):
    """[(dt, value)] per frame of base + amp*sin(2 pi f t)/e^(d t), the overshoot that settles (learning batch 1)."""
    out = []
    for i in range(int(dur * FPS) + 1):
        tt = i * F
        out.append((tt, base + amp * math.sin(2 * math.pi * freq * tt) / math.exp(decay * tt)))
    return out


def image(path, t0, t1, name, fit=(W, H), extra=1.06, zoom=None, pos=None, cam=(0.75, 12), blend=None, opacity=None):
    """A still that covers the frame. zoom: [(t, scale%), ...] (eases "out") overrides the slow camera (cam = %/s, px/s)."""
    base = extra * 100
    if zoom:
        sc = [[t, [z * extra, z * extra], "out"] for t, z in zoom]
    else:
        d = t1 - t0
        sc = [[t0, [base, base], "linear"], [t1, [base * (1 + cam[0] * d / 100)] * 2, "linear"]]
    L = {"name": name, "kind": "image", "t0": t0, "t1": t1, "image": {"path": path, "fit": list(fit)},
         "tr": {"scale": sc}, "motionBlur": True}
    if pos is not None:
        L["tr"]["pos"] = pos
    elif not zoom:
        L["tr"]["pos"] = [[t0, [W / 2 - cam[1] * (t1 - t0) / 2, H / 2], "linear"], [t1, [W / 2 + cam[1] * (t1 - t0) / 2, H / 2], "linear"]]
    if blend:
        L["blend"] = blend
    if opacity is not None:
        L["tr"]["opacity"] = opacity
    return [L]


def swap(paths, times, t0, t1, name, **kw):
    """Same picture in several states; state i shows from times[i] (the first from t0). Hold switches, no fade."""
    out = []
    for i, p in enumerate(paths):
        ops = [[t0, 100 if i == 0 else 0, "hold"]]
        for j, t in enumerate(times):
            ops.append([t, 100 if (j + 1) % len(paths) == i else 0, "hold"])
        out += image(p, t0, t1, f"{name}_{i}", opacity=ops, **kw)
    return out


def stomp(word, t, name, pos=(W / 2, H / 2), size=300, color="#ffffff", t1=None, fonts=("wide", "narrow"), amp=28, rot=0):
    """English word landing on a beat: 2 frames wide and big, then narrow with an overshoot that settles."""
    t1 = t1 if t1 is not None else t + 0.9
    wide = {"name": name + "_w", "kind": "text", "t0": t, "t1": t + 2 * F,
            "text": {"str": word, "font": fonts[0], "size": size, "fill": color, "tracking": -10},
            "tr": {"pos": list(pos), "scale": [118, 118], "rot": rot}}
    keys = [[t + 2 * F + dt, [v, v], "linear"] for dt, v in decay_sine(amp, dur=0.5)]
    narrow = {"name": name, "kind": "text", "t0": t + 2 * F, "t1": t1,
              "text": {"str": word, "font": fonts[1], "size": size * 1.15, "fill": color, "tracking": -20},
              "tr": {"pos": list(pos), "scale": keys, "rot": rot}, "motionBlur": True}
    return [wide, narrow]


def chars_pop(chars, name, x0, y, size, color="#ffffff", t1=None, lead=0.06, font="main", step=None, rise=36, vertical=False):
    """chars: [(c, t)] sung times. Each character is its own layer, in place from lead s before its time, popping up from
    rise px below with a fast-start ease. Layout is a simple monospace run (CJK width = size)."""
    out = []
    step = step or size * 1.0
    for i, (c, t) in enumerate(chars):
        if not c.strip():
            continue
        ta = t - lead - 0.12
        x, yy = (x0 + i * step, y) if not vertical else (x0, y + i * step)
        out.append({"name": f"{name}_{i}", "kind": "text", "t0": ta, "t1": t1,
                    "text": {"str": c, "font": font, "size": size, "fill": color},
                    "tr": {"pos": [[ta, [x, yy + rise], "snap"], [ta + 0.12, [x, yy], "linear"]],
                           "opacity": [[ta, 0, "linear"], [ta + 2 * F, 100, "linear"]]}, "motionBlur": True})
    return out


def line_box(text, t0, t1, name, pos=(W / 2, H * 0.82), size=54, color="#ffffff", box="#ff2bd6", pad=(36, 18), font="main",
             box_opacity=88):
    """A whole lyric line on a box that follows the text (sourceRectAtTime each frame, learning batch 1). The box wipes in
    sideways over 6 frames, the text arrives with it."""
    txt = {"name": name, "kind": "text", "t0": t0, "t1": t1,
           "text": {"str": text, "font": font, "size": size, "fill": color},
           "tr": {"pos": list(pos)}}
    expr_size = ('var r = thisComp.layer("%s").sourceRectAtTime(time, false); [r.width + %d, r.height + %d];'
                 % (name, pad[0] * 2, pad[1] * 2))
    boxL = {"name": name + "_box", "kind": "shape", "t0": t0, "t1": t1,
            "shape": {"rect": {"size": {"expr": expr_size, "value": [600, 90]}}, "fill": box},
            "tr": {"pos": list(pos), "scale": [[t0, [0, 100], "snap"], [t0 + 6 * F, [100, 100], "linear"]],
                   "opacity": box_opacity}}
    return [boxL, txt]


def _shift(rgb):
    """Shift Channels values keeping one channel: options are Alpha 1, Red 2, Green 3, Blue 4, ..., Full Off 11
    (enum order read from the AE 25.6 effects dump defaults; Full Off = 11 is an assumption checked on the first test)."""
    keep = {"r": (2, 11, 11), "g": (11, 3, 11), "b": (11, 11, 4)}[rgb]
    return {"m": "ADBE Shift Channels", "p": {"ADBE Shift Channels-0002": keep[0], "ADBE Shift Channels-0003": keep[1],
                                              "ADBE Shift Channels-0004": keep[2]}}


def rgb_hit(path, t, name, dur=0.35, amp=26, fit=(W, H), extra=1.06):
    """R, G, B copies added on top of each other (= the picture) that jump apart on t and settle back by t + dur."""
    out = []
    s = extra * 100
    for k, (ch, dx) in enumerate((("r", -1), ("g", 0), ("b", 1))):
        keys = []
        for i, tt in enumerate(_frames(t, t + dur)):
            a = amp * (1 - (tt - t) / dur) ** 2
            j = (1 if i % 2 == 0 else -0.6)
            keys.append([tt, [W / 2 + dx * a * j, H / 2 + (k - 1) * a * 0.25], "hold"])
        keys.append([t + dur + F, [W / 2, H / 2], "hold"])
        out.append({"name": f"{name}_{ch}", "kind": "image", "t0": t, "t1": t + dur + F, "blend": "add",
                    "image": {"path": path, "fit": list(fit)}, "tr": {"pos": keys, "scale": [s, s]}, "fx": [_shift(ch)]})
    return out


def slice_glitch(path, t, name, dur=0.2, n=6, amp=90, seed=1, fit=(W, H), extra=1.06):
    """n horizontal strips of the picture (each matted by a rectangle) jump sideways on every second frame."""
    import random
    rnd = random.Random(seed)
    out = []
    s = extra * 100
    ys = sorted(rnd.uniform(0.05, 0.95) * H for _ in range(n))
    for i, yc in enumerate(ys):
        hgt = rnd.uniform(20, 110)
        m = {"name": f"{name}_m{i}", "kind": "shape", "t0": t, "t1": t + dur,
             "shape": {"rect": {"size": [W * 1.2, hgt]}, "fill": "#ffffff"}, "tr": {"pos": [W / 2, yc]}}
        keys = [[tt, [W / 2 + rnd.choice((-1, 1)) * rnd.uniform(0.3, 1) * amp, H / 2], "hold"] for tt in _frames(t, t + dur)[::2]]
        img = {"name": f"{name}_s{i}", "kind": "image", "t0": t, "t1": t + dur, "image": {"path": path, "fit": list(fit)},
               "tr": {"pos": keys, "scale": [s, s]}, "matte": {"layer": f"{name}_m{i}", "kind": "alpha"}}
        out += [m, img]
    return out


def shake(t, name, dur=0.3, amp=22, seed=2):
    """A decaying jolt of everything below (Transform effect on an adjustment layer). Use only on strong beats."""
    import random
    rnd = random.Random(seed)
    keys = []
    for tt in _frames(t, t + dur):
        a = amp * (1 - (tt - t) / dur)
        keys.append([tt, [W / 2 + rnd.uniform(-a, a), H / 2 + rnd.uniform(-a, a)], "hold"])
    keys.append([t + dur + F, [W / 2, H / 2], "hold"])
    return [{"name": name, "kind": "solid", "adjustLayer": True, "solid": {"color": "#ffffff"}, "t0": t, "t1": t + dur + 2 * F,
             "fx": [{"m": "ADBE Geometry2", "p": {"ADBE Geometry2-0002": keys}}]}]


def flash(t, name, color="#ffffff", dur=0.25, peak=100, blend=None):
    L = {"name": name, "kind": "solid", "solid": {"color": color}, "t0": t, "t1": t + dur + F,
         "tr": {"opacity": [[t, peak, "out"], [t + dur, 0, "linear"]]}}
    if blend:
        L["blend"] = blend
    return [L]


def lens_out(t, name, dur=20 * F):
    """Transition out: the frame bulges into a ball and vanishes (FOV 0 -> 180 over 20 f, slow start then all at once),
    a light burst over it. Put the cut at t + dur."""
    return [{"name": name, "kind": "solid", "adjustLayer": True, "solid": {"color": "#ffffff"}, "t0": t, "t1": t + dur,
             "fx": [{"m": "ADBE Optics Compensation", "p": {"ADBE Optics Compensation-0001": [[t, 0, "in"], [t + dur, 180, "linear"]],
                                                            "ADBE Optics Compensation-0006": 0}},
                    {"m": "CC Light Burst 2.5", "p": {"CC Light Burst 2.5-0003": [[t, 0, "in"], [t + dur, 25, "linear"]]}}]}]


def flare_sweep(t, name, pre=6 * F, post=19 * F):
    """Transition: a 105 mm flare runs left to right across the frame, crossing the centre on the cut t where it burns out
    to white; Gaussian blur 0 -> 30 -> 0 around the cut."""
    t0, t1 = t - pre, t + post
    return [{"name": name, "kind": "solid", "adjustLayer": True, "solid": {"color": "#ffffff"}, "t0": t0, "t1": t1,
             "fx": [{"m": "ADBE Lens Flare", "p": {"ADBE Lens Flare-0004": 3,   # 3 = 105 mm prime (1 zoom, 2 = 35 mm)
                                                   "ADBE Lens Flare-0001": [[t0, [-400, H * 0.45], "linear"], [t, [W / 2, H * 0.45], "linear"],
                                                                            [t1, [W + 1100, H * 0.45], "linear"]],
                                                   "ADBE Lens Flare-0002": [[t0, 60, "in"], [t, 300, "out"], [t1, 60, "linear"]]}},
                    {"m": "ADBE Gaussian Blur 2", "p": {"ADBE Gaussian Blur 2-0001": [[t0, 0, "in"], [t, 30, "out"], [t1, 0, "linear"]],
                                                        "ADBE Gaussian Blur 2-0003": 1}}]}]


def blinds_in(path, t, t1, name, dur=30 * F, width=120, **kw):
    """Transition in: the picture appears through two crossing sets of blinds (45 deg and -45 deg, 120 px, 30 f)."""
    out = []
    for k, ang in enumerate((45, -45)):
        L = image(path, t, t1, f"{name}_{k}", **kw)[0]
        L["fx"] = [{"m": "ADBE Venetian Blinds", "p": {"ADBE Venetian Blinds-0001": [[t, 100, "out"], [t + dur, 0, "linear"]],
                                                        "ADBE Venetian Blinds-0002": ang, "ADBE Venetian Blinds-0003": width}}]
        out.append(L)
    return out
