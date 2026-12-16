"""ai_letters.py - read the lettering that Illustrator made (pc/autopilot/mv/ai/lettering.jsx) and turn it into parts.

lettering.jsx writes, per item, <id>.json: the core outlines as cubic Beziers per glyph, in px, y down, origin at the
type's anchor (baseline start for horizontal type), the artboard of the item's PNG in the same frame and the PNG scale.
This module gives that geometry two ways:

  load(path)                     -> Letter (id, text, glyphs, artboard, png_scale)
  Letter.parts(scale=1.0)        -> [(ch, shapely geometry, (x, y, w, h))]: the same shape as blade_type.cell_word, so
                                    redcut_parts.glyphs()/blade() can animate Illustrator lettering glyph by glyph
  Letter.curves(gi, cx, cy, s)   -> build_kinetic shape group "curves" (true Beziers, AE keeps the curves exactly)
  Letter.shape_group(...)        -> {"curves": [...], "fill": colour} for a whole word or one glyph
  Letter.png_anchor(gi)          -> where glyph gi's centre sits in <id>_g<gi>.png / <id>.png pixels (for image layers)

Font outlines use the non-zero rule (outer contours one way, holes the other), so the curves are filled with AE's
default rule; for shapely the rings are split by orientation (same as the largest ring = solid, opposite = hole).
No lyrics live in this file.
"""
import json, math

from shapely.geometry import Polygon
from shapely.ops import unary_union


def _cubic(p0, p1, p2, p3, n):
    out = []
    for k in range(1, n + 1):
        u = k / n
        a, b, c, d = (1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def flatten(path, tol=0.6):
    """Bezier path (lettering.jsx points [ax, ay, lx, ly, rx, ry]) -> polyline points, segments split by length/tol."""
    pts = path["pts"]
    n = len(pts)
    if n == 0:
        return []
    out = [(pts[0][0], pts[0][1])]
    segs = n if path.get("closed", True) else n - 1
    for k in range(segs):
        a, b = pts[k], pts[(k + 1) % n]
        p0, p1, p2, p3 = (a[0], a[1]), (a[4], a[5]), (b[2], b[3]), (b[0], b[1])
        if p1 == p0 and p2 == p3:
            out.append(p3)
            continue
        L = math.dist(p0, p1) + math.dist(p1, p2) + math.dist(p2, p3)
        out += _cubic(p0, p1, p2, p3, max(2, min(64, int(L / (tol * 6)) + 2)))
    if path.get("closed", True) and len(out) > 1 and out[-1] == out[0]:
        out.pop()
    return out


def _area(r):
    return 0.5 * sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))


def glyph_geom(paths, tol=0.6):
    rings = [flatten(p, tol) for p in paths if p.get("closed", True)]
    rings = [r for r in rings if len(r) >= 3 and abs(_area(r)) > 0.5]
    if not rings:
        return Polygon()
    big = max(rings, key=lambda r: abs(_area(r)))
    sign = 1 if _area(big) > 0 else -1
    solid = [Polygon(r).buffer(0) for r in rings if _area(r) * sign > 0]
    holes = [Polygon(r).buffer(0) for r in rings if _area(r) * sign < 0]
    g = unary_union(solid)
    if holes:
        g = g.difference(unary_union(holes))
    return g


class Letter:
    def __init__(self, d):
        self.d = d
        self.id = d["id"]
        self.text = d.get("text", "")
        self.glyphs = d["glyphs"]
        self.artboard = d["artboard"]          # [x0, y0, x1, y1] in the item frame (y down)
        self.png_scale = d.get("png_scale", 1)
        self.size = d.get("size")

    def parts(self, scale=1.0, tol=0.6):
        from shapely import affinity
        out = []
        for g in self.glyphs:
            geom = glyph_geom(g["paths"], tol)
            if scale != 1.0:
                geom = affinity.scale(geom, scale, scale, origin=(0, 0))
            x0, y0, x1, y1 = [v * scale for v in g["box"]]
            out.append((g["ch"], geom, (x0, y0, x1 - x0, y1 - y0)))
        return out

    def bounds(self, gi=None):
        boxes = [self.glyphs[gi]["box"]] if gi is not None else [g["box"] for g in self.glyphs]
        return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))

    def curves(self, gi=None, cx=0.0, cy=0.0, scale=1.0):
        """build_kinetic curves for glyph gi (None = every glyph), with (cx, cy) of the item frame at the layer origin."""
        gl = self.glyphs if gi is None else [self.glyphs[gi]]
        out = []
        for g in gl:
            for p in g["paths"]:
                v, i, o = [], [], []
                for q in p["pts"]:
                    ax, ay = (q[0] - cx) * scale, (q[1] - cy) * scale
                    v.append([round(ax, 2), round(ay, 2)])
                    i.append([round((q[2] - q[0]) * scale, 2), round((q[3] - q[1]) * scale, 2)])
                    o.append([round((q[4] - q[0]) * scale, 2), round((q[5] - q[1]) * scale, 2)])
                out.append({"v": v, "i": i, "o": o, "closed": p.get("closed", True)})
        return out

    def shape_group(self, gi=None, fill="#ffffff", centre=True, scale=1.0):
        """{"curves", "fill"} centred on the word's (or glyph's) ink box when centre, else on the type's anchor."""
        if centre:
            x0, y0, x1, y1 = self.bounds(gi)
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        else:
            cx = cy = 0.0
        return {"curves": self.curves(gi, cx, cy, scale), "fill": fill}, (cx, cy)

    def png_size(self):
        x0, y0, x1, y1 = self.artboard
        return (round((x1 - x0) * self.png_scale), round((y1 - y0) * self.png_scale))

    def png_anchor(self, gi=None):
        """pixel of the PNG (whole item or one glyph's PNG, same artboard) under the ink box centre."""
        x0, y0, x1, y1 = self.bounds(gi)
        ax, ay = self.artboard[0], self.artboard[1]
        return (((x0 + x1) / 2 - ax) * self.png_scale, ((y0 + y1) / 2 - ay) * self.png_scale)


def load(path):
    return Letter(json.load(open(path, encoding="utf-8-sig")))


if __name__ == "__main__":
    import argparse, sys
    ap = argparse.ArgumentParser(description="preview lettering.jsx JSON as a black-on-white PNG (shapely -> skia)")
    ap.add_argument("json")
    ap.add_argument("out")
    ap.add_argument("--h", type=int, default=400, help="output height in px")
    a = ap.parse_args()
    import skia
    L = load(a.json)
    x0, y0, x1, y1 = L.artboard
    s = a.h / (y1 - y0)
    W = int((x1 - x0) * s)
    surf = skia.Surface(W, a.h)
    cv = surf.getCanvas()
    cv.clear(skia.ColorWHITE)
    cv.scale(s, s)
    cv.translate(-x0, -y0)
    paint = skia.Paint(AntiAlias=True, Color=skia.ColorBLACK)
    for ch, g, box in L.parts():
        polys = [g] if g.geom_type == "Polygon" else list(getattr(g, "geoms", []))
        for p in polys:
            path = skia.Path()
            for ring in [p.exterior] + list(p.interiors):
                c = list(ring.coords)
                path.moveTo(*c[0])
                for q in c[1:]:
                    path.lineTo(*q)
                path.close()
            path.setFillType(skia.PathFillType.kEvenOdd)
            cv.drawPath(path, paint)
    surf.makeImageSnapshot().save(a.out, skia.kPNG)
    print(a.out, W, a.h, len(L.glyphs), "glyphs", file=sys.stderr)
