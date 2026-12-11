# moji.py - 実写shortの文字PV（作字・語ごとの動き）を組む部品。
#
# 文字はすべてフォントの輪郭から作ったシェイプにする（AEのテキストレイヤーは使わない）。こうすると
#   - クラウドで測った大きさ・位置がAEでもそのまま同じになる（PCにフォントを入れなくてよい）
#   - 輪郭を切る・割る・線だけにする等の作字が語ごとにできる（神様の make_styles.py と同じ考え方）
# 出力は build_kinetic.jsx のレイヤー表（params.layers）。同じ表を kin_render.py がクラウドで描くので、AEの前に見た目を確かめられる。
#
# 決まり（mv-rules-general / kurobara / 学習ノートから）
#   - 字は声の LEAD 秒前に読める状態にする。入りの動きはその前に終える。画面の切り替えの後にだけ入れる。
#   - 拡大・縮小で入る、呼吸する等の伸び縮みはしない。動きは位置・回転・ぼかし・透明度・描き順・切れ目で作る。
#   - 背景（実写）の色や彩度は変えない。読ませるのは文字の下だけ暗くする影（shade）。
#   - 飾りは語の意味に合うものだけ。数字やNo.の飾りはしない。
#   - 大きさは本文と強調語の2段。
#
# 歌詞はこのファイルに書かない（曲ごとの演出ファイルは非公開のプロジェクトフォルダに置く）。
import math, random
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon, MultiPolygon, box, LineString
from shapely.ops import unary_union, split
from shapely import affinity

LEAD = 0.06
FPS = 30


def F(t, fps=FPS):
    return round(round(t * fps) / fps, 4)


# ------------------------------------------------------------------ glyph outlines
class _Flat(BasePen):
    def __init__(self, gs, steps=10):
        BasePen.__init__(self, gs)
        self.rings, self.cur, self.steps = [], None, steps

    def _moveTo(self, p):
        self.cur = [p]
        self.rings.append(self.cur)

    def _lineTo(self, p):
        self.cur.append(p)

    def _curveToOne(self, c1, c2, e):
        p0 = self.cur[-1]
        for k in range(1, self.steps + 1):
            t = k / self.steps
            a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
            self.cur.append((a * p0[0] + b * c1[0] + c * c2[0] + d * e[0], a * p0[1] + b * c1[1] + c * c2[1] + d * e[1]))

    def _qCurveToOne(self, c, e):
        p0 = self.cur[-1]
        for k in range(1, self.steps + 1):
            t = k / self.steps
            self.cur.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * e[0],
                             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * e[1]))

    def _closePath(self):
        pass


def _area(r):
    return 0.5 * sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))


class Face:
    """a font at fixed axis values. glyph(ch) -> shapely geometry in em units (1.0 = em), y down, baseline at y = 0"""

    def __init__(self, path, axes=None, small=None):
        f = TTFont(path)
        if axes and "fvar" in f:
            from fontTools.varLib import instancer
            f = instancer.instantiateVariableFont(f, axes)
        self.f, self.gs, self.cmap = f, f.getGlyphSet(), f.getBestCmap()
        self.upm = f["head"].unitsPerEm
        self.cache = {}
        os2 = f["OS/2"]
        self.cap = (getattr(os2, "sCapHeight", 0) or 0.7 * self.upm) / self.upm
        self.xh = (getattr(os2, "sxHeight", 0) or 0.5 * self.upm) / self.upm
        self.small = small or set()

    def glyph(self, ch):
        if ch in self.cache:
            return self.cache[ch]
        name = self.cmap.get(ord(ch))
        if name is None:
            name = self.cmap.get(ord("?"))
        pen = _Flat(self.gs)
        self.gs[name].draw(pen)
        rings = [r for r in pen.rings if len(r) >= 3]
        geom = Polygon()
        if rings:
            big = max(rings, key=lambda r: abs(_area(r)))
            sgn = _area(big) > 0
            pos = [Polygon(r).buffer(0) for r in rings if (_area(r) > 0) == sgn]
            neg = [Polygon(r).buffer(0) for r in rings if (_area(r) > 0) != sgn]
            geom = unary_union(pos)
            if neg:
                geom = geom.difference(unary_union(neg))
        geom = affinity.scale(geom, 1 / self.upm, -1 / self.upm, origin=(0, 0))
        adv = self.gs[name].width / self.upm
        self.cache[ch] = (geom, adv)
        return self.cache[ch]


def polys(g):
    if g is None or g.is_empty:
        return []
    if isinstance(g, Polygon):
        return [g]
    return [q for q in getattr(g, "geoms", []) for q in polys(q)]


def rings_of(g, dx=0.0, dy=0.0, tol=0.25):
    """AE rings (exterior and holes; filled even-odd) relative to (dx, dy)"""
    out = []
    for p in polys(g.simplify(tol) if tol else g):
        out.append([[round(x - dx, 1), round(y - dy, 1)] for x, y in p.exterior.coords[:-1]])
        out += [[[round(x - dx, 1), round(y - dy, 1)] for x, y in r.coords[:-1]] for r in p.interiors]
    return [r for r in out if len(r) >= 3]


class Word:
    """a run of glyphs set at px size: glyphs = [(ch, geom px (baseline origin of the word), x, adv)], w, bounds"""

    def __init__(self, face, text, size, tracking=0.0, upper=False, slant=0.0):
        self.text, self.size, self.face = text, size, face
        s = text.upper() if upper else text
        x, gl = 0.0, []
        for ch in s:
            g, adv = face.glyph(ch)
            sc = size * (0.62 if ch in face.small else 1.0)
            g = affinity.scale(g, sc, sc, origin=(0, 0))
            if slant:
                g = affinity.skew(g, xs=-slant, origin=(0, 0))
            gl.append((ch, affinity.translate(g, x, 0), x, adv * sc))
            x += adv * sc + tracking * size
        self.glyphs = gl
        self.w = x - tracking * size if gl else 0.0
        u = unary_union([g for _, g, _, _ in gl if not g.is_empty])
        self.geom = u
        self.bounds = u.bounds if not u.is_empty else (0, -size * 0.7, self.w, 0)

    @property
    def ink_w(self):
        return self.bounds[2] - self.bounds[0]


# ------------------------------------------------------------------ keys
def keys(*k):
    return [[F(t), v, e] for t, v, e in k]


def sw_blur(t0, t1, b):
    return {"m": "ADBE Gaussian Blur 2", "p": {"ADBE Gaussian Blur 2-0001": keys((t0, b, "out"), (t1, 0, "linear")),
                                               "ADBE Gaussian Blur 2-0003": 1}}


def blur_fx(v):
    return {"m": "ADBE Gaussian Blur 2", "p": {"ADBE Gaussian Blur 2-0001": v, "ADBE Gaussian Blur 2-0003": 1}}


# ------------------------------------------------------------------ the timeline
class Tl:
    """layers bottom first in three bands: under (shades), behind (text the singer passes in front of), front.
    footage + person matte are added by job()."""

    def __init__(self, W=1080, H=1920, fps=FPS):
        self.W, self.H, self.fps = W, H, fps
        self.bands = {"under": [], "behind": [], "front": []}
        self.n = 0
        self.seen = []          # (text, sung time, readable time, box) for the check

    def add(self, o, band="front"):
        self.n += 1
        o.setdefault("name", "%s%04d" % (o["kind"], self.n))
        self.bands[band].append(o)
        return o["name"]

    def shape(self, geom_or_rings, pos, t0, t1, fill="#ffffff", stroke=None, sw=None, tr=None, fx=None, band="front",
              trim=None, dash=None, parent=None, origin=(0, 0), blend=None, mb=True):
        rings = geom_or_rings if isinstance(geom_or_rings, list) else rings_of(geom_or_rings, *origin)
        if not rings:
            return None
        o = {"kind": "shape", "t0": F(t0), "t1": F(t1),
             "shape": {"groups": [{"rings": rings, "evenodd": True}], "fill": fill, "stroke": stroke, "sw": sw},
             "tr": dict({"anchor": [0, 0], "pos": pos}, **(tr or {}))}
        if trim:
            o["shape"]["trim"] = trim
        if dash:
            o["shape"]["dash"] = dash
        if fx:
            o["fx"] = fx
        if parent:
            o["parent"] = parent
        if blend:
            o["blend"] = blend
        if mb:
            o["motionBlur"] = True
        return self.add(o, band)

    def null(self, pos, t0, t1, tr=None, band="front"):
        return self.add({"kind": "null", "t0": F(t0), "t1": F(t1), "tr": dict({"anchor": [0, 0], "pos": pos}, **(tr or {}))}, band)

    def shade(self, rect, t_in, t_out, op=48, blur=70, round_=60, ent=0.3, band="under"):
        """the dark area under a block of text (the footage keeps its colours; only what is under the text gets darker)"""
        x0, y0, x1, y1 = rect
        w, h = x1 - x0, y1 - y0
        o = {"kind": "shape", "t0": F(t_in - ent), "t1": F(t_out + 0.3),
             "shape": {"rect": {"size": [round(w), round(h)], "round": round_}, "fill": "#000000"},
             "tr": {"anchor": [0, 0], "pos": [round(x0 + w / 2), round(y0 + h / 2)],
                    "opacity": keys((t_in - ent, 0, "inout"), (t_in, op, "linear"), (t_out, op, "inout"), (t_out + 0.3, 0, "linear"))},
             "fx": [blur_fx(blur)]}
        return self.add(o, band)

    def layers(self):
        return self.bands["under"] + self.bands["behind"], self.bands["front"]


# ------------------------------------------------------------------ entrances (each returns tr keys + fx for one piece)
# ta = when the piece is fully readable (sung time - LEAD); ts = the screen switch (nothing starts before it)
def ent_window(ta, ts, dur):
    t0 = max(ts + 0.01, ta - dur)
    return t0, max(ta, t0 + 0.08)


def rise(pos, ta, ts, dy=46, dur=0.3, blur=14, out=None):
    t0, t1 = ent_window(ta, ts, dur)
    x, y = pos
    tr = {"pos": keys((t0, [x, y + dy], "out"), (t1, [x, y], "linear")),
          "opacity": keys((t0, 0, "out"), (t0 + (t1 - t0) * 0.6, 100, "linear"))}
    fx = [sw_blur(t0, t1, blur)] if blur else None
    if out:
        add_exit(tr, out, pos)
    return tr, fx, t0


def slide(pos, ta, ts, dx=-80, dur=0.32, blur=10, out=None, rot0=0):
    t0, t1 = ent_window(ta, ts, dur)
    x, y = pos
    tr = {"pos": keys((t0, [x + dx, y], "out"), (t1, [x, y], "linear")),
          "opacity": keys((t0, 0, "out"), (t0 + (t1 - t0) * 0.5, 100, "linear"))}
    if rot0:
        tr["rot"] = keys((t0, rot0, "out"), (t1, 0, "linear"))
    fx = [sw_blur(t0, t1, blur)] if blur else None
    if out:
        add_exit(tr, out, pos)
    return tr, fx, t0


def sink(pos, ta, ts, dy=-60, dur=0.55, blur=8, out=None):
    """重く: comes down slowly from a little above and settles (no scale)"""
    t0, t1 = ent_window(ta, ts, dur)
    x, y = pos
    tr = {"pos": keys((t0, [x, y + dy], "out"), (t1, [x, y], "linear")),
          "opacity": keys((t0, 0, "linear"), (t0 + (t1 - t0) * 0.45, 100, "linear"))}
    fx = [sw_blur(t0, t1, blur)] if blur else None
    if out:
        add_exit(tr, out, pos)
    return tr, fx, t0


def add_exit(tr, out, pos, kind="up"):
    """out = (t_start, t_end): leaves by moving a little and fading (blur is added by the caller if wanted)"""
    a, b = out
    x, y = pos
    if "pos" in tr and isinstance(tr["pos"], list) and tr["pos"] and isinstance(tr["pos"][0], list) and isinstance(tr["pos"][0][1], list):
        last = tr["pos"][-1][1]
        tr["pos"] = tr["pos"] + keys((a, last, "in"), (b, [last[0], last[1] - 26], "linear"))
    else:
        tr["pos"] = keys((a, [x, y], "in"), (b, [x, y - 26], "linear"))
    op = tr.get("opacity")
    if isinstance(op, list):
        tr["opacity"] = op + keys((a, 100, "in"), (b, 0, "linear"))
    else:
        tr["opacity"] = keys((a, 100, "in"), (b, 0, "linear"))


# ------------------------------------------------------------------ 作字 (word treatments). geometry in px, word baseline origin
def cut_slices(geom, n, x0, x1, y0, y1, gap=3):
    out = []
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        g = geom.intersection(box(x0 - 10, a + gap / 2, x1 + 10, b - gap / 2))
        if not g.is_empty:
            out.append((i, g, (a + b) / 2))
    return out


def cut_shards(geom, n=6, seed=3, gap=4.0):
    minx, miny, maxx, maxy = geom.bounds
    rnd = random.Random(seed)
    pieces = [geom]
    for _ in range(n):
        a = rnd.uniform(0.2, math.pi - 0.2)
        cx, cy = rnd.uniform(minx + (maxx - minx) * 0.15, maxx - (maxx - minx) * 0.15), rnd.uniform(miny, maxy)
        L = LineString([(cx - math.cos(a) * 5000, cy - math.sin(a) * 5000), (cx + math.cos(a) * 5000, cy + math.sin(a) * 5000)])
        nxt = []
        for q in pieces:
            try:
                nxt += list(split(q, L).geoms)
            except Exception:
                nxt.append(q)
        pieces = nxt
    out = []
    for q in pieces:
        for p in polys(q.buffer(-gap / 2, join_style=2)):
            if p.area > 30:
                out.append(p)
    return out


def outline_rings(geom):
    return rings_of(geom, tol=0.3)


# ------------------------------------------------------------------ song timing (timing_chars.json from align.py)
class Song:
    def __init__(self, timing):
        self.lines = timing["lines"]

    def words(self, li):
        """[{'w': text, 't': start, 'e': end, 'chars': [(c, t)]}] of line li (spaces split words)"""
        out, cur = [], None
        for c in self.lines[li]["chars"]:
            if c["c"] == " ":
                cur = None
                continue
            if cur is None:
                cur = {"w": "", "t": c["start"], "e": c["end"], "chars": []}
                out.append(cur)
            cur["w"] += c["c"]
            cur["e"] = c["end"]
            cur["chars"].append((c["c"], c["start"]))
        return out

    def word(self, li, k):
        return self.words(li)[k]

    def start(self, li):
        return self.lines[li]["chars"][0]["start"]

    def end(self, li):
        cs = [c for c in self.lines[li]["chars"] if c["c"] not in " ,.!?"]
        return max(c["end"] for c in cs)

    def switch(self, a, b):
        """screen change from line a to line b: 0.1 s after a is sung (its last sound readable 0.3 s), at the latest
        0.34 s before b starts (mv-rules-general)"""
        cs = [c for c in self.lines[a]["chars"] if c["c"] not in " ,.!?"]
        e = max(self.end(a), cs[-1]["start"] + 0.3)
        n = self.start(b)
        return F(min(max(e + 0.1, n - 0.6), n - 0.34))


def glyph_times(word, text):
    """sung time for each displayed glyph of text (display may drop punctuation / differ in case)"""
    cs = [(c.lower(), t) for c, t in word["chars"]]
    out, j = [], 0
    for ch in text:
        k = j
        while k < len(cs) and cs[k][0] != ch.lower():
            k += 1
        if k < len(cs):
            out.append(cs[k][1])
            j = k + 1
        else:
            out.append(out[-1] if out else word["t"])
    return out
