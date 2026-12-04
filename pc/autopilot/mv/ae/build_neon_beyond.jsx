// build_neon_beyond.jsx (v2) - Beyond-the-way style 2-tier separated cyber MV builder for After Effects 25.6 (ES3).
// Architecture:
//   1) MV_World: 3D alley + back giant typo + BEN3 chars (5 states) + sleek laser rays + spatial FX (glitch/blur/tile)
//   2) Master Comp: MV_World (edge RGB split) + subtle grain + FIXED Cinescope Black Bars + CRISP Front Lyrics (NO glow blowout, NO tile wrap, NO bar invert!)
// Zero black-outlined text, zero meaningless numbering decor, zero lyrics hardcoded in this script.

(function () {
    var P = MVJOB.params;
    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || 30, DUR = P.duration || 35.22;
    var fd = 1 / FPS;
    function out(n) { return MVJOB.outdir + "\\" + n; }
    function col(h) { return h ? MV.hex(h) : [1, 1, 1]; }
    function rgba(h) { var c = col(h); return [c[0], c[1], c[2], 1]; }
    function f2s(n) { return n * fd; }

    function safeSet(fx, propKey, val) {
        try {
            var p = typeof propKey === "number" ? fx.property(propKey) : MV.findProp(fx, propKey);
            if (p) { p.setValue(val); return p; }
        } catch (e) { mvlog("warn prop " + propKey + ": " + String(e)); }
        return null;
    }

    function dedupeKeys(list) {
        var sorted = list.slice(0);
        sorted.sort(function (a, b) { return a[0] - b[0]; });
        var outK = [];
        for (var i = 0; i < sorted.length; i++) {
            var t = Math.round(sorted[i][0] / fd) * fd;
            if (outK.length && Math.abs(outK[outK.length - 1][0] - t) < fd * 0.4) {
                outK[outK.length - 1][1] = sorted[i][1];
            } else {
                outK.push([t, sorted[i][1]]);
            }
        }
        return outK;
    }

    function safeKeys(fx, propKey, list, ease) {
        try {
            var p = typeof propKey === "number" ? fx.property(propKey) : MV.findProp(fx, propKey);
            if (p) { MV.keys(p, dedupeKeys(list), ease); return p; }
        } catch (e) { mvlog("warn keys " + propKey + ": " + String(e)); }
        return null;
    }

    // Controlled neon glow (only for 3D/lasers/BG giant English, NEVER blowout on JP lyrics!)
    function addNeonGlow(L, r1, i1, r2, i2, thr255) {
        var thr = thr255 !== undefined ? thr255 : 140;
        var g1 = MV.fx(L, "ADBE Glo2");
        safeSet(g1, "ADBE Glo2-0002", thr);
        safeSet(g1, "ADBE Glo2-0003", r1 || 14);
        safeSet(g1, "ADBE Glo2-0004", i1 !== undefined ? i1 : 0.75);
        if (r2 && i2) {
            var g2 = MV.fx(L, "ADBE Glo2");
            safeSet(g2, "ADBE Glo2-0002", thr);
            safeSet(g2, "ADBE Glo2-0003", r2);
            safeSet(g2, "ADBE Glo2-0004", i2);
        }
    }

    // Sharp rectangular track-matte snap slide (zero stretch/squash, 3-4f out settle)
    function addMaskReveal(comp, L, tIn, tOut, dir, dur, parentLayer) {
        dur = dur || f2s(3);
        var r = L.sourceRectAtTime(Math.max(tIn + 0.05, 0.05), false);
        var pos = MV.tr(L, "position").value;
        var anc = MV.tr(L, "anchor").value;
        var sc = MV.tr(L, "scale").value;
        var sx = sc[0] / 100, sy = sc[1] / 100;
        var bw = Math.max(120, r.width * sx + 160);
        var bh = Math.max(80, r.height * sy + 120);
        var cx = pos[0] + (r.left + r.width / 2 - anc[0]) * sx;
        var cy = pos[1] + (r.top + r.height / 2 - anc[1]) * sy;
        var m = MV.shape(comp, "rect", [bw, bh], { fill: [1, 1, 1], pos: [cx, cy], name: "msk_" + L.name });
        MV.span(m, tIn, tOut);
        if (parentLayer) m.parent = parentLayer;
        m.enabled = false;
        var dx = dir === "left" ? -bw * 0.36 : (dir === "right" ? bw * 0.36 : 0);
        var dy = dir === "up" ? bh * 0.52 : (dir === "down" ? -bh * 0.52 : 0);
        MV.keys(MV.tr(L, "position"), [[tIn, [pos[0] + dx, pos[1] + dy]], [tIn + dur, pos]], "out");
        MV.matte(L, m, "alpha");
        MV.blur(L, true);
        return m;
    }

    // Sleek cyber laser bundle (3 razor-thin neon beams instead of chunky marker bars!)
    function addLaserBundle(comp, o) {
        var offsets = o.offsets || [-26, 0, 22];
        var widths  = o.widths  || [4, 11, 3];
        var t0 = o.t, dIn = o.durIn || f2s(3), dHold = o.hold || f2s(2), dOut = o.durOut || f2s(4);
        for (var i = 0; i < offsets.length; i++) {
            var L = comp.layers.addShape();
            L.name = (o.name || "laser") + "_" + i;
            var grp = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var v = grp.property("ADBE Vectors Group");
            var sh = v.addProperty("ADBE Vector Shape - Group");
            var sp = new Shape();
            var pts = o.pts || [[-1020, 460], [1020, -460]];
            sp.vertices = [[pts[0][0], pts[0][1] + offsets[i]], [pts[1][0], pts[1][1] + offsets[i]]];
            sp.closed = false;
            sh.property("ADBE Vector Shape").setValue(sp);
            var st = v.addProperty("ADBE Vector Graphic - Stroke");
            st.property("ADBE Vector Stroke Color").setValue(col(i === 1 ? (o.color || "#00E5FF") : (o.subColor || "#FFFFFF")));
            st.property("ADBE Vector Stroke Width").setValue(widths[i]);
            st.property("ADBE Vector Stroke Line Cap").setValue(2);
            var tm = v.addProperty("ADBE Vector Filter - Trim");
            var ti = t0 + i * f2s(1);
            MV.keys(tm.property("ADBE Vector Trim End"), [[ti, 0], [ti + dIn, 100]], "out");
            MV.keys(tm.property("ADBE Vector Trim Start"), [[ti + dIn + dHold, 0], [ti + dIn + dHold + dOut, 100]], "in");
            MV.tr(L, "position").setValue(o.pos || [W / 2, H / 2]);
            addNeonGlow(L, 12, 1.1, 42, 0.65, 80);
            L.blendingMode = BlendingMode.ADD;
            MV.span(L, ti, ti + dIn + dHold + dOut + f2s(1));
            MV.blur(L, true);
        }
    }

    function addHudBox(comp, o) {
        var L = MV.shape(comp, "rect", o.size || [600, 600], {
            stroke: col(o.color || "#FFFFFF"), strokeWidth: o.strokeWidth || 2.5,
            pos: o.pos || [W / 2, H / 2], name: o.name || "hud_box"
        });
        var t0 = o.tIn, t1 = o.tOut;
        MV.span(L, t0, t1);
        MV.keys(MV.tr(L, "scale"), [[t0, [93, 93]], [t0 + f2s(4), [100, 100]]], "out");
        MV.keys(MV.tr(L, "opacity"), [[t0, 0], [t0 + f2s(3), o.opacity || 75]], "out");
        if (o.rot) MV.keys(MV.tr(L, "rotation"), [[t0, o.rot[0]], [t1, o.rot[1]]], "linear");
        if (o.glow) addNeonGlow(L, 10, 0.65, 32, 0.3, 120);
        return L;
    }

    // Soft dark radial/rect scrim (NO hard PowerPoint box!) behind mid-screen lyrics when needed
    function addSoftScrim(comp, pos, size, tIn, tOut, opacity) {
        var L = MV.solid(comp, col("#04030A"), "SoftScrim");
        var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var x0 = pos[0] - size[0] / 2, y0 = pos[1] - size[1] / 2;
        var sp = new Shape();
        sp.vertices = [[x0, y0], [x0 + size[0], y0], [x0 + size[0], y0 + size[1]], [x0, y0 + size[1]]];
        sp.closed = true;
        m.property("ADBE Mask Shape").setValue(sp);
        m.property("ADBE Mask Feather").setValue([110, 85]);
        MV.span(L, tIn, tOut);
        MV.tr(L, "opacity").setValue(opacity || 72);
        return L;
    }

    // Build character state layer with mathematically exact head-safe framing
    function addCharLayer(comp, ft, o) {
        var L = comp.layers.add(ft);
        L.name = o.name || "char";
        var sw = ft.width, sh = ft.height;
        var baseScale = (H * (o.hRatio || 0.80) / sh) * 100;
        var p0 = o.pos0 || [W / 2, H * 0.51];
        var p1 = o.pos1 || p0;
        var s0 = [baseScale * (o.s0 || 1.0), baseScale * (o.s0 || 1.0)];
        var s1 = [baseScale * (o.s1 || 1.0), baseScale * (o.s1 || 1.0)];
        if (o.flipX) { s0[0] = -s0[0]; s1[0] = -s1[0]; }
        if (o.snapIn) {
            var dSnap = f2s(3);
            var px = o.snapFrom === "left" ? p0[0] - 220 : (o.snapFrom === "right" ? p0[0] + 220 : p0[0]);
            var py = o.snapFrom === "bottom" ? p0[1] + 180 : p0[1];
            MV.keys(MV.tr(L, "position"), [[o.tIn, [px, py]], [o.tIn + dSnap, p0], [o.tOut, p1]], "out");
        } else {
            MV.keys(MV.tr(L, "position"), [[o.tIn, p0], [o.tOut, p1]], "linear");
        }
        MV.keys(MV.tr(L, "scale"), [[o.tIn, s0], [o.tOut, s1]], "linear");
        if (o.rot) MV.keys(MV.tr(L, "rotation"), [[o.tIn, o.rot[0]], [o.tOut, o.rot[1]]], "linear");
        MV.span(L, o.tIn, o.tOut);
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);

        if (o.mode === "neon_line") {
            // Preserve crisp dark silhouette + glowing cyber edges (never washed-out cyan soup!)
            var fe = MV.fx(L, "ADBE Find Edges");
            safeSet(fe, "ADBE Find Edges-0001", 1);
            safeSet(fe, "ADBE Find Edges-0002", 0.28); // Keep 28% original dark detail (0..1 range)
            var tn = MV.fx(L, "ADBE Tint");
            safeSet(tn, "ADBE Tint-0001", [0.01, 0.02, 0.05, 1]);
            safeSet(tn, "ADBE Tint-0002", rgba(o.tint || "#00E5FF"));
            safeSet(tn, "ADBE Tint-0003", 88);
            addNeonGlow(L, 10, 0.9, 36, 0.45, 115);
        } else if (o.mode === "bw_highcon") {
            MV.fx(L, "ADBE Black&White");
            var exp = MV.fx(L, "ADBE Exposure2");
            safeSet(exp, "ADBE Exposure2-0003", 0.25);
            safeSet(exp, "ADBE Exposure2-0005", 0.58);
            if (o.tint) {
                var t2 = MV.fx(L, "ADBE Tint");
                safeSet(t2, "ADBE Tint-0001", [0.02, 0.01, 0.04, 1]);
                safeSet(t2, "ADBE Tint-0002", rgba(o.tint));
                safeSet(t2, "ADBE Tint-0003", 55);
            }
        } else if (o.mode === "rim_mag" || o.mode === "rim_cyn") {
            var t3 = MV.fx(L, "ADBE Tint");
            safeSet(t3, "ADBE Tint-0001", o.mode === "rim_mag" ? [0.04, 0.01, 0.06, 1] : [0.01, 0.03, 0.06, 1]);
            safeSet(t3, "ADBE Tint-0002", o.mode === "rim_mag" ? [1.0, 0.82, 0.95, 1] : [0.80, 0.96, 1.0, 1]);
            safeSet(t3, "ADBE Tint-0003", 22);
            // Soft outer neon rim glow only on bright silver hair / highlights
            addNeonGlow(L, 18, 0.45, 62, 0.25, 190);
        } else if (o.mode === "slit") {
            var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            var mh = o.slitH || 280;
            var centerY = (o.slitCenterFrac !== undefined ? o.slitCenterFrac : 0.5) * sh;
            var halfH = (mh * (sh / H)) / 2;
            var my0 = Math.max(0, centerY - halfH);
            var my1 = Math.min(sh, centerY + halfH);
            var sp = new Shape();
            sp.vertices = [[0, my0], [sw, my0], [sw, my1], [0, my1]];
            sp.closed = true;
            m.property("ADBE Mask Shape").setValue(sp);
            addNeonGlow(L, 12, 0.5, 40, 0.25, 175);
        }
        if (o.motionBlur !== false) MV.blur(L, true);
        return L;
    }

    // ---------------------------------------------------------------- main build
    (function () {
        var pr = app.project;
        if (pr && pr.dirty && pr.numItems > 0 && !pr.file) {
            var allOurs = true;
            for (var ii = 1; ii <= pr.numItems; ii++) {
                var it = pr.item(ii);
                if (MV._isOwnItem(it)) continue;
                if (it instanceof FootageItem && it.file && /NEON[_ ]ADDICTION\.wav$/i.test(it.file.fsName)) continue;
                allOurs = false;
                break;
            }
            if (allOurs) { pr.close(CloseOptions.DO_NOT_SAVE_CHANGES); mvlog("closed aborted project"); }
        }
    })();
    MV.newProject();
    if (P.stillMode) MV.STILL_MODE = P.stillMode;

    var fJP = MV.pickFont(["GenEiKiwamiGo", "GenEiKiwamiGo-Regular", "DelaGothicOne-Regular", "SourceHanSansJP-Heavy", "YuGo-Bold"]) || "DelaGothicOne-Regular";
    var fEN = MV.pickFont(["Anton-Regular", "Anton", "BigShouldersDisplay-Black", "BebasNeue-Regular", "Impact"]) || "Anton-Regular";
    mvlog("Fonts: JP=" + fJP + " / EN=" + fEN);

    var ftAlley = MV.importFile(P.alley_mp4);
    var ftJsna  = MV.importFile(P.jsna_rgba);
    var ftE04a  = MV.importFile(P.e04a_rgba);
    var ftE01a  = MV.importFile(P.e01a_img);
    var ftE07b  = P.e07b_img ? MV.importFile(P.e07b_img) : null;
    var ftAudio = P.audio ? MV.importFile(P.audio) : null;

    // ================================================================
    // TIER 1: "MV_World" (3D alley + BG typo + chars + lasers + spatial FX — NO cinescope bars, NO front JP lyrics!)
    var world = MV.comp("MV_World", W, H, DUR, FPS, col("#06040D"));
    world.motionBlur = true;
    world.shutterAngle = 220;

    var masterNull = world.layers.addNull();
    masterNull.name = "Wiggle_Master";
    MV.tr(masterNull, "position").setValue([W / 2, H / 2]);
    var slFreq = masterNull.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
    slFreq.name = "Freq";
    slFreq.property(1).setValue(18);
    var slAmt = masterNull.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
    slAmt.name = "Amount";
    var wigKeys = P.wiggle_keys || [[0, 0], [1.0, 0], [3.05, 14], [3.16, 0]];
    MV.keys(slAmt.property(1), dedupeKeys(wigKeys), "linear");
    MV.expr(MV.tr(masterNull, "position"),
        "var f=effect('Freq')(1); var a=effect('Amount')(1); a>0.01 ? wiggle(f,a) : value;");

    // 1.1 Blender 3D Neon Alley
    var bgAlley = world.layers.add(ftAlley);
    bgAlley.name = "BG_3D_Alley";
    bgAlley.startTime = 0;
    MV.span(bgAlley, 0, DUR);
    MV.tr(bgAlley, "scale").setValue([106, 106]);
    bgAlley.parent = masterNull;
    // Slightly darken 3D alley on lyric-heavy zones so center never blows out white!
    MV.keys(MV.tr(bgAlley, "opacity"), dedupeKeys([
        [0.0, 42], [3.12, 52], [3.16, 0], [3.56, 0], [3.58, 86], [15.40, 86], [15.46, 58], [17.88, 58], [17.92, 88], [DUR, 88]
    ]), "hold");
    addNeonGlow(bgAlley, 14, 0.72, 60, 0.35, 145);

    // 0.42s Pre-drop breath (3.16..3.58s -> lands cleanly right before 3.66s chorus hit!)
    var breathBlack = MV.solid(world, col("#05040A"), "Breath_Black");
    MV.span(breathBlack, 3.16, 3.58);
    var breathLine = MV.shape(world, "rect", [1920, 3], { fill: col("#00E5FF"), pos: [W / 2, H / 2], name: "Breath_Razor" });
    MV.span(breathLine, 3.20, 3.56);
    MV.keys(MV.tr(breathLine, "scale"), [[3.20, [0, 100]], [3.38, [100, 100]], [3.54, [100, 0]]], "out");
    addNeonGlow(breathLine, 12, 1.4, 42, 0.85, 70);

    // 1.2 Background Giant Typography (positioned with offset so characters NEVER cover the center of words!)
    var bgItems = P.bg_texts || [];
    for (var bi = 0; bi < bgItems.length; bi++) {
        var b = bgItems[bi];
        var bt = MV.text(world, b.text, {
            font: b.lang === "jp" ? fJP : fEN,
            size: b.size || 240,
            fill: b.outlineOnly ? null : col(b.color || "#FF0099"),
            stroke: b.stroke ? col(b.stroke) : (b.outlineOnly ? col(b.color || "#FFFFFF") : null),
            strokeWidth: b.strokeWidth || 4,
            tracking: b.tracking || 20,
            hscale: b.hscale || 1.0,
            skew: b.skew || 0,
            pos: b.pos || [W / 2, H / 2],
            name: "BG_TX_" + bi
        });
        MV.span(bt, b.tIn, b.tOut);
        if (b.opacity !== undefined) MV.tr(bt, "opacity").setValue(b.opacity);
        if (b.rot) MV.tr(bt, "rotation").setValue(b.rot);
        if (b.slide) {
            var bp = MV.tr(bt, "position").value;
            var sdx = b.slide === "left" ? -420 : (b.slide === "right" ? 420 : 0);
            var sdy = b.slide === "up" ? 220 : (b.slide === "down" ? -220 : 0);
            MV.keys(MV.tr(bt, "position"), [
                [b.tIn, [bp[0] + sdx, bp[1] + sdy]],
                [b.tIn + f2s(3), bp],
                [b.tOut, [bp[0] - sdx * 0.12, bp[1] - sdy * 0.06]]
            ], "out");
            MV.blur(bt, true);
        }
        if (b.glow) addNeonGlow(bt, 14, 0.85, 56, 0.45, 115);
        if (b.blend === "add") bt.blendingMode = BlendingMode.ADD;
        if (b.blend === "screen") bt.blendingMode = BlendingMode.SCREEN;
        bt.parent = masterNull;
    }

    var hudItems = P.huds || [];
    for (var hi = 0; hi < hudItems.length; hi++) {
        var hl = addHudBox(world, hudItems[hi]);
        hl.parent = masterNull;
    }

    // 1.3 Characters (head-safe coordinates + e07b smirk + e01a eye + e04a back)
    var charItems = P.chars || [];
    for (var ci = 0; ci < charItems.length; ci++) {
        var ch = charItems[ci];
        var ft = ch.src === "e04a" ? ftE04a : (ch.src === "e01a" ? ftE01a : (ch.src === "e07b" && ftE07b ? ftE07b : ftJsna));
        var cl = addCharLayer(world, ft, ch);
        cl.parent = masterNull;
    }

    // 1.4 High-key White-Invert Sky Flash & Climax Cards INSIDE MV_World (so cinescope bars stay pure black!)
    var cards = P.stutter_cards || [];
    for (var ki = 0; ki < cards.length; ki++) {
        var cd = cards[ki];
        if (cd.bg) {
            var cs = MV.solid(world, col(cd.bg), "StutterBG_" + ki);
            MV.span(cs, cd.tIn, cd.tOut);
            MV.tr(cs, "opacity").setValue(cd.bgOpacity !== undefined ? cd.bgOpacity : 78);
        }
        if (cd.showChar) {
            var cft = cd.charSrc === "e01a" ? ftE01a : ftJsna;
            var scChar = addCharLayer(world, cft, {
                name: "StutterChar_" + ki, tIn: cd.tIn, tOut: cd.tOut,
                hRatio: cd.hRatio || 1.42, pos0: cd.charPos || [960, 960], pos1: cd.charPos1 || [960, 930],
                s0: 1.0, s1: 1.04, mode: cd.charMode || "bw_highcon", tint: cd.charTint || null,
                slitH: cd.slitH || 300, opacity: cd.charOpacity || 60
            });
            scChar.parent = masterNull;
        }
        if (cd.text) {
            var ct = MV.text(world, cd.text, {
                font: fEN, size: cd.size || 270, fill: col(cd.fg || "#FFFFFF"),
                tracking: 18, skew: -8, pos: cd.pos || [W / 2, H / 2 + 10], name: "StutterTx_" + ki
            });
            MV.span(ct, cd.tIn, cd.tOut);
            addMaskReveal(world, ct, cd.tIn, cd.tOut, cd.dir || "up", f2s(2), masterNull);
            if (cd.glow) addNeonGlow(ct, 12, 0.7, 44, 0.35, 130);
            ct.parent = masterNull;
        }
    }

    // 1.5 Sleek Foreground Laser Bundles (placed IN FRONT of characters -> true 3D depth sandwich!)
    var lasers = P.lasers || [];
    for (var si = 0; si < lasers.length; si++) {
        addLaserBundle(world, lasers[si]);
    }

    // 1.6 Spatial Impact FX INSIDE MV_World ONLY (so bars & lyrics NEVER invert/glitch/blur!)
    // White-flash/Invert ONLY 2 frames right BEFORE impact (never green, never inverting black bars!)
    var invTimes = P.invert_flashes || [];
    for (var ii = 0; ii < invTimes.length; ii++) {
        var tInv = invTimes[ii];
        var adjInv = MV.adjust(world, "FX_WorldInvert_" + ii, tInv, tInv + f2s(2));
        MV.fx(adjInv, "ADBE Invert");
        var ex = MV.fx(adjInv, "ADBE Exposure2");
        safeSet(ex, "ADBE Exposure2-0003", 0.35);
    }

    // Horizontal Wave Glitch INSIDE MV_World (ends ON the beat so landing frame is 100% sharp!)
    var gMapComp = MV.comp("MV_GlitchMap", W, H, DUR, FPS, [0.5, 0.5, 0.5]);
    var gSol = MV.solid(gMapComp, [0.5, 0.5, 0.5], "GlitchNoise");
    var fn = MV.fx(gSol, "ADBE Fractal Noise");
    safeSet(fn, "ADBE Fractal Noise-0002", 1);
    safeSet(fn, "ADBE Fractal Noise-0004", 260);
    safeSet(fn, "ADBE Fractal Noise-0005", -10);
    safeSet(fn, "ADBE Fractal Noise-0006", 1);
    safeSet(fn, "ADBE Fractal Noise-0009", 0);
    safeSet(fn, "ADBE Fractal Noise-0011", 950);
    safeSet(fn, "ADBE Fractal Noise-0012", 26);
    safeSet(fn, "ADBE Fractal Noise-0015", 1);
    try { MV.expr(MV.findProp(fn, "ADBE Fractal Noise-0023"), "time * 900"); } catch (e) {}

    var gMapLayer = world.layers.add(gMapComp);
    gMapLayer.name = "Glitch_Map_Src";
    gMapLayer.enabled = false;

    var glitchBursts = P.glitch_bursts || [];
    if (glitchBursts.length > 0) {
        var adjGl = MV.adjust(world, "FX_HorizGlitch", 0, DUR);
        var dm = MV.fx(adjGl, "ADBE Displacement Map");
        safeSet(dm, "ADBE Displacement Map-0001", gMapLayer.index);
        safeSet(dm, "ADBE Displacement Map-0002", 5);
        safeSet(dm, "ADBE Displacement Map-0004", 5);
        safeSet(dm, "ADBE Displacement Map-0005", 0);
        safeSet(dm, "ADBE Displacement Map-0007", 1);
        var glKeys = [[0, 0]];
        for (var gi = 0; gi < glitchBursts.length; gi++) {
            var gb = glitchBursts[gi];
            glKeys.push([Math.max(0, gb.t - fd), 0]);
            glKeys.push([gb.t, gb.amp || 170]);
            glKeys.push([gb.t + f2s(gb.frames || 3), 0]);
        }
        safeKeys(dm, "ADBE Displacement Map-0003", glKeys, "hold");
    }

    // Directional Blur INSIDE MV_World (short 4-5f decay starting 2f before beat!)
    var dirBlurs = P.dir_blurs || [];
    if (dirBlurs.length > 0) {
        var adjDb = MV.adjust(world, "FX_DirBlur", 0, DUR);
        var db = MV.fx(adjDb, "ADBE Motion Blur");
        safeSet(db, "ADBE Motion Blur-0001", 90);
        var dbKeys = [[0, 0]];
        for (var di = 0; di < dirBlurs.length; di++) {
            var dbi = dirBlurs[di];
            dbKeys.push([Math.max(0, dbi.t - fd), 0]);
            dbKeys.push([dbi.t, dbi.len || 130]);
            dbKeys.push([dbi.t + f2s(dbi.frames || 5), 0]);
        }
        safeKeys(db, "ADBE Motion Blur-0002", dbKeys, "out");
    }

    // Controlled Lens Flare Sweep INSIDE MV_World (capped at <= 220 so NEVER pure white washout!)
    var flares = P.flare_sweeps || [];
    for (var fi = 0; fi < flares.length; fi++) {
        try {
            var fl = flares[fi];
            var adjFl = MV.adjust(world, "FX_FlareSweep_" + fi, fl.t - f2s(4), fl.t + f2s(8));
            var lf = MV.fx(adjFl, "ADBE Lens Flare");
            safeSet(lf, "ADBE Lens Flare-0003", 3);
            safeKeys(lf, "ADBE Lens Flare-0001", [[fl.t - f2s(4), [-150, H / 2]], [fl.t + f2s(6), [W + 150, H / 2]]], "out");
            safeKeys(lf, "ADBE Lens Flare-0002", [[fl.t - f2s(4), 0], [fl.t, Math.min(220, fl.peak || 185)], [fl.t + f2s(6), 0]], "out");
        } catch (eFl) { mvlog("warn flare " + fi + ": " + String(eFl)); }
    }
    mvlog("MV_World done");

    // ================================================================
    // TIER 2: Master Comp "MV_NEON_C1D_v2"
    //   Bottom: MV_World with Proliferation Tile (WORLD ONLY!) + Subtle Edge RGB Split + Micro Film Grain
    //   Top:    FIXED Pure-Black Cinescope Bars (104px) + ULTRA-CRISP Foreground Lyrics (NO glow blowout, NO tile wrap!)
    var main = MV.comp(P.name || "MV_NEON_C1D_v2", W, H, DUR, FPS, [0, 0, 0]);
    main.motionBlur = true;

    function addWorldCopy(name, channelMode, scalePct) {
        var L = main.layers.add(world);
        L.name = name;
        MV.tr(L, "scale").setValue([scalePct, scalePct]);
        var tiles = P.tile_bursts || [];
        if (tiles.length > 0) {
            var mt = MV.fx(L, "ADBE Tile");
            safeSet(mt, "ADBE Tile-0004", 100);
            safeSet(mt, "ADBE Tile-0005", 100);
            safeSet(mt, "ADBE Tile-0006", 1);
            var twKeys = [[0, 100]], thKeys = [[0, 100]];
            for (var ti = 0; ti < tiles.length; ti++) {
                var tb = tiles[ti];
                twKeys.push([Math.max(0, tb.tIn - fd), 100]);
                thKeys.push([Math.max(0, tb.tIn - fd), 100]);
                twKeys.push([tb.tIn, tb.pct]);
                thKeys.push([tb.tIn, tb.pct]);
                twKeys.push([tb.tOut, 100]);
                thKeys.push([tb.tOut, 100]);
            }
            safeKeys(mt, "ADBE Tile-0002", twKeys, "hold");
            safeKeys(mt, "ADBE Tile-0003", thKeys, "hold");
        }
        if (channelMode !== "all") {
            var sc = MV.fx(L, "ADBE Shift Channels");
            safeSet(sc, "ADBE Shift Channels-0002", channelMode === "R" ? 2 : 10);
            safeSet(sc, "ADBE Shift Channels-0003", channelMode === "G" ? 3 : 10);
            safeSet(sc, "ADBE Shift Channels-0004", channelMode === "B" ? 4 : 10);
            if (channelMode !== "G") L.blendingMode = BlendingMode.ADD;
        }
        return L;
    }

    // World layer with gentle edge-only RGB split (center crystal sharp!)
    addWorldCopy("World_G", "G", 100.0);
    var stR = addWorldCopy("World_R", "R", 100.38);
    var stB = addWorldCopy("World_B", "B", 99.62);
    var rgbKicks = P.rgb_kicks || [];
    if (rgbKicks.length > 0) {
        var rk = [[0, [100.38, 100.38]]], bk = [[0, [99.62, 99.62]]];
        for (var ri = 0; ri < rgbKicks.length; ri++) {
            var rt = rgbKicks[ri];
            rk.push([Math.max(0, rt - fd), [100.38, 100.38]]);
            rk.push([rt, [101.4, 101.4]]);
            rk.push([rt + f2s(4), [100.38, 100.38]]);
            bk.push([Math.max(0, rt - fd), [99.62, 99.62]]);
            bk.push([rt, [98.6, 98.6]]);
            bk.push([rt + f2s(4), [99.62, 99.62]]);
        }
        MV.keys(MV.tr(stR, "scale"), dedupeKeys(rk), "out");
        MV.keys(MV.tr(stB, "scale"), dedupeKeys(bk), "out");
    }

    // Subtle film grain on world ONLY (no glow on top of lyrics!)
    var worldGrain = MV.adjust(main, "World_Grain", 0, DUR);
    var mNo = MV.fx(worldGrain, "ADBE Noise2");
    safeSet(mNo, "ADBE Noise2-0001", 2.4);
    safeSet(mNo, "ADBE Noise2-0002", 0);

    // ---- FIXED Pure-Black Cinescope Bars (ALWAYS black, ALWAYS 1x, NEVER tiled/inverted!)
    var barH = 104;
    var barTop = MV.shape(main, "rect", [W + 40, barH], { fill: [0, 0, 0], pos: [W / 2, barH / 2], name: "Cinescope_Top" });
    var barBot = MV.shape(main, "rect", [W + 40, barH], { fill: [0, 0, 0], pos: [W / 2, H - barH / 2], name: "Cinescope_Bot" });
    MV.span(barTop, 0, DUR);
    MV.span(barBot, 0, DUR);

    // ---- ULTRA-CRISP Foreground Lyrics (above world & bars! Zero glow blowout, zero black outline, 1 place per line!)
    var lyrItems = P.lyrics || [];
    for (var li = 0; li < lyrItems.length; li++) {
        var ly = lyrItems[li];
        if (ly.scrim) {
            addSoftScrim(main, ly.pos || [W / 2, H / 2], ly.scrimSize || [920, 180], ly.tIn, ly.tOut, ly.scrimOpacity || 74);
        }
        var lt = MV.text(main, ly.text, {
            font: ly.lang === "en" ? fEN : fJP,
            size: ly.size || 74,
            fill: col(ly.color || "#FFFFFF"),
            stroke: null,
            tracking: ly.tracking !== undefined ? ly.tracking : 32,
            hscale: ly.hscale || 1.0,
            skew: ly.skew || 0,
            pos: ly.pos || [W / 2, H - barH / 2 + 4],
            name: "LYR_" + li
        });
        MV.span(lt, ly.tIn, ly.tOut);
        addMaskReveal(main, lt, ly.tIn, ly.tOut, ly.dir || "up", f2s(ly.snapFrames || 3), null);
        // NO heavy glow on foreground lyrics! Only optional tiny crisp accent glow if explicitly requested for giant EN
        if (ly.softGlow) addNeonGlow(lt, 8, 0.28, 0, 0, 180);
    }
    mvlog("master comp v2 done");

    if (ftAudio) {
        var al = main.layers.add(ftAudio);
        al.name = "Audio_Ref";
        al.startTime = -(P.audio_offset || 0);
        MV.span(al, 0, DUR);
    }

    var stills = [];
    for (var sti = 0; sti < (P.stills || []).length; sti++) {
        var stt = P.stills[sti];
        var snm = "still_" + ("0000" + Math.round(stt * 100)).slice(-5) + ".png";
        stills.push(MV.still(main, stt, out(snm)));
    }
    var renderOut = null;
    if (P.render) {
        renderOut = MV.addRender(main, out((P.name || "MV_NEON_C1D_v2") + ".mp4"), P.render).file;
    }
    var aep = MV.save(out((P.name || "MV_NEON_C1D_v2") + ".aep"));
    MVJOB.result = { aep: aep, comp: main.name, render: renderOut, stills: stills, fJP: fJP, fEN: fEN };
})();
