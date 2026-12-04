// build_neon_v8.jsx - NEON ADDICTION full MV, v8 = Gemini's v7 engine + Claude's fixes for 凌さん's six notes (2026-12-04):
//   timing from full_mv_cues_v8.json (CTC + vocal onsets), solid lettering + soft dark plates under words on pictures,
//   pictures at full strength, real audio spectrum + beat step-sequencer in the letterbox, beat-locked grid floor on
//   plain dark worlds, Bass! Drop! as a hard-cut montage on every beat. Generated from v7 by make_v8_jsx.py.
// (v7 header follows)
// build_neon_v7.jsx - High-Luxury Full-Length (3m56s) Commercial MV Engine for After Effects 25.6+
// Data-driven (lyrics-free in git!): reads MMS_FA 20ms-locked cue score from P.cues_file + native Illustrator 2027 .ai vectors.
// v7 Craft Architecture:
//   1. Strict Frame-Unified Entry/Exit: World cut, Portrait in/out, Motion Graphics, and Primary Lyric align on the EXACT same frame (ZERO sloppy stagger).
//   2. ZERO Rattling/Shaking: Completely eliminates Turbulent Displace and wiggle() jitter; uses composed silky Ken Burns crane drifts + subtle fine film grain only.
//   3. 100% Contrast Safety: World theme ("dark" | "light") driven directly from SCORE.worlds; dark cinema vignette scrim behind typography on bright jacket zones; auto Light/Dark HUD ink switch.
//   4. Razor 2.3K Visual Precision: Uses untouched 2304x2304 jacket plate (jacket_bg_hq_2304.png) with 0px muddy blur + infinite-resolution Continuous-Rasterized .ai vectors + 1.0-1.5px native AE Shape Layer MG.
//   5. 6 Luxury Native AE Vector Motion Graphics Systems (Editorial Frame HUD, Multi-Panel 2/3/4-Split Screens, Kick-Locked Concentric Shockwave Rings + Celestial Orbits, 3D Perspective Vector Tunnel, 5-Slat Geometric Wipes, Hairline Audio Needles) + Full-Throttle Bass! Drop! Club Overdrive.
//   6. Fast Slice Prototype Support: Pass P.work_range = [tStart, tEnd] to render an exact audio-synced preview slice before full master render.

(function () {
    // ----------------------------------------------------------------- 0. Safe clean project
    (function safeCloseOwn() {
        var p = app.project;
        if (p && p.dirty && p.numItems > 0) {
            var allOwn = true;
            for (var i = 1; i <= p.numItems; i++) {
                var it = p.item(i);
                var nm = it.name || "";
                if (nm.indexOf("MV_") === 0 || nm.indexOf("NEON") === 0 || nm.indexOf("alley_") === 0 ||
                    it instanceof FolderItem || (it instanceof FootageItem && it.mainSource instanceof SolidSource)) continue;
                if (it instanceof FootageItem && it.file && /[\\\/]autopilot[\\\/]/i.test(it.file.fsName)) continue;
                allOwn = false; break;
            }
            if (allOwn) { try { p.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (e) {} }
        }
    })();

    MV.newProject();

    // ----------------------------------------------------------------- 1. Params & Load Data-Driven Score
    var P = (typeof MVJOB !== "undefined" && MVJOB.params) ? MVJOB.params : {};
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_v7") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var cuesFile = new File(P.cues_file || "C:/AI model/autopilot/work/mv/neon/full_mv_cues_v7.json");
    if (!cuesFile.exists) throw new Error("Cues JSON not found: " + cuesFile.fsName);
    cuesFile.encoding = "UTF-8"; cuesFile.open("r");
    var rawCues = cuesFile.read(); cuesFile.close();
    if (rawCues.charCodeAt(0) === 0xFEFF) rawCues = rawCues.slice(1);
    var SCORE = eval("(" + rawCues + ")");
    var A = SCORE.anchors || {};
    function anc(k, fallback) { return (A[k] !== undefined) ? A[k] : fallback; }

    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || SCORE.fps || 30;
    var DUR = P.duration || SCORE.duration || 236.37;
    var OUT_NAME   = P.name || "MV_NEON_V8";
    var AI_DIR     = P.ai_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_full_ai";
    var FILTER_DIR = P.filter_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v5";
    var LL_DIR     = P.light_leaks_dir || "C:/AI model/autopilot/work/mv/neon/light_leaks/Clipabay Free Light Leaks";

    // Curated High-Resolution Assets (2304x2304 HQ Jacket Plate + 3072x1728 Curated Scenes)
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
    var ftHud      = MV.importFile(FILTER_DIR + "/filter_editorial_hud.png");

    // Real Photographic Optical Light Leaks
    var ftLL_Mag   = MV.importFile(LL_DIR + "/Light Leak 04 - Magenta Drift.mp4");
    var ftLL_Teal  = MV.importFile(LL_DIR + "/Light Leak 06 - Teal Glow.mp4");
    var ftLL_Flash = MV.importFile(LL_DIR + "/Light Leak 07 - Flash Pass.mp4");
    var ftLL_Rose  = MV.importFile(LL_DIR + "/Light Leak 09 - Rose Bloom.mp4");
    var ftLL_Vio   = MV.importFile(LL_DIR + "/Light Leak 10 - Violet Wave.mp4");
    var ftLL_Dbl   = MV.importFile(LL_DIR + "/Light Leak 11 - Double Leak.mp4");

    var AI_FT = {};
    function aiFt(id) {
        if (!AI_FT[id]) AI_FT[id] = MV.importFile(AI_DIR + "/" + id + ".ai");
        return AI_FT[id];
    }

    var C_OBS = MV.hex("#05050A");
    var C_WHT = MV.hex("#F3F2EE");
    var C_INK = MV.hex("#0E0E14");
    var C_SIL = MV.hex("#ECECF4");
    var C_CYN = MV.hex("#00DCFF");
    var C_MAG = MV.hex("#FF1E78");
    var C_RED = MV.hex("#C80D3A");
    var C_BLU = MV.hex("#0042E8");

    // ----------------------------------------------------------------- 2. Helpers (Zero Jitter, Frame-Exact)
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

    function worldThemeAt(t) {
        var ws = SCORE.worlds || [];
        for (var i = 0; i < ws.length; i++) {
            if (ws[i].tIn - 1e-4 <= t && t < ws[i].tOut - 1e-4) return ws[i].theme || "dark";
        }
        return "dark";
    }

    function addShapeRect(comp, name, tIn, tOut, cx, cy, rw, rh, strokeCol, strokeW, fillCol, fillOp) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(tIn));
        L.outPoint = Math.min(DUR, snapF(tOut));
        var grp = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var vg = grp.property("ADBE Vectors Group");
        var rc = vg.addProperty("ADBE Vector Shape - Rect");
        rc.property("ADBE Vector Rect Size").setValue([rw, rh]);
        if (strokeCol) {
            var st = vg.addProperty("ADBE Vector Graphic - Stroke");
            st.property("ADBE Vector Stroke Color").setValue(strokeCol);
            st.property("ADBE Vector Stroke Width").setValue(strokeW || 1.5);
        }
        if (fillCol) {
            var fl = vg.addProperty("ADBE Vector Graphic - Fill");
            fl.property("ADBE Vector Fill Color").setValue(fillCol);
            fl.property("ADBE Vector Fill Opacity").setValue(fillOp !== undefined ? fillOp : 100);
        }
        MV.tr(L, "position").setValue([cx, cy]);
        return {L: L, vg: vg, grp: grp};
    }

    function addShapeLine(comp, name, tIn, tOut, pts, strokeCol, strokeW, closed) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(tIn));
        L.outPoint = Math.min(DUR, snapF(tOut));
        var grp = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var vg = grp.property("ADBE Vectors Group");
        var pt = vg.addProperty("ADBE Vector Shape - Group");
        var sp = new Shape();
        sp.vertices = pts;
        sp.closed = !!closed;
        pt.property("ADBE Vector Shape").setValue(sp);
        var st = vg.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(strokeCol);
        st.property("ADBE Vector Stroke Width").setValue(strokeW || 1.5);
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        return {L: L, vg: vg, grp: grp};
    }

    function addShapeCircle(comp, name, tIn, tOut, cx, cy, diam, strokeCol, strokeW, dashLen, gapLen) {
        var L = comp.layers.addShape();
        L.name = name;
        L.inPoint = Math.max(0, snapF(tIn));
        L.outPoint = Math.min(DUR, snapF(tOut));
        var grp = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var vg = grp.property("ADBE Vectors Group");
        var el = vg.addProperty("ADBE Vector Shape - Ellipse");
        el.property("ADBE Vector Ellipse Size").setValue([diam, diam]);
        var st = vg.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(strokeCol);
        st.property("ADBE Vector Stroke Width").setValue(strokeW || 1.2);
        if (dashLen) {
            try {
                var ds = st.property("ADBE Vector Stroke Dashes");
                ds.addProperty("ADBE Vector Stroke Dash 1").setValue(dashLen);
                ds.addProperty("ADBE Vector Stroke Gap 1").setValue(gapLen || dashLen);
            } catch (eDash) {}
        }
        MV.tr(L, "position").setValue([cx, cy]);
        return {L: L, vg: vg, grp: grp, el: el};
    }

    function neonLeakTint(L, ft) {
        if (P.leak_tint === false) return;
        var col = null;
        if (ft === ftLL_Rose) col = P.leak_rose_col || "#FF2A8C";
        else if (ft === ftLL_Dbl) col = P.leak_dbl_col || "#8A4DFF";
        if (!col) return;
        MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(col), "ADBE Tint-0003": 100});
    }

    function addLightLeak(comp, ft, tIn, tOut, opacity, flipX, name) {
        var durFt = ft.duration || 4.0;
        var cur = tIn;
        while (cur < tOut - 0.01) {
            var seg = Math.min(durFt, tOut - cur);
            var L = comp.layers.add(ft);
            L.name = (name || "LL") + "_" + Math.round(cur * 10);
            L.audioEnabled = false;
            L.startTime = cur;
            L.inPoint = Math.max(0, snapF(cur));
            L.outPoint = Math.min(DUR, snapF(cur + seg + 0.02));
            L.blendingMode = BlendingMode.SCREEN;
            var s = Math.max(W / ft.width, H / ft.height) * 106;
            MV.tr(L, "scale").setValue([flipX ? -s : s, s]);
            MV.tr(L, "position").setValue([W / 2, H / 2]);
            MV.tr(L, "opacity").setValue(opacity || 46);
            neonLeakTint(L, ft);
            cur += seg;
        }
    }

    // Helper: Masked Panel Footage (for Multi-Panel Split-Screens — razor 1.5px vector borders!)
    function addMaskedPanel(comp, ft, tIn, tOut, x0, y0, pw, ph, opts) {
        opts = opts || {};
        var t0 = Math.max(0, snapF(tIn)), t1 = Math.min(DUR, snapF(tOut));
        var L = comp.layers.add(ft);
        L.name = opts.name || ("Panel_" + Math.round(t0 * 10));
        L.inPoint = t0; L.outPoint = t1;
        var sFit = Math.max(pw / ft.width, ph / ft.height) * (opts.zoom || 1.06) * 100;
        var sx = opts.flipX ? -sFit : sFit;
        var cx = x0 + pw / 2, cy = y0 + ph / 2;
        var p0 = [cx + (opts.dx0 || 0), cy + (opts.dy0 || 0)];
        var p1 = [cx + (opts.dx1 || 0), cy + (opts.dy1 || 0)];
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1]], "linear");
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, sFit]], [t1, [sx * 1.04, sFit * 1.04]]], "linear");
        MV.tr(L, "opacity").setValue(opts.op || 78);

        if (opts.edgeCol) {
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#04040A"), "ADBE Tint-0002": MV.hex(opts.edgeCol), "ADBE Tint-0003": 100});
        } else if (opts.tintCol) {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#06040C"), "ADBE Tint-0002": MV.hex(opts.tintCol), "ADBE Tint-0003": opts.tintAmt || 86});
        } else if (opts.mono) {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#05050A"), "ADBE Tint-0002": MV.hex("#E4E2F0"), "ADBE Tint-0003": 96});
            MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 4, "ADBE Brightness & Contrast 2-0002": 48});
        }

        var mSol = MV.solid(comp, [1, 1, 1], L.name + "_Matte", Math.round(pw), Math.round(ph));
        mSol.inPoint = t0; mSol.outPoint = t1;
        MV.tr(mSol, "position").setValue([cx, cy]);
        if (opts.wipe === "v") {
            safeKeys(MV.tr(mSol, "scale"), [[t0, [100, 0]], [t0 + 4 / FPS, [100, 100]]], "out");
        } else if (opts.wipe === "h") {
            safeKeys(MV.tr(mSol, "scale"), [[t0, [0, 100]], [t0 + 4 / FPS, [100, 100]]], "out");
        }
        MV.matte(L, mSol, "alpha");
        return L;
    }

    // =================================================================
    // COMP 1: MV_World (Data-Driven from SCORE.worlds + Razor 2.3K Jacket + Multi-Panel Splits + Dark Contrast Scrim!)
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_OBS);
    MV.solid(compWorld, C_OBS, "Base_Obsidian");

    function addJacketPlate(tIn, tOut, mode, o) {
        o = o || {};
        var t0 = Math.max(0, snapF(tIn)), t1 = Math.min(DUR, snapF(tOut));
        var L = compWorld.layers.add(ftJacketBG);
        L.name = "JacketHQ_" + mode + "_" + Math.round(t0 * 10);
        L.inPoint = t0; L.outPoint = t1;

        // 2304x2304 razor plate -> ZERO muddy Gaussian blur! Silky crane pan only.
        var mult = 1.05;
        var p0 = [W / 2, H / 2 + 40], p1 = [W / 2, H / 2 - 45];
        if (mode === "jacket_moon") {
            mult = 1.06;
            p0 = [W / 2 - 25, 985];
            p1 = [W / 2 - 65, 925];
        } else if (mode === "jacket_drop") {
            mult = 1.08;
            p0 = [W / 2, 955];
            p1 = [W / 2, 165];
        } else if (mode === "jacket_alley" || mode === "jacket_red" || mode === "jacket_blue" || mode === "jacket_ht") {
            mult = 1.05;
            p0 = [W / 2, H / 2 + 50];
            p1 = [W / 2, H / 2 - 45];
        }
        var sBase = (W / ftJacketBG.width) * mult * 100;
        var sx = o.flipX ? -sBase : sBase;
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, sBase]], [t1, [sx * 1.035, sBase * 1.035]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1]], "linear");

        var op = Math.min(100, (o.op || 68) + 32);   // v8: full-strength picture, contrast comes from plates under words
        if (mode !== "jacket_ht") MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": -4, "ADBE Brightness & Contrast 2-0002": 16});
        if (o.fadeIn) {
            safeKeys(MV.tr(L, "opacity"), [[t0, 0], [Math.min(t1, t0 + o.fadeIn), op]], "out");
        } else if (o.fadeOut) {
            safeKeys(MV.tr(L, "opacity"), [[Math.max(t0, t1 - o.fadeOut), op], [t1, 0]], "out");
        } else {
            MV.tr(L, "opacity").setValue(op);
        }

        if (mode === "jacket_red") {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0C0206"), "ADBE Tint-0002": C_RED, "ADBE Tint-0003": 92});
        } else if (mode === "jacket_blue") {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#020614"), "ADBE Tint-0002": C_BLU, "ADBE Tint-0003": 90});
        } else if (mode === "jacket_ht") {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#05050A"), "ADBE Tint-0002": MV.hex("#DFDCEB"), "ADBE Tint-0003": 98});
            MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 6, "ADBE Brightness & Contrast 2-0002": 52});
            var ht = compWorld.layers.add(ftHalftone);
            ht.inPoint = t0; ht.outPoint = t1;
            ht.blendingMode = BlendingMode.MULTIPLY;
            MV.tr(ht, "opacity").setValue(88);
        }
        return L;
    }

    function addOffWhite(tIn, tOut) {
        var t0 = Math.max(0, snapF(tIn)), t1 = Math.min(DUR, snapF(tOut));
        var bg = MV.solid(compWorld, C_WHT, "OffWhite_" + Math.round(t0 * 10));
        bg.inPoint = t0; bg.outPoint = t1;
        var ht = compWorld.layers.add(ftHalftone);
        ht.inPoint = t0; ht.outPoint = t1;
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(11);
    }

    function addHalftoneWorld(ft, tIn, tOut, withHud, bgOp, isVideo) {
        var t0 = Math.max(0, snapF(tIn)), t1 = Math.min(DUR, snapF(tOut));
        var L = compWorld.layers.add(ft);
        L.name = "HT_BG_" + Math.round(t0 * 10);
        if (isVideo) { L.audioEnabled = false; L.startTime = t0 - ((t0 % 28) * 0.45); }
        L.inPoint = t0; L.outPoint = t1;
        var s = Math.max(W / ft.width, H / ft.height) * 104;
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        if (!isVideo) {
            safeKeys(MV.tr(L, "scale"), [[t0, [s, s]], [t1, [s * 1.05, s * 1.05]]], "linear");
        } else {
            MV.tr(L, "scale").setValue([s, s]);
        }
        MV.tr(L, "opacity").setValue(Math.min(100, (bgOp || 66) + 18));
        MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#040408"), "ADBE Tint-0002": MV.hex("#DFDCEB"), "ADBE Tint-0003": 98});
        MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 8, "ADBE Brightness & Contrast 2-0002": 56});
        var ht = compWorld.layers.add(ftHalftone);
        ht.inPoint = t0; ht.outPoint = t1;
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(90);
        if (withHud) {
            var hd = compWorld.layers.add(ftHud);
            hd.inPoint = t0; hd.outPoint = t1;
            MV.tr(hd, "opacity").setValue(64);
        }
    }

    function addCrispScene(ft, tIn, tOut, op, p0, p1) {
        var t0 = Math.max(0, snapF(tIn)), t1 = Math.min(DUR, snapF(tOut));
        var L = compWorld.layers.add(ft);
        L.name = "Scene_" + Math.round(t0 * 10);
        L.inPoint = t0; L.outPoint = t1;
        var s = Math.max(W / ft.width, H / ft.height) * 105;
        safeKeys(MV.tr(L, "scale"), [[t0, [s, s]], [t1, [s * 1.045, s * 1.045]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, p0 || [W / 2, H / 2 + 12]], [t1, p1 || [W / 2, H / 2 - 14]]], "linear");
        MV.tr(L, "opacity").setValue(Math.min(100, (op || 72) + 24));
        return L;
    }

    // Build ALL 91 World Spans directly from SCORE.worlds -> 100% locked to MMS_FA & Contrast Gate!
    var WS = SCORE.worlds || [];
    for (var wi = 0; wi < WS.length; wi++) {
        var w = WS[wi];
        var md = w.mode;
        if (md === "obsidian") {
            // Base obsidian already underneath!
        } else if (md === "offwhite") {
            addOffWhite(w.tIn, w.tOut);
        } else if (md === "jacket_moon" || md === "jacket_alley" || md === "jacket_red" || md === "jacket_blue" || md === "jacket_ht" || md === "jacket_drop") {
            addJacketPlate(w.tIn, w.tOut, md, w);
        } else if (md === "ht_e16a") {
            addHalftoneWorld(ftE16a, w.tIn, w.tOut, !!w.hud, w.op || 66, false);
        } else if (md === "ht_alley") {
            addHalftoneWorld(ftAlley, w.tIn, w.tOut, !!w.hud, w.op || 70, true);
        } else if (md === "rooftop_e12a") {
            addCrispScene(ftE12a, w.tIn, w.tOut, w.op || 76, [W / 2, H / 2 + 18], [W / 2, H / 2 - 16]);
        } else if (md === "boot_splash") {
            addCrispScene(ftE03a, w.tIn, w.tOut, w.op || 84, [W / 2, H / 2 + 10], [W / 2, H / 2 - 10]);
        } else if (md === "panel_v1_boot") {
            // VERSE 1 OPENING: 2-Panel Asymmetric Cinema Split (Left 58% Boot Splash + Right 42% 2.3K Jacket Alley!)
            addMaskedPanel(compWorld, ftE03a, w.tIn, w.tOut, 0, 96, 1110, 888, {name: "V1_SplitL_Boot", op: 74, dx0: -18, dx1: 18, wipe: "v"});
            addMaskedPanel(compWorld, ftJacketBG, w.tIn, w.tOut, 1114, 96, 806, 888, {name: "V1_SplitR_Jacket", op: 74, dy0: 35, dy1: -35, wipe: "v"});
            var divV1 = addShapeLine(compWorld, "V1_SplitDivider", w.tIn, w.tOut, [[152, -444], [152, 444]], C_CYN, 1.8, false);
            var trV1 = divV1.vg.addProperty("ADBE Vector Filter - Trim");
            safeKeys(trV1.property("ADBE Vector Trim End"), [[w.tIn, 0], [w.tIn + 5 / FPS, 100]], "out");
            MV.fx(divV1.L, "ADBE Glo2", {"ADBE Glo2-0002": 120, "ADBE Glo2-0003": 18, "ADBE Glo2-0004": 0.9});
        }
    }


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

    // --- MULTI-PANEL CINEMA SPLITS FOR NON-CHORUS LUXURY & BASS! DROP! SHOWSTOPPER ---
    // A. Verse 1 Middle (v1_kirei .. v1_konya): 3-Strip Horizontal Cinema Triptych!
    (function addV1Triptych() {
        var t0 = anc("v1_kirei", 34.615), t1 = anc("v1_konya", 36.557);
        var strips = [
            {ft: ftE01a, y: 120, h: 266, dx0: -25, dx1: 25, op: 64},
            {ft: ftJacketBG, y: 406, h: 268, dx0: 25, dx1: -25, op: 62},
            {ft: ftE03a, y: 694, h: 266, dx0: -20, dx1: 20, op: 60}
        ];
        for (var i = 0; i < strips.length; i++) {
            var st = strips[i];
            addMaskedPanel(compWorld, st.ft, t0, t1, 0, st.y, W, st.h, {name: "V1_Strip_" + i, op: st.op, dx0: st.dx0, dx1: st.dx1, wipe: "h"});
        }
        var ln1 = addShapeLine(compWorld, "V1_StripRule1", t0, t1, [[-960, -144], [960, -144]], C_SIL, 1.4, false);
        var ln2 = addShapeLine(compWorld, "V1_StripRule2", t0, t1, [[-960, 144], [960, 144]], C_SIL, 1.4, false);
        MV.tr(ln1.L, "opacity").setValue(58); MV.tr(ln2.L, "opacity").setValue(58);
    })();

    // B. Rap Middle (r_noway .. r_oneshot): 3-Column Vertical Triptych with Bar-Locked Highlights!
    (function addRapTriptych() {
        var t0 = anc("r_noway", 104.610), t1 = anc("r_oneshot", 108.115);
        var cw = 636;
        var cols = [
            {ft: ftE01a, x: 0, op: 68, mono: false},
            {ft: ftE16a, x: 642, op: 72, mono: true},
            {ft: ftE03a, x: 1284, op: 68, mono: false}
        ];
        for (var i = 0; i < cols.length; i++) {
            var c = cols[i];
            addMaskedPanel(compWorld, c.ft, t0, t1, c.x, 96, cw, 888, {name: "Rap_Col_" + i, op: c.op, mono: c.mono, dy0: (i % 2 === 0 ? -24 : 24), dy1: (i % 2 === 0 ? 24 : -24), wipe: "v"});
        }
        var d1 = addShapeLine(compWorld, "Rap_Div1", t0, t1, [[-321, -444], [-321, 444]], C_MAG, 1.8, false);
        var d2 = addShapeLine(compWorld, "Rap_Div2", t0, t1, [[321, -444], [321, 444]], C_CYN, 1.8, false);
        MV.fx(d1.L, "ADBE Glo2", {"ADBE Glo2-0002": 120, "ADBE Glo2-0003": 14, "ADBE Glo2-0004": 0.8});
        MV.fx(d2.L, "ADBE Glo2", {"ADBE Glo2-0002": 120, "ADBE Glo2-0003": 14, "ADBE Glo2-0004": 0.8});
    })();

    // C. BASS! DROP! DROP A (148.49 .. 151.35): 4-PANEL BEAT-LOCKED STROBE QUAD-COLLAGE (6 EXACT KICKS!)
    if (P.v7_db_panels) (function addBassDropQuad() {
        var t0 = 148.49, t1 = 151.35;
        var dbK = [];
        var allDb = SCORE.db_kicks || [];
        for (var k = 0; k < allDb.length; k++) {
            if (allDb[k] >= t0 - 0.05 && allDb[k] < t1) dbK.push(allDb[k]);
        }
        var quads = [
            {ft: ftE01a,     x: 0,   y: 96,  w: 958, h: 442, name: "DB_Q0_Eyes",   tintCol: null},
            {ft: ftJacketBG, x: 962, y: 96,  w: 958, h: 442, name: "DB_Q1_Jacket", tintCol: null},
            {ft: ftE03a,     x: 0,   y: 542, w: 958, h: 442, name: "DB_Q2_Boot",   tintCol: null},
            {ft: ftJsna,     x: 962, y: 542, w: 958, h: 442, name: "DB_Q3_MagSil", edgeCol: "#FF1E78", zoom: 1.55, dy0: 360, dy1: 330}
        ];
        for (var q = 0; q < quads.length; q++) {
            var qd = quads[q];
            var ql = addMaskedPanel(compWorld, qd.ft, t0, t1, qd.x, qd.y, qd.w, qd.h, {
                name: qd.name, op: 82, edgeCol: qd.edgeCol, zoom: qd.zoom || 1.08,
                dx0: (q % 2 === 0 ? -20 : 20), dx1: (q % 2 === 0 ? 20 : -20),
                dy0: qd.dy0 || 0, dy1: qd.dy1 || 0
            });
            // Pulse each quadrant cleanly in alternating beat-locked cadence across all 6 kicks!
            var ok = [[t0, 88]];
            for (var ki = 0; ki < dbK.length; ki++) {
                var kt = dbK[ki];
                var hot = ((ki + q) % 2 === 0);
                ok.push([kt, hot ? 94 : 38]);
                ok.push([Math.min(t1, kt + 4 / FPS), hot ? 68 : 48]);
            }
            ok.push([t1, 60]);
            safeKeys(MV.tr(ql, "opacity"), ok, "out");
        }
        // Razor 2px glowing crosshairs dividing the 4 panels!
        var chH = addShapeLine(compWorld, "DB_QuadH", t0, t1, [[-960, 0], [960, 0]], C_CYN, 2.0, false);
        var chV = addShapeLine(compWorld, "DB_QuadV", t0, t1, [[0, -444], [0, 444]], C_CYN, 2.0, false);
        MV.fx(chH.L, "ADBE Glo2", {"ADBE Glo2-0002": 110, "ADBE Glo2-0003": 18, "ADBE Glo2-0004": 1.0});
        MV.fx(chV.L, "ADBE Glo2", {"ADBE Glo2-0002": 110, "ADBE Glo2-0003": 18, "ADBE Glo2-0004": 1.0});
    })();

    // D. BASS! DROP! DROP C (154.90 .. 158.60): 3-COLUMN KINETIC TRIPTYCH FLASHING ON ALL 6 KICKS!
    if (P.v7_db_panels) (function addBassDropTriptych() {
        var t0 = 154.90, t1 = 158.60;
        var dbK = [];
        var allDb = SCORE.db_kicks || [];
        for (var k = 0; k < allDb.length; k++) {
            if (allDb[k] >= t0 - 0.05 && allDb[k] < t1) dbK.push(allDb[k]);
        }
        var cols = [
            {ft: ftE16a, x: 0,    w: 636, name: "DBC_0_Alley", mono: true},
            {ft: ftJsna, x: 642,  w: 636, name: "DBC_1_CynSil", edgeCol: "#00DCFF", zoom: 1.85, dy0: 520, dy1: 480},
            {ft: ftE01a, x: 1284, w: 636, name: "DBC_2_Eyes",  tintCol: "#FF1E78", tintAmt: 55}
        ];
        for (var c = 0; c < cols.length; c++) {
            var cd = cols[c];
            var cl = addMaskedPanel(compWorld, cd.ft, t0, t1, cd.x, 96, cd.w, 888, {
                name: cd.name, op: 82, mono: cd.mono, edgeCol: cd.edgeCol, tintCol: cd.tintCol, tintAmt: cd.tintAmt,
                zoom: cd.zoom || 1.08, dy0: cd.dy0 || (c === 1 ? 480 : -24), dy1: cd.dy1 || (c === 1 ? 450 : 24)
            });
            var ok = [[t0, 84]];
            for (var ki = 0; ki < dbK.length; ki++) {
                var kt = dbK[ki];
                var hot = ((ki % 3) === c);
                ok.push([kt, hot ? 96 : 36]);
                ok.push([Math.min(t1, kt + 4 / FPS), hot ? 70 : 48]);
            }
            ok.push([t1, 60]);
            safeKeys(MV.tr(cl, "opacity"), ok, "out");
        }
        var dv1 = addShapeLine(compWorld, "DBC_Div1", t0, t1, [[-321, -444], [-321, 444]], C_SIL, 1.8, false);
        var dv2 = addShapeLine(compWorld, "DBC_Div2", t0, t1, [[321, -444], [321, 444]], C_SIL, 1.8, false);
        MV.tr(dv1.L, "opacity").setValue(74); MV.tr(dv2.L, "opacity").setValue(74);
    })();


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

    // --- AUTOMATIC DARK CINEMA VIGNETTE SCRIM (GUARANTEES >7:1 TEXT CONTRAST OVER BRIGHT JACKET NEON ZONES!) ---
    // Active ONLY on dark worlds (0% on Off-White paper!)
    (function addDarkContrastScrim() {
        var scrim = MV.solid(compWorld, C_OBS, "World_ContrastScrim");
        var sk = [[0, 32]];
        for (var i = 0; i < WS.length; i++) {
            var w = WS[i];
            var val = 0;
            if (w.theme === "dark") {
                if (w.mode === "obsidian") val = 0;
                else if (w.mode === "jacket_moon" || w.mode === "rooftop_e12a") val = 28;
                else if (w.mode === "jacket_red" || w.mode === "jacket_blue") val = 26;
                else val = 38; // Crisp obsidian scrim over bright jacket neon & multi-panels!
            }
            var t0 = snapF(w.tIn);
            if (t0 > 0) sk.push([t0 - 1 / FPS, sk[sk.length - 1][1]]);
            sk.push([t0, val]);
        }
        sk.push([DUR, 30]);
        safeKeys(MV.tr(scrim, "opacity"), sk, "linear");
    })();

    // Curated Real Photographic Optical Light Leaks ONLY on Dark Spans (ZERO on Off-White!)
    var leakPlan = [
        [ftLL_Teal,  0.00,                anc("i_lights_off", 8.886), 42, false],
        [ftLL_Vio,   anc("i_canyou",10.7),anc("v1_gozen", 23.74),     44, true],
        [ftLL_Mag,   anc("v1_dareka",27.2),anc("v1_akaku", 31.09),    42, false],
        [ftLL_Vio,   anc("pc_tick", 38.86),anc("pc1_shinzo", 46.09),  46, false],
        [ftLL_Teal,  anc("s2_motto_only",49.1),anc("c1_neon", 52.50), 50, true],
        [ftLL_Vio,   anc("c1_neon", 52.50),anc("c1_karada", 55.96),   48, false],
        [ftLL_Rose,  anc("c1_kowa", 61.43),anc("c1_dare", 63.27),     56, true],
        [ftLL_Teal,  anc("c1_dare", 63.27),anc("d1_m1", 68.52),       42, false],
        [ftLL_Dbl,   anc("d1_m1", 68.52),  anc("d1_m2", 68.86),       64, false],
        [ftLL_Vio,   anc("d1_we", 73.57),  anc("d2_m1", 75.84),       50, false],
        [ftLL_Mag,   anc("d2_m1", 75.84),  anc("d2_m2", 76.18),       62, true],
        [ftLL_Dbl,   anc("d2_h4", 79.99),  anc("d2_h5", 80.43),       64, false],
        [ftLL_Rose,  anc("v2_chika",86.34),anc("v2_aimai", 90.05),    46, false],
        [ftLL_Teal,  anc("v2_hoshii",93.55),anc("r_click1", 97.30),   44, true],
        [ftLL_Mag,   anc("r_oneshot",108.1),anc("pc2_tick", 111.90),  50, false],
        [ftLL_Vio,   anc("pc2_risei",119.2),anc("c2_neon", 125.60),   50, true],
        [ftLL_Rose,  anc("c2_kowa", 134.51),anc("c2_dare", 136.35),   54, false],
        [ftLL_Dbl,   148.49,               151.35,                    56, false],
        [ftLL_Dbl,   158.60,               162.84,                    68, true],
        [ftLL_Rose,  anc("br_hikari",169.4),anc("br_wakeup", 176.99), 44, false],
        [ftLL_Vio,   anc("br_wakeup",176.9),anc("fc_neon", 191.32),   44, true],
        [ftLL_Mag,   anc("fc_neon", 191.32),anc("fc_genkai", 194.76), 52, false],
        [ftLL_Dbl,   anc("fc_neon2",209.59),213.40,                   60, false],
        [ftLL_Rose,  anc("fc_tonight2",219.2),anc("o_lights_off",221.9), 58, false],
        [ftLL_Teal,  anc("o_canyou",224.38),236.00,                   40, true]
    ];
    for (var li = 0; li < leakPlan.length; li++) {
        var lp = leakPlan[li];
        if (lp[2] > lp[1] + 0.05) addLightLeak(compWorld, lp[0], lp[1], lp[2], lp[3], lp[4], "LL_" + li);
    }

    // Subtle film grain over world (ZERO jitter!)
    var grainL = MV.solid(compWorld, [1, 1, 1], "World_FilmGrain");
    grainL.adjustmentLayer = true;
    MV.fx(grainL, "ADBE Noise2", {"ADBE Noise2-0001": 2.2, "ADBE Noise2-0002": 0});

    // Crisp 2-frame white flash ONLY on Light<->Dark inversions & Rap Shutter Clicks!
    var flashTimes = [
        anc("c1_add2", 60.37), anc("d1_m2", 68.86), anc("d1_h3", 72.67), anc("d2_m2", 76.18),
        anc("d2_h2", 79.07), anc("d2_h5", 80.43), anc("v2_amai", 82.74),
        anc("r_click1", 97.30), anc("r_click2", 97.52), anc("r_flash", 97.72), anc("r_mood", 101.89),
        anc("c2_add2", 133.47), anc("c2_dare", 136.35),
        anc("db_drop", 147.96), 152.15,
        anc("fc_add2", 199.15), anc("fc_yoake", 202.07), 213.40
    ];
    var flashL = MV.solid(compWorld, [1, 1, 1], "World_Flash");
    flashL.blendingMode = BlendingMode.ADD;
    var fKeys = [[0, 0]];
    for (var fi = 0; fi < flashTimes.length; fi++) {
        var ftm = snapF(flashTimes[fi]);
        var isShutter = (ftm >= anc("r_click1", 97.3) - 0.05 && ftm <= anc("r_flash", 97.72) + 0.05);
        fKeys.push([ftm - 1 / FPS, 0]);
        fKeys.push([ftm, isShutter ? 92 : 50]);
        fKeys.push([ftm + 2 / FPS, 0]);
    }
    safeKeys(MV.tr(flashL, "opacity"), fKeys, "linear");


    // =================================================================
    // COMP 2: MV_Kinetic3D (Zero-Jitter Cinema Camera + 3D Vector Tunnel + Celestial/Shockwave Rings + Frame-Synced Portraits + 189 Native .ai Vectors!)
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
    var camZoom = mainCam.property("ADBE Camera Options Group").property("ADBE Camera Zoom");
    MV.tr(mainCam, "position").setValue([W / 2, H / 2, -1777.78]);
    mainCam.parent = camRot;
    // ZERO wiggle() on camPos! Pure composed cinema gimbal glide!

    // Selective sub-bass kick punches ONLY on peak climaxes (Drops + Bass! Drop! + Final Chorus)
    var zKeys = [[0.00, 1777.78]];
    var pkList = SCORE.peak_kicks || [];
    for (var ki = 0; ki < pkList.length; ki++) {
        var kt = snapF(pkList[ki][0]), kamp = Math.min(240, pkList[ki][1]);
        zKeys.push([kt - 1 / FPS, 1777.78]);
        zKeys.push([kt,           1777.78 + kamp]);
        zKeys.push([kt + 4 / FPS, 1777.78]);
    }
    zKeys.push([DUR, 1777.78]);
    safeKeys(camZoom, zKeys, "out");

    // Composed multi-section cinema crane glides aligned to exact MMS_FA section cuts!
    safeKeys(MV.tr(camPos, "position"), [
        [0.00,                    [960, 540, -70]], [anc("v1_gozen", 23.74) - 1/FPS, [960, 540, 35]],
        [anc("v1_gozen", 23.74),  [952, 540, -25]], [anc("pc_tick", 38.86) - 1/FPS,  [968, 540, 40]],
        [anc("pc_tick", 38.86),   [960, 540, -45]], [anc("c1_neon", 52.50) - 1/FPS,  [960, 540, 65]],
        [anc("c1_neon", 52.50),   [960, 540, -70]], [anc("c1_karada", 55.96) - 1/FPS,[960, 540, 35]],
        [anc("c1_karada", 55.96), [960, 540, -30]], [anc("c1_kake", 57.09),          [960, 540, 15]], [anc("c1_kake", 57.09) + 4/FPS, [960, 540, 105]], [anc("c1_elec", 58.75) - 1/FPS, [960, 540, 140]],
        [anc("c1_elec", 58.75),   [960, 540, -20]], [anc("d1_m1", 68.52) - 1/FPS,    [960, 540, 45]],
        [anc("d1_m1", 68.52),     [960, 540, -65]], [anc("d2_motto", 78.09) - 1/FPS, [960, 540, 70]],
        [anc("d2_motto", 78.09),  [960, 540, -10]], [anc("d2_h1", 78.59) - 1/FPS,    [960, 540, 10]],
        [anc("d2_h1", 78.59),     [960, 540, -75]], [anc("v2_amai", 82.74) - 1/FPS,  [960, 540, 55]],
        [anc("v2_amai", 82.74),   [968, 540, -25]], [anc("r_click1", 97.30) - 1/FPS, [952, 540, 35]],
        [anc("r_click1", 97.30),  [960, 540, -65]], [anc("pc2_tick", 111.90) - 1/FPS,[960, 540, 65]],
        [anc("pc2_tick", 111.90), [960, 540, -40]], [anc("c2_neon", 125.60) - 1/FPS, [960, 540, 75]],
        [anc("c2_neon", 125.60),  [960, 540, -65]], [anc("c2_karada",129.04) - 1/FPS,[960, 540, 35]],
        [anc("c2_karada",129.04), [960, 540, -30]], [anc("c2_kake", 130.16),         [960, 540, 15]], [anc("c2_kake", 130.16) + 4/FPS, [960, 540, 105]], [anc("c2_elec", 131.83) - 1/FPS, [960, 540, 140]],
        [anc("c2_elec", 131.83),  [960, 540, -20]], [144.00 - 1/FPS,                 [960, 540, 45]],
        [144.00,                  [960, 540, -90]], [162.84 - 1/FPS,                 [960, 540, 85]], // Bass! Drop! Forward surge!
        [162.84,                  [960, 544, -65]], [anc("fc_neon", 191.32) - 1/FPS, [960, 534, 45]], // Serene Moonlit Bridge!
        [anc("fc_neon", 191.32),  [960, 540, -80]], [anc("fc_genkai",194.76) - 1/FPS,[960, 540, 35]],
        [anc("fc_genkai",194.76), [960, 540, -30]], [anc("fc_tobi", 195.88),         [960, 540, 15]], [anc("fc_tobi", 195.88) + 4/FPS, [960, 540, 110]], [anc("fc_elec", 197.54) - 1/FPS, [960, 540, 145]],
        [anc("fc_elec", 197.54),  [960, 540, -25]], [anc("o_lights_on",220.74)-1/FPS,[960, 540, 80]],
        [anc("o_lights_on",220.74),[960, 540, -35]],[DUR,                            [960, 540, -110]]
    ], "out");

    // LINEAR interpolation on camRot with 3-point whip ramps -> ZERO Bezier overshoot!
    var c1K = anc("c1_kake", 57.086), c1E = anc("c1_elec", 58.748);
    var c2K = anc("c2_kake", 130.165), c2E = anc("c2_elec", 131.827);
    var fcK = anc("fc_tobi", 195.883), fcE = anc("fc_elec", 197.545);
    safeKeys(camRot.property("ADBE Transform Group").property("ADBE Rotate Z"), [
        [0.00, 0],
        // Chorus 1: -90 deg whip right on c1_kake!
        [c1K - 2/FPS, 0], [c1K, -64], [c1K + 2/FPS, -90], [c1E - 1/FPS, -90], [c1E, 0],
        // Drop 2 5x Higher precision tilts
        [anc("d2_h1", 78.59) - 1/FPS, 0], [anc("d2_h1", 78.59), -2.5], [anc("d2_h2", 79.07), 3], [anc("d2_h3", 79.55), -3.5], [anc("d2_h4", 79.99), 2.5], [anc("d2_h5", 80.43), 0],
        // Rap triad micro-tilts
        [anc("r_black", 100.96) - 1/FPS, 0], [anc("r_black", 100.96), -2], [anc("r_red", 101.20), 2], [anc("r_blue", 101.41), -2], [anc("r_mood", 101.89), 0],
        // Chorus 2: +90 deg OPPOSITE whip right on c2_kake!
        [c2K - 2/FPS, 0], [c2K, 64], [c2K + 2/FPS, 90], [c2E - 1/FPS, 90], [c2E, 0],
        // Final Chorus: -90 deg whip right on fc_tobi!
        [fcK - 2/FPS, 0], [fcK, -64], [fcK + 2/FPS, -90], [fcE - 1/FPS, -90], [fcE, 0],
        [DUR, 0]
    ], "linear");

    // --- LUXURY MG SYSTEM A: 3D VECTOR PERSPECTIVE TUNNEL (Razor 1.5px AE 3D Shape Frames — ZERO Blocky 3D!) ---
    function add3DVectorTunnel(tIn, tOut, speed, colHex, opMax, tag) {
        var t0 = Math.max(0, snapF(tIn)), t1 = Math.min(DUR, snapF(tOut));
        var nFrames = 7;
        var spanZ = 2100; // Z from +1700 to -400
        for (var i = 0; i < nFrames; i++) {
            var L = compK.layers.addShape();
            L.name = "Tun3D_" + tag + "_" + i;
            L.inPoint = t0; L.outPoint = t1;
            L.threeDLayer = true;
            L.blendingMode = BlendingMode.SCREEN;
            var grp = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var vg = grp.property("ADBE Vectors Group");
            var rc = vg.addProperty("ADBE Vector Shape - Rect");
            rc.property("ADBE Vector Rect Size").setValue([1580, 780]);
            var st = vg.addProperty("ADBE Vector Graphic - Stroke");
            var col = (i % 3 === 0) ? C_CYN : ((i % 3 === 1) ? C_MAG : MV.hex(colHex || "#EAEAF5"));
            st.property("ADBE Vector Stroke Color").setValue(col);
            st.property("ADBE Vector Stroke Width").setValue(1.8);
            MV.tr(L, "position").setValue([W / 2, H / 2, 0]);
            var phase = (i / nFrames) * spanZ;
            MV.expr(MV.tr(L, "position"), "var z = 1700 - (((time - " + t0 + ") * " + speed + " + " + phase + ") % " + spanZ + "); [960, 540, z];");
            // Smooth depth fade: invisible at far end (+1700) and cleanly gone before hitting lens (-360)
            MV.expr(MV.tr(L, "opacity"), "var z = position[2]; var f1 = linear(z, 1700, 1100, 0, " + (opMax || 46) + "); var f2 = linear(z, -120, -380, " + (opMax || 46) + ", 0); Math.min(f1, f2);");
        }
    }
    // Deploy 3D Vector Tunnel on high-momentum surges (Intro build, PC1, Rap, PC2, Bass! Drop! Riser & Overdrive!)
    add3DVectorTunnel(anc("i_canyou", 10.71), anc("i_neonworld", 15.98), 420, "#EAEAF5", 34, "Intro");
    add3DVectorTunnel(anc("pc_tick", 38.86),  anc("s2_motto_only", 49.11), 540, "#00DCFF", 40, "PC1");
    add3DVectorTunnel(anc("r_rule", 102.57),  anc("r_oneshot", 108.11), 760, "#FF1E78", 44, "Rap");
    add3DVectorTunnel(anc("pc2_tick", 111.90),anc("c2_neon", 125.60),   680, "#00DCFF", 46, "PC2");
    add3DVectorTunnel(144.00,                 anc("db_bass", 147.54),   980, "#00DCFF", 58, "DB_Riser");
    add3DVectorTunnel(148.49,                 151.35,                   1180, "#FF1E78", 54, "DB_A");
    add3DVectorTunnel(153.52,                 154.90,                   1260, "#00DCFF", 58, "DB_B2");
    add3DVectorTunnel(158.60,                 162.84,                   1420, "#FF1E78", 64, "DB_D");

    // --- LUXURY MG SYSTEM B: CELESTIAL ORBITAL RINGS (Intro, Pre-Chorus, Bridge, Outro) ---
    function addCelestialOrbits(tIn, tOut, cx, cy, baseD, op, tag) {
        var t0 = Math.max(0, snapF(tIn)), t1 = Math.min(DUR, snapF(tOut));
        var r1 = addShapeCircle(compK, "Orb1_" + tag, t0, t1, cx, cy, baseD, C_SIL, 1.0, 0, 0);
        r1.L.threeDLayer = true; MV.tr(r1.L, "position").setValue([cx, cy, 40]);
        var tr1 = r1.vg.addProperty("ADBE Vector Filter - Trim");
        tr1.property("ADBE Vector Trim End").setValue(72);
        MV.expr(r1.L.property("ADBE Transform Group").property("ADBE Rotate Z"), "(time - " + t0 + ") * 6;");
        safeKeys(MV.tr(r1.L, "opacity"), [[t0, 0], [t0 + 6 / FPS, op], [Math.max(t0 + 7 / FPS, t1 - 5 / FPS), op], [t1, 0]], "linear");

        var r2 = addShapeCircle(compK, "Orb2_" + tag, t0, t1, cx, cy, baseD * 1.24, C_CYN, 1.1, 10, 16);
        r2.L.threeDLayer = true; MV.tr(r2.L, "position").setValue([cx, cy, 55]);
        MV.expr(r2.L.property("ADBE Transform Group").property("ADBE Rotate Z"), "-(time - " + t0 + ") * 9;");
        safeKeys(MV.tr(r2.L, "opacity"), [[t0, 0], [t0 + 6 / FPS, op * 0.85], [Math.max(t0 + 7 / FPS, t1 - 5 / FPS), op * 0.85], [t1, 0]], "linear");
    }
    addCelestialOrbits(0.00, anc("i_lights_off", 8.886), 960, 500, 560, 34, "Intro");
    addCelestialOrbits(anc("s2_motto_only", 49.11), anc("c1_neon", 52.50), 960, 540, 620, 38, "PC1");
    addCelestialOrbits(144.00, anc("db_bass", 147.54), 960, 540, 520, 56, "DB_Lock");
    addCelestialOrbits(162.84, anc("fc_neon", 191.32), 960, 520, 640, 32, "Bridge");
    addCelestialOrbits(anc("o_canyou", 224.38), 236.00, 960, 520, 600, 34, "Outro");

    // --- LUXURY MG SYSTEM C: KICK-LOCKED CONCENTRIC SHOCKWAVE RING EXPLOSIONS (ALL 24 BASS! DROP! KICKS + DROPS!) ---
    function addKickShockwave(tHit, isHeavy) {
        var t0 = snapF(tHit);
        var durR = isHeavy ? (10 / FPS) : (8 / FPS);
        var t1 = Math.min(DUR, t0 + durR);
        var th = worldThemeAt(t0 + 0.01);
        var col1 = (th === "light") ? C_INK : (isHeavy ? C_CYN : C_SIL);
        var col2 = (th === "light") ? C_RED : C_MAG;

        var ring1 = addShapeCircle(compK, "SW1_" + Math.round(t0 * 100), t0, t1, W / 2, H / 2, 100, col1, isHeavy ? 2.4 : 1.6, 0, 0);
        ring1.L.threeDLayer = true;
        MV.tr(ring1.L, "position").setValue([W / 2, H / 2, 20]);
        safeKeys(MV.tr(ring1.L, "scale"), [[t0, [140, 140, 100]], [t1, [isHeavy ? 1720 : 1280, isHeavy ? 1720 : 1280, 100]]], "out");
        safeKeys(MV.tr(ring1.L, "opacity"), [[t0, isHeavy ? 88 : 62], [t1, 0]], "out");

        if (isHeavy) {
            var ring2 = addShapeCircle(compK, "SW2_" + Math.round(t0 * 100), t0, t1, W / 2, H / 2, 100, col2, 1.5, 16, 12);
            ring2.L.threeDLayer = true;
            MV.tr(ring2.L, "position").setValue([W / 2, H / 2, 35]);
            safeKeys(MV.tr(ring2.L, "scale"), [[t0, [80, 80, 100]], [t1, [1320, 1320, 100]]], "out");
            safeKeys(MV.tr(ring2.L, "opacity"), [[t0, 74], [t1, 0]], "out");
        }
    }
    var dbKicks = SCORE.db_kicks || [];
    for (var di = 0; di < dbKicks.length; di++) addKickShockwave(dbKicks[di], true);
    // Also fire double blast right on BASS! and DROP!
    addKickShockwave(anc("db_bass", 147.54), true);
    addKickShockwave(anc("db_drop", 147.96), true);

    var drKicks = SCORE.drop_kicks || [];
    for (var dri = 0; dri < drKicks.length; dri += 2) addKickShockwave(drKicks[dri], false);

    // --- STRICTLY FRAME-SYNCHRONIZED LUXURY PORTRAITS (ZERO STAGGER, ZERO WIGGLE JITTER!) ---
    function addPortrait(ft, o) {
        // EXACT cut frame alignment (t0 = o.tIn, ZERO -2f stagger!)
        var t0 = Math.max(0, snapF(o.tIn));
        var tOut = Math.min(DUR, snapF(o.tOut));
        if (tOut <= t0 + 1 / FPS) return null;
        var s = (H * (o.hRatio || 3.0) / ft.height) * 100;
        var sx = o.flipX ? -s : s;

        if (o.ghostCol) {
            // Subtle luxury contour echo starting on the EXACT SAME FRAME t0 (no sloppy delayed pop-in!)
            var G = compK.layers.add(ft);
            G.name = (o.name || "P") + "_Contour";
            G.inPoint = t0; G.outPoint = tOut;
            G.threeDLayer = true; G.motionBlur = true;
            G.blendingMode = BlendingMode.SCREEN;
            MV.tr(G, "scale").setValue([sx, s, 100]);
            var gx = o.flipX ? -24 : 24;
            safeKeys(MV.tr(G, "position"), [
                [t0, [o.pos0[0] + gx * 1.4, o.pos0[1], o.pos0[2] + 32]],
                [t0 + 4 / FPS, [o.pos1[0] + gx, o.pos1[1], o.pos1[2] + 32]],
                [tOut, [(o.pos2 || o.pos1)[0] + gx * 0.7, (o.pos2 || o.pos1)[1], (o.pos2 || o.pos1)[2] + 32]]
            ], "out");
            MV.fx(G, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(G, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.ghostCol), "ADBE Tint-0003": 100});
            safeKeys(MV.tr(G, "opacity"), [[t0, 56], [t0 + 5 / FPS, 30], [tOut, 18]], "out");
        }

        var L = compK.layers.add(ft);
        L.name = o.name || "Portrait";
        L.inPoint = t0; L.outPoint = tOut;
        L.threeDLayer = true; L.motionBlur = true;
        // Silky composed Ken Burns zoom (1.00 -> 1.035) + smooth linear glide, ZERO wiggle jitter!
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, s, 100]], [tOut, [sx * 1.035, s * 1.035, 100]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t0 + 4 / FPS, o.pos1], [tOut, o.pos2 || o.pos1]], "out");
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.monoAmt) {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#06070D"), "ADBE Tint-0002": MV.hex("#E6ECF8"), "ADBE Tint-0003": o.monoAmt});
        }
        if (o.frontLeak) {
            var FL = compK.layers.add(o.frontLeak);
            FL.name = (o.name || "P") + "_LightWrap";
            FL.audioEnabled = false; FL.startTime = t0; FL.inPoint = t0; FL.outPoint = tOut;
            FL.blendingMode = BlendingMode.SCREEN;
            var flS = Math.max(W / o.frontLeak.width, H / o.frontLeak.height) * 106;
            MV.tr(FL, "scale").setValue([flS, flS]);
            MV.tr(FL, "position").setValue([W / 2, H / 2]);
            MV.tr(FL, "opacity").setValue(o.frontLeakOp || 20);
            neonLeakTint(FL, o.frontLeak);
        }
        return L;
    }

    function addLineArt(ft, o) {
        var t0 = Math.max(0, snapF(o.tIn)), tOut = Math.min(DUR, snapF(o.tOut));
        if (tOut <= t0 + 1 / FPS) return null;
        var L = compK.layers.add(ft);
        L.name = o.name || "LineArt";
        L.inPoint = t0; L.outPoint = tOut;
        L.threeDLayer = true; L.motionBlur = true;
        var s = (H * (o.hRatio || 3.20) / ft.height) * 100;
        var sx = o.flipX ? -s : s;
        safeKeys(MV.tr(L, "scale"), [[t0, [sx, s, 100]], [tOut, [sx * 1.03, s * 1.03, 100]]], "linear");
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t0 + 4 / FPS, o.pos1 || o.pos0], [tOut, o.pos2 || o.pos1 || o.pos0]], "out");
        if (o.mode === "ink") {
            L.blendingMode = BlendingMode.MULTIPLY;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 0, "ADBE Find Edges-0002": 0.0});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0A0A0E"), "ADBE Tint-0002": MV.hex("#FFFFFF"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 28);
        } else {
            L.blendingMode = BlendingMode.SCREEN;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.color || "#FF1E78"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 74);
        }
        return L;
    }

    function addEyeSlit(tIn, tOut, slitH) {
        var t0 = snapF(tIn), t1 = snapF(tOut);
        var eye = compK.layers.add(ftE01a);
        eye.name = "EyeSlit_" + Math.round(t0 * 10);
        eye.inPoint = t0; eye.outPoint = t1;
        eye.threeDLayer = true; eye.motionBlur = true;
        var sE = (W * 1.05 / ftE01a.width) * 100;
        safeKeys(MV.tr(eye, "scale"), [[t0, [sE, sE, 100]], [t1, [sE * 1.04, sE * 1.04, 100]]], "linear");
        safeKeys(MV.tr(eye, "position"), [[t0, [960, 540, 35]], [t1, [960, 540, -35]]], "linear");
        var mSlit = MV.solid(compK, [1, 1, 1], "SlitMatte_" + Math.round(t0 * 10), W, slitH || 315);
        mSlit.inPoint = t0; mSlit.outPoint = t1; mSlit.threeDLayer = true;
        MV.tr(mSlit, "position").setValue([960, 540, 35]);
        safeKeys(MV.tr(mSlit, "scale"), [[t0, [100, 0, 100]], [t0 + 4 / FPS, [100, 100, 100]]], "out");
        MV.matte(eye, mSlit, "alpha");
        // Razor 1.5px glowing frame lines on top & bottom of the Eye Slit!
        var halfH = (slitH || 315) / 2;
        var slT = addShapeLine(compK, "SlitTop_" + Math.round(t0 * 10), t0, t1, [[-960, -halfH], [960, -halfH]], C_CYN, 1.5, false);
        var slB = addShapeLine(compK, "SlitBot_" + Math.round(t0 * 10), t0, t1, [[-960, halfH], [960, halfH]], C_CYN, 1.5, false);
        MV.tr(slT.L, "opacity").setValue(68); MV.tr(slB.L, "opacity").setValue(68);
    }

    function addRails(id, tIn, tOut, op) {
        var xs = [68, W - 68];
        var ts = snapF(tIn), te = snapF(tOut); // EXACT SAME FRAME as portrait!
        for (var i = 0; i < 2; i++) {
            var ft = aiFt(id);
            var R = compK.layers.add(ft);
            R.name = "Rail_" + id + "_" + Math.round(ts * 10) + "_" + i;
            R.inPoint = ts; R.outPoint = te;
            R.collapseTransformation = true; R.threeDLayer = true;
            var sc = (740 / ft.height) * 100;
            MV.tr(R, "scale").setValue([sc, sc, 100]);
            MV.tr(R, "position").setValue([xs[i], H / 2, -20]);
            safeKeys(MV.tr(R, "opacity"), [[ts, 0], [ts + 3 / FPS, op || 46], [Math.max(ts + 4 / FPS, te - 2 / FPS), op || 46], [te, 0]], "linear");
        }
    }

    // --- PLACE FRAME-EXACT LUXURY PORTRAITS ACROSS ALL 12 SECTIONS (100% LOCKED TO SCORE.anchors!) ---
    // Intro
    addLineArt(ftJsna, {name: "Intro_NeonSil", mode: "neon", color: "#00DCFF", tIn: anc("i_neonworld", 15.98), tOut: 18.60, hRatio: 3.10, pos0: [960, 1890, 55], pos1: [960, 1855, 25], opacity: 64});
    // Verse 1
    addPortrait(ftJsna, {name: "V1_RulerFace", tIn: anc("v1_konya", 36.56), tOut: anc("pc_tick", 38.86), hRatio: 3.10, flipX: true, pos0: [510, 1885, 0], pos1: [565, 1875, 0], pos2: [590, 1860, -30], ghostCol: "#FF1E78", frontLeak: ftLL_Mag, frontLeakOp: 20});
    // Chorus 1
    addPortrait(ftJsna, {name: "C1_FaceRight", tIn: anc("c1_tome", 54.12), tOut: anc("c1_karada", 55.96), hRatio: 3.00, pos0: [1390, 1820, 0], pos1: [1325, 1810, 0], pos2: [1290, 1795, -35], ghostCol: "#00DCFF", frontLeak: ftLL_Mag, frontLeakOp: 20});
    addRails("rail_c1", anc("c1_tome", 54.12), anc("c1_karada", 55.96), 46);
    addEyeSlit(anc("c1_elec", 58.75), anc("c1_add2", 60.37), 315);
    addLineArt(ftJsna, {name: "C1_InkAdd", mode: "ink", tIn: anc("c1_add2", 60.37), tOut: anc("c1_kowa", 61.43), hRatio: 3.15, pos0: [1255, 1885, 35], pos1: [1215, 1870, 18], opacity: 26});
    addPortrait(ftJsna, {name: "C1_MonoLeft", tIn: anc("c1_dare", 63.27), tOut: anc("c1_tonight", 65.78), hRatio: 3.80, flipX: true, pos0: [565, 2240, 0], pos1: [635, 2230, 0], pos2: [670, 2215, -35], monoAmt: 72, ghostCol: "#FF1E78", frontLeak: ftLL_Teal, frontLeakOp: 18});
    addRails("rail_c2", anc("c1_dare", 63.27), anc("c1_tonight", 65.78), 46);
    addPortrait(ftE04a, {name: "C1_BackQueen", tIn: anc("c1_tonight", 65.78), tOut: anc("d1_m1", 68.52), hRatio: 2.05, pos0: [960, 1165, 35], pos1: [960, 1120, 10], pos2: [960, 1095, -18], monoAmt: 18, ghostCol: "#00DCFF", frontLeak: ftLL_Vio, frontLeakOp: 18});
    // Drop 1 & 2
    addLineArt(ftJsna, {name: "D1_CyanLine", mode: "neon", color: "#00DCFF", tIn: anc("d1_t2", 70.11), tOut: anc("d1_motto", 70.79), hRatio: 3.30, pos0: [960, 1960, 65], pos1: [960, 1925, 35], opacity: 72});
    addLineArt(ftJsna, {name: "D1_H3_Ink", mode: "ink", tIn: anc("d1_h3", 72.67), tOut: anc("d1_we", 73.57), hRatio: 3.10, flipX: true, pos0: [730, 1875, 35], pos1: [765, 1860, 18], opacity: 30});
    addEyeSlit(anc("d1_tonight", 74.88), anc("d2_m1", 75.84), 660);
    addLineArt(ftJsna, {name: "D2_M1_Mag", mode: "neon", color: "#FF1E78", tIn: anc("d2_m1", 75.84), tOut: anc("d2_m2", 76.18), hRatio: 3.30, pos0: [960, 1965, 70], pos1: [960, 1930, 45], opacity: 80});
    addLineArt(ftJsna, {name: "D2_M2_Ink", mode: "ink", tIn: anc("d2_m2", 76.18), tOut: anc("d2_t1a", 76.54), hRatio: 3.30, flipX: true, pos0: [960, 1965, 70], pos1: [960, 1930, 45], opacity: 40});
    addLineArt(ftJsna, {name: "D2_TurnCyn", mode: "neon", color: "#00DCFF", tIn: anc("d2_t1a", 76.54), tOut: anc("d2_motto", 78.09), hRatio: 3.25, pos0: [1100, 1955, 75], pos1: [1040, 1920, 45], opacity: 64});
    addLineArt(ftJsna, {name: "D2_H2_Ink", mode: "ink", tIn: anc("d2_h2", 79.07), tOut: anc("d2_h3", 79.55), hRatio: 3.40, pos0: [960, 1995, 55], pos1: [960, 1965, 28], opacity: 36});
    addLineArt(ftJsna, {name: "D2_H4_Mag", mode: "neon", color: "#FF1E78", tIn: anc("d2_h4", 79.99), tOut: anc("d2_h5", 80.43), hRatio: 3.50, flipX: true, pos0: [960, 2035, 65], pos1: [960, 2010, 35], opacity: 74});
    addPortrait(ftJsna, {name: "D2_FinaleFace", tIn: anc("d2_tonight", 82.20), tOut: anc("v2_amai", 82.74), hRatio: 3.20, pos0: [960, 1945, 25], pos1: [960, 1900, 0], ghostCol: "#FF1E78", frontLeak: ftLL_Rose, frontLeakOp: 24});
    // Verse 2
    addLineArt(ftJsna, {name: "V2_InkOpening", mode: "ink", tIn: anc("v2_amai", 82.74), tOut: anc("v2_chika", 86.34), hRatio: 3.10, pos0: [1335, 1875, 35], pos1: [1295, 1855, 18], opacity: 24});
    addPortrait(ftE07a, {name: "V2_Smirk", tIn: anc("v2_chika", 86.34), tOut: anc("v2_aimai", 90.05), hRatio: 1.08, pos0: [960, 635, 35], pos1: [960, 620, 10], pos2: [960, 608, -18], opacity: 66, frontLeak: ftLL_Rose, frontLeakOp: 18});
    // Rap: DIAGONAL SCISSOR SPLIT WIPE on e07a aligned EXACTLY to r_fake -> r_cut -> r_black!
    (function addScissorSplitSmirk() {
        var tS0 = anc("r_fake", 99.123), tCut = anc("r_cut", 100.044), tS1 = anc("r_black", 100.965);
        var halves = [[0, 0, 1920, 0, 1920, 420, 0, 680], [0, 680, 1920, 420, 1920, 1080, 0, 1080]];
        var shifts = [[-210, -135], [210, 135]];
        for (var hi = 0; hi < 2; hi++) {
            var sm = compK.layers.add(ftE07a);
            sm.name = "Rap_ScissorHalf_" + hi;
            sm.inPoint = snapF(tS0); sm.outPoint = snapF(tS1);
            sm.threeDLayer = true; sm.motionBlur = true;
            var s7 = (W * 1.06 / ftE07a.width) * 100;
            MV.tr(sm, "scale").setValue([s7, s7, 100]);
            MV.tr(sm, "opacity").setValue(60);
            var mp = sm.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            var sh = new Shape();
            var c = halves[hi];
            var fx = ftE07a.width / W, fy = ftE07a.height / H;
            sh.vertices = [[c[0]*fx, c[1]*fy], [c[2]*fx, c[3]*fy], [c[4]*fx, c[5]*fy], [c[6]*fx, c[7]*fy]];
            sh.closed = true;
            mp.property("ADBE Mask Shape").setValue(sh);
            safeKeys(MV.tr(sm, "position"), [
                [tS0, [960, 540, 20]],
                [tCut - 1 / FPS, [960, 540, 20]],
                [tCut + 4 / FPS, [960 + shifts[hi][0], 540 + shifts[hi][1], -35]],
                [tS1, [960 + shifts[hi][0] * 1.2, 540 + shifts[hi][1] * 1.2, -50]]
            ], "out");
        }
        // Razor diagonal magenta cut beam flashing right on r_cut!
        var beam = addShapeLine(compK, "Rap_CutBeam", tCut, tCut + 6 / FPS, [[-960, 140], [960, -120]], C_MAG, 3.0, false);
        MV.fx(beam.L, "ADBE Glo2", {"ADBE Glo2-0002": 100, "ADBE Glo2-0003": 24, "ADBE Glo2-0004": 1.2});
        safeKeys(MV.tr(beam.L, "opacity"), [[tCut, 100], [tCut + 6 / FPS, 0]], "out");
    })();
    addLineArt(ftJsna, {name: "Rap_MoodInk", mode: "ink", tIn: anc("r_mood", 101.89), tOut: anc("r_rule", 102.57), hRatio: 3.30, pos0: [960, 1945, 45], pos1: [960, 1915, 20], opacity: 32});
    addPortrait(ftJsna, {name: "Rap_MainStar", tIn: anc("r_shuyaku", 109.90), tOut: anc("pc2_tick", 111.90), hRatio: 3.05, pos0: [1395, 1835, 0], pos1: [1320, 1820, 0], pos2: [1285, 1805, -35], ghostCol: "#00DCFF", frontLeak: ftLL_Mag, frontLeakOp: 22});
    // Chorus 2 (100% Contrast Safe on Off-White c2_dare..c2_tonight!)
    addPortrait(ftJsna, {name: "C2_FaceLeft", tIn: anc("c2_tome", 127.20), tOut: anc("c2_karada", 129.04), hRatio: 3.10, flipX: true, pos0: [525, 1855, 0], pos1: [600, 1845, 0], pos2: [635, 1830, -35], ghostCol: "#FF1E78", frontLeak: ftLL_Teal, frontLeakOp: 20});
    addRails("rail_c1", anc("c2_tome", 127.20), anc("c2_karada", 129.04), 46);
    addEyeSlit(anc("c2_elec", 131.83), anc("c2_add2", 133.47), 315);
    addLineArt(ftJsna, {name: "C2_InkAdd", mode: "ink", tIn: anc("c2_add2", 133.47), tOut: anc("c2_kowa", 134.51), hRatio: 3.15, flipX: true, pos0: [705, 1885, 35], pos1: [745, 1870, 18], opacity: 26});
    addLineArt(ftJsna, {name: "C2_InkJama", mode: "ink", tIn: anc("c2_dare", 136.35), tOut: anc("c2_tonight", 138.86), hRatio: 3.55, flipX: true, pos0: [595, 2105, 35], pos1: [630, 2090, 15], opacity: 40});
    addPortrait(ftE04a, {name: "C2_BackQueen", tIn: anc("c2_tonight", 138.86), tOut: 144.00, hRatio: 2.05, pos0: [960, 1165, 35], pos1: [960, 1120, 10], pos2: [960, 1095, -18], monoAmt: 18, ghostCol: "#FF1E78", frontLeak: ftLL_Vio, frontLeakOp: 18});
    // BASS! DROP! Overdrive Portraits (synchronized to Off-White/Neon flips!)
    addLineArt(ftJsna, {name: "DB_InkDrop", mode: "ink", tIn: anc("db_drop", 147.96), tOut: 148.49, hRatio: 3.30, pos0: [960, 1945, 45], pos1: [960, 1915, 20], opacity: 38});
    addLineArt(ftJsna, {name: "DB_B1_Ink",  mode: "ink", tIn: 152.15, tOut: 153.52, hRatio: 3.40, flipX: true, pos0: [960, 1985, 45], pos1: [960, 1955, 20], opacity: 38});
    addLineArt(ftJsna, {name: "DB_B2_Cyn",  mode: "neon", color: "#00DCFF", tIn: 153.52, tOut: 154.90, hRatio: 3.40, pos0: [960, 1985, 45], pos1: [960, 1955, 20], opacity: 80});
    addEyeSlit(158.60, 162.84, 340);
    // Final Chorus
    addPortrait(ftJsna, {name: "FC_FaceRight", tIn: anc("fc_mou", 192.68), tOut: anc("fc_genkai", 194.76), hRatio: 3.05, pos0: [1400, 1835, 0], pos1: [1325, 1825, 0], pos2: [1290, 1810, -35], ghostCol: "#00DCFF", frontLeak: ftLL_Mag, frontLeakOp: 22});
    addRails("rail_c1", anc("fc_mou", 192.68), anc("fc_genkai", 194.76), 46);
    addEyeSlit(anc("fc_elec", 197.54), anc("fc_add2", 199.15), 315);
    addLineArt(ftJsna, {name: "FC_InkAdd", mode: "ink", tIn: anc("fc_add2", 199.15), tOut: anc("fc_sekai", 199.99), hRatio: 3.15, pos0: [1250, 1885, 35], pos1: [1210, 1870, 18], opacity: 26});
    addLineArt(ftJsna, {name: "FC_InkYoake", mode: "ink", tIn: anc("fc_yoake", 202.07), tOut: 205.06, hRatio: 3.35, flipX: true, pos0: [640, 1985, 35], pos1: [675, 1970, 15], opacity: 36});
    addPortrait(ftE04a, {name: "FC_BackQueen", tIn: 205.06, tOut: anc("fc_neon2", 209.59), hRatio: 2.05, pos0: [960, 1165, 35], pos1: [960, 1120, 10], pos2: [960, 1095, -18], ghostCol: "#00DCFF", frontLeak: ftLL_Rose, frontLeakOp: 20});
    addLineArt(ftJsna, {name: "FC_InkDbl", mode: "ink", tIn: 213.40, tOut: anc("fc_motto", 215.06), hRatio: 3.25, pos0: [960, 1940, 45], pos1: [960, 1910, 20], opacity: 30});
    addPortrait(ftJsna, {name: "FC_GrandFinale", tIn: anc("fc_tonight2", 219.18), tOut: anc("o_lights_off", 221.90), hRatio: 3.20, pos0: [960, 1945, 25], pos1: [960, 1900, 0], pos2: [960, 1880, -35], ghostCol: "#FF1E78", frontLeak: ftLL_Rose, frontLeakOp: 24});

    // --- 189 NATIVE ILLUSTRATOR .ai VECTOR KINETIC TYPOGRAPHY RENDERER (FRAME-0 LOCKED, ZERO RATTLE!) ---
    function addBaseVec(id, tIn, tOut, targetW, targetH, pos, rotZ, name) {
        var ft = aiFt(id);
        var L = compK.layers.add(ft);
        L.name = name || ("AI_" + id + "_" + Math.round(tIn * 10));
        L.inPoint = Math.max(0, snapF(tIn));
        L.outPoint = Math.min(DUR, snapF(tOut));
        L.collapseTransformation = true; // Infinite Vector Resolution!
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
        MV.tr(Pl, "position").setValue([pos[0], pos[1], (P.plate_z !== undefined ? P.plate_z : -26)]);
        if (rotZ) Pl.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(rotZ);
        var m = Pl.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var sh = new Shape(); var e = fe / 2;
        sh.vertices = [[e, e], [pw - e, e], [pw - e, ph - e], [e, ph - e]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh);
        m.property("ADBE Mask Feather").setValue([fe, fe]);
        MV.tr(Pl, "opacity").setValue(inDropMontage(t0 + 0.01) ? (P.plate_op_drop || 78) : (P.plate_op || 66));
    }

    function renderLyricCue(c) {
        var t0 = snapF(c.tIn);
        var tOut = Math.min(DUR, snapF(c.tOut));
        if (tOut <= t0 + 1 / FPS) tOut = t0 + 4 / FPS;
        var anim = c.anim || "mask_r";
        var pos = c.pos || [960, 540, -60];
        addTextPlate(c.id, t0, tOut, c.w, c.h, pos, c.rotZ);

        if (anim === "cascade5") {
            // 5-Row Wireframe Cascade: ALL rows enter cleanly ON t0 (strict unified frame alignment!)
            var offs = c.offsetsY || [-270, -135, 0, 135, 270];
            for (var i = 0; i < offs.length; i++) {
                if (i === 2) continue;
                var dF = Math.abs(i - 2);
                var pR = [pos[0], pos[1] + offs[i], pos[2] + 35];
                var rw = addBaseVec(c.wire || c.id, t0, tOut, c.w, c.h, pR, c.rotZ, "C5W_" + c.id + "_" + i).L;
                var dx = (i % 2 === 0 ? -72 : 72);
                safeKeys(MV.tr(rw, "position"), [[t0, [pR[0] + dx, pR[1], pR[2]]], [t0 + 3 / FPS, pR], [tOut, [pR[0] - dx * 0.12, pR[1], pR[2]]]], "out");
                MV.tr(rw, "opacity").setValue(dF === 1 ? 38 : 20);
            }
            var cs = addBaseVec(c.id, t0, tOut, c.w, c.h, [pos[0], pos[1], pos[2] - 20], c.rotZ, "C5S_" + c.id);
            safeKeys(MV.tr(cs.L, "scale"), [[t0, [cs.sPct * 1.06, cs.sPct * 1.06, 100]], [t0 + 2 / FPS, [cs.sPct, cs.sPct, 100]]], "out");
            safeKeys(MV.tr(cs.L, "position"), [[t0, [pos[0], pos[1], pos[2] - 20]], [tOut, [pos[0], pos[1], pos[2] - 42]]], "linear");
            return;
        }

        if (anim === "mosaic") {
            var tHand = Math.min(tOut - 1 / FPS, t0 + 3 / FPS);
            var mObj = addBaseVec(c.id, t0, tHand, c.w, c.h, pos, c.rotZ, "Mos_" + c.id);
            var mFx = MV.fx(mObj.L, "ADBE Mosaic", {"ADBE Mosaic-0003": 1});
            safeKeys(MV.findProp(mFx, "ADBE Mosaic-0001"), [[t0, 26], [tHand, 100]], "out");
            safeKeys(MV.findProp(mFx, "ADBE Mosaic-0002"), [[t0, 16], [tHand, 70]], "out");
            var cln = addBaseVec(c.id, tHand, tOut, c.w, c.h, pos, c.rotZ, "Cln_" + c.id).L;
            safeKeys(MV.tr(cln, "position"), [[tHand, pos], [tOut, [pos[0] + 12, pos[1], pos[2] - 16]]], "linear");
            return;
        }

        if (c.echo) {
            // Outline echo enters ON THE EXACT SAME FRAME t0 (zero sloppy delay!)
            var eObj = addBaseVec(c.echo, t0, tOut, c.w, c.h, [pos[0] + 14, pos[1] + 12, pos[2] + 28], c.rotZ, "Echo_" + c.id).L;
            safeKeys(MV.tr(eObj, "opacity"), [[t0, 58], [Math.min(tOut, t0 + 0.45), 20], [tOut, 0]], "linear");
        }

        // Strict Frame-0 alignment: starts EXACTLY at t0 (MMS_FA vocal onset)!
        var obj = addBaseVec(c.id, t0, tOut, c.w, c.h, pos, c.rotZ);
        var L = obj.L;

        if (anim.indexOf("mask_") === 0) {
            var padW = Math.max(120, Math.round(obj.wPx + 80));
            var padH = Math.max(90,  Math.round(obj.hPx + 60));
            var dx = 0, dy = 0;
            if (anim === "mask_r") dx = -36;
            else if (anim === "mask_l") dx = 36;
            else if (anim === "mask_d") dy = -42;
            else if (anim === "mask_u") dy = 42;

            var mL = MV.solid(compK, [1, 1, 1], "Matte_" + c.id + "_" + Math.round(t0 * 10), padW, padH);
            mL.inPoint = t0; mL.outPoint = tOut;
            mL.threeDLayer = true;
            MV.tr(mL, "position").setValue(pos);
            if (c.rotZ) mL.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(c.rotZ);
            // Starts at 28% open on Frame-0 and hits 100% by Frame-3 -> readable instantaneously right on vocal hit!
            var sx0 = (anim === "mask_r" || anim === "mask_l") ? 28 : 100;
            var sy0 = (anim === "mask_u" || anim === "mask_d") ? 28 : 100;
            safeKeys(MV.tr(mL, "scale"), [[t0, [sx0, sy0, 100]], [t0 + 3 / FPS, [100, 100, 100]]], "out");
            MV.matte(L, mL, "alpha");

            safeKeys(MV.tr(L, "position"), [
                [t0, [pos[0] + dx, pos[1] + dy, pos[2]]],
                [t0 + 3 / FPS, pos],
                [tOut, [pos[0] - dx * 0.22, pos[1] - dy * 0.16, pos[2] - 16]]
            ], "out");

        } else if (anim === "focus") {
            var bFx = MV.fx(L, "ADBE Gaussian Blur 2", {"ADBE Gaussian Blur 2-0003": 1});
            safeKeys(MV.findProp(bFx, "ADBE Gaussian Blur 2-0001"), [[t0, 22], [t0 + 5 / FPS, 0]], "out");
            safeKeys(MV.tr(L, "opacity"), [[t0, 20], [t0 + 4 / FPS, 100], [Math.max(t0 + 5 / FPS, tOut - 3 / FPS), 100], [tOut, 0]], "out");
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.03, obj.sPct * 1.03, 100]], [t0 + 6 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
            safeKeys(MV.tr(L, "position"), [[t0, pos], [tOut, [pos[0], pos[1] - 8, pos[2] - 20]]], "linear");

        } else if (anim === "tick") {
            var rp = L.property("ADBE Transform Group").property("ADBE Rotate Z");
            safeKeys(rp, [[t0, -3.5], [t0 + 2 / FPS, -3.5], [t0 + 10 / FPS, 3.5], [t0 + 12 / FPS, 3.5], [t0 + 20 / FPS, 0]], "out");
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.05, obj.sPct * 1.05, 100]], [t0 + 2 / FPS, [obj.sPct, obj.sPct, 100]]], "out");

        } else {
            // "pop": Frame-0 razor hard-hit!
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.05, obj.sPct * 1.05, 100]], [t0 + 2 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
            safeKeys(MV.tr(L, "position"), [[t0, pos], [tOut, [pos[0], pos[1], pos[2] - 28]]], "linear");
        }
        // ZERO shake_from wiggle()! Completely clean!
    }

    var lyrList = SCORE.lyrics || [];
    for (var li2 = 0; li2 < lyrList.length; li2++) renderLyricCue(lyrList[li2]);


    // =================================================================
    // COMP 3: MV_MG_Front (Luxury Editorial Frame HUD + Audio Spectrum Needles + 5-Slat Diagonal Section Wipes!)
    // =================================================================
    var compMG = MV.comp("MV_MG_Front", W, H, DUR, FPS, [0, 0, 0]);

    // 1. PERSISTENT LUXURY EDITORIAL CINEMA HUD (Auto-Switches Ink between Dark & Off-White Worlds!)
    function buildEditorialHUD(name, col, baseOp, isLightTheme) {
        var L = compMG.layers.addShape();
        L.name = name;
        L.inPoint = 0; L.outPoint = DUR;
        var root = L.property("ADBE Root Vectors Group");

        function addCorner(nm, pts) {
            var g = root.addProperty("ADBE Vector Group"); g.name = nm;
            var v = g.property("ADBE Vectors Group");
            var p = v.addProperty("ADBE Vector Shape - Group");
            var sp = new Shape(); sp.vertices = pts; sp.closed = false;
            p.property("ADBE Vector Shape").setValue(sp);
            var s = v.addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(col);
            s.property("ADBE Vector Stroke Width").setValue(1.5);
        }
        // 4 Precision corner brackets inside 96px letterbox safe area (x: +-922, y: +-422)
        addCorner("TL", [[-922, -396], [-922, -422], [-896, -422]]);
        addCorner("TR", [[896, -422], [922, -422], [922, -396]]);
        addCorner("BL", [[-922, 396], [-922, 422], [-896, 422]]);
        addCorner("BR", [[896, 422], [922, 422], [922, 396]]);

        // Top subtle hairline rule & Bottom animated 0->100% progress bar!
        addCorner("TopRule", [[-860, -422], [860, -422]]);
        var gProg = root.addProperty("ADBE Vector Group"); gProg.name = "ProgBar";
        var vProg = gProg.property("ADBE Vectors Group");
        var pProg = vProg.addProperty("ADBE Vector Shape - Group");
        var spP = new Shape(); spP.vertices = [[-860, 422], [860, 422]]; spP.closed = false;
        pProg.property("ADBE Vector Shape").setValue(spP);
        var sProg = vProg.addProperty("ADBE Vector Graphic - Stroke");
        sProg.property("ADBE Vector Stroke Color").setValue(isLightTheme ? C_RED : C_CYN);
        sProg.property("ADBE Vector Stroke Width").setValue(1.6);
        var trP = vProg.addProperty("ADBE Vector Filter - Trim");
        safeKeys(trP.property("ADBE Vector Trim End"), [[0, 0], [DUR, 100]], "linear");

        // Delicate left & right side millimeter registration ticks
        for (var ty = -300; ty <= 300; ty += 120) {
            var tickLen = (ty === 0) ? 14 : 7;
            addCorner("TickL_" + ty, [[-922, ty], [-922 + tickLen, ty]]);
            addCorner("TickR_" + ty, [[922 - tickLen, ty], [922, ty]]);
        }

        MV.tr(L, "position").setValue([W / 2, H / 2]);
        // Theme-locked opacity keyframes from SCORE.worlds!
        var hk = [[0, isLightTheme ? 0 : baseOp]];
        for (var i = 0; i < WS.length; i++) {
            var w = WS[i];
            var on = isLightTheme ? (w.theme === "light") : (w.theme !== "light");
            var t0 = snapF(w.tIn);
            if (t0 > 0) hk.push([t0 - 1 / FPS, hk[hk.length - 1][1]]);
            hk.push([t0, on ? baseOp : 0]);
        }
        safeKeys(MV.tr(L, "opacity"), hk, "linear");
    }
    buildEditorialHUD("HUD_OnDark",  C_SIL, 44, false);
    buildEditorialHUD("HUD_OnLight", C_INK, 50, true);

    // 2. HAIRLINE AUDIO SPECTRUM NEEDLES (18 ultra-fine 1.5px bars at lower-left, active on energetic sections only!)
    if (P.v7_needles) (function addSpectrumNeedles() {
        var activeSpans = [
            [anc("i_canyou", 10.71), anc("c1_neon", 52.50)],
            [anc("c1_neon", 52.50),  anc("v2_amai", 82.74)],
            [anc("v2_chika", 86.34), 162.84],
            [anc("fc_neon", 191.32), anc("o_lights_off", 221.90)]
        ];
        var L = compMG.layers.addShape();
        L.name = "MG_AudioNeedles";
        L.inPoint = 0; L.outPoint = DUR;
        var root = L.property("ADBE Root Vectors Group");
        for (var b = 0; b < 18; b++) {
            var g = root.addProperty("ADBE Vector Group"); g.name = "Bar_" + b;
            var v = g.property("ADBE Vectors Group");
            var rc = v.addProperty("ADBE Vector Shape - Rect");
            var bx = -845 + b * 9;
            rc.property("ADBE Vector Rect Size").setValue([2.0, 26]);
            rc.property("ADBE Vector Rect Position").setValue([bx, 396]);
            // Smooth musical harmonic pulse locked to ~131.2 BPM (2.1867 Hz) — zero harsh glitch!
            // (set before the fill is added: adding a sibling property invalidates rc in AE scripting)
            var freq = 2.1867 * 2 * Math.PI;
            MV.expr(rc.property("ADBE Vector Rect Size"), "var h = 5 + 24 * Math.pow(Math.abs(Math.sin(time * " + (freq * 0.5).toFixed(4) + " + " + (b * 0.55).toFixed(2) + ")), 1.6) * (0.55 + 0.45 * Math.sin(time * " + (freq * 0.25).toFixed(4) + " + " + (b * 0.9).toFixed(2) + ")); [2.0, h];");
            var fl = v.addProperty("ADBE Vector Graphic - Fill");
            fl.property("ADBE Vector Fill Color").setValue(b % 3 === 0 ? C_CYN : (b % 3 === 1 ? C_SIL : C_MAG));
        }
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        // Only visible during dark energetic spans!
        var nk = [[0, 0]];
        for (var i = 0; i < WS.length; i++) {
            var w = WS[i];
            var inEnergetic = false;
            for (var a = 0; a < activeSpans.length; a++) {
                if (w.tIn >= activeSpans[a][0] - 0.05 && w.tIn < activeSpans[a][1] - 0.05) inEnergetic = true;
            }
            var opN = (inEnergetic && w.theme === "dark") ? 64 : 0;
            var t0 = snapF(w.tIn);
            if (t0 > 0) nk.push([t0 - 1 / FPS, nk[nk.length - 1][1]]);
            nk.push([t0, opN]);
        }
        safeKeys(MV.tr(L, "opacity"), nk, "linear");
    })();

    // 3. 5-SLAT DIAGONAL GEOMETRIC CURTAIN WIPES ON MAJOR SECTION TRANSITIONS!
    // Peaks at t-2f and clears to 0% RIGHT ON tCut so Frame-0 of the new section & lyric is 100% unobstructed!
    function addDiagonalSlatWipe(tCut, accentCol) {
        var tc = snapF(tCut);
        var tStart = Math.max(0, tc - 4 / FPS), tEnd = Math.min(DUR, tc + 1 / FPS);
        var nSlats = 5;
        for (var i = 0; i < nSlats; i++) {
            var col = (i === 2) ? accentCol : C_OBS;
            var sx = -960 + i * 480;
            var sl = addShapeRect(compMG, "Wipe_" + Math.round(tc * 10) + "_" + i, tStart, tEnd, W / 2 + sx, H / 2, 460, 1600, null, 0, col, 100);
            MV.tr(sl.L, "rotation").setValue(18);
            safeKeys(MV.tr(sl.L, "scale"), [
                [tStart, [0, 100]],
                [tc - 2 / FPS, [110, 100]],
                [tc, [0, 100]]
            ], "out");
        }
    }
    var wipePivots = [
        [anc("v1_gozen", 23.74), C_CYN],
        [anc("pc_tick", 38.86),  C_MAG],
        [anc("c1_neon", 52.50),  C_CYN],
        [anc("v2_amai", 82.74),  C_MAG],
        [anc("r_click1", 97.30), C_CYN],
        [anc("pc2_tick", 111.90),C_MAG],
        [anc("c2_neon", 125.60), C_CYN],
        [144.00,                 C_MAG],
        [148.49,                 C_CYN],
        [154.90,                 C_MAG],
        [162.84,                 C_SIL],
        [anc("fc_neon", 191.32), C_CYN]
    ];
    for (var wpi = 0; wpi < wipePivots.length; wpi++) {
        addDiagonalSlatWipe(wipePivots[wpi][0], wipePivots[wpi][1]);
    }


    // =================================================================
    // COMP 4: MV_Master (Audio + World + Kinetic3D + MG_Front + Subtle Grain Sustain + Selective Optics Bass Pulse + Cinescope!)
    // =================================================================
    var compMaster = MV.comp(OUT_NAME + "_MAIN", W, H, DUR, FPS, C_OBS);

    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON_FULL";
    aL.startTime = 0; aL.inPoint = 0; aL.outPoint = DUR;

    compMaster.layers.add(compWorld).name = "Layer_World";
    compMaster.layers.add(compK).name = "Layer_Kinetic3D";
    compMaster.layers.add(compMG).name = "Layer_MG_Front";

    // --- 1. SUBTLE ANALOG FILM GRAIN SWELL ON 3 BELTED SUSTAINS (ZERO Turbulent Displace / ZERO Rattle!) ---
    var adjGrit = MV.solid(compMaster, [1, 1, 1], "Master_FineGrainSwell");
    adjGrit.adjustmentLayer = true;
    var nKeys = [[0, 0]];
    var ltList = SCORE.long_tones || [];
    for (var lti = 0; lti < ltList.length; lti++) {
        var lt = ltList[lti];
        nKeys.push([snapF(lt.tIn), 0]);
        nKeys.push([snapF(lt.tPeak), lt.noise || 11]);
        nKeys.push([snapF(lt.tOut), 0]);
    }
    nKeys.push([DUR, 0]);
    var gritNoiseFx = MV.fx(adjGrit, "ADBE Noise2", {"ADBE Noise2-0002": 0});
    safeKeys(MV.findProp(gritNoiseFx, "ADBE Noise2-0001"), nKeys, "out");

    // --- 2. ULTRA-CRISP OPTICS BASS LENS WARP ON BASS! DROP! & 90-DEG WHIPS (NO Muddy Blur Lag!) ---
    var adjOpt = MV.solid(compMaster, [1, 1, 1], "Master_OpticsBassPulse");
    adjOpt.adjustmentLayer = true;
    var optKeys = [[0, 0]];
    // Pulse lens cleanly on all 24 Bass! Drop! kicks!
    for (var oki = 0; oki < dbKicks.length; oki++) {
        var okt = snapF(dbKicks[oki]);
        optKeys.push([okt - 1 / FPS, 0]);
        optKeys.push([okt, 36]);
        optKeys.push([okt + 3 / FPS, 0]);
    }
    // 3x 90-degree camera whip pulses
    var whipList = [c1K, c2K, fcK];
    for (var wki = 0; wki < whipList.length; wki++) {
        var wkt = snapF(whipList[wki]);
        optKeys.push([wkt - 2 / FPS, 0]);
        optKeys.push([wkt, 52]);
        optKeys.push([wkt + 2 / FPS, 0]);
    }
    optKeys.push([DUR, 0]);
    var optFx = MV.fx(adjOpt, "ADBE Optics Compensation", {"ADBE Optics Compensation-0002": 1});
    safeKeys(MV.findProp(optFx, "ADBE Optics Compensation-0001"), optKeys, "out");

    // Pure-black theatrical cinescope bars (96px top & bottom)
    var barTop = MV.solid(compMaster, [0, 0, 0], "Cinescope_Top", W, 96);
    MV.tr(barTop, "position").setValue([W / 2, 48]);
    var barBot = MV.solid(compMaster, [0, 0, 0], "Cinescope_Bot", W, 96);
    MV.tr(barBot, "position").setValue([W / 2, H - 48]);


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

    // --- 3. DIAGNOSTIC STILLS & OPTIONAL FAST SLICE PROTOTYPE RENDER ---
    var stills = [];
    var stList = P.stills || [];
    for (var sti = 0; sti < stList.length; sti++) {
        var stt = stList[sti];
        var snm = "still_" + ("00000" + Math.round(stt * 100)).slice(-5) + ".png";
        stills.push(MV.still(compMaster, stt, out(snm)));
    }

    var targetComp = compMaster;
    if (P.work_range && P.work_range.length === 2) {
        var wr0 = snapF(P.work_range[0]);
        var wr1 = snapF(P.work_range[1]);
        var wrDur = Math.max(0.5, snapF(wr1 - wr0));
        var sliceComp = MV.comp(OUT_NAME + "_SLICE", W, H, wrDur, FPS, C_OBS);
        var slLayer = sliceComp.layers.add(compMaster);
        slLayer.startTime = -wr0;
        slLayer.inPoint = 0;
        slLayer.outPoint = wrDur;
        targetComp = sliceComp;
    }

    var renderOut = null;
    if (P.render) renderOut = MV.addRender(targetComp, out(OUT_NAME + ".mp4"), P.render).file;
    var aep = MV.save(out(OUT_NAME + ".aep"));
    if (typeof mvlog === "function") mvlog("V7 FULL MV comp complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = { aep: aep, comp: targetComp.name, render: renderOut, stills: stills };
    }
})();
