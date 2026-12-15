"""blade_type.py - tall, tightly packed display lettering ("blade" katakana / kanji) built from font outlines.

The look studied on 2026-12-16 (a reference MV's chorus words): every glyph is squeezed into the same tall cell
(width about a quarter of the height), small kana keep a shorter cell, letters touch or overlap, and the strokes keep
the font's mincho contrast, so the verticals stay heavy and the horizontals become hairlines. Distinct from a plain
horizontal scale of a whole word: each glyph fills its cell, so narrow and wide glyphs end up the same width.

Output is shapely geometry per glyph in pixels (y down), ready for moji.rings_of() -> build_kinetic.jsx shape
layers, and a quick skia preview for side-by-side checks. No lyrics live in this file.

usage (preview):  python3 blade_type.py FONT.ttf "WORD" out.png --h 300 --cell 0.26 --track -0.02
"""
import argparse, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "short"))
from moji import Face, polys  # noqa: E402
from shapely import affinity  # noqa: E402
from shapely.ops import unary_union  # noqa: E402

SMALL = set("ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ")
MARKS = set("、。，．・：；！？!?…‥")


def cell_word(face, text, h, cell=0.26, track=-0.02, small_h=0.62, small_w=0.85, shear=0.0, base_y=0.0, x0=0.0,
              hscale=None, lift=None):
    """[(char, geometry, (x, y, w, h))] for text, each glyph fitted into a cell of width cell*h and height h
    (small kana: small_h*h tall, small_w*cell*h wide, sitting on the baseline). track: gap between cells, in h.
    shear: italic slant (x += shear * (baseline - y)). hscale: {char: width factor} per-glyph override.
    lift: {index: px} raises single glyphs (uneven baseline)."""
    out, x = [], x0
    for i, ch in enumerate(text):
        if ch.isspace():
            x += cell * h * 0.5
            continue
        g, _adv = face.glyph(ch)
        if g.is_empty:
            continue
        minx, miny, maxx, maxy = g.bounds
        gw, gh = maxx - minx, maxy - miny
        small = ch in SMALL
        mark = ch in MARKS
        th = h * (small_h if small else (0.5 if mark else 1.0))
        tw = cell * h * (small_w if small else 1.0) * ((hscale or {}).get(ch, 1.0))
        if mark:
            tw = min(tw, th * gw / max(gh, 1e-6))
        g = affinity.translate(g, -minx, -maxy)                      # bottom-left at origin (y down: bottom = maxy)
        g = affinity.scale(g, tw / max(gw, 1e-6), th / max(gh, 1e-6), origin=(0, 0))
        dy = base_y - ((lift or {}).get(i, 0.0))
        g = affinity.translate(g, x, dy)
        if shear:
            g = affinity.skew(g, xs=-shear * 57.29578, origin=(x, base_y), use_radians=False)
        out.append((ch, g, (x, dy - th, tw, th)))
        x += tw + track * h
    return out


def word_geom(face, text, h, **kw):
    parts = cell_word(face, text, h, **kw)
    return unary_union([g for _, g, _ in parts]), parts


def render(geoms, size, out, bg=(140, 0, 0), fg=(255, 255, 255), pad=20, ss=3):
    """PIL preview (supersampled): each polygon's outline in fg, its holes in bg."""
    from PIL import Image, ImageDraw
    W, H = size
    im = Image.new("RGB", (W * ss, H * ss), bg)
    d = ImageDraw.Draw(im)
    for g in geoms:
        for p in polys(g):
            d.polygon([((x + pad) * ss, (y + pad) * ss) for x, y in p.exterior.coords], fill=fg)
            for r in p.interiors:
                d.polygon([((x + pad) * ss, (y + pad) * ss) for x, y in r.coords], fill=bg)
    im.resize((W, H), Image.LANCZOS).save(out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("font"); ap.add_argument("word"); ap.add_argument("out")
    ap.add_argument("--h", type=float, default=300); ap.add_argument("--cell", type=float, default=0.26)
    ap.add_argument("--track", type=float, default=-0.02); ap.add_argument("--shear", type=float, default=0.0)
    a = ap.parse_args()
    f = Face(a.font)
    g, parts = word_geom(f, a.word, a.h, cell=a.cell, track=a.track, shear=a.shear, base_y=a.h)
    minx, miny, maxx, maxy = g.bounds
    render([g], (int(maxx + 40), int(a.h + 40)), a.out)
    print(a.out, round(maxx - minx), "x", round(maxy - miny))
