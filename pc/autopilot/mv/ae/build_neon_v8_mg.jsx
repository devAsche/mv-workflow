// build_neon_v8_mg.jsx - Nate x SHIROTA x tora Reference-Matched Motion Graphics Full MV Engine (AE 25.6+)
// Data-driven (100% lyrics-free in git): reads unified frame-snapped score from P.cues_file + Illustrator 2027 .ai vectors.
// Core Architecture:
//   1. ZERO Beat-Bounce Zoom-Pumping & ZERO Rattling: Pure choreographed 3D camera glides & Expo-Out geometric motion.
//   2. 100% Unified Entry/Exit Timing: Every scene's world, 3D MG rig, portrait, and lyric shares exact snapF(tIn)/snapF(tOut).
//   3. 10 Reference-Matched Native AE Vector MG Systems:
//      - Nate Persistent Global Letterbox Chrome (drifting wireframe mesh + live timecode + frame counter + section HUD)
//      - Nate 3D Tilted Cyber Mandala Floor + Spinning 3D Wireframe Cube + Stacked Pedestals
//      - Nate 1 -> 3x3 (9-Tile) Motion-Tiled HUD Radar Matrix & 4-Quadrant Color Grid
//      - Nate 36-Tick 3D Clockwork HUD Dial, 5-Ring '+' Cluster, Crimson Alert Banner, 4-Bar Opaque Occlusion Wipes & Micro-Rest
//      - SHIROTA Editorial White Card, Dual-Terminal Pin-Frames, 5x5 Halftone Dot Matrices, [X][X][X] Ticks, HANABI Orbits, 8-Point Sacred Star & 3-Layer Illustration Sandwich
//      - tora Kinetic Shard-Matte Display Typography (Alpha Track Matte over 24 diagonal streaking geometric shards!), Polarity-Flip Confetti, Boolean Crescent & 20-Copy Repeater Spirograph Arc Fan!

(function () {
    // ----------------------------------------------------------------- 0. Safe clean project
    (function safeCloseOwn() {
        var p = app.project;
        if (p && p.dirty && p.numItems > 0) {
            var allOwn = true;
            for (var i = 1; i <= p.numItems; i++) {
                var it = p.item(i);
                var nm = it.name || "";
                if (nm.indexOf("MV_") === 0 || nm.indexOf("COMP_") === 0 || nm.indexOf("NEON") === 0 || nm.indexOf("alley_") === 0 ||
                    it instanceof FolderItem || (it instanceof FootageItem && it.mainSource instanceof SolidSource)) continue;
                if (it instanceof FootageItem && it.file && /[\\\/]autopilot[\\\/]/i.test(it.file.fsName)) continue;
                allOwn = false; break;
            }
            if (allOwn) { try { p.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (e) {} }
        }
    })();

    MV.newProject();

    // ----------------------------------------------------------------- 1. Params & Load Unified Score
    var P = (typeof MVJOB !== "undefined" && MVJOB.params) ? MVJOB.params : {};
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_v8mg") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var cuesFile = new File(P.cues_file || "C:/AI model/autopilot/work/mv/neon/full_mv_cues_v8_mg.json");
    if (!cuesFile.exists) throw new Error("Cues JSON not found: " + cuesFile.fsName);
    cuesFile.encoding = "UTF-8"; cuesFile.open("r");
    var rawCues = cuesFile.read(); cuesFile.close();
    if (rawCues.charCodeAt(0) === 0xFEFF) rawCues = rawCues.slice(1);
    var SCORE = eval("(" + rawCues + ")");
    var A = SCORE.anchors || {};
    var SCENES = SCORE.scenes || [];
    function anc(k, fb) { return (A[k] !== undefined) ? A[k] : fb; }

    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || SCORE.fps || 30;
    var DUR = P.duration || SCORE.duration || 236.37;
    var OUT_NAME   = P.name || "MV_NEON_V8_MG";
    var AI_DIR     = P.ai_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_full_ai";
    var FILTER_DIR = P.filter_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v5";

    // Curated High-Res Visual Assets
    var ftAudio    = MV.importFile(P.audio || "C:/AI model/autopilot/work/mv/neon/NEON_ADDICTION.wav");
    var ftJacketBG = MV.importFile(P.jacket_bg || "C:/AI model/autopilot/work/mv/neon/jacket_bg_hq_2304.png");
    var ftAlley    = MV.importFile(P.alley || "C:/AI model/autopilot/outbox/files/20261204-0250-neon-alley-c1d/alley_c1d.mp4");
    var ftJsna     = MV.importFile(P.jsna  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-jsna/neon_jsna_rgba_00001_.png");
    var ftE04a     = MV.importFile(P.e04a  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-e04a/neon_e04a_rgba_00001_.png");
    var ftE01a     = MV.importFile(P.e01a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e01a/neon_e01a_00001_.png");
    var ftE03a     = MV.importFile(P.e03a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e03a/neon_e03a_00001_.png");
    var ftE07a     = MV.importFile(P.e07a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e07a/neon_e07a_00001_.png");
    var ftE12a     = MV.importFile(P.e12a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e12a/neon_e12a_00001_.png");
    var ftE16a     = MV.importFile(P.e16a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e16a/neon_e16a_00001_.png");
    var ftHalftone = MV.importFile(FILTER_DIR + "/filter_halftone_dots.png");

    var AI_FT = {};
    function aiFt(id) {
        if (!AI_FT[id]) AI_FT[id] = MV.importFile(AI_DIR + "/" + id + ".ai");
        return AI_FT[id];
    }

    // Curated Reference Color Palette (Nate Dark Slate + SHIROTA Editorial + tora Pop-Art)
    var C_VOID  = MV.hex("#0A0D14");
    var C_BAR   = MV.hex("#06090F");
    var C_OCCL  = MV.hex("#141822");
    var C_WHT   = MV.hex("#F3F2EE");
    var C_INK   = MV.hex("#111319");
    var C_SIL   = MV.hex("#EEF0F6");
    var C_CYN   = MV.hex("#00DCFF");
    var C_MAG   = MV.hex("#FF2E88");
    var C_CORAL = MV.hex("#FF545C");
    var C_GOLD  = MV.hex("#FFD038");
    var C_BLUE  = MV.hex("#0078FF");
    var C_VIO   = MV.hex("#8A38FF");
    var C_LIME  = MV.hex("#D2FF42");
    var C_MINT  = MV.hex("#3EE8B5");
    var C_RED   = MV.hex("#D9163A");

    // ----------------------------------------------------------------- 2. Helpers (Frame-Exact & Property-Safe)
    function snapF(t) { return Math.round(t * FPS) / FPS; }

    function safeKeys(prop, list, ease) {
        if (!list || !list.length) return prop;
        var clean = [], i;
        for (i = 0; i < list.length; i++) clean.push([snapF(list[i][0]), list[i][1]]);
        clean.sort(function (a, b) { return a[0] - b[0]; });
        var dedup = [];
        for (i = 0; i < clean.length; i++) {
            if (dedup.length && Math.abs(dedup[dedup.length - 1][0] - clean[i][0]) < 1e-4) {
                dedup[dedup.length - 1] = clean[i];
            } else {
                dedup.push(clean[i]);
            }
        }
        return MV.keys(prop, dedup, ease || "out");
    }

    function addPathShape(comp, name, t0, t1, pts, strokeCol, strokeW, closed, fillCol, fillOp) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(t0));
        L.outPoint = Math.min(DUR, snapF(t1));
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var v = g.property("ADBE Vectors Group");
        var p = v.addProperty("ADBE Vector Shape - Group");
        var sp = new Shape(); sp.vertices = pts; sp.closed = !!closed;
        p.property("ADBE Vector Shape").setValue(sp);
        if (strokeCol) {
            var s = v.addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(strokeCol);
            s.property("ADBE Vector Stroke Width").setValue(strokeW || 1.5);
        }
        if (fillCol) {
            var f = v.addProperty("ADBE Vector Graphic - Fill");
            f.property("ADBE Vector Fill Color").setValue(fillCol);
            f.property("ADBE Vector Fill Opacity").setValue(fillOp !== undefined ? fillOp : 100);
        }
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        return {L: L, v: v};
    }

    function addRectShape(comp, name, t0, t1, cx, cy, rw, rh, strokeCol, strokeW, fillCol, fillOp, roundness) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(t0));
        L.outPoint = Math.min(DUR, snapF(t1));
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var v = g.property("ADBE Vectors Group");
        var r = v.addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue([rw, rh]);
        if (roundness) r.property("ADBE Vector Rect Roundness").setValue(roundness);
        if (strokeCol) {
            var s = v.addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(strokeCol);
            s.property("ADBE Vector Stroke Width").setValue(strokeW || 1.5);
        }
        if (fillCol) {
            var f = v.addProperty("ADBE Vector Graphic - Fill");
            f.property("ADBE Vector Fill Color").setValue(fillCol);
            f.property("ADBE Vector Fill Opacity").setValue(fillOp !== undefined ? fillOp : 100);
        }
        MV.tr(L, "position").setValue([cx, cy]);
        return {L: L, v: v};
    }

    function addEllipseShape(comp, name, t0, t1, cx, cy, dw, dh, strokeCol, strokeW, fillCol, fillOp, dashLen, gapLen) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(t0));
        L.outPoint = Math.min(DUR, snapF(t1));
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var v = g.property("ADBE Vectors Group");
        var e = v.addProperty("ADBE Vector Shape - Ellipse");
        e.property("ADBE Vector Ellipse Size").setValue([dw, dh || dw]);
        if (strokeCol) {
            var s = v.addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(strokeCol);
            s.property("ADBE Vector Stroke Width").setValue(strokeW || 1.5);
            if (dashLen) {
                try {
                    var ds = s.property("ADBE Vector Stroke Dashes");
                    ds.addProperty("ADBE Vector Stroke Dash 1").setValue(dashLen);
                    ds.addProperty("ADBE Vector Stroke Gap 1").setValue(gapLen || dashLen);
                } catch (eD) {}
            }
        }
        if (fillCol) {
            var f = v.addProperty("ADBE Vector Graphic - Fill");
            f.property("ADBE Vector Fill Color").setValue(fillCol);
            f.property("ADBE Vector Fill Opacity").setValue(fillOp !== undefined ? fillOp : 100);
        }
        MV.tr(L, "position").setValue([cx, cy]);
        return {L: L, v: v};
    }

    // Helper: Add SHIROTA 5x5 Rotated Halftone Dot Matrix on a Shape Layer
    function addDotMatrix(comp, name, t0, t1, cx, cy, cols, rows, pitch, dotD, col, op, rotDeg) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(t0));
        L.outPoint = Math.min(DUR, snapF(t1));
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var v = g.property("ADBE Vectors Group");
        var el = v.addProperty("ADBE Vector Shape - Ellipse");
        el.property("ADBE Vector Ellipse Size").setValue([dotD, dotD]);
        var fl = v.addProperty("ADBE Vector Graphic - Fill");
        fl.property("ADBE Vector Fill Color").setValue(col);
        var repX = v.addProperty("ADBE Vector Filter - Repeater");
        repX.property("ADBE Vector Repeater Copies").setValue(cols);
        repX.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([pitch, 0]);
        var repY = v.addProperty("ADBE Vector Filter - Repeater");
        repY.property("ADBE Vector Repeater Copies").setValue(rows);
        repY.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, pitch]);
        MV.tr(L, "position").setValue([cx, cy]);
        if (rotDeg) MV.tr(L, "rotation").setValue(rotDeg);
        MV.tr(L, "opacity").setValue(op || 55);
        return L;
    }

    // Helper: Add SHIROTA [X][X][X] Micro-Accent Row
    function addBoxXArray(comp, name, t0, t1, cx, cy, count, col, op) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(t0));
        L.outPoint = Math.min(DUR, snapF(t1));
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var v = g.property("ADBE Vectors Group");
        var rc = v.addProperty("ADBE Vector Shape - Rect");
        rc.property("ADBE Vector Rect Size").setValue([20, 20]);
        var p1 = v.addProperty("ADBE Vector Shape - Group");
        var s1 = new Shape(); s1.vertices = [[-10, -10], [10, 10]]; s1.closed = false;
        p1.property("ADBE Vector Shape").setValue(s1);
        var p2 = v.addProperty("ADBE Vector Shape - Group");
        var s2 = new Shape(); s2.vertices = [[10, -10], [-10, 10]]; s2.closed = false;
        p2.property("ADBE Vector Shape").setValue(s2);
        var st = v.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(col);
        st.property("ADBE Vector Stroke Width").setValue(1.4);
        var rep = v.addProperty("ADBE Vector Filter - Repeater");
        rep.property("ADBE Vector Repeater Copies").setValue(count || 3);
        rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([30, 0]);
        MV.tr(L, "position").setValue([cx, cy]);
        MV.tr(L, "opacity").setValue(op || 78);
        return L;
    }

    // Helper: Masked Panel Footage (Frame-Exact In/Out!)
    function addMaskedPanel(comp, ft, t0, t1, x0, y0, pw, ph, opts) {
        opts = opts || {};
        var a0 = Math.max(0, snapF(t0)), a1 = Math.min(DUR, snapF(t1));
        var L = comp.layers.add(ft);
        L.name = opts.name || ("Panel_" + Math.round(a0 * 10));
        L.inPoint = a0; L.outPoint = a1;
        var sFit = Math.max(pw / ft.width, ph / ft.height) * (opts.zoom || 1.06) * 100;
        var sx = opts.flipX ? -sFit : sFit;
        var cx = x0 + pw / 2, cy = y0 + ph / 2;
        safeKeys(MV.tr(L, "position"), [[a0, [cx + (opts.dx0 || 0), cy + (opts.dy0 || 0)]], [a1, [cx + (opts.dx1 || 0), cy + (opts.dy1 || 0)]]], "linear");
        safeKeys(MV.tr(L, "scale"), [[a0, [sx, sFit]], [a1, [sx * 1.035, sFit * 1.035]]], "linear");
        MV.tr(L, "opacity").setValue(opts.op || 80);
        if (opts.edgeCol) {
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#04040A"), "ADBE Tint-0002": MV.hex(opts.edgeCol), "ADBE Tint-0003": 100});
        } else if (opts.mono) {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#05050A"), "ADBE Tint-0002": MV.hex("#E4E2F0"), "ADBE Tint-0003": 96});
            MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 4, "ADBE Brightness & Contrast 2-0002": 48});
        }
        var mSol = MV.solid(comp, [1, 1, 1], L.name + "_Matte", Math.round(pw), Math.round(ph));
        mSol.inPoint = a0; mSol.outPoint = a1;
        MV.tr(mSol, "position").setValue([cx, cy]);
        MV.matte(L, mSol, "alpha");
        return L;
    }

    // =================================================================
    // PRECOMP A: COMP_ShardStream (tora 00:06 Kinetic Diagonal Geometric Shards for Alpha-Matte Display Type!)
    // =================================================================
    var compShards = MV.comp("COMP_ShardStream", W, H, DUR, FPS, C_SIL);
    // BRIGHT LUMINOUS ICE-WHITE BASE -> ZERO dark letter gaps even for 1ms!
    MV.solid(compShards, MV.hex("#EFF6FF"), "ShardBase");
    (function buildShardStream() {
        var palette = [C_CYN, C_MAG, C_GOLD, C_SIL, C_MINT, C_BLUE];
        for (var i = 0; i < 56; i++) {
            var rw = 240 + ((i * 79) % 440);
            var rh = 44 + ((i * 43) % 90);
            var col = palette[i % palette.length];
            var sh = addRectShape(compShards, "Shard_" + i, 0, DUR, W / 2, H / 2, rw, rh, null, 0, col, (i % 3 === 0 ? 100 : 92));
            MV.tr(sh.L, "rotation").setValue(-24);
            var speed = 960 + ((i * 197) % 1150);
            var yBand = 160 + ((i * 53) % 760);
            var phase = (i * 211) % 2400;
            MV.expr(MV.tr(sh.L, "position"), "var d = ((time * " + speed + " + " + phase + ") % 2400) - 240; [d, " + yBand + " - (d - 960) * 0.24];");
        }
    })();

    // =================================================================
    // PRECOMP B: COMP_HudDial (Nate 00:20 / 00:47 Intricate Multi-Ring Ticked Cyber HUD Dial!)
    // Reused as: Macro 3D Clock Dial, 3D Tilted Mandala Floor, 3x3 9-Tile Grid, & 5-Ring '+' Cluster!
    // =================================================================
    var compDial = MV.comp("COMP_HudDial", 960, 960, DUR, FPS, [0, 0, 0]);
    (function buildHudDial() {
        var cx = 480, cy = 480;
        // 1. Outer segmented Coral/Magenta thick arc (6px, Trim Paths 64%, rotating CW)
        var rOut = addEllipseShape(compDial, "Dial_OuterArc", 0, DUR, cx, cy, 820, 820, C_MAG, 7.0, null, 0);
        var trOut = rOut.v.addProperty("ADBE Vector Filter - Trim");
        trOut.property("ADBE Vector Trim End").setValue(64);
        MV.expr(trOut.property("ADBE Vector Trim Offset"), "time * 72;");

        // 2. Second outer Cyan arc opposite (3.5px, Trim Paths 42%, rotating CCW)
        var rOut2 = addEllipseShape(compDial, "Dial_OuterCyan", 0, DUR, cx, cy, 740, 740, C_CYN, 3.5, null, 0);
        var trOut2 = rOut2.v.addProperty("ADBE Vector Filter - Trim");
        trOut2.property("ADBE Vector Trim End").setValue(42);
        MV.expr(trOut2.property("ADBE Vector Trim Offset"), "-time * 95 + 120;");

        // 3. 36-Tick Radial Gear Ring via Shape Repeater!
        var Ltick = compDial.layers.addShape();
        Ltick.name = "Dial_TickGear36";
        var gt = Ltick.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var vt = gt.property("ADBE Vectors Group");
        var rct = vt.addProperty("ADBE Vector Shape - Rect");
        rct.property("ADBE Vector Rect Size").setValue([3.2, 26]);
        rct.property("ADBE Vector Rect Position").setValue([0, -320]);
        var flt = vt.addProperty("ADBE Vector Graphic - Fill");
        flt.property("ADBE Vector Fill Color").setValue(C_SIL);
        var rept = vt.addProperty("ADBE Vector Filter - Repeater");
        rept.property("ADBE Vector Repeater Copies").setValue(36);
        rept.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, 0]);
        rept.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Rotation").setValue(10);
        MV.tr(Ltick, "position").setValue([cx, cy]);
        MV.expr(MV.tr(Ltick, "rotation"), "time * 24;");
        MV.tr(Ltick, "opacity").setValue(82);

        // 4. Inner Dashed Cyan Orbit
        var rDash = addEllipseShape(compDial, "Dial_Dashed", 0, DUR, cx, cy, 560, 560, C_CYN, 2.2, null, 0, 10, 14);
        MV.expr(MV.tr(rDash.L, "rotation"), "-time * 42;");

        // 5. Inner 12-Segment Amber/Gold LED Ring
        var Lled = compDial.layers.addShape();
        Lled.name = "Dial_LedBlocks12";
        var gl = Lled.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var vl = gl.property("ADBE Vectors Group");
        var rcl = vl.addProperty("ADBE Vector Shape - Rect");
        rcl.property("ADBE Vector Rect Size").setValue([18, 9]);
        rcl.property("ADBE Vector Rect Position").setValue([0, -225]);
        var fll = vl.addProperty("ADBE Vector Graphic - Fill");
        fll.property("ADBE Vector Fill Color").setValue(C_GOLD);
        var repl = vl.addProperty("ADBE Vector Filter - Repeater");
        repl.property("ADBE Vector Repeater Copies").setValue(12);
        repl.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, 0]);
        repl.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Rotation").setValue(30);
        MV.tr(Lled, "position").setValue([cx, cy]);
        MV.expr(MV.tr(Lled, "rotation"), "time * 52;");
        MV.tr(Lled, "opacity").setValue(86);

        // 6. Inner Hairline Ring + Center Crosshair + Play Triangle
        addEllipseShape(compDial, "Dial_CoreRing", 0, DUR, cx, cy, 340, 340, C_SIL, 1.5, null, 0);
        var Ltri = compDial.layers.addShape();
        Ltri.name = "Dial_CenterTri";
        var gtr = Ltri.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var vtr = gtr.property("ADBE Vectors Group");
        var pt = vtr.addProperty("ADBE Vector Shape - Star");
        pt.property("ADBE Vector Star Type").setValue(2); // Polygon
        pt.property("ADBE Vector Star Points").setValue(3);
        pt.property("ADBE Vector Star Outer Radius").setValue(68);
        var str = vtr.addProperty("ADBE Vector Graphic - Stroke");
        str.property("ADBE Vector Stroke Color").setValue(C_CORAL);
        str.property("ADBE Vector Stroke Width").setValue(3.0);
        MV.tr(Ltri, "position").setValue([cx, cy]);
        MV.expr(MV.tr(Ltri, "rotation"), "-time * 36;");

        // Subtle Glow across Dial
        var gAdj = MV.solid(compDial, [1, 1, 1], "Dial_Glow");
        gAdj.adjustmentLayer = true;
        MV.fx(gAdj, "ADBE Glo2", {"ADBE Glo2-0002": 110, "ADBE Glo2-0003": 20, "ADBE Glo2-0004": 0.85});
    })();

    // =================================================================
    // COMP 1: MV_World (Unified Scene Blocks — 2.3K Jacket + Multi-Panels + Off-White Paper + Tiled Grids!)
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_VOID);
    MV.solid(compWorld, C_VOID, "Base_Void");

    function addJacketWorld(t0, t1, mode, s) {
        var a0 = Math.max(0, snapF(t0)), a1 = Math.min(DUR, snapF(t1));
        var L = compWorld.layers.add(ftJacketBG);
        L.name = "Jacket_" + mode + "_" + Math.round(a0 * 10);
        L.inPoint = a0; L.outPoint = a1;
        var mult = 1.05;
        var p0 = [W / 2, H / 2 + 40], p1 = [W / 2, H / 2 - 40];
        if (mode === "jacket_moon") { mult = 1.06; p0 = [W / 2 - 20, 985]; p1 = [W / 2 - 55, 930]; }
        else if (mode === "jacket_drop") { mult = 1.08; p0 = [W / 2, 955]; p1 = [W / 2, 165]; }
        var sb = (W / ftJacketBG.width) * mult * 100;
        var sx = s.flipX ? -sb : sb;
        safeKeys(MV.tr(L, "scale"), [[a0, [sx, sb]], [a1, [sx * 1.03, sb * 1.03]]], "linear");
        safeKeys(MV.tr(L, "position"), [[a0, p0], [a1, p1]], "linear");
        var op = s.op || 64;
        if (s.fadeIn) safeKeys(MV.tr(L, "opacity"), [[a0, 0], [Math.min(a1, a0 + s.fadeIn), op]], "out");
        else if (s.fadeOut) safeKeys(MV.tr(L, "opacity"), [[Math.max(a0, a1 - s.fadeOut), op], [a1, 0]], "out");
        else MV.tr(L, "opacity").setValue(op);

        if (mode === "jacket_red") MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0E0206"), "ADBE Tint-0002": C_RED, "ADBE Tint-0003": 92});
        else if (mode === "jacket_blue") MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#020716"), "ADBE Tint-0002": C_BLUE, "ADBE Tint-0003": 90});
        else if (mode === "jacket_ht") {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#05060C"), "ADBE Tint-0002": MV.hex("#DFE0EE"), "ADBE Tint-0003": 98});
            MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 6, "ADBE Brightness & Contrast 2-0002": 50});
            var ht = compWorld.layers.add(ftHalftone); ht.inPoint = a0; ht.outPoint = a1;
            ht.blendingMode = BlendingMode.MULTIPLY; MV.tr(ht, "opacity").setValue(86);
        }
    }

    function addOffWhiteWorld(t0, t1) {
        var a0 = Math.max(0, snapF(t0)), a1 = Math.min(DUR, snapF(t1));
        var bg = MV.solid(compWorld, C_WHT, "OffWhite_" + Math.round(a0 * 10));
        bg.inPoint = a0; bg.outPoint = a1;
        var ht = compWorld.layers.add(ftHalftone); ht.inPoint = a0; ht.outPoint = a1;
        ht.blendingMode = BlendingMode.MULTIPLY; MV.tr(ht, "opacity").setValue(10);
    }

    function addHalftoneScene(ft, t0, t1, op, isVideo) {
        var a0 = Math.max(0, snapF(t0)), a1 = Math.min(DUR, snapF(t1));
        var L = compWorld.layers.add(ft);
        L.name = "HT_" + Math.round(a0 * 10);
        if (isVideo) { L.audioEnabled = false; L.startTime = a0 - ((a0 % 28) * 0.45); }
        L.inPoint = a0; L.outPoint = a1;
        var sc = Math.max(W / ft.width, H / ft.height) * 104;
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        if (!isVideo) safeKeys(MV.tr(L, "scale"), [[a0, [sc, sc]], [a1, [sc * 1.045, sc * 1.045]]], "linear");
        else MV.tr(L, "scale").setValue([sc, sc]);
        MV.tr(L, "opacity").setValue(op || 64);
        MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#04050A"), "ADBE Tint-0002": MV.hex("#E0DFEE"), "ADBE Tint-0003": 98});
        MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 6, "ADBE Brightness & Contrast 2-0002": 54});
        var ht = compWorld.layers.add(ftHalftone); ht.inPoint = a0; ht.outPoint = a1;
        ht.blendingMode = BlendingMode.MULTIPLY; MV.tr(ht, "opacity").setValue(88);
    }

    for (var si = 0; si < SCENES.length; si++) {
        var sc = SCENES[si];
        var md = sc.mode, a0 = sc.tIn, a1 = sc.tOut;
        if (md === "offwhite") {
            addOffWhiteWorld(a0, a1);
        } else if (md.indexOf("jacket_") === 0) {
            addJacketWorld(a0, a1, md, sc);
        } else if (md === "ht_e16a") {
            addHalftoneScene(ftE16a, a0, a1, sc.op || 64, false);
        } else if (md === "ht_alley") {
            addHalftoneScene(ftAlley, a0, a1, sc.op || 66, true);
        } else if (md === "rooftop_e12a") {
            var rl = compWorld.layers.add(ftE12a); rl.name = "Rooftop_" + Math.round(a0);
            rl.inPoint = a0; rl.outPoint = a1;
            var rs = Math.max(W / ftE12a.width, H / ftE12a.height) * 105;
            safeKeys(MV.tr(rl, "scale"), [[a0, [rs, rs]], [a1, [rs * 1.04, rs * 1.04]]], "linear");
            safeKeys(MV.tr(rl, "position"), [[a0, [W / 2, H / 2 + 16]], [a1, [W / 2, H / 2 - 14]]], "linear");
            MV.tr(rl, "opacity").setValue(sc.op || 74);
        } else if (md === "panel_v1_boot") {
            addMaskedPanel(compWorld, ftE03a, a0, a1, 0, 96, 1110, 888, {name: "V1_L_Boot", op: 74, dx0: -14, dx1: 14});
            addMaskedPanel(compWorld, ftJacketBG, a0, a1, 1114, 96, 806, 888, {name: "V1_R_Jkt", op: 72, dy0: 28, dy1: -28});
            var dv = addPathShape(compWorld, "V1_Div", a0, a1, [[152, -444], [152, 444]], C_CYN, 1.8, false);
            MV.fx(dv.L, "ADBE Glo2", {"ADBE Glo2-0002": 110, "ADBE Glo2-0003": 16, "ADBE Glo2-0004": 0.8});
        } else if (md === "strip_v1_3") {
            addMaskedPanel(compWorld, ftE01a, a0, a1, 0, 120, W, 266, {name: "V1_St0", op: 64, dx0: -20, dx1: 20});
            addMaskedPanel(compWorld, ftJacketBG, a0, a1, 0, 406, W, 268, {name: "V1_St1", op: 62, dx0: 20, dx1: -20});
            addMaskedPanel(compWorld, ftE03a, a0, a1, 0, 694, W, 266, {name: "V1_St2", op: 60, dx0: -18, dx1: 18});
            addPathShape(compWorld, "V1_R1", a0, a1, [[-960, -144], [960, -144]], C_SIL, 1.4, false);
            addPathShape(compWorld, "V1_R2", a0, a1, [[-960, 144], [960, 144]], C_SIL, 1.4, false);
        } else if (md === "triptych_rap" || md === "triptych_db") {
            var isDB = (md === "triptych_db");
            addMaskedPanel(compWorld, isDB ? ftE16a : ftE01a, a0, a1, 0, 96, 636, 888, {name: "Tri0_" + si, op: 70, mono: isDB, dy0: -20, dy1: 20});
            addMaskedPanel(compWorld, isDB ? ftJsna : ftE16a, a0, a1, 642, 96, 636, 888, {
                name: "Tri1_" + si, op: 76, mono: !isDB, edgeCol: isDB ? "#00DCFF" : null,
                zoom: isDB ? 1.85 : 1.06, dy0: isDB ? 440 : 20, dy1: isDB ? 410 : -20
            });
            addMaskedPanel(compWorld, isDB ? ftE01a : ftE03a, a0, a1, 1284, 96, 636, 888, {name: "Tri2_" + si, op: 70, dy0: -20, dy1: 20});
            addPathShape(compWorld, "TriD1_" + si, a0, a1, [[-321, -444], [-321, 444]], C_MAG, 1.6, false);
            addPathShape(compWorld, "TriD2_" + si, a0, a1, [[321, -444], [321, 444]], C_CYN, 1.6, false);
        }
    }

    // Subtle Dark Contrast Scrim ONLY over bright dark photo worlds (ZERO on Off-White or Obsidian!)
    (function addDarkScrim() {
        var scrim = MV.solid(compWorld, C_VOID, "World_ContrastScrim");
        var sk = [[0, 28]];
        for (var i = 0; i < SCENES.length; i++) {
            var s = SCENES[i];
            var v = 0;
            if (s.theme === "dark" && s.mode !== "obsidian") {
                v = (s.mode === "jacket_moon" || s.mode === "rooftop_e12a") ? 24 : 36;
            }
            var t0 = snapF(s.tIn);
            if (t0 > 0) sk.push([t0 - 1 / FPS, sk[sk.length - 1][1]]);
            sk.push([t0, v]);
        }
        sk.push([DUR, 24]);
        safeKeys(MV.tr(scrim, "opacity"), sk, "linear");
    })();

    // Subtle film grain on world
    var grainL = MV.solid(compWorld, [1, 1, 1], "World_Grain");
    grainL.adjustmentLayer = true;
    MV.fx(grainL, "ADBE Noise2", {"ADBE Noise2-0001": 2.0, "ADBE Noise2-0002": 0});


    // =================================================================
    // COMP 2: MV_Kinetic3D (Choreographed 3D Camera + ALL 10 Nate/SHIROTA/tora MG Rigs + Frame-Synced Portraits + 190 .ai Lyrics!)
    // =================================================================
    var compK = MV.comp("MV_Kinetic3D", W, H, DUR, FPS, [0, 0, 0]);
    compK.motionBlur = true;
    compK.shutterAngle = 90;
    compK.shutterPhase = -45;

    var camPos = compK.layers.addNull(); camPos.name = "CAM_Pos"; camPos.threeDLayer = true;
    MV.tr(camPos, "position").setValue([W / 2, H / 2, 0]);
    var camRot = compK.layers.addNull(); camRot.name = "CAM_Rot"; camRot.threeDLayer = true;
    MV.tr(camRot, "position").setValue([W / 2, H / 2, 0]);
    camRot.parent = camPos;

    var mainCam = compK.layers.addCamera("MainCam", [W / 2, H / 2]);
    mainCam.autoOrient = AutoOrientType.NO_AUTO_ORIENT;
    // ZERO BEAT-BOUNCE ZOOM-PUMPING! Constant cinema 50mm lens (1777.78)!
    mainCam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(1777.78);
    MV.tr(mainCam, "position").setValue([W / 2, H / 2, -1777.78]);
    mainCam.parent = camRot;

    // Choreographed smooth 3D cinema crane glides (aligned strictly to exact scene cuts, ZERO jitter!)
    safeKeys(MV.tr(camPos, "position"), [
        [0.00,                    [960, 540, -60]], [anc("v1_gozen", 23.73) - 1/FPS, [960, 540, 35]],
        [anc("v1_gozen", 23.73),  [952, 540, -25]], [anc("pc_tick", 38.87) - 1/FPS,  [968, 540, 35]],
        [anc("pc_tick", 38.87),   [960, 540, -50]], [anc("c1_neon", 52.50) - 1/FPS,  [960, 540, 60]],
        [anc("c1_neon", 52.50),   [960, 540, -65]], [anc("c1_karada", 55.97) - 1/FPS,[960, 540, 30]],
        [anc("c1_karada", 55.97), [960, 540, -30]], [anc("c1_kake", 57.10),          [960, 540, 15]], [anc("c1_kake", 57.10) + 4/FPS, [960, 540, 100]], [anc("c1_elec", 58.73) - 1/FPS, [960, 540, 135]],
        [anc("c1_elec", 58.73),   [960, 540, -20]], [anc("d1_m1", 68.53) - 1/FPS,    [960, 540, 40]],
        [anc("d1_m1", 68.53),     [960, 540, -60]], [anc("v2_amai", 82.73) - 1/FPS,  [960, 540, 55]],
        [anc("v2_amai", 82.73),   [968, 540, -20]], [anc("r_click1", 97.30) - 1/FPS, [952, 540, 30]],
        [anc("r_click1", 97.30),  [960, 540, -55]], [anc("pc2_tick", 111.90) - 1/FPS,[960, 540, 55]],
        [anc("pc2_tick", 111.90), [960, 540, -40]], [anc("c2_neon", 125.60) - 1/FPS, [960, 540, 65]],
        [anc("c2_neon", 125.60),  [960, 540, -60]], [anc("c2_karada",129.03) - 1/FPS,[960, 540, 30]],
        [anc("c2_karada",129.03), [960, 540, -30]], [anc("c2_kake", 130.17),         [960, 540, 15]], [anc("c2_kake", 130.17) + 4/FPS, [960, 540, 100]], [anc("c2_elec", 131.83) - 1/FPS, [960, 540, 135]],
        [anc("c2_elec", 131.83),  [960, 540, -20]], [snapF(144.00) - 1/FPS,          [960, 540, 40]],
        [snapF(144.00),           [960, 540, -90]], [snapF(162.83) - 1/FPS,          [960, 540, 95]],
        [snapF(162.83),           [960, 544, -60]], [anc("fc_neon", 191.33) - 1/FPS, [960, 534, 40]],
        [anc("fc_neon", 191.33),  [960, 540, -70]], [anc("fc_genkai",194.77) - 1/FPS,[960, 540, 30]],
        [anc("fc_genkai",194.77), [960, 540, -30]], [anc("fc_tobi", 195.87),         [960, 540, 15]], [anc("fc_tobi", 195.87) + 4/FPS, [960, 540, 105]], [anc("fc_elec", 197.53) - 1/FPS, [960, 540, 140]],
        [anc("fc_elec", 197.53),  [960, 540, -25]], [anc("o_lights_on",220.73)-1/FPS,[960, 540, 75]],
        [anc("o_lights_on",220.73),[960, 540, -30]],[DUR,                            [960, 540, -100]]
    ], "out");

    // LINEAR camRot with clean 3-point 90-degree whips (ZERO Bezier overshoot!)
    var c1K = anc("c1_kake", 57.10), c1E = anc("c1_elec", 58.73);
    var c2K = anc("c2_kake", 130.17), c2E = anc("c2_elec", 131.83);
    var fcK = anc("fc_tobi", 195.87), fcE = anc("fc_elec", 197.53);
    safeKeys(camRot.property("ADBE Transform Group").property("ADBE Rotate Z"), [
        [0.00, 0],
        [c1K - 2/FPS, 0], [c1K, -64], [c1K + 2/FPS, -90], [c1E - 1/FPS, -90], [c1E, 0],
        [c2K - 2/FPS, 0], [c2K, 64],  [c2K + 2/FPS, 90],  [c2E - 1/FPS, 90],  [c2E, 0],
        [fcK - 2/FPS, 0], [fcK, -64], [fcK + 2/FPS, -90], [fcE - 1/FPS, -90], [fcE, 0],
        [DUR, 0]
    ], "linear");

    // =================================================================
    // REFERENCE-MATCHED MOTION GRAPHICS RIG FACTORY (ALL 10 NATE x SHIROTA x TORA SYSTEMS!)
    // Every rig enforces EXACT inPoint = snapF(t0), outPoint = snapF(t1) — ZERO drift!
    // =================================================================
    function addSpinning3DCube(t0, t1, cx, cy, cz, halfSz, col, tag) {
        var piv = compK.layers.addNull();
        piv.name = "CubePiv_" + tag;
        piv.threeDLayer = true; piv.inPoint = t0; piv.outPoint = t1;
        MV.tr(piv, "position").setValue([cx, cy, cz]);
        MV.expr(piv.property("ADBE Transform Group").property("ADBE Rotate Y"), "(time - " + t0 + ") * 68;");
        MV.expr(piv.property("ADBE Transform Group").property("ADBE Rotate X"), "26 + Math.sin((time - " + t0 + ") * 1.4) * 14;");

        var faces = [
            [[0, 0, -halfSz], [0, 0, 0]],
            [[0, 0,  halfSz], [0, 180, 0]],
            [[-halfSz, 0, 0], [0, 90, 0]],
            [[ halfSz, 0, 0], [0, -90, 0]],
            [[0, -halfSz, 0], [90, 0, 0]],
            [[0,  halfSz, 0], [-90, 0, 0]]
        ];
        for (var fi = 0; fi < 6; fi++) {
            var fc = addRectShape(compK, "CubeF_" + tag + "_" + fi, t0, t1, cx, cy, halfSz * 2, halfSz * 2, col, 2.4, col, 6);
            fc.L.threeDLayer = true;
            fc.L.blendingMode = BlendingMode.SCREEN;
            fc.L.parent = piv;
            MV.tr(fc.L, "position").setValue(faces[fi][0]);
            var tf = fc.L.property("ADBE Transform Group");
            tf.property("ADBE Rotate X").setValue(faces[fi][1][0]);
            tf.property("ADBE Rotate Y").setValue(faces[fi][1][1]);
            tf.property("ADBE Rotate Z").setValue(faces[fi][1][2]);
        }
    }

    function add3DMandalaStage(t0, t1, tag, withCube) {
        // Nate 00:30 / 00:39: 3D Tilted Cyber Mandala Floor + 3 Stacked Glowing Rounded-Square Pedestals + Spinning 3D Cube!
        // Placed safely at Z=+360..+420 so front tilted edge NEVER pokes in front of lyrics at Z=-40..-120!
        var pedCols = [C_BLUE, C_CYN, C_MAG];
        for (var pi = 0; pi < 3; pi++) {
            var sz = 860 - pi * 180;
            var pd = addRectShape(compK, "Ped_" + tag + "_" + pi, t0, t1, W / 2, H / 2, sz, sz, pedCols[pi], 2.8, pedCols[pi], 10, 42);
            pd.L.threeDLayer = true; pd.L.blendingMode = BlendingMode.SCREEN;
            var tfp = pd.L.property("ADBE Transform Group");
            tfp.property("ADBE Rotate X").setValue(70);
            MV.expr(tfp.property("ADBE Rotate Z"), ((pi % 2 === 0 ? 1 : -1) * (14 + pi * 8)) + " * (time - " + t0 + ") + " + (pi * 22) + ";");
            MV.tr(pd.L, "position").setValue([W / 2, 665 + pi * 36, 360 + pi * 25]);
            MV.fx(pd.L, "ADBE Glo2", {"ADBE Glo2-0002": 100, "ADBE Glo2-0003": 20, "ADBE Glo2-0004": 0.9});
        }
        // 3D Tilted COMP_HudDial Mandala Floor!
        var fl = compK.layers.add(compDial);
        fl.name = "MandalaFl_" + tag;
        fl.inPoint = t0; fl.outPoint = t1;
        fl.threeDLayer = true; fl.blendingMode = BlendingMode.SCREEN;
        MV.tr(fl, "position").setValue([W / 2, 650, 345]);
        MV.tr(fl, "scale").setValue([158, 158, 100]);
        fl.property("ADBE Transform Group").property("ADBE Rotate X").setValue(70);
        MV.tr(fl, "opacity").setValue(80);

        if (withCube) {
            addSpinning3DCube(t0, t1, W / 2, 415, 220, 120, C_CYN, tag);
        }
    }

    function add3DVectorTunnel(t0, t1, speed, tag) {
        // Nate 00:16-00:18: 10 Nested Luminous 3D Chamfered-Square Perspective Tunnel Frames (FIXED linear(tMin < tMax)!)
        var nF = 10, spanZ = 2200;
        for (var i = 0; i < nF; i++) {
            var col = (i % 3 === 0) ? C_CYN : ((i % 3 === 1) ? C_MAG : C_BLUE);
            var fr = addRectShape(compK, "Tun_" + tag + "_" + i, t0, t1, W / 2, H / 2, 1540, 760, col, 2.8, null, 0, 28);
            fr.L.threeDLayer = true; fr.L.blendingMode = BlendingMode.SCREEN;
            MV.fx(fr.L, "ADBE Glo2", {"ADBE Glo2-0002": 100, "ADBE Glo2-0003": 18, "ADBE Glo2-0004": 0.9});
            var phase = (i / nF) * spanZ;
            MV.expr(MV.tr(fr.L, "position"), "var z = 1800 - (((time - " + t0 + ") * " + speed + " + " + phase + ") % " + spanZ + "); [960, 540, z];");
            MV.expr(MV.tr(fr.L, "opacity"), "var z = position[2]; var f1 = linear(z, 1200, 1800, 76, 0); var f2 = linear(z, -380, -120, 0, 76); Math.min(f1, f2);");
        }
    }

    function buildSceneMG(sc, idx) {
        var mg = sc.mg, t0 = sc.tIn, t1 = sc.tOut, tag = "S" + idx;
        if (!mg || t1 <= t0 + 1 / FPS) return;

        if (mg === "brackets_hud") {
            // Nate 00:00: Expanding [ x ] corner brackets + SHIROTA 5x5 dot corners!
            var bL = addPathShape(compK, "BrL_" + tag, t0, t1, [[-260, -120], [-340, -120], [-340, 120], [-260, 120]], C_SIL, 2.0, false);
            var trL = bL.v.addProperty("ADBE Vector Filter - Trim");
            safeKeys(trL.property("ADBE Vector Trim End"), [[t0, 0], [Math.min(t1, t0 + 10 / FPS), 100]], "out");
            var bR = addPathShape(compK, "BrR_" + tag, t0, t1, [[260, -120], [340, -120], [340, 120], [260, 120]], C_SIL, 2.0, false);
            var trR = bR.v.addProperty("ADBE Vector Filter - Trim");
            safeKeys(trR.property("ADBE Vector Trim End"), [[t0, 0], [Math.min(t1, t0 + 10 / FPS), 100]], "out");
            var x1 = addPathShape(compK, "BrX1_" + tag, t0, t1, [[-18, -18], [18, 18]], C_CYN, 1.8, false);
            var x2 = addPathShape(compK, "BrX2_" + tag, t0, t1, [[18, -18], [-18, 18]], C_CYN, 1.8, false);
            MV.tr(x1.L, "opacity").setValue(72); MV.tr(x2.L, "opacity").setValue(72);
            addDotMatrix(compK, "DM1_" + tag, t0, t1, 140, 210, 5, 5, 14, 3, C_SIL, 44, 45);
            addDotMatrix(compK, "DM2_" + tag, t0, t1, W - 180, H - 230, 5, 5, 14, 3, C_CYN, 44, 45);

        } else if (mg === "orbital_rays") {
            // Nate 00:18: 12-Ray Radial Dotted Light Starburst + Sweeping Orbital Arcs!
            var Lr = compK.layers.addShape();
            Lr.name = "StarDots_" + tag; Lr.inPoint = t0; Lr.outPoint = t1;
            Lr.threeDLayer = true; Lr.blendingMode = BlendingMode.SCREEN;
            var gr = Lr.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var vr = gr.property("ADBE Vectors Group");
            var pr = vr.addProperty("ADBE Vector Shape - Group");
            var spr = new Shape(); spr.vertices = [[0, -110], [0, -820]]; spr.closed = false;
            pr.property("ADBE Vector Shape").setValue(spr);
            var str = vr.addProperty("ADBE Vector Graphic - Stroke");
            str.property("ADBE Vector Stroke Color").setValue(C_CYN);
            str.property("ADBE Vector Stroke Width").setValue(4.5);
            str.property("ADBE Vector Stroke Line Cap").setValue(2);
            try { var dsr = str.property("ADBE Vector Stroke Dashes"); dsr.addProperty("ADBE Vector Stroke Dash 1").setValue(2); dsr.addProperty("ADBE Vector Stroke Gap 1").setValue(26); } catch (e0) {}
            var repr = vr.addProperty("ADBE Vector Filter - Repeater");
            repr.property("ADBE Vector Repeater Copies").setValue(12);
            repr.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, 0]);
            repr.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Rotation").setValue(30);
            MV.tr(Lr, "position").setValue([W / 2, H / 2, 70]);
            MV.expr(Lr.property("ADBE Transform Group").property("ADBE Rotate Z"), "(time - " + t0 + ") * 14;");
            MV.tr(Lr, "opacity").setValue(58);
            MV.fx(Lr, "ADBE Glo2", {"ADBE Glo2-0002": 100, "ADBE Glo2-0003": 22, "ADBE Glo2-0004": 1.0});

        } else if (mg === "shirota_frame" || mg === "shirota_micro") {
            // SHIROTA 00:05 / 00:51: Disciplined 1px Architectural Frame + 5x5 Halftone Dot Matrix + [X][X][X] Ticks!
            addDotMatrix(compK, "SH_DM_" + tag, t0, t1, 130, 200, 6, 6, 14, 2.8, C_SIL, 40, 45);
            addBoxXArray(compK, "SH_XX_" + tag, t0, t1, W - 240, 175, 3, C_CORAL, 76);
            if (mg === "shirota_frame") {
                var cArc = addEllipseShape(compK, "SH_Arc_" + tag, t0, t1, W / 2, H / 2, 680, 680, C_CYN, 1.3, null, 0, 10, 16);
                cArc.L.threeDLayer = true; MV.tr(cArc.L, "position").setValue([W / 2, H / 2, 65]);
                MV.expr(cArc.L.property("ADBE Transform Group").property("ADBE Rotate Z"), "(time - " + t0 + ") * 12;");
                MV.tr(cArc.L, "opacity").setValue(52);
            }

        } else if (mg === "shirota_pin") {
            // SHIROTA 00:32: Dual-Terminal Pin-Frame expanding smoothly around the lyric zone!
            var pw = 1280, ph = 420;
            var pf = addRectShape(compK, "PinRect_" + tag, t0, t1, W / 2, H / 2, pw, ph, C_CYN, 1.6, null, 0, 16);
            safeKeys(MV.tr(pf.L, "scale"), [[t0, [10, 100]], [Math.min(t1, t0 + 8 / FPS), [100, 100]]], "out");
            MV.tr(pf.L, "opacity").setValue(64);
            addEllipseShape(compK, "PinL_" + tag, t0, t1, W / 2 - pw / 2, H / 2, 12, 12, null, 0, C_CYN, 100);
            addEllipseShape(compK, "PinR_" + tag, t0, t1, W / 2 + pw / 2, H / 2, 12, 12, null, 0, C_CYN, 100);
            addDotMatrix(compK, "PinDM_" + tag, t0, t1, W - 210, H - 230, 5, 5, 14, 2.8, C_SIL, 44, 0);

        } else if (mg === "shirota_slash") {
            // SHIROTA 00:52: Diagonal 1.8px Architectural Slash + Micro [X] Array!
            var sl = addPathShape(compK, "Slash_" + tag, t0, t1, [[-960, 260], [960, -260]], C_MAG, 2.2, false);
            var trS = sl.v.addProperty("ADBE Vector Filter - Trim");
            safeKeys(trS.property("ADBE Vector Trim End"), [[t0, 0], [Math.min(t1, t0 + 6 / FPS), 100]], "out");
            MV.fx(sl.L, "ADBE Glo2", {"ADBE Glo2-0002": 100, "ADBE Glo2-0003": 16, "ADBE Glo2-0004": 0.9});
            addBoxXArray(compK, "SlX_" + tag, t0, t1, 160, H - 170, 3, C_SIL, 64);

        } else if (mg === "nate_xtruss") {
            // Nate 00:08: Intersecting Glowing X-Truss Beams!
            var b1 = addPathShape(compK, "XT1_" + tag, t0, t1, [[-960, -400], [960, 400]], C_SIL, 4.0, false);
            var b2 = addPathShape(compK, "XT2_" + tag, t0, t1, [[-960, 400], [960, -400]], C_CYN, 4.0, false);
            MV.tr(b1.L, "opacity").setValue(68); MV.tr(b2.L, "opacity").setValue(68);
            MV.fx(b1.L, "ADBE Glo2", {"ADBE Glo2-0002": 90, "ADBE Glo2-0003": 26, "ADBE Glo2-0004": 1.1});
            MV.fx(b2.L, "ADBE Glo2", {"ADBE Glo2-0002": 90, "ADBE Glo2-0003": 26, "ADBE Glo2-0004": 1.1});

        } else if (mg === "nate_clockdial") {
            // Nate 00:20: 3D-Tilted Macro Multi-Ring Ticked Clockwork HUD Dial!
            var dl = compK.layers.add(compDial);
            dl.name = "ClockDial_" + tag; dl.inPoint = t0; dl.outPoint = t1;
            dl.threeDLayer = true; dl.blendingMode = BlendingMode.SCREEN;
            MV.tr(dl, "position").setValue([W / 2, H / 2, 55]);
            safeKeys(MV.tr(dl, "scale"), [[t0, [108, 108, 100]], [t1, [122, 122, 100]]], "linear");
            var tfd = dl.property("ADBE Transform Group");
            tfd.property("ADBE Rotate X").setValue(36);
            tfd.property("ADBE Rotate Z").setValue(-16);
            MV.tr(dl, "opacity").setValue(74);

        } else if (mg === "nate_rgpribbon") {
            // Nate 00:14: 3-Channel Offset RGB Sinuous Ribbons (Cyan / White / Magenta)
            var rCols = [C_CYN, C_SIL, C_MAG];
            for (var ri = 0; ri < 3; ri++) {
                var pts = [[-980, -80 + ri * 28], [-320, 120 + ri * 28], [320, -120 + ri * 28], [980, 80 + ri * 28]];
                var rb = addPathShape(compK, "Rib_" + tag + "_" + ri, t0, t1, pts, rCols[ri], 14, false);
                rb.L.blendingMode = BlendingMode.SCREEN;
                MV.tr(rb.L, "opacity").setValue(52);
                MV.fx(rb.L, "ADBE Wave Warp", {"ADBE Wave Warp-0002": 46, "ADBE Wave Warp-0003": 360, "ADBE Wave Warp-0005": 1.6});
            }

        } else if (mg === "nate_vacuum") {
            // Nate 00:19 Contrast Vacuum: Clean minimal single hairline orbit ring -> lets lyric breathe before drop!
            var vc = addEllipseShape(compK, "VacRing_" + tag, t0, t1, W / 2, H / 2, 580, 580, C_SIL, 1.2, null, 0);
            var trV = vc.v.addProperty("ADBE Vector Filter - Trim");
            trV.property("ADBE Vector Trim End").setValue(68);
            MV.expr(trV.property("ADBE Vector Trim Offset"), "(time - " + t0 + ") * 24;");
            MV.tr(vc.L, "opacity").setValue(38);

        } else if (mg === "nate_mandala3d") {
            add3DMandalaStage(t0, t1, tag, true);

        } else if (mg === "nate_cube3d") {
            addSpinning3DCube(t0, t1, W / 2, 540, 75, 165, C_CYN, tag);
            addDotMatrix(compK, "CubeDM_" + tag, t0, t1, 140, 210, 5, 5, 14, 2.8, C_SIL, 44, 45);

        } else if (mg === "nate_grid3x3") {
            // Nate 00:21: Exact 3x3 (9-Tile) Motion-Tiled Synchronized HUD Radar Matrix filling 1920x1080!
            var gd = compK.layers.add(compDial);
            gd.name = "Grid3x3_" + tag; gd.inPoint = t0; gd.outPoint = t1;
            gd.blendingMode = BlendingMode.SCREEN;
            MV.tr(gd, "position").setValue([W / 2, H / 2]);
            MV.tr(gd, "scale").setValue([200, 112.5]);
            MV.tr(gd, "opacity").setValue(74);
            var mt = MV.fx(gd, "ADBE Tile", {"ADBE Tile-0002": 33.33, "ADBE Tile-0003": 33.33, "ADBE Tile-0004": 100, "ADBE Tile-0005": 100});
            MV.expr(MV.findProp(mt, "ADBE Tile-0001"), "[value[0] + (time - " + t0 + ") * 280, value[1]];");

        } else if (mg === "nate_mandala5") {
            // Nate 00:34: 5-Ring '+' Cluster Neon Pink & Cyan Mandala!
            var offs = [[0, 0, 96], [-470, 0, 52], [470, 0, 52], [0, -280, 44], [0, 280, 44]];
            for (var mi = 0; mi < offs.length; mi++) {
                var mdL = compK.layers.add(compDial);
                mdL.name = "M5_" + tag + "_" + mi; mdL.inPoint = t0; mdL.outPoint = t1;
                mdL.threeDLayer = true; mdL.blendingMode = BlendingMode.SCREEN;
                MV.tr(mdL, "position").setValue([W / 2 + offs[mi][0], H / 2 + offs[mi][1], 65]);
                MV.tr(mdL, "scale").setValue([offs[mi][2], offs[mi][2], 100]);
                MV.tr(mdL, "opacity").setValue(mi === 0 ? 74 : 50);
            }

        } else if (mg === "nate_quad4") {
            // Nate 00:29: 4-Quadrant Color-Shifted Dial Matrix!
            var qPos = [[480, 315, "#8A38FF"], [1440, 315, "#00DCFF"], [480, 765, "#FF2E88"], [1440, 765, "#0078FF"]];
            for (var qi = 0; qi < 4; qi++) {
                var qd = compK.layers.add(compDial);
                qd.name = "Q4_" + tag + "_" + qi; qd.inPoint = t0; qd.outPoint = t1;
                qd.blendingMode = BlendingMode.SCREEN;
                MV.tr(qd, "position").setValue([qPos[qi][0], qPos[qi][1]]);
                MV.tr(qd, "scale").setValue([52, 52]);
                MV.tr(qd, "opacity").setValue(76);
                MV.fx(qd, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(qPos[qi][2]), "ADBE Tint-0003": 85});
            }
            addPathShape(compK, "Q4H_" + tag, t0, t1, [[-960, 0], [960, 0]], C_CYN, 1.8, false);
            addPathShape(compK, "Q4V_" + tag, t0, t1, [[0, -444], [0, 444]], C_CYN, 1.8, false);

        } else if (mg === "nate_microrest") {
            // Nate 00:31 Micro-Rest Negative Space: ONLY 2 linked wireframe triangles (△△) with vertex nodes!
            var tA = addPathShape(compK, "MR_T1_" + tag, t0, t1, [[-170, 50], [-85, -95], [0, 50]], C_SIL, 1.8, true);
            var tB = addPathShape(compK, "MR_T2_" + tag, t0, t1, [[0, 50], [85, -95], [170, 50]], C_CYN, 1.8, true);
            MV.tr(tA.L, "opacity").setValue(70); MV.tr(tB.L, "opacity").setValue(70);
            addEllipseShape(compK, "MR_N0_" + tag, t0, t1, W / 2, H / 2 + 50, 12, 12, null, 0, C_MAG, 100);

        } else if (mg === "nate_alert") {
            // Nate 00:35 SYNTAX ERROR Crimson Glitch Horizontal Banner + Diagonal Hazard Stripes!
            var bn = addRectShape(compK, "AlertBG_" + tag, t0, t1, W / 2, H / 2, W, 220, null, 0, C_RED, 52);
            safeKeys(MV.tr(bn.L, "scale"), [[t0, [100, 15]], [Math.min(t1, t0 + 3 / FPS), [100, 100]]], "out");
            addPathShape(compK, "AlertTop_" + tag, t0, t1, [[-960, -110], [960, -110]], C_SIL, 2.0, false);
            addPathShape(compK, "AlertBot_" + tag, t0, t1, [[-960, 110], [960, 110]], C_SIL, 2.0, false);
            // Hazard stripe row along bottom border via Repeater
            var Lh = compK.layers.addShape(); Lh.name = "AlertHaz_" + tag; Lh.inPoint = t0; Lh.outPoint = t1;
            var gh = Lh.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var vh = gh.property("ADBE Vectors Group");
            var rh = vh.addProperty("ADBE Vector Shape - Rect");
            rh.property("ADBE Vector Rect Size").setValue([16, 12]);
            var fh = vh.addProperty("ADBE Vector Graphic - Fill");
            fh.property("ADBE Vector Fill Color").setValue(C_SIL);
            var reph = vh.addProperty("ADBE Vector Filter - Repeater");
            reph.property("ADBE Vector Repeater Copies").setValue(52);
            reph.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([38, 0]);
            MV.tr(Lh, "position").setValue([40, H / 2 + 98]);
            MV.tr(Lh, "opacity").setValue(55);

        } else if (mg === "nate_riser_tunnel") {
            // Nate 00:16-00:18: 10-Frame 3D Perspective Tunnel + 4 Converging Laser Beams + Orbital Lock!
            add3DVectorTunnel(t0, t1, 1160, tag);
            var rays = [[[-960, -444], [-100, -50]], [[960, -444], [100, -50]], [[-960, 444], [-100, 50]], [[960, 444], [100, 50]]];
            for (var rri = 0; rri < 4; rri++) {
                var rl = addPathShape(compK, "Ray_" + tag + "_" + rri, t0, t1, rays[rri], (rri % 2 === 0 ? C_CYN : C_MAG), 2.0, false);
                var trR = rl.v.addProperty("ADBE Vector Filter - Trim");
                safeKeys(trR.property("ADBE Vector Trim End"), [[t0, 0], [t1, 100]], "out");
                MV.fx(rl.L, "ADBE Glo2", {"ADBE Glo2-0002": 100, "ADBE Glo2-0003": 20, "ADBE Glo2-0004": 1.0});
            }
            var lk = addEllipseShape(compK, "Lock_" + tag, t0, t1, W / 2, H / 2, 520, 520, C_SIL, 1.5, null, 0, 14, 14);
            MV.expr(MV.tr(lk.L, "rotation"), "-(time - " + t0 + ") * 32;");

        } else if (mg === "nate_arena_max") {
            // BASS! DROP! DROP D CLIMAX: 3D Vector Tunnel + Spinning 3D Cube + Lower-Third Crimson Alert Bar!
            add3DVectorTunnel(t0, t1, 1380, tag);
            addSpinning3DCube(t0, t1, W / 2, 310, 60, 115, C_CYN, tag);
            addRectShape(compK, "ArenaBar_" + tag, t0, t1, W / 2, 795, W, 155, null, 0, C_VOID, 74);
            addPathShape(compK, "ArenaRuleT_" + tag, t0, t1, [[-960, 178], [960, 178]], C_MAG, 2.0, false);
            addPathShape(compK, "ArenaRuleB_" + tag, t0, t1, [[-960, 332], [960, 332]], C_CYN, 2.0, false);

        } else if (mg === "shirota_hanabi") {
            // SHIROTA 00:56 HANABI: 6 Multi-Colored Varied-Weight Concentric Firework Arcs + Orbiting Micro Primitives!
            var hSpecs = [[260, C_SIL, 1.4, 0, 62, 28], [380, C_CYN, 2.4, 10, 55, -36], [510, C_MAG, 1.6, 0, 74, 22], [650, C_GOLD, 2.8, 16, 48, -28], [790, C_CYN, 1.2, 8, 66, 18], [920, C_SIL, 1.0, 0, 52, -16]];
            for (var hi = 0; hi < hSpecs.length; hi++) {
                var hs = hSpecs[hi];
                var hr = addEllipseShape(compK, "Han_" + tag + "_" + hi, t0, t1, 560, 540, hs[0], hs[0], hs[1], hs[2], null, 0, hs[3], hs[3] ? 14 : 0);
                var trH = hr.v.addProperty("ADBE Vector Filter - Trim");
                trH.property("ADBE Vector Trim End").setValue(hs[4]);
                MV.expr(trH.property("ADBE Vector Trim Offset"), "(time - " + t0 + ") * " + hs[5] + ";");
                safeKeys(MV.tr(hr.L, "scale"), [[t0, [25, 25]], [Math.min(t1, t0 + 10 / FPS), [100, 100]]], "out");
                MV.tr(hr.L, "opacity").setValue(92);
            }

        } else if (mg === "shirota_whitecard") {
            // SHIROTA 00:05 Editorial Off-White Card: Coral vertical rules, 6x10 dark dot grid, [X][X][X] coral ticks!
            var cl = addPathShape(compK, "WC_L_" + tag, t0, t1, [[-820, -340], [-820, 340]], C_CORAL, 1.6, false);
            var trCL = cl.v.addProperty("ADBE Vector Filter - Trim");
            safeKeys(trCL.property("ADBE Vector Trim End"), [[t0, 0], [Math.min(t1, t0 + 8 / FPS), 100]], "out");
            var cr = addPathShape(compK, "WC_R_" + tag, t0, t1, [[820, -340], [820, 340]], C_CORAL, 1.6, false);
            var trCR = cr.v.addProperty("ADBE Vector Filter - Trim");
            safeKeys(trCR.property("ADBE Vector Trim End"), [[t0, 0], [Math.min(t1, t0 + 8 / FPS), 100]], "out");
            addDotMatrix(compK, "WC_DM_" + tag, t0, t1, 175, 430, 6, 8, 14, 2.8, C_INK, 48, 0);
            addBoxXArray(compK, "WC_XX_" + tag, t0, t1, W - 260, 210, 3, C_CORAL, 85);

        } else if (mg === "shirota_star8") {
            // SHIROTA 00:42 Sacred Geometry 8-Point Rotating Star Reticle on Off-White!
            var sq1 = addRectShape(compK, "Star1_" + tag, t0, t1, W / 2, H / 2, 470, 470, C_INK, 2.6, null, 0);
            var sq2 = addRectShape(compK, "Star2_" + tag, t0, t1, W / 2, H / 2, 470, 470, C_CORAL, 2.6, null, 0);
            MV.expr(MV.tr(sq1.L, "rotation"), "(time - " + t0 + ") * 22;");
            MV.expr(MV.tr(sq2.L, "rotation"), "45 - (time - " + t0 + ") * 22;");
            addEllipseShape(compK, "StarC_" + tag, t0, t1, W / 2, H / 2, 665, 665, C_INK, 1.8, null, 0, 10, 12);
            addPathShape(compK, "StarAx_" + tag, t0, t1, [[-860, 0], [860, 0]], C_INK, 1.4, false);

        } else if (mg === "shirota_venn") {
            // SHIROTA 00:51 Editorial Venn Circles + 90-deg Construction Grid!
            var v1 = addEllipseShape(compK, "Venn1_" + tag, t0, t1, W / 2 - 150, H / 2, 440, 440, C_CORAL, 1.5, C_CORAL, 14);
            var v2 = addEllipseShape(compK, "Venn2_" + tag, t0, t1, W / 2 + 150, H / 2, 440, 440, C_CYN, 1.5, C_CYN, 14);
            v1.L.blendingMode = BlendingMode.SCREEN; v2.L.blendingMode = BlendingMode.SCREEN;
            addPathShape(compK, "VennH_" + tag, t0, t1, [[-860, 0], [860, 0]], C_SIL, 1.0, false);
            addPathShape(compK, "VennV_" + tag, t0, t1, [[0, -390], [0, 390]], C_SIL, 1.0, false);

        } else if (mg === "tora_confetti" || mg === "tora_confetti2") {
            // tora 00:01 / 00:04: High-Contrast Off-White Pop-Art Geometric Confetti Burst (2 Distinct Palettes!)
            var pal = (mg === "tora_confetti") ? [C_CORAL, C_BLUE, C_GOLD] : [C_LIME, C_CYN, C_VIO];
            for (var ci = 0; ci < 14; ci++) {
                var ang = (ci / 14) * Math.PI * 2 + 0.25;
                var rad = 260 + ((ci * 137) % 520);
                var diam = 22 + ((ci * 41) % 72);
                var solid = (ci % 2 === 0);
                var col = pal[ci % 3];
                var cf = addEllipseShape(compK, "Conf_" + tag + "_" + ci, t0, t1, W / 2, H / 2, diam, diam, solid ? null : col, solid ? 0 : 8, solid ? col : null, solid ? 86 : 0);
                var tx = W / 2 + Math.cos(ang) * rad;
                var ty = H / 2 + Math.sin(ang) * (rad * 0.52);
                safeKeys(MV.tr(cf.L, "position"), [[t0, [W / 2, H / 2]], [Math.min(t1, t0 + 10 / FPS), [tx, ty]]], "out");
                safeKeys(MV.tr(cf.L, "scale"), [[t0, [20, 20]], [Math.min(t1, t0 + 8 / FPS), [100, 100]]], "out");
            }

        } else if (mg === "tora_tri_anchor") {
            // tora 00:01: Giant Razor Inverted Wireframe Triangle (▽) + Concentric Target Circle!
            var Lt = compK.layers.addShape(); Lt.name = "TriAnc_" + tag; Lt.inPoint = t0; Lt.outPoint = t1;
            var gti = Lt.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var vti = gti.property("ADBE Vectors Group");
            var stt = vti.addProperty("ADBE Vector Shape - Star");
            stt.property("ADBE Vector Star Type").setValue(2);
            stt.property("ADBE Vector Star Points").setValue(3);
            stt.property("ADBE Vector Star Outer Radius").setValue(460);
            var strt = vti.addProperty("ADBE Vector Graphic - Stroke");
            strt.property("ADBE Vector Stroke Color").setValue(C_SIL);
            strt.property("ADBE Vector Stroke Width").setValue(3.2);
            MV.tr(Lt, "position").setValue([W / 2, H / 2 + 20]);
            safeKeys(MV.tr(Lt, "rotation"), [[t0, 174], [t1, 184]], "linear");
            MV.tr(Lt, "opacity").setValue(68);
            addEllipseShape(compK, "TriRing_" + tag, t0, t1, W / 2, H / 2, 340, 340, C_CYN, 2.4, null, 0);

        } else if (mg === "tora_crescent") {
            // tora 00:02: Boolean-Subtracted Luminous Amber-Gold Geometric Crescent + Orbital Rings!
            var Lc = compK.layers.addShape(); Lc.name = "Cresc_" + tag; Lc.inPoint = t0; Lc.outPoint = t1;
            var gc = Lc.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var vc = gc.property("ADBE Vectors Group");
            var e1 = vc.addProperty("ADBE Vector Shape - Ellipse");
            e1.property("ADBE Vector Ellipse Size").setValue([520, 520]);
            var e2 = vc.addProperty("ADBE Vector Shape - Ellipse");
            e2.property("ADBE Vector Ellipse Size").setValue([440, 440]);
            e2.property("ADBE Vector Ellipse Position").setValue([86, -42]);
            var mp = vc.addProperty("ADBE Vector Filter - Merge");
            mp.property("ADBE Vector Merge Type").setValue(3); // Subtract!
            var fc = vc.addProperty("ADBE Vector Graphic - Fill");
            fc.property("ADBE Vector Fill Color").setValue(C_GOLD);
            MV.tr(Lc, "position").setValue([W / 2 + 240, H / 2 - 40]);
            MV.tr(Lc, "opacity").setValue(34);
            var orb = addEllipseShape(compK, "CrOrb_" + tag, t0, t1, W / 2 + 240, H / 2 - 40, 740, 210, C_CYN, 1.5, null, 0);
            MV.tr(orb.L, "rotation").setValue(-14); MV.tr(orb.L, "opacity").setValue(62);

        } else if (mg === "tora_spirograph") {
            // tora 00:07-00:11: 20-Copy Shape Repeater Concentric Spiral Arc Fan (Serene Bridge & Outro!)
            var Ls = compK.layers.addShape(); Ls.name = "Spiro_" + tag; Ls.inPoint = t0; Ls.outPoint = t1;
            var gs = Ls.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var vs = gs.property("ADBE Vectors Group");
            var es = vs.addProperty("ADBE Vector Shape - Ellipse");
            es.property("ADBE Vector Ellipse Size").setValue([280, 280]);
            var sts = vs.addProperty("ADBE Vector Graphic - Stroke");
            sts.property("ADBE Vector Stroke Color").setValue(C_SIL);
            sts.property("ADBE Vector Stroke Width").setValue(1.3);
            var trs = vs.addProperty("ADBE Vector Filter - Trim");
            trs.property("ADBE Vector Trim End").setValue(62);
            MV.expr(trs.property("ADBE Vector Trim Offset"), "(time - " + t0 + ") * 14;");
            var reps = vs.addProperty("ADBE Vector Filter - Repeater");
            reps.property("ADBE Vector Repeater Copies").setValue(20);
            var rt = reps.property("ADBE Vector Repeater Transform");
            rt.property("ADBE Vector Repeater Position").setValue([16, -7]);
            rt.property("ADBE Vector Repeater Scale").setValue([106, 106]);
            MV.expr(rt.property("ADBE Vector Repeater Rotation"), "3.5 + Math.sin((time - " + t0 + ") * 0.35) * 1.8;");
            MV.tr(Ls, "position").setValue([W / 2 - 140, H / 2 + 40]);
            MV.tr(Ls, "opacity").setValue(30);
        }
    }

    for (var mgi = 0; mgi < SCENES.length; mgi++) buildSceneMG(SCENES[mgi], mgi);

    // --- STRICTLY FRAME-EXACT PORTRAITS (EXACT SAME inPoint/outPoint AS THEIR PARENT SCENE — ZERO STAGGER!) ---
    function addPortrait(ft, o) {
        var t0 = Math.max(0, snapF(o.tIn)), t1 = Math.min(DUR, snapF(o.tOut));
        if (t1 <= t0 + 1 / FPS) return null;
        var s = (H * (o.hRatio || 3.0) / ft.height) * 100;
        var sx = o.flipX ? -s : s;
        if (o.ghostCol) {
            var G = compK.layers.add(ft);
            G.name = (o.name || "P") + "_Edge";
            G.inPoint = t0; G.outPoint = t1;
            G.threeDLayer = true; G.blendingMode = BlendingMode.SCREEN;
            MV.tr(G, "scale").setValue([sx, s, 100]);
            var gx = o.flipX ? -20 : 20;
            safeKeys(MV.tr(G, "position"), [[t0, [o.pos0[0] + gx, o.pos0[1], o.pos0[2] + 30]], [t1, [(o.pos1 || o.pos0)[0] + gx, (o.pos1 || o.pos0)[1], (o.pos1 || o.pos0)[2] + 30]]], "linear");
            MV.fx(G, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(G, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.ghostCol), "ADBE Tint-0003": 100});
            MV.tr(G, "opacity").setValue(32);
        }
        var L = compK.layers.add(ft);
        L.name = o.name || "Portrait";
        L.inPoint = t0; L.outPoint = t1;
        L.threeDLayer = true;
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, s, 100]], [t1, [sx * 1.03, s * 1.03, 100]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t1, o.pos1 || o.pos0]], "linear");
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.monoAmt) MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#06070D"), "ADBE Tint-0002": MV.hex("#E6ECF8"), "ADBE Tint-0003": o.monoAmt});
        return L;
    }

    function addLineArt(ft, o) {
        var t0 = Math.max(0, snapF(o.tIn)), t1 = Math.min(DUR, snapF(o.tOut));
        if (t1 <= t0 + 1 / FPS) return null;
        var L = compK.layers.add(ft);
        L.name = o.name || "LineArt";
        L.inPoint = t0; L.outPoint = t1;
        L.threeDLayer = true;
        var s = (H * (o.hRatio || 3.20) / ft.height) * 100;
        var sx = o.flipX ? -s : s;
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, s, 100]], [t1, [sx * 1.025, s * 1.025, 100]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t1, o.pos1 || o.pos0]], "linear");
        if (o.mode === "ink") {
            L.blendingMode = BlendingMode.MULTIPLY;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 0, "ADBE Find Edges-0002": 0.0});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#111319"), "ADBE Tint-0002": MV.hex("#FFFFFF"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 26);
        } else {
            L.blendingMode = BlendingMode.SCREEN;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.color || "#00DCFF"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 68);
        }
        return L;
    }

    function addEyeSlit(tIn, tOut, slitH) {
        var t0 = snapF(tIn), t1 = snapF(tOut);
        var eye = compK.layers.add(ftE01a);
        eye.name = "EyeSlit_" + Math.round(t0 * 10);
        eye.inPoint = t0; eye.outPoint = t1;
        eye.threeDLayer = true;
        var sE = (W * 1.05 / ftE01a.width) * 100;
        safeKeys(MV.tr(eye, "scale"), [[t0, [sE, sE, 100]], [t1, [sE * 1.035, sE * 1.035, 100]]], "linear");
        safeKeys(MV.tr(eye, "position"), [[t0, [960, 540, 35]], [t1, [960, 540, -25]]], "linear");
        var mSlit = MV.solid(compK, [1, 1, 1], "SlitM_" + Math.round(t0 * 10), W, slitH || 290);
        mSlit.inPoint = t0; mSlit.outPoint = t1; mSlit.threeDLayer = true;
        MV.tr(mSlit, "position").setValue([960, 540, 35]);
        MV.matte(eye, mSlit, "alpha");
        var hh = (slitH || 290) / 2;
        addPathShape(compK, "SlitT_" + Math.round(t0 * 10), t0, t1, [[-960, -hh], [960, -hh]], C_CYN, 1.5, false);
        addPathShape(compK, "SlitB_" + Math.round(t0 * 10), t0, t1, [[-960, hh], [960, hh]], C_CYN, 1.5, false);
    }

    function addRails(id, tIn, tOut, op) {
        var xs = [68, W - 68], t0 = snapF(tIn), t1 = snapF(tOut);
        for (var i = 0; i < 2; i++) {
            var ft = aiFt(id);
            var R = compK.layers.add(ft);
            R.name = "Rail_" + id + "_" + Math.round(t0 * 10) + "_" + i;
            R.inPoint = t0; R.outPoint = t1; // EXACT scene boundaries, ZERO staggered fade!
            R.collapseTransformation = true; R.threeDLayer = true;
            var sc = (720 / ft.height) * 100;
            MV.tr(R, "scale").setValue([sc, sc, 100]);
            MV.tr(R, "position").setValue([xs[i], H / 2, -20]);
            MV.tr(R, "opacity").setValue(op || 44);
        }
    }

    // Place Frame-Unified Portraits across all 12 sections (EXACT scene inPoint/outPoint!)
    addLineArt(ftJsna,  {name: "Intro_Sil",    mode: "neon", color: "#00DCFF", tIn: anc("i_neonworld", 15.98), tOut: anc("v1_gozen", 23.73), hRatio: 3.10, pos0: [960, 1885, 55], pos1: [960, 1850, 25], opacity: 56});
    addPortrait(ftJsna, {name: "V1_Face",      tIn: anc("v1_konya", 36.57),    tOut: anc("pc_tick", 38.87),    hRatio: 3.10, flipX: true, pos0: [560, 1875, 0], pos1: [590, 1860, -25], ghostCol: "#FF2E88"});
    addPortrait(ftJsna, {name: "C1_FaceR",     tIn: anc("c1_tome", 54.13),     tOut: anc("c1_karada", 55.97),  hRatio: 3.00, pos0: [1335, 1815, 0], pos1: [1295, 1798, -30], ghostCol: "#00DCFF"});
    addRails("rail_c1", anc("c1_tome", 54.13), anc("c1_karada", 55.97), 44);
    addEyeSlit(anc("c1_elec", 58.73), anc("c1_add2", 60.37), 290);
    addLineArt(ftJsna,  {name: "C1_InkAdd",    mode: "ink", tIn: anc("c1_add2", 60.37), tOut: anc("c1_kowa", 61.43), hRatio: 3.15, pos0: [1240, 1880, 35], pos1: [1210, 1865, 15], opacity: 24});
    addPortrait(ftJsna, {name: "C1_MonoL",     tIn: anc("c1_dare", 63.27),     tOut: anc("c1_tonight", 65.77), hRatio: 3.80, flipX: true, pos0: [510, 2235, 0], pos1: [545, 2220, -30], monoAmt: 72, ghostCol: "#FF2E88"});
    addRails("rail_c2", anc("c1_dare", 63.27), anc("c1_tonight", 65.77), 44);
    addPortrait(ftE04a, {name: "C1_BackQ",     tIn: anc("c1_tonight", 65.77),  tOut: anc("d1_m1", 68.53),      hRatio: 2.05, pos0: [960, 1140, 35], pos1: [960, 1105, -15], opacity: 74, monoAmt: 18, ghostCol: "#00DCFF"});
    addLineArt(ftJsna,  {name: "D1_H3_Ink",    mode: "ink", tIn: anc("d1_h3", 72.67),   tOut: anc("d1_we", 73.57),   hRatio: 3.10, flipX: true, pos0: [740, 1870, 35], pos1: [765, 1855, 18], opacity: 26});
    addEyeSlit(anc("d1_tonight", 74.87), anc("d2_m1", 75.83), 520);
    addPortrait(ftJsna, {name: "D2_FinFace",   tIn: anc("d2_tonight", 82.20),  tOut: anc("v2_amai", 82.73),    hRatio: 3.20, pos0: [960, 1935, 25], pos1: [960, 1900, 0], ghostCol: "#FF2E88"});
    addLineArt(ftJsna,  {name: "V2_InkOpen",   mode: "ink", tIn: anc("v2_amai", 82.73), tOut: anc("v2_chika", 86.33), hRatio: 3.10, pos0: [1335, 1875, 35], pos1: [1295, 1855, 18], opacity: 22});
    addPortrait(ftE07a, {name: "V2_Smirk",     tIn: anc("v2_chika", 86.33),    tOut: anc("v2_aimai", 90.07),   hRatio: 1.06, pos0: [960, 630, 35], pos1: [960, 610, -15], opacity: 64});
    // Rap Diagonal Scissor Split on e07a aligned EXACTLY to r_fake -> r_cut -> r_black!
    (function addRapScissor() {
        var tS0 = anc("r_fake", 99.13), tCut = anc("r_cut", 100.03), tS1 = anc("r_black", 100.97);
        var halves = [[0, 0, 1920, 0, 1920, 420, 0, 680], [0, 680, 1920, 420, 1920, 1080, 0, 1080]];
        var shifts = [[-200, -130], [200, 130]];
        for (var hi = 0; hi < 2; hi++) {
            var sm = compK.layers.add(ftE07a); sm.name = "RapScis_" + hi;
            sm.inPoint = tS0; sm.outPoint = tS1; sm.threeDLayer = true;
            var s7 = (W * 1.06 / ftE07a.width) * 100;
            MV.tr(sm, "scale").setValue([s7, s7, 100]); MV.tr(sm, "opacity").setValue(58);
            var mp = sm.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            var sh = new Shape(); var c = halves[hi]; var fx = ftE07a.width / W, fy = ftE07a.height / H;
            sh.vertices = [[c[0]*fx, c[1]*fy], [c[2]*fx, c[3]*fy], [c[4]*fx, c[5]*fy], [c[6]*fx, c[7]*fy]]; sh.closed = true;
            mp.property("ADBE Mask Shape").setValue(sh);
            safeKeys(MV.tr(sm, "position"), [[tS0, [960, 540, 20]], [tCut - 1/FPS, [960, 540, 20]], [tCut + 4/FPS, [960 + shifts[hi][0], 540 + shifts[hi][1], -35]], [tS1, [960 + shifts[hi][0]*1.2, 540 + shifts[hi][1]*1.2, -50]]], "out");
        }
    })();
    addLineArt(ftJsna,  {name: "Rap_MoodInk",  mode: "ink", tIn: anc("r_mood", 101.90), tOut: anc("r_rule", 102.57), hRatio: 3.30, pos0: [960, 1940, 45], pos1: [960, 1915, 20], opacity: 28});
    addPortrait(ftJsna, {name: "Rap_Hero",     tIn: anc("r_shuyaku", 109.90),  tOut: anc("pc2_tick", 111.90),  hRatio: 3.05, pos0: [1345, 1825, 0], pos1: [1295, 1805, -30], ghostCol: "#00DCFF"});
    // Chorus 2
    addPortrait(ftJsna, {name: "C2_FaceL",     tIn: anc("c2_tome", 127.20),    tOut: anc("c2_karada", 129.03), hRatio: 3.10, flipX: true, pos0: [575, 1850, 0], pos1: [625, 1835, -30], ghostCol: "#FF2E88"});
    addRails("rail_c1", anc("c2_tome", 127.20), anc("c2_karada", 129.03), 44);
    addEyeSlit(anc("c2_elec", 131.83), anc("c2_add2", 133.47), 290);
    addLineArt(ftJsna,  {name: "C2_InkAdd",    mode: "ink", tIn: anc("c2_add2", 133.47), tOut: anc("c2_kowa", 134.50), hRatio: 3.15, flipX: true, pos0: [720, 1880, 35], pos1: [750, 1865, 18], opacity: 24});
    addLineArt(ftJsna,  {name: "C2_InkJama",   mode: "ink", tIn: anc("c2_dare", 136.37), tOut: anc("c2_tonight", 138.87), hRatio: 3.55, flipX: true, pos0: [590, 2100, 35], pos1: [620, 2085, 15], opacity: 34});
    addPortrait(ftE04a, {name: "C2_BackQ",     tIn: anc("c2_tonight", 138.87), tOut: snapF(144.00),            hRatio: 2.05, pos0: [960, 1140, 35], pos1: [960, 1105, -15], opacity: 74, monoAmt: 18, ghostCol: "#FF2E88"});
    // Bass! Drop! Portraits
    addLineArt(ftJsna,  {name: "DB_InkDrop",   mode: "ink", tIn: snapF(148.00), tOut: snapF(148.50), hRatio: 3.30, pos0: [960, 1940, 45], pos1: [960, 1915, 20], opacity: 32});
    addLineArt(ftJsna,  {name: "DB_B1_Ink",    mode: "ink", tIn: snapF(152.17), tOut: snapF(153.53), hRatio: 3.40, flipX: true, pos0: [960, 1980, 45], pos1: [960, 1955, 20], opacity: 28});
    addEyeSlit(snapF(158.57), snapF(162.83), 270);
    // Final Chorus
    addPortrait(ftJsna, {name: "FC_FaceR",     tIn: anc("fc_mou", 192.67),     tOut: anc("fc_genkai", 194.77), hRatio: 3.05, pos0: [1345, 1830, 0], pos1: [1295, 1810, -30], ghostCol: "#00DCFF"});
    addRails("rail_c1", anc("fc_mou", 192.67), anc("fc_genkai", 194.77), 44);
    addEyeSlit(anc("fc_elec", 197.53), anc("fc_add2", 199.13), 290);
    addLineArt(ftJsna,  {name: "FC_InkAdd",    mode: "ink", tIn: anc("fc_add2", 199.13), tOut: anc("fc_sekai", 200.00), hRatio: 3.15, pos0: [1240, 1880, 35], pos1: [1210, 1865, 18], opacity: 24});
    addLineArt(ftJsna,  {name: "FC_InkYoake",  mode: "ink", tIn: anc("fc_yoake", 202.07), tOut: snapF(205.07), hRatio: 3.35, flipX: true, pos0: [640, 1980, 35], pos1: [670, 1965, 15], opacity: 32});
    addPortrait(ftE04a, {name: "FC_BackQ",     tIn: snapF(205.07),             tOut: anc("fc_neon2", 209.60),  hRatio: 2.05, pos0: [960, 1140, 35], pos1: [960, 1105, -15], opacity: 74, ghostCol: "#00DCFF"});
    addLineArt(ftJsna,  {name: "FC_InkDbl",    mode: "ink", tIn: snapF(213.40), tOut: anc("fc_motto", 215.07), hRatio: 3.25, pos0: [960, 1940, 45], pos1: [960, 1910, 20], opacity: 28});
    addPortrait(ftJsna, {name: "FC_GrandFin",  tIn: anc("fc_tonight2", 219.17),tOut: anc("o_lights_off", 221.90), hRatio: 3.20, pos0: [960, 1940, 25], pos1: [960, 1895, -30], ghostCol: "#FF2E88"});

    // --- 190 ILLUSTRATOR .ai VECTOR TYPOGRAPHY RENDERER (tora SHARD-MATTE + CRISP FRAME-0 EXPO-OUT — ZERO MURKY SHADOWS!) ---
    function addBaseVec(id, t0, t1, targetW, targetH, pos, rotZ, name) {
        var ft = aiFt(id);
        var L = compK.layers.add(ft);
        L.name = name || ("AI_" + id + "_" + Math.round(t0 * 10));
        L.inPoint = Math.max(0, snapF(t0));
        L.outPoint = Math.min(DUR, snapF(t1));
        L.collapseTransformation = true;
        L.threeDLayer = true;
        L.motionBlur = true;
        var sPct = 100;
        if (targetW && targetW > 0) sPct = (targetW / ft.width) * 100;
        else if (targetH && targetH > 0) sPct = (targetH / ft.height) * 100;
        MV.tr(L, "scale").setValue([sPct, sPct, 100]);
        MV.tr(L, "position").setValue([pos[0], pos[1], pos[2]]);
        if (rotZ) L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(rotZ);
        return {L: L, sPct: sPct, wPx: ft.width * sPct / 100, hPx: ft.height * sPct / 100};
    }

    function renderLyricCue(c) {
        var t0 = snapF(c.tIn), t1 = Math.min(DUR, snapF(c.tOut));
        if (t1 <= t0 + 1 / FPS) t1 = t0 + 4 / FPS;
        var anim = c.anim || "slide_r";
        var pos = c.pos || [960, 540, -60];

        if (anim === "shard_matte") {
            // tora 00:06 SHARUDERIA: Kinetic Diagonal Shards Masked INSIDE Ultra-Bold Illustrator Vector Letters!
            // NOTE: Disable collapseTransformation on the 3D matte layer so AE 25.6 3D Alpha Track Matte renders 100% cleanly!
            var rim = addBaseVec(c.id, t0, t1, c.w, c.h, [pos[0], pos[1], pos[2] + 4], c.rotZ, "ShRim_" + c.id);
            MV.tr(rim.L, "opacity").setValue(24);
            var shL = compK.layers.add(compShards);
            shL.name = "ShFill_" + c.id + "_" + Math.round(t0 * 10);
            shL.inPoint = t0; shL.outPoint = t1;
            shL.threeDLayer = true;
            MV.tr(shL, "position").setValue([W / 2, H / 2, pos[2]]);
            var vec = addBaseVec(c.id, t0, t1, c.w, c.h, pos, c.rotZ, "ShMatte_" + c.id);
            vec.L.collapseTransformation = false;
            safeKeys(MV.tr(vec.L, "scale"), [[t0, [vec.sPct * 1.07, vec.sPct * 1.07, 100]], [t0 + 4 / FPS, [vec.sPct, vec.sPct, 100]]], "out");
            safeKeys(MV.tr(rim.L, "scale"), [[t0, [rim.sPct * 1.07, rim.sPct * 1.07, 100]], [t0 + 4 / FPS, [rim.sPct, rim.sPct, 100]]], "out");
            MV.matte(shL, vec.L, "alpha");
            return;
        }

        if (anim === "cascade5") {
            var offs = c.offsetsY || [-260, -130, 0, 130, 260];
            for (var i = 0; i < offs.length; i++) {
                if (i === 2) continue;
                var dF = Math.abs(i - 2);
                var pR = [pos[0], pos[1] + offs[i], pos[2] + 35];
                var rw = addBaseVec(c.wire || c.id, t0, t1, c.w, c.h, pR, c.rotZ, "C5W_" + c.id + "_" + i).L;
                var dx = (i % 2 === 0 ? -64 : 64);
                safeKeys(MV.tr(rw, "position"), [[t0, [pR[0] + dx, pR[1], pR[2]]], [t0 + 4 / FPS, pR], [t1, [pR[0] - dx * 0.1, pR[1], pR[2]]]], "out");
                MV.tr(rw, "opacity").setValue(dF === 1 ? 34 : 18);
            }
            var cs = addBaseVec(c.id, t0, t1, c.w, c.h, [pos[0], pos[1], pos[2] - 20], c.rotZ, "C5S_" + c.id);
            safeKeys(MV.tr(cs.L, "scale"), [[t0, [cs.sPct * 1.06, cs.sPct * 1.06, 100]], [t0 + 3 / FPS, [cs.sPct, cs.sPct, 100]]], "out");
            safeKeys(MV.tr(cs.L, "position"), [[t0, [pos[0], pos[1], pos[2] - 20]], [t1, [pos[0], pos[1], pos[2] - 38]]], "linear");
            return;
        }

        if (anim === "mosaic") {
            var tH = Math.min(t1 - 1 / FPS, t0 + 3 / FPS);
            var mObj = addBaseVec(c.id, t0, tH, c.w, c.h, pos, c.rotZ, "Mos_" + c.id);
            var mFx = MV.fx(mObj.L, "ADBE Mosaic", {"ADBE Mosaic-0003": 1});
            safeKeys(MV.findProp(mFx, "ADBE Mosaic-0001"), [[t0, 26], [tH, 100]], "out");
            safeKeys(MV.findProp(mFx, "ADBE Mosaic-0002"), [[t0, 16], [tH, 70]], "out");
            var cln = addBaseVec(c.id, tH, t1, c.w, c.h, pos, c.rotZ, "Cln_" + c.id).L;
            safeKeys(MV.tr(cln, "position"), [[tH, pos], [t1, [pos[0] + 10, pos[1], pos[2] - 14]]], "linear");
            return;
        }

        var obj = addBaseVec(c.id, t0, t1, c.w, c.h, pos, c.rotZ);
        var L = obj.L;
        if (c.id === "d_dont") {
            MV.fx(L, "ADBE Glo2", {"ADBE Glo2-0002": 50, "ADBE Glo2-0003": 14, "ADBE Glo2-0004": 1.1});
        }

        if (anim.indexOf("slide_") === 0) {
            // Crisp Frame-0 100%-opacity Expo-Out Track-Matte Slide (ZERO sluggish opacity fade-in!)
            var padW = Math.max(120, Math.round(obj.wPx + 70));
            var padH = Math.max(90,  Math.round(obj.hPx + 50));
            var dx = 0, dy = 0;
            if (anim === "slide_r") dx = -40;
            else if (anim === "slide_l") dx = 40;
            else if (anim === "slide_d") dy = -44;
            else if (anim === "slide_u") dy = 44;
            var mL = MV.solid(compK, [1, 1, 1], "Mat_" + c.id + "_" + Math.round(t0 * 10), padW, padH);
            mL.inPoint = t0; mL.outPoint = t1; mL.threeDLayer = true;
            MV.tr(mL, "position").setValue(pos);
            if (c.rotZ) mL.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(c.rotZ);
            var sx0 = (anim === "slide_r" || anim === "slide_l") ? 42 : 100;
            var sy0 = (anim === "slide_u" || anim === "slide_d") ? 42 : 100;
            safeKeys(MV.tr(mL, "scale"), [[t0, [sx0, sy0, 100]], [Math.min(t1, t0 + 3 / FPS), [100, 100, 100]]], "out");
            MV.matte(L, mL, "alpha");
            safeKeys(MV.tr(L, "position"), [[t0, [pos[0] + dx, pos[1] + dy, pos[2]]], [Math.min(t1, t0 + 4 / FPS), pos], [t1, [pos[0] - dx * 0.16, pos[1] - dy * 0.14, pos[2] - 14]]], "out");
        } else if (anim === "tick") {
            var rp = L.property("ADBE Transform Group").property("ADBE Rotate Z");
            safeKeys(rp, [[t0, -3.5], [t0 + 2 / FPS, -3.5], [t0 + 10 / FPS, 3.5], [t0 + 12 / FPS, 3.5], [t0 + 20 / FPS, 0]], "out");
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.05, obj.sPct * 1.05, 100]], [t0 + 2 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
        } else {
            // "snap": Crisp Frame-0 Expo-Out!
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.06, obj.sPct * 1.06, 100]], [t0 + 3 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
            safeKeys(MV.tr(L, "position"), [[t0, pos], [t1, [pos[0], pos[1], pos[2] - 24]]], "linear");
        }
    }

    var lyrList = SCORE.lyrics || [];
    for (var li2 = 0; li2 < lyrList.length; li2++) renderLyricCue(lyrList[li2]);


    // =================================================================
    // COMP 3: MV_Chrome (Nate Persistent Outer Letterbox Chrome + 4-Bar Opaque Occlusion Wipes + Crisp 1f Polarity Flashes!)
    // =================================================================
    var compCh = MV.comp("MV_Chrome", W, H, DUR, FPS, [0, 0, 0]);

    // 1. Nate 00:09: 4 Staggered Opaque Horizontal Occlusion-Bar Wipes crossing major section cuts cleanly!
    function addOcclusionBarWipe(tc) {
        var c = snapF(tc);
        var barH = 228;
        for (var bi = 0; bi < 4; bi++) {
            var st = bi * (1 / FPS);
            var t0 = Math.max(0, c - 4 / FPS + st * 0.5);
            var tMid0 = c - 1 / FPS;
            var tMid1 = c;
            var tEnd = Math.min(DUR, c + 4 / FPS + st * 0.5);
            var by = 96 + barH * bi + barH / 2;
            var dir = (bi % 2 === 0) ? 1 : -1;
            var bl = addRectShape(compCh, "Occ_" + Math.round(c * 10) + "_" + bi, t0, tEnd, W / 2, by, W + 40, barH + 2, (bi === 1 ? C_CYN : null), 1.5, C_OCCL, 100);
            safeKeys(MV.tr(bl.L, "position"), [
                [t0,    [W / 2 - dir * (W + 60), by]],
                [tMid0, [W / 2, by]],
                [tMid1, [W / 2, by]],
                [tEnd,  [W / 2 + dir * (W + 60), by]]
            ], "out");
        }
    }

    // 2. Crisp 1-frame flash strictly ON polarity inversion cuts (theme flips dark<->light)!
    var flashK = [[0, 0]];
    for (var ti = 0; ti < SCENES.length; ti++) {
        var scT = SCENES[ti];
        if (scT.trans === "bars") addOcclusionBarWipe(scT.tIn);
        else if (scT.trans === "flash") {
            var ft = snapF(scT.tIn);
            flashK.push([ft - 1 / FPS, 0]);
            flashK.push([ft, 62]);
            flashK.push([ft + 1 / FPS, 0]);
        }
    }
    var flSol = MV.solid(compCh, [1, 1, 1], "PolarityFlash");
    flSol.blendingMode = BlendingMode.ADD;
    safeKeys(MV.tr(flSol, "opacity"), flashK, "linear");

    // 3. Persistent Outer Letterbox Chrome (Nate 00:00-00:48: Top/Bot 96px Bars with Drifting Geometric Wireframe Grid + Live Timecode + Frame Counter + Section Tag!)
    var topBar = MV.solid(compCh, C_BAR, "Chrome_TopBar", W, 96); MV.tr(topBar, "position").setValue([W / 2, 48]);
    var botBar = MV.solid(compCh, C_BAR, "Chrome_BotBar", W, 96); MV.tr(botBar, "position").setValue([W / 2, H - 48]);

    // Faint drifting wireframe diamond grid inside Top & Bottom Letterbox Chrome!
    (function addChromeGrid() {
        var ys = [48, H - 48];
        for (var yi = 0; yi < 2; yi++) {
            var Lg = compCh.layers.addShape(); Lg.name = "ChromeGrid_" + yi;
            var gg = Lg.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var vg = gg.property("ADBE Vectors Group");
            var rg = vg.addProperty("ADBE Vector Shape - Rect");
            rg.property("ADBE Vector Rect Size").setValue([56, 56]);
            var sg = vg.addProperty("ADBE Vector Graphic - Stroke");
            sg.property("ADBE Vector Stroke Color").setValue(C_SIL);
            sg.property("ADBE Vector Stroke Width").setValue(0.8);
            var repg = vg.addProperty("ADBE Vector Filter - Repeater");
            repg.property("ADBE Vector Repeater Copies").setValue(32);
            repg.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([80, 0]);
            repg.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Rotation").setValue(0);
            MV.tr(Lg, "rotation").setValue(45);
            MV.expr(MV.tr(Lg, "position"), "[((time * " + (yi === 0 ? 18 : -18) + ") % 80) - 120, " + ys[yi] + "];");
            MV.tr(Lg, "opacity").setValue(13);
            var cm = MV.solid(compCh, [1, 1, 1], "ChromeGridM_" + yi, W, 94);
            MV.tr(cm, "position").setValue([W / 2, ys[yi]]);
            MV.matte(Lg, cm, "alpha");
        }
    })();

    // Crisp 1px inner viewport rules & 4 inner corner brackets (auto-switching Ink on Dark vs Light!)
    addPathShape(compCh, "ChromeLineTop", 0, DUR, [[-960, -444], [960, -444]], C_SIL, 1.0, false);
    addPathShape(compCh, "ChromeLineBot", 0, DUR, [[-960, 444], [960, 444]], C_SIL, 1.0, false);
    MV.tr(compCh.layer("ChromeLineTop"), "opacity").setValue(28);
    MV.tr(compCh.layer("ChromeLineBot"), "opacity").setValue(28);

    // Bottom progress rail inside lower chrome
    var pRail = addPathShape(compCh, "ChromeProg", 0, DUR, [[-880, 444], [880, 444]], C_CYN, 2.0, false);
    var trP = pRail.v.addProperty("ADBE Vector Filter - Trim");
    safeKeys(trP.property("ADBE Vector Trim End"), [[0, 0], [DUR, 100]], "linear");

    // Live Timecode + Frame Counter + Section Tag inside Top/Bottom Chrome (100% Native AE Text!)
    function addChromeText(name, txtVal, x, y, sz, just, exprStr) {
        var tl = compCh.layers.addText(txtVal);
        tl.name = name;
        var td = tl.property("Source Text").value;
        td.fontSize = sz || 15;
        td.fillColor = C_SIL;
        td.tracking = 220;
        td.justification = just || ParagraphJustification.LEFT_JUSTIFY;
        try { td.font = "Consolas"; } catch (eF) {}
        tl.property("Source Text").setValue(td);
        if (exprStr) MV.expr(tl.property("Source Text"), exprStr);
        MV.tr(tl, "position").setValue([x, y]);
        MV.tr(tl, "opacity").setValue(68);
        return tl;
    }
    addChromeText("HUD_TC", "00:00:00:00", 54, 54, 15, ParagraphJustification.LEFT_JUSTIFY, "'TC ' + timeToCurrentFormat(time, 30, false) + '  |  F:' + ('0000' + Math.floor(time * 30)).slice(-4);");
    addChromeText("HUD_Spec", "1920x1080  //  30.00 FPS", W - 54, 54, 14, ParagraphJustification.RIGHT_JUSTIFY, null);
    addChromeText("HUD_Title", "NEON ADDICTION  [ OFFICIAL MOTION GRAPHICS ]", 54, H - 42, 14, ParagraphJustification.LEFT_JUSTIFY, null);

    // Section Label updated cleanly via expression from SCENES boundaries!
    var secExprParts = [];
    for (var sci = 0; sci < SCENES.length; sci++) {
        if (sci === 0 || SCENES[sci].sec !== SCENES[sci - 1].sec) {
            secExprParts.push("if (time >= " + SCENES[sci].tIn.toFixed(3) + ") s = '[ " + SCENES[sci].sec + " ]';");
        }
    }
    addChromeText("HUD_Sec", "[ INTRO ]", W - 54, H - 42, 15, ParagraphJustification.RIGHT_JUSTIFY, "var s = '[ INTRO ]'; " + secExprParts.join(" ") + " s;");

    // =================================================================
    // COMP 4: MV_Master (Audio + World + Kinetic3D + Chrome + Subtle Fine Grain Sustain!)
    // =================================================================
    var compMaster = MV.comp(OUT_NAME + "_MAIN", W, H, DUR, FPS, C_VOID);
    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON_FULL"; aL.startTime = 0; aL.inPoint = 0; aL.outPoint = DUR;

    compMaster.layers.add(compWorld).name = "Layer_World";
    compMaster.layers.add(compK).name = "Layer_Kinetic3D";
    compMaster.layers.add(compCh).name = "Layer_Chrome";

    // Subtle fine film grain swell ONLY on 3 belted sustains (ZERO Turbulent Displace!)
    var adjGrit = MV.solid(compMaster, [1, 1, 1], "Master_FineGrain");
    adjGrit.adjustmentLayer = true;
    var nKeys = [[0, 0]];
    var ltList = SCORE.long_tones || [];
    for (var lti = 0; lti < ltList.length; lti++) {
        nKeys.push([snapF(ltList[lti].tIn), 0]);
        nKeys.push([snapF(ltList[lti].tPeak), ltList[lti].noise || 10]);
        nKeys.push([snapF(ltList[lti].tOut), 0]);
    }
    nKeys.push([DUR, 0]);
    var gritFx = MV.fx(adjGrit, "ADBE Noise2", {"ADBE Noise2-0002": 0});
    safeKeys(MV.findProp(gritFx, "ADBE Noise2-0001"), nKeys, "out");

    // Diagnostic Stills + Optional Fast Slice Prototype Render
    var stills = [];
    var stList = P.stills || [];
    for (var sti = 0; sti < stList.length; sti++) {
        var stt = stList[sti];
        var snm = "still_" + ("00000" + Math.round(stt * 100)).slice(-5) + ".png";
        stills.push(MV.still(compMaster, stt, out(snm)));
    }

    var targetComp = compMaster;
    if (P.work_range && P.work_range.length === 2) {
        var wr0 = snapF(P.work_range[0]), wr1 = snapF(P.work_range[1]);
        var wrDur = Math.max(0.5, snapF(wr1 - wr0));
        var sliceComp = MV.comp(OUT_NAME + "_SLICE", W, H, wrDur, FPS, C_VOID);
        var slL = sliceComp.layers.add(compMaster);
        slL.startTime = -wr0; slL.inPoint = 0; slL.outPoint = wrDur;
        targetComp = sliceComp;
    }

    var renderOut = null;
    if (P.render) renderOut = MV.addRender(targetComp, out(OUT_NAME + ".mp4"), P.render).file;
    var aep = MV.save(out(OUT_NAME + ".aep"));
    if (typeof mvlog === "function") mvlog("V8 MG FULL MV comp complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = { aep: aep, comp: targetComp.name, render: renderOut, stills: stills };
    }
})();
