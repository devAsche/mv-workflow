// build_neon_v9.jsx - Double-Tempo 20-Arsenal High-Precision Motion Graphics Engine (AE 25.6+)
// Data-driven (100% lyrics-free in git): reads unified 170-scene score from P.cues_file + 20 distinct 3D (Blender DOF) & 2D (supersampled procedural) MG clips + Illustrator 2027 .ai vectors!
// Core Craft Principles:
//   1. ZERO Recycled Primitives: 20 completely distinct 3D+2D Motion Graphics worlds (NO repeated circles/dials!).
//   2. Double-Tempo (8th-Note = 0.23s / 7f) Groove Showcases: 22-cut Intro Groove (0:17.3..0:23.7) & 49-cut Bass! Drop! (2:28.5..2:42.8) with ZERO persistent text clutter!
//   3. Zero Line-Over-Text Clash: Automatic frame-exact Architectural Knockout Backplate (#070910 @ 86% on dark / #F4F3EE @ 92% on light with crisp 1px edge rules) behind lyrics on busy MG scenes -> >13:1 legibility everywhere!
//   4. 100% Frame-Unified Entry/Exit + ZERO Beat-Bounce Zoom-Pumping + ZERO Rattling!

(function () {
    // ----------------------------------------------------------------- 0. Safe clean project
    (function safeCloseOwn() {
        var p = app.project;
        if (p && p.dirty && p.numItems > 0) {
            var allOwn = true;
            for (var i = 1; i <= p.numItems; i++) {
                var it = p.item(i);
                var nm = it.name || "";
                if (nm.indexOf("MV_") === 0 || nm.indexOf("COMP_") === 0 || nm.indexOf("NEON") === 0 || nm.indexOf("mg2d_") === 0 || nm.indexOf("mg3d_") === 0 ||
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
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_v9") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var cuesFile = new File(P.cues_file || "C:/AI model/autopilot/work/mv/neon/full_mv_cues_v9.json");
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
    var OUT_NAME   = P.name || "MV_NEON_V9";
    var AI_DIR     = P.ai_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_full_ai";
    var MG_DIR     = P.mg_dir || "C:/AI model/autopilot/work/mv/neon/mg_arsenal";
    var FILTER_DIR = P.filter_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v5";

    // Curated Visual Assets
    var ftAudio    = MV.importFile(P.audio || "C:/AI model/autopilot/work/mv/neon/NEON_ADDICTION.wav");
    var ftJacketBG = MV.importFile(P.jacket_bg || "C:/AI model/autopilot/work/mv/neon/jacket_bg_hq_2304.png");
    var ftJsna     = MV.importFile(P.jsna  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-jsna/neon_jsna_rgba_00001_.png");
    var ftE04a     = MV.importFile(P.e04a  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-e04a/neon_e04a_rgba_00001_.png");
    var ftE01a     = MV.importFile(P.e01a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e01a/neon_e01a_00001_.png");
    var ftE03a     = MV.importFile(P.e03a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e03a/neon_e03a_00001_.png");
    var ftE07a     = MV.importFile(P.e07a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e07a/neon_e07a_00001_.png");
    var ftE12a     = MV.importFile(P.e12a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e12a/neon_e12a_00001_.png");
    var ftE16a     = MV.importFile(P.e16a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e16a/neon_e16a_00001_.png");
    var ftHalftone = MV.importFile(FILTER_DIR + "/filter_halftone_dots.png");

    // Lazy Footage Caches for .ai Vectors & 20-Arsenal MG MP4s
    var AI_FT = {}, MG_FT = {};
    function aiFt(id) {
        if (!AI_FT[id]) AI_FT[id] = MV.importFile(AI_DIR + "/" + id + ".ai");
        return AI_FT[id];
    }
    function mgFt(id) {
        if (!MG_FT[id]) MG_FT[id] = MV.importFile(MG_DIR + "/" + id + ".mp4");
        return MG_FT[id];
    }

    var C_VOID  = MV.hex("#090B11");
    var C_BAR   = MV.hex("#05070C");
    var C_OCCL  = MV.hex("#121620");
    var C_WHT   = MV.hex("#F4F3EE");
    var C_INK   = MV.hex("#111319");
    var C_SIL   = MV.hex("#EEF0F6");
    var C_CYN   = MV.hex("#00DCFF");
    var C_MAG   = MV.hex("#FF2E88");
    var C_GOLD  = MV.hex("#FFD038");
    var C_MINT  = MV.hex("#3EE8B5");
    var C_BLUE  = MV.hex("#0078FF");
    var C_RED   = MV.hex("#D9163A");

    // ----------------------------------------------------------------- 2. Helpers
    function snapF(t) { return Math.round(t * FPS) / FPS; }

    function safeKeys(prop, list, ease) {
        if (!list || !list.length) return prop;
        var clean = [], i;
        for (i = 0; i < list.length; i++) clean.push([snapF(list[i][0]), list[i][1]]);
        clean.sort(function (a, b) { return a[0] - b[0]; });
        var dedup = [];
        for (i = 0; i < clean.length; i++) {
            if (dedup.length && Math.abs(dedup[dedup.length - 1][0] - clean[i][0]) < 1e-4) dedup[dedup.length - 1] = clean[i];
            else dedup.push(clean[i]);
        }
        return MV.keys(prop, dedup, ease || "out");
    }

    function sceneAt(t) {
        for (var i = 0; i < SCENES.length; i++) {
            if (SCENES[i].tIn - 1e-4 <= t && t < SCENES[i].tOut - 1e-4) return SCENES[i];
        }
        return SCENES[SCENES.length - 1];
    }

    function addPathShape(comp, name, t0, t1, pts, strokeCol, strokeW, closed) {
        var L = comp.layers.addShape();
        L.name = name; L.inPoint = Math.max(0, snapF(t0)); L.outPoint = Math.min(DUR, snapF(t1));
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var v = g.property("ADBE Vectors Group");
        var p = v.addProperty("ADBE Vector Shape - Group");
        var sp = new Shape(); sp.vertices = pts; sp.closed = !!closed;
        p.property("ADBE Vector Shape").setValue(sp);
        var s = v.addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(strokeCol);
        s.property("ADBE Vector Stroke Width").setValue(strokeW || 1.5);
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        return {L: L, v: v};
    }

    function addRectShape(comp, name, t0, t1, cx, cy, rw, rh, strokeCol, strokeW, fillCol, fillOp) {
        var L = comp.layers.addShape();
        L.name = name; L.inPoint = Math.max(0, snapF(t0)); L.outPoint = Math.min(DUR, snapF(t1));
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var v = g.property("ADBE Vectors Group");
        var r = v.addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue([rw, rh]);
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
        safeKeys(MV.tr(L, "scale"), [[a0, [sx, sFit]], [a1, [sx * 1.03, sFit * 1.03]]], "linear");
        MV.tr(L, "opacity").setValue(opts.op || 84);
        if (opts.edgeCol) {
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#04040A"), "ADBE Tint-0002": MV.hex(opts.edgeCol), "ADBE Tint-0003": 100});
        } else if (opts.mono) {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#05050A"), "ADBE Tint-0002": MV.hex("#E4E2F0"), "ADBE Tint-0003": 96});
            MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 4, "ADBE Brightness & Contrast 2-0002": 48});
        }
        var mSol = MV.solid(comp, [1, 1, 1], L.name + "_M", Math.round(pw), Math.round(ph));
        mSol.inPoint = a0; mSol.outPoint = a1;
        MV.tr(mSol, "position").setValue([cx, cy]);
        MV.matte(L, mSol, "alpha");
        return L;
    }

    // Add looping 1080p MG Arsenal clip (with optical Glow Bloom on Blender 3D clips & fresh phase offset on rapid cuts!)
    function addMGClip(comp, modeId, t0, t1, idx, opts) {
        opts = opts || {};
        var ft = mgFt(modeId);
        var ftDur = Math.max(1.0, ft.duration || 3.0);
        var a0 = Math.max(0, snapF(t0)), a1 = Math.min(DUR, snapF(t1));
        var is3D = (modeId.indexOf("mg3d_") === 0);
        var cur = a0;
        var rep = 0;
        while (cur < a1 - 1e-4) {
            var segDur = Math.min(ftDur - 0.15, a1 - cur);
            var segEnd = snapF(Math.min(a1, cur + segDur));
            if (segEnd <= cur + 1e-4) break;
            var L = comp.layers.add(ft);
            L.name = modeId + "_" + idx + "_" + rep;
            L.audioEnabled = false;
            // Pick a fresh offset inside clip so recurring assets never show the exact same frame!
            var maxOff = Math.max(0, ftDur - (segEnd - cur) - 0.1);
            var off = (maxOff > 0.05) ? (((idx * 0.43 + rep * 0.71) % maxOff)) : 0;
            L.startTime = cur - off;
            L.inPoint = cur;
            L.outPoint = segEnd;
            MV.tr(L, "position").setValue([W / 2, H / 2]);
            var s = opts.scale || 100;
            MV.tr(L, "scale").setValue([opts.flipX ? -s : s, s]);
            if (opts.blend) L.blendingMode = opts.blend;
            if (opts.op !== undefined) MV.tr(L, "opacity").setValue(opts.op);
            if (opts.tintRed) {
                MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0E0206"), "ADBE Tint-0002": C_RED, "ADBE Tint-0003": 92});
            }
            if (is3D) {
                // Controlled optical bloom (preserves vivid magenta/gold/cyan hue without white clipping!)
                MV.fx(L, "ADBE Glo2", {"ADBE Glo2-0002": 148, "ADBE Glo2-0003": 22, "ADBE Glo2-0004": 0.68});
            }
            cur = segEnd;
            rep++;
        }
    }

    // =================================================================
    // PRECOMP A: COMP_ShardStream (tora 00:06 Bright Ice-White + 56 Vivid Shards for Alpha-Matte Display Type!)
    // =================================================================
    var compShards = MV.comp("COMP_ShardStream", W, H, DUR, FPS, C_SIL);
    MV.solid(compShards, MV.hex("#EFF6FF"), "ShardBase");
    (function buildShardStream() {
        var pal = [C_CYN, C_MAG, C_GOLD, C_SIL, C_MINT, C_BLUE];
        for (var i = 0; i < 56; i++) {
            var rw = 240 + ((i * 79) % 440);
            var rh = 44 + ((i * 43) % 90);
            var sh = addRectShape(compShards, "Sh_" + i, 0, DUR, W / 2, H / 2, rw, rh, null, 0, pal[i % pal.length], (i % 3 === 0 ? 100 : 92));
            MV.tr(sh.L, "rotation").setValue(-24);
            var spd = 960 + ((i * 197) % 1150);
            var yB = 160 + ((i * 53) % 760);
            var ph = (i * 211) % 2400;
            MV.expr(MV.tr(sh.L, "position"), "var d = ((time * " + spd + " + " + ph + ") % 2400) - 240; [d, " + yB + " - (d - 960) * 0.24];");
        }
    })();

    // =================================================================
    // COMP 1: MV_World (All 170 Unified Scenes — 20 Distinct 3D/2D Arsenal Clips + 2.3K Jacket + Multi-Panels!)
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_VOID);
    MV.solid(compWorld, C_VOID, "Base_Void");

    function addJacketPlate(t0, t1, mode, s) {
        var a0 = Math.max(0, snapF(t0)), a1 = Math.min(DUR, snapF(t1));
        var L = compWorld.layers.add(ftJacketBG);
        L.name = "Jkt_" + mode + "_" + Math.round(a0 * 10);
        L.inPoint = a0; L.outPoint = a1;
        var mult = 1.05, p0 = [W / 2, H / 2 + 40], p1 = [W / 2, H / 2 - 40];
        if (mode === "jacket_moon" || mode === "moon_spiro") { mult = 1.06; p0 = [W / 2 - 20, 985]; p1 = [W / 2 - 55, 930]; }
        else if (mode === "jacket_drop") { mult = 1.08; p0 = [W / 2, 955]; p1 = [W / 2, 165]; }
        var sb = (W / ftJacketBG.width) * mult * 100;
        var sx = s.flipX ? -sb : sb;
        safeKeys(MV.tr(L, "scale"), [[a0, [sx, sb]], [a1, [sx * 1.03, sb * 1.03]]], "linear");
        safeKeys(MV.tr(L, "position"), [[a0, p0], [a1, p1]], "linear");
        var op = s.op || 68;
        if (s.fadeIn) safeKeys(MV.tr(L, "opacity"), [[a0, 0], [Math.min(a1, a0 + s.fadeIn), op]], "out");
        else if (s.fadeOut) safeKeys(MV.tr(L, "opacity"), [[Math.max(a0, a1 - s.fadeOut), op], [a1, 0]], "out");
        else MV.tr(L, "opacity").setValue(op);
        if (mode === "jacket_red") MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0E0206"), "ADBE Tint-0002": C_RED, "ADBE Tint-0003": 92});
        else if (mode === "jacket_blue") MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#020716"), "ADBE Tint-0002": C_BLUE, "ADBE Tint-0003": 90});
    }

    for (var si = 0; si < SCENES.length; si++) {
        var sc = SCENES[si], md = sc.mode, a0 = Math.max(0, snapF(sc.tIn)), a1 = Math.min(DUR, snapF(sc.tOut));
        if (md === "obsidian") {
            // Clean obsidian void!
        } else if (md.indexOf("mg2d_") === 0 || md.indexOf("mg3d_") === 0) {
            addMGClip(compWorld, md, a0, a1, si, {tintRed: !!sc.tintRed, flipX: !!sc.flipX});
        } else if (md.indexOf("jacket_") === 0) {
            addJacketPlate(a0, a1, md, sc);
        } else if (md === "rooftop_spiro") {
            var rl = compWorld.layers.add(ftE12a); rl.name = "Rooftop_" + si;
            rl.inPoint = a0; rl.outPoint = a1;
            var rs = Math.max(W / ftE12a.width, H / ftE12a.height) * 105;
            safeKeys(MV.tr(rl, "scale"), [[a0, [rs, rs]], [a1, [rs * 1.04, rs * 1.04]]], "linear");
            safeKeys(MV.tr(rl, "position"), [[a0, [W / 2, H / 2 + 16]], [a1, [W / 2, H / 2 - 14]]], "linear");
            MV.tr(rl, "opacity").setValue(sc.op || 74);
            addMGClip(compWorld, "mg2d_spiro_ballet", a0, a1, si, {blend: BlendingMode.SCREEN, op: 42});
        } else if (md === "alley_spiro" || md === "moon_spiro") {
            addJacketPlate(a0, a1, md === "moon_spiro" ? "moon_spiro" : "jacket_alley", sc);
            addMGClip(compWorld, "mg2d_spiro_ballet", a0, a1, si, {blend: BlendingMode.SCREEN, op: 40});
        } else if (md === "ht_e16a") {
            var hl = compWorld.layers.add(ftE16a); hl.name = "HT_" + si;
            hl.inPoint = a0; hl.outPoint = a1;
            var hs = Math.max(W / ftE16a.width, H / ftE16a.height) * 104;
            safeKeys(MV.tr(hl, "scale"), [[a0, [hs, hs]], [a1, [hs * 1.04, hs * 1.04]]], "linear");
            MV.tr(hl, "position").setValue([W / 2, H / 2]);
            MV.tr(hl, "opacity").setValue(sc.op || 68);
            MV.fx(hl, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#04050A"), "ADBE Tint-0002": MV.hex("#E0DFEE"), "ADBE Tint-0003": 98});
            MV.fx(hl, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 6, "ADBE Brightness & Contrast 2-0002": 54});
            var ht = compWorld.layers.add(ftHalftone); ht.inPoint = a0; ht.outPoint = a1;
            ht.blendingMode = BlendingMode.MULTIPLY; MV.tr(ht, "opacity").setValue(86);
        } else if (md === "eye_flash") {
            var ef = compWorld.layers.add(ftE01a); ef.name = "EyeFlash_" + si;
            ef.inPoint = a0; ef.outPoint = a1;
            var es = Math.max(W / ftE01a.width, H / ftE01a.height) * 108;
            safeKeys(MV.tr(ef, "scale"), [[a0, [es, es]], [a1, [es * 1.05, es * 1.05]]], "out");
            MV.tr(ef, "position").setValue([W / 2, H / 2]);
        } else if (md === "panel_v1_boot") {
            addMaskedPanel(compWorld, ftE03a, a0, a1, 0, 0, 1110, 1080, {name: "V1_Boot", op: 78, dx0: -14, dx1: 14});
            addMaskedPanel(compWorld, ftJacketBG, a0, a1, 1114, 0, 806, 1080, {name: "V1_Jkt", op: 76, dy0: 28, dy1: -28});
            addPathShape(compWorld, "V1_Div", a0, a1, [[152, -540], [152, 540]], C_CYN, 1.8, false);
        } else if (md === "strip_v1_3") {
            addMaskedPanel(compWorld, ftE01a, a0, a1, 0, 0, W, 356, {name: "V1_St0", op: 68, dx0: -20, dx1: 20});
            addMaskedPanel(compWorld, ftJacketBG, a0, a1, 0, 362, W, 356, {name: "V1_St1", op: 66, dx0: 20, dx1: -20});
            addMaskedPanel(compWorld, ftE03a, a0, a1, 0, 724, W, 356, {name: "V1_St2", op: 64, dx0: -18, dx1: 18});
            addPathShape(compWorld, "V1_R1", a0, a1, [[-960, -180], [960, -180]], C_SIL, 1.4, false);
            addPathShape(compWorld, "V1_R2", a0, a1, [[-960, 180], [960, 180]], C_SIL, 1.4, false);
        } else if (md === "triptych_rap" || md === "triptych_db") {
            var isDB = (md === "triptych_db");
            addMaskedPanel(compWorld, isDB ? ftE16a : ftE01a, a0, a1, 0, 0, 636, 1080, {name: "Tri0_" + si, op: 76, mono: isDB, dy0: -18, dy1: 18});
            addMaskedPanel(compWorld, isDB ? ftJsna : ftE16a, a0, a1, 642, 0, 636, 1080, {
                name: "Tri1_" + si, op: 82, mono: !isDB, edgeCol: isDB ? "#00DCFF" : null,
                zoom: isDB ? 1.85 : 1.06, dy0: isDB ? 440 : 18, dy1: isDB ? 410 : -18
            });
            addMaskedPanel(compWorld, isDB ? ftE01a : ftE03a, a0, a1, 1284, 0, 636, 1080, {name: "Tri2_" + si, op: 76, dy0: -18, dy1: 18});
            addPathShape(compWorld, "TriD1_" + si, a0, a1, [[-321, -540], [-321, 540]], C_MAG, 1.6, false);
            addPathShape(compWorld, "TriD2_" + si, a0, a1, [[321, -540], [321, 540]], C_CYN, 1.6, false);
        }
    }

    // Subtle film grain on world
    var grainL = MV.solid(compWorld, [1, 1, 1], "World_Grain");
    grainL.adjustmentLayer = true;
    MV.fx(grainL, "ADBE Noise2", {"ADBE Noise2-0001": 1.8, "ADBE Noise2-0002": 0});


    // =================================================================
    // COMP 2: MV_Kinetic3D (Choreographed Camera + Frame-Exact Portraits + ZERO-LINE-CLASH Architectural Knockout Plates + 187 .ai Vectors!)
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
    mainCam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(1777.78); // ZERO beat-bounce!
    MV.tr(mainCam, "position").setValue([W / 2, H / 2, -1777.78]);
    mainCam.parent = camRot;

    // Smooth composed cinema camera glides (ZERO jitter, aligned to exact section boundaries!)
    safeKeys(MV.tr(camPos, "position"), [
        [0.00,                    [960, 540, -50]], [anc("v1_gozen", 23.73) - 1/FPS, [960, 540, 25]],
        [anc("v1_gozen", 23.73),  [954, 540, -20]], [anc("pc_tick", 38.87) - 1/FPS,  [966, 540, 30]],
        [anc("pc_tick", 38.87),   [960, 540, -40]], [anc("c1_neon", 52.50) - 1/FPS,  [960, 540, 50]],
        [anc("c1_neon", 52.50),   [960, 540, -55]], [anc("c1_karada", 55.97) - 1/FPS,[960, 540, 25]],
        [anc("c1_karada", 55.97), [960, 540, -25]], [anc("c1_kake", 57.10),          [960, 540, 15]], [anc("c1_kake", 57.10) + 4/FPS, [960, 540, 95]], [anc("c1_elec", 58.73) - 1/FPS, [960, 540, 125]],
        [anc("c1_elec", 58.73),   [960, 540, -20]], [anc("v2_amai", 82.73) - 1/FPS,  [960, 540, 45]],
        [anc("v2_amai", 82.73),   [966, 540, -20]], [anc("r_click1", 97.30) - 1/FPS, [954, 540, 30]],
        [anc("r_click1", 97.30),  [960, 540, -45]], [anc("c2_neon", 125.60) - 1/FPS, [960, 540, 55]],
        [anc("c2_neon", 125.60),  [960, 540, -55]], [anc("c2_karada",129.03) - 1/FPS,[960, 540, 25]],
        [anc("c2_karada",129.03), [960, 540, -25]], [anc("c2_kake", 130.17),         [960, 540, 15]], [anc("c2_kake", 130.17) + 4/FPS, [960, 540, 95]], [anc("c2_elec", 131.83) - 1/FPS, [960, 540, 125]],
        [anc("c2_elec", 131.83),  [960, 540, -20]], [snapF(162.83) - 1/FPS,          [960, 540, 45]],
        [snapF(162.83),           [960, 544, -55]], [anc("fc_neon", 191.33) - 1/FPS, [960, 534, 35]],
        [anc("fc_neon", 191.33),  [960, 540, -60]], [anc("fc_genkai",194.77) - 1/FPS,[960, 540, 25]],
        [anc("fc_genkai",194.77), [960, 540, -25]], [anc("fc_tobi", 195.87),         [960, 540, 15]], [anc("fc_tobi", 195.87) + 4/FPS, [960, 540, 95]], [anc("fc_elec", 197.53) - 1/FPS, [960, 540, 125]],
        [anc("fc_elec", 197.53),  [960, 540, -25]], [anc("o_lights_on",220.73)-1/FPS,[960, 540, 65]],
        [anc("o_lights_on",220.73),[960, 540, -30]],[DUR,                            [960, 540, -90]]
    ], "out");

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

    // --- FRAME-UNIFIED PORTRAITS (EXACT SCENE IN/OUT, ZERO STAGGER!) ---
    function addPortrait(ft, o) {
        var t0 = Math.max(0, snapF(o.tIn)), t1 = Math.min(DUR, snapF(o.tOut));
        if (t1 <= t0 + 1 / FPS) return null;
        var s = (H * (o.hRatio || 3.0) / ft.height) * 100;
        var sx = o.flipX ? -s : s;
        if (o.ghostCol) {
            var G = compK.layers.add(ft); G.name = (o.name || "P") + "_Edge";
            G.inPoint = t0; G.outPoint = t1; G.threeDLayer = true; G.blendingMode = BlendingMode.SCREEN;
            MV.tr(G, "scale").setValue([sx, s, 100]);
            var gx = o.flipX ? -20 : 20;
            safeKeys(MV.tr(G, "position"), [[t0, [o.pos0[0] + gx, o.pos0[1], o.pos0[2] + 30]], [t1, [(o.pos1 || o.pos0)[0] + gx, (o.pos1 || o.pos0)[1], (o.pos1 || o.pos0)[2] + 30]]], "linear");
            MV.fx(G, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(G, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.ghostCol), "ADBE Tint-0003": 100});
            MV.tr(G, "opacity").setValue(30);
        }
        var L = compK.layers.add(ft); L.name = o.name || "Portrait";
        L.inPoint = t0; L.outPoint = t1; L.threeDLayer = true;
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, s, 100]], [t1, [sx * 1.03, s * 1.03, 100]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t1, o.pos1 || o.pos0]], "linear");
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.monoAmt) MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#06070D"), "ADBE Tint-0002": MV.hex("#E6ECF8"), "ADBE Tint-0003": o.monoAmt});
        return L;
    }

    function addLineArt(ft, o) {
        var t0 = Math.max(0, snapF(o.tIn)), t1 = Math.min(DUR, snapF(o.tOut));
        if (t1 <= t0 + 1 / FPS) return null;
        var L = compK.layers.add(ft); L.name = o.name || "LineArt";
        L.inPoint = t0; L.outPoint = t1; L.threeDLayer = true;
        var s = (H * (o.hRatio || 3.20) / ft.height) * 100, sx = o.flipX ? -s : s;
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, s, 100]], [t1, [sx * 1.025, s * 1.025, 100]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t1, o.pos1 || o.pos0]], "linear");
        L.blendingMode = BlendingMode.MULTIPLY;
        MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 0, "ADBE Find Edges-0002": 0.0});
        MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#111319"), "ADBE Tint-0002": MV.hex("#FFFFFF"), "ADBE Tint-0003": 100});
        MV.tr(L, "opacity").setValue(o.opacity || 24);
        return L;
    }

    function addEyeSlit(tIn, tOut, slitH) {
        var t0 = snapF(tIn), t1 = snapF(tOut);
        var eye = compK.layers.add(ftE01a); eye.name = "EyeSlit_" + Math.round(t0 * 10);
        eye.inPoint = t0; eye.outPoint = t1; eye.threeDLayer = true;
        var sE = (W * 1.05 / ftE01a.width) * 100;
        safeKeys(MV.tr(eye, "scale"), [[t0, [sE, sE, 100]], [t1, [sE * 1.035, sE * 1.035, 100]]], "linear");
        safeKeys(MV.tr(eye, "position"), [[t0, [960, 540, 35]], [t1, [960, 540, -25]]], "linear");
        var mSlit = MV.solid(compK, [1, 1, 1], "SlitM_" + Math.round(t0 * 10), W, slitH || 280);
        mSlit.inPoint = t0; mSlit.outPoint = t1; mSlit.threeDLayer = true;
        MV.tr(mSlit, "position").setValue([960, 540, 35]);
        MV.matte(eye, mSlit, "alpha");
        var hh = (slitH || 280) / 2;
        addPathShape(compK, "SlitT_" + Math.round(t0 * 10), t0, t1, [[-960, -hh], [960, -hh]], C_CYN, 1.5, false);
        addPathShape(compK, "SlitB_" + Math.round(t0 * 10), t0, t1, [[-960, hh], [960, hh]], C_CYN, 1.5, false);
    }

    function addRails(id, tIn, tOut, op) {
        var xs = [68, W - 68], t0 = snapF(tIn), t1 = snapF(tOut);
        for (var i = 0; i < 2; i++) {
            var ft = aiFt(id);
            var R = compK.layers.add(ft); R.name = "Rail_" + id + "_" + Math.round(t0 * 10) + "_" + i;
            R.inPoint = t0; R.outPoint = t1; R.collapseTransformation = true; R.threeDLayer = true;
            var sc = (720 / ft.height) * 100;
            MV.tr(R, "scale").setValue([sc, sc, 100]);
            MV.tr(R, "position").setValue([xs[i], H / 2, -20]);
            MV.tr(R, "opacity").setValue(op || 44);
        }
    }

    // Place Curated Frame-Unified Portraits across the full 3m56s song!
    addPortrait(ftJsna, {name: "V1_Face",    tIn: anc("v1_konya", 36.57),    tOut: anc("pc_tick", 38.87),    hRatio: 3.10, flipX: true, pos0: [540, 1875, 0], pos1: [570, 1860, -25], ghostCol: "#FF2E88"});
    addPortrait(ftJsna, {name: "C1_FaceR",   tIn: anc("c1_tome", 54.13),     tOut: anc("c1_karada", 55.97),  hRatio: 3.00, pos0: [1340, 1815, 0], pos1: [1300, 1798, -30], ghostCol: "#00DCFF"});
    addRails("rail_c1", anc("c1_tome", 54.13), anc("c1_karada", 55.97), 44);
    addEyeSlit(anc("c1_elec", 58.73), anc("c1_add2", 60.37), 280);
    addLineArt(ftJsna,  {name: "C1_InkAdd",  tIn: anc("c1_add2", 60.37),     tOut: anc("c1_kowa", 61.43),    hRatio: 3.15, pos0: [1240, 1880, 35], pos1: [1210, 1865, 15], opacity: 22});
    addPortrait(ftJsna, {name: "C1_MonoL",   tIn: anc("c1_dare", 63.27),     tOut: anc("c1_tonight", 65.77), hRatio: 3.80, flipX: true, pos0: [510, 2235, 0], pos1: [545, 2220, -30], monoAmt: 72, ghostCol: "#FF2E88"});
    addRails("rail_c2", anc("c1_dare", 63.27), anc("c1_tonight", 65.77), 44);
    addPortrait(ftE04a, {name: "C1_BackQ",   tIn: anc("c1_tonight", 65.77),  tOut: anc("d1_m1", 68.53),      hRatio: 2.05, pos0: [960, 1140, 35], pos1: [960, 1105, -15], opacity: 72, monoAmt: 18, ghostCol: "#00DCFF"});
    addEyeSlit(anc("d1_tonight", 74.87), anc("d2_m1", 75.83), 480);
    addPortrait(ftJsna, {name: "D2_FinFace", tIn: anc("d2_tonight", 82.20),  tOut: anc("v2_amai", 82.73),    hRatio: 3.20, pos0: [960, 1935, 25], pos1: [960, 1900, 0], ghostCol: "#FF2E88"});
    addLineArt(ftJsna,  {name: "V2_InkOpen", tIn: anc("v2_amai", 82.73),     tOut: anc("v2_chika", 86.33),   hRatio: 3.10, pos0: [1335, 1875, 35], pos1: [1295, 1855, 18], opacity: 20});
    addPortrait(ftE07a, {name: "V2_Smirk",   tIn: anc("v2_chika", 86.33),    tOut: anc("v2_aimai", 90.07),   hRatio: 1.06, pos0: [960, 630, 35], pos1: [960, 610, -15], opacity: 64});
    // Rap Diagonal Scissor Split on e07a
    (function addRapScissor() {
        var tS0 = snapF(anc("r_fake", 99.13)), tCut = snapF(anc("r_cut", 100.03)), tS1 = snapF(anc("r_black", 100.97));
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
    addPortrait(ftJsna, {name: "Rap_Hero",   tIn: anc("r_shuyaku", 109.90),  tOut: anc("pc2_tick", 111.90),  hRatio: 3.05, pos0: [1345, 1825, 0], pos1: [1295, 1805, -30], ghostCol: "#00DCFF"});
    // Chorus 2
    addPortrait(ftJsna, {name: "C2_FaceL",   tIn: anc("c2_tome", 127.20),    tOut: anc("c2_karada", 129.03), hRatio: 3.10, flipX: true, pos0: [575, 1850, 0], pos1: [625, 1835, -30], ghostCol: "#FF2E88"});
    addRails("rail_c1", anc("c2_tome", 127.20), anc("c2_karada", 129.03), 44);
    addEyeSlit(anc("c2_elec", 131.83), anc("c2_add2", 133.47), 280);
    addLineArt(ftJsna,  {name: "C2_InkJama", tIn: anc("c2_dare", 136.37),    tOut: anc("c2_tonight", 138.87),hRatio: 3.55, flipX: true, pos0: [590, 2100, 35], pos1: [620, 2085, 15], opacity: 26});
    addPortrait(ftE04a, {name: "C2_BackQ",   tIn: anc("c2_tonight", 138.87), tOut: snapF(144.00),            hRatio: 2.05, pos0: [960, 1140, 35], pos1: [960, 1105, -15], opacity: 72, monoAmt: 18, ghostCol: "#FF2E88"});
    // Bass! Drop! Vocal Shout Portrait
    addEyeSlit(snapF(158.57), snapF(159.50), 270);
    // Final Chorus
    addPortrait(ftJsna, {name: "FC_FaceR",   tIn: anc("fc_mou", 192.67),     tOut: anc("fc_genkai", 194.77), hRatio: 3.05, pos0: [1345, 1830, 0], pos1: [1295, 1810, -30], ghostCol: "#00DCFF"});
    addRails("rail_c1", anc("fc_mou", 192.67), anc("fc_genkai", 194.77), 44);
    addEyeSlit(anc("fc_elec", 197.53), anc("fc_add2", 199.13), 280);
    addLineArt(ftJsna,  {name: "FC_InkYoake",tIn: anc("fc_yoake", 202.07),   tOut: snapF(205.07),            hRatio: 3.35, flipX: true, pos0: [640, 1980, 35], pos1: [670, 1965, 15], opacity: 24});
    addPortrait(ftE04a, {name: "FC_BackQ",   tIn: snapF(205.07),             tOut: anc("fc_neon2", 209.60),  hRatio: 2.05, pos0: [960, 1140, 35], pos1: [960, 1105, -15], opacity: 72, ghostCol: "#00DCFF"});
    addPortrait(ftJsna, {name: "FC_GrandFin",tIn: anc("fc_tonight2", 219.17),tOut: anc("o_lights_off", 221.90), hRatio: 3.20, pos0: [960, 1940, 25], pos1: [960, 1895, -30], ghostCol: "#FF2E88"});

    // --- 187 ILLUSTRATOR .ai VECTOR TYPOGRAPHY + ZERO-LINE-CLASH ARCHITECTURAL KNOCKOUT BACKPLATES! ---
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

    // SLEEK EDGE-TO-EDGE SHIROTA 01:08 / NATE 00:35 ARCHITECTURAL RIBBON (ZERO cheap small subtitle boxes!)
    // Always placed at z = -24 (strictly behind ALL lyrics z <= -30) and deduplicated per (t0, t1, axis) so multi-part horizontal lines NEVER obscure sibling words!
    var _placedRibbons = [];
    function addKnockoutRibbon(t0, t1, pos, wPx, hPx, rotZ, isLight) {
        var isVert = (hPx > wPx * 1.25);
        var bw = isVert ? Math.max(120, Math.round(wPx + 56)) : (W + 40);
        var bh = isVert ? (H + 40) : Math.max(88, Math.round(hPx + 34));
        var cx = isVert ? pos[0] : W / 2;
        var cy = isVert ? H / 2 : pos[1];
        // Check if an existing ribbon already covers this exact time span & horizontal/vertical band
        for (var ri = 0; ri < _placedRibbons.length; ri++) {
            var pr = _placedRibbons[ri];
            if (pr.isVert === isVert && Math.abs(pr.t0 - t0) < 0.08 && Math.abs(pr.t1 - t1) < 0.08) {
                var dist = isVert ? Math.abs(pr.cx - cx) : Math.abs(pr.cy - cy);
                if (dist < (isVert ? 90 : 120)) {
                    // Expand existing ribbon size if this sibling word is taller/wider (re-fetch from root safely!)
                    if (!isVert && bh > pr.bh) {
                        pr.bh = bh;
                        pr.L.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property(1).property("ADBE Vector Rect Size").setValue([pr.bw, pr.bh]);
                    } else if (isVert && bw > pr.bw) {
                        pr.bw = bw;
                        pr.L.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property(1).property("ADBE Vector Rect Size").setValue([pr.bw, pr.bh]);
                    }
                    return pr.L;
                }
            }
        }
        var bgCol = isLight ? C_WHT : MV.hex("#070910");
        var ruleCol = isLight ? C_INK : C_CYN;
        var bgOp = isLight ? 92 : 84;
        var bp = addRectShape(compK, "Rib_" + Math.round(t0 * 10) + "_" + _placedRibbons.length, t0, t1, cx, cy, bw, bh, ruleCol, 1.0, bgCol, bgOp);
        bp.L.threeDLayer = true;
        MV.tr(bp.L, "position").setValue([cx, cy, -24]);
        if (rotZ) bp.L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(rotZ);
        _placedRibbons.push({L: bp.L, isVert: isVert, t0: t0, t1: t1, cx: cx, cy: cy, bw: bw, bh: bh});
        return bp.L;
    }

    function renderLyricCue(c) {
        var t0 = snapF(c.tIn), t1 = Math.min(DUR, snapF(c.tOut));
        if (t1 <= t0 + 1 / FPS) t1 = t0 + 4 / FPS;
        var anim = c.anim || "slide_r";
        var pos = c.pos || [960, 540, -60];
        var sc = sceneAt(t0 + 0.02);
        var isLight = (sc.theme === "light");
        var isBusyMG = (
            sc.mode.indexOf("mg2d_") === 0 || sc.mode.indexOf("mg3d_") === 0 ||
            sc.mode === "triptych_db" || sc.mode === "triptych_rap" ||
            sc.mode === "rooftop_spiro" || sc.mode === "alley_spiro" ||
            sc.mode === "moon_spiro" || sc.mode === "ht_e16a"
        );

        var ftTmp = aiFt(c.id);
        var sEst = (c.w && c.w > 0) ? (c.w / ftTmp.width) : ((c.h && c.h > 0) ? (c.h / ftTmp.height) : 1.0);
        var rw = ftTmp.width * sEst, rh = ftTmp.height * sEst;

        if (anim === "shard_matte") {
            if (isBusyMG) addKnockoutRibbon(t0, t1, pos, rw, rh + 16, c.rotZ, false);
            var rim = addBaseVec(c.id, t0, t1, c.w, c.h, [pos[0], pos[1], pos[2] + 3], c.rotZ, "ShRim_" + c.id);
            MV.tr(rim.L, "opacity").setValue(22);
            var shL = compK.layers.add(compShards);
            shL.name = "ShFill_" + c.id + "_" + Math.round(t0 * 10);
            shL.inPoint = t0; shL.outPoint = t1; shL.threeDLayer = true;
            MV.tr(shL, "position").setValue([W / 2, H / 2, pos[2]]);
            var vec = addBaseVec(c.id, t0, t1, c.w, c.h, pos, c.rotZ, "ShMat_" + c.id);
            vec.L.collapseTransformation = false;
            safeKeys(MV.tr(vec.L, "scale"), [[t0, [vec.sPct * 1.06, vec.sPct * 1.06, 100]], [t0 + 4 / FPS, [vec.sPct, vec.sPct, 100]]], "out");
            safeKeys(MV.tr(rim.L, "scale"), [[t0, [rim.sPct * 1.06, rim.sPct * 1.06, 100]], [t0 + 4 / FPS, [rim.sPct, rim.sPct, 100]]], "out");
            MV.matte(shL, vec.L, "alpha");
            return;
        }

        if (isBusyMG) addKnockoutRibbon(t0, t1, pos, rw, rh, c.rotZ, isLight);

        var obj = addBaseVec(c.id, t0, t1, c.w, c.h, pos, c.rotZ);
        var L = obj.L;
        if (c.id === "d_dont") MV.fx(L, "ADBE Glo2", {"ADBE Glo2-0002": 50, "ADBE Glo2-0003": 14, "ADBE Glo2-0004": 1.1});

        if (anim.indexOf("slide_") === 0) {
            var padW = Math.max(120, Math.round(obj.wPx + 70));
            var padH = Math.max(90,  Math.round(obj.hPx + 50));
            var dx = 0, dy = 0;
            if (anim === "slide_r") dx = -38;
            else if (anim === "slide_l") dx = 38;
            else if (anim === "slide_d") dy = -42;
            else if (anim === "slide_u") dy = 42;
            var mL = MV.solid(compK, [1, 1, 1], "Mat_" + c.id + "_" + Math.round(t0 * 10), padW, padH);
            mL.inPoint = t0; mL.outPoint = t1; mL.threeDLayer = true;
            MV.tr(mL, "position").setValue(pos);
            if (c.rotZ) mL.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(c.rotZ);
            var sx0 = (anim === "slide_r" || anim === "slide_l") ? 45 : 100;
            var sy0 = (anim === "slide_u" || anim === "slide_d") ? 45 : 100;
            safeKeys(MV.tr(mL, "scale"), [[t0, [sx0, sy0, 100]], [Math.min(t1, t0 + 3 / FPS), [100, 100, 100]]], "out");
            MV.matte(L, mL, "alpha");
            safeKeys(MV.tr(L, "position"), [[t0, [pos[0] + dx, pos[1] + dy, pos[2]]], [Math.min(t1, t0 + 4 / FPS), pos], [t1, [pos[0] - dx * 0.14, pos[1] - dy * 0.12, pos[2] - 12]]], "out");
        } else if (anim === "tick") {
            var rp = L.property("ADBE Transform Group").property("ADBE Rotate Z");
            safeKeys(rp, [[t0, -3.5], [t0 + 2 / FPS, -3.5], [t0 + 10 / FPS, 3.5], [t0 + 12 / FPS, 3.5], [t0 + 20 / FPS, 0]], "out");
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.05, obj.sPct * 1.05, 100]], [t0 + 2 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
        } else {
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.06, obj.sPct * 1.06, 100]], [t0 + 3 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
            safeKeys(MV.tr(L, "position"), [[t0, pos], [t1, [pos[0], pos[1], pos[2] - 20]]], "linear");
        }
    }

    var lyrList = SCORE.lyrics || [];
    for (var li2 = 0; li2 < lyrList.length; li2++) renderLyricCue(lyrList[li2]);


    // =================================================================
    // COMP 3: MV_Transitions (Full-Frame 4-Bar Occlusion Wipes + 1f Polarity Flashes — ZERO Letterbox/Metadata Clutter!)
    // =================================================================
    var compCh = MV.comp("MV_Chrome", W, H, DUR, FPS, [0, 0, 0]);

    function addOcclusionBarWipe(tc) {
        var c = snapF(tc), barH = 270;
        for (var bi = 0; bi < 4; bi++) {
            var st = bi * (1 / FPS);
            var t0 = Math.max(0, c - 4 / FPS + st * 0.5), tEnd = Math.min(DUR, c + 4 / FPS + st * 0.5);
            var by = barH * bi + barH / 2, dir = (bi % 2 === 0) ? 1 : -1;
            var bl = addRectShape(compCh, "Occ_" + Math.round(c * 10) + "_" + bi, t0, tEnd, W / 2, by, W + 40, barH + 2, (bi === 1 ? C_CYN : null), 1.5, C_OCCL, 100);
            safeKeys(MV.tr(bl.L, "position"), [
                [t0, [W / 2 - dir * (W + 60), by]], [c - 1 / FPS, [W / 2, by]],
                [c, [W / 2, by]], [tEnd, [W / 2 + dir * (W + 60), by]]
            ], "out");
        }
    }

    var flashK = [[0, 0]];
    for (var ti = 0; ti < SCENES.length; ti++) {
        var scT = SCENES[ti];
        if (scT.trans === "bars") addOcclusionBarWipe(scT.tIn);
        else if (scT.trans === "flash" && scT.theme !== "light") {
            var ft = snapF(scT.tIn);
            flashK.push([ft - 1 / FPS, 0]); flashK.push([ft, 36]); flashK.push([ft + 1 / FPS, 0]);
        }
    }
    var flSol = MV.solid(compCh, [1, 1, 1], "PolarityFlash");
    flSol.blendingMode = BlendingMode.ADD;
    safeKeys(MV.tr(flSol, "opacity"), flashK, "linear");

    // =================================================================
    // COMP 4: MV_Master (Audio + World + Kinetic3D + Chrome + Subtle Fine Grain Sustain!)
    // =================================================================
    var compMaster = MV.comp(OUT_NAME + "_MAIN", W, H, DUR, FPS, C_VOID);
    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON_FULL"; aL.startTime = 0; aL.inPoint = 0; aL.outPoint = DUR;

    compMaster.layers.add(compWorld).name = "Layer_World";
    compMaster.layers.add(compK).name = "Layer_Kinetic3D";
    compMaster.layers.add(compCh).name = "Layer_Chrome";

    var adjGrit = MV.solid(compMaster, [1, 1, 1], "Master_FineGrain");
    adjGrit.adjustmentLayer = true;
    var nKeys = [[0, 0]];
    var ltList = SCORE.long_tones || [];
    for (var lti = 0; lti < ltList.length; lti++) {
        nKeys.push([snapF(ltList[lti].tIn), 0]);
        nKeys.push([snapF(ltList[lti].tPeak), ltList[lti].noise || 9]);
        nKeys.push([snapF(ltList[lti].tOut), 0]);
    }
    nKeys.push([DUR, 0]);
    var gritFx = MV.fx(adjGrit, "ADBE Noise2", {"ADBE Noise2-0002": 0});
    safeKeys(MV.findProp(gritFx, "ADBE Noise2-0001"), nKeys, "out");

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
    if (typeof mvlog === "function") mvlog("V9 DOUBLE-TEMPO 20-ARSENAL MV complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = { aep: aep, comp: targetComp.name, render: renderOut, stills: stills };
    }
})();
