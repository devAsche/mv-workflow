# Builds pc/autopilot/mv/ae/build_neon_v8.jsx from build_neon_v7.jsx (patches below), so the v7->v8 diff stays readable.
import re, sys
src = open("/home/user/mvw/pc/autopilot/mv/ae/build_neon_v7.jsx", encoding="utf-8").read()
if src.startswith("﻿"): src = src[1:]
s = src

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n >= 1, ("missing", old[:80])
    if count == 1: assert n == 1, ("not unique", n, old[:80])
    s = s.replace(old, new)

# ---- header
rep("// build_neon_v7.jsx - High-Luxury Full-Length (3m56s) Commercial MV Engine for After Effects 25.6+",
    "// build_neon_v8.jsx - NEON ADDICTION full MV, v8 = Gemini's v7 engine + Claude's fixes for 凌さん's six notes (2026-12-04):\n"
    "//   timing from full_mv_cues_v8.json (CTC + vocal onsets), solid lettering + soft dark plates under words on pictures,\n"
    "//   pictures at full strength, real audio spectrum + beat step-sequencer in the letterbox, beat-locked grid floor on\n"
    "//   plain dark worlds, Bass! Drop! as a hard-cut montage on every beat. Generated from v7 by make_v8_jsx.py.\n"
    "// (v7 header follows)\n// build_neon_v7.jsx - High-Luxury Full-Length (3m56s) Commercial MV Engine for After Effects 25.6+")
rep('var OUT_NAME   = P.name || "MV_NEON_V7";', 'var OUT_NAME   = P.name || "MV_NEON_V8";')

# ---- M2/M3: pictures at full strength (v7 laid them at 56-88% over black, which read as dull)
rep("        var op = o.op || 68;\n        if (o.fadeIn) {",
    "        var op = Math.min(100, (o.op || 68) + 32);   // v8: full-strength picture, contrast comes from plates under words\n"
    "        if (mode !== \"jacket_ht\") MV.fx(L, \"ADBE Brightness & Contrast 2\", {\"ADBE Brightness & Contrast 2-0001\": -4, \"ADBE Brightness & Contrast 2-0002\": 16});\n"
    "        if (o.fadeIn) {")
rep("        MV.tr(L, \"opacity\").setValue(bgOp || 66);\n        MV.fx(L, \"ADBE Tint\", {\"ADBE Tint-0001\": MV.hex(\"#040408\")",
    "        MV.tr(L, \"opacity\").setValue(Math.min(100, (bgOp || 66) + 18));\n        MV.fx(L, \"ADBE Tint\", {\"ADBE Tint-0001\": MV.hex(\"#040408\")")
rep("        MV.tr(L, \"opacity\").setValue(op || 72);\n        return L;\n    }\n\n    // Build ALL 91 World Spans",
    "        MV.tr(L, \"opacity\").setValue(Math.min(100, (op || 72) + 24));\n        return L;\n    }\n\n    // Build ALL 91 World Spans")

# ---- M4: Bass! Drop! quad/triptych (translucent, muddy) -> beat montage (added further below)
rep("    (function addBassDropQuad() {", "    if (P.v7_db_panels) (function addBassDropQuad() {")
rep("    (function addBassDropTriptych() {", "    if (P.v7_db_panels) (function addBassDropTriptych() {")

MONTAGE = r'''
    // --- v8: BASS! DROP! HARD-CUT MONTAGE: one full-frame picture per beat, punch-in on the beat, negative on bar starts.
    // Skips light (off-white) worlds so black words there stay on white. Every cut lands on a beat_this beat.
    (function addDropMontage() {
        var beats = SCORE.beats || [], downs = SCORE.downbeats || [];
        var tA = P.db_from || anc("db_drop", 147.963), tB = P.db_to || anc("br_seijaku", 162.84);
        var pool = [ftE01a, ftJacketBG, ftE03a, ftE16a, ftE12a, ftE04a, ftE07a, ftJacketBG];
        var bs = [];
        for (var i = 0; i < beats.length; i++) if (beats[i] >= tA - 0.02 && beats[i] < tB - 0.1) bs.push(beats[i]);
        function isDown(t) { for (var j = 0; j < downs.length; j++) if (Math.abs(downs[j] - t) < 0.03) return true; return false; }
        for (var k = 0; k < bs.length; k++) {
            var t0 = snapF(bs[k]), t1 = snapF(k + 1 < bs.length ? bs[k + 1] : tB);
            if (t1 <= t0 + 1 / FPS) continue;
            if (worldThemeAt(t0 + 0.01) === "light") continue;
            var ft = pool[k % pool.length];
            var L = compWorld.layers.add(ft);
            L.name = "DB_Cut_" + k;
            L.inPoint = t0; L.outPoint = t1;
            var s = Math.max(W / ft.width, H / ft.height) * 100;
            var alt = (ft === ftJacketBG) ? ((k % 2) ? [W / 2, H / 2 + 220] : [W / 2, H / 2 - 160]) : [W / 2, H / 2];
            MV.tr(L, "position").setValue(alt);
            safeKeys(MV.tr(L, "scale"), [[t0, [s * 1.14, s * 1.14]], [Math.min(t1, t0 + 5 / FPS), [s * 1.02, s * 1.02]], [t1, [s, s]]], "out");
            MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": -6, "ADBE Brightness & Contrast 2-0002": 22});
            if (isDown(bs[k])) {
                MV.fx(L, "ADBE Invert", {});
                MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#06040C"), "ADBE Tint-0002": (k % 8 < 4) ? C_CYN : C_MAG, "ADBE Tint-0003": 100});
            }
        }
    })();
'''
rep("    // --- AUTOMATIC DARK CINEMA VIGNETTE SCRIM", MONTAGE + "\n    // --- AUTOMATIC DARK CINEMA VIGNETTE SCRIM")

# ---- M5: beat-locked perspective grid floor on plain dark (obsidian) worlds
GRID = r'''
    // --- v8: BEAT-LOCKED GRID FLOOR on plain dark worlds (v7 left them black). One cross line reaches the viewer per beat:
    // a slider is keyed to the beat index at every beat_this beat, so the motion follows the song's real beats.
    (function addBeatGrid() {
        var beats = SCORE.beats || [];
        if (!beats.length) return;
        var ctl = compWorld.layers.addNull(); ctl.name = "BeatPhase"; ctl.enabled = false;
        var sl = MV.fx(ctl, "ADBE Slider Control", {});
        var sp = MV.findProp(sl, "ADBE Slider Control-0001");
        var ts = [], vs = [];
        for (var i = 0; i < beats.length; i++) { ts.push(beats[i]); vs.push(i); }
        sp.setValuesAtTimes(ts, vs);
        var G = compWorld.layers.addShape(); G.name = "GridFloor";
        G.inPoint = 0; G.outPoint = DUR;
        var root = G.property("ADBE Root Vectors Group");
        var HZ = 640, NL = 11;
        // cross lines (move toward the viewer)
        for (var k = 0; k < NL; k++) {
            var g = root.addProperty("ADBE Vector Group"); g.name = "X" + k;
            var v = g.property("ADBE Vectors Group");
            var p = v.addProperty("ADBE Vector Shape - Group");
            MV.expr(p.property("ADBE Vector Shape"),
                "var ph = thisComp.layer(\"BeatPhase\").effect(1)(1); ph = ph - Math.floor(ph);" +
                "var d = Math.max(0.35, " + (k + 1) + " - ph); var y = " + HZ + " + (" + (H - HZ) + " * 0.9) / d;" +
                "createPath([[-" + (W / 2) + ", y - " + (H / 2) + "], [" + (W / 2) + ", y - " + (H / 2) + "]], [], [], false);");
            var st = v.addProperty("ADBE Vector Graphic - Stroke");
            st.property("ADBE Vector Stroke Color").setValue(k % 4 === 0 ? C_CYN : MV.hex("#7A5CFF"));
            st.property("ADBE Vector Stroke Width").setValue(1.4);
            MV.expr(st.property("ADBE Vector Stroke Opacity"),
                "var ph = thisComp.layer(\"BeatPhase\").effect(1)(1); ph = ph - Math.floor(ph); var d = Math.max(0.35, " + (k + 1) + " - ph); linear(d, 0.6, " + NL + ", 100, 8);");
        }
        // rails toward the vanishing point
        for (var r = -9; r <= 9; r++) {
            var g2 = root.addProperty("ADBE Vector Group"); g2.name = "R" + r;
            var v2 = g2.property("ADBE Vectors Group");
            var p2 = v2.addProperty("ADBE Vector Shape - Group");
            var sh = new Shape(); sh.vertices = [[0, HZ - H / 2], [r * 420, H / 2 + 40]]; sh.closed = false;
            p2.property("ADBE Vector Shape").setValue(sh);
            var st2 = v2.addProperty("ADBE Vector Graphic - Stroke");
            st2.property("ADBE Vector Stroke Color").setValue(MV.hex("#5B48C8"));
            st2.property("ADBE Vector Stroke Width").setValue(1.1);
            st2.property("ADBE Vector Stroke Opacity").setValue(55);
        }
        // horizon glow line
        var gh = root.addProperty("ADBE Vector Group"); gh.name = "Horizon";
        var vh = gh.property("ADBE Vectors Group");
        var ph2 = vh.addProperty("ADBE Vector Shape - Group");
        var shh = new Shape(); shh.vertices = [[-W / 2, HZ - H / 2], [W / 2, HZ - H / 2]]; shh.closed = false;
        ph2.property("ADBE Vector Shape").setValue(shh);
        var sth = vh.addProperty("ADBE Vector Graphic - Stroke");
        sth.property("ADBE Vector Stroke Color").setValue(C_MAG);
        sth.property("ADBE Vector Stroke Width").setValue(2.0);
        MV.tr(G, "position").setValue([W / 2, H / 2]);
        MV.fx(G, "ADBE Glo2", {"ADBE Glo2-0002": 80, "ADBE Glo2-0003": 22, "ADBE Glo2-0004": 0.9});
        // fade the rails into the dark toward the horizon (soft linear wipe from the top)
        try { MV.fx(G, "ADBE Linear Wipe", {"ADBE Linear Wipe-0001": 52, "ADBE Linear Wipe-0002": 180, "ADBE Linear Wipe-0003": 260}); } catch (eW) {}
        G.blendingMode = BlendingMode.SCREEN;
        // only on plain dark worlds (cut on the same frame as the world)
        var gk = [[0, 0]];
        for (var wi = 0; wi < WS.length; wi++) {
            var w = WS[wi];
            gk.push([snapF(w.tIn), (w.mode === "obsidian") ? (P.grid_op || 46) : 0]);
        }
        safeKeys(MV.tr(G, "opacity"), gk, "hold");
    })();
'''
rep("    // --- MULTI-PANEL CINEMA SPLITS FOR NON-CHORUS LUXURY", GRID + "\n    // --- MULTI-PANEL CINEMA SPLITS FOR NON-CHORUS LUXURY")

# ---- M6: soft dark plate under every word that sits on a picture
PLATE = r'''
    // --- v8: soft dark plate under words on pictures (凌さん note 3). Off-white worlds use black words, plain dark
    // worlds need none. Cut on the same frames as the word.
    function worldModeAt(t) {
        var ws = SCORE.worlds || [];
        for (var i = 0; i < ws.length; i++) if (ws[i].tIn - 1e-4 <= t && t < ws[i].tOut - 1e-4) return ws[i].mode || "obsidian";
        return "obsidian";
    }
    function inDropMontage(t) { return t >= (P.db_from || anc("db_drop", 147.963)) - 0.02 && t < (P.db_to || anc("br_seijaku", 162.84)); }
    function addTextPlate(id, t0, tOut, w, h, pos, rotZ) {
        if (worldThemeAt(t0 + 0.01) === "light") return;
        if (worldModeAt(t0 + 0.01) === "obsidian" && !inDropMontage(t0 + 0.01)) return;
        var ft = aiFt(id);
        var sPct = (w && w > 0) ? (w / ft.width) * 100 : ((h && h > 0) ? (h / ft.height) * 100 : 100);
        var wPx = ft.width * sPct / 100, hPx = ft.height * sPct / 100;
        var pad = P.plate_pad || 150, fe = P.plate_feather || 120;
        var pw = Math.round(wPx + pad * 2 + fe), ph = Math.round(hPx + pad * 2 + fe);
        var Pl = MV.solid(compK, [0.012, 0.01, 0.03], "Plate_" + id + "_" + Math.round(t0 * 10), pw, ph);
        Pl.inPoint = t0; Pl.outPoint = tOut;
        Pl.threeDLayer = true;
        MV.tr(Pl, "position").setValue([pos[0], pos[1], pos[2] + 8]);
        if (rotZ) Pl.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(rotZ);
        var m = Pl.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var sh = new Shape(); var e = fe / 2;
        sh.vertices = [[e, e], [pw - e, e], [pw - e, ph - e], [e, ph - e]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh);
        m.property("ADBE Mask Feather").setValue([fe, fe]);
        MV.tr(Pl, "opacity").setValue(inDropMontage(t0 + 0.01) ? (P.plate_op_drop || 78) : (P.plate_op || 66));
    }
'''
rep("    function renderLyricCue(c) {", PLATE + "\n    function renderLyricCue(c) {")
rep('''        var anim = c.anim || "mask_r";
        var pos = c.pos || [960, 540, -60];
''', '''        var anim = c.anim || "mask_r";
        var pos = c.pos || [960, 540, -60];
        addTextPlate(c.id, t0, tOut, c.w, c.h, pos, c.rotZ);
''')

# ---- M7: drop the fake sine "spectrum" (it ran at 131.2 BPM, not with the song)
rep("    (function addSpectrumNeedles() {", "    if (P.v7_needles) (function addSpectrumNeedles() {")

# ---- M8/M9: letterbox details in the master: real spectrum, step sequencer on the 16th grid, small labels
LB = r'''
    // --- v8: LETTERBOX DETAILS (drawn on the black bars, so they never cover a picture or a word)
    // 1. real audio spectrum: 16 bands measured from the song at 30 fps (spectrum16.json), mirrored to 32 hairline bars
    (function addRealSpectrum() {
        if (!P.spectrum_file) return;
        var f = new File(P.spectrum_file); if (!f.exists) return;
        f.encoding = "UTF-8"; f.open("r"); var raw = f.read(); f.close();
        var SP = eval("(" + raw + ")");
        var nb = SP.bands, fr = SP.fps, V = SP.v;
        var n = V[0].length, times = [];
        for (var i = 0; i < n; i++) times.push(i / fr);
        var baseY = H - 22, maxH = 46, gap = 11, bw = 3;
        for (var b = 0; b < nb; b++) {
            for (var side = -1; side <= 1; side += 2) {
                var x = W / 2 + side * (b * gap + gap / 2);
                var L = compMaster.layers.addShape(); L.name = "Spec_" + b + (side < 0 ? "L" : "R");
                var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
                var v = g.property("ADBE Vectors Group");
                var rc = v.addProperty("ADBE Vector Shape - Rect");
                rc.property("ADBE Vector Rect Size").setValue([bw, maxH]);
                rc.property("ADBE Vector Rect Position").setValue([0, -maxH / 2]);
                var fl = v.addProperty("ADBE Vector Graphic - Fill");
                fl.property("ADBE Vector Fill Color").setValue(b < 3 ? C_CYN : (b > 12 ? C_MAG : C_SIL));
                MV.tr(L, "position").setValue([x, baseY]);
                if (side < 0) {
                    var kt = [], vals = [];
                    for (var i2 = 0; i2 < n; i2 += 2) { kt.push(times[i2]); vals.push([100, Math.max(4, V[b][i2])]); }
                    MV.tr(L, "scale").setValuesAtTimes(kt, vals);
                } else {
                    MV.expr(MV.tr(L, "scale"), "thisComp.layer(\"Spec_" + b + "L\").transform.scale");
                }
                MV.tr(L, "opacity").setValue(78);
            }
        }
    })();

    // 2. step sequencer on the 16th-note grid (top bar): 16 cells, the lit one walks with the beat
    (function addStepSequencer() {
        var beats = SCORE.beats || [], downs = SCORE.downbeats || [];
        if (beats.length < 2) return;
        var steps = [];   // [time, cellIndex]
        var bar = 0, cell = 0;
        for (var i = 0; i < beats.length - 1; i++) {
            for (var j = 0; j < downs.length; j++) if (Math.abs(downs[j] - beats[i]) < 0.03) { cell = 0; break; }
            for (var q = 0; q < 4; q++) {
                steps.push([beats[i] + (beats[i + 1] - beats[i]) * q / 4, cell % 16]);
                cell++;
            }
        }
        var x0 = W / 2 - 15 * 14 / 2, y = 48;
        for (var c = 0; c < 16; c++) {
            var L = compMaster.layers.addShape(); L.name = "Step_" + c;
            var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var v = g.property("ADBE Vectors Group");
            var rc = v.addProperty("ADBE Vector Shape - Rect");
            rc.property("ADBE Vector Rect Size").setValue([8, 8]);
            var fl = v.addProperty("ADBE Vector Graphic - Fill");
            fl.property("ADBE Vector Fill Color").setValue(c % 4 === 0 ? C_CYN : C_SIL);
            MV.tr(L, "position").setValue([x0 + c * 14, y]);
            var dim = (c % 4 === 0 ? 26 : 14), ts = [0], vs = [dim];
            for (var k = 0; k < steps.length; k++) {
                if (steps[k][1] !== c) continue;
                ts.push(steps[k][0]); vs.push(95);
                ts.push(k + 1 < steps.length ? steps[k + 1][0] : steps[k][0] + 0.11); vs.push(dim);
            }
            var op = MV.tr(L, "opacity");
            op.setValuesAtTimes(ts, vs);
            for (var kk = 1; kk <= op.numKeys; kk++) op.setInterpolationTypeAtKey(kk, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
        }
    })();

    // 3. small editorial labels: title (top left), section (top right), running time (bottom right)
    (function addLabels() {
        var font = MV.pickFont(P.label_fonts || ["MonaSansExpanded-Medium", "MonaSans-Medium", "MonaSansExpanded-Regular", "MonaSans-Regular", "ArialMT"]);
        function lab(str, x, y, just) {
            var L = MV.text(compMaster, str, {font: font, size: 17, fill: [0.86, 0.86, 0.9], tracking: 260, justify: just, noCenter: true, pos: [x, y]});
            MV.tr(L, "opacity").setValue(70);
            return L;
        }
        lab("NEON ADDICTION", 96, 55, ParagraphJustification.LEFT_JUSTIFY);
        var secL = lab("INTRO", W - 96, 55, ParagraphJustification.RIGHT_JUSTIFY);
        var secs = SCORE.sections || [];
        if (secs.length) {
            var sd = secL.property("ADBE Text Properties").property("ADBE Text Document");
            for (var i = 0; i < secs.length; i++) {
                var d = sd.valueAtTime(0, false);
                d.text = String(secs[i].label).toUpperCase();
                sd.setValueAtTime(snapF(secs[i].start), d);
            }
        }
        var tc = lab("00:00:00", W - 96, H - 34, ParagraphJustification.RIGHT_JUSTIFY);
        MV.expr(tc.property("ADBE Text Properties").property("ADBE Text Document"),
            "var t = Math.max(0, time); var m = Math.floor(t / 60), s = Math.floor(t % 60), f = Math.floor((t * 30) % 30);" +
            "function p(n){ return (n < 10 ? '0' : '') + n; } p(m) + ':' + p(s) + ':' + p(f);");
        lab("130 BPM", 96, H - 34, ParagraphJustification.LEFT_JUSTIFY);
    })();
'''
rep("    // --- 3. DIAGNOSTIC STILLS & OPTIONAL FAST SLICE PROTOTYPE RENDER ---", LB + "\n    // --- 3. DIAGNOSTIC STILLS & OPTIONAL FAST SLICE PROTOTYPE RENDER ---")

# ---- v8c: text plates sit behind every word. compK is 3D, so layers are depth-sorted:
# a later cue's plate at pos.z+8 could land in front of an earlier word (35.2 s, 228.6 s greyed).
rep("MV.tr(Pl, \"position\").setValue([pos[0], pos[1], pos[2] + 8]);",
    "MV.tr(Pl, \"position\").setValue([pos[0], pos[1], (P.plate_z !== undefined ? P.plate_z : -26)]);")

# ---- v8c: warm light leaks (Rose Bloom / Double Leak read brown-orange) are tinted to the neon palette
rep("    function addLightLeak(comp, ft, tIn, tOut, opacity, flipX, name) {",
    """    function neonLeakTint(L, ft) {
        if (P.leak_tint === false) return;
        var col = null;
        if (ft === ftLL_Rose) col = P.leak_rose_col || "#FF2A8C";
        else if (ft === ftLL_Dbl) col = P.leak_dbl_col || "#8A4DFF";
        if (!col) return;
        MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(col), "ADBE Tint-0003": 100});
    }

    function addLightLeak(comp, ft, tIn, tOut, opacity, flipX, name) {""")
rep("            MV.tr(L, \"opacity\").setValue(opacity || 46);\n            cur += seg;",
    "            MV.tr(L, \"opacity\").setValue(opacity || 46);\n            neonLeakTint(L, ft);\n            cur += seg;")
rep("            MV.tr(FL, \"opacity\").setValue(o.frontLeakOp || 20);",
    "            MV.tr(FL, \"opacity\").setValue(o.frontLeakOp || 20);\n            neonLeakTint(FL, o.frontLeak);")

# ---- MG wipe pivots and DB tunnels on hard-coded numbers -> use anchors where they exist
open("/home/user/mvw/pc/autopilot/mv/ae/build_neon_v8.jsx", "w", encoding="utf-8").write(s)
print("ok", len(s.splitlines()))
