// lettering.jsx - 作字 (display lettering) made in Illustrator, run by the runner's ai_script job. v2 2026-12-16.
//
// Illustrator sets the type with the fonts installed on the PC (OpenType shaping, vertical text, palt), turns it into
// outlines, and then the script edits the outlines the way a designer would by hand:
//   cell     every glyph squeezed into the same tall cell (the "blade" look: narrow and wide glyphs end up equally wide)
//   glyph    per-glyph scale / shift / rotation (a heavy kanji made bigger, one kana dropped below the baseline ...)
//   needle   tapering tips (払い) found along the outline and pulled out into long needles along their bisector
//   (cuts    knife bands are cut in the cloud on the JSON geometry: Live Pathfinder + Expand from a script left the
//            bands behind and lost the glyphs' style, 2026-12-16)
//   style    flat colour, or a stack of outlines with a gradient face (pachinko gold, rainbow)
// Outputs, into MVJOB.outdir (or params.outdir):
//   <doc>.ai                 every item on its own artboard, editable by hand
//   <id>.png                 the styled item, transparent, clipped to its artboard (png_scale x)
//   <id>_g<k>.png            (png_glyphs) one PNG per glyph on the same artboard, so they stack back exactly
//   <id>.json                the core outlines (before the style's strokes) as cubic Beziers per glyph, in px,
//                            y down, origin at the type's anchor (baseline start for horizontal type),
//                            plus the artboard rect in the same frame -> tools/ai_letters.py -> AE shape layers
// No lyrics live in this file: the words come in the spec (kept with the song's private files).
//
// params = {spec_file: "C:\\...\\letters.json"} or {spec: {...}}, spec = {
//   doc: "name", png_scale: 2, margin: 0.12 (of size, around the artboard),
//   items: [{id, text, font, size, tracking (1/1000 em), hscale, vscale (%), vertical, palt, leading,
//            cell: {w: 0.26, h: 1.0, track: -0.02, small_h: 0.62, small_w: 0.85, shear: 0},
//            glyph: {"<index>": {sx, sy, dx, dy, rot}}   (index over the non-space characters, px for dx/dy, y down),
//            needle: {angle: 45, win: 0.06, len: 0.3, max: 0.55, reach: 1.5, hole: false}  (of size; latin serif: leave off),
//            style: "#ffffff" | {fill: "#hex" | grad, strokes: [[colour | grad, width px], ...] (outermost first),
//                                 join: "miter" | "round", whole: true (one gradient across the word)},
//            png: true, png_glyphs: false, json: true}]
//   grad = {stops: [["#hex", 0..100], ...], angle: -90 (degrees the left-to-right gradient is turned; -90 = top to bottom)}
// }
(function () {
    var P = MVJOB.params || {};
    var OUT = P.outdir || MVJOB.outdir;
    var spec = P.spec;
    if (!spec) {
        var sf = new File(P.spec_file);
        if (!sf.exists) throw new Error("spec file not found: " + sf.fsName);
        sf.encoding = "UTF-8";
        sf.open("r");
        var raw = sf.read();
        sf.close();
        if (raw.charCodeAt(0) === 0xFEFF) raw = raw.slice(1);
        spec = eval("(" + raw + ")");
    }
    var oldCS = app.coordinateSystem;
    app.coordinateSystem = CoordinateSystem.DOCUMENTCOORDINATESYSTEM;
    var SMALL = "ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ";
    var KEEP = "ー－―〜～・…一";
    var NARROW = "！？!?";   // cell fitting keeps their own shape (stretched to the cell width they read as a bar)

    function hexColor(hex) {
        hex = String(hex).replace("#", "");
        var c = new RGBColor();
        c.red = parseInt(hex.substr(0, 2), 16);
        c.green = parseInt(hex.substr(2, 2), 16);
        c.blue = parseInt(hex.substr(4, 2), 16);
        return c;
    }
    var gradN = 0;
    function makeColor(doc, v) {
        if (typeof v === "string") return hexColor(v);
        var g = doc.gradients.add();
        g.name = "mv_grad_" + (gradN++);
        g.type = GradientType.LINEAR;
        var st = v.stops;
        while (g.gradientStops.length < st.length) g.gradientStops.add();
        for (var i = 0; i < st.length; i++) {
            var s = g.gradientStops[i];
            s.color = hexColor(st[i][0]);
            s.rampPoint = st[i][1];
            s.midPoint = 50;
        }
        var gc = new GradientColor();
        gc.gradient = g;
        return gc;
    }
    function leaves(item, arr) {
        if (item.typename === "GroupItem") {
            for (var i = 0; i < item.pageItems.length; i++) leaves(item.pageItems[i], arr);
        } else if (item.typename === "CompoundPathItem" || item.typename === "PathItem") {
            arr.push(item);
        }
        return arr;
    }
    function paths(item) {
        if (item.typename === "PathItem") return [item];
        var a = [];
        if (item.typename === "CompoundPathItem") { for (var i = 0; i < item.pathItems.length; i++) a.push(item.pathItems[i]); }
        else if (item.typename === "GroupItem") {
            var L = leaves(item, []);
            for (var j = 0; j < L.length; j++) a = a.concat(paths(L[j]));
        }
        return a;
    }
    function toCompound(item) {
        var ps = paths(item), cp = item.parent.compoundPathItems.add();
        cp.move(item, ElementPlacement.PLACEBEFORE);
        for (var i = ps.length - 1; i >= 0; i--) ps[i].move(cp, ElementPlacement.PLACEATBEGINNING);
        try { item.remove(); } catch (e) { mvlog("compound: " + e); }
        return cp;
    }
    function gradAngle(item, v) {
        // rotate only the gradients of the item (fill and stroke), about its centre
        if (!v || typeof v === "string" || !v.angle) return;
        var L = item.typename === "GroupItem" ? leaves(item, []) : [item];
        for (var i = 0; i < L.length; i++) L[i].rotate(v.angle, false, false, true, false, Transformation.CENTER);
    }
    function paint(item, fill, stroke, sw, join) {
        var ps = paths(item);
        for (var i = 0; i < ps.length; i++) {
            var p = ps[i];
            if (fill) { p.filled = true; p.fillColor = fill; } else p.filled = false;
            if (stroke) {
                p.stroked = true;
                p.strokeColor = stroke;
                p.strokeWidth = sw;
                p.strokeJoin = join === "round" ? StrokeJoin.ROUNDENDJOIN : StrokeJoin.MITERENDJOIN;
                p.strokeMiterLimit = 4;
                p.strokeCap = StrokeCap.ROUNDENDCAP;
            } else p.stroked = false;
        }
    }
    function center(b) { return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }

    // ------------------------------------------------------------ needles: pull sharp convex tips outwards
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
    function norm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1]); return l < 1e-9 ? null : [v[0] / l, v[1] / l]; }
    function same(a, b) { return Math.abs(a[0] - b[0]) < 1e-3 && Math.abs(a[1] - b[1]) < 1e-3; }
    function signedArea(pts) {
        var s = 0;
        for (var i = 0; i < pts.length; i++) {
            var a = pts[i].anchor, b = pts[(i + 1) % pts.length].anchor;
            s += a[0] * b[1] - b[0] * a[1];
        }
        return s / 2;
    }
    function inside(b, B) { return b[0] >= B[0] - 0.5 && b[2] <= B[2] + 0.5 && b[1] <= B[1] + 0.5 && b[3] >= B[3] - 0.5; }
    function bez(p0, p1, p2, p3, u) {
        var a = (1 - u) * (1 - u) * (1 - u), b = 3 * u * (1 - u) * (1 - u), c = 3 * u * u * (1 - u), d = u * u * u;
        return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
    }
    function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
    function needles(glyph, N, size) {
        // Tips are found on the outline itself, not on single anchors (font tips are often rounded, many anchors):
        // the outline is sampled every ~2 pt; at each sample the angle between the points one window (win x size) back
        // and ahead along the outline is measured. A local minimum below `angle` on a convex part of an outer contour is
        // a tip (a 払い, the end of a tapering stroke). The anchors within reach of it move out along the bisector with
        // a falloff, and the nearest one becomes a sharp corner: the tip turns into a needle.
        // Prototyped on the JSON of the first run (2026-12-16); hairline serif latin gets stray spikes, so leave it off there.
        var ps = paths(glyph), n = 0, thr = N.angle || 45, w = (N.win || 0.06) * size;
        var Lmax = (N.max || 0.55) * size, Len = (N.len || 0.3) * size, reach = (N.reach || 1.5) * w;
        for (var pi = 0; pi < ps.length; pi++) {
            var p = ps[pi];
            if (!p.closed || p.pathPoints.length < 3) continue;
            var gb = p.geometricBounds, hole = false;
            for (var q = 0; q < ps.length && !N.hole; q++) {
                if (q !== pi && inside(gb, ps[q].geometricBounds) && Math.abs(signedArea(ps[q].pathPoints)) > Math.abs(signedArea(p.pathPoints))) hole = true;
            }
            if (hole) continue;
            var pts = p.pathPoints, cnt = pts.length, S = [], k, j;
            for (k = 0; k < cnt; k++) {
                var A0 = pts[k], B0 = pts[(k + 1) % cnt];
                var p0 = A0.anchor, p1 = A0.rightDirection, p2 = B0.leftDirection, p3 = B0.anchor;
                var m = Math.max(2, Math.floor((dist(p0, p1) + dist(p1, p2) + dist(p2, p3)) / 2));
                for (j = 0; j < m; j++) S.push(bez(p0, p1, p2, p3, j / m));
            }
            var Ns = S.length, sa = [0];
            for (k = 1; k < Ns; k++) sa.push(sa[k - 1] + dist(S[k - 1], S[k]));
            var tot = sa[Ns - 1] + dist(S[Ns - 1], S[0]);
            var area = 0;
            for (k = 0; k < Ns; k++) area += S[k][0] * S[(k + 1) % Ns][1] - S[(k + 1) % Ns][0] * S[k][1];
            var at = function (arc) {
                arc = ((arc % tot) + tot) % tot;
                var lo = 0, hi = Ns - 1;
                while (lo < hi) { var mid = Math.ceil((lo + hi) / 2); if (sa[mid] <= arc) lo = mid; else hi = mid - 1; }
                return S[lo];
            };
            var th = [];
            for (k = 0; k < Ns; k++) {
                var P0 = S[k], a = at(sa[k] - w), b = at(sa[k] + w);
                var u = norm(sub(a, P0)), v = norm(sub(b, P0));
                if (!u || !v) { th.push(180); continue; }
                var ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) * 180 / Math.PI;
                var cross = (P0[0] - a[0]) * (b[1] - P0[1]) - (P0[1] - a[1]) * (b[0] - P0[0]);
                th.push((cross > 0) === (area > 0) ? ang : 180);
            }
            var moves = [];
            for (k = 0; k < cnt; k++) moves.push([0, 0, false]);
            for (k = 0; k < Ns; k++) {
                if (th[k] >= thr) continue;
                var isMin = true;
                for (j = 0; j < Ns && isMin; j++) {
                    var dd = Math.abs(sa[j] - sa[k]);
                    dd = Math.min(dd, tot - dd);
                    if (dd < w && (th[j] < th[k] || (th[j] === th[k] && j < k))) isMin = false;
                }
                if (!isMin) continue;
                var Pk = S[k], ua = norm(sub(at(sa[k] - w), Pk)), vb = norm(sub(at(sa[k] + w), Pk));
                var bis = norm([-(ua[0] + vb[0]), -(ua[1] + vb[1])]);
                if (!bis) continue;
                var d = Math.min(Lmax, Len * (1 - th[k] / thr)), best = -1, bestD = 1e9;
                for (j = 0; j < cnt; j++) {
                    var dj = dist(pts[j].anchor, Pk);
                    if (dj >= reach) continue;
                    var f = (1 - dj / reach) * (1 - dj / reach);
                    moves[j][0] += bis[0] * d * f;
                    moves[j][1] += bis[1] * d * f;
                    if (dj < bestD) { bestD = dj; best = j; }
                }
                if (best >= 0) moves[best][2] = true;
                n++;
            }
            for (k = 0; k < cnt; k++) {
                var mv = moves[k];
                if (!mv[0] && !mv[1] && !mv[2]) continue;
                var pp = pts[k], an = pp.anchor, ld = pp.leftDirection, rd = pp.rightDirection;
                var na = [an[0] + mv[0], an[1] + mv[1]];
                pp.anchor = na;
                if (mv[2]) { pp.leftDirection = na; pp.rightDirection = na; pp.pointType = PointType.CORNER; }
                else { pp.leftDirection = [ld[0] + mv[0], ld[1] + mv[1]]; pp.rightDirection = [rd[0] + mv[0], rd[1] + mv[1]]; }
            }
        }
        return n;
    }

    function overlap(a, b) { return a[0] < b[2] && a[2] > b[0] && a[1] > b[3] && a[3] < b[1]; }

    // ------------------------------------------------------------ JSON of the outlines (Beziers, item frame, y down)
    function r2(x) { return Math.round(x * 100) / 100; }
    function geomOf(item, ox, oy) {
        var ps = paths(item), out = [];
        for (var i = 0; i < ps.length; i++) {
            var pts = ps[i].pathPoints, v = [];
            for (var k = 0; k < pts.length; k++) {
                var a = pts[k].anchor, l = pts[k].leftDirection, r = pts[k].rightDirection;
                v.push([r2(a[0] - ox), r2(oy - a[1]), r2(l[0] - ox), r2(oy - l[1]), r2(r[0] - ox), r2(oy - r[1])]);
            }
            out.push({closed: ps[i].closed, pts: v});
        }
        return out;
    }
    function boxOf(b, ox, oy) { return [r2(b[0] - ox), r2(oy - b[1]), r2(b[2] - ox), r2(oy - b[3])]; }

    // ------------------------------------------------------------ the document
    var doc = app.documents.add(DocumentColorSpace.RGB, 2000, 2000);
    var layer = doc.layers[0];
    var curX = 0, curY = 0, colW = 0, results = [], abIndex = 0;
    var items = spec.items || [];
    var pngScale = spec.png_scale || 2;
    for (var ii = 0; ii < items.length; ii++) {
        var it = items[ii], size = it.size || 300, chars = [];
        var txt = String(it.text);
        for (var c = 0; c < txt.length; c++) if (!/\s/.test(txt.charAt(c))) chars.push(txt.charAt(c));
        var tf = doc.textFrames.add();
        tf.contents = txt;
        if (it.vertical) tf.orientation = TextOrientation.VERTICAL;
        var ca = tf.textRange.characterAttributes;
        try { ca.textFont = app.textFonts.getByName(it.font); } catch (e) { throw new Error("font not installed: " + it.font); }
        ca.size = size;
        if (it.tracking) ca.tracking = it.tracking;
        if (it.hscale) ca.horizontalScale = it.hscale;
        if (it.vscale) ca.verticalScale = it.vscale;
        if (it.palt) { try { ca.proportionalMetrics = true; } catch (e2) { mvlog("palt not set: " + e2); } }
        tf.position = [curX, curY];
        var anc = tf.anchor, ox = anc[0], oy = anc[1];
        var grp = tf.createOutline();
        var gl = leaves(grp, []);
        // reading order: left to right (horizontal), top to bottom (vertical)
        gl.sort(function (a, b) {
            var ca2 = center(a.geometricBounds), cb2 = center(b.geometricBounds);
            return it.vertical ? cb2[1] - ca2[1] : ca2[0] - cb2[0];
        });
        if (gl.length !== chars.length) mvlog(it.id + ": " + gl.length + " outlines for " + chars.length + " characters");
        // --- cell fitting
        if (it.cell) {
            var C = it.cell, x = ox, cw = (C.w || 0.26) * size, chh = (C.h || 1.0) * size;
            // vertical factor of the ordinary glyphs: marks such as ー keep their own height times this factor
            var fys = [];
            for (var g0 = 0; g0 < gl.length; g0++) {
                if (KEEP.indexOf(chars[g0] || "") >= 0 || SMALL.indexOf(chars[g0] || "") >= 0) continue;
                var b0 = gl[g0].geometricBounds;
                fys.push(chh / Math.max(b0[1] - b0[3], 1e-3));
            }
            fys.sort(function (p1, p2) { return p1 - p2; });
            var fyMed = fys.length ? fys[Math.floor(fys.length / 2)] : 1;
            for (var g = 0; g < gl.length; g++) {
                var ch = chars[g] || "", small = SMALL.indexOf(ch) >= 0, keep = KEEP.indexOf(ch) >= 0;
                var narrow = NARROW.indexOf(ch) >= 0;
                var th = chh * (small ? (C.small_h || 0.62) : 1), tw = cw * (small ? (C.small_w || 0.85) : 1);
                var bb = gl[g].geometricBounds, gw = bb[2] - bb[0], gh = bb[1] - bb[3];
                var fy = keep ? fyMed * 0.55 : th / Math.max(gh, 1e-3);           // marks: thinner than the ordinary strokes
                if (narrow) { x += 0.1 * size; tw = gw * fy + 0.06 * size; }      // ！ ？: same scale both ways, own width, apart
                var fx = narrow ? fy : tw / Math.max(gw, 1e-3);
                gl[g].resize(fx * 100, fy * 100, true, true, true, true, 100, Transformation.BOTTOMLEFT);
                bb = gl[g].geometricBounds;
                var yb = keep ? oy + chh / 2 - (bb[1] - bb[3]) / 2 : oy;          // marks sit on the middle of the cell
                gl[g].translate(x - bb[0], yb - bb[3]);
                if (C.shear) {
                    var m = app.getIdentityMatrix();
                    m.mValueC = C.shear;                                       // y up: positive leans the top right
                    gl[g].transform(m, true, true, true, true, 100, Transformation.BOTTOMLEFT);
                }
                x += tw + (C.track || 0) * size;
            }
        }
        // --- per-glyph tweaks
        if (it.glyph) {
            for (var gk in it.glyph) {
                if (!it.glyph.hasOwnProperty(gk) || !gl[+gk]) continue;
                var T = it.glyph[gk], gi = gl[+gk];
                if (T.sx || T.sy) gi.resize((T.sx || 1) * 100, (T.sy || 1) * 100, true, true, true, true, 100, Transformation.BOTTOM);
                if (T.rot) gi.rotate(-T.rot, true, true, true, true, Transformation.CENTER);
                if (T.dx || T.dy) gi.translate(T.dx || 0, -(T.dy || 0));
            }
        }
        // --- needles
        var nNeedle = 0;
        if (it.needle) for (var g2 = 0; g2 < gl.length; g2++) nNeedle += needles(gl[g2], it.needle, size);
        var nCut = 0;
        if (it.cuts && it.cuts.length) mvlog(it.id + ": cuts are made in the cloud (tools/ai_letters.py), not here");
        // --- core colour (also the JSON geometry)
        var S = typeof it.style === "string" ? {fill: it.style} : (it.style || {fill: "#ffffff"});
        var core = layer.groupItems.add();
        for (var g4 = gl.length - 1; g4 >= 0; g4--) gl[g4].move(core, ElementPlacement.PLACEATBEGINNING);
        var gjson = [];
        for (var g5 = 0; g5 < gl.length; g5++) {
            gjson.push({ch: chars[g5] || "", box: boxOf(gl[g5].geometricBounds, ox, oy), paths: geomOf(gl[g5], ox, oy)});
        }
        // --- style: stacked outlines below the face, outermost (thickest) at the bottom
        var styled = layer.groupItems.add();
        var strokes = S.strokes || [];
        for (var si = 0; si < strokes.length; si++) {
            var cp = core.duplicate(styled, ElementPlacement.PLACEATBEGINNING);   // each inner outline above the last
            if (S.whole) cp = toCompound(cp);
            var sc = makeColor(doc, strokes[si][0]);
            paint(cp, sc, sc, strokes[si][1], S.join || "round");
            gradAngle(cp, strokes[si][0]);
        }
        var face = core.duplicate(styled, ElementPlacement.PLACEATBEGINNING);
        if (S.whole) face = toCompound(face);
        paint(face, makeColor(doc, S.fill || "#ffffff"), null, 0);
        gradAngle(face, S.fill);
        core.hidden = true;
        // --- artboard around the styled item
        var vb = styled.visibleBounds, mg = (spec.margin === undefined ? 0.12 : spec.margin) * size;
        var rect = [Math.floor(vb[0] - mg), Math.ceil(vb[1] + mg), Math.ceil(vb[2] + mg), Math.floor(vb[3] - mg)];
        if (abIndex === 0) doc.artboards[0].artboardRect = rect; else doc.artboards.add(rect);
        doc.artboards[abIndex].name = it.id;
        var info = {id: it.id, text_len: chars.length, outlines: gl.length, needles: nNeedle, cuts: nCut,
                    artboard: boxOf(rect, ox, oy), size: size, png_scale: pngScale};
        // --- PNG exports
        var e = new ExportOptionsPNG24();
        e.transparency = true;
        e.artBoardClipping = true;
        e.antiAliasing = true;
        e.horizontalScale = e.verticalScale = pngScale * 100;
        doc.artboards.setActiveArtboardIndex(abIndex);
        if (it.png !== false) doc.exportFile(new File(OUT + "\\" + it.id + ".png"), ExportType.PNG24, e);
        if (it.png_glyphs) {
            // the face and each stroke copy hold the glyphs in the same order; show glyph k in every copy only
            var copies = [];
            for (var s2 = 0; s2 < styled.pageItems.length; s2++) copies.push(leaves(styled.pageItems[s2], []));
            for (var k2 = 0; k2 < gl.length; k2++) {
                for (var s3 = 0; s3 < copies.length; s3++) for (var k3 = 0; k3 < copies[s3].length; k3++) copies[s3][k3].hidden = (k3 !== k2);
                doc.exportFile(new File(OUT + "\\" + it.id + "_g" + k2 + ".png"), ExportType.PNG24, e);
            }
            for (var s4 = 0; s4 < copies.length; s4++) for (var k4 = 0; k4 < copies[s4].length; k4++) copies[s4][k4].hidden = false;
            info.png_glyphs = gl.length;
        }
        if (it.json !== false) {
            var jf = new File(OUT + "\\" + it.id + ".json");
            jf.encoding = "UTF-8";
            if (jf.open("w")) { jf.write(mvJSON({id: it.id, text: txt, font: it.font, size: size, vertical: !!it.vertical,
                                                   artboard: info.artboard, png_scale: pngScale, glyphs: gjson})); jf.close(); }
        }
        core.hidden = false;
        core.remove();                                                       // the .ai keeps the styled copy only
        results.push(info);
        mvlog(it.id + ": " + gl.length + " glyphs, " + nNeedle + " needles, " + nCut + " cuts");
        // --- flow layout: next item below, new column when the canvas runs out
        colW = Math.max(colW, rect[2] - rect[0]);
        curY = rect[3] - 200;
        if (curY < -6000) { curY = 0; curX += colW + 400; colW = 0; }
        abIndex++;
    }
    var aio = new IllustratorSaveOptions();
    aio.pdfCompatible = true;
    doc.saveAs(new File(OUT + "\\" + (spec.doc || "letters") + ".ai"), aio);
    doc.close(SaveOptions.DONOTSAVECHANGES);
    app.coordinateSystem = oldCS;
    MVJOB.result = {items: results};
})();
