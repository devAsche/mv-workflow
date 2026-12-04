// build_neon_v6.jsx - Subtraction Aesthetic x Pro MV Reference Rails x Native Illustrator Vector (.ai) Engine (AE 25.6+)
// - 100% Native Illustrator 2027 .ai Vector Typography with Continuous Rasterization (collapseTransformation = true) -> Infinite Zoom Sharpness!
// - Zero fake 3D stages, zero chrome ad-banner text, zero constant beat vibration.
// - All 50 vocal onset hits ear-verified to +-0.02s with Frame-0 impact onset (tIn = tVoice) for dead-locked groove!
// - Pro MV Rails: Vertical<->Horizontal giant Mincho contrast, 5-row wireframe-to-solid cascades, word-meaning 4f Mosaic shatter,
//   Living Parallax Portraits (contour ghost + foreground optical Light Leak wrap), Obsidian Neon Line-Art <-> Off-White Black-Ink Line-Art duels,
//   and 5x HIGHER rapid state-morphing climax!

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
                    nm.indexOf("s2_") === 0 || it instanceof FolderItem ||
                    (it instanceof FootageItem && it.mainSource instanceof SolidSource)) {
                    continue;
                }
                if (it instanceof FootageItem && it.file && /[\\\/]autopilot[\\\/]/i.test(it.file.fsName)) continue;
                allOwn = false; break;
            }
            if (allOwn) { try { p.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (e) {} }
        }
    })();

    MV.newProject();

    // ----------------------------------------------------------------- 1. Params & Assets
    var P = (typeof MVJOB !== "undefined" && MVJOB.params) ? MVJOB.params : {};
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_v6") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || 30, DUR = P.duration || 35.22;
    var T0_AUDIO   = (P.audio_offset !== undefined) ? P.audio_offset : 47.98;
    var OUT_NAME   = P.name || "MV_NEON_V6";
    var AI_DIR     = P.ai_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v6_ai";
    var FILTER_DIR = P.filter_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v5";

    var PATH_AUDIO = P.audio || "C:/AI model/autopilot/work/mv/neon/NEON_ADDICTION.wav";
    var PATH_ALLEY = P.alley || "C:/AI model/autopilot/outbox/files/20261204-0250-neon-alley-c1d/alley_c1d.mp4";
    var PATH_JSNA  = P.jsna  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-jsna/neon_jsna_rgba_00001_.png";
    var PATH_E04A  = P.e04a  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-e04a/neon_e04a_rgba_00001_.png";
    var PATH_E01A  = P.e01a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e01a/neon_e01a_00001_.png";
    var LL_DIR     = P.light_leaks_dir || "C:/AI model/autopilot/work/mv/neon/light_leaks/Clipabay Free Light Leaks";

    var ftAudio    = MV.importFile(PATH_AUDIO);
    var ftAlley    = MV.importFile(PATH_ALLEY);
    var ftJsna     = MV.importFile(PATH_JSNA);
    var ftE04a     = MV.importFile(PATH_E04A);
    var ftE01a     = MV.importFile(PATH_E01A);
    var ftHalftone = MV.importFile(FILTER_DIR + "/filter_halftone_dots.png");
    var ftCRT      = MV.importFile(FILTER_DIR + "/filter_crt_scanlines.png");
    var ftHud      = MV.importFile(FILTER_DIR + "/filter_editorial_hud.png");

    // Real photographic optical Light Leaks
    var ftLL_Mag   = MV.importFile(LL_DIR + "/Light Leak 04 - Magenta Drift.mp4");
    var ftLL_Teal  = MV.importFile(LL_DIR + "/Light Leak 06 - Teal Glow.mp4");
    var ftLL_Flash = MV.importFile(LL_DIR + "/Light Leak 07 - Flash Pass.mp4");
    var ftLL_Rose  = MV.importFile(LL_DIR + "/Light Leak 09 - Rose Bloom.mp4");
    var ftLL_Vio   = MV.importFile(LL_DIR + "/Light Leak 10 - Violet Wave.mp4");
    var ftLL_Dbl   = MV.importFile(LL_DIR + "/Light Leak 11 - Double Leak.mp4");

    // Native Illustrator 2027 Vector .ai Loader!
    var AI_FT = {};
    function aiFt(id) {
        if (!AI_FT[id]) AI_FT[id] = MV.importFile(AI_DIR + "/" + id + ".ai");
        return AI_FT[id];
    }

    var C_OBS = MV.hex("#050509"); // Pure pitch obsidian
    var C_WHT = MV.hex("#F2F1EE"); // Editorial off-white paper
    var C_MAG = MV.hex("#FF1E78"); // Surgical accent magenta
    var C_CYN = MV.hex("#00DCFF"); // Surgical accent cyan

    // ----------------------------------------------------------------- 2. Helpers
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

    function addAlleySlice(comp, tIn, tOut, opacity, name) {
        var L = comp.layers.add(ftAlley);
        L.name = name || ("Alley_" + Math.round(tIn * 10));
        L.audioEnabled = false;
        L.startTime = 0;
        L.inPoint = snapF(tIn);
        L.outPoint = snapF(tOut);
        var s = Math.max(W / ftAlley.width, H / ftAlley.height) * 106;
        MV.tr(L, "scale").setValue([s, s]);
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        if (opacity !== undefined) MV.tr(L, "opacity").setValue(opacity);
        return L;
    }

    // Native Illustrator .ai 3D Vector Layer with Continuous Rasterization ON (Infinite Zoom!)
    function addVec3D(comp, id, o) {
        o = o || {};
        var ft = aiFt(id);
        var L = comp.layers.add(ft);
        L.name = o.name || ("AI_" + id);
        L.inPoint = Math.max(0, snapF(o.tIn || 0));
        L.outPoint = Math.min(DUR, snapF(o.tOut || DUR));
        L.collapseTransformation = true; // Continuous Rasterization = Infinite Vector Resolution!
        L.threeDLayer = true;
        L.motionBlur = (o.blur !== false);
        if (o.blend) L.blendingMode = o.blend;

        var sPct = 100;
        if (o.targetW) sPct = (o.targetW / ft.width) * 100;
        else if (o.targetH) sPct = (o.targetH / ft.height) * 100;
        else if (o.scale) sPct = o.scale;
        MV.tr(L, "scale").setValue([sPct, sPct, 100]);

        var pos = o.pos || [W / 2, H / 2, 0];
        if (pos.length === 2) pos = [pos[0], pos[1], 0];
        MV.tr(L, "position").setValue(pos);
        if (o.rotZ) L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(o.rotZ);
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        return L;
    }

    // FRAME-0 GROOVE-LOCKED IMPACT SNAP (Appears at 100% opacity RIGHT ON tVoice -> 3f exponential recoil settle!)
    function animHitZ(L, tVoice, basePos, zFrom, driftZ, settleF) {
        var t0 = snapF(tVoice);
        var t1 = t0 + (settleF || 3) / FPS;
        var zf = (zFrom !== undefined) ? zFrom : -460;
        if (zf < -850) zf = -850;
        L.inPoint = t0;
        var p0 = [basePos[0], basePos[1], basePos[2] + zf];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0], basePos[1], basePos[2] + (driftZ || -24)];
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1], [L.outPoint, p2]], "out");
        MV.tr(L, "opacity").setValue(100);
        return L;
    }

    // FRAME-0 GROOVE-LOCKED SLIDE SLAM (100% opacity AT tVoice -> razor 3f slide settle!)
    function animHitSlide(L, tVoice, basePos, dx, dy, driftX, settleF) {
        var t0 = snapF(tVoice);
        var t1 = t0 + (settleF || 3) / FPS;
        L.inPoint = t0;
        var p0 = [basePos[0] + (dx || 0), basePos[1] + (dy || 0), basePos[2]];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0] + (driftX || 0), basePos[1], basePos[2]];
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1], [L.outPoint, p2]], "out");
        MV.tr(L, "opacity").setValue(100);
        return L;
    }

    // FRAME-0 SCALE PUNCH (Instant 118% -> 100% editorial impact snap RIGHT ON consonant!)
    function animScalePunch(L, tVoice, mult, settleF) {
        var t0 = snapF(tVoice);
        var t1 = t0 + (settleF || 3) / FPS;
        var sc = MV.tr(L, "scale").value;
        var m = mult || 1.18;
        safeKeys(MV.tr(L, "scale"), [
            [t0, [sc[0] * m, sc[1] * m, 100]],
            [t1, [sc[0], sc[1], 100]]
        ], "out");
        return L;
    }

    // PRO MV RAIL: 2-3 Frame Inverted Highlight Accent Bar behind active word (Phony / Yoidore Shirazu signature!)
    function addHighlightBar(comp, tVoice, pos, bw, bh, colArr, durFrames) {
        var t0 = snapF(tVoice);
        var tEnd = t0 + (durFrames || 4) / FPS;
        var bar = MV.solid(comp, colArr || C_WHT, "Bar_" + Math.round(tVoice * 100), bw, bh);
        bar.inPoint = t0;
        bar.outPoint = Math.min(DUR, tEnd);
        bar.threeDLayer = true;
        MV.tr(bar, "position").setValue([pos[0], pos[1], (pos[2] || 0) + 12]);
        safeKeys(MV.tr(bar, "scale"), [[t0, [18, 100, 100]], [t0 + 2 / FPS, [106, 100, 100]], [tEnd, [112, 100, 100]]], "out");
        safeKeys(MV.tr(bar, "opacity"), [[t0, 92], [t0 + 2 / FPS, 82], [tEnd, 0]], "linear");
        return bar;
    }

    // PRO MV RAIL: Beyond-the-way 5-Row Double-Wireframe Staircase Cascade -> Center Snaps 100% SOLID on tVoice!
    function addCascade5Row(comp, wireId, solidId, o) {
        var t0 = snapF(o.tVoice);
        var offsetsY = o.offsetsY || [-300, -150, 0, 150, 300];
        var basePos  = o.pos || [W / 2, H / 2, -40];
        // 4 outer double-wireframe rows ripple in 1 frame apart!
        for (var i = 0; i < offsetsY.length; i++) {
            if (i === 2 && solidId) continue; // center replaced by blinding solid snap on tVoice!
            var delayF = Math.abs(i - 2);
            var ts = Math.max(0, t0 + (delayF - 1) / FPS);
            var p = [basePos[0], basePos[1] + offsetsY[i], basePos[2] + 35];
            var L = addVec3D(comp, wireId, {
                tIn: ts, tOut: o.tOut, targetW: o.targetW || 1100, pos: p,
                name: (o.name || wireId) + "_R" + i
            });
            animHitSlide(L, ts, p, (i % 2 === 0 ? -190 : 190), 0, (i % 2 === 0 ? 18 : -18), 3);
            MV.tr(L, "opacity").setValue(delayF === 1 ? 42 : 24);
        }
        // Center active row snaps 100% SOLID right on exact vocal consonant tVoice!
        if (solidId) {
            var S = addVec3D(comp, solidId, {
                tIn: t0, tOut: o.tOut, targetW: o.targetW || 1100, pos: [basePos[0], basePos[1], basePos[2] - 25],
                name: (o.name || solidId) + "_SOLID"
            });
            animHitZ(S, t0, [basePos[0], basePos[1], basePos[2] - 25], -420, -45, 3);
            animScalePunch(S, t0, 1.14, 3);
            return S;
        }
    }

    // Delicate vertical margin rails (Illustrator native vertical!)
    function addRails(comp, id, tIn, tOut, opacity) {
        var xs = [68, W - 68];
        for (var i = 0; i < 2; i++) {
            var R = addVec3D(comp, id, {
                tIn: tIn, tOut: tOut, targetH: 740,
                pos: [xs[i], H / 2, -20], blur: false, name: "Rail_" + id + "_" + i
            });
            safeKeys(MV.tr(R, "opacity"), [
                [snapF(tIn), 0], [snapF(tIn) + 3 / FPS, opacity || 50],
                [snapF(tOut) - 3 / FPS, opacity || 50], [snapF(tOut), 0]
            ], "linear");
        }
    }

    // LIVING FACE-VERIFIED CHARACTER PORTRAIT (Parallax Neon-Edge Echo Behind + Face-Safe Bold Crop + Optical Light Wrap!)
    function addLivingPortrait(comp, ft, o) {
        var t0 = snapF(o.tIn), tOut = Math.min(DUR, snapF(o.tOut));
        var s = (H * (o.hRatio || 3.0) / ft.height) * 100;
        var sx = o.flipX ? -s : s;

        // 1. Parallax Neon Contour Ghost behind character (breaks pasted-sticker stiffness!)
        if (o.ghostCol) {
            var G = comp.layers.add(ft);
            G.name = (o.name || "Portrait") + "_Ghost";
            G.inPoint = t0; G.outPoint = tOut;
            G.threeDLayer = true; G.motionBlur = true;
            G.blendingMode = BlendingMode.SCREEN;
            MV.tr(G, "scale").setValue([sx, s, 100]);
            var gx = o.flipX ? -34 : 34;
            var gp0 = [o.pos0[0] + gx * 2, o.pos0[1], o.pos0[2] + 30];
            var gp1 = [o.pos1[0] + gx,     o.pos1[1], o.pos1[2] + 30];
            var gp2 = [(o.pos2 || o.pos1)[0] + gx * 0.6, (o.pos2 || o.pos1)[1], (o.pos2 || o.pos1)[2] + 30];
            safeKeys(MV.tr(G, "position"), [[t0, gp0], [snapF(o.tLand || (t0 + 4 / FPS)), gp1], [tOut, gp2]], "out");
            MV.fx(G, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(G, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.ghostCol), "ADBE Tint-0003": 100});
            safeKeys(MV.tr(G, "opacity"), [[t0, 72], [t0 + 6 / FPS, 38], [tOut, 24]], "out");
        }

        // 2. Main Face-Verified Portrait
        var L = comp.layers.add(ft);
        L.name = o.name || "Portrait";
        L.inPoint = t0; L.outPoint = tOut;
        L.threeDLayer = true; L.motionBlur = true;
        MV.tr(L, "scale").setValue([sx, s, 100]);
        if (o.rotZ) L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(o.rotZ);
        if (o.tLand) {
            safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [snapF(o.tLand), o.pos1], [tOut, o.pos2 || o.pos1]], "out");
        } else {
            safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [tOut, o.pos1 || o.pos0]], "linear");
        }
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.monoAmt) {
            MV.fx(L, "ADBE Tint", {
                "ADBE Tint-0001": MV.hex("#06070D"),
                "ADBE Tint-0002": MV.hex("#E4ECFA"),
                "ADBE Tint-0003": o.monoAmt
            });
        }

        // 3. Foreground Optical Light-Leak Integration Wrap (wraps real photographic lens glow across portrait!)
        if (o.frontLeak) {
            var FL = comp.layers.add(o.frontLeak);
            FL.name = (o.name || "Portrait") + "_LightWrap";
            FL.audioEnabled = false;
            FL.startTime = t0;
            FL.inPoint = t0; FL.outPoint = tOut;
            FL.blendingMode = BlendingMode.SCREEN;
            var flS = Math.max(W / o.frontLeak.width, H / o.frontLeak.height) * 108;
            MV.tr(FL, "scale").setValue([flS, flS]);
            MV.tr(FL, "position").setValue([W / 2, H / 2]);
            MV.tr(FL, "opacity").setValue(o.frontLeakOp || 26);
        }
        return L;
    }

    // RAPID 1-ILLUSTRATION STATE-MORPHING PORTRAIT (Neon Line-Art on Obsidian <-> Black-Ink Line-Art on Off-White Paper!)
    function addLineArtPortrait(comp, ft, o) {
        var t0 = snapF(o.tIn), tOut = Math.min(DUR, snapF(o.tOut));
        var L = comp.layers.add(ft);
        L.name = o.name || "LineArtPortrait";
        L.inPoint = t0; L.outPoint = tOut;
        L.threeDLayer = true; L.motionBlur = true;
        var s = (H * (o.hRatio || 3.25) / ft.height) * 100;
        MV.tr(L, "scale").setValue([o.flipX ? -s : s, s, 100]);
        safeKeys(MV.tr(L, "position"), [
            [t0, o.pos0],
            [snapF(o.tLand || (t0 + 3 / FPS)), o.pos1 || o.pos0],
            [tOut, o.pos2 || o.pos1 || o.pos0]
        ], "out");

        if (o.mode === "ink") {
            // Editorial Black-Ink Architectural Line-Art over Off-White Paper (#F2F1EE)!
            L.blendingMode = BlendingMode.MULTIPLY;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 0, "ADBE Find Edges-0002": 0.0});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0A0A0E"), "ADBE Tint-0002": MV.hex("#FFFFFF"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 44);
        } else {
            // Neon Line-Art on Pitch Obsidian!
            L.blendingMode = BlendingMode.SCREEN;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.color || "#FF1E78"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 82);
        }
        return L;
    }

    // =================================================================
    // COMP 1: MV_World (Editorial Subtraction Surfaces: Pitch Obsidian + Optical Leaks / Off-White Paper / Localized Halftone Print!)
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_OBS);
    MV.solid(compWorld, C_OBS, "Base_Obsidian");

    function addLightLeak(comp, ft, tIn, tOut, opacity, flipX, name) {
        var durFt = ft.duration || 4.0;
        var cur = tIn;
        while (cur < tOut - 0.01) {
            var seg = Math.min(durFt, tOut - cur);
            var L = comp.layers.add(ft);
            L.name = (name || "LL") + "_" + Math.round(cur * 10);
            L.audioEnabled = false;
            L.startTime = cur;
            L.inPoint = snapF(cur);
            L.outPoint = Math.min(DUR, snapF(cur + seg + 0.04));
            L.blendingMode = BlendingMode.SCREEN;
            var s = Math.max(W / ft.width, H / ft.height) * 108;
            MV.tr(L, "scale").setValue([flipX ? -s : s, s]);
            MV.tr(L, "position").setValue([W / 2, H / 2]);
            MV.tr(L, "opacity").setValue(opacity || 52);
            cur += seg;
        }
    }

    // Curated Real Photographic Optical Light Leaks on Obsidian sections (NOTE: pure obsidian silence breath at 29.88..30.36 has ZERO leak!)
    addLightLeak(compWorld, ftLL_Teal,  0.00,  4.10, 50, false, "LL_IntroTeal");
    addLightLeak(compWorld, ftLL_Vio,   4.10,  6.12, 54, true,  "LL_TitleVio");
    addLightLeak(compWorld, ftLL_Mag,   6.12,  8.06, 56, false, "LL_C1Mag");
    addLightLeak(compWorld, ftLL_Rose, 13.50, 15.32, 62, true,  "LL_DanceRose");
    addLightLeak(compWorld, ftLL_Teal, 15.32, 17.84, 42, false, "LL_NoStopTeal");
    addLightLeak(compWorld, ftLL_Vio,  17.84, 20.26, 48, false, "LL_QueenVio");
    addLightLeak(compWorld, ftLL_Dbl,  20.26, 20.72, 74, false, "LL_D1Move1");
    addLightLeak(compWorld, ftLL_Mag,  23.40, 23.88, 66, true,  "LL_D1H1");
    addLightLeak(compWorld, ftLL_Vio,  25.60, 27.58, 58, false, "LL_D1End");
    addLightLeak(compWorld, ftLL_Mag,  27.58, 28.04, 72, false, "LL_D2Move1");
    addLightLeak(compWorld, ftLL_Teal, 30.36, 30.82, 64, true,  "LL_D2H1");
    addLightLeak(compWorld, ftLL_Dbl,  31.74, 32.20, 74, false, "LL_D2H4");
    addLightLeak(compWorld, ftLL_Vio,  32.88, 34.22, 46, false, "LL_D2Breath");
    addLightLeak(compWorld, ftLL_Rose, 34.22, 35.22, 68, false, "LL_FinaleRose");

    // High-speed Flash Pass optical sweeps right across structural pivots
    var passHits = [4.88, 12.50, 20.20, 24.70, 27.52, 32.14, 34.16];
    for (var pi = 0; pi < passHits.length; pi++) {
        addLightLeak(compWorld, ftLL_Flash, passHits[pi], passHits[pi] + 0.50, 78, (pi % 2 === 1), "LL_Pass_" + pi);
    }

    // --- BG MODE 2: EDITORIAL OFF-WHITE PAPER SHOCK CUTS (Tactile 13% Halftone Grain!) ---
    function addOffWhitePaper(tIn, tOut) {
        var bg = MV.solid(compWorld, C_WHT, "OffWhite_" + Math.round(tIn * 100));
        MV.span(bg, tIn, tOut);
        var ht = compWorld.layers.add(ftHalftone);
        MV.span(ht, tIn, tOut);
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(13);
    }
    addOffWhitePaper(12.56, 13.50); // ADDICTION 2nd + Black-Ink Line-Art Portrait!
    addOffWhitePaper(20.72, 21.16); // Drop 1 MOVE IT #2 (1-Beat Card Flip!)
    addOffWhitePaper(24.76, 25.60); // Drop 1 HIGHER #3 + Black-Ink Line-Art Portrait!
    addOffWhitePaper(28.04, 28.48); // Drop 2 MOVE IT #4 (Black-Ink Line-Art Portrait Duel!)
    addOffWhitePaper(30.82, 31.28); // Drop 2 HIGHER #2!
    addOffWhitePaper(32.20, 32.88); // Drop 2 HIGHER #5 Climax!

    // --- BG MODE 3: LOCALIZED MONOCHROME HALFTONE DOT-MATRIX PRINT (Exact Screenshot 2!) ---
    function addHalftonePrintCut(tIn, tOut, withHud, bgOp) {
        addAlleySlice(compWorld, tIn, tOut, bgOp || 68, "HT_Alley_" + Math.round(tIn * 100));
        var adj = MV.solid(compWorld, [1, 1, 1], "HT_Tint_" + Math.round(tIn * 100));
        adj.adjustmentLayer = true;
        MV.span(adj, tIn, tOut);
        MV.fx(adj, "ADBE Tint", {
            "ADBE Tint-0001": MV.hex("#040408"),
            "ADBE Tint-0002": MV.hex("#DFDCEB"),
            "ADBE Tint-0003": 98
        });
        MV.fx(adj, "ADBE Brightness & Contrast 2", {
            "ADBE Brightness & Contrast 2-0001": 14,
            "ADBE Brightness & Contrast 2-0002": 62
        });
        var ht = compWorld.layers.add(ftHalftone);
        MV.span(ht, tIn, tOut);
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(92);
        if (withHud) {
            var hd = compWorld.layers.add(ftHud);
            MV.span(hd, tIn, tOut);
            MV.tr(hd, "opacity").setValue(78);
        }
    }
    addHalftonePrintCut(8.06,  10.76, true,  72); // Chorus B halftone print cut
    addHalftonePrintCut(21.16, 22.97, false, 60); // Drop 1 TURN IT / TURN IT UP!
    addHalftonePrintCut(23.88, 24.76, false, 66); // Drop 1 HIGHER #2!
    addHalftonePrintCut(28.48, 29.88, false, 58); // Drop 2 TURN IT / TURN IT UP!
    addHalftonePrintCut(31.28, 31.74, false, 70); // Drop 2 HIGHER #3!

    // Local CRT Scanline accent strictly on Drop 1 TURN IT UP #2 (22.12..22.97)
    var crtL = compWorld.layers.add(ftCRT);
    MV.span(crtL, 22.12, 22.97);
    crtL.blendingMode = BlendingMode.MULTIPLY;
    MV.tr(crtL, "opacity").setValue(46);

    // Subtle cinema grain
    var grainL = MV.solid(compWorld, [1, 1, 1], "World_FilmGrain");
    grainL.adjustmentLayer = true;
    MV.fx(grainL, "ADBE Noise2", {"ADBE Noise2-0001": 2.6, "ADBE Noise2-0002": 0});

    // Brief 2-frame impact flash on Dark <-> Off-White inversions
    var flashTimes = [12.56, 20.72, 24.76, 28.04, 30.82, 32.20];
    var flashL = MV.solid(compWorld, [1, 1, 1], "World_Flash");
    flashL.blendingMode = BlendingMode.ADD;
    var fKeys = [[0, 0]];
    for (var fi = 0; fi < flashTimes.length; fi++) {
        var ftm = flashTimes[fi];
        fKeys.push([snapF(ftm) - 1 / FPS, 0]);
        fKeys.push([snapF(ftm), 62]);
        fKeys.push([snapF(ftm) + 2 / FPS, 0]);
    }
    safeKeys(MV.tr(flashL, "opacity"), fKeys, "linear");


    // =================================================================
    // COMP 2: MV_Kinetic3D (Cinema Camera + Native Illustrator .ai Vector Typography + Living Portraits!)
    // =================================================================
    var compK = MV.comp("MV_Kinetic3D", W, H, DUR, FPS, [0, 0, 0]);
    compK.motionBlur = true;
    compK.shutterAngle = 110;
    compK.shutterPhase = -55;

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

    // --- ULTRA-SELECTIVE MEASURED REAL-KICK ZOOM PUNCHES (ZERO vibration during drumless break 31.53..34.19!) ---
    var peakKicks = [
        [20.12, 175], [24.69, 250], [26.97, 220],
        [27.43, 180], [30.17, 230], [30.63, 290], [31.09, 320], [34.72, 260]
    ];
    var zKeys = [[0.00, 1777.78]];
    for (var ki = 0; ki < peakKicks.length; ki++) {
        var kt = peakKicks[ki][0], kamp = peakKicks[ki][1];
        zKeys.push([snapF(kt) - 1 / FPS, 1777.78]);
        zKeys.push([snapF(kt),           1777.78 + kamp]);
        zKeys.push([snapF(kt) + 4 / FPS, 1777.78]);
    }
    zKeys.push([DUR, 1777.78]);
    safeKeys(camZoom, zKeys, "out");

    // --- Composed Cinema Camera (Crisp section transitions + Single Signature 90° Whip at 9.18s!) ---
    safeKeys(MV.tr(camPos, "position"), [
        [0.00,  [960, 540,  -40]], [4.08,  [960, 540,  50]],
        [4.10,  [960, 540,  -90]], [4.90,  [960, 540,  10]], [4.92, [960, 540, -140]], [6.10, [960, 540, 50]],
        [6.12,  [980, 540,  -30]], [8.04,  [945, 540,  45]],
        [8.06,  [960, 540,  -40]], [9.14,  [960, 540,  10]], [9.26, [960, 540, 115]], [10.74, [960, 540, 160]],
        [10.76, [960, 540,  -20]], [12.54, [960, 540,  35]],
        [12.56, [960, 540, -150]], [12.68, [960, 540,  40]], [13.48, [960, 540, 105]],
        [13.50, [960, 540,  -40]], [15.30, [960, 540,  65]],
        [15.32, [950, 540,  -40]], [17.82, [975, 540,  50]],
        [17.84, [960, 545,  -30]], [20.24, [960, 535,  30]],
        // Drop 1
        [20.26, [890, 540,  -60]], [20.38, [960, 540,  25]], [20.72, [1030, 540, -60]], [20.84, [960, 540, 40]],
        [21.16, [960, 540,  -80]], [22.95, [960, 540,  75]],
        [22.97, [960, 540,  -20]], [23.38, [960, 540,   0]], [23.40, [960, 540, -70]], [25.58, [960, 540, 95]],
        [25.60, [960, 540,    0]], [27.56, [960, 540,  65]],
        // Drop 2
        [27.58, [960, 540,  -70]], [29.86, [960, 540,  80]],
        [29.88, [960, 540,  -10]], [30.34, [960, 540,  10]], // Pure calm breath!
        [30.36, [960, 540, -110]], [30.82, [960, 540,  30]], [31.28, [960, 540, -130]], [31.74, [960, 540, 40]], [32.20, [960, 540, 140]],
        [32.88, [960, 540,  -25]], [34.20, [960, 540,  30]], [34.22, [960, 540, -85]], [35.22, [960, 540, 55]]
    ], "out");

    safeKeys(camRot.property("ADBE Transform Group").property("ADBE Rotate Z"), [
        [0.00,   0], [8.06,   0],
        // Single signature 90-degree editorial camera rotation right at 9.18s!
        [9.12,   0], [9.26, -90], [10.74, -90],
        [10.76,  0], [30.34,  0],
        // Tension tilt strictly on Drop 2 5x HIGHER climax!
        [30.36, -3], [30.82,  3.5], [31.28, -4.5], [31.74, 3], [32.20, 0], [35.22, 0]
    ], "out");

    // -----------------------------------------------------------------
    // STAGE 1-2 (1.16..4.10s): VERTICAL <-> HORIZONTAL MONUMENTAL KANJI CONTRAST (Phony / Yoidore Shirazu Rail!)
    // -----------------------------------------------------------------
    var L2_motto = addVec3D(compK, "s2_motto_only", {tIn: 1.16, tOut: 4.10, targetW: 470, pos: [470, 325, -20]});
    animHitSlide(L2_motto, 1.16, [470, 325, -20], -140, 0, 18, 3);

    // Monumental single kanji hero kanji (560px tall native Illustrator vector with razor needle terminals!) + accent kana
    var L2_fuka = addVec3D(compK, "s2_fuka_kanji", {tIn: 1.88, tOut: 4.10, targetH: 560, pos: [930, 545, -60]});
    animHitZ(L2_fuka, 1.88, [930, 545, -60], -560, -45, 3);
    animScalePunch(L2_fuka, 1.88, 1.16, 3);

    var L2_ku = addVec3D(compK, "s2_ku", {tIn: 2.02, tOut: 4.10, targetH: 195, pos: [1195, 725, -80]});
    animHitSlide(L2_ku, 2.02, [1195, 725, -80], 0, 90, 0, 3);

    // Native Illustrator Vertical OpenType vertical phrase sliding cleanly down right column!
    var L2_tsure = addVec3D(compK, "s2_tsure_v", {tIn: 2.80, tOut: 4.10, targetH: 720, pos: [1480, 540, -70]});
    animHitSlide(L2_tsure, 2.80, [1480, 540, -70], 0, -180, 0, 3);

    // -----------------------------------------------------------------
    // STAGE 3 (4.10..6.12s): BEYOND-THE-WAY 5-ROW CASCADE "NEON" (Center Snaps Solid!) -> Razor "ADDICTION" Slam!
    // -----------------------------------------------------------------
    addCascade5Row(compK, "s3_neon_wire", "s3_neon_sol", {
        tVoice: 4.10, tOut: 4.92, targetW: 1080, pos: [960, 540, -40], offsetsY: [-290, -145, 0, 145, 290], name: "S3_NEON"
    });

    // Magenta vector outline echo + Infinite-zoom Solid White Stencil "ADDICTION" right on 4.92s!
    var L3out = addVec3D(compK, "s3_add_out", {tIn: 4.92, tOut: 6.12, targetW: 1360, pos: [978, 556, 20]});
    animHitZ(L3out, 4.92, [978, 556, 20], -520, -25, 3);
    safeKeys(MV.tr(L3out, "opacity"), [[snapF(4.92), 75], [5.50, 28], [6.12, 0]], "linear");

    var L3b = addVec3D(compK, "s3_addict", {tIn: 4.92, tOut: 6.12, targetW: 1360, pos: [960, 540, -60]});
    animHitZ(L3b, 4.92, [960, 540, -60], -600, -55, 3);
    animScalePunch(L3b, 4.92, 1.15, 3);

    // -----------------------------------------------------------------
    // STAGE 4 (6.12..8.06s): LIVING PORTRAIT RIGHT + VERTICAL vertical phrase + STAGGERED 2-BEAT GIANT kanji A -> B!
    // -----------------------------------------------------------------
    addLivingPortrait(compK, ftJsna, {
        name: "S4_LivingFaceRight", tIn: 6.12, tOut: 8.06, tLand: 6.26,
        hRatio: 3.00, pos0: [1430, 1825, 0], pos1: [1325, 1810, 0], pos2: [1285, 1795, -40],
        ghostCol: "#00DCFF", frontLeak: ftLL_Mag, frontLeakOp: 24
    });
    addRails(compK, "rail_c1", 6.12, 8.06, 48);

    // Vertical Japanese vertical phrase on far left column (breaks horizontal monotony!)
    var L4a = addVec3D(compK, "s4_tome_v", {tIn: 6.12, tOut: 8.06, targetH: 700, pos: [265, 540, -130]});
    animHitSlide(L4a, 6.12, [265, 540, -130], 0, -160, 0, 3);

    // Staggered 2-Beat Monumental Kanji Slam: kanji A (7.20s) + B (7.52s)
    var L4_sho = addVec3D(compK, "s4_sho", {tIn: 7.20, tOut: 8.06, targetH: 380, pos: [585, 435, -180]});
    animHitZ(L4_sho, 7.20, [585, 435, -180], -560, -30, 3);
    animScalePunch(L4_sho, 7.20, 1.18, 3);

    var L4_do = addVec3D(compK, "s4_do", {tIn: 7.52, tOut: 8.06, targetH: 380, pos: [815, 675, -200]});
    animHitZ(L4_do, 7.52, [815, 675, -200], -560, -35, 3);
    animScalePunch(L4_do, 7.52, 1.18, 3);

    // -----------------------------------------------------------------
    // STAGE 5 (8.06..10.76s): MONOCHROME HALFTONE PRINT + RAZOR FLAT MINCHO + 90° WHIP AT 9.18s!
    // -----------------------------------------------------------------
    var L5a = addVec3D(compK, "s5_karada", {tIn: 8.06, tOut: 9.18, targetW: 840, pos: [960, 540, -40]});
    animHitZ(L5a, 8.06, [960, 540, -40], -480, -24, 3);

    var L5b = addVec3D(compK, "s5_kake", {tIn: 9.18, tOut: 10.76, targetW: 940, pos: [960, 540, -80], rotZ: -90});
    animHitZ(L5b, 9.18, [960, 540, -80], -580, -48, 3);

    // -----------------------------------------------------------------
    // STAGE 6 (10.76..12.56s): MACRO-EYE CINEMA SLIT + "ELECTRIC" (10.76s) / "SENSATION" (11.48s)
    // -----------------------------------------------------------------
    var eyeSlit = compK.layers.add(ftE01a);
    eyeSlit.name = "S6_EyeSlit";
    eyeSlit.inPoint = snapF(10.76); eyeSlit.outPoint = snapF(12.56);
    eyeSlit.threeDLayer = true; eyeSlit.motionBlur = true;
    var sE6 = (W * 1.06 / ftE01a.width) * 100;
    MV.tr(eyeSlit, "scale").setValue([sE6, sE6, 100]);
    safeKeys(MV.tr(eyeSlit, "position"), [[snapF(10.76), [960, 540, 40]], [snapF(12.56), [960, 540, -45]]], "linear");
    var mSlit = MV.solid(compK, [1, 1, 1], "S6_SlitMatte", W, 315);
    MV.span(mSlit, 10.76, 12.56);
    mSlit.threeDLayer = true;
    MV.tr(mSlit, "position").setValue([960, 540, 40]);
    safeKeys(MV.tr(mSlit, "scale"), [[snapF(10.76), [100, 0, 100]], [snapF(10.76) + 4 / FPS, [100, 100, 100]]], "out");
    MV.matte(eyeSlit, mSlit, "alpha");

    var L6a = addVec3D(compK, "s6_elec", {tIn: 10.76, tOut: 12.56, targetW: 980, pos: [740, 260, -80]});
    animHitSlide(L6a, 10.76, [740, 260, -80], -280, 0, 24, 3);

    var L6b = addVec3D(compK, "s6_sens", {tIn: 11.48, tOut: 12.56, targetW: 1120, pos: [1095, 815, -110]});
    animHitSlide(L6b, 11.48, [1095, 815, -110], 280, 0, -24, 3);

    // -----------------------------------------------------------------
    // STAGE 7 (12.56..13.50s): OFF-WHITE PAPER + BLACK-INK LINE-ART PORTRAIT + MATTE BLACK "ADDICTION"!
    // -----------------------------------------------------------------
    addLineArtPortrait(compK, ftJsna, {
        name: "S7_InkLinePortrait", mode: "ink", tIn: 12.56, tOut: 13.50, tLand: 12.68,
        hRatio: 3.15, pos0: [1260, 1890, 40], pos1: [1210, 1870, 20], pos2: [1175, 1855, 0], opacity: 28
    });
    var L7 = addVec3D(compK, "s7_add_blk", {tIn: 12.56, tOut: 13.50, targetW: 1460, pos: [960, 540, -60]});
    animHitZ(L7, 12.56, [960, 540, -60], 920, -110, 3);

    // -----------------------------------------------------------------
    // STAGE 8 (13.50..15.32s): WORD-MEANING 4f MOSAIC SHATTER hero word + 5-ROW "DANCING" CASCADE!
    // -----------------------------------------------------------------
    // 4-frame Mosaic breakup handoff strictly on hero word (Phony word-meaning FX rail!)
    var L8_mos = addVec3D(compK, "s8_kowa_main", {tIn: 13.50, tOut: 13.50 + 4 / FPS, targetW: 660, pos: [650, 365, -40], name: "S8_KowaMosaic"});
    var mosFx = MV.fx(L8_mos, "ADBE Mosaic", {"ADBE Mosaic-0003": 1});
    safeKeys(MV.findProp(mosFx, "ADBE Mosaic-0001"), [[snapF(13.50), 22], [snapF(13.50) + 4 / FPS, 96]], "out");
    safeKeys(MV.findProp(mosFx, "ADBE Mosaic-0002"), [[snapF(13.50), 14], [snapF(13.50) + 4 / FPS, 64]], "out");
    animHitSlide(L8_mos, 13.50, [650, 365, -40], -120, 0, 10, 3);

    // Razor-sharp infinite vector hero word takes over cleanly at frame +4!
    var L8_clean = addVec3D(compK, "s8_kowa_main", {tIn: 13.50 + 4 / FPS, tOut: 15.32, targetW: 660, pos: [650, 365, -40]});
    safeKeys(MV.tr(L8_clean, "position"), [[snapF(13.50) + 4 / FPS, [650, 365, -40]], [snapF(15.32), [668, 365, -55]]], "linear");

    var L8_hodo = addVec3D(compK, "s8_hodo", {tIn: 13.86, tOut: 15.32, targetW: 250, pos: [1105, 405, -45]});
    animHitSlide(L8_hodo, 13.86, [1105, 405, -45], 60, 0, 8, 2);

    // 5-Row Wireframe Cascade -> Blazing Hot-Magenta Solid "DANCING" snaps on 14.32s!
    addCascade5Row(compK, "s8_danc_out", "s8_dancing", {
        tVoice: 14.32, tOut: 15.32, targetW: 1240, pos: [1010, 650, -80], offsetsY: [-250, -125, 0, 125, 250], name: "S8_DANC"
    });

    // -----------------------------------------------------------------
    // STAGE 9 (15.32..17.84s): LIVING MONOCHROME EXTREME CLOSE-UP LEFT + VERTICAL vertical phrase + STENCIL "horizontal phrase"!
    // -----------------------------------------------------------------
    addLivingPortrait(compK, ftJsna, {
        name: "S9_LivingMonoFaceLeft", tIn: 15.32, tOut: 17.84, tLand: 15.46,
        hRatio: 3.80, flipX: true,
        pos0: [540, 2245, 0], pos1: [640, 2230, 0], pos2: [680, 2215, -40],
        monoAmt: 74, ghostCol: "#FF1E78", frontLeak: ftLL_Teal, frontLeakOp: 22
    });
    addRails(compK, "rail_c2", 15.32, 17.84, 48);

    // Native Illustrator Vertical vertical phrase upper-right column (zero overlap with horizontal horizontal phrase or right rail!)
    var L9a = addVec3D(compK, "s9_dare_v", {tIn: 15.32, tOut: 17.84, targetH: 350, pos: [1630, 325, -130]});
    animHitSlide(L9a, 15.32, [1630, 325, -130], 0, -140, 0, 3);

    var L9b = addVec3D(compK, "s9_jama", {tIn: 16.46, tOut: 17.84, targetW: 880, pos: [1120, 685, -185]});
    animHitZ(L9b, 16.46, [1120, 685, -185], -580, -42, 3);
    animScalePunch(L9b, 16.46, 1.14, 3);

    // -----------------------------------------------------------------
    // STAGE 10 (17.84..20.26s): EDITORIAL BACK-SHOULDER POSTER + 5-HIT CINZEL BLACK "QUEEN OF THE NIGHT"
    // -----------------------------------------------------------------
    addLivingPortrait(compK, ftE04a, {
        name: "S10_BackPoster", tIn: 17.84, tOut: 20.26, tLand: 18.02,
        hRatio: 2.05, pos0: [960, 1180, 40], pos1: [960, 1120, 10], pos2: [960, 1090, -20],
        monoAmt: 22, ghostCol: "#00DCFF", frontLeak: ftLL_Vio, frontLeakOp: 22
    });
    var qScrim = MV.solid(compK, C_OBS, "S10_QScrim", 1320, 300);
    qScrim.inPoint = snapF(18.90); qScrim.outPoint = snapF(20.26);
    qScrim.threeDLayer = true;
    MV.tr(qScrim, "position").setValue([960, 540, -120]);
    var qm = qScrim.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var qsh = new Shape(); qsh.vertices = [[60, 40], [1260, 40], [1260, 260], [60, 260]]; qsh.closed = true;
    qm.property("ADBE Mask Shape").setValue(qsh);
    qm.property("ADBE Mask Feather").setValue([140, 80]);
    MV.tr(qScrim, "opacity").setValue(64);

    var L10a = addVec3D(compK, "s10_tonight", {tIn: 17.84, tOut: 20.26, targetW: 460, pos: [470, 300, -100]});
    animHitSlide(L10a, 17.84, [470, 300, -100], -140, 0, 12, 3);

    var L10b = addVec3D(compK, "s10_imthe", {tIn: 18.50, tOut: 20.26, targetW: 360, pos: [1410, 355, -110]});
    animHitSlide(L10b, 18.50, [1410, 355, -110], 140, 0, -12, 3);

    var L10c = addVec3D(compK, "s10_queen", {tIn: 18.90, tOut: 20.26, targetW: 1120, pos: [960, 540, -160]});
    animHitZ(L10c, 18.90, [960, 540, -160], -560, -35, 3);
    animScalePunch(L10c, 18.90, 1.15, 3);

    var L10d = addVec3D(compK, "s10_ofthe", {tIn: 19.36, tOut: 20.26, targetW: 350, pos: [650, 745, -130]});
    animHitSlide(L10d, 19.36, [650, 745, -130], 0, 85, 0, 2);

    var L10e = addVec3D(compK, "s10_night", {tIn: 19.74, tOut: 20.26, targetW: 590, pos: [1195, 745, -170]});
    animHitZ(L10e, 19.74, [1195, 745, -170], -520, -35, 3);


    // =================================================================
    // DROP 1 (20.26..27.58s) - EVERY STUTTER SYLLABLE LOCKED + RAPID STATE-MORPHING RELAY!
    // =================================================================
    // 20.26: Move it #1 (Obsidian + 3-Row Wireframe Cascade + Solid Snap)
    addCascade5Row(compK, "d_move_wire", "d_move_sol", {
        tVoice: 20.26, tOut: 20.72, targetW: 1160, pos: [960, 540, -70], offsetsY: [-250, -125, 0, 125, 250], name: "D1_M1"
    });

    // 20.72: Move it #2 (1-Beat OFF-WHITE PAPER CARD FLIP + Macro Eye Slit + Matte-Black MOVE IT!)
    var d1Eye = compK.layers.add(ftE01a);
    d1Eye.name = "D1_M2_EyeStrip";
    d1Eye.inPoint = snapF(20.72); d1Eye.outPoint = snapF(21.16);
    d1Eye.threeDLayer = true; d1Eye.blendingMode = BlendingMode.MULTIPLY;
    var sD1s = (W * 1.05 / ftE01a.width) * 100;
    MV.tr(d1Eye, "scale").setValue([sD1s, sD1s, 100]);
    MV.tr(d1Eye, "position").setValue([960, 540, 30]);
    MV.tr(d1Eye, "opacity").setValue(24);
    var D1m2 = addVec3D(compK, "d_move_blk", {tIn: 20.72, tOut: 21.16, targetW: 1240, pos: [960, 540, -120]});
    animHitSlide(D1m2, 20.72, [960, 540, -120], 380, 0, -25, 3);

    // 21.16: "Turn it" -> 21.52: "turn it up" -> 22.12: "Turn it up" (Cyan Line-Art Flash!)
    var D1t1a = addVec3D(compK, "d_turn_short", {tIn: 21.16, tOut: 22.12, targetW: 880, pos: [740, 385, -70]});
    animHitSlide(D1t1a, 21.16, [740, 385, -70], -300, 0, 20, 2);

    var D1t1b = addVec3D(compK, "d_turn", {tIn: 21.52, tOut: 22.12, targetW: 1160, pos: [1060, 640, -110]});
    animHitZ(D1t1b, 21.52, [1060, 640, -110], -560, -40, 3);

    addLineArtPortrait(compK, ftJsna, {
        name: "D1_CyanLinePortrait", mode: "neon", color: "#00DCFF", tIn: 22.12, tOut: 22.97, tLand: 22.24,
        hRatio: 3.30, pos0: [960, 1960, 70], pos1: [960, 1920, 40], pos2: [960, 1890, 10], opacity: 72
    });
    var D1t2 = addVec3D(compK, "d_turn_cyn", {tIn: 22.12, tOut: 22.97, targetW: 1260, pos: [960, 540, -120]});
    animHitSlide(D1t2, 22.12, [960, 540, -120], 0, 240, 0, 3);

    // 22.97: Vertical vertical breath word breath -> 23.40 H1 (Obsidian) -> 23.88 H2 (Halftone + Macro Eye) -> 24.76 H3 (Off-White + Ink Portrait!)
    var D1mo = addVec3D(compK, "d_motto_v", {tIn: 22.97, tOut: 23.40, targetH: 520, pos: [960, 540, -60]});
    animHitZ(D1mo, 22.97, [960, 540, -60], -420, -25, 2);

    var D1h1 = addVec3D(compK, "d_higher", {tIn: 23.40, tOut: 23.88, targetW: 1180, pos: [960, 540, -80]});
    animHitZ(D1h1, 23.40, [960, 540, -80], -580, -40, 3);

    var D1h2 = addVec3D(compK, "d_higher_mg", {tIn: 23.88, tOut: 24.76, targetW: 1320, pos: [960, 540, -120]});
    animHitZ(D1h2, 23.88, [960, 540, -120], -640, -55, 3);
    animScalePunch(D1h2, 23.88, 1.16, 3);

    addLineArtPortrait(compK, ftJsna, {
        name: "D1_H3_InkPortrait", mode: "ink", tIn: 24.76, tOut: 25.60, tLand: 24.88,
        hRatio: 3.10, flipX: true, pos0: [720, 1875, 40], pos1: [770, 1860, 20], pos2: [800, 1850, 0], opacity: 38
    });
    var D1h3 = addVec3D(compK, "d_higher_dk", {tIn: 24.76, tOut: 25.60, targetW: 1480, pos: [960, 540, -140]});
    animHitZ(D1h3, 24.76, [960, 540, -140], 960, -110, 3);

    // 25.60 / 26.02 / 26.48: Cumulative WE / DON'T / STOP on Pure Obsidian -> 26.94 Macro Eyes + TONIGHT!
    var D1w1 = addVec3D(compK, "d_we",   {tIn: 25.60, tOut: 26.94, targetW: 430, pos: [620, 320, -80]});
    animHitZ(D1w1, 25.60, [620, 320, -80], -500, -18, 3);

    var D1w2 = addVec3D(compK, "d_dont", {tIn: 26.02, tOut: 26.94, targetW: 860, pos: [1140, 530, -110]});
    animHitSlide(D1w2, 26.02, [1140, 530, -110], 320, 0, -22, 3);

    var D1w3 = addVec3D(compK, "d_stop", {tIn: 26.48, tOut: 26.94, targetW: 760, pos: [760, 740, -140]});
    animHitZ(D1w3, 26.48, [760, 740, -140], -560, -28, 3);

    var chD1 = compK.layers.add(ftE01a);
    chD1.name = "D1_MacroEyes";
    chD1.inPoint = snapF(26.94); chD1.outPoint = snapF(27.58);
    chD1.threeDLayer = true; chD1.motionBlur = true;
    var sD1e = (W * 1.18 / ftE01a.width) * 100;
    MV.tr(chD1, "scale").setValue([sD1e, sD1e, 100]);
    safeKeys(MV.tr(chD1, "position"), [[snapF(26.94), [960, 490, 30]], [snapF(27.58), [960, 455, -50]]], "out");

    var D1w4 = addVec3D(compK, "d_tonight", {tIn: 26.94, tOut: 27.58, targetW: 1380, pos: [960, 755, -200]});
    animHitZ(D1w4, 26.94, [960, 755, -200], -620, -65, 3);


    // =================================================================
    // DROP 2 (27.58..35.22s) - NEON vs INK LINE-ART DUEL + SILENCE BREATH + 5x HIGHER CLIMAX + LIVING FINALE!
    // =================================================================
    // 27.58: Move it #3 (Obsidian + Hot-Magenta Neon Line-Art Portrait!)
    addLineArtPortrait(compK, ftJsna, {
        name: "D2_M3_NeonLine", mode: "neon", color: "#FF1E78", tIn: 27.58, tOut: 28.04, tLand: 27.68,
        hRatio: 3.30, pos0: [960, 1970, 80], pos1: [960, 1930, 50], pos2: [960, 1900, 20], opacity: 86
    });
    var D2m3 = addVec3D(compK, "d_move_sol", {tIn: 27.58, tOut: 28.04, targetW: 1200, pos: [960, 540, -100]});
    animHitZ(D2m3, 27.58, [960, 540, -100], -580, -40, 3);

    // 28.04: Move it #4 (OFF-WHITE PAPER + BLACK-INK LINE-ART PORTRAIT FLIPPED X + Matte-Black MOVE IT!)
    addLineArtPortrait(compK, ftJsna, {
        name: "D2_M4_InkLine", mode: "ink", tIn: 28.04, tOut: 28.48, tLand: 28.14,
        hRatio: 3.30, flipX: true, pos0: [960, 1970, 80], pos1: [960, 1930, 50], pos2: [960, 1900, 20], opacity: 52
    });
    var D2m4 = addVec3D(compK, "d_move_blk", {tIn: 28.04, tOut: 28.48, targetW: 1260, pos: [960, 540, -120]});
    animHitSlide(D2m4, 28.04, [960, 540, -120], -380, 0, 28, 3);

    // 28.48 / 28.82 / 29.44: 3-Beat Ascending Staircase TURN IT -> TURN IT UP -> TURN IT UP over Cyan Line-Art + Halftone!
    addLineArtPortrait(compK, ftJsna, {
        name: "D2_TurnCyanLine", mode: "neon", color: "#00DCFF", tIn: 28.48, tOut: 29.88, tLand: 28.60,
        hRatio: 3.25, pos0: [1120, 1960, 85], pos1: [1040, 1920, 55], pos2: [960, 1890, 25], opacity: 66
    });
    var D2t1 = addVec3D(compK, "d_turn_short", {tIn: 28.48, tOut: 29.44, targetW: 860, pos: [680, 345, -80]});
    animHitSlide(D2t1, 28.48, [680, 345, -80], -280, 0, 20, 2);

    var D2t2 = addVec3D(compK, "d_turn", {tIn: 28.82, tOut: 29.44, targetW: 1180, pos: [1080, 625, -110]});
    animHitZ(D2t2, 28.82, [1080, 625, -110], -560, -40, 3);

    var D2t3 = addVec3D(compK, "d_turn_cyn", {tIn: 29.44, tOut: 29.88, targetW: 1320, pos: [960, 540, -130]});
    animHitSlide(D2t3, 29.44, [960, 540, -130], 0, 260, 0, 3);

    // 29.88..30.36: PURE OBSIDIAN SILENCE-CONTRAST BREATH (Yoidore Shirazu 00:41 rail!) -> Single Vertical vertical breath word
    var D2mo = addVec3D(compK, "d_motto_v", {tIn: 29.88, tOut: 30.36, targetH: 600, pos: [960, 540, -60]});
    animHitZ(D2mo, 29.88, [960, 540, -60], -420, -30, 3);

    // 30.36 / 30.82 / 31.28 / 31.74 / 32.20: 5x HIGHER RAPID STATE-MORPHING EXPLOSION (ALL 5 VOCAL HITS LOCKED!)
    // H1 (30.36): Obsidian + White Stencil HIGHER
    var D2h1 = addVec3D(compK, "d_higher", {tIn: 30.36, tOut: 30.82, targetW: 1200, pos: [960, 540, -100]});
    animHitZ(D2h1, 30.36, [960, 540, -100], -580, -45, 2);

    // H2 (30.82): Off-White Paper + Black-Ink Line-Art Portrait + Matte-Black HIGHER
    addLineArtPortrait(compK, ftJsna, {
        name: "D2_H2_InkLine", mode: "ink", tIn: 30.82, tOut: 31.28, tLand: 30.90,
        hRatio: 3.40, pos0: [960, 2000, 60], pos1: [960, 1965, 30], pos2: [960, 1945, 10], opacity: 44
    });
    var D2h2 = addVec3D(compK, "d_higher_dk", {tIn: 30.82, tOut: 31.28, targetW: 1340, pos: [960, 540, -120]});
    animHitZ(D2h2, 30.82, [960, 540, -120], 860, -90, 2);

    // H3 (31.28): Halftone Dot-Matrix Print + Hot-Magenta HIGHER
    var D2h3 = addVec3D(compK, "d_higher_mg", {tIn: 31.28, tOut: 31.74, targetW: 1420, pos: [960, 540, -130]});
    animHitZ(D2h3, 31.28, [960, 540, -130], -640, -55, 2);

    // H4 (31.74): Obsidian + 5-Row Wireframe-to-Solid HIGHER Cascade + Hot-Magenta Line-Art Portrait!
    addLineArtPortrait(compK, ftJsna, {
        name: "D2_H4_NeonLine", mode: "neon", color: "#FF1E78", tIn: 31.74, tOut: 32.20, tLand: 31.82,
        hRatio: 3.50, flipX: true, pos0: [960, 2040, 70], pos1: [960, 2010, 40], pos2: [960, 1990, 20], opacity: 78
    });
    addCascade5Row(compK, "d_higher_wire", "d_higher", {
        tVoice: 31.74, tOut: 32.20, targetW: 1460, pos: [960, 540, -130], offsetsY: [-270, -135, 0, 135, 270], name: "D2_H4"
    });

    // H5 (32.20): Off-White Paper Climax + Giant Matte-Black HIGHER (1580px infinite vector!)
    var D2h5 = addVec3D(compK, "d_higher_dk", {tIn: 32.20, tOut: 32.88, targetW: 1580, pos: [960, 540, -150]});
    animHitZ(D2h5, 32.20, [960, 540, -150], 980, -120, 3);

    // 32.88..34.22: Drumless Quiet Breath WE / DON'T / STOP on Pure Obsidian (ZERO kick vibration!)
    var D2w1 = addVec3D(compK, "d_we",   {tIn: 32.88, tOut: 34.22, targetW: 440, pos: [620, 320, -80]});
    animHitZ(D2w1, 32.88, [620, 320, -80], -500, -18, 3);

    var D2w2 = addVec3D(compK, "d_dont", {tIn: 33.32, tOut: 34.22, targetW: 880, pos: [1150, 525, -110]});
    animHitSlide(D2w2, 33.32, [1150, 525, -110], -320, 0, 22, 3);

    var D2w3 = addVec3D(compK, "d_stop", {tIn: 33.76, tOut: 34.22, targetW: 780, pos: [770, 740, -140]});
    animHitZ(D2w3, 33.76, [770, 740, -140], -560, -28, 3);

    // 34.22..35.22: GRAND FINALE — Living Symmetrical Face-Verified Bold Portrait + Rose Optical Light Wrap + Giant TONIGHT!
    addLivingPortrait(compK, ftJsna, {
        name: "D2_LivingFinale", tIn: 34.22, tOut: 35.22, tLand: 34.34,
        hRatio: 3.20, pos0: [960, 1950, 30], pos1: [960, 1900, 0], pos2: [960, 1875, -45],
        ghostCol: "#FF1E78", frontLeak: ftLL_Rose, frontLeakOp: 28
    });
    var D2w4 = addVec3D(compK, "d_tonight", {tIn: 34.22, tOut: 35.22, targetW: 1420, pos: [960, 775, -200]});
    animHitZ(D2w4, 34.22, [960, 775, -200], -640, -65, 3);
    animScalePunch(D2w4, 34.22, 1.15, 3);


    // =================================================================
    // COMP 3: MV_Master (Audio + World + Kinetic3D + Horizontal & Vertical Slit-Blur Whips + Optics FOV + 3f Glitch + Cinescope!)
    // =================================================================
    var compMaster = MV.comp(OUT_NAME + "_MAIN", W, H, DUR, FPS, C_OBS);

    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON";
    aL.startTime = -T0_AUDIO;
    aL.inPoint = 0; aL.outPoint = DUR;

    compMaster.layers.add(compWorld).name = "Layer_World";
    compMaster.layers.add(compK).name = "Layer_Kinetic3D";

    // --- HIGH-VELOCITY PRO TRANSITIONS (Horizontal 90° + Vertical 0° Slit-Blur Whips + Optics FOV + 3f Glitch!) ---
    var adjTrans = MV.solid(compMaster, [1, 1, 1], "Master_KineticImpacts");
    adjTrans.adjustmentLayer = true;

    // 1. Horizontal Whip Blur (90°) on major horizontal cuts
    var whipH = [4.92, 12.56, 20.26, 24.76, 27.58, 30.82, 32.20, 34.22];
    var dbHKeys = [[0, 0]], optKeys = [[0, 0]];
    for (var wi = 0; wi < whipH.length; wi++) {
        var wt = snapF(whipH[wi]);
        dbHKeys.push([wt - 2 / FPS, 0]);
        dbHKeys.push([wt, 155]);
        dbHKeys.push([wt + 3 / FPS, 0]);
        optKeys.push([wt - 2 / FPS, 0]);
        optKeys.push([wt, 72]);
        optKeys.push([wt + 4 / FPS, 0]);
    }
    dbHKeys.push([DUR, 0]); optKeys.push([DUR, 0]);
    var dbHFx = MV.fx(adjTrans, "ADBE Motion Blur", {"ADBE Motion Blur-0001": 90});
    safeKeys(MV.findProp(dbHFx, "ADBE Motion Blur-0002"), dbHKeys, "out");

    // 2. Vertical Slit-Blur Whip (0°) on vertical typography & Drop TURN IT UP slams!
    var whipV = [2.80, 9.18, 22.12, 29.44];
    var dbVKeys = [[0, 0]];
    for (var vi = 0; vi < whipV.length; vi++) {
        var vt = snapF(whipV[vi]);
        dbVKeys.push([vt - 1 / FPS, 0]);
        dbVKeys.push([vt, 145]);
        dbVKeys.push([vt + 3 / FPS, 0]);
    }
    dbVKeys.push([DUR, 0]);
    var dbVFx = MV.fx(adjTrans, "ADBE Motion Blur", {"ADBE Motion Blur-0001": 0});
    safeKeys(MV.findProp(dbVFx, "ADBE Motion Blur-0002"), dbVKeys, "out");

    // 3. Optics Compensation FOV Snap
    var optFx = MV.fx(adjTrans, "ADBE Optics Compensation", {"ADBE Optics Compensation-0002": 1});
    safeKeys(MV.findProp(optFx, "ADBE Optics Compensation-0001"), optKeys, "out");

    // 4. Crisp 3-frame Horizontal Scanline Glitch strictly on 7 razor accents
    var dispMapComp = MV.comp("MV_GlitchMap", W, H, DUR, FPS, [0.5, 0.5, 0.5]);
    var gSol = MV.solid(dispMapComp, [0.5, 0.5, 0.5], "GlitchBlocks");
    MV.fx(gSol, "ADBE Fractal Noise", {
        "ADBE Fractal Noise-0002": 1,
        "ADBE Fractal Noise-0004": 260,
        "ADBE Fractal Noise-0009": 0,
        "ADBE Fractal Noise-0011": 1200,
        "ADBE Fractal Noise-0012": 24,
        "ADBE Fractal Noise-0015": 1
    });
    MV.expr(MV.findProp(gSol.property("ADBE Effect Parade").property(1), "ADBE Fractal Noise-0023"), "time * 900;");
    var gMapL = compMaster.layers.add(dispMapComp);
    gMapL.enabled = false;
    var dispFx = MV.fx(adjTrans, "ADBE Displacement Map", {
        "ADBE Displacement Map-0001": gMapL.index,
        "ADBE Displacement Map-0002": 5,
        "ADBE Displacement Map-0004": 5,
        "ADBE Displacement Map-0005": 0,
        "ADBE Displacement Map-0007": 1
    });
    var gHits = [6.12, 10.76, 13.50, 14.32, 20.26, 27.58, 31.28];
    var gKeys = [[0, 0]];
    for (var gi = 0; gi < gHits.length; gi++) {
        var gt = snapF(gHits[gi]);
        gKeys.push([gt - 1 / FPS, 0]);
        gKeys.push([gt, 125]);
        gKeys.push([gt + 3 / FPS, 0]);
    }
    gKeys.push([DUR, 0]);
    safeKeys(MV.findProp(dispFx, "ADBE Displacement Map-0003"), gKeys, "out");

    // 5. Surgical 3-frame micro RGB split ONLY on 6 structural shock impacts
    var rgbHits = [4.92, 12.56, 20.26, 27.58, 32.20, 34.22];
    for (var rh = 0; rh < rgbHits.length; rh++) {
        var tHit = snapF(rgbHits[rh]);
        var rDup = compMaster.layers.add(compK);
        rDup.inPoint = tHit; rDup.outPoint = tHit + 3 / FPS;
        rDup.blendingMode = BlendingMode.ADD;
        MV.fx(rDup, "ADBE Shift Channels", {"ADBE Shift Channels-0002": 2, "ADBE Shift Channels-0003": 10, "ADBE Shift Channels-0004": 10});
        safeKeys(MV.tr(rDup, "position"), [[tHit, [W / 2 - 10, H / 2]], [tHit + 3 / FPS, [W / 2, H / 2]]], "out");
        safeKeys(MV.tr(rDup, "opacity"), [[tHit, 42], [tHit + 3 / FPS, 0]], "linear");

        var cDup = compMaster.layers.add(compK);
        cDup.inPoint = tHit; cDup.outPoint = tHit + 3 / FPS;
        cDup.blendingMode = BlendingMode.ADD;
        MV.fx(cDup, "ADBE Shift Channels", {"ADBE Shift Channels-0002": 10, "ADBE Shift Channels-0003": 3, "ADBE Shift Channels-0004": 4});
        safeKeys(MV.tr(cDup, "position"), [[tHit, [W / 2 + 10, H / 2]], [tHit + 3 / FPS, [W / 2, H / 2]]], "out");
        safeKeys(MV.tr(cDup, "opacity"), [[tHit, 42], [tHit + 3 / FPS, 0]], "linear");
    }

    // Pure-black theatrical cinescope bars (96px top & bottom)
    var barTop = MV.solid(compMaster, [0, 0, 0], "Cinescope_Top", W, 96);
    MV.tr(barTop, "position").setValue([W / 2, 48]);
    var barBot = MV.solid(compMaster, [0, 0, 0], "Cinescope_Bot", W, 96);
    MV.tr(barBot, "position").setValue([W / 2, H - 48]);

    var stills = [];
    var stList = P.stills || [];
    for (var sti = 0; sti < stList.length; sti++) {
        var stt = stList[sti];
        var snm = "still_" + ("0000" + Math.round(stt * 100)).slice(-5) + ".png";
        stills.push(MV.still(compMaster, stt, out(snm)));
    }
    var renderOut = null;
    if (P.render) renderOut = MV.addRender(compMaster, out(OUT_NAME + ".mp4"), P.render).file;
    var aep = MV.save(out(OUT_NAME + ".aep"));
    if (typeof mvlog === "function") mvlog("V6 Illustrator-Vector Pro-Rail master comp complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = { aep: aep, comp: compMaster.name, render: renderOut, stills: stills };
    }
})();
