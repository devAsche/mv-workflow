// build_neon_v5.jsx - Subtraction Aesthetic (引き算の美学) Editorial MV Engine for After Effects 25.6+
// Zero fake procedural 3D stages. Zero 3D chrome ad-banner text. Zero cheap stick lines.
// Pure Pitch Obsidian (#050509) / Editorial Off-White (#F2F1EE) / Localized Monochrome Halftone Print.
// Unified Japanese Mincho作字 + Delicate Flat Double-Wireframe + Flat Brutalist EN + Face-Verified Bold Crops.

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
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_v5") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || 30, DUR = P.duration || 35.22;
    var T0_AUDIO = (P.audio_offset !== undefined) ? P.audio_offset : 47.98;
    var OUT_NAME = P.name || "MV_NEON_V5";
    var SAK_DIR  = P.sakugi_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v5";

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
    var ftHalftone = MV.importFile(SAK_DIR + "/filter_halftone_dots.png");
    var ftCRT      = MV.importFile(SAK_DIR + "/filter_crt_scanlines.png");
    var ftHud      = MV.importFile(SAK_DIR + "/filter_editorial_hud.png");

    // Real photographic optical Light Leaks (zero CG cheapness, real cinema lens luxury!)
    var ftLL_Mag   = MV.importFile(LL_DIR + "/Light Leak 04 - Magenta Drift.mp4");
    var ftLL_Teal  = MV.importFile(LL_DIR + "/Light Leak 06 - Teal Glow.mp4");
    var ftLL_Flash = MV.importFile(LL_DIR + "/Light Leak 07 - Flash Pass.mp4");
    var ftLL_Rose  = MV.importFile(LL_DIR + "/Light Leak 09 - Rose Bloom.mp4");
    var ftLL_Vio   = MV.importFile(LL_DIR + "/Light Leak 10 - Violet Wave.mp4");
    var ftLL_Dbl   = MV.importFile(LL_DIR + "/Light Leak 11 - Double Leak.mp4");

    var SAK = {};
    function sak(id) {
        if (!SAK[id]) SAK[id] = MV.importFile(SAK_DIR + "/" + id + ".png");
        return SAK[id];
    }

    // Minimalist Palette (2 Base + 1 Surgical Accent at a time)
    var C_OBS = MV.hex("#050509"); // Pure pitch obsidian
    var C_WHT = MV.hex("#F2F1EE"); // Editorial off-white paper
    var C_MAG = MV.hex("#FF1E78"); // Surgical accent magenta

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

    function addSakugi3D(comp, id, o) {
        o = o || {};
        var ft = sak(id);
        var L = comp.layers.add(ft);
        L.name = o.name || ("S_" + id);
        L.inPoint = Math.max(0, snapF(o.tIn || 0));
        L.outPoint = Math.min(DUR, snapF(o.tOut || DUR));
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

    // Crisp, restrained snap-in (STRICT +2 frames opacity fade -> ZERO invisible layer bug!)
    function animSnapZ(L, tIn, tLand, basePos, zFrom, driftZ) {
        var t0 = snapF(tIn);
        var t1 = Math.max(t0 + 2 / FPS, snapF(tLand));
        var zf = (zFrom !== undefined) ? zFrom : -540;
        if (zf < -880) zf = -880;
        var p0 = [basePos[0], basePos[1], basePos[2] + zf];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0], basePos[1], basePos[2] + (driftZ || -24)];
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1], [L.outPoint, p2]], "out");
        safeKeys(MV.tr(L, "opacity"), [[t0, 0], [t0 + 2 / FPS, 100]], "linear");
        return L;
    }

    function animSlide(L, tIn, tLand, basePos, dx, dy, driftX) {
        var t0 = snapF(tIn);
        var t1 = Math.max(t0 + 2 / FPS, snapF(tLand));
        var p0 = [basePos[0] + (dx || 0), basePos[1] + (dy || 0), basePos[2]];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0] + (driftX || 0), basePos[1], basePos[2]];
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1], [L.outPoint, p2]], "out");
        safeKeys(MV.tr(L, "opacity"), [[t0, 0], [t0 + 2 / FPS, 100]], "linear");
        return L;
    }

    // Screenshot-1 style quiet 3-layer flat double-contour wireframe stack!
    function addWireStack(comp, id, o) {
        var offsetsY = o.offsetsY || [-215, 0, 215];
        var alphas   = o.alphas   || [38, 96, 38];
        var basePos  = o.pos      || [W / 2, H / 2, -40];
        for (var i = 0; i < offsetsY.length; i++) {
            var tStart = snapF(o.tIn) + (i === 1 ? 0 : 1 / FPS);
            var p = [basePos[0], basePos[1] + offsetsY[i], basePos[2] + (i === 1 ? 0 : 40)];
            var L = addSakugi3D(comp, id, {
                tIn: tStart, tOut: o.tOut, targetW: o.targetW || 1040, pos: p,
                name: (o.name || id) + "_W" + i
            });
            animSlide(L, tStart, Math.max(tStart + 2 / FPS, snapF(o.tLand)), p, (i % 2 === 0 ? -180 : 180), 0, (i % 2 === 0 ? 18 : -18));
            safeKeys(MV.tr(L, "opacity"), [[tStart, 0], [tStart + 2 / FPS, alphas[i]]], "linear");
        }
    }

    // Delicate vertical margin subtitles (Screenshot 1 left & right rails!)
    function addRails(comp, id, tIn, tOut, opacity) {
        var xs = [68, W - 68];
        for (var i = 0; i < 2; i++) {
            var R = addSakugi3D(comp, id, {
                tIn: tIn, tOut: tOut, targetH: 740,
                pos: [xs[i], H / 2, -20], blur: false, name: "Rail_" + id + "_" + i
            });
            safeKeys(MV.tr(R, "opacity"), [
                [snapF(tIn), 0], [snapF(tIn) + 4 / FPS, opacity || 52],
                [snapF(tOut) - 3 / FPS, opacity || 52], [snapF(tOut), 0]
            ], "linear");
        }
    }

    // Face-verified bold character portrait (jsna eyes mathematically verified at 4.0% from top!)
    function addPortrait(comp, ft, o) {
        var L = comp.layers.add(ft);
        L.name = o.name || "Portrait";
        L.inPoint = Math.max(0, snapF(o.tIn));
        L.outPoint = Math.min(DUR, snapF(o.tOut));
        L.threeDLayer = true;
        L.motionBlur = true;
        var s = (H * (o.hRatio || 3.0) / ft.height) * 100;
        MV.tr(L, "scale").setValue([o.flipX ? -s : s, s, 100]);
        if (o.rotZ) L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(o.rotZ);
        if (o.tLand) {
            safeKeys(MV.tr(L, "position"), [[L.inPoint, o.pos0], [snapF(o.tLand), o.pos1], [L.outPoint, o.pos2 || o.pos1]], "out");
        } else {
            safeKeys(MV.tr(L, "position"), [[L.inPoint, o.pos0], [L.outPoint, o.pos1 || o.pos0]], "linear");
        }
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.monoAmt) {
            MV.fx(L, "ADBE Tint", {
                "ADBE Tint-0001": MV.hex("#06070D"),
                "ADBE Tint-0002": MV.hex("#E4ECFA"),
                "ADBE Tint-0003": o.monoAmt
            });
        }
        return L;
    }

    // Subtle soft atmospheric light glow behind obsidian space (ZERO cheap sticks or boxes!)
    function addSoftHalo(comp, col, tIn, tOut, pos, sizeXY, opacity) {
        var L = MV.solid(comp, col, "Halo_" + Math.round(tIn * 10), sizeXY[0], sizeXY[1]);
        MV.span(L, tIn, tOut);
        L.blendingMode = BlendingMode.SCREEN;
        MV.tr(L, "position").setValue(pos);
        var mp = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var sh = new Shape();
        var rw = sizeXY[0] * 0.42, rh = sizeXY[1] * 0.42;
        sh.vertices = [[sizeXY[0]/2 - rw, sizeXY[1]/2 - rh], [sizeXY[0]/2 + rw, sizeXY[1]/2 - rh],
                       [sizeXY[0]/2 + rw, sizeXY[1]/2 + rh], [sizeXY[0]/2 - rw, sizeXY[1]/2 + rh]];
        sh.closed = true;
        mp.property("ADBE Mask Shape").setValue(sh);
        mp.property("ADBE Mask Feather").setValue([sizeXY[0] * 0.35, sizeXY[1] * 0.35]);
        MV.tr(L, "opacity").setValue(opacity || 18);
        return L;
    }

    // =================================================================
    // COMP 1: MV_World (PURE SUBTRACTION: Pitch Obsidian / Editorial Off-White / Localized Halftone Print!)
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_OBS);
    MV.solid(compWorld, C_OBS, "Base_Obsidian");

    // Real optical Light Leak helper (loops cleanly in SCREEN mode for genuine film luxury!)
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
            MV.tr(L, "opacity").setValue(opacity || 55);
            cur += seg;
        }
    }

    // Ultra-subtle atmospheric light breath + REAL PHOTOGRAPHIC OPTICAL LIGHT LEAKS on obsidian cuts!
    addLightLeak(compWorld, ftLL_Teal,  0.00,  4.86, 54, false, "LL_IntroTeal");
    addLightLeak(compWorld, ftLL_Vio,   2.50,  5.96, 52, true,  "LL_AddVio");
    addLightLeak(compWorld, ftLL_Mag,   4.78,  7.82, 58, false, "LL_C1Mag");
    addLightLeak(compWorld, ftLL_Rose, 13.25, 15.08, 62, true,  "LL_DanceRose");
    addLightLeak(compWorld, ftLL_Teal, 15.05, 17.76, 42, false, "LL_NoStopTeal");
    addLightLeak(compWorld, ftLL_Vio,  17.75, 20.04, 48, false, "LL_QueenVio");
    addLightLeak(compWorld, ftLL_Dbl,  20.04, 20.98, 72, false, "LL_D1Move");
    addLightLeak(compWorld, ftLL_Mag,  22.80, 23.66, 65, true,  "LL_D1H1");
    addLightLeak(compWorld, ftLL_Vio,  25.44, 27.35, 62, false, "LL_D1End");
    addLightLeak(compWorld, ftLL_Mag,  27.35, 30.64, 68, false, "LL_D2Mag");
    addLightLeak(compWorld, ftLL_Teal, 28.26, 30.18, 55, true,  "LL_D2Teal");
    addLightLeak(compWorld, ftLL_Vio,  32.70, 34.04, 46, false, "LL_D2Breath");
    addLightLeak(compWorld, ftLL_Rose, 34.04, 35.22, 66, false, "LL_FinaleRose");

    // High-speed Flash Pass light leaks RIGHT across major structural transitions!
    var passHits = [4.74, 12.22, 19.92, 24.48, 27.22, 31.52, 33.92];
    for (var pi = 0; pi < passHits.length; pi++) {
        addLightLeak(compWorld, ftLL_Flash, passHits[pi], passHits[pi] + 0.55, 78, (pi % 2 === 1), "LL_Pass_" + pi);
    }

    // --- BG MODE 2: EDITORIAL OFF-WHITE PAPER SHOCK CUTS (Zero fake white CG blocks!) ---
    function addOffWhitePaper(tIn, tOut) {
        var bg = MV.solid(compWorld, C_WHT, "OffWhite_" + Math.round(tIn * 10));
        MV.span(bg, tIn, tOut);
        // Subtle 14% halftone paper texture so off-white feels like tactile luxury print, not flat MS Paint!
        var ht = compWorld.layers.add(ftHalftone);
        MV.span(ht, tIn, tOut);
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(14);
    }
    addOffWhitePaper(12.34, 13.26); // ADDICTION 2nd shock cut!
    addOffWhitePaper(24.60, 25.44); // Drop 1 HIGHER #3!
    addOffWhitePaper(30.64, 31.14); // Drop 2 HIGHER #2!
    addOffWhitePaper(31.64, 32.70); // Drop 2 HIGHER #4 Climax!

    // --- BG MODE 3: LOCALIZED MONOCHROME HALFTONE DOT-MATRIX PRINT (Exact Screenshot 2!) ---
    // Used strictly on 4 contrast cuts so texture hits hard without overstaying!
    function addHalftonePrintCut(tIn, tOut, withHud, bgOp) {
        addAlleySlice(compWorld, tIn, tOut, bgOp || 68, "HT_Alley_" + Math.round(tIn * 10));
        var adj = MV.solid(compWorld, [1, 1, 1], "HT_Tint_" + Math.round(tIn * 10));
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
    addHalftonePrintCut(7.82,  10.52, true,  72); // 身体中を駆け巡る (Signature Screenshot 2 moment!)
    addHalftonePrintCut(20.98, 22.82, false, 60); // Drop 1 TURN IT UP!
    addHalftonePrintCut(23.66, 24.60, false, 65); // Drop 1 HIGHER #2!
    addHalftonePrintCut(31.14, 31.64, false, 70); // Drop 2 HIGHER #3!

    // Local CRT Scanline accent strictly on Drop 1 TURN IT UP #2 (21.92..22.82)
    var crtL = compWorld.layers.add(ftCRT);
    MV.span(crtL, 21.92, 22.82);
    crtL.blendingMode = BlendingMode.MULTIPLY;
    MV.tr(crtL, "opacity").setValue(48);

    // Subtle film grain over world (tactile cinema finish, zero mud)
    var grainL = MV.solid(compWorld, [1, 1, 1], "World_FilmGrain");
    grainL.adjustmentLayer = true;
    MV.fx(grainL, "ADBE Noise2", {"ADBE Noise2-0001": 2.8, "ADBE Noise2-0002": 0});

    // Brief 2-frame impact flash ONLY on 4 major Dark <-> Off-White inversions
    var flashTimes = [12.34, 24.60, 30.64, 31.64];
    var flashL = MV.solid(compWorld, [1, 1, 1], "World_Flash");
    flashL.blendingMode = BlendingMode.ADD;
    var fKeys = [[0, 0]];
    for (var fi = 0; fi < flashTimes.length; fi++) {
        var ftm = flashTimes[fi];
        fKeys.push([snapF(ftm) - 1 / FPS, 0]);
        fKeys.push([snapF(ftm), 65]);
        fKeys.push([snapF(ftm) + 2 / FPS, 0]);
    }
    safeKeys(MV.tr(flashL, "opacity"), fKeys, "linear");


    // =================================================================
    // COMP 2: MV_Kinetic3D (Restrained Cinema Camera + Pure Flat Editorial Typography + Face-Verified Bold Portraits!)
    // =================================================================
    var compK = MV.comp("MV_Kinetic3D", W, H, DUR, FPS, [0, 0, 0]);
    compK.motionBlur = true;
    compK.shutterAngle = 120;
    compK.shutterPhase = -60;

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

    // --- ULTRA-SELECTIVE REAL-KICK PUNCHES ONLY ON PEAK CLIMAXES (ZERO constant beat vibration!) ---
    var peakKicks = [
        [20.09, 180], [24.66, 260], [26.82, 220],
        [30.14, 240], [30.60, 290], [31.06, 320], [31.50, 380], [34.69, 240]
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

    // --- Calm, Composed Cinema Camera (Minimal Movement + Single Sharp 90° Whip on 身体中を -> 駆け巡る!) ---
    safeKeys(MV.tr(camPos, "position"), [
        [0.00,  [960, 540,  -60]], [4.84,  [960, 540,  60]],
        [4.88,  [960, 540, -100]], [5.94,  [960, 540,  40]],
        [5.98,  [980, 540,  -30]], [7.80,  [945, 540,  40]],
        [7.84,  [960, 540,  -40]], [8.96,  [960, 540,  10]], [9.10, [960, 540, 110]], [10.50, [960, 540, 150]],
        [10.54, [960, 540,  -20]], [12.32, [960, 540,  30]],
        [12.36, [960, 540, -140]], [12.48, [960, 540,  40]], [13.24, [960, 540, 100]],
        [13.28, [960, 540,  -40]], [15.06, [960, 540,  60]],
        [15.10, [950, 540,  -40]], [17.74, [975, 540,  50]],
        [17.78, [960, 545,  -30]], [20.00, [960, 535,  30]],
        // Drop 1 & Drop 2 crisp controlled movement
        [20.04, [880, 540,  -60]], [20.16, [960, 540,  30]], [20.52, [1040, 540, -50]], [20.62, [960, 540, 40]],
        [20.98, [960, 540,  -80]], [22.80, [960, 540,  70]],
        [22.84, [960, 540,  -40]], [25.44, [960, 540,  90]],
        [25.48, [960, 540,    0]], [27.34, [960, 540,  60]],
        [27.36, [960, 540,  -60]], [30.16, [960, 540,  70]],
        [30.18, [960, 540, -100]], [30.64, [960, 540,  30]], [31.14, [960, 540, -120]], [31.64, [960, 540, 120]],
        [32.70, [960, 540,  -30]], [34.02, [960, 540,  30]], [34.06, [960, 540, -80]], [35.22, [960, 540, 50]]
    ], "out");

    safeKeys(camRot.property("ADBE Transform Group").property("ADBE Rotate Z"), [
        [0.00,   0], [7.84,   0],
        // Single signature 90-degree editorial camera rotation!
        [8.94,   0], [9.10, -90], [10.50, -90],
        [10.54,  0], [20.00,  0],
        // Subtle tension tilt ONLY on Drop 2 HIGHER 4x climax
        [30.18, -3], [30.64,  4], [31.14, -5], [31.64, 0], [35.22, 0]
    ], "out");

    // -----------------------------------------------------------------
    // STAGE 1-2 (0.92..4.24s): Pure Editorial Mincho in Deep Obsidian Negative Space
    // -----------------------------------------------------------------
    var L2a = addSakugi3D(compK, "s2_motto", {tIn: 0.92, tOut: 4.24, targetW: 780, pos: [650, 395, -20]});
    animSlide(L2a, 0.92, 1.02, [650, 395, -20], -120, 0, 16);

    var L2b = addSakugi3D(compK, "s2_tsure", {tIn: 2.56, tOut: 4.24, targetW: 840, pos: [1180, 650, -50]});
    animSlide(L2b, 2.56, 2.66, [1180, 650, -50], 140, 0, -18);

    // -----------------------------------------------------------------
    // STAGE 3 (4.18..5.96s): Flat Delicate 3-Row Double-Wireframe "NEON" -> Pure Flat White "ADDICTION"!
    // -----------------------------------------------------------------
    addWireStack(compK, "s3_neon", {
        tIn: 4.18, tLand: 4.27, tOut: 4.86, targetW: 1080, pos: [960, 540, -40], offsetsY: [-220, 0, 220], alphas: [34, 96, 34]
    });
    // Subtle flat magenta outline echo behind pure white ADDICTION
    var L3out = addSakugi3D(compK, "s3_add_out", {tIn: 4.82, tOut: 5.96, targetW: 1340, pos: [974, 552, 20]});
    animSnapZ(L3out, 4.82, 4.91, [974, 552, 20], -560, -25);
    safeKeys(MV.tr(L3out, "opacity"), [[snapF(4.82), 0], [snapF(4.82) + 2/FPS, 65], [5.40, 25], [5.96, 0]], "linear");

    var L3b = addSakugi3D(compK, "s3_addict", {tIn: 4.78, tOut: 5.96, targetW: 1340, pos: [960, 540, -60]});
    animSnapZ(L3b, 4.78, 4.87, [960, 540, -60], -640, -55);

    // -----------------------------------------------------------------
    // STAGE 4 (5.95..7.82s): FACE-VERIFIED BOLD PORTRAIT (hRatio=3.0 -> Eyes at y=320px!) + Flat Mincho "止められない / 衝動"
    // -----------------------------------------------------------------
    addPortrait(compK, ftJsna, {
        name: "S4_BoldFaceRight", tIn: 5.95, tOut: 7.82, tLand: 6.10,
        hRatio: 3.00, pos0: [1420, 1825, 0], pos1: [1310, 1810, 0], pos2: [1270, 1795, -40]
    });
    addRails(compK, "rail_c1", 5.95, 7.82, 50);

    var L4a = addSakugi3D(compK, "s4_tome", {tIn: 5.95, tOut: 7.82, targetW: 680, pos: [520, 380, -140]});
    animSlide(L4a, 5.95, 6.04, [520, 380, -140], -180, 0, 18);

    var L4b = addSakugi3D(compK, "s4_shodo", {tIn: 6.88, tOut: 7.82, targetW: 540, pos: [560, 645, -180]});
    animSnapZ(L4b, 6.88, 6.97, [560, 645, -180], -620, -45);

    // -----------------------------------------------------------------
    // STAGE 5 (7.78..10.52s): MONOCHROME HALFTONE DOT-MATRIX PRINT + RAZOR FLAT MINCHO + 90° WHIP!
    // -----------------------------------------------------------------
    var L5a = addSakugi3D(compK, "s5_karada", {tIn: 7.78, tOut: 9.02, targetW: 800, pos: [960, 540, -40]});
    animSnapZ(L5a, 7.78, 7.87, [960, 540, -40], -520, -24);

    var L5b = addSakugi3D(compK, "s5_kake", {tIn: 8.98, tOut: 10.52, targetW: 880, pos: [960, 540, -80], rotZ: -90});
    safeKeys(MV.tr(L5b, "position"), [
        [snapF(8.98), [960, 540, -640]], [snapF(9.08), [960, 540, -80]], [snapF(10.52), [960, 540, -130]]
    ], "out");
    safeKeys(MV.tr(L5b, "opacity"), [[snapF(8.98), 0], [snapF(8.98) + 2/FPS, 100]], "linear");

    // -----------------------------------------------------------------
    // STAGE 6 (10.50..12.34s): CLEAN HORIZONTAL MACRO-EYE SLIT ON PITCH BLACK + Flat "ELECTRIC / SENSATION"
    // -----------------------------------------------------------------
    var eyeSlit = compK.layers.add(ftE01a);
    eyeSlit.name = "S6_EyeSlit";
    eyeSlit.inPoint = snapF(10.50); eyeSlit.outPoint = snapF(12.34);
    eyeSlit.threeDLayer = true; eyeSlit.motionBlur = true;
    var sE6 = (W * 1.05 / ftE01a.width) * 100;
    MV.tr(eyeSlit, "scale").setValue([sE6, sE6, 100]);
    safeKeys(MV.tr(eyeSlit, "position"), [[snapF(10.50), [960, 540, 40]], [snapF(12.34), [960, 540, -40]]], "linear");
    var mSlit = MV.solid(compK, [1, 1, 1], "S6_SlitMatte", W, 310);
    MV.span(mSlit, 10.50, 12.34);
    mSlit.threeDLayer = true;
    MV.tr(mSlit, "position").setValue([960, 540, 40]);
    safeKeys(MV.tr(mSlit, "scale"), [[snapF(10.50), [100, 0, 100]], [snapF(10.62), [100, 100, 100]]], "out");
    MV.matte(eyeSlit, mSlit, "alpha");

    var L6a = addSakugi3D(compK, "s6_elec", {tIn: 10.50, tOut: 12.34, targetW: 960, pos: [740, 265, -80]});
    animSlide(L6a, 10.50, 10.59, [740, 265, -80], -260, 0, 24);

    var L6b = addSakugi3D(compK, "s6_sens", {tIn: 11.27, tOut: 12.34, targetW: 1100, pos: [1100, 815, -100]});
    animSlide(L6b, 11.27, 11.36, [1100, 815, -100], 260, 0, -24);

    // -----------------------------------------------------------------
    // STAGE 7 (12.32..13.26s): PURE EDITORIAL OFF-WHITE PAPER SHOCK CUT + FLAT MATTE BLACK "ADDICTION"!
    // -----------------------------------------------------------------
    var L7 = addSakugi3D(compK, "s7_add_blk", {tIn: 12.32, tOut: 13.26, targetW: 1420, pos: [960, 540, -60]});
    animSnapZ(L7, 12.32, 12.41, [960, 540, -60], 980, -110);

    // -----------------------------------------------------------------
    // STAGE 8 (13.25..15.08s): Pure Obsidian Negative Space + Flat Mincho "壊れるほど" + Stacked Wire/Solid "DANCING"!
    // -----------------------------------------------------------------
    var L8a = addSakugi3D(compK, "s8_kowa", {tIn: 13.25, tOut: 15.08, targetW: 720, pos: [680, 385, -40]});
    animSlide(L8a, 13.25, 13.34, [680, 385, -40], -160, 0, 18);

    // Delicate double-wireframe DANCING ghost stacked behind flat hot-magenta DANCING!
    addWireStack(compK, "s8_danc_out", {
        tIn: 14.12, tLand: 14.21, tOut: 15.08, targetW: 1220, pos: [1040, 625, 20], offsetsY: [-150, 150], alphas: [30, 30], name: "S8_DW"
    });
    var L8b = addSakugi3D(compK, "s8_dancing", {tIn: 14.12, tOut: 15.08, targetW: 1220, pos: [1040, 625, -100]});
    animSnapZ(L8b, 14.12, 14.21, [1040, 625, -100], -640, -65);

    // -----------------------------------------------------------------
    // STAGE 9 (15.05..17.76s): FACE-VERIFIED MONOCHROME EXTREME CLOSE-UP (hRatio=3.8 -> Eyes at y=342px!) + Flat Mincho!
    // -----------------------------------------------------------------
    addPortrait(compK, ftJsna, {
        name: "S9_MonoBoldFaceLeft", tIn: 15.05, tOut: 17.76, tLand: 15.20,
        hRatio: 3.80, flipX: true,
        pos0: [550, 2245, 0], pos1: [650, 2230, 0], pos2: [690, 2215, -40],
        monoAmt: 72
    });
    addRails(compK, "rail_c2", 15.05, 17.76, 50);

    var L9a = addSakugi3D(compK, "s9_dare", {tIn: 15.05, tOut: 17.76, targetW: 460, pos: [1300, 380, -140]});
    animSlide(L9a, 15.05, 15.14, [1300, 380, -140], 180, 0, -16);

    var L9b = addSakugi3D(compK, "s9_jama", {tIn: 16.22, tOut: 17.76, targetW: 1020, pos: [1220, 650, -180]});
    animSnapZ(L9b, 16.22, 16.31, [1220, 650, -180], -620, -45);

    // -----------------------------------------------------------------
    // STAGE 10 (17.75..20.04s): QUIET EDITORIAL BACK-SHOULDER POSTER + Flat Classic Cinzel "QUEEN OF THE NIGHT"
    // -----------------------------------------------------------------
    addPortrait(compK, ftE04a, {
        name: "S10_BackPoster", tIn: 17.75, tOut: 20.04, tLand: 17.95,
        hRatio: 2.05, pos0: [960, 1180, 40], pos1: [960, 1120, 10], pos2: [960, 1090, -20],
        monoAmt: 22
    });
    // Subtle dark feathered backdrop directly behind QUEEN so white Cinzel reads crisply over silver hair
    var qScrim = MV.solid(compK, C_OBS, "S10_QScrim", 1300, 300);
    qScrim.inPoint = snapF(18.62); qScrim.outPoint = snapF(20.04);
    qScrim.threeDLayer = true;
    MV.tr(qScrim, "position").setValue([960, 540, -120]);
    var qm = qScrim.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var qsh = new Shape(); qsh.vertices = [[60, 40], [1240, 40], [1240, 260], [60, 260]]; qsh.closed = true;
    qm.property("ADBE Mask Shape").setValue(qsh);
    qm.property("ADBE Mask Feather").setValue([140, 80]);
    MV.tr(qScrim, "opacity").setValue(64);

    var L10a = addSakugi3D(compK, "s10_tonight", {tIn: 17.75, tOut: 20.04, targetW: 460, pos: [480, 305, -100]});
    animSlide(L10a, 17.75, 17.84, [480, 305, -100], -140, 0, 12);

    var L10b = addSakugi3D(compK, "s10_imthe", {tIn: 18.32, tOut: 20.04, targetW: 360, pos: [1400, 360, -110]});
    animSlide(L10b, 18.32, 18.41, [1400, 360, -110], 140, 0, -12);

    var L10c = addSakugi3D(compK, "s10_queen", {tIn: 18.62, tOut: 20.04, targetW: 1080, pos: [960, 540, -160]});
    animSnapZ(L10c, 18.62, 18.71, [960, 540, -160], -560, -35);

    var L10d = addSakugi3D(compK, "s10_ofthe", {tIn: 19.12, tOut: 20.04, targetW: 350, pos: [650, 745, -130]});
    animSlide(L10d, 19.12, 19.21, [650, 745, -130], 0, 90, 0);

    var L10e = addSakugi3D(compK, "s10_night", {tIn: 19.52, tOut: 20.04, targetW: 580, pos: [1190, 745, -170]});
    animSnapZ(L10e, 19.52, 19.62, [1190, 745, -170], -520, -35);

    // =================================================================
    // DROP 1 (20.04..27.35s) - CLEAN HIGH-CONTRAST GRAPHIC RHYTHM!
    // =================================================================
    addWireStack(compK, "d_move", {
        tIn: 20.04, tLand: 20.13, tOut: 20.98, targetW: 1120, pos: [960, 440, -60], offsetsY: [-210, 0], alphas: [36, 95], name: "D1_M1"
    });
    var D1m2 = addSakugi3D(compK, "d_move_sol", {tIn: 20.50, tOut: 20.98, targetW: 1140, pos: [960, 645, -120]});
    animSlide(D1m2, 20.50, 20.59, [960, 645, -120], 420, 0, -28);

    // 20.96..22.82: TURN IT UP x2 over Halftone Print + CRT accent!
    var D1t1 = addSakugi3D(compK, "d_turn", {tIn: 20.96, tOut: 21.92, targetW: 1140, pos: [960, 540, -80]});
    animSnapZ(D1t1, 20.96, 21.04, [960, 540, -80], -620, -55);

    var D1t2 = addSakugi3D(compK, "d_turn_cyn", {tIn: 21.92, tOut: 22.82, targetW: 1220, pos: [960, 540, -110]});
    animSlide(D1t2, 21.92, 22.01, [960, 540, -110], 0, 280, 0);

    // 22.80..25.44: もっと -> HIGHER #1 (Obsidian) -> HIGHER #2 (Halftone!) -> HIGHER #3 (Off-White Paper Inversion!)
    var D1mo = addSakugi3D(compK, "d_motto", {tIn: 22.80, tOut: 23.66, targetW: 440, pos: [520, 710, -60]});
    animSlide(D1mo, 22.80, 22.89, [520, 710, -60], 0, 140, 0);

    var D1h1 = addSakugi3D(compK, "d_higher", {tIn: 23.22, tOut: 23.66, targetW: 1080, pos: [1040, 550, -80]});
    animSnapZ(D1h1, 23.22, 23.31, [1040, 550, -80], -580, -40);

    var D1h2 = addSakugi3D(compK, "d_higher_mg", {tIn: 23.66, tOut: 24.60, targetW: 1280, pos: [960, 520, -120]});
    animSnapZ(D1h2, 23.66, 23.74, [960, 520, -120], -640, -55);

    var D1h3 = addSakugi3D(compK, "d_higher_dk", {tIn: 24.58, tOut: 25.44, targetW: 1460, pos: [960, 520, -140]});
    animSnapZ(D1h3, 24.58, 24.67, [960, 520, -140], 980, -110);

    // 25.44..27.35: Cumulative WE / DON'T / STOP on Pure Obsidian -> Macro Eyes + Flat White TONIGHT!
    var D1w1 = addSakugi3D(compK, "d_we",   {tIn: 25.44, tOut: 26.75, targetW: 420, pos: [620, 325, -80]});
    animSnapZ(D1w1, 25.44, 25.53, [620, 325, -80], -540, -18);

    var D1w2 = addSakugi3D(compK, "d_dont", {tIn: 25.85, tOut: 26.75, targetW: 860, pos: [1140, 530, -110]});
    animSlide(D1w2, 25.85, 25.94, [1140, 530, -110], 340, 0, -22);

    var D1w3 = addSakugi3D(compK, "d_stop", {tIn: 26.36, tOut: 26.75, targetW: 760, pos: [760, 740, -140]});
    animSnapZ(D1w3, 26.36, 26.45, [760, 740, -140], -580, -28);

    var chD1 = compK.layers.add(ftE01a);
    chD1.name = "D1_MacroEyes";
    chD1.inPoint = snapF(26.75); chD1.outPoint = snapF(27.35);
    chD1.threeDLayer = true; chD1.motionBlur = true;
    var sD1e = (W * 1.18 / ftE01a.width) * 100;
    MV.tr(chD1, "scale").setValue([sD1e, sD1e, 100]);
    safeKeys(MV.tr(chD1, "position"), [[snapF(26.75), [960, 490, 30]], [snapF(27.35), [960, 455, -50]]], "out");

    var D1w4 = addSakugi3D(compK, "d_tonight", {tIn: 26.75, tOut: 27.35, targetW: 1360, pos: [960, 755, -200]});
    animSnapZ(D1w4, 26.75, 26.84, [960, 755, -200], -640, -65);

    // =================================================================
    // DROP 2 (27.35..35.22s) - NEON LINE-ART CHARACTER FLASH (Beyond-the-way 01:11!) + 4x HIGHER CLIMAX!
    // =================================================================
    // Dramatic high-fashion Find-Edges Neon Contour Portrait behind Drop 2 MOVE IT / TURN IT UP!
    var chLine = addPortrait(compK, ftJsna, {
        name: "D2_NeonLineArt", tIn: 27.35, tOut: 29.66, tLand: 27.50,
        hRatio: 3.30, flipX: true,
        pos0: [960, 1980, 90], pos1: [960, 1930, 60], pos2: [960, 1890, 20]
    });
    chLine.blendingMode = BlendingMode.SCREEN;
    MV.fx(chLine, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.12});
    MV.fx(chLine, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex("#FF1E78"), "ADBE Tint-0003": 100});
    safeKeys(MV.tr(chLine, "opacity"), [
        [snapF(27.35), 0], [snapF(27.44), 78], [snapF(28.22), 32],
        [snapF(28.34), 85], [snapF(29.18), 35], [snapF(29.31), 88], [snapF(29.66), 0]
    ], "out");

    addWireStack(compK, "d_move", {
        tIn: 27.35, tLand: 27.44, tOut: 28.26, targetW: 1180, pos: [960, 455, -80], offsetsY: [-215, 0], alphas: [36, 95], name: "D2_M1"
    });
    var D2m2 = addSakugi3D(compK, "d_move_sol", {tIn: 27.87, tOut: 28.26, targetW: 1200, pos: [960, 650, -120]});
    animSlide(D2m2, 27.87, 27.96, [960, 650, -120], -420, 0, 28);

    var D2t1 = addSakugi3D(compK, "d_turn", {tIn: 28.26, tOut: 29.22, targetW: 1200, pos: [960, 540, -100]});
    animSnapZ(D2t1, 28.26, 28.34, [960, 540, -100], -640, -55);

    var D2t2 = addSakugi3D(compK, "d_turn_cyn", {tIn: 29.22, tOut: 29.66, targetW: 1280, pos: [960, 540, -120]});
    animSlide(D2t2, 29.22, 29.31, [960, 540, -120], -360, 0, 28);

    var D2mo = addSakugi3D(compK, "d_motto", {tIn: 29.66, tOut: 30.18, targetW: 580, pos: [960, 540, -80]});
    animSnapZ(D2mo, 29.66, 29.74, [960, 540, -80], -560, -40);

    // 4x HIGHER! CLIMAX (Obsidian -> Off-White -> Halftone Print -> Off-White Climax!)
    var h4s = [
        {id: "d_higher",    tIn: 30.17, tLand: 30.26, tOut: 30.64, w: 1180, zf: -600},
        {id: "d_higher_dk", tIn: 30.64, tLand: 30.72, tOut: 31.14, w: 1320, zf:  900},
        {id: "d_higher_mg", tIn: 31.14, tLand: 31.22, tOut: 31.64, w: 1420, zf: -660},
        {id: "d_higher_dk", tIn: 31.64, tLand: 31.72, tOut: 32.70, w: 1560, zf: 1080}
    ];
    for (var hi = 0; hi < h4s.length; hi++) {
        var hx = h4s[hi];
        var HL = addSakugi3D(compK, hx.id, {tIn: hx.tIn, tOut: hx.tOut, targetW: hx.w, pos: [960, 540, -120], name: "D2_H" + (hi + 1)});
        animSnapZ(HL, hx.tIn, hx.tLand, [960, 540, -120], hx.zf, -95);
    }

    // 32.70..35.22: Drumless breath WE / DON'T / STOP on Pure Obsidian -> FACE-VERIFIED BOLD PORTRAIT FINALE + TONIGHT!
    var D2w1 = addSakugi3D(compK, "d_we",   {tIn: 32.70, tOut: 34.04, targetW: 440, pos: [620, 320, -80]});
    animSnapZ(D2w1, 32.70, 32.79, [620, 320, -80], -540, -18);

    var D2w2 = addSakugi3D(compK, "d_dont", {tIn: 33.12, tOut: 34.04, targetW: 880, pos: [1150, 525, -110]});
    animSlide(D2w2, 33.12, 33.21, [1150, 525, -110], -340, 0, 22);

    var D2w3 = addSakugi3D(compK, "d_stop", {tIn: 33.57, tOut: 34.04, targetW: 780, pos: [770, 740, -140]});
    animSnapZ(D2w3, 33.57, 33.66, [770, 740, -140], -580, -28);

    // Symmetrical face-verified bold close-up (hRatio=3.2 -> Eyes dead-center y=310px, Chin y=500px, TONIGHT y=775px!)
    addPortrait(compK, ftJsna, {
        name: "D2_BoldFaceFinale", tIn: 34.04, tOut: 35.22, tLand: 34.18,
        hRatio: 3.20, pos0: [960, 1950, 30], pos1: [960, 1900, 0], pos2: [960, 1875, -40]
    });
    var D2w4 = addSakugi3D(compK, "d_tonight", {tIn: 34.04, tOut: 35.22, targetW: 1400, pos: [960, 775, -200]});
    animSnapZ(D2w4, 34.04, 34.13, [960, 775, -200], -640, -60);


    // =================================================================
    // COMP 3: MV_Master (Audio + World + Kinetic3D + Subtle Edge RGB ONLY on 4 Peak Cuts + Pure Black Cinescope!)
    // =================================================================
    var compMaster = MV.comp(OUT_NAME + "_MAIN", W, H, DUR, FPS, C_OBS);

    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON";
    aL.startTime = -T0_AUDIO;
    aL.inPoint = 0; aL.outPoint = DUR;

    compMaster.layers.add(compWorld).name = "Layer_World";
    compMaster.layers.add(compK).name = "Layer_Kinetic3D";

    // --- HIGH-VELOCITY PRO TRANSITIONS (Directional Slit-Blur Whips + Optics FOV Snaps + 3f Glitch!) ---
    // Zero constant vibration; pure visceral velocity RIGHT on major cut impacts!
    var adjTrans = MV.solid(compMaster, [1, 1, 1], "Master_KineticImpacts");
    adjTrans.adjustmentLayer = true;

    var whipHits = [4.86, 12.34, 20.04, 24.60, 27.35, 30.64, 31.64, 34.04];
    var dbKeys = [[0, 0]], optKeys = [[0, 0]];
    for (var wi = 0; wi < whipHits.length; wi++) {
        var wt = snapF(whipHits[wi]);
        dbKeys.push([wt - 2 / FPS, 0]);
        dbKeys.push([wt, 165]);
        dbKeys.push([wt + 4 / FPS, 0]);
        optKeys.push([wt - 2 / FPS, 0]);
        optKeys.push([wt, 72]);
        optKeys.push([wt + 5 / FPS, 0]);
    }
    dbKeys.push([DUR, 0]); optKeys.push([DUR, 0]);

    // Keyframe each effect immediately before adding the next (adding a new effect invalidates prior Property refs in AE!)
    var dbFx = MV.fx(adjTrans, "ADBE Motion Blur", {"ADBE Motion Blur-0001": 90});
    safeKeys(MV.findProp(dbFx, "ADBE Motion Blur-0002"), dbKeys, "out");

    var optFx = MV.fx(adjTrans, "ADBE Optics Compensation", {"ADBE Optics Compensation-0002": 1});
    safeKeys(MV.findProp(optFx, "ADBE Optics Compensation-0001"), optKeys, "out");

    // Crisp 3-frame Horizontal Scanline Glitch (Fractal Noise Block + Displacement Map) on 6 razor accents!
    var dispMapComp = MV.comp("MV_GlitchMap", W, H, DUR, FPS, [0.5, 0.5, 0.5]);
    var gSol = MV.solid(dispMapComp, [0.5, 0.5, 0.5], "GlitchBlocks");
    MV.fx(gSol, "ADBE Fractal Noise", {
        "ADBE Fractal Noise-0002": 1,     // Block
        "ADBE Fractal Noise-0004": 260,   // Contrast
        "ADBE Fractal Noise-0009": 0,     // Uniform Scaling OFF
        "ADBE Fractal Noise-0011": 1200,  // Wide horizontal strips
        "ADBE Fractal Noise-0012": 24,    // Thin scanline height
        "ADBE Fractal Noise-0015": 1
    });
    MV.expr(MV.findProp(gSol.property("ADBE Effect Parade").property(1), "ADBE Fractal Noise-0023"), "time * 900;");
    var gMapL = compMaster.layers.add(dispMapComp);
    gMapL.enabled = false;
    var dispFx = MV.fx(adjTrans, "ADBE Displacement Map", {
        "ADBE Displacement Map-0001": gMapL.index,
        "ADBE Displacement Map-0002": 5,  // Luminance
        "ADBE Displacement Map-0004": 5,
        "ADBE Displacement Map-0005": 0,  // Vertical = 0 (strictly horizontal!)
        "ADBE Displacement Map-0007": 1   // Wrap Pixels Around ON
    });
    var gHits = [5.95, 10.50, 14.12, 20.04, 27.35, 31.14];
    var gKeys = [[0, 0]];
    for (var gi = 0; gi < gHits.length; gi++) {
        var gt = snapF(gHits[gi]);
        gKeys.push([gt - 1 / FPS, 0]);
        gKeys.push([gt, 130]);
        gKeys.push([gt + 3 / FPS, 0]);
    }
    gKeys.push([DUR, 0]);
    safeKeys(MV.findProp(dispFx, "ADBE Displacement Map-0003"), gKeys, "out");

    // Surgical 3-frame micro RGB split ONLY on 6 structural shock moments
    var rgbHits = [4.87, 12.41, 20.10, 27.40, 31.72, 34.13];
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
    if (typeof mvlog === "function") mvlog("V5 subtraction master comp complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = { aep: aep, comp: compMaster.name, render: renderOut, stills: stills };
    }
})();
