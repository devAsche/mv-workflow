// build_neon_v4.jsx - Above-Pro Custom Lettering (作字) + Architectural 3D Stage + Local Screen Filter MV Engine
// ExtendScript / ES3 for After Effects 25.6+ (Requires mvae.jsx loaded beforehand by runner).
// Zero lyrics hardcoded (all bespoke typography loaded from external sakugi RGBA directory).
// Zero constant full-song beat vibration (selective measured-kick punches only).
// Zero cheap flat AE stick lasers; bold extreme character crops; localized Halftone/CRT/Editorial filters.

(function () {
    // ----------------------------------------------------------------- 0. Safe clean project
    (function safeCloseOwn() {
        var p = app.project;
        if (p && p.dirty && p.numItems > 0) {
            var allOwn = true;
            for (var i = 1; i <= p.numItems; i++) {
                var it = p.item(i);
                var nm = it.name || "";
                if (nm.indexOf("MV_") === 0 || nm.indexOf("NEON") === 0 || nm.indexOf("stage_") === 0 ||
                    nm.indexOf("atrium_") === 0 || nm.indexOf("alley_") === 0 || nm.indexOf("s2_") === 0 ||
                    it instanceof FolderItem || (it instanceof FootageItem && it.mainSource instanceof SolidSource)) {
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
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_v4") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || 30, DUR = P.duration || 35.22;
    var T0_AUDIO = (P.audio_offset !== undefined) ? P.audio_offset : 47.98;
    var OUT_NAME = P.name || "MV_NEON_V4";
    var SAK_DIR  = P.sakugi_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v4";

    var PATH_AUDIO  = P.audio  || "C:/AI model/autopilot/work/mv/neon/NEON_ADDICTION.wav";
    var PATH_STAGE  = P.stage  || "C:/AI model/autopilot/outbox/files/20261204-0915-neon-stage-cobalt/stage_cobalt.mp4";
    var PATH_ATRIUM = P.atrium || "C:/AI model/autopilot/outbox/files/20261204-0916-neon-atrium-white/atrium_white.mp4";
    var PATH_ALLEY  = P.alley  || "C:/AI model/autopilot/outbox/files/20261204-0250-neon-alley-c1d/alley_c1d.mp4";
    var PATH_JSNA   = P.jsna   || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-jsna/neon_jsna_rgba_00001_.png";
    var PATH_E04A   = P.e04a   || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-e04a/neon_e04a_rgba_00001_.png";
    var PATH_E01A   = P.e01a   || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e01a/neon_e01a_00001_.png";
    var PATH_E07B   = P.e07b   || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e07b/neon_e07b_00001_.png";

    // Import core footage
    var ftAudio  = MV.importFile(PATH_AUDIO);
    var ftStage  = MV.importFile(PATH_STAGE);
    var ftAtrium = MV.importFile(PATH_ATRIUM);
    var ftAlley  = MV.importFile(PATH_ALLEY);
    var ftJsna   = MV.importFile(PATH_JSNA);
    var ftE04a   = MV.importFile(PATH_E04A);
    var ftE01a   = MV.importFile(PATH_E01A);
    var ftE07b   = MV.importFile(PATH_E07B);

    // Import filter textures & bespoke sakugi RGBA assets
    var ftHalftone = MV.importFile(SAK_DIR + "/filter_halftone_dots.png");
    var ftCRT      = MV.importFile(SAK_DIR + "/filter_crt_scanlines.png");
    var ftHud      = MV.importFile(SAK_DIR + "/filter_editorial_hud.png");

    var SAK = {};
    function sak(id) {
        if (!SAK[id]) SAK[id] = MV.importFile(SAK_DIR + "/" + id + ".png");
        return SAK[id];
    }

    // Palette
    var C_BG  = MV.hex("#03050C");
    var C_WHT = [1, 1, 1];
    var C_BLK = [0.015, 0.02, 0.035];
    var C_CYN = MV.hex("#00F0FF");
    var C_MAG = MV.hex("#FF127A");

    // ----------------------------------------------------------------- 2. Precision Helpers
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

    function addLoopVideo(comp, ft, tIn, tOut, offsetSec, scalePct, opacity, name) {
        var durFt = ft.duration || 10.0;
        var layers = [], cur = tIn, off = (offsetSec || 0) % durFt;
        while (cur < tOut - 0.01) {
            var segDur = Math.min(durFt - off, tOut - cur);
            var L = comp.layers.add(ft);
            L.name = (name || ft.name) + "_" + Math.round(cur * 10);
            L.audioEnabled = false;
            L.startTime = cur - off;
            L.inPoint = Math.max(0, snapF(cur));
            L.outPoint = Math.min(DUR, snapF(cur + segDur + 0.04));
            var s = Math.max(W / ft.width, H / ft.height) * (scalePct || 100);
            MV.tr(L, "scale").setValue([s, s]);
            MV.tr(L, "position").setValue([W / 2, H / 2]);
            if (opacity !== undefined) MV.tr(L, "opacity").setValue(opacity);
            layers.push(L);
            cur += segDur; off = 0;
        }
        return layers;
    }

    // Place a bespoke high-res sakugi RGBA asset in true 3D space (normalized to target pixel width!)
    function addSakugi3D(comp, id, o) {
        o = o || {};
        var ft = sak(id);
        var L = comp.layers.add(ft);
        L.name = o.name || ("SAK_" + id);
        var tIn = Math.max(0, snapF(o.tIn || 0));
        var tOut = Math.min(DUR, snapF(o.tOut || DUR));
        L.inPoint = tIn;
        L.outPoint = tOut;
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
        if (o.rotY) L.property("ADBE Transform Group").property("ADBE Rotate Y").setValue(o.rotY);
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        return L;
    }

    // Crisp 3D Z-slam landing dead-sharp at tLand (STRICT +2 frames fade -> ZERO invisible layer bug!)
    function animSlam(L, tIn, tLand, basePos, zFrom, rotZFrom, driftZ) {
        var t0 = snapF(tIn);
        var t1 = Math.max(t0 + 2 / FPS, snapF(tLand));
        var zf = (zFrom !== undefined) ? zFrom : -820;
        if (zf < -940) zf = -940;
        var p0 = [basePos[0], basePos[1], basePos[2] + zf];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0], basePos[1], basePos[2] + (driftZ || -45)];
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1], [L.outPoint, p2]], "out");
        if (rotZFrom) {
            safeKeys(L.property("ADBE Transform Group").property("ADBE Rotate Z"),
                [[t0, rotZFrom], [t1, 0]], "out");
        }
        safeKeys(MV.tr(L, "opacity"), [[t0, 0], [t0 + 2 / FPS, 100]], "linear");
        return L;
    }

    // Ultra-fast directional whip landing crisp at tLand (STRICT +2 frames fade -> ZERO invisible layer bug!)
    function animWhip(L, tIn, tLand, basePos, dx, dy, driftX) {
        var t0 = snapF(tIn);
        var t1 = Math.max(t0 + 2 / FPS, snapF(tLand));
        var p0 = [basePos[0] + (dx || 0), basePos[1] + (dy || 0), basePos[2]];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0] + (driftX || 0), basePos[1], basePos[2]];
        safeKeys(MV.tr(L, "position"), [[t0, p0], [t1, p1], [L.outPoint, p2]], "out");
        safeKeys(MV.tr(L, "opacity"), [[t0, 0], [t0 + 2 / FPS, 100]], "linear");
        return L;
    }

    // Screenshot-1 style 3-row translucent repeating double-contour wireframe stack!
    function addWireStack3D(comp, id, o) {
        var offsetsY = o.offsetsY || [-215, 0, 215];
        var alphas   = o.alphas   || [48, 100, 48];
        var basePos  = o.pos      || [W / 2, H / 2, -60];
        var outL = [];
        for (var i = 0; i < offsetsY.length; i++) {
            var tStart = snapF(o.tIn) + (i === 1 ? 0 : 1 / FPS);
            var p = [basePos[0] + (i - 1) * (o.staggerX || 0), basePos[1] + offsetsY[i], basePos[2] + (i === 1 ? 0 : 70)];
            var L = addSakugi3D(comp, id, {
                tIn: tStart, tOut: o.tOut,
                targetW: o.targetW || 1100, pos: p, rotZ: o.rotZ || 0,
                blend: (i === 1 ? BlendingMode.NORMAL : BlendingMode.SCREEN),
                name: (o.name || id) + "_Stk" + i
            });
            animWhip(L, tStart, Math.max(tStart + 2 / FPS, snapF(o.tLand)), p, (i % 2 === 0 ? -420 : 420), 0, (i % 2 === 0 ? 35 : -35));
            safeKeys(MV.tr(L, "opacity"), [[tStart, 0], [tStart + 2 / FPS, alphas[i]]], "linear");
            outL.push(L);
        }
        return outL;
    }

    // Crisp horizontal micro-slice on bespoke chrome sakugi PNG (stays 100% readable!)
    function addChromeSlice(comp, id, o, tIn, tLand, tSlice) {
        var sub = MV.comp("MV_ChrSlice_" + Math.round(tIn * 100), W, H, DUR, FPS, [0, 0, 0]);
        sub.motionBlur = true;
        var baseXY = [o.pos[0], o.pos[1], 0];
        var L0 = addSakugi3D(sub, id, {tIn: tIn, tOut: o.tOut, targetW: o.targetW || 560, pos: baseXY});
        animSlam(L0, tIn, tLand, baseXY, -780, -6, -15);
        var cy = o.pos[1];
        var halves = [
            {rect: [0, 0, W, cy], dx: -24, dy: -5},
            {rect: [0, cy, W, H], dx:  24, dy:  5}
        ];
        for (var i = 0; i < 2; i++) {
            var h = halves[i];
            var SL = comp.layers.add(sub);
            SL.inPoint = tIn; SL.outPoint = o.tOut;
            SL.threeDLayer = true; SL.motionBlur = true;
            var mp = SL.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            var sh = new Shape();
            var r = h.rect;
            sh.vertices = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
            sh.closed = true;
            mp.property("ADBE Mask Shape").setValue(sh);
            var zb = o.pos[2] || -200;
            safeKeys(MV.tr(SL, "position"), [
                [tIn, [W / 2, H / 2, zb]],
                [tSlice, [W / 2, H / 2, zb]],
                [snapF(tSlice + 0.14), [W / 2 + h.dx, H / 2 + h.dy, zb - 25]],
                [o.tOut, [W / 2 + h.dx * 1.25, H / 2 + h.dy * 1.15, zb - 55]]
            ], "out");
        }
    }

    // BOLD Extreme Character Crop helper (poster-grade close-ups, NOT polite full-body sprites!)
    function addBoldChar3D(comp, ft, o) {
        var L = comp.layers.add(ft);
        L.name = o.name || "BoldChar";
        L.inPoint = Math.max(0, snapF(o.tIn));
        L.outPoint = Math.min(DUR, snapF(o.tOut));
        L.threeDLayer = true;
        L.motionBlur = true;
        var s = (H * (o.hRatio || 2.8) / ft.height) * 100;
        MV.tr(L, "scale").setValue([o.flipX ? -s : s, s, 100]);
        if (o.rotZ) L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(o.rotZ);
        if (o.tLand) {
            safeKeys(MV.tr(L, "position"), [[L.inPoint, o.pos0], [snapF(o.tLand), o.pos1], [L.outPoint, o.pos2 || o.pos1]], "out");
        } else {
            safeKeys(MV.tr(L, "position"), [[L.inPoint, o.pos0], [L.outPoint, o.pos1 || o.pos0]], "linear");
        }
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.duotone) {
            // Deep Cobalt-Blue / Hot-Magenta cinematic lighting integration (Screenshot 1 mood!)
            MV.fx(L, "ADBE Tint", {
                "ADBE Tint-0001": MV.hex("#061233"),
                "ADBE Tint-0002": MV.hex("#E0F6FF"),
                "ADBE Tint-0003": o.duotone
            });
        }
        return L;
    }

    // Editorial vertical margin rails (Screenshot 1 left & right delicate margin subtitles!)
    function addEditorialRails(comp, id, tIn, tOut, opacity) {
        var xs = [72, W - 72];
        for (var i = 0; i < 2; i++) {
            var R = addSakugi3D(comp, id, {
                tIn: tIn, tOut: tOut, targetH: 760,
                pos: [xs[i], H / 2, -40], blur: false, name: "Rail_" + id + "_" + i
            });
            safeKeys(MV.tr(R, "opacity"), [
                [tIn, 0], [snapF(tIn + 0.14), opacity || 62],
                [snapF(tOut - 0.14), opacity || 62], [tOut, 0]
            ], "linear");
        }
    }

    // =================================================================
    // COMP 1: MV_World (Dense Cobalt 3D Stage + White Marble Atrium + Neon Alley + Local Screen Filters!)
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_BG);
    compWorld.motionBlur = true;
    MV.solid(compWorld, C_BG, "WorldBase");

    // --- Rich Architectural 3D World Schedule (Unobstructed 6.5..13.0s Cobalt Stage + Sculpted White Atrium!) ---
    // 0.00..4.86 : Dense Industrial Cobalt 3D Stage (clean sweeping unobstructed view from 6.5s!)
    addLoopVideo(compWorld, ftStage, 0.00, 4.86, 6.5, 106, 100, "W_Stage_Intro");
    // 4.86..7.82 : Cobalt 3D Stage mid-sweep (ADDICTION + Extreme Macro Face 止められない衝動)
    addLoopVideo(compWorld, ftStage, 4.86, 7.82, 8.8, 108, 100, "W_Stage_C1A");
    // 7.82..10.52: Neon Alley 3D -> receives LOCAL MONOCHROME HALFTONE DOT-MATRIX FILTER (Screenshot 2!)
    addLoopVideo(compWorld, ftAlley, 7.82, 10.52, 7.82, 108, 100, "W_Alley_Halftone1");
    // 10.52..12.34: Diagonal 3-Panel Split (Cobalt Stage center + Macro Eye top + Macro Smirk bottom!)
    addLoopVideo(compWorld, ftStage, 10.52, 12.34, 9.2, 108, 100, "W_Stage_SplitMid");
    // 12.34..13.26: WHITE ARCHITECTURAL MARBLE ATRIUM SHOCK CUT! (graded below so concrete ribs pop richly!)
    addLoopVideo(compWorld, ftAtrium, 12.34, 13.26, 0.6, 106, 100, "W_Atrium_Shock1");
    // 13.26..15.08: Cobalt 3D Stage deepened (壊れるほど DANCING)
    addLoopVideo(compWorld, ftStage, 13.26, 15.08, 7.2, 110, 82, "W_Stage_Dancing");
    // 15.08..17.76: Neon Alley 3D deepened cobalt (Bold extreme macro eye/face close-up 誰にも邪魔させない)
    addLoopVideo(compWorld, ftAlley, 15.08, 17.76, 15.08, 110, 72, "W_Alley_BoldFace");
    // 17.76..20.04: Cobalt 3D Stage wide atmospheric glow (Bold back-shoulder QUEEN poster shot!)
    addLoopVideo(compWorld, ftStage, 17.76, 20.04, 10.0, 104, 92, "W_Stage_Queen");

    // --- DROP 1 (20.04..27.35) ---
    // 20.04..20.98: Cobalt 3D Stage unobstructed (Move it stacked wireframe)
    addLoopVideo(compWorld, ftStage, 20.04, 20.98, 7.8, 112, 100, "W_Stage_D1_Move");
    // 20.98..22.82: Neon Alley 3D (Turn it up + CRT Scanline Accent on 21.92..22.82!)
    addLoopVideo(compWorld, ftAlley, 20.98, 22.82, 20.98, 112, 100, "W_Alley_D1_Turn");
    // 22.82..23.66: Cobalt 3D Stage unobstructed (もっと HIGHER #1)
    addLoopVideo(compWorld, ftStage, 22.82, 23.66, 9.6, 114, 100, "W_Stage_D1_H1");
    // 23.66..24.60: Neon Alley 3D + LOCAL MONOCHROME HALFTONE FILTER! (HIGHER #2!)
    addLoopVideo(compWorld, ftAlley, 23.66, 24.60, 23.66, 114, 100, "W_Alley_D1_H2_HT");
    // 24.60..25.44: WHITE MARBLE ATRIUM! (HIGHER #3!)
    addLoopVideo(compWorld, ftAtrium, 24.60, 25.44, 3.0, 108, 100, "W_Atrium_D1_H3");
    // 25.44..27.35: Cobalt 3D Stage unobstructed (Cumulative WE / DON'T / STOP -> Extreme Macro Eyes TONIGHT!)
    addLoopVideo(compWorld, ftStage, 25.44, 27.35, 8.2, 108, 78, "W_Stage_D1_End");

    // --- DROP 2 (27.35..35.22) ---
    // 27.35..29.66: Neon Alley 3D -> Clean architectural 2x2 Tile in Master (glowing wet corridor kaleidoscope!)
    addLoopVideo(compWorld, ftAlley, 27.35, 29.66, 27.35, 108, 100, "W_Alley_D2_Tile");
    // 29.66..30.18: Deep unobstructed Cobalt Stage (もっと)
    addLoopVideo(compWorld, ftStage, 29.66, 30.18, 10.6, 112, 72, "W_Stage_D2_Motto");
    // 30.18..32.70: 4x HIGHER! CLIMAX (Cobalt Stage <-> White Marble Atrium <-> Halftone Alley <-> White Marble Atrium!)
    addLoopVideo(compWorld, ftStage,  30.18, 30.64, 8.5,  114, 100, "W_Stage_D2_H1");
    addLoopVideo(compWorld, ftAtrium, 30.64, 31.14, 5.2,  108, 100, "W_Atrium_D2_H2");
    addLoopVideo(compWorld, ftAlley,  31.14, 31.64, 31.14,116, 100, "W_Alley_D2_H3_HT");
    addLoopVideo(compWorld, ftAtrium, 31.64, 32.70, 7.0,  112, 100, "W_Atrium_D2_H4");
    // 32.70..34.04: Unobstructed Cobalt 3D Stage (drumless vocal breath WE / DON'T / STOP!)
    addLoopVideo(compWorld, ftStage,  32.70, 34.04, 6.8,  106, 80,  "W_Stage_D2_Breath");
    // 34.04..35.22: Unobstructed Cobalt 3D Stage Finale (Extreme Macro Eyes + Liquid Chrome TONIGHT!)
    addLoopVideo(compWorld, ftStage,  34.04, 35.22, 11.2, 110, 95,  "W_Stage_Finale");

    // --- Stage 6: Bold Diagonal 3-Panel Split (10.52..12.34) inside MV_World ---
    (function buildDiagPanels() {
        var t0 = 10.52, t1 = 12.34;
        var pTop = compWorld.layers.add(ftE01a);
        pTop.inPoint = t0; pTop.outPoint = t1; pTop.motionBlur = true;
        var sEye = (W * 1.15 / ftE01a.width) * 100; // Bold zoomed macro eyes!
        MV.tr(pTop, "scale").setValue([sEye, sEye]);
        safeKeys(MV.tr(pTop, "position"), [[t0, [700, 260]], [snapF(t0 + 0.14), [890, 270]], [t1, [960, 275]]], "out");
        var matTop = MV.solid(compWorld, C_WHT, "Matte_DiagTop"); MV.span(matTop, t0, t1);
        var shMT = new Shape(); shMT.vertices = [[0, 0], [1920, 0], [1920, 250], [0, 470]]; shMT.closed = true;
        matTop.property("ADBE Mask Parade").addProperty("ADBE Mask Atom").property("ADBE Mask Shape").setValue(shMT);
        MV.matte(pTop, matTop, "alpha");

        var pBot = compWorld.layers.add(ftE07b);
        pBot.inPoint = t0; pBot.outPoint = t1; pBot.motionBlur = true;
        var sSmk = (W * 1.10 / ftE07b.width) * 100; // Bold zoomed macro smirk!
        MV.tr(pBot, "scale").setValue([sSmk, sSmk]);
        safeKeys(MV.tr(pBot, "position"), [[t0, [1260, 825]], [snapF(t0 + 0.14), [1040, 815]], [t1, [960, 805]]], "out");
        var matBot = MV.solid(compWorld, C_WHT, "Matte_DiagBot"); MV.span(matBot, t0, t1);
        var shMB = new Shape(); shMB.vertices = [[0, 830], [1920, 610], [1920, 1080], [0, 1080]]; shMB.closed = true;
        matBot.property("ADBE Mask Parade").addProperty("ADBE Mask Atom").property("ADBE Mask Shape").setValue(shMB);
        MV.matte(pBot, matBot, "alpha");

        // Deep cinema-black diagonal scrim band (clean contrast, NO neon stick rails!)
        var midBand = MV.solid(compWorld, [0.01, 0.015, 0.03], "DiagMidScrim", 2400, 390);
        MV.span(midBand, t0, t1);
        MV.tr(midBand, "position").setValue([960, 540]);
        MV.tr(midBand, "rotation").setValue(-6.54);
        MV.tr(midBand, "opacity").setValue(84);
    })();

    // --- LOCAL SCREEN FILTER #1: MONOCHROME HALFTONE DOT-MATRIX (Exact Screenshot 2 Aesthetic!) ---
    // Applied strictly to 3 contrast windows: [7.82..10.52], [23.66..24.60], [31.14..31.64]
    function addHalftoneFilter(tIn, tOut, withHud) {
        // 1. High-contrast monochrome silver-violet adjustment layer
        var adj = MV.solid(compWorld, C_WHT, "Filter_HT_BW_" + Math.round(tIn * 10));
        adj.adjustmentLayer = true;
        MV.span(adj, tIn, tOut);
        MV.fx(adj, "ADBE Tint", {
            "ADBE Tint-0001": MV.hex("#04040A"),
            "ADBE Tint-0002": MV.hex("#E6E2F5"),
            "ADBE Tint-0003": 96
        });
        MV.fx(adj, "ADBE Brightness & Contrast 2", {
            "ADBE Brightness & Contrast 2-0001": 18,
            "ADBE Brightness & Contrast 2-0002": 58
        });
        // 2. Razor 10px Halftone Dot-Matrix Multiply Grid!
        var ht = compWorld.layers.add(ftHalftone);
        ht.name = "Filter_HT_Dots_" + Math.round(tIn * 10);
        MV.span(ht, tIn, tOut);
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(90);
        // 3. Optional subtle top-left editorial micro-copy HUD (exact Screenshot 2!)
        if (withHud) {
            var hd = compWorld.layers.add(ftHud);
            hd.name = "Filter_HT_HUD_" + Math.round(tIn * 10);
            MV.span(hd, tIn, tOut);
            MV.tr(hd, "opacity").setValue(85);
        }
    }
    addHalftoneFilter(7.82, 10.52, true);
    addHalftoneFilter(23.66, 24.60, false);
    addHalftoneFilter(31.14, 31.64, false);

    // --- SCULPTURAL CONTRAST GRADE ON WHITE MARBLE ATRIUM CUTS (so concrete arches & marble shadows pop richly!) ---
    function addAtriumGrade(tIn, tOut) {
        var g = MV.solid(compWorld, C_WHT, "Grade_Atrium_" + Math.round(tIn * 10));
        g.adjustmentLayer = true;
        MV.span(g, tIn, tOut);
        MV.fx(g, "ADBE Brightness & Contrast 2", {
            "ADBE Brightness & Contrast 2-0001": -26,
            "ADBE Brightness & Contrast 2-0002": 42
        });
        MV.fx(g, "ADBE Tint", {
            "ADBE Tint-0001": MV.hex("#162238"),
            "ADBE Tint-0002": MV.hex("#DCEEFF"),
            "ADBE Tint-0003": 28
        });
        // Subtle editorial halftone paper texture over bright white marble (26% multiply -> rich architectural print!)
        var hta = compWorld.layers.add(ftHalftone);
        MV.span(hta, tIn, tOut);
        hta.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(hta, "opacity").setValue(26);
    }
    addAtriumGrade(12.34, 13.26);
    addAtriumGrade(24.60, 25.44);
    addAtriumGrade(30.64, 31.14);
    addAtriumGrade(31.64, 32.70);

    // --- LOCAL SCREEN FILTER #2: CRT PHOSPHOR SCANLINES (21.92..22.82s Drop 1 Turn It Up #2) ---
    (function addCRTFilter() {
        var t0 = 21.92, t1 = 22.82;
        var crt = compWorld.layers.add(ftCRT);
        crt.name = "Filter_CRT_Scan";
        MV.span(crt, t0, t1);
        crt.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(crt, "opacity").setValue(55);
    })();

    // Gentle Cinema Anamorphic Bloom ONLY on MV_World highlights (threshold 175 -> rich film halation, zero mud!)
    var adjBloom = MV.solid(compWorld, C_WHT, "World_CinemaBloom");
    adjBloom.adjustmentLayer = true;
    MV.fx(adjBloom, "ADBE Glo2", {
        "ADBE Glo2-0002": 175,
        "ADBE Glo2-0003": 36,
        "ADBE Glo2-0004": 0.55
    });

    // Subtle 2-frame transition flash ONLY on major world-inversion cuts (4.86, 12.34, 20.04, 24.60, 30.64, 31.64, 34.04)
    var flashTimes = [4.86, 12.34, 20.04, 24.60, 30.64, 31.64, 34.04];
    var flashL = MV.solid(compWorld, C_WHT, "World_ShockFlash");
    flashL.blendingMode = BlendingMode.ADD;
    var fKeys = [[0, 0]];
    for (var fi = 0; fi < flashTimes.length; fi++) {
        var ftm = flashTimes[fi];
        fKeys.push([snapF(ftm - 0.04), 0]);
        fKeys.push([snapF(ftm), 76]);
        fKeys.push([snapF(ftm + 0.08), 0]);
    }
    safeKeys(MV.tr(flashL, "opacity"), fKeys, "linear");


    // =================================================================
    // COMP 2: MV_Kinetic3D (True 3D Camera + Selective Real-Kick Punches + 100% Bespoke 作字 + Bold Crops!)
    // =================================================================
    var compK = MV.comp("MV_Kinetic3D", W, H, DUR, FPS, [0, 0, 0]);
    compK.motionBlur = true;
    compK.shutterAngle = 140;  // Crisp cinema blur that clears dead-on at tLand (ZERO sluggish smear!)
    compK.shutterPhase = -70;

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

    // --- SELECTIVE REAL-KICK ZOOM PUNCHES ONLY (ZERO full-song beat vibration! ZERO drift!) ---
    // Exact measured kick timestamps from no_vocals.wav sub-bass transients (-0.03s visual lead!)
    var peakKicks = P.peak_kicks || [
        // Drop 1 high-energy peaks
        [20.09, 280], [20.55, 220], [21.01, 260], [21.92, 260],
        [22.83, 210], [23.29, 260], [23.75, 310], [24.66, 360], [26.82, 340],
        // Drop 2 peaks + 4x HIGHER stutter (ZERO fake kicks during 31.7..34.1 drumless vocal break!)
        [27.40, 290], [28.31, 290], [29.23, 270],
        [30.14, 300], [30.60, 350], [31.06, 380], [31.50, 440],
        [34.10, 320], [34.69, 360]
    ];
    var zKeys = [[0.00, 1777.78]];
    for (var ki = 0; ki < peakKicks.length; ki++) {
        var kt = peakKicks[ki][0], kamp = peakKicks[ki][1];
        zKeys.push([snapF(kt - 0.04), 1777.78]);
        zKeys.push([snapF(kt),        1777.78 + kamp]);
        zKeys.push([snapF(kt + 0.16), 1777.78]);
    }
    zKeys.push([DUR, 1777.78]);
    safeKeys(camZoom, zKeys, "out");

    // --- Silky, Deliberate Cinematic 3D Camera Choreography (Composure + Sudden High-Speed Impact!) ---
    safeKeys(MV.tr(camPos, "position"), [
        [0.00,  [960, 540, -140]], [4.22, [960, 540,  160]],
        [4.26,  [960, 540,  -60]], [4.84, [960, 540,   40]],
        [4.88,  [960, 540, -180]], [5.94, [960, 540,   80]],
        [5.98,  [1040, 540, -60]], [7.80, [910, 535,  100]],
        // Stage 5: Halftone Monochrome + smooth 90deg whip
        [7.84,  [960, 540,  -60]], [8.96, [960, 540,   20]], [9.10, [960, 540, 160]], [10.50, [960, 540, 220]],
        // Stage 6-7
        [10.54, [960, 540,  -40]], [12.32, [960, 540,  70]],
        [12.36, [960, 540, -240]], [12.48, [960, 540,  80]], [13.24, [960, 540, 180]],
        // Stage 8-9-10 (smooth luxurious cinema glides!)
        [13.28, [960, 540,  -60]], [15.06, [960, 540, 120]],
        [15.10, [1010, 540, -80]], [17.74, [910, 530,  90]],
        [17.78, [960, 555,  -60]], [20.00, [960, 530,  70]],
        // Drop 1 & Drop 2 energetic whip-pans
        [20.04, [820, 540, -120]], [20.16, [960, 540,  40]], [20.52, [1100, 540, -90]], [20.62, [960, 540, 60]],
        [20.98, [960, 540, -140]], [21.92, [960, 540,  80]], [22.80, [960, 540, 140]],
        [22.84, [960, 540,  -60]], [24.58, [960, 540, 140]], [25.44, [960, 540,   0]],
        [26.75, [960, 540, -140]], [27.34, [960, 540,  90]],
        [27.36, [960, 540, -100]], [29.66, [960, 540, 100]],
        [30.18, [960, 540, -160]], [30.64, [960, 540,  60]], [31.14, [960, 540, -180]], [31.64, [960, 540, 180]],
        [32.70, [960, 540,  -60]], [34.02, [960, 540,  60]], [34.06, [960, 540, -160]], [35.22, [960, 540, 100]]
    ], "out");

    safeKeys(camRot.property("ADBE Transform Group").property("ADBE Rotate Z"), [
        [0.00,  -4], [4.22,  0], [4.88, -3], [5.94, 2],
        [5.98,  -2], [7.80,  2],
        // True 90deg whip on 身体中を -> 駆け巡る
        [7.84,   0], [8.94,  0], [9.10, -90], [10.50, -90],
        [10.54,  0], [12.32, 0], [12.36,  8], [12.48, 0], [13.24, -3],
        [13.28, -4], [15.06, 3], [15.10,  4], [17.74, -4],
        [17.78,  0], [20.00, 0],
        [20.04, -7], [20.52, 7], [20.98, -4], [21.92, 5], [22.84, 0],
        [23.66,  5], [24.60, -6], [25.44, 0], [26.75, 6], [26.86, 0],
        [27.36, -4], [28.26, 4], [29.66, 0],
        [30.18, -6], [30.64, 9], [31.14, -11], [31.64, 5], [32.68, 0],
        [32.72,  0], [34.04, 0], [35.22, -2]
    ], "out");

    // -----------------------------------------------------------------
    // STAGE 1-2 (0.92..4.24s): Bespoke Liquid-Chrome Japanese 作字 (ZERO subtag overlap!)
    // -----------------------------------------------------------------
    var L2a = addSakugi3D(compK, "s2_motto", {tIn: 0.92, tOut: 4.24, targetW: 880, pos: [660, 335, -40]});
    animSlam(L2a, 0.92, 1.02, [660, 335, -40], -760, -8, -40);

    var L2b = addSakugi3D(compK, "s2_tsure", {tIn: 2.56, tOut: 4.24, targetW: 920, pos: [1160, 685, -90]});
    animWhip(L2b, 2.56, 2.66, [1160, 685, -90], 780, 0, -50);

    // -----------------------------------------------------------------
    // STAGE 3 (4.18..5.96s): Screenshot-1 3-Layer Translucent Double-Wireframe "NEON" -> Liquid Chrome "ADDICTION"!
    // -----------------------------------------------------------------
    addWireStack3D(compK, "s3_neon", {
        tIn: 4.18, tLand: 4.27, tOut: 4.86, targetW: 1120, pos: [960, 540, -60], offsetsY: [-235, 0, 235], alphas: [45, 100, 45]
    });
    var L3b = addSakugi3D(compK, "s3_addict", {tIn: 4.78, tOut: 5.96, targetW: 1380, pos: [960, 540, -80]});
    animSlam(L3b, 4.78, 4.87, [960, 540, -80], -860, 7, -110);

    // -----------------------------------------------------------------
    // STAGE 4 (5.95..7.82s): TRUE EXTREME MACRO FACE & EYE CLOSE-UP (hRatio=5.2!) + Chrome 作字 "止められない / 衝動"!
    // -----------------------------------------------------------------
    // Eyes & silver bangs dominate right 65% of screen (scaled H=5616px -> eyes dead-center y=478px, forehead cropped!)
    addBoldChar3D(compK, ftJsna, {
        name: "S4_TrueMacroFace", tIn: 5.95, tOut: 7.82, tLand: 6.10,
        hRatio: 5.20, pos0: [1520, 2560, -20], pos1: [1350, 2500, -20], pos2: [1280, 2470, -80],
        duotone: 22
    });
    addEditorialRails(compK, "rail_c1", 5.95, 7.82, 58);

    var L4a = addSakugi3D(compK, "s4_tome", {tIn: 5.95, tOut: 7.82, targetW: 760, pos: [540, 355, -220]});
    animWhip(L4a, 5.95, 6.04, [540, 355, -220], -640, 0, 35);

    // Clean explosive liquid-chrome 衝動 slam (100% razor legible, zero blurry double-slice mud!)
    var L4b = addSakugi3D(compK, "s4_shodo", {tIn: 6.88, tOut: 7.82, targetW: 620, pos: [570, 645, -250]});
    animSlam(L4b, 6.88, 6.97, [570, 645, -250], -860, -8, -90);

    // -----------------------------------------------------------------
    // STAGE 5 (7.78..10.52s): SCREENSHOT-2 MONOCHROME HALFTONE + RAZOR CALLIGRAPHIC MINCHO + 90° WHIP!
    // Exact vocal: 身体中を@7.95 -> land 7.87s | 駆け巡る@9.15 -> land 9.07s
    // -----------------------------------------------------------------
    var L5a = addSakugi3D(compK, "s5_karada", {tIn: 7.78, tOut: 9.02, targetW: 860, pos: [960, 540, -60]});
    animSlam(L5a, 7.78, 7.87, [960, 540, -60], -720, -4, -35);

    // Rotated -90deg in 3D space so when Camera whips -90deg it locks HORIZONTAL & UPRIGHT!
    var L5b = addSakugi3D(compK, "s5_kake", {tIn: 8.98, tOut: 10.52, targetW: 940, pos: [960, 540, -100], rotZ: -90});
    safeKeys(MV.tr(L5b, "position"), [
        [8.98, [960, 540, -840]], [9.08, [960, 540, -100]], [10.52, [960, 540, -180]]
    ], "out");
    safeKeys(MV.tr(L5b, "opacity"), [[8.98, 0], [9.03, 100]], "linear");

    // -----------------------------------------------------------------
    // STAGE 6 (10.50..12.34s): BOLD MACRO DIAGONAL SPLIT + Double-Wireframe ELECTRIC + Chrome SENSATION!
    // Exact vocal: Electric@10.68 -> land 10.59s | sensation@11.45 -> land 11.36s
    // -----------------------------------------------------------------
    var L6a = addSakugi3D(compK, "s6_elec", {tIn: 10.50, tOut: 12.34, targetW: 1020, pos: [820, 475, -80], rotZ: -6.54});
    animWhip(L6a, 10.50, 10.59, [820, 475, -80], -780, 90, 55);

    var L6b = addSakugi3D(compK, "s6_sens", {tIn: 11.27, tOut: 12.34, targetW: 1120, pos: [1060, 610, -120], rotZ: -6.54});
    animWhip(L6b, 11.27, 11.36, [1060, 610, -120], 820, -95, -60);

    // -----------------------------------------------------------------
    // STAGE 7 (12.32..13.26s): WHITE ARCHITECTURAL MARBLE ATRIUM + OBSIDIAN LIQUID CHROME "ADDICTION"!
    // Exact vocal: ADDICTION@12.50 -> land 12.41s
    // -----------------------------------------------------------------
    var L7 = addSakugi3D(compK, "s7_add_blk", {tIn: 12.32, tOut: 13.26, targetW: 1440, pos: [960, 540, -80]});
    animSlam(L7, 12.32, 12.41, [960, 540, -80], 1400, -8, -180);

    // -----------------------------------------------------------------
    // STAGE 8 (13.25..15.08s): Calligraphic Mincho "壊れるほど" + Liquid Chrome "DANCING" + Translucent Wire Stack!
    // Exact vocal: 壊れるほど@13.42 -> land 13.34s | Dancing@14.30 -> land 14.21s
    // -----------------------------------------------------------------
    var L8a = addSakugi3D(compK, "s8_kowa", {tIn: 13.25, tOut: 15.08, targetW: 780, pos: [760, 395, -60], rotZ: -5});
    animSlam(L8a, 13.25, 13.34, [760, 395, -60], -720, -10, -40);

    var L8b = addSakugi3D(compK, "s8_dancing", {tIn: 14.12, tOut: 15.08, targetW: 1320, pos: [1020, 620, -160], rotZ: -5});
    animSlam(L8b, 14.12, 14.21, [1020, 620, -160], -860, 10, -130);

    // -----------------------------------------------------------------
    // STAGE 9 (15.05..17.76s): EXTREME MACRO SMIRK & CHIN/CHOKER CLOSE-UP (e07b - ZERO front-sprite reuse!) + Chrome 作字!
    // -----------------------------------------------------------------
    var ch9 = compK.layers.add(ftE07b);
    ch9.name = "S9_MacroSmirkBg";
    ch9.inPoint = snapF(15.05); ch9.outPoint = snapF(17.76);
    ch9.threeDLayer = true; ch9.motionBlur = true;
    var s9c = (W * 1.38 / ftE07b.width) * 100;
    MV.tr(ch9, "scale").setValue([s9c, s9c, 100]);
    ch9.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-5);
    safeKeys(MV.tr(ch9, "position"), [[15.05, [860, 560, 40]], [17.76, [1040, 520, -40]]], "linear");
    MV.tr(ch9, "opacity").setValue(78);
    MV.fx(ch9, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#06102B"), "ADBE Tint-0002": MV.hex("#E4F2FF"), "ADBE Tint-0003": 42});
    addEditorialRails(compK, "rail_c2", 15.05, 17.76, 58);

    var L9a = addSakugi3D(compK, "s9_dare", {tIn: 15.05, tOut: 17.76, targetW: 560, pos: [580, 355, -180]});
    animWhip(L9a, 15.05, 15.14, [580, 355, -180], -660, 0, 40);

    var L9b = addSakugi3D(compK, "s9_jama", {tIn: 16.22, tOut: 17.76, targetW: 1120, pos: [1040, 680, -220]});
    animSlam(L9b, 16.22, 16.31, [1040, 680, -220], -840, 6, -90);

    // -----------------------------------------------------------------
    // STAGE 10 (17.75..20.04s): BOLD CINEMA-POSTER BACK-SHOULDER CLOSE-UP (e04a hRatio=2.45!) + Chrome Serif QUEEN!
    // -----------------------------------------------------------------
    addBoldChar3D(compK, ftE04a, {
        name: "S10_BoldBackPoster", tIn: 17.75, tOut: 20.04, tLand: 17.95,
        hRatio: 2.45, pos0: [960, 1410, 60], pos1: [960, 1290, 20], pos2: [960, 1230, -40],
        duotone: 25
    });
    // Soft dark radial contrast halo behind QUEEN so 'QU' pops cleanly over her silver hair!
    var qScrim = MV.solid(compK, [0.01, 0.01, 0.03], "S10_QueenHalo", 1360, 340);
    qScrim.inPoint = snapF(18.62); qScrim.outPoint = snapF(20.04);
    qScrim.threeDLayer = true;
    MV.tr(qScrim, "position").setValue([960, 540, -160]);
    var qm = qScrim.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var qsh = new Shape(); qsh.vertices = [[60, 40], [1300, 40], [1300, 300], [60, 300]]; qsh.closed = true;
    qm.property("ADBE Mask Shape").setValue(qsh);
    qm.property("ADBE Mask Feather").setValue([140, 90]);
    MV.tr(qScrim, "opacity").setValue(68);
    var L10a = addSakugi3D(compK, "s10_tonight", {tIn: 17.75, tOut: 20.04, targetW: 520, pos: [520, 315, -120]});
    animWhip(L10a, 17.75, 17.84, [520, 315, -120], -380, 0, 25);

    var L10b = addSakugi3D(compK, "s10_imthe", {tIn: 18.32, tOut: 20.04, targetW: 410, pos: [1360, 375, -130]});
    animWhip(L10b, 18.32, 18.41, [1360, 375, -130], 380, 0, -25);

    var L10c = addSakugi3D(compK, "s10_queen", {tIn: 18.62, tOut: 20.04, targetW: 1120, pos: [960, 540, -200]});
    animSlam(L10c, 18.62, 18.71, [960, 540, -200], -860, 0, -90);

    var L10d = addSakugi3D(compK, "s10_ofthe", {tIn: 19.12, tOut: 20.04, targetW: 390, pos: [650, 745, -160]});
    animWhip(L10d, 19.12, 19.21, [650, 745, -160], 0, 160, 0);

    var L10e = addSakugi3D(compK, "s10_night", {tIn: 19.52, tOut: 20.04, targetW: 660, pos: [1190, 745, -210]});
    animSlam(L10e, 19.52, 19.62, [1190, 745, -210], -820, 4, -80);

    // =================================================================
    // DROP 1 (20.04..27.35s) - BESPOKE CHROME + DOUBLE-WIREFRAME STACKS + LOCAL FILTERS!
    // =================================================================
    // 20.04..20.98: MOVE IT (2-hit double wireframe stack!)
    addWireStack3D(compK, "d_move", {
        tIn: 20.04, tLand: 20.13, tOut: 20.98, targetW: 1140, pos: [960, 450, -100], offsetsY: [-210, 0], alphas: [50, 100], name: "D1_M1"
    });
    var D1m2 = addSakugi3D(compK, "d_move", {tIn: 20.50, tOut: 20.98, targetW: 1180, pos: [960, 645, -160]});
    animWhip(D1m2, 20.50, 20.59, [960, 645, -160], 980, 0, -60);

    // 20.96..22.82: TURN IT UP x2 (Liquid Chrome!)
    var D1t1 = addSakugi3D(compK, "d_turn", {tIn: 20.96, tOut: 21.92, targetW: 1160, pos: [960, 540, -120]});
    animSlam(D1t1, 20.96, 21.04, [960, 540, -120], -860, -8, -110);

    var D1t2 = addSakugi3D(compK, "d_turn", {tIn: 21.92, tOut: 22.82, targetW: 1260, pos: [960, 540, -150]});
    animWhip(D1t2, 21.92, 22.01, [960, 540, -150], 0, 480, 0);

    // 22.80..25.44: もっと -> HIGHER #1 -> HIGHER #2 (Halftone!) -> HIGHER #3 (White Marble Atrium + Obsidian Chrome!)
    var D1mo = addSakugi3D(compK, "d_motto", {tIn: 22.80, tOut: 23.66, targetW: 480, pos: [520, 720, -100]});
    animWhip(D1mo, 22.80, 22.89, [520, 720, -100], 0, 280, 0);

    var D1h1 = addSakugi3D(compK, "d_higher", {tIn: 23.22, tOut: 23.66, targetW: 1080, pos: [1040, 560, -120]});
    animSlam(D1h1, 23.22, 23.31, [1040, 560, -120], -840, -6, -70);

    var D1h2 = addSakugi3D(compK, "d_higher", {tIn: 23.66, tOut: 24.60, targetW: 1280, pos: [960, 520, -160]});
    animSlam(D1h2, 23.66, 23.74, [960, 520, -160], -880, 8, -100);

    var D1h3 = addSakugi3D(compK, "d_higher_dk", {tIn: 24.58, tOut: 25.44, targetW: 1460, pos: [960, 510, -180]});
    animSlam(D1h3, 24.58, 24.67, [960, 510, -180], 1500, -10, -180);

    // 25.44..27.35: Cumulative WE / DON'T / STOP -> EXTREME MACRO EYES + Liquid Chrome TONIGHT!
    var D1w1 = addSakugi3D(compK, "d_we",   {tIn: 25.44, tOut: 26.75, targetW: 440, pos: [620, 325, -100]});
    animSlam(D1w1, 25.44, 25.53, [620, 325, -100], -800, -8, -30);

    var D1w2 = addSakugi3D(compK, "d_dont", {tIn: 25.85, tOut: 26.75, targetW: 860, pos: [1140, 530, -140]});
    animWhip(D1w2, 25.85, 25.94, [1140, 530, -140], 860, 0, -40);

    var D1w3 = addSakugi3D(compK, "d_stop", {tIn: 26.36, tOut: 26.75, targetW: 760, pos: [760, 735, -180]});
    animSlam(D1w3, 26.36, 26.45, [760, 735, -180], -840, -6, -50);

    // TRUE EXTREME MACRO EYES (e01a zoomed 1.25x filling entire widescreen frame! ZERO front-sprite reuse!)
    var chD1 = compK.layers.add(ftE01a);
    chD1.name = "D1_TrueMacroEyes";
    chD1.inPoint = snapF(26.75); chD1.outPoint = snapF(27.35);
    chD1.threeDLayer = true; chD1.motionBlur = true;
    var sD1e = (W * 1.22 / ftE01a.width) * 100;
    MV.tr(chD1, "scale").setValue([sD1e, sD1e, 100]);
    safeKeys(MV.tr(chD1, "position"), [[26.75, [960, 480, 40]], [27.35, [960, 440, -90]]], "out");
    var D1w4 = addSakugi3D(compK, "d_tonight", {tIn: 26.75, tOut: 27.35, targetW: 1380, pos: [960, 745, -240]});
    animSlam(D1w4, 26.75, 26.84, [960, 745, -240], -880, 0, -120);

    // =================================================================
    // DROP 2 (27.35..35.22s) - ARCHITECTURAL 2x2 TILE + 4x HIGHER STUTTER + MACRO FINALE!
    // =================================================================
    addWireStack3D(compK, "d_move", {
        tIn: 27.35, tLand: 27.44, tOut: 28.26, targetW: 1180, pos: [960, 455, -140], offsetsY: [-215, 0], alphas: [50, 100], name: "D2_M1"
    });
    var D2m2 = addSakugi3D(compK, "d_move", {tIn: 27.87, tOut: 28.26, targetW: 1220, pos: [960, 650, -180]});
    animWhip(D2m2, 27.87, 27.96, [960, 650, -180], -980, 0, 60);

    var D2t1 = addSakugi3D(compK, "d_turn", {tIn: 28.26, tOut: 29.22, targetW: 1220, pos: [960, 540, -160]});
    animSlam(D2t1, 28.26, 28.34, [960, 540, -160], -880, 8, -110);

    var D2t2 = addSakugi3D(compK, "d_turn", {tIn: 29.22, tOut: 29.66, targetW: 1300, pos: [960, 540, -180]});
    animWhip(D2t2, 29.22, 29.31, [960, 540, -180], -900, 0, 70);

    var D2mo = addSakugi3D(compK, "d_motto", {tIn: 29.66, tOut: 30.18, targetW: 620, pos: [960, 540, -140]});
    animSlam(D2mo, 29.66, 29.74, [960, 540, -140], -840, 0, -90);

    // 4x HIGHER! CLIMAX (Cobalt Stage -> White Atrium -> Halftone Alley -> White Atrium!)
    var h4s = [
        {id: "d_higher",    tIn: 30.17, tLand: 30.26, tOut: 30.64, w: 1180, zf: -840, r: -6},
        {id: "d_higher_dk", tIn: 30.64, tLand: 30.72, tOut: 31.14, w: 1320, zf: 1400, r:  9},
        {id: "d_higher",    tIn: 31.14, tLand: 31.22, tOut: 31.64, w: 1420, zf: -880, r: -10},
        {id: "d_higher_dk", tIn: 31.64, tLand: 31.72, tOut: 32.70, w: 1560, zf: 1600, r:  0}
    ];
    for (var hi = 0; hi < h4s.length; hi++) {
        var hx = h4s[hi];
        var HL = addSakugi3D(compK, hx.id, {tIn: hx.tIn, tOut: hx.tOut, targetW: hx.w, pos: [960, 540, -180], name: "D2_H" + (hi + 1)});
        animSlam(HL, hx.tIn, hx.tLand, [960, 540, -180], hx.zf, hx.r, -160);
    }

    // 32.70..35.22: Drumless breath WE / DON'T / STOP -> EXTREME MACRO HERO FINALE + Liquid Chrome TONIGHT!
    var D2w1 = addSakugi3D(compK, "d_we",   {tIn: 32.70, tOut: 34.04, targetW: 460, pos: [620, 320, -120]});
    animSlam(D2w1, 32.70, 32.79, [620, 320, -120], -800, 10, -30);

    var D2w2 = addSakugi3D(compK, "d_dont", {tIn: 33.12, tOut: 34.04, targetW: 880, pos: [1150, 525, -160]});
    animWhip(D2w2, 33.12, 33.21, [1150, 525, -160], -860, 0, 40);

    var D2w3 = addSakugi3D(compK, "d_stop", {tIn: 33.57, tOut: 34.04, targetW: 780, pos: [770, 740, -200]});
    animSlam(D2w3, 33.57, 33.66, [770, 740, -200], -840, 8, -50);

    // TRUE EXTREME MACRO FACE FINALE (hRatio=4.8 -> eyes dead-center y=460px, massive cinema close-up!)
    addBoldChar3D(compK, ftJsna, {
        name: "D2_MacroFinale", tIn: 34.04, tOut: 35.22, tLand: 34.18,
        hRatio: 4.80, pos0: [960, 2400, 40], pos1: [960, 2320, -20], pos2: [960, 2280, -80]
    });
    var D2w4 = addSakugi3D(compK, "d_tonight", {tIn: 34.04, tOut: 35.22, targetW: 1420, pos: [960, 755, -240]});
    animSlam(D2w4, 34.04, 34.13, [960, 755, -240], -880, 0, -110);


    // =================================================================
    // COMP 3: MV_Master (Audio + Architectural 2x2 Tile on World ONLY + Sharp Kinetic3D + Surgical RGB + Cinescope)
    // =================================================================
    var compMaster = MV.comp(OUT_NAME + "_MAIN", W, H, DUR, FPS, C_BG);

    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON";
    aL.startTime = -T0_AUDIO;
    aL.inPoint = 0; aL.outPoint = DUR;

    // World layer: clean 2x2 architectural tile ONLY during Drop 2A (27.35..29.66s) via exact expression!
    var wL = compMaster.layers.add(compWorld);
    wL.name = "Layer_World";
    var tileFx = MV.fx(wL, "ADBE Tile", {"ADBE Tile-0006": 1});
    var tileExpr = "(time >= 27.35 && time < 29.66) ? 50 : 100;";
    MV.expr(MV.findProp(tileFx, "ADBE Tile-0002"), tileExpr);
    MV.expr(MV.findProp(tileFx, "ADBE Tile-0003"), tileExpr);

    // Kinetic3D layer (bespoke sakugi + extreme bold crops!)
    var kL = compMaster.layers.add(compK);
    kL.name = "Layer_Kinetic3D";

    // Surgical 3-frame RGB channel split ONLY on major structural hits (zero mud!)
    var rgbHits = [4.87, 7.16, 12.41, 14.21, 20.10, 24.67, 26.84, 30.72, 31.72, 34.13];
    for (var rh = 0; rh < rgbHits.length; rh++) {
        var tHit = rgbHits[rh];
        var rDup = compMaster.layers.add(compK);
        rDup.inPoint = snapF(tHit); rDup.outPoint = snapF(tHit + 0.11);
        rDup.blendingMode = BlendingMode.ADD;
        MV.fx(rDup, "ADBE Shift Channels", {"ADBE Shift Channels-0002": 2, "ADBE Shift Channels-0003": 10, "ADBE Shift Channels-0004": 10});
        safeKeys(MV.tr(rDup, "position"), [[snapF(tHit), [W / 2 - 14, H / 2]], [snapF(tHit + 0.11), [W / 2, H / 2]]], "out");
        safeKeys(MV.tr(rDup, "opacity"), [[snapF(tHit), 55], [snapF(tHit + 0.11), 0]], "linear");

        var cDup = compMaster.layers.add(compK);
        cDup.inPoint = snapF(tHit); cDup.outPoint = snapF(tHit + 0.11);
        cDup.blendingMode = BlendingMode.ADD;
        MV.fx(cDup, "ADBE Shift Channels", {"ADBE Shift Channels-0002": 10, "ADBE Shift Channels-0003": 3, "ADBE Shift Channels-0004": 4});
        safeKeys(MV.tr(cDup, "position"), [[snapF(tHit), [W / 2 + 14, H / 2]], [snapF(tHit + 0.11), [W / 2, H / 2]]], "out");
        safeKeys(MV.tr(cDup, "opacity"), [[snapF(tHit), 55], [snapF(tHit + 0.11), 0]], "linear");
    }

    // Pure-black theatrical cinescope bars (96px top & bottom, NEVER affected by filters or tiles!)
    var barTop = MV.solid(compMaster, [0, 0, 0], "Cinescope_Top", W, 96);
    MV.tr(barTop, "position").setValue([W / 2, 48]);
    var barBot = MV.solid(compMaster, [0, 0, 0], "Cinescope_Bot", W, 96);
    MV.tr(barBot, "position").setValue([W / 2, H - 48]);

    // Queue QA stills & full H.264 render, then save AEP!
    var stills = [];
    var stList = P.stills || [];
    for (var sti = 0; sti < stList.length; sti++) {
        var stt = stList[sti];
        var snm = "still_" + ("0000" + Math.round(stt * 100)).slice(-5) + ".png";
        stills.push(MV.still(compMaster, stt, out(snm)));
    }
    var renderOut = null;
    if (P.render) {
        renderOut = MV.addRender(compMaster, out(OUT_NAME + ".mp4"), P.render).file;
    }
    var aep = MV.save(out(OUT_NAME + ".aep"));
    if (typeof mvlog === "function") mvlog("V4 master comp complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = { aep: aep, comp: compMaster.name, render: renderOut, stills: stills };
    }
})();
