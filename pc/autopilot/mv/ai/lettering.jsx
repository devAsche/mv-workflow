// lettering.jsx - 作字 (display lettering) made in Illustrator, run by the runner's ai_script job. v1 2026-12-16.
//
// Illustrator sets the type with the fonts installed on the PC (OpenType shaping, vertical text, palt), turns it into
// outlines, and then the script edits the outlines the way a designer would by hand:
//   cell     every glyph squeezed into the same tall cell (the "blade" look: narrow and wide glyphs end up equally wide)
//   glyph    per-glyph scale / shift / rotation (a heavy kanji made bigger, one kana dropped below the baseline ...)
//   needle   sharp tips (払い, ウロコ) pulled out into long needles along their bisector
//   cuts     thin knife bands subtracted from the glyphs they cross (Pathfinder, then expanded)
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
//            needle: {angle: 50, len: 0.3, max: 0.6, hole: false},
//            cuts: [[x0, y0, x1, y1, w], ...]              (px in the item frame, y down: knife bands of width w),
//            style: "#ffffff" | {fill: "#hex" | grad, strokes: [[colour | grad, width px], ...] (outermost first),
//                                 join: "miter" | "round", whole: true (one gradient across the word)},
//            png: true, png_glyphs: false, json: true}]
//   grad = {stops: [["#hex", 0..100], ...], angle: -90}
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
        if (v.angle !== undefined) { try { gc.angle = v.angle; } catch (e) { mvlog("gradient angle not set: " + e); } }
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
    function needles(glyph, N, size) {
        var ps = paths(glyph), n = 0, thr = N.angle || 50, L = (N.len || 0.3) * size, maxL = (N.max || 0.6) * size;
        for (var pi = 0; pi < ps.length; pi++) {
            var p = ps[pi];
            if (!p.closed || p.pathPoints.length < 3) continue;
            var gb = p.geometricBounds, hole = false;
            for (var q = 0; q < ps.length && !N.hole; q++) {
                if (q !== pi && inside(gb, ps[q].geometricBounds) && Math.abs(signedArea(ps[q].pathPoints)) > Math.abs(signedArea(p.pathPoints))) hole = true;
            }
            if (hole) continue;
            var pts = p.pathPoints, cnt = pts.length, A = signedArea(pts), moves = [];
            for (var k = 0; k < cnt; k++) {
                var P0 = pts[k], an = P0.anchor;
                var prev = pts[(k - 1 + cnt) % cnt], next = pts[(k + 1) % cnt];
                var inH = same(P0.leftDirection, an) ? (same(prev.rightDirection, an) ? prev.anchor : prev.rightDirection) : P0.leftDirection;
                var outH = same(P0.rightDirection, an) ? (same(next.leftDirection, an) ? next.anchor : next.leftDirection) : P0.rightDirection;
                var u = norm(sub(inH, an)), v = norm(sub(outH, an));
                if (!u || !v) continue;
                var cosT = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])), ang = Math.acos(cosT) * 180 / Math.PI;
                if (ang >= thr) continue;
                var cross = (an[0] - inH[0]) * (outH[1] - an[1]) - (an[1] - inH[1]) * (outH[0] - an[0]);
                if ((cross > 0) !== (A > 0)) continue;                          // concave corner of the filled shape
                var bis = norm([-(u[0] + v[0]), -(u[1] + v[1])]);
                if (!bis) continue;
                var d = Math.min(maxL, L * (1 - ang / thr));
                moves.push([k, [an[0] + bis[0] * d, an[1] + bis[1] * d]]);
            }
            for (var m = 0; m < moves.length; m++) {
                var pp = pts[moves[m][0]];
                pp.anchor = moves[m][1];
                pp.leftDirection = moves[m][1];
                pp.rightDirection = moves[m][1];
                pp.pointType = PointType.CORNER;
                n++;
            }
        }
        return n;
    }

    // ------------------------------------------------------------ knife cuts (Pathfinder Minus Front, expanded)
    function overlap(a, b) { return a[0] < b[2] && a[2] > b[0] && a[1] > b[3] && a[3] < b[1]; }
    function cutGlyph(doc, layer, glyph, band) {
        doc.selection = null;
        var b = band.duplicate();
        b.move(glyph, ElementPlacement.PLACEBEFORE);
        glyph.selected = true;
        b.selected = true;
        app.executeMenuCommand("Live Pathfinder Subtract");
        app.executeMenuCommand("expandStyle");
        var s = doc.selection;
        var res = s && s.length ? s[0] : null;
        doc.selection = null;
        return res;
    }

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
            for (var g = 0; g < gl.length; g++) {
                var ch = chars[g] || "", small = SMALL.indexOf(ch) >= 0;
                var th = chh * (small ? (C.small_h || 0.62) : 1), tw = cw * (small ? (C.small_w || 0.85) : 1);
                var bb = gl[g].geometricBounds, gw = bb[2] - bb[0], gh = bb[1] - bb[3];
                gl[g].resize(tw / Math.max(gw, 1e-3) * 100, th / Math.max(gh, 1e-3) * 100, true, true, true, true, 100, Transformation.BOTTOMLEFT);
                bb = gl[g].geometricBounds;
                gl[g].translate(x - bb[0], oy - bb[3]);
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
        // --- cuts
        var nCut = 0;
        if (it.cuts && it.cuts.length) {
            for (var ci = 0; ci < it.cuts.length; ci++) {
                var K = it.cuts[ci], x0 = ox + K[0], y0 = oy - K[1], x1 = ox + K[2], y1 = oy - K[3], hw = (K[4] || 4) / 2;
                var d = norm([x1 - x0, y1 - y0]);
                if (!d) continue;
                var nx = -d[1] * hw, ny = d[0] * hw;
                var band = layer.pathItems.add();
                band.setEntirePath([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]);
                band.closed = true;
                band.filled = true;
                band.fillColor = hexColor("#000000");
                band.stroked = false;
                for (var g3 = 0; g3 < gl.length; g3++) {
                    if (!overlap(gl[g3].geometricBounds, band.geometricBounds)) continue;
                    try {
                        var res = cutGlyph(doc, layer, gl[g3], band);
                        if (res) { gl[g3] = res; nCut++; }
                    } catch (e3) { mvlog(it.id + ": cut " + ci + " on glyph " + g3 + " failed: " + e3); }
                }
                band.remove();
            }
        }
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
            if (S.whole) { try { doc.selection = null; cp.selected = true; app.executeMenuCommand("compoundPath"); cp = doc.selection[0]; doc.selection = null; } catch (e4) { mvlog("compound: " + e4); } }
            var sc = makeColor(doc, strokes[si][0]);
            paint(cp, sc, sc, strokes[si][1], S.join || "round");
        }
        var face = core.duplicate(styled, ElementPlacement.PLACEATBEGINNING);
        if (S.whole) { try { doc.selection = null; face.selected = true; app.executeMenuCommand("compoundPath"); face = doc.selection[0]; doc.selection = null; } catch (e5) { mvlog("compound: " + e5); } }
        paint(face, makeColor(doc, S.fill || "#ffffff"), null, 0);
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
