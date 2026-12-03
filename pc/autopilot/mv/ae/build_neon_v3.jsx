// build_neon_v3.jsx - NEON ADDICTION (Chorus 1 + Drop 1&2, 47.98s..83.20s = 35.22s)
// Above-Pro 3D Kinetic Typography & Multi-World MV Engine (ExtendScript / ES3 for AE 25.6+)
// Requires mvae.jsx loaded beforehand by runner.

(function () {
    // ----------------------------------------------------------------- 0. Safe clean project
    (function safeCloseOwn() {
        var p = app.project;
        if (p && p.dirty && p.numItems > 0) {
            var allNeon = true;
            for (var i = 1; i <= p.numItems; i++) {
                var it = p.item(i);
                var nm = it.name || "";
                if (nm.indexOf("MV_") === 0 || nm.indexOf("NEON") === 0 || nm.indexOf("alley") === 0 ||
                    nm.indexOf("sky_") === 0 || nm.indexOf("wire_") === 0 || nm.indexOf("neon_") === 0 ||
                    it instanceof FolderItem || (it instanceof FootageItem && it.mainSource instanceof SolidSource)) {
                    continue;
                }
                if (it instanceof FootageItem && it.file && /[\\\/]autopilot[\\\/]/i.test(it.file.fsName)) continue;
                allNeon = false;
                break;
            }
            if (allNeon) {
                try { p.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (e) {}
            }
        }
    })();

    MV.newProject();

    // ----------------------------------------------------------------- 1. Config & Assets
    var P = (typeof MVJOB !== "undefined" && MVJOB.params) ? MVJOB.params : {};
    var T = P.T || {};
    function txt(k, fallback) { return (T[k] !== undefined) ? T[k] : fallback; }
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_v3_build") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || 30, DUR = P.duration || 35.22, T0_AUDIO = (P.audio_offset !== undefined) ? P.audio_offset : 47.98;
    var BEAT = 60.0 / (P.bpm || 130.43);

    var PATH_AUDIO = P.audio || "C:/AI model/autopilot/work/mv/neon/NEON_ADDICTION.wav";
    var PATH_ALLEY = P.alley || "C:/AI model/autopilot/outbox/files/20261204-0250-neon-alley-c1d/alley_c1d.mp4";
    var PATH_SKY   = P.sky   || "C:/AI model/autopilot/outbox/files/20261204-0835-neon-sky-spiral/sky_spiral.mp4";
    var PATH_WIRE  = P.wire  || "C:/AI model/autopilot/outbox/files/20261204-0836-neon-wire-tunnel/wire_tunnel.mp4";
    var PATH_JSNA  = P.jsna  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-jsna/neon_jsna_rgba_00001_.png";
    var PATH_E04A  = P.e04a  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-e04a/neon_e04a_rgba_00001_.png";
    var PATH_E01A  = P.e01a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e01a/neon_e01a_00001_.png";
    var PATH_E07B  = P.e07b  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e07b/neon_e07b_00001_.png";
    var OUT_NAME   = P.name  || "MV_NEON_V3";

    // Verified exact PostScript font names (zero fallback!)
    var FONT_JP_BLK  = P.font_jp     || "ZenKakuGothicNew-Black";
    var FONT_JP_BLD  = P.font_jp_b   || "ZenKakuGothicNew-Bold";
    var FONT_EN_EXP  = P.font_en_exp || "MonaSansExpanded-Black";
    var FONT_EN_CND  = P.font_en_cnd || "MonaSansCondensed-Black";
    if (typeof mvlog === "function") mvlog("V3 Fonts: JP=" + FONT_JP_BLK + " | EN_EXP=" + FONT_EN_EXP + " | EN_CND=" + FONT_EN_CND);

    // Palette
    var C_WHT  = [1.0, 1.0, 1.0];
    var C_BLK  = [0.02, 0.02, 0.04];
    var C_MAG  = MV.hex("#FF127A");
    var C_CYN  = MV.hex("#00F0FF");
    var C_ICE  = MV.hex("#D8F8FF");
    var C_VIO  = MV.hex("#7B2CFF");
    var C_BG   = MV.hex("#05050C");

    // Import media
    var ftAudio = MV.importFile(PATH_AUDIO);
    var ftAlley = MV.importFile(PATH_ALLEY);
    var ftSky   = MV.importFile(PATH_SKY);
    var ftWire  = MV.importFile(PATH_WIRE);
    var ftJsna  = MV.importFile(PATH_JSNA);
    var ftE04a  = MV.importFile(PATH_E04A);
    var ftE01a  = MV.importFile(PATH_E01A);
    var ftE07b  = MV.importFile(PATH_E07B);

    // ----------------------------------------------------------------- 2. Keyframe & Motion Helpers
    function snapF(t) { return Math.round(t * FPS) / FPS; }

    function safeKeys(prop, list, ease) {
        if (!list || !list.length) return prop;
        var clean = [], i;
        for (i = 0; i < list.length; i++) {
            clean.push([snapF(list[i][0]), list[i][1]]);
        }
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

    function addLoopVideo(comp, ft, tIn, tOut, offsetSec, scalePct, name) {
        var durFt = ft.duration || 8.0;
        var layers = [];
        var cur = tIn;
        var off = (offsetSec || 0) % durFt;
        while (cur < tOut - 0.01) {
            var segDur = Math.min(durFt - off, tOut - cur);
            var L = comp.layers.add(ft);
            L.name = (name || ft.name) + "_" + Math.round(cur * 10);
            L.audioEnabled = false;
            L.startTime = cur - off;
            L.inPoint = Math.max(0, cur);
            L.outPoint = Math.min(DUR, cur + segDur + 0.04);
            var sc = scalePct || 100;
            var sx = (W / ft.width) * sc;
            var sy = (H / ft.height) * sc;
            var s = Math.max(sx, sy);
            MV.tr(L, "scale").setValue([s, s]);
            MV.tr(L, "position").setValue([W / 2, H / 2]);
            layers.push(L);
            cur += segDur;
            off = 0;
        }
        return layers;
    }

    function makeText3D(comp, str, o) {
        o = o || {};
        var L = MV.text(comp, str, {
            font: o.font || FONT_JP_BLK,
            size: o.size || 120,
            fill: (o.fill === null) ? null : (o.fill || C_WHT),
            stroke: o.stroke || null,
            strokeWidth: o.strokeWidth || 0,
            tracking: (o.tracking !== undefined) ? o.tracking : 10,
            hscale: o.hscale || 1.0,
            vscale: o.vscale || 1.0,
            leading: o.leading || undefined,
            justify: o.justify || ParagraphJustification.CENTER_JUSTIFY,
            noCenter: true,
            name: o.name || ("T_" + str.substr(0, 12))
        });
        var tIn = Math.max(0, snapF(o.tIn || 0));
        var tOut = Math.min(DUR, snapF(o.tOut || DUR));
        L.startTime = 0;
        L.inPoint = tIn;
        L.outPoint = tOut;
        // Center anchor strictly inside active time span
        MV.centerAnchor(L, (tIn + tOut) * 0.5);
        L.threeDLayer = true;
        L.motionBlur = true;
        if (o.blend) L.blendingMode = o.blend;
        var pos = o.pos || [W / 2, H / 2, 0];
        if (pos.length === 2) pos = [pos[0], pos[1], 0];
        MV.tr(L, "position").setValue(pos);
        if (o.rotZ) L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(o.rotZ);
        if (o.rotY) L.property("ADBE Transform Group").property("ADBE Rotate Y").setValue(o.rotY);
        if (o.rotX) L.property("ADBE Transform Group").property("ADBE Rotate X").setValue(o.rotX);
        if (o.scale) MV.tr(L, "scale").setValue(o.scale.length === 2 ? [o.scale[0], o.scale[1], 100] : o.scale);
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.skew) MV.animator(L, {skew: o.skew}, {});
        return L;
    }

    // Explosive Z-slam in 3D space (lands dead crisp right at tLand; clamped to stay safely in front of cam!)
    function animSlamZ(L, tIn, tLand, basePos, zFrom, rotZFrom, driftZ) {
        var zf = (zFrom !== undefined) ? zFrom : -920;
        if (zf < -980) zf = -980; // Never pass behind camera lens (-1777 + camPosZ)!
        var p0 = [basePos[0], basePos[1], basePos[2] + zf];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0], basePos[1], basePos[2] + (driftZ || -90)];
        safeKeys(MV.tr(L, "position"), [[tIn, p0], [tLand, p1], [L.outPoint, p2]], "out");
        if (rotZFrom) {
            safeKeys(L.property("ADBE Transform Group").property("ADBE Rotate Z"),
                [[tIn, rotZFrom], [tLand, 0]], "out");
        }
        safeKeys(MV.tr(L, "opacity"), [[tIn, 0], [snapF(tIn + 0.04), 100]], "linear");
        return L;
    }

    // Ultra-fast directional whip with temporary kinetic skew (zero cheesy bounce!)
    function animWhip(L, tIn, tLand, basePos, dx, dy, skewPeak, driftX) {
        var p0 = [basePos[0] + (dx || 0), basePos[1] + (dy || 0), basePos[2]];
        var p1 = [basePos[0], basePos[1], basePos[2]];
        var p2 = [basePos[0] + (driftX || 0), basePos[1], basePos[2]];
        safeKeys(MV.tr(L, "position"), [[tIn, p0], [tLand, p1], [L.outPoint, p2]], "out");
        if (skewPeak) {
            var an = MV.animator(L, {skew: skewPeak}, {});
            safeKeys(an.props.skew, [[tIn, skewPeak], [snapF(tLand + 0.04), 0]], "out");
        }
        safeKeys(MV.tr(L, "opacity"), [[tIn, 0], [snapF(tIn + 0.03), 100]], "linear");
        return L;
    }

    // Per-character cyber shutter scatter-snap (zero rubbery bounce)
    function animCharSnap(L, tIn, tLand, o) {
        o = o || {};
        var an = MV.animator(L, {
            position: o.pos || [0, 120, -420],
            rotation: o.rot || 22,
            tracking: o.tracking || 80,
            opacity: 0
        }, {shape: "rampUp", random: !!o.random, basedOn: "chars", easeHigh: 95, easeLow: 0});
        safeKeys(an.start, [[tIn, 0], [tLand, 100]], "out");
        return L;
    }

    // 2-layer offset neon stroke echo trail behind hero punch words
    function addEchoTrail(comp, str, o, tIn, tLand) {
        var cols = [C_CYN, C_MAG];
        var zOff = [45, 95];
        var dOff = [[-14, -8], [16, 10]];
        var dt   = [0.03, 0.06];
        for (var i = 0; i < 2; i++) {
            var eo = {};
            for (var k in o) if (o.hasOwnProperty(k)) eo[k] = o[k];
            eo.fill = null;
            eo.stroke = cols[i];
            eo.strokeWidth = o.echoWidth || 3.5;
            eo.blend = BlendingMode.ADD;
            eo.tIn = tIn + dt[i];
            eo.tOut = Math.min(o.tOut, tLand + 0.42 + i * 0.08);
            var bp = o.pos || [W / 2, H / 2, 0];
            eo.pos = [bp[0] + dOff[i][0], bp[1] + dOff[i][1], (bp[2] || 0) + zOff[i]];
            eo.name = "Echo_" + i + "_" + (o.name || "T");
            var EL = makeText3D(comp, str, eo);
            animSlamZ(EL, eo.tIn, tLand + dt[i], eo.pos, -1100, (i === 0 ? -6 : 6), -40);
            safeKeys(MV.tr(EL, "opacity"), [
                [eo.tIn, 0],
                [snapF(eo.tIn + 0.04), 82],
                [snapF(eo.tOut - 0.14), 55],
                [eo.tOut, 0]
            ], "linear");
        }
    }

    // Horizontal katana slice-split (top/bottom separate cleanly on tSlice!)
    function addKatanaSliceText(comp, str, o, tIn, tLand, tSlice) {
        // Build inside a tiny 1920x1080 precomp so masking is dead-center & razor sharp
        var sub = MV.comp("MV_Slice_" + Math.round(tIn * 100), W, H, DUR, FPS, [0, 0, 0]);
        sub.motionBlur = true;
        var baseXY = [o.pos ? o.pos[0] : W / 2, o.pos ? o.pos[1] : H / 2, 0];
        var base = makeText3D(sub, str, {
            font: o.font, size: o.size, fill: o.fill || C_WHT,
            hscale: o.hscale || 0.90, tracking: o.tracking || 15,
            pos: baseXY, tIn: tIn, tOut: o.tOut
        });
        animSlamZ(base, tIn, tLand, baseXY, -880, -5, -20);

        var cy = (o.pos ? o.pos[1] : H / 2);
        var halves = [
            {name: "Top", rect: [0, 0, W, cy], dx: -26, dy: -6, tint: C_CYN},
            {name: "Bot", rect: [0, cy, W, H], dx:  26, dy:  6, tint: C_MAG}
        ];
        for (var i = 0; i < 2; i++) {
            var h = halves[i];
            var L = comp.layers.add(sub);
            L.name = "Slice_" + h.name + "_" + Math.round(tIn * 10);
            L.inPoint = tIn;
            L.outPoint = o.tOut;
            L.threeDLayer = true;
            L.motionBlur = true;
            var mp = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            var sh = new Shape();
            var r = h.rect;
            sh.vertices = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
            sh.closed = true;
            mp.property("ADBE Mask Shape").setValue(sh);
            var zBase = (o.pos && o.pos.length > 2) ? o.pos[2] : 0;
            safeKeys(MV.tr(L, "position"), [
                [tIn, [W / 2, H / 2, zBase]],
                [tSlice, [W / 2, H / 2, zBase]],
                [snapF(tSlice + 0.14), [W / 2 + h.dx, H / 2 + h.dy, zBase - 30]],
                [o.tOut, [W / 2 + h.dx * 1.25, H / 2 + h.dy * 1.15, zBase - 60]]
            ], "out");
        }
        // Razor laser cut line flashing right across y = cy on tSlice!
        var beam = MV.solid(comp, C_WHT, "KatanaBeam", W * 1.3, 4);
        beam.inPoint = tSlice;
        beam.outPoint = snapF(tSlice + 0.18);
        beam.threeDLayer = true;
        beam.blendingMode = BlendingMode.ADD;
        MV.tr(beam, "position").setValue([W / 2, cy, -160]);
        safeKeys(MV.tr(beam, "scale"), [
            [tSlice, [0, 300, 100]],
            [snapF(tSlice + 0.05), [115, 130, 100]],
            [snapF(tSlice + 0.18), [120, 0, 100]]
        ], "out");
    }

    // 3D Character placement helper (exact jsna head-safe geometry!)
    function addChar3D(comp, ft, o) {
        var L = comp.layers.add(ft);
        L.name = o.name || "Char3D";
        L.inPoint = Math.max(0, snapF(o.tIn));
        L.outPoint = Math.min(DUR, snapF(o.tOut));
        L.threeDLayer = true;
        L.motionBlur = true;
        var hRatio = o.hRatio || 1.35;
        var s = (H * hRatio / ft.height) * 100;
        var sx = o.flipX ? -s : s;
        MV.tr(L, "scale").setValue([sx, s, 100]);
        var p0 = o.pos0 || [W / 2, 920, 0];
        var p1 = o.pos1 || p0;
        var p2 = o.pos2 || p1;
        if (o.tLand) {
            safeKeys(MV.tr(L, "position"), [[L.inPoint, p0], [snapF(o.tLand), p1], [L.outPoint, p2]], "out");
        } else {
            safeKeys(MV.tr(L, "position"), [[L.inPoint, p0], [L.outPoint, p1]], "linear");
        }
        if (o.rotY) {
            safeKeys(L.property("ADBE Transform Group").property("ADBE Rotate Y"),
                [[L.inPoint, o.rotY[0]], [L.outPoint, o.rotY[1]]], "out");
        }
        if (o.blend) L.blendingMode = o.blend;
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        return L;
    }

    // Diagonal laser beams in 3D space (passes IN FRONT of or BEHIND character!)
    function addLaser3D(comp, tIn, tOut, col, yPos, zPos, rotDeg, thick, speedX) {
        var L = MV.solid(comp, col, "Laser3D", W * 1.6, thick || 5);
        L.inPoint = snapF(tIn);
        L.outPoint = snapF(tOut);
        L.threeDLayer = true;
        L.motionBlur = true;
        L.blendingMode = BlendingMode.ADD;
        L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(rotDeg || -18);
        safeKeys(MV.tr(L, "position"), [
            [L.inPoint, [W / 2 - (speedX || 400), yPos, zPos]],
            [L.outPoint, [W / 2 + (speedX || 400), yPos, zPos]]
        ], "linear");
        safeKeys(MV.tr(L, "opacity"), [
            [L.inPoint, 0],
            [snapF(L.inPoint + 0.05), 95],
            [snapF(L.outPoint - 0.08), 85],
            [L.outPoint, 0]
        ], "linear");
        return L;
    }

    // =================================================================
    // COMP 1: MV_World (3 Blender 3D Worlds + Diagonal Multi-Panel + Drop 2A 2x2 Tile)
    // ZERO readable lyrics, ZERO cinescope bars -> 100% immune to mirror/invert glitches!
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_BG);
    compWorld.motionBlur = true;

    MV.solid(compWorld, C_BG, "WorldBG");

    // --- World Layering Schedule (Contrasting 3D Spaces!) ---
    // 0.00..2.70 : Wire Tunnel 3D (Cyber ignition & pickup)
    addLoopVideo(compWorld, ftWire, 0.00, 2.70, 0.0, 108, "W_Wire_Intro");
    // 2.70..4.36 : Neon Alley 3D (accelerating into Chorus right up to exact NEON onset!)
    addLoopVideo(compWorld, ftAlley, 2.70, 4.36, 2.70, 106, "W_Alley_Pickup");
    // 4.36..4.92 : Pure Obsidian Black (Stage 3: Giant NEON Text Matte Window lives in Kinetic3D!)
    // 4.92..7.88 : Neon Alley 3D (ADDICTION + 止められない衝動)
    addLoopVideo(compWorld, ftAlley, 4.92, 7.88, 4.92, 108, "W_Alley_C1A");
    // 7.88..10.56: Wire Tunnel 3D (Stage 5: 90deg Camera-Rotate Kinetic Typography!)
    addLoopVideo(compWorld, ftWire, 7.88, 10.56, 2.2, 110, "W_Wire_C1B");
    // 10.56..12.40: Stage 6 Diagonal 3-Panel Split (built below inside compWorld!)
    addLoopVideo(compWorld, ftAlley, 10.56, 12.40, 10.56, 106, "W_Alley_SplitMid");
    // 12.40..13.32: WHITE SKY SPIRAL 3D! (Stage 7: Beyond-the-way White Shock Cut on ADDICTION!)
    addLoopVideo(compWorld, ftSky, 12.40, 13.32, 0.4, 106, "W_Sky_Shock1");
    // 13.32..15.14: Darkened Neon Alley 3D (Stage 8: Kinetic Typography Wall + DANCING breakout)
    var wDance = addLoopVideo(compWorld, ftAlley, 13.32, 15.14, 13.32, 112, "W_Alley_Dance");
    for (var wd = 0; wd < wDance.length; wd++) MV.tr(wDance[wd], "opacity").setValue(58);
    // 15.14..17.82: Wire Tunnel 3D (Stage 9: 3D Depth-Stacked Character + Typography Sandwich)
    addLoopVideo(compWorld, ftWire, 15.14, 17.82, 4.5, 108, "W_Wire_NoStop");
    // 17.82..20.13: Neon Alley 3D soft-lit hero backdrop (Stage 10: Back-View Queen Breath)
    addLoopVideo(compWorld, ftAlley, 17.82, 20.13, 17.82, 104, "W_Alley_Queen");

    // --- DROP 1 (20.13..27.43) ---
    // 20.13..21.03: Neon Alley 3D (Move it, move it)
    addLoopVideo(compWorld, ftAlley, 20.13, 21.03, 20.13, 116, "W_Alley_D1_Move");
    // 21.03..22.90: Wire Tunnel 3D (Turn it up x2)
    addLoopVideo(compWorld, ftWire, 21.03, 22.90, 1.0, 116, "W_Wire_D1_Turn");
    // 22.90..23.72: Neon Alley 3D (もっと Higher #1)
    addLoopVideo(compWorld, ftAlley, 22.90, 23.72, 22.90, 114, "W_Alley_D1_H1");
    // 23.72..24.66: Wire Tunnel 3D (Higher #2)
    addLoopVideo(compWorld, ftWire, 23.72, 24.66, 3.8, 118, "W_Wire_D1_H2");
    // 24.66..25.52: WHITE SKY SPIRAL 3D! (Higher #3 liberation!)
    addLoopVideo(compWorld, ftSky, 24.66, 25.52, 2.5, 108, "W_Sky_D1_H3");
    // 25.52..27.43: Darkened Neon Alley 3D (Stage 13: Cumulative WE / DON'T / STOP -> TONIGHT, ZERO cyan blackout!)
    var wD1End = addLoopVideo(compWorld, ftAlley, 25.52, 26.84, 25.52, 112, "W_Alley_D1_Stack");
    for (var wde = 0; wde < wD1End.length; wde++) MV.tr(wD1End[wde], "opacity").setValue(52);
    addLoopVideo(compWorld, ftAlley, 26.84, 27.43, 26.84, 114, "W_Alley_D1_Ton");

    // --- DROP 2 (27.43..35.22) ---
    // 27.43..29.74: Pure Abstract 3D Geometry ONLY for clean 2x2/3x3 geometric kaleidoscope (NO chopped limbs!)
    addLoopVideo(compWorld, ftAlley, 27.43, 28.35, 27.43, 108, "W_Alley_D2_Tile1");
    addLoopVideo(compWorld, ftWire, 28.35, 29.74, 0.5, 112, "W_Wire_D2_Tile2");

    // 29.74..30.28: Obsidian Black + Wire Tunnel (もっと)
    addLoopVideo(compWorld, ftWire, 29.74, 30.28, 5.2, 114, "W_Wire_D2_Motto");
    // 30.28..32.79: 4x HIGHER! STRICTLY ALTERNATING DARK <-> WHITE SKY SPIRAL!
    addLoopVideo(compWorld, ftAlley, 30.28, 30.74, 30.28, 118, "W_Alley_D2_H1");
    addLoopVideo(compWorld, ftSky,   30.74, 31.24, 4.2,   110, "W_Sky_D2_H2");
    addLoopVideo(compWorld, ftWire,  31.24, 31.74, 2.0,   120, "W_Wire_D2_H3");
    addLoopVideo(compWorld, ftSky,   31.74, 32.79, 6.0,   114, "W_Sky_D2_H4");
    // 32.79..34.13: Darkened Wire Tunnel (so WHITE -> DARK contrast snaps hard after H4 white climax!)
    var wD2Stk = addLoopVideo(compWorld, ftWire, 32.79, 34.13, 0.2, 116, "W_Wire_D2_Stack");
    for (var wds = 0; wds < wD2Stk.length; wds++) MV.tr(wD2Stk[wds], "opacity").setValue(60);
    // 34.13..35.22: Neon Alley 3D Finale
    addLoopVideo(compWorld, ftAlley, 34.13, 35.22, 34.13, 108, "W_Alley_Finale");

    // --- Stage 6: Diagonal 3-Panel Split (10.56..12.40) inside MV_World ---
    (function buildDiagPanels() {
        var t0 = 10.56, t1 = 12.40;
        // Top-left diagonal polygon panel: e01a glowing eye
        var pTop = compWorld.layers.add(ftE01a);
        pTop.name = "Panel_Eye_Top";
        pTop.inPoint = t0; pTop.outPoint = t1;
        pTop.motionBlur = true;
        var sEye = (W * 0.92 / ftE01a.width) * 100;
        MV.tr(pTop, "scale").setValue([sEye, sEye]);
        safeKeys(MV.tr(pTop, "position"), [[t0, [620, 260]], [snapF(t0 + 0.14), [820, 270]], [t1, [880, 275]]], "out");
        var mTop = pTop.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var shTop = new Shape();
        shTop.vertices = [[-500, -500], [2600, -500], [2600, 420], [-500, 720]];
        shTop.closed = true;
        // Mask in layer-local coords: safer to matte with a comp-space shape solid!
        mTop.remove();

        var matTop = MV.solid(compWorld, C_WHT, "Matte_DiagTop");
        MV.span(matTop, t0, t1);
        var mtp = matTop.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var shMT = new Shape();
        shMT.vertices = [[0, 0], [1920, 0], [1920, 240], [0, 460]];
        shMT.closed = true;
        mtp.property("ADBE Mask Shape").setValue(shMT);
        MV.matte(pTop, matTop, "alpha");

        // Bottom-right diagonal polygon panel: e07b smirking lips
        var pBot = compWorld.layers.add(ftE07b);
        pBot.name = "Panel_Smirk_Bot";
        pBot.inPoint = t0; pBot.outPoint = t1;
        pBot.motionBlur = true;
        var sSmk = (W * 0.85 / ftE07b.width) * 100;
        MV.tr(pBot, "scale").setValue([sSmk, sSmk]);
        safeKeys(MV.tr(pBot, "position"), [[t0, [1320, 820]], [snapF(t0 + 0.14), [1100, 810]], [t1, [1040, 800]]], "out");

        var matBot = MV.solid(compWorld, C_WHT, "Matte_DiagBot");
        MV.span(matBot, t0, t1);
        var mbp = matBot.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var shMB = new Shape();
        shMB.vertices = [[0, 840], [1920, 620], [1920, 1080], [0, 1080]];
        shMB.closed = true;
        mbp.property("ADBE Mask Shape").setValue(shMB);
        MV.matte(pBot, matBot, "alpha");

        // Dark diagonal center band for 100% razor contrast behind ELECTRIC SENSATION!
        var midBand = MV.solid(compWorld, [0.01, 0.01, 0.03], "DiagMidScrim", 2300, 385);
        MV.span(midBand, t0, t1);
        MV.tr(midBand, "position").setValue([960, 540]);
        MV.tr(midBand, "rotation").setValue(-6.54);
        MV.tr(midBand, "opacity").setValue(78);

        // Razor cyan & magenta diagonal divider rails separating the 3 panels!
        var rail1 = MV.solid(compWorld, C_CYN, "DiagRail1", 2200, 6);
        MV.span(rail1, t0, t1);
        rail1.blendingMode = BlendingMode.ADD;
        MV.tr(rail1, "position").setValue([960, 350]);
        MV.tr(rail1, "rotation").setValue(-6.54);

        var rail2 = MV.solid(compWorld, C_MAG, "DiagRail2", 2200, 6);
        MV.span(rail2, t0, t1);
        rail2.blendingMode = BlendingMode.ADD;
        MV.tr(rail2, "position").setValue([960, 730]);
        MV.tr(rail2, "rotation").setValue(-6.54);
    })();

    // Subtle controlled bloom ONLY on MV_World (never melts foreground lyrics!)
    var adjWorldGlow = MV.solid(compWorld, C_WHT, "World_Bloom");
    adjWorldGlow.adjustmentLayer = true;
    MV.fx(adjWorldGlow, "ADBE Glo2", {
        "ADBE Glo2-0002": 165,   // 0..255 threshold: only neon highlights glow
        "ADBE Glo2-0003": 28,    // radius
        "ADBE Glo2-0004": 0.65   // subtle intensity
    });

    // Crisp 2-frame white shock flashes inside MV_World ONLY on major structural drops
    var flashTimes = [4.36, 12.40, 20.13, 24.66, 27.43, 30.74, 31.74, 34.13];
    var flashL = MV.solid(compWorld, C_WHT, "World_ImpactFlashes");
    flashL.blendingMode = BlendingMode.ADD;
    var fKeys = [[0, 0]];
    for (var fi = 0; fi < flashTimes.length; fi++) {
        var ftm = flashTimes[fi];
        fKeys.push([snapF(ftm - 0.04), 0]);
        fKeys.push([snapF(ftm), 88]);
        fKeys.push([snapF(ftm + 0.08), 0]);
    }
    safeKeys(MV.tr(flashL, "opacity"), fKeys, "linear");


    // =================================================================
    // COMP 2: MV_Kinetic3D (True AE 3D Camera Rig + 16 Distinct Kinetic Stages!)
    // =================================================================
    var compK = MV.comp("MV_Kinetic3D", W, H, DUR, FPS, [0, 0, 0]);
    compK.motionBlur = true;
    compK.shutterAngle = 220;
    compK.shutterPhase = -110;

    // --- True 2-Stage 3D Camera Rig (NO_AUTO_ORIENT for exact 1:1 Z=0 framing!) ---
    var camPos = compK.layers.addNull();
    camPos.name = "CAM_Pos";
    camPos.threeDLayer = true;
    MV.tr(camPos, "position").setValue([W / 2, H / 2, 0]);

    var camRot = compK.layers.addNull();
    camRot.name = "CAM_Rot";
    camRot.threeDLayer = true;
    MV.tr(camRot, "position").setValue([W / 2, H / 2, 0]);
    camRot.parent = camPos;

    var mainCam = compK.layers.addCamera("MainCam", [W / 2, H / 2]);
    mainCam.autoOrient = AutoOrientType.NO_AUTO_ORIENT;
    var camZoom = mainCam.property("ADBE Camera Options Group").property("ADBE Camera Zoom");
    camZoom.setValue(1777.78);
    // Physical beat-synced 3D lens kick! Zero wobbly shake, pure subwoofer Z-punch on every kick drum!
    MV.expr(camZoom,
        "var b = 0.46002; var ph = (time % b) / b; var kick = Math.exp(-ph * 9.5);" +
        "var amp = (time >= 20.12) ? 420 : ((time >= 4.36) ? 240 : 120);" +
        "if (time >= 17.80 && time < 20.00) amp = 60;" +
        "1777.78 + amp * kick;"
    );
    MV.tr(mainCam, "position").setValue([W / 2, H / 2, -1777.78]);
    mainCam.parent = camRot;

    // Choreographed 3D Camera Moves across all 35.22s (Z-dives, 90deg snap rolls, Dutch tilts, whip pans!)
    safeKeys(MV.tr(camPos, "position"), [
        // Stage 1-2: Z-dive acceleration during pickup
        [0.00,  [960, 540, -260]],
        [1.04,  [960, 540,    0]],
        [1.82,  [960, 540,  110]],
        [2.72,  [960, 540,  220]],
        [3.98,  [960, 540,  460]],
        // Stage 3: Reset crisp for NEON Text Matte Window -> punch forward into ADDICTION!
        [4.02,  [960, 540,    0]],
        [4.84,  [960, 540,   80]],
        [4.92,  [960, 540, -180]],
        [5.98,  [960, 540,   90]],
        // Stage 4: Dynamic right-to-left 3D parallax sweep past character!
        [6.02,  [1090, 540, -120]],
        [7.00,  [940,  530,   40]],
        [7.24,  [900,  535,  140]],
        [7.84,  [860,  540,  180]],
        // Stage 5: 90-degree Camera-Rotate Typography Chain (身体中を -> 駆け巡る)
        [7.88,  [960, 540,  -90]],
        [9.02,  [960, 540,   40]],
        [9.14,  [960, 540,  240]],
        [10.52, [960, 540,  340]],
        // Stage 6: Diagonal 3-panel split (sharp forward push)
        [10.56, [960, 540,  -80]],
        [11.40, [960, 540,   60]],
        [12.36, [960, 540,  140]],
        // Stage 7: White Sky Shock Cut (huge Z-kick!)
        [12.40, [960, 540, -280]],
        [12.52, [960, 540,   90]],
        [13.28, [960, 540,  240]],
        // Stage 8: Kinetic Typography Wall + DANCING breakout
        [13.32, [960, 540,  -60]],
        [14.24, [960, 540,  180]],
        [15.10, [960, 540,  280]],
        // Stage 9: 3D Depth-Stacked Character Orbit Zoom
        [15.14, [1040, 540, -140]],
        [16.36, [920,  530,  120]],
        [17.78, [880,  520,  260]],
        // Stage 10: Slow dramatic breath climb (Queen of the night)
        [17.82, [960, 560,  -80]],
        [19.72, [960, 520,   60]],
        [20.10, [960, 540,  420]],
        // Stage 11-13: DROP 1 (aggressive beat-synced whip-pans & Z-kicks!)
        [20.13, [760,  540, -160]],
        [20.22, [960,  540,   40]],
        [20.60, [1160, 540, -120]],
        [20.68, [960,  540,   90]],
        [21.04, [960,  660, -180]],
        [21.14, [960,  540,   70]],
        [22.02, [960,  420, -160]],
        [22.12, [960,  540,  110]],
        [22.90, [960,  640,  -80]],
        [23.36, [960,  560,   40]],
        [23.76, [960,  500,  140]],
        [24.68, [960,  460,  280]],
        [25.52, [960,  540,    0]],
        [26.86, [960,  540, -180]],
        [26.96, [960,  540,  140]],
        // Stage 14-16: DROP 2 (maximum energy Z-punches!)
        [27.43, [960,  540, -140]],
        [27.54, [960,  540,   60]],
        [28.36, [960,  540, -140]],
        [28.46, [960,  540,  100]],
        [29.32, [960,  540, -120]],
        [29.42, [960,  540,  120]],
        [30.26, [960,  540, -200]],
        [30.36, [960,  540,   60]],
        [30.72, [960,  540, -220]],
        [30.82, [960,  540,  120]],
        [31.22, [960,  540, -240]],
        [31.32, [960,  540,  160]],
        [31.72, [960,  540, -320]],
        [31.84, [960,  540,  260]],
        [32.79, [960,  540, -120]],
        [33.21, [960,  540,   60]],
        [33.66, [960,  540,  180]],
        [34.13, [960,  540, -220]],
        [34.26, [960,  540,   80]],
        [35.22, [960,  540,  160]]
    ], "out");

    // 3D Camera Z-Roll Choreography (including genuine 90deg snap rotations!)
    safeKeys(camRot.property("ADBE Transform Group").property("ADBE Rotate Z"), [
        [0.00,  -12], [1.04, 0], [1.74, 0], [1.86, 14], [2.72, -10], [3.98, 0],
        [4.02,    0], [4.88, 0], [4.94, -5], [5.98, 3],
        [6.02,   -4], [7.00, 4], [7.84, 6],
        // Stage 5: TRUE 90-DEGREE CAMERA ROTATION!
        [7.88,    0], [8.98, 0], [9.14, -90], [10.52, -90],
        // Stage 6-7
        [10.56,   0], [12.36, -3],
        [12.40,  12], [12.52, 0], [13.28, -6],
        // Stage 8-9
        [13.32,  -8], [14.26, 6], [15.10, 8],
        [15.14,  10], [16.36, -8], [17.78, -11],
        // Stage 10: clean level horizon for Queen breath
        [17.82,   0], [19.80, 0], [20.10, 18],
        // Drop 1 dynamic Dutch kicks
        [20.13, -10], [20.62, 10], [21.06, -6], [22.04, 8],
        [22.90,   0], [23.36, -6], [23.76, 8], [24.68, -10], [25.52, 0],
        [26.86,  12], [26.98, 0],
        // Drop 2 alternating slams!
        [27.43,  -5], [28.36, 5], [29.32, -6], [29.74, 0],
        [30.26,  -8], [30.72, 12], [31.22, -15], [31.72, 8], [32.70, 0],
        [32.79,  14], [33.21, -14], [33.66, 10], [34.13, 0], [35.22, -3]
    ], "out");

    // -----------------------------------------------------------------
    // STAGE 1 (0.00..1.05s): Razor Minimal Cyber Lock-On Hairlines (ZERO amateur bar visualizer!)
    // -----------------------------------------------------------------
    (function buildCyberLockOn() {
        var topLine = MV.solid(compK, C_CYN, "S1_HairTop", W, 3);
        topLine.inPoint = 0.0; topLine.outPoint = 1.15;
        topLine.threeDLayer = true; topLine.blendingMode = BlendingMode.ADD;
        safeKeys(MV.tr(topLine, "position"), [[0.0, [W / 2, 540, -120]], [1.05, [W / 2, 220, -120]]], "out");
        safeKeys(MV.tr(topLine, "scale"), [[0.0, [0, 100, 100]], [0.46, [92, 100, 100]], [1.15, [110, 0, 100]]], "out");

        var botLine = MV.solid(compK, C_MAG, "S1_HairBot", W, 3);
        botLine.inPoint = 0.0; botLine.outPoint = 1.15;
        botLine.threeDLayer = true; botLine.blendingMode = BlendingMode.ADD;
        safeKeys(MV.tr(botLine, "position"), [[0.0, [W / 2, 540, -120]], [1.05, [W / 2, 860, -120]]], "out");
        safeKeys(MV.tr(botLine, "scale"), [[0.0, [0, 100, 100]], [0.46, [92, 100, 100]], [1.15, [110, 0, 100]]], "out");
    })();

    // -----------------------------------------------------------------
    // STAGE 2 (1.05..4.34s): Pre-chorus 3D Kinetic Build (Tight vocal lock!)
    // -----------------------------------------------------------------
    (function buildStage2() {
        var tMotto = makeText3D(compK, txt("s2a", "PART_A"), {
            font: FONT_JP_BLK, size: 132, fill: C_WHT, hscale: 0.90, tracking: 35,
            pos: [640, 405, 0], tIn: 1.05, tOut: 4.34, name: "S2_A"
        });
        animSlamZ(tMotto, 1.05, 1.15, [640, 405, 0], -920, -14, -40);

        var tFuka = makeText3D(compK, txt("s2b", "PART_B"), {
            font: FONT_JP_BLK, size: 215, fill: C_CYN, hscale: 0.86, tracking: 10,
            pos: [1220, 425, -40], tIn: 1.80, tOut: 4.34, name: "S2_B"
        });
        animSlamZ(tFuka, 1.80, 1.90, [1220, 425, -40], -960, 12, -80);
        addEchoTrail(compK, txt("s2b", "PART_B"), {
            font: FONT_JP_BLK, size: 215, hscale: 0.86, tracking: 10,
            pos: [1220, 425, -40], tOut: 4.34, name: "S2_B"
        }, 1.80, 1.90);

        var tTsure = makeText3D(compK, txt("s2c", "PART_C"), {
            font: FONT_JP_BLK, size: 162, fill: C_WHT, hscale: 0.88, tracking: 0,
            pos: [960, 650, -90], tIn: 2.66, tOut: 4.34, name: "S2_C"
        });
        animCharSnap(tTsure, 2.66, 2.86, {pos: [0, 160, -520], rot: -20, tracking: 120});
        var trkAn = MV.animator(tTsure, {tracking: 0}, {});
        safeKeys(trkAn.props.tracking, [[2.86, 0], [4.30, 115]], "in");
        addLaser3D(compK, 2.68, 4.34, C_MAG, 550, -240, -10, 4, 650);
        addLaser3D(compK, 3.12, 4.34, C_CYN, 740, -280,   8, 4, -720);
    })();

    // -----------------------------------------------------------------
    // STAGE 3 (4.36..6.00s): GIANT TEXT TRACK-MATTE WINDOW -> TITLE EXPLOSION! (Exact vocal lock 4.42s / 4.95s!)
    // -----------------------------------------------------------------
    (function buildStage3() {
        var s3a = txt("s3a", "TITLE_1"), s3b = txt("s3b", "TITLE_2");
        var blkCov = MV.solid(compK, C_BLK, "S3_BlackCover");
        MV.span(blkCov, 4.36, 4.92);
        blkCov.threeDLayer = false;

        var winAlley = compK.layers.add(ftAlley);
        winAlley.name = "S3_AlleyInsideWindow";
        winAlley.audioEnabled = false;
        winAlley.startTime = 0;
        winAlley.inPoint = 4.36; winAlley.outPoint = 4.92;
        var sA = Math.max(W / ftAlley.width, H / ftAlley.height) * 115;
        MV.tr(winAlley, "scale").setValue([sA, sA]);

        var maskNeon = MV.text(compK, s3a, {
            font: FONT_EN_EXP, size: 350, fill: C_WHT, tracking: 20, hscale: 0.96,
            noCenter: true, name: "S3_Win_Matte"
        });
        maskNeon.inPoint = 4.36; maskNeon.outPoint = 4.92;
        MV.centerAnchor(maskNeon, 4.6);
        MV.tr(maskNeon, "position").setValue([W / 2, H / 2]);
        safeKeys(MV.tr(maskNeon, "scale"), [
            [4.36, [185, 185]],
            [4.44, [100, 100]],
            [4.74, [110, 110]],
            [4.92, [380, 380]]
        ], "out");
        MV.matte(winAlley, maskNeon, "alpha");

        var neonOutline = makeText3D(compK, s3a, {
            font: FONT_EN_EXP, size: 350, fill: null, stroke: C_CYN, strokeWidth: 4,
            tracking: 20, hscale: 0.96, pos: [W / 2, H / 2, -20],
            tIn: 4.36, tOut: 4.92, blend: BlendingMode.ADD, name: "S3_Win_Edge"
        });
        safeKeys(MV.tr(neonOutline, "scale"), [
            [4.36, [185, 185, 100]], [4.44, [100, 100, 100]], [4.74, [110, 110, 100]], [4.92, [380, 380, 100]]
        ], "out");

        var tAdd = makeText3D(compK, s3b, {
            font: FONT_EN_EXP, size: 175, fill: C_WHT, hscale: 0.92, tracking: 12,
            pos: [W / 2, H / 2, -40], tIn: 4.90, tOut: 6.00, name: "S3_B"
        });
        animSlamZ(tAdd, 4.90, 4.98, [W / 2, H / 2, -40], -960, 10, -140);
        addEchoTrail(compK, s3b, {
            font: FONT_EN_EXP, size: 175, hscale: 0.92, tracking: 12,
            pos: [W / 2, H / 2, -40], tOut: 6.00, name: "S3_BE"
        }, 4.90, 4.98);
        addLaser3D(compK, 4.92, 6.00, C_MAG, 360, -260, -14, 5, 900);
        addLaser3D(compK, 4.96, 6.00, C_CYN, 720, -220,  12, 4, -850);
    })();

    // -----------------------------------------------------------------
    // STAGE 4 (6.00..7.86s): 3D PARALLAX HERO CHARACTER + KATANA SLICE!
    // -----------------------------------------------------------------
    (function buildStage4() {
        addLaser3D(compK, 6.00, 7.86, C_VIO, 480, 180, -22, 10, 500);
        addChar3D(compK, ftJsna, {
            name: "S4_Char_Parallax", tIn: 6.00, tOut: 7.86, tLand: 6.14,
            hRatio: 1.38, pos0: [1480, 910, -60], pos1: [1280, 910, -60], pos2: [1210, 900, -140],
            rotY: [14, -6]
        });
        addLaser3D(compK, 6.04, 7.86, C_CYN, 680, -340, -15, 5, 1100);

        var tTome = makeText3D(compK, txt("s4a", "LINE4_A"), {
            font: FONT_JP_BLK, size: 102, fill: C_WHT, hscale: 0.88, tracking: 12,
            pos: [520, 390, -240], tIn: 6.00, tOut: 7.86, name: "S4_A"
        });
        animWhip(tTome, 6.00, 6.10, [520, 390, -240], -680, 0, -22, 40);

        addKatanaSliceText(compK, txt("s4b", "LINE4_B"), {
            font: FONT_JP_BLK, size: 250, fill: C_MAG, hscale: 0.86, tracking: 25,
            pos: [590, 610, -240], tOut: 7.86
        }, 6.93, 7.02, 7.22);
    })();

    // -----------------------------------------------------------------
    // STAGE 5 (7.86..10.55s): 90-DEGREE CAMERA-ROTATE KINETIC TYPOGRAPHY CHAIN (NO CHAR!)
    // -----------------------------------------------------------------
    (function buildStage5() {
        var tKarada = makeText3D(compK, txt("s5a", "LINE5_A"), {
            font: FONT_JP_BLK, size: 148, fill: C_WHT, hscale: 0.88, tracking: 28,
            pos: [960, 480, 0], tIn: 7.86, tOut: 9.10, name: "S5_A"
        });
        animCharSnap(tKarada, 7.86, 8.04, {pos: [0, -140, -480], rot: 28, tracking: 90, random: true});
        // Cleanly clear out during 90deg whip so zero muddy gray ghost remains behind 駆け巡る!
        safeKeys(MV.tr(tKarada, "opacity"), [[7.86, 100], [8.98, 100], [9.10, 0]], "linear");

        var tKake = makeText3D(compK, txt("s5b", "LINE5_B"), {
            font: FONT_JP_BLK, size: 178, fill: C_CYN, hscale: 0.86, tracking: 24,
            pos: [1060, 540, -140], rotZ: -90, tIn: 9.02, tOut: 10.54, name: "S5_B"
        });
        safeKeys(MV.tr(tKake, "position"), [
            [9.02, [1060, 540, -960]],
            [9.14, [1060, 540, -140]],
            [10.54,[1060, 540, -260]]
        ], "out");
        safeKeys(MV.tr(tKake, "opacity"), [[9.02, 0], [9.08, 100]], "linear");

        var tKakeEcho = makeText3D(compK, txt("s5b", "LINE5_B"), {
            font: FONT_JP_BLK, size: 178, fill: null, stroke: C_MAG, strokeWidth: 3.5,
            hscale: 0.86, tracking: 24, pos: [1085, 560, -80], rotZ: -90,
            tIn: 9.06, tOut: 10.54, blend: BlendingMode.ADD, name: "S5_BE"
        });
        safeKeys(MV.tr(tKakeEcho, "opacity"), [[9.06, 0], [9.14, 75], [10.54, 15]], "linear");
        addLaser3D(compK, 9.04, 10.54, C_MAG, 540, -320, -90, 5, 0);
    })();

    // -----------------------------------------------------------------
    // STAGE 6 (10.56..12.40s): DIAGONAL 3-PANEL SPLIT TYPOGRAPHY
    // -----------------------------------------------------------------
    (function buildStage6() {
        var s6a = txt("s6a", "WORD6_A"), s6b = txt("s6b", "WORD6_B");
        var tElec = makeText3D(compK, s6a, {
            font: FONT_EN_EXP, size: 138, fill: C_CYN, hscale: 0.94, tracking: 28,
            pos: [780, 485, -80], rotZ: -6.54, tIn: 10.56, tOut: 12.40, name: "S6_A"
        });
        animWhip(tElec, 10.56, 10.66, [780, 485, -80], -860, 100, -26, 90);

        var tSens = makeText3D(compK, s6b, {
            font: FONT_EN_EXP, size: 146, fill: C_WHT, hscale: 0.92, tracking: 16,
            pos: [1080, 595, -130], rotZ: -6.54, tIn: 11.33, tOut: 12.40, name: "S6_B"
        });
        animWhip(tSens, 11.33, 11.43, [1080, 595, -130], 920, -105, 26, -100);
        addEchoTrail(compK, s6b, {
            font: FONT_EN_EXP, size: 146, hscale: 0.92, tracking: 16,
            pos: [1080, 595, -130], rotZ: -6.54, tOut: 12.40, name: "S6_BE"
        }, 11.33, 11.43);
    })();

    // -----------------------------------------------------------------
    // STAGE 7 (12.40..13.30s): WHITE SKY SPIRAL SHOCK CUT!
    // -----------------------------------------------------------------
    (function buildStage7() {
        var s7 = txt("s7", "SHOCK");
        var tAdd2 = makeText3D(compK, s7, {
            font: FONT_EN_EXP, size: 192, fill: C_BLK, hscale: 0.94, tracking: 10,
            pos: [W / 2, H / 2, -60], tIn: 12.40, tOut: 13.30, name: "S7_WHT"
        });
        animSlamZ(tAdd2, 12.40, 12.49, [W / 2, H / 2, -60], 1800, -12, -260);
        var eC = makeText3D(compK, s7, {
            font: FONT_EN_EXP, size: 192, fill: null, stroke: C_MAG, strokeWidth: 5,
            hscale: 0.94, tracking: 10, pos: [W / 2 + 18, H / 2 + 14, 30],
            tIn: 12.42, tOut: 13.30, name: "S7_Echo1"
        });
        animSlamZ(eC, 12.42, 12.51, [W / 2 + 18, H / 2 + 14, 30], 1800, -12, -160);
    })();

    // -----------------------------------------------------------------
    // STAGE 8 (13.31..15.12s): KINETIC TYPOGRAPHY WALL + BREAKOUT (NO CHAR!)
    // -----------------------------------------------------------------
    (function buildStage8() {
        var s8a = txt("s8a", "LINE8_A"), s8b = txt("s8b", "WORD8_B");
        var wallLine = s8b + "   " + s8b + "   " + s8b + "   " + s8b + "   " + s8b;
        var rowY = [210, 375, 540, 705, 870];
        for (var r = 0; r < rowY.length; r++) {
            var dir = (r % 2 === 0) ? 1 : -1;
            var wRow = makeText3D(compK, wallLine, {
                font: FONT_EN_CND, size: 138, fill: (r === 2 ? C_MAG : (r % 2 === 0 ? C_CYN : C_WHT)),
                tracking: 28, pos: [W / 2, rowY[r], 220], rotZ: -8,
                tIn: 13.31, tOut: 15.12, opacity: (r === 2 ? 36 : 26), name: "S8_WallRow_" + r
            });
            safeKeys(MV.tr(wRow, "position"), [
                [13.31, [W / 2 - dir * 380, rowY[r], 220]],
                [15.12, [W / 2 + dir * 380, rowY[r], 220]]
            ], "linear");
        }

        var tKowa = makeText3D(compK, s8a, {
            font: FONT_JP_BLK, size: 122, fill: C_WHT, hscale: 0.88, tracking: 18,
            pos: [740, 415, -80], rotZ: -8, tIn: 13.31, tOut: 15.12, name: "S8_A"
        });
        animCharSnap(tKowa, 13.31, 13.45, {pos: [0, -130, -450], rot: -26, tracking: 85, random: true});

        var tDanc = makeText3D(compK, s8b, {
            font: FONT_EN_EXP, size: 215, fill: C_MAG, hscale: 0.92, tracking: 14,
            pos: [1040, 610, -180], rotZ: -8, tIn: 14.18, tOut: 15.12, name: "S8_B"
        });
        animSlamZ(tDanc, 14.18, 14.28, [1040, 610, -180], -960, 14, -180);
        addEchoTrail(compK, s8b, {
            font: FONT_EN_EXP, size: 215, hscale: 0.92, tracking: 14,
            pos: [1040, 610, -180], rotZ: -8, tOut: 15.12, name: "S8_BE"
        }, 14.18, 14.28);
    })();

    // -----------------------------------------------------------------
    // STAGE 9 (15.12..17.80s): 3D DEPTH-STACKED CHARACTER + FOREGROUND TYPO SANDWICH!
    // -----------------------------------------------------------------
    (function buildStage9() {
        var bgOut = makeText3D(compK, txt("s9bg", "UNSTOPPABLE"), {
            font: FONT_EN_CND, size: 320, fill: null, stroke: C_CYN, strokeWidth: 3,
            tracking: 45, pos: [W / 2, 520, 360], tIn: 15.12, tOut: 17.80,
            opacity: 42, blend: BlendingMode.ADD, name: "S9_BgOutline"
        });
        safeKeys(MV.tr(bgOut, "position"), [[15.12, [1120, 520, 360]], [17.80, [800, 520, 260]]], "linear");

        addChar3D(compK, ftJsna, {
            name: "S9_Char_Center", tIn: 15.12, tOut: 17.80, tLand: 15.26,
            hRatio: 1.44, flipX: true,
            pos0: [700, 950, 0], pos1: [820, 935, 0], pos2: [900, 920, -120],
            rotY: [-12, 8]
        });

        // Exact safe framing: 誰にも crisp upper-left + 邪魔させない 100% inside right margin!
        var tDare = makeText3D(compK, txt("s9a", "LINE9_A"), {
            font: FONT_JP_BLK, size: 132, fill: C_CYN, hscale: 0.90, tracking: 20,
            pos: [500, 320, -220], tIn: 15.05, tOut: 17.80, name: "S9_A"
        });
        animWhip(tDare, 15.05, 15.15, [500, 320, -220], -760, 0, -20, 45);

        var tJama = makeText3D(compK, txt("s9b", "LINE9_B"), {
            font: FONT_JP_BLK, size: 126, fill: C_WHT, hscale: 0.86, tracking: 8,
            pos: [960, 710, -220], tIn: 16.25, tOut: 17.80, name: "S9_B"
        });
        animSlamZ(tJama, 16.25, 16.35, [960, 710, -220], -920, 6, -90);
        addEchoTrail(compK, txt("s9b", "LINE9_B"), {
            font: FONT_JP_BLK, size: 126, hscale: 0.86, tracking: 8,
            pos: [960, 710, -220], tOut: 17.80, name: "S9_BE"
        }, 16.25, 16.35);
    })();

    // -----------------------------------------------------------------
    // STAGE 10 (17.81..20.12s): CINEMATIC BACK-VIEW BREATH HERO
    // -----------------------------------------------------------------
    (function buildStage10() {
        addChar3D(compK, ftE04a, {
            name: "S10_BackHero", tIn: 17.81, tOut: 20.12, tLand: 18.00,
            hRatio: 0.96, pos0: [960, 660, 80], pos1: [960, 595, 40], pos2: [960, 570, -60]
        });

        var tTon = makeText3D(compK, txt("s10a", "WORD10_A"), {
            font: FONT_EN_CND, size: 96, fill: C_ICE, tracking: 90,
            pos: [520, 320, -140], tIn: 17.81, tOut: 20.12, name: "S10_A"
        });
        animWhip(tTon, 17.81, 17.90, [520, 320, -140], -420, 0, -14, 30);

        var tIm = makeText3D(compK, txt("s10b", "WORD10_B"), {
            font: FONT_EN_CND, size: 84, fill: C_WHT, tracking: 60,
            pos: [1320, 390, -150], tIn: 18.40, tOut: 20.12, name: "S10_B"
        });
        animWhip(tIm, 18.40, 18.49, [1320, 390, -150], 420, 0, 14, -20);

        var s10c = txt("s10c", "HERO");
        var tQueen = makeText3D(compK, s10c, {
            font: FONT_EN_EXP, size: 225, fill: C_MAG, hscale: 0.94, tracking: 16,
            pos: [960, 545, -240], tIn: 18.68, tOut: 20.12, name: "S10_C"
        });
        animSlamZ(tQueen, 18.68, 18.78, [960, 545, -240], -960, 0, -120);
        addEchoTrail(compK, s10c, {
            font: FONT_EN_EXP, size: 225, hscale: 0.94, tracking: 16,
            pos: [960, 545, -240], tOut: 20.12, name: "S10_CE"
        }, 18.68, 18.78);

        var tOf = makeText3D(compK, txt("s10d", "WORD10_D"), {
            font: FONT_EN_CND, size: 78, fill: C_CYN, tracking: 80,
            pos: [670, 745, -180], tIn: 19.22, tOut: 20.12, name: "S10_D"
        });
        animWhip(tOf, 19.22, 19.30, [670, 745, -180], 0, 180, 0, 0);

        var tNgt = makeText3D(compK, txt("s10e", "WORD10_E"), {
            font: FONT_EN_EXP, size: 158, fill: C_WHT, tracking: 34,
            pos: [1180, 745, -240], tIn: 19.55, tOut: 20.12, name: "S10_E"
        });
        animSlamZ(tNgt, 19.55, 19.65, [1180, 745, -240], -940, 6, -120);
    })();

    // =================================================================
    // DROP 1 (20.13..27.42s): MAXIMUM KINETIC VELOCITY!
    // =================================================================
    (function buildDrop1A() {
        var dMove = txt("d_move", "DROP_A"), dTurn = txt("d_turn", "DROP_B");
        var m1 = makeText3D(compK, dMove, {
            font: FONT_EN_EXP, size: 185, fill: C_WHT, tracking: 12,
            pos: [960, 440, -120], tIn: 20.13, tOut: 21.02, name: "D1_Move1"
        });
        animWhip(m1, 20.13, 20.20, [960, 440, -120], -1100, 0, -28, 60);

        var m2 = makeText3D(compK, dMove, {
            font: FONT_EN_EXP, size: 185, fill: C_MAG, tracking: 12,
            pos: [960, 640, -180], tIn: 20.59, tOut: 21.02, name: "D1_Move2"
        });
        animWhip(m2, 20.59, 20.66, [960, 640, -180], 1100, 0, 28, -60);

        var tu1 = makeText3D(compK, dTurn, {
            font: FONT_EN_CND, size: 225, fill: C_CYN, tracking: 24,
            pos: [960, 540, -140], tIn: 21.03, tOut: 22.00, name: "D1_Turn1"
        });
        animSlamZ(tu1, 21.03, 21.10, [960, 540, -140], -960, -10, -140);
        addEchoTrail(compK, dTurn, {
            font: FONT_EN_CND, size: 225, tracking: 24,
            pos: [960, 540, -140], tOut: 22.00, name: "D1_T1"
        }, 21.03, 21.10);

        var tu2 = makeText3D(compK, dTurn, {
            font: FONT_EN_EXP, size: 162, fill: C_WHT, tracking: 16,
            pos: [960, 540, -180], tIn: 22.01, tOut: 22.88, name: "D1_Turn2"
        });
        animWhip(tu2, 22.01, 22.08, [960, 540, -180], 0, 520, 0, 0);
        addLaser3D(compK, 21.05, 22.88, C_MAG, 310, -280, -6, 6, 1200);
        addLaser3D(compK, 22.02, 22.88, C_CYN, 770, -280,  6, 6, -1200);
    })();

    (function buildDrop1B() {
        var dPre = txt("d_pre", "PRE"), dHigh = txt("d_high", "PEAK");
        var mt = makeText3D(compK, dPre, {
            font: FONT_JP_BLK, size: 120, fill: C_CYN, hscale: 0.90, tracking: 30,
            pos: [520, 740, -100], tIn: 22.89, tOut: 23.72, name: "D1_Pre"
        });
        animWhip(mt, 22.89, 22.96, [520, 740, -100], 0, 320, 0, 0);

        var h1 = makeText3D(compK, dHigh, {
            font: FONT_EN_EXP, size: 175, fill: C_WHT, tracking: 18,
            pos: [1080, 620, -120], tIn: 23.31, tOut: 23.72, name: "D1_H1"
        });
        animSlamZ(h1, 23.31, 23.38, [1080, 620, -120], -920, -8, -80);

        var h2 = makeText3D(compK, dHigh, {
            font: FONT_EN_EXP, size: 220, fill: C_MAG, tracking: 16,
            pos: [960, 490, -160], tIn: 23.72, tOut: 24.66, name: "D1_H2"
        });
        animSlamZ(h2, 23.72, 23.79, [960, 490, -160], -960, 10, -120);
        addEchoTrail(compK, dHigh, {
            font: FONT_EN_EXP, size: 220, tracking: 16,
            pos: [960, 490, -160], tOut: 24.66, name: "D1_H2E"
        }, 23.72, 23.79);

        var h3 = makeText3D(compK, dHigh, {
            font: FONT_EN_EXP, size: 265, fill: C_BLK, tracking: 14,
            pos: [960, 470, -220], tIn: 24.66, tOut: 25.50, name: "D1_H3_SKY"
        });
        animSlamZ(h3, 24.66, 24.73, [960, 470, -220], 2000, -12, -220);
        var h3e = makeText3D(compK, dHigh, {
            font: FONT_EN_EXP, size: 265, fill: null, stroke: C_CYN, strokeWidth: 5,
            tracking: 14, pos: [985, 490, -120], tIn: 24.68, tOut: 25.50, name: "D1_H3_Echo"
        });
        animSlamZ(h3e, 24.68, 24.75, [985, 490, -120], 2000, -12, -160);
    })();

    (function buildDrop1C() {
        // Cumulative Kinetic Cascade: WE -> DON'T -> STOP stack crisply together, then explode into TONIGHT!
        var dw1 = txt("dw1", "W1"), dw2 = txt("dw2", "W2"), dw3 = txt("dw3", "W3"), dw4 = txt("dw4", "W4");
        var w1 = makeText3D(compK, dw1, {
            font: FONT_EN_EXP, size: 195, fill: C_WHT, pos: [620, 320, -120],
            tIn: 25.52, tOut: 26.84, name: "D1_W1"
        });
        animSlamZ(w1, 25.52, 25.60, [620, 320, -120], -920, -10, -40);

        var w2 = makeText3D(compK, dw2, {
            font: FONT_EN_EXP, size: 195, fill: C_MAG, pos: [1160, 520, -160],
            tIn: 25.93, tOut: 26.84, name: "D1_W2"
        });
        animWhip(w2, 25.93, 26.01, [1160, 520, -160], 980, 0, 22, -40);

        var w3 = makeText3D(compK, dw3, {
            font: FONT_EN_EXP, size: 225, fill: C_CYN, pos: [760, 740, -210],
            tIn: 26.44, tOut: 26.84, name: "D1_W3"
        });
        animSlamZ(w3, 26.44, 26.52, [760, 740, -210], -940, -8, -60);

        addChar3D(compK, ftJsna, {
            name: "D1_Char_End", tIn: 26.84, tOut: 27.42, tLand: 26.92,
            hRatio: 1.85, pos0: [960, 1220, 40], pos1: [960, 1170, -60], pos2: [960, 1150, -140]
        });
        var w4 = makeText3D(compK, dw4, {
            font: FONT_EN_EXP, size: 210, fill: C_WHT, tracking: 22,
            pos: [960, 740, -280], tIn: 26.84, tOut: 27.42, name: "D1_W4"
        });
        animSlamZ(w4, 26.84, 26.91, [960, 740, -280], -960, 0, -160);
        addEchoTrail(compK, dw4, {
            font: FONT_EN_EXP, size: 210, tracking: 22,
            pos: [960, 740, -280], tOut: 27.42, name: "D1_W4E"
        }, 26.84, 26.91);
    })();

    // =================================================================
    // DROP 2 (27.43..35.22s): CLEAN 2x2 TILE + 4x PEAK STUTTER CLIMAX!
    // =================================================================
    (function buildDrop2A() {
        var dMove = txt("d_move", "DROP_A"), dTurn = txt("d_turn", "DROP_B");
        var m1 = makeText3D(compK, dMove, {
            font: FONT_EN_EXP, size: 205, fill: C_WHT, tracking: 16,
            pos: [960, 445, -180], tIn: 27.43, tOut: 28.34, name: "D2_Move1"
        });
        animSlamZ(m1, 27.43, 27.50, [960, 445, -180], -960, -8, -100);

        var m2 = makeText3D(compK, dMove, {
            font: FONT_EN_EXP, size: 205, fill: C_CYN, tracking: 16,
            pos: [960, 645, -220], tIn: 27.96, tOut: 28.34, name: "D2_Move2"
        });
        animWhip(m2, 27.96, 28.03, [960, 645, -220], 1100, 0, 24, -80);

        var tu1 = makeText3D(compK, dTurn, {
            font: FONT_EN_CND, size: 250, fill: C_MAG, tracking: 20,
            pos: [960, 540, -200], tIn: 28.35, tOut: 29.30, name: "D2_Turn1"
        });
        animSlamZ(tu1, 28.35, 28.41, [960, 540, -200], -960, 10, -140);
        addEchoTrail(compK, dTurn, {
            font: FONT_EN_CND, size: 250, tracking: 20,
            pos: [960, 540, -200], tOut: 29.30, name: "D2_T1"
        }, 28.35, 28.41);

        var tu2 = makeText3D(compK, dTurn, {
            font: FONT_EN_EXP, size: 175, fill: C_WHT, tracking: 16,
            pos: [960, 540, -220], tIn: 29.31, tOut: 29.74, name: "D2_Turn2"
        });
        animWhip(tu2, 29.31, 29.38, [960, 540, -220], -950, 0, -28, 80);
    })();

    (function buildDrop2B() {
        var dPre = txt("d_pre", "PRE"), dHigh = txt("d_high", "PEAK");
        var mt2 = makeText3D(compK, dPre, {
            font: FONT_JP_BLK, size: 175, fill: C_CYN, hscale: 0.88, tracking: 25,
            pos: [960, 540, -160], tIn: 29.74, tOut: 30.28, name: "D2_Pre"
        });
        animSlamZ(mt2, 29.74, 29.81, [960, 540, -160], -940, 0, -120);

        var highs = [
            {tIn: 30.28, tLand: 30.35, tOut: 30.74, sz: 195, col: C_WHT, rot: -6,  zFrom: -940, echo: true},
            {tIn: 30.74, tLand: 30.80, tOut: 31.24, sz: 228, col: C_BLK, rot:  10, zFrom: 1800, echo: false, strokeCol: C_MAG},
            {tIn: 31.24, tLand: 31.30, tOut: 31.74, sz: 255, col: C_MAG, rot: -12, zFrom: -960, echo: true},
            {tIn: 31.74, tLand: 31.80, tOut: 32.78, sz: 295, col: C_BLK, rot:   0, zFrom: 2200, echo: false, strokeCol: C_CYN}
        ];
        for (var i = 0; i < highs.length; i++) {
            var h = highs[i];
            var L = makeText3D(compK, dHigh, {
                font: FONT_EN_EXP, size: h.sz, fill: h.col, tracking: 12,
                pos: [960, 540, -220], tIn: h.tIn, tOut: h.tOut, name: "D2_H" + (i + 1)
            });
            animSlamZ(L, h.tIn, h.tLand, [960, 540, -220], h.zFrom, h.rot, -200);
            if (h.echo) {
                addEchoTrail(compK, dHigh, {
                    font: FONT_EN_EXP, size: h.sz, tracking: 12,
                    pos: [960, 540, -220], tOut: h.tOut, name: "D2_HE" + (i + 1)
                }, h.tIn, h.tLand);
            } else {
                var ec = makeText3D(compK, dHigh, {
                    font: FONT_EN_EXP, size: h.sz, fill: null, stroke: h.strokeCol, strokeWidth: 5,
                    tracking: 12, pos: [986, 562, -120], tIn: h.tIn + 0.02, tOut: h.tOut, name: "D2_HS" + (i + 1)
                });
                animSlamZ(ec, h.tIn + 0.02, h.tLand + 0.02, [986, 562, -120], h.zFrom, h.rot, -140);
            }
        }
        addLaser3D(compK, 31.76, 32.78, C_MAG, 320, -320, -18, 7, 1300);
        addLaser3D(compK, 31.76, 32.78, C_CYN, 760, -320,  18, 7, -1300);
    })();

    (function buildDrop2C() {
        // Cumulative Kinetic Cascade over Dark Wire Tunnel (sharp contrast after White Sky H4!) -> Hero Finale!
        var dw1 = txt("dw1", "W1"), dw2 = txt("dw2", "W2"), dw3 = txt("dw3", "W3"), dw4 = txt("dw4", "W4");
        var f1 = makeText3D(compK, dw1, {
            font: FONT_EN_EXP, size: 205, fill: C_CYN, pos: [620, 320, -140],
            tIn: 32.79, tOut: 34.13, name: "D2_W1"
        });
        animSlamZ(f1, 32.79, 32.87, [620, 320, -140], -940, 12, -40);

        var f2 = makeText3D(compK, dw2, {
            font: FONT_EN_EXP, size: 205, fill: C_WHT, pos: [1160, 520, -180],
            tIn: 33.21, tOut: 34.13, name: "D2_W2"
        });
        animWhip(f2, 33.21, 33.29, [1160, 520, -180], -980, 0, -24, 40);

        var f3 = makeText3D(compK, dw3, {
            font: FONT_EN_EXP, size: 235, fill: C_MAG, pos: [780, 740, -220],
            tIn: 33.66, tOut: 34.13, name: "D2_W3"
        });
        animSlamZ(f3, 33.66, 33.74, [780, 740, -220], -940, 10, -60);

        addChar3D(compK, ftJsna, {
            name: "D2_Char_Finale", tIn: 34.13, tOut: 35.22, tLand: 34.26,
            hRatio: 1.32, pos0: [960, 960, 60], pos1: [960, 880, 0], pos2: [960, 860, -80]
        });
        var f4 = makeText3D(compK, dw4, {
            font: FONT_EN_EXP, size: 220, fill: C_WHT, tracking: 24,
            pos: [960, 740, -280], tIn: 34.13, tOut: 35.22, name: "D2_W4"
        });
        animSlamZ(f4, 34.13, 34.21, [960, 740, -280], -960, 0, -140);
        addEchoTrail(compK, dw4, {
            font: FONT_EN_EXP, size: 220, tracking: 24,
            pos: [960, 740, -280], tOut: 35.22, name: "D2_W4E"
        }, 34.13, 34.21);
        addLaser3D(compK, 34.15, 35.22, C_CYN, 420, -340, -12, 5, 1100);
        addLaser3D(compK, 34.18, 35.22, C_MAG, 660, -340,  12, 5, -1100);
    })();

    // =================================================================
    // COMP 3: MV_Master (Audio + Tiled MV_World + Sharp MV_Kinetic3D + Impact RGB + Cinescope)
    // =================================================================
    var compMaster = MV.comp("MV_NEON_V3_MAIN", W, H, DUR, FPS, C_BG);

    // 1. Audio track aligned to 47.98s
    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON";
    aL.startTime = -T0_AUDIO;
    aL.inPoint = 0; aL.outPoint = DUR;

    // 2. MV_World layer -> receives CLEAN 2x2 -> 3x3 ADBE Tile ONLY during Drop 2A (27.43..29.70) via exact expression!
    var wL = compMaster.layers.add(compWorld);
    wL.name = "Layer_World";
    var tileFx = MV.fx(wL, "ADBE Tile", {
        "ADBE Tile-0006": 1 // Mirror Edges ON
    });
    var tileExpr = "(time >= 27.43 && time < 28.35) ? 50 : ((time >= 28.35 && time < 29.74) ? 33.33 : 100);";
    MV.expr(MV.findProp(tileFx, "ADBE Tile-0002"), tileExpr);
    MV.expr(MV.findProp(tileFx, "ADBE Tile-0003"), tileExpr);

    // 3. MV_Kinetic3D layer (3D camera + crisp un-mirrored lyrics + 3D character!)
    var kL = compMaster.layers.add(compK);
    kL.name = "Layer_Kinetic3D";

    // 4. Surgical 3-Frame RGB Channel Split ONLY on peak impact moments (0px everywhere else!)
    // Built cleanly by duplicating compK into R/G/B Additive channels ONLY during brief impact bursts!
    var rgbHits = [4.90, 7.22, 12.46, 14.25, 20.18, 24.70, 26.88, 27.48, 30.76, 31.76, 34.18];
    for (var rh = 0; rh < rgbHits.length; rh++) {
        var tHit = rgbHits[rh];
        var rDup = compMaster.layers.add(compK);
        rDup.name = "RGB_R_" + rh;
        rDup.inPoint = snapF(tHit);
        rDup.outPoint = snapF(tHit + 0.12);
        rDup.blendingMode = BlendingMode.ADD;
        MV.fx(rDup, "ADBE Shift Channels", {"ADBE Shift Channels-0002": 2, "ADBE Shift Channels-0003": 10, "ADBE Shift Channels-0004": 10});
        safeKeys(MV.tr(rDup, "position"), [
            [snapF(tHit), [W / 2 - 18, H / 2]],
            [snapF(tHit + 0.12), [W / 2, H / 2]]
        ], "out");
        safeKeys(MV.tr(rDup, "opacity"), [
            [snapF(tHit), 65],
            [snapF(tHit + 0.12), 0]
        ], "linear");

        var cDup = compMaster.layers.add(compK);
        cDup.name = "RGB_C_" + rh;
        cDup.inPoint = snapF(tHit);
        cDup.outPoint = snapF(tHit + 0.12);
        cDup.blendingMode = BlendingMode.ADD;
        MV.fx(cDup, "ADBE Shift Channels", {"ADBE Shift Channels-0002": 10, "ADBE Shift Channels-0003": 3, "ADBE Shift Channels-0004": 4});
        safeKeys(MV.tr(cDup, "position"), [
            [snapF(tHit), [W / 2 + 18, H / 2]],
            [snapF(tHit + 0.12), [W / 2, H / 2]]
        ], "out");
        safeKeys(MV.tr(cDup, "opacity"), [
            [snapF(tHit), 65],
            [snapF(tHit + 0.12), 0]
        ], "linear");
    }

    // 5. Crisp Pure-Black Cinescope Bars (top/bottom 96px -> 888px clean cinematic frame, NEVER inverted/tiled!)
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
    if (typeof mvlog === "function") mvlog("V3 master comp complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = {
            aep: aep, comp: compMaster.name, render: renderOut, stills: stills,
            fJP: FONT_JP_BLK, fEN_EXP: FONT_EN_EXP, fEN_CND: FONT_EN_CND
        };
    }
})();
