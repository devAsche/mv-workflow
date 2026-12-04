// build_neon_full.jsx - Full-Length (3m56s) Commercial MV Engine for After Effects 25.6+
// Data-driven (lyrics-free in git!): reads cue score from P.cues_file + native Illustrator 2027 .ai vector files.
// Key craft upgrades:
//   1. Zero visual sync lag: transition blurs peak 1f BEFORE vocal hit & clear at +1f; hard-hit lyrics land sharp at Frame-0!
//   2. 10 pro kinetic typography styles (Track-Matte Razor Mask Reveals, Optical Rack-Focus Blur, 5-Row Wireframe Cascades,
//      Word-Meaning 4f Mosaic Shatter, Clockwork Micro-Ticks, Long-Tone Vocal Shiver) — ZERO cheap Z-zoom slams!
//   3. Artist's Pure Jacket Background (jacket_bg_pure.png) in 5 cinematographic modes (2.5D depth parallax, full-moon sky pan,
//      rain-slicked neon corridor, monochrome halftone print, Crimson/Cobalt Rap color triad!).
//   4. Living organic breathing micro-motion (wiggle + subtle tilt) on EVERY portrait & background + playful +-2..4f staggered timing!
//   5. Dedicated Master Long-Tone Analog Grit (Noise2 grain + Turbulent Displace shiver) swelling on belted sustains!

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
    function out(n) { return ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\outbox\\files\\neon_full") + "\\" + n; }
    if (typeof MV.STILL_MODE !== "undefined") MV.STILL_MODE = "queue";

    var cuesFile = new File(P.cues_file || "C:/AI model/autopilot/work/mv/neon/full_mv_cues.json");
    if (!cuesFile.exists) throw new Error("Cues JSON not found: " + cuesFile.fsName);
    cuesFile.encoding = "UTF-8"; cuesFile.open("r");
    var rawCues = cuesFile.read(); cuesFile.close();
    if (rawCues.charCodeAt(0) === 0xFEFF) rawCues = rawCues.slice(1);
    var SCORE = eval("(" + rawCues + ")");

    var W = P.width || 1920, H = P.height || 1080, FPS = P.fps || SCORE.fps || 30;
    var DUR = P.duration || SCORE.duration || 236.37;
    var OUT_NAME   = P.name || "MV_NEON_FULL";
    var AI_DIR     = P.ai_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_full_ai";
    var FILTER_DIR = P.filter_dir || "C:/AI model/autopilot/work/mv/neon/sakugi_v5";
    var LL_DIR     = P.light_leaks_dir || "C:/AI model/autopilot/work/mv/neon/light_leaks/Clipabay Free Light Leaks";

    // Assets
    var ftAudio    = MV.importFile(P.audio || "C:/AI model/autopilot/work/mv/neon/NEON_ADDICTION.wav");
    var ftJacketBG = MV.importFile(P.jacket_bg || "C:/AI model/autopilot/work/mv/neon/jacket_bg_pure.png");
    var ftAlley    = MV.importFile(P.alley || "C:/AI model/autopilot/outbox/files/20261204-0250-neon-alley-c1d/alley_c1d.mp4");
    var ftJsna     = MV.importFile(P.jsna  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-jsna/neon_jsna_rgba_00001_.png");
    var ftE04a     = MV.importFile(P.e04a  || "C:/AI model/autopilot/outbox/files/20261204-0238-neon-ben3-e04a/neon_e04a_rgba_00001_.png");
    var ftE04Full  = MV.importFile(P.e04f  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e04a/neon_e04a_00001_.png");
    var ftE01a     = MV.importFile(P.e01a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e01a/neon_e01a_00001_.png");
    var ftE03a     = MV.importFile(P.e03a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e03a/neon_e03a_00001_.png");
    var ftE07a     = MV.importFile(P.e07a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e07a/neon_e07a_00001_.png");
    var ftE12a     = MV.importFile(P.e12a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e12a/neon_e12a_00001_.png");
    var ftE16a     = MV.importFile(P.e16a  || "C:/AI model/autopilot/outbox/files/20261204-0105-neon-e16a/neon_e16a_00001_.png");

    var ftHalftone = MV.importFile(FILTER_DIR + "/filter_halftone_dots.png");
    var ftCRT      = MV.importFile(FILTER_DIR + "/filter_crt_scanlines.png");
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

    var C_OBS = MV.hex("#050509");
    var C_WHT = MV.hex("#F2F1EE");
    var C_RED = MV.hex("#D90F3A");
    var C_BLU = MV.hex("#0044EA");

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

    // Organic Living Micro-Motion (NO frozen dead stills!)
    function addLivingFloat(L, freqPos, ampPos, freqRot, ampRot) {
        MV.expr(MV.tr(L, "position"), "value + (wiggle(" + (freqPos || 0.8) + ", " + (ampPos || 7) + ") - value);");
        if (ampRot && ampRot > 0) {
            var rp = L.threeDLayer ? L.property("ADBE Transform Group").property("ADBE Rotate Z") : MV.tr(L, "rotation");
            MV.expr(rp, "value + Math.sin(time * " + (freqRot || 1.35) + " + index) * " + ampRot + ";");
        }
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
            L.outPoint = Math.min(DUR, snapF(cur + seg + 0.04));
            L.blendingMode = BlendingMode.SCREEN;
            var s = Math.max(W / ft.width, H / ft.height) * 108;
            MV.tr(L, "scale").setValue([flipX ? -s : s, s]);
            MV.tr(L, "position").setValue([W / 2, H / 2]);
            MV.tr(L, "opacity").setValue(opacity || 52);
            cur += seg;
        }
    }

    // =================================================================
    // COMP 1: MV_World (Artist's Jacket BG in 5 Modes + Off-White Paper + Halftone Alleys + Rooftop + Obsidian + Real Light Leaks!)
    // =================================================================
    var compWorld = MV.comp("MV_World", W, H, DUR, FPS, C_OBS);
    MV.solid(compWorld, C_OBS, "Base_Obsidian");

    // Artist's Pure Jacket Background Plate Helper (5 curated modes + living slow breathing pan!)
    function addJacketWorld(tIn, tOut, mode, o) {
        o = o || {};
        var L = compWorld.layers.add(ftJacketBG);
        L.name = "JacketBG_" + mode + "_" + Math.round(tIn);
        L.inPoint = Math.max(0, snapF(tIn));
        L.outPoint = Math.min(DUR, snapF(tOut));

        var sBase = (W / ftJacketBG.width) * (o.scaleMult || 1.15) * 100;
        MV.tr(L, "scale").setValue([o.flipX ? -sBase : sBase, sBase]);

        // Mode-specific framing of the 1024x1024 artist jacket plate:
        // "moon" = upper-right glowing full moon & clouds; "alley" = center wet neon corridor; "floor" = lower wet reflections
        var p0 = o.p0 || [W / 2, H / 2];
        var p1 = o.p1 || [W / 2, H / 2 - 40];
        if (mode === "moon") {
            sBase = (W / ftJacketBG.width) * 1.24 * 100;
            MV.tr(L, "scale").setValue([sBase, sBase]);
            p0 = o.p0 || [W / 2 - 65, H / 2 + 440];
            p1 = o.p1 || [W / 2 - 110, H / 2 + 490];
        } else if (mode === "alley") {
            sBase = (W / ftJacketBG.width) * 1.12 * 100;
            MV.tr(L, "scale").setValue([o.flipX ? -sBase : sBase, sBase]);
            p0 = o.p0 || [W / 2, H / 2 + 40];
            p1 = o.p1 || [W / 2, H / 2 - 55];
        } else if (mode === "drop_down") {
            // Vertical plunge downward for Pre-Chorus 2 vertical drop!
            sBase = (W / ftJacketBG.width) * 1.22 * 100;
            MV.tr(L, "scale").setValue([sBase, sBase]);
            p0 = [W / 2, H / 2 + 390];
            p1 = [W / 2, H / 2 - 320];
        }
        safeKeys(MV.tr(L, "position"), [[L.inPoint, p0], [L.outPoint, p1]], "linear");
        addLivingFloat(L, 0.50, 10, 0.8, 0.45);

        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        else MV.tr(L, "opacity").setValue(mode === "moon" ? 78 : 56);

        if (o.fadeIn) {
            safeKeys(MV.tr(L, "opacity"), [[L.inPoint, 0], [L.inPoint + o.fadeIn, o.opacity || 78]], "out");
        }
        if (o.fadeOut) {
            safeKeys(MV.tr(L, "opacity"), [[L.outPoint - o.fadeOut, o.opacity || 78], [L.outPoint, 0]], "out");
        }
        if (o.blur) {
            MV.fx(L, "ADBE Gaussian Blur 2", {"ADBE Gaussian Blur 2-0001": o.blur, "ADBE Gaussian Blur 2-0003": 1});
        }
        if (mode === "red") {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0D0206"), "ADBE Tint-0002": C_RED, "ADBE Tint-0003": 92});
            MV.tr(L, "opacity").setValue(o.opacity || 86);
        } else if (mode === "blue") {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#020612"), "ADBE Tint-0002": C_BLU, "ADBE Tint-0003": 92});
            MV.tr(L, "opacity").setValue(o.opacity || 86);
        } else if (mode === "halftone") {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#05050A"), "ADBE Tint-0002": MV.hex("#DFDCEB"), "ADBE Tint-0003": 98});
            MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 10, "ADBE Brightness & Contrast 2-0002": 58});
            MV.tr(L, "opacity").setValue(o.opacity || 68);
            var ht = compWorld.layers.add(ftHalftone);
            MV.span(ht, tIn, tOut);
            ht.blendingMode = BlendingMode.MULTIPLY;
            MV.tr(ht, "opacity").setValue(90);
        }
        return L;
    }

    function addOffWhitePaper(tIn, tOut) {
        var bg = MV.solid(compWorld, C_WHT, "OffWhite_" + Math.round(tIn * 10));
        MV.span(bg, tIn, tOut);
        var ht = compWorld.layers.add(ftHalftone);
        MV.span(ht, tIn, tOut);
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(13);
    }

    function addHalftoneFootage(ft, tIn, tOut, withHud, bgOp, isVideo) {
        var L = compWorld.layers.add(ft);
        L.name = "HT_BG_" + Math.round(tIn * 10);
        if (isVideo) { L.audioEnabled = false; L.startTime = tIn - ((tIn % 30) * 0.5); }
        L.inPoint = snapF(tIn); L.outPoint = Math.min(DUR, snapF(tOut));
        var s = Math.max(W / ft.width, H / ft.height) * 108;
        MV.tr(L, "scale").setValue([s, s]);
        MV.tr(L, "position").setValue([W / 2, H / 2]);
        if (!isVideo) {
            safeKeys(MV.tr(L, "scale"), [[L.inPoint, [s, s]], [L.outPoint, [s * 1.08, s * 1.08]]], "linear");
            addLivingFloat(L, 0.65, 9, 0.9, 0.5);
        }
        MV.tr(L, "opacity").setValue(bgOp || 68);
        MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#040408"), "ADBE Tint-0002": MV.hex("#DFDCEB"), "ADBE Tint-0003": 98});
        MV.fx(L, "ADBE Brightness & Contrast 2", {"ADBE Brightness & Contrast 2-0001": 14, "ADBE Brightness & Contrast 2-0002": 62});
        var ht = compWorld.layers.add(ftHalftone);
        MV.span(ht, tIn, tOut);
        ht.blendingMode = BlendingMode.MULTIPLY;
        MV.tr(ht, "opacity").setValue(92);
        if (withHud) {
            var hd = compWorld.layers.add(ftHud);
            MV.span(hd, tIn, tOut);
            MV.tr(hd, "opacity").setValue(76);
        }
    }

    function addMoodySceneBG(ft, tIn, tOut, op, blur, p0, p1) {
        var L = compWorld.layers.add(ft);
        L.name = "SceneBG_" + Math.round(tIn);
        L.inPoint = snapF(tIn); L.outPoint = Math.min(DUR, snapF(tOut));
        var s = Math.max(W / ft.width, H / ft.height) * 110;
        MV.tr(L, "scale").setValue([s, s]);
        safeKeys(MV.tr(L, "position"), [[L.inPoint, p0 || [W / 2, H / 2 + 15]], [L.outPoint, p1 || [W / 2, H / 2 - 20]]], "linear");
        addLivingFloat(L, 0.55, 10, 0.85, 0.5);
        MV.tr(L, "opacity").setValue(op || 54);
        if (blur) MV.fx(L, "ADBE Gaussian Blur 2", {"ADBE Gaussian Blur 2-0001": blur, "ADBE Gaussian Blur 2-0003": 1});
        return L;
    }

    // --- 36 CURATED VISUAL WORLD SPANS ACROSS THE FULL 3m56s SONG ---
    // 1. INTRO (0..22.8s): Artist's Moonlit Jacket Sky -> Lights OFF obsidian snap -> Neon Alley reveal!
    addJacketWorld(0.00,  9.24, "moon",   {opacity: 76, blur: 4, fadeIn: 2.2});
    // 9.24..10.68: dark beat -> pure pitch obsidian!
    addJacketWorld(10.68, 16.10, "alley", {opacity: 44, blur: 8});
    addJacketWorld(16.10, 22.80, "alley", {opacity: 62, blur: 4});

    // 2. VERSE 1 (22.8..38.84s): Boot splash puddle -> Jacket Alley -> Crimson Laser Jacket -> Darkened Crosswalk!
    addMoodySceneBG(ftE03a, 22.80, 27.18, 48, 3);
    addJacketWorld(27.18, 31.06, "alley",    {opacity: 46, blur: 6, flipX: true});
    addJacketWorld(31.06, 32.66, "red",      {opacity: 82, blur: 2}); // crimson laser beat
    addHalftoneFootage(ftE16a, 32.66, 34.84, false, 62, false);
    addJacketWorld(34.84, 36.84, "moon",     {opacity: 52, blur: 8});
    addJacketWorld(36.84, 38.84, "alley",    {opacity: 56, blur: 6});

    // 3. PRE-CHORUS 1 (38.84..52.08s): Obsidian ticks -> Halftone Jacket -> Long-tone obsidian teal glow!
    addJacketWorld(45.84, 49.14, "halftone", {opacity: 68});
    addJacketWorld(49.14, 52.08, "moon",     {opacity: 42, blur: 10});

    // 4. CHORUS 1 (52.08..68.24s): Obsidian -> 2.5D Living Jacket behind portrait -> Halftone Alley -> Off-White -> Living Mono!
    addJacketWorld(54.10, 56.04, "alley",    {opacity: 52, blur: 9}); // 2.5D depth behind jsna portrait!
    addHalftoneFootage(ftAlley, 56.04, 58.74, true, 72, true);
    addOffWhitePaper(60.54, 61.48);
    addJacketWorld(65.82, 68.24, "moon",     {opacity: 44, blur: 10});

    // 5. DROP 1 & 2 (68.24..82.72s): High-Dopamine State-Morphing Relay + 2.5D Finale!
    addOffWhitePaper(68.70, 69.14);
    addHalftoneFootage(ftAlley, 69.14, 70.95, false, 60, true);
    addHalftoneFootage(ftAlley, 71.86, 72.74, false, 66, true);
    addOffWhitePaper(72.74, 73.58);
    addOffWhitePaper(76.02, 76.46);
    addHalftoneFootage(ftE16a, 76.46, 77.86, false, 62, false);
    // 77.86..78.34: PURE OBSIDIAN SILENCE BREATH!
    addOffWhitePaper(78.80, 79.26);
    addHalftoneFootage(ftAlley, 79.26, 79.72, false, 70, true);
    addOffWhitePaper(80.18, 80.86);
    addJacketWorld(82.20, 82.72, "alley",    {opacity: 54, blur: 6});

    // 6. VERSE 2 (82.72..97.48s): Editorial Off-White Shift -> Sultry e07a -> Deep Jacket Alley!
    addOffWhitePaper(82.72, 86.38);
    addJacketWorld(86.38, 90.04, "alley",    {opacity: 42, blur: 8});
    addMoodySceneBG(ftE16a, 90.04, 93.54, 42, 6);
    addJacketWorld(93.54, 97.48, "alley",    {opacity: 48, blur: 6, flipX: true});

    // 7. RAP SHOWSTOPPER (97.48..112.28s): Shutter Flash -> Scissor Cut -> BLACK/RED/BLUE Triad -> Off-White Mood -> Halftone Birdseye -> 2.5D Jacket!
    addOffWhitePaper(97.90, 98.24); // Camera FLASH white shock!
    addHalftoneFootage(ftE16a, 98.24, 99.32, true, 66, false);
    // 100.98..101.18: Pure Black (black beat)
    addJacketWorld(101.18, 101.42, "red",    {opacity: 95, blur: 0}); // red beat
    addJacketWorld(101.42, 101.94, "blue",   {opacity: 95, blur: 0}); // blue beat
    addOffWhitePaper(101.94, 102.80); // mood flip
    addJacketWorld(102.80, 104.64, "alley",  {opacity: 48, blur: 6});
    addHalftoneFootage(ftE16a, 104.64, 108.06, false, 64, false);
    addJacketWorld(109.92, 112.28, "alley",  {opacity: 58, blur: 7}); // 2.5D behind hero portrait!

    // 8. PRE-CHORUS 2 (112.28..125.86s): Halftone Jacket -> Vertical Drop Plunge on Pre-Chorus 2 climax!
    addJacketWorld(112.28, 119.48, "halftone", {opacity: 60});
    addJacketWorld(122.40, 125.86, "drop_down",{opacity: 58, blur: 5}); // Camera plunges down the jacket alley!

    // 9. CHORUS 2 (125.86..146.48s): Escalated Inverted Palette + 2.5D Moonlit Jacket + Off-White 邪魔させない!
    addJacketWorld(125.86, 129.20, "alley",  {opacity: 56, blur: 7, flipX: true});
    addHalftoneFootage(ftE16a, 129.20, 131.78, true, 70, false);
    addOffWhitePaper(133.14, 134.58);
    addOffWhitePaper(136.34, 139.28); // Off-White Ink Portrait + Black Mask-Reveal
    addJacketWorld(139.28, 143.90, "moon",   {opacity: 50, blur: 7});

    // 10. DANCE BREAK (146.48..162.82s): Boot Splash -> Off-White DROP! -> Rapid Graphic Overdrive!
    addMoodySceneBG(ftE03a, 146.48, 147.24, 72, 0);
    addOffWhitePaper(147.24, 148.44);
    addJacketWorld(148.44, 151.44, "alley",  {opacity: 50, blur: 8});
    addHalftoneFootage(ftAlley, 151.44, 155.06, false, 66, true);
    addJacketWorld(155.06, 157.22, "blue",   {opacity: 68, blur: 4});
    addJacketWorld(157.22, 162.82, "alley",  {opacity: 44, blur: 10});

    // 11. BRIDGE — EMOTIONAL MOONLIT SANCTUARY (162.82..191.32s): Rooftop Girl e12a -> Artist's Full Moon Sky Pan!
    addMoodySceneBG(ftE12a, 162.82, 169.46, 66, 2, [W / 2, H / 2 + 25], [W / 2, H / 2 - 20]);
    addJacketWorld(169.46, 176.96, "moon",   {opacity: 72, blur: 3});
    addJacketWorld(176.96, 183.90, "alley",  {opacity: 44, blur: 10});
    addJacketWorld(183.90, 191.32, "moon",   {opacity: 76, blur: 2});

    // 12. FINAL CHORUS & OUTRO (191.32..236.37s): All-Out 2.5D Living Jacket Climax -> Full-Circle Moonlit Fade!
    addJacketWorld(191.32, 194.78, "alley",  {opacity: 62, blur: 6});
    addJacketWorld(194.78, 197.92, "halftone",{opacity: 72});
    addOffWhitePaper(198.84, 200.14);
    addJacketWorld(200.14, 202.04, "alley",  {opacity: 62, blur: 5, flipX: true});
    addOffWhitePaper(202.04, 205.06); // Final Chorus off-white beat Off-White Ink Portrait!
    addJacketWorld(205.06, 209.52, "moon",   {opacity: 58, blur: 6});
    addOffWhitePaper(213.40, 215.18);
    addHalftoneFootage(ftAlley, 215.56, 217.75, false, 68, true);
    addJacketWorld(219.20, 221.98, "alley",  {opacity: 66, blur: 5}); // Grand Finale 2.5D Living Jacket!
    // 221.98..224.48: dark beat pure obsidian!
    addJacketWorld(224.48, 236.37, "moon",   {opacity: 74, blur: 3, fadeOut: 2.8}); // Full Circle Moonlit Fade!

    // Curated Real Photographic Optical Light Leaks across dark/moody spans (ZERO on Off-White or silence breaths!)
    var leakPlan = [
        [ftLL_Teal,  0.00,  9.20, 44, false],
        [ftLL_Vio,  10.68, 18.40, 50, true],
        [ftLL_Mag,  27.18, 31.06, 46, false],
        [ftLL_Vio,  38.84, 45.84, 48, false],
        [ftLL_Teal, 49.14, 52.08, 52, true],
        [ftLL_Vio,  52.08, 54.10, 54, false],
        [ftLL_Mag,  54.10, 56.04, 50, false],
        [ftLL_Rose, 61.48, 63.30, 62, true],
        [ftLL_Teal, 63.30, 65.82, 44, false],
        [ftLL_Vio,  65.82, 68.24, 46, false],
        [ftLL_Dbl,  68.24, 68.70, 70, false],
        [ftLL_Vio,  73.58, 75.56, 56, false],
        [ftLL_Mag,  75.56, 76.02, 68, true],
        [ftLL_Dbl,  79.72, 80.18, 70, false],
        [ftLL_Vio,  80.86, 82.20, 46, false],
        [ftLL_Rose, 86.38, 90.04, 52, false],
        [ftLL_Teal, 93.54, 97.48, 46, true],
        [ftLL_Mag, 108.06,112.28, 56, false],
        [ftLL_Vio, 119.48,125.86, 54, true],
        [ftLL_Rose,134.58,136.34, 60, false],
        [ftLL_Dbl, 148.44,151.44, 64, false],
        [ftLL_Rose,169.46,176.96, 52, false], // Bridge emotional rose bloom!
        [ftLL_Vio, 176.96,191.32, 50, true],
        [ftLL_Mag, 191.32,194.78, 56, false],
        [ftLL_Dbl, 209.52,213.40, 66, false],
        [ftLL_Rose,219.20,221.98, 64, false],
        [ftLL_Teal,224.48,236.00, 44, true],
    ];
    for (var li = 0; li < leakPlan.length; li++) {
        var lp = leakPlan[li];
        addLightLeak(compWorld, lp[0], lp[1], lp[2], lp[3], lp[4], "LL_" + li);
    }

    // High-speed Flash Pass optical sweeps on major section pivots
    var passHits = [16.05, 38.78, 52.04, 60.48, 68.18, 75.50, 82.66, 97.42, 112.22, 125.80, 146.42, 191.26, 209.46, 219.14];
    for (var pi = 0; pi < passHits.length; pi++) {
        addLightLeak(compWorld, ftLL_Flash, passHits[pi], passHits[pi] + 0.48, 76, (pi % 2 === 1), "LL_Pass_" + pi);
    }

    // Subtle film grain over world
    var grainL = MV.solid(compWorld, [1, 1, 1], "World_FilmGrain");
    grainL.adjustmentLayer = true;
    MV.fx(grainL, "ADBE Noise2", {"ADBE Noise2-0001": 2.4, "ADBE Noise2-0002": 0});

    // Crisp 2-frame white flash on Dark <-> Off-White inversions + literal Rap shutter flashes!
    var flashTimes = [60.54, 68.70, 72.74, 76.02, 78.80, 80.18, 82.72, 97.48, 97.64, 97.90, 101.94, 133.14, 136.34, 147.24, 198.84, 202.04, 213.40];
    var flashL = MV.solid(compWorld, [1, 1, 1], "World_Flash");
    flashL.blendingMode = BlendingMode.ADD;
    var fKeys = [[0, 0]];
    for (var fi = 0; fi < flashTimes.length; fi++) {
        var ftm = snapF(flashTimes[fi]);
        var peakOp = (ftm >= 97.4 && ftm <= 98.0) ? 95 : 58; // Full camera shutter on shutter triad!
        fKeys.push([ftm - 1 / FPS, 0]);
        fKeys.push([ftm, peakOp]);
        fKeys.push([ftm + 2 / FPS, 0]);
    }
    safeKeys(MV.tr(flashL, "opacity"), fKeys, "linear");


    // =================================================================
    // COMP 2: MV_Kinetic3D (Living Camera + 2.5D Portraits + All 187 Native Illustrator .ai Vector Cues!)
    // =================================================================
    var compK = MV.comp("MV_Kinetic3D", W, H, DUR, FPS, [0, 0, 0]);
    compK.motionBlur = true;
    compK.shutterAngle = 100;
    compK.shutterPhase = -50;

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

    // Subtle organic handheld breathing on camera position (NEVER robotic freeze!)
    MV.expr(MV.tr(camPos, "position"), "value + (wiggle(0.75, 5.5) - value);");

    // Ultra-selective real sub-bass kick punches ONLY on peak climaxes from SCORE.peak_kicks
    var zKeys = [[0.00, 1777.78]];
    var pkList = SCORE.peak_kicks || [];
    for (var ki = 0; ki < pkList.length; ki++) {
        var kt = snapF(pkList[ki][0]), kamp = pkList[ki][1];
        zKeys.push([kt - 1 / FPS, 1777.78]);
        zKeys.push([kt,           1777.78 + kamp]);
        zKeys.push([kt + 4 / FPS, 1777.78]);
    }
    zKeys.push([DUR, 1777.78]);
    safeKeys(camZoom, zKeys, "out");

    // Composed multi-section cinema camera choreography + three distinct 90° camera whips (-90° C1, +90° C2, -90° FC!)
    safeKeys(MV.tr(camPos, "position"), [
        [0.00,   [960, 540,  -90]], [22.70,  [960, 540,   40]],
        [22.80,  [945, 540,  -30]], [38.80,  [975, 540,   45]],
        [38.84,  [960, 540,  -50]], [52.04,  [960, 540,   70]],
        [52.08,  [960, 540,  -80]], [56.00,  [960, 540,   40]],
        [56.04,  [960, 540,  -35]], [57.10,  [960, 540,   10]], [57.24, [960, 540, 110]], [58.72, [960, 540, 150]],
        [58.74,  [960, 540,  -20]], [68.20,  [960, 540,   50]],
        [68.24,  [960, 540,  -70]], [77.84,  [960, 540,   80]],
        [77.86,  [960, 540,  -15]], [78.32,  [960, 540,    5]], // Calm silence breath!
        [78.34,  [960, 540,  -90]], [82.70,  [960, 540,   60]],
        [82.72,  [975, 540,  -30]], [97.44,  [945, 540,   40]],
        [97.48,  [960, 540,  -75]], [112.24, [960, 540,   75]],
        [112.28, [960, 540,  -40]], [125.82, [960, 540,   85]],
        [125.86, [960, 540,  -70]], [129.18, [960, 540,   40]],
        [129.20, [960, 540,  -35]], [130.32, [960, 540,   10]], [130.46, [960, 540, 110]], [131.76, [960, 540, 150]],
        [131.78, [960, 540,  -20]], [146.44, [960, 540,   50]],
        [146.48, [960, 540,  -95]], [162.80, [960, 540,   75]],
        [162.82, [960, 545,  -80]], [191.28, [960, 530,   55]], // Slow breathing Bridge!
        [191.32, [960, 540,  -90]], [194.76, [960, 540,   40]],
        [194.78, [960, 540,  -35]], [195.90, [960, 540,   10]], [196.04, [960, 540, 115]], [197.90, [960, 540, 155]],
        [197.92, [960, 540,  -30]], [221.00, [960, 540,   90]],
        [221.04, [960, 540,  -40]], [236.37, [960, 540,  -120]] // Gentle slow pull-out in Outro!
    ], "out");

    // Use LINEAR interpolation on camRot with 3-point whip ramps -> ZERO Bezier overshoot on level 0-deg spans!
    safeKeys(camRot.property("ADBE Transform Group").property("ADBE Rotate Z"), [
        [0.00,   0],
        // Chorus 1: -90° whip
        [57.10,  0], [57.16, -68], [57.24, -90], [58.70, -90], [58.74, 0],
        // Drop 2 5x HIGHER tension micro-tilts
        [78.30,  0], [78.34, -3], [78.80, 3.5], [79.26, -4], [79.72, 2.5], [80.18, 0],
        // Rap playful micro-tilts
        [100.94, 0], [100.98, -2.5], [101.18, 2.5], [101.42, -2.5], [101.94, 0],
        // Chorus 2: +90° OPPOSITE whip!
        [130.32, 0], [130.38, 68], [130.46, 90], [131.74, 90], [131.78, 0],
        // Final Chorus: -90° whip
        [195.90, 0], [195.96, -68], [196.04, -90], [197.88, -90], [197.92, 0],
        [236.37, 0]
    ], "linear");

    // --- LIVING PORTRAITS & VIGNETTES (Staggered +-2..3f Playful Timing + Organic Breathing Float!) ---
    function addLivingPortrait(ft, o) {
        // Staggered anticipation (-2f) so portrait & text breathe asynchronously!
        var t0 = Math.max(0, snapF(o.tIn + (o.stagger || -2 / FPS)));
        var tOut = Math.min(DUR, snapF(o.tOut));
        var s = (H * (o.hRatio || 3.0) / ft.height) * 100;
        var sx = o.flipX ? -s : s;

        if (o.ghostCol) {
            // Contour ghost trails +3 frames behind portrait entry (playful follow-through!)
            var G = compK.layers.add(ft);
            G.name = (o.name || "P") + "_Ghost";
            G.inPoint = Math.min(tOut - 2 / FPS, t0 + 3 / FPS); G.outPoint = tOut;
            G.threeDLayer = true; G.motionBlur = true;
            G.blendingMode = BlendingMode.SCREEN;
            MV.tr(G, "scale").setValue([sx, s, 100]);
            var gx = o.flipX ? -32 : 32;
            safeKeys(MV.tr(G, "position"), [
                [G.inPoint, [o.pos0[0] + gx * 2, o.pos0[1], o.pos0[2] + 35]],
                [G.inPoint + 5 / FPS, [o.pos1[0] + gx, o.pos1[1], o.pos1[2] + 35]],
                [tOut, [(o.pos2 || o.pos1)[0] + gx * 0.6, (o.pos2 || o.pos1)[1], (o.pos2 || o.pos1)[2] + 35]]
            ], "out");
            addLivingFloat(G, 0.90, 9, 1.3, 0.55);
            MV.fx(G, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(G, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.ghostCol), "ADBE Tint-0003": 100});
            safeKeys(MV.tr(G, "opacity"), [[G.inPoint, 68], [G.inPoint + 6 / FPS, 36], [tOut, 22]], "out");
        }

        var L = compK.layers.add(ft);
        L.name = o.name || "Portrait";
        L.inPoint = t0; L.outPoint = tOut;
        L.threeDLayer = true; L.motionBlur = true;
        MV.tr(L, "scale").setValue([sx, s, 100]);
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t0 + 5 / FPS, o.pos1], [tOut, o.pos2 || o.pos1]], "out");
        addLivingFloat(L, 0.85, 7, 1.35, 0.60); // Organic living breath!
        if (o.opacity !== undefined) MV.tr(L, "opacity").setValue(o.opacity);
        if (o.monoAmt) {
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#06070D"), "ADBE Tint-0002": MV.hex("#E4ECFA"), "ADBE Tint-0003": o.monoAmt});
        }
        if (o.frontLeak) {
            var FL = compK.layers.add(o.frontLeak);
            FL.name = (o.name || "P") + "_LightWrap";
            FL.audioEnabled = false; FL.startTime = t0; FL.inPoint = t0; FL.outPoint = tOut;
            FL.blendingMode = BlendingMode.SCREEN;
            var flS = Math.max(W / o.frontLeak.width, H / o.frontLeak.height) * 108;
            MV.tr(FL, "scale").setValue([flS, flS]);
            MV.tr(FL, "position").setValue([W / 2, H / 2]);
            MV.tr(FL, "opacity").setValue(o.frontLeakOp || 24);
        }
        return L;
    }

    function addLineArtPortrait(ft, o) {
        var t0 = Math.max(0, snapF(o.tIn)), tOut = Math.min(DUR, snapF(o.tOut));
        var L = compK.layers.add(ft);
        L.name = o.name || "LineArt";
        L.inPoint = t0; L.outPoint = tOut;
        L.threeDLayer = true; L.motionBlur = true;
        var s = (H * (o.hRatio || 3.25) / ft.height) * 100;
        MV.tr(L, "scale").setValue([o.flipX ? -s : s, s, 100]);
        safeKeys(MV.tr(L, "position"), [[t0, o.pos0], [t0 + 4 / FPS, o.pos1 || o.pos0], [tOut, o.pos2 || o.pos1 || o.pos0]], "out");
        addLivingFloat(L, 0.95, 8, 1.4, 0.55);
        if (o.mode === "ink") {
            L.blendingMode = BlendingMode.MULTIPLY;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 0, "ADBE Find Edges-0002": 0.0});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#0A0A0E"), "ADBE Tint-0002": MV.hex("#FFFFFF"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 30);
        } else {
            L.blendingMode = BlendingMode.SCREEN;
            MV.fx(L, "ADBE Find Edges", {"ADBE Find Edges-0001": 1, "ADBE Find Edges-0002": 0.08});
            MV.fx(L, "ADBE Tint", {"ADBE Tint-0001": MV.hex("#000000"), "ADBE Tint-0002": MV.hex(o.color || "#FF1E78"), "ADBE Tint-0003": 100});
            MV.tr(L, "opacity").setValue(o.opacity || 78);
        }
        return L;
    }

    function addEyeSlit(tIn, tOut, slitH) {
        var eye = compK.layers.add(ftE01a);
        eye.name = "EyeSlit_" + Math.round(tIn);
        eye.inPoint = snapF(tIn); eye.outPoint = snapF(tOut);
        eye.threeDLayer = true; eye.motionBlur = true;
        var sE = (W * 1.06 / ftE01a.width) * 100;
        MV.tr(eye, "scale").setValue([sE, sE, 100]);
        safeKeys(MV.tr(eye, "position"), [[eye.inPoint, [960, 540, 40]], [eye.outPoint, [960, 540, -45]]], "linear");
        addLivingFloat(eye, 0.9, 5, 1.1, 0.35);
        var mSlit = MV.solid(compK, [1, 1, 1], "SlitMatte_" + Math.round(tIn), W, slitH || 315);
        MV.span(mSlit, tIn, tOut); mSlit.threeDLayer = true;
        MV.tr(mSlit, "position").setValue([960, 540, 40]);
        safeKeys(MV.tr(mSlit, "scale"), [[snapF(tIn), [100, 0, 100]], [snapF(tIn) + 4 / FPS, [100, 100, 100]]], "out");
        MV.matte(eye, mSlit, "alpha");
    }

    function addRails(id, tIn, tOut, op) {
        var xs = [68, W - 68];
        // Staggered +4f graceful entrance after portrait!
        var ts = snapF(tIn) + 4 / FPS;
        for (var i = 0; i < 2; i++) {
            var ft = aiFt(id);
            var R = compK.layers.add(ft);
            R.name = "Rail_" + id + "_" + Math.round(tIn) + "_" + i;
            R.inPoint = ts; R.outPoint = snapF(tOut);
            R.collapseTransformation = true; R.threeDLayer = true;
            var sc = (740 / ft.height) * 100;
            MV.tr(R, "scale").setValue([sc, sc, 100]);
            MV.tr(R, "position").setValue([xs[i], H / 2, -20]);
            safeKeys(MV.tr(R, "opacity"), [[ts, 0], [ts + 4 / FPS, op || 46], [snapF(tOut) - 3 / FPS, op || 46], [snapF(tOut), 0]], "linear");
        }
    }

    // --- PLACE CURATED LIVING PORTRAITS ACROSS ALL 12 SECTIONS ---
    // Intro: Neon contour silhouette shimmer on Intro climax
    addLineArtPortrait(ftJsna, {name: "Intro_NeonSil", mode: "neon", color: "#00DCFF", tIn: 16.10, tOut: 18.80, hRatio: 3.10, pos0: [960, 1890, 60], pos1: [960, 1855, 30], opacity: 64});
    // Verse 1: Living Bold Face on Verse 1 finale (36.84..38.84)
    addLivingPortrait(ftJsna, {name: "V1_RulerFace", tIn: 36.84, tOut: 38.84, hRatio: 3.10, flipX: true, pos0: [480, 1890, 0], pos1: [560, 1875, 0], pos2: [590, 1860, -35], ghostCol: "#FF1E78", frontLeak: ftLL_Mag, frontLeakOp: 22});
    // Chorus 1: 2.5D Living Portrait Right (54.10..56.04) + Eye Slit (58.74..60.54) + Off-White Ink (60.54..61.48) + Living Mono Left (63.30..65.82) + Back Poster (65.82..68.24)
    addLivingPortrait(ftJsna, {name: "C1_FaceRight", tIn: 54.10, tOut: 56.04, hRatio: 3.00, pos0: [1430, 1825, 0], pos1: [1325, 1810, 0], pos2: [1285, 1795, -40], ghostCol: "#00DCFF", frontLeak: ftLL_Mag, frontLeakOp: 22});
    addRails("rail_c1", 54.10, 56.04, 46);
    addEyeSlit(58.74, 60.54, 315);
    addLineArtPortrait(ftJsna, {name: "C1_InkAdd", mode: "ink", tIn: 60.54, tOut: 61.48, hRatio: 3.15, pos0: [1260, 1890, 40], pos1: [1210, 1870, 20], opacity: 28});
    addLivingPortrait(ftJsna, {name: "C1_MonoLeft", tIn: 63.30, tOut: 65.82, hRatio: 3.80, flipX: true, pos0: [540, 2245, 0], pos1: [640, 2230, 0], pos2: [680, 2215, -40], monoAmt: 74, ghostCol: "#FF1E78", frontLeak: ftLL_Teal, frontLeakOp: 20});
    addRails("rail_c2", 63.30, 65.82, 46);
    addLivingPortrait(ftE04a, {name: "C1_BackQueen", tIn: 65.82, tOut: 68.24, hRatio: 2.05, pos0: [960, 1180, 40], pos1: [960, 1120, 10], pos2: [960, 1090, -20], monoAmt: 20, ghostCol: "#00DCFF", frontLeak: ftLL_Vio, frontLeakOp: 20});
    // Drop 1 & 2 State-Morphing Portraits
    addLineArtPortrait(ftJsna, {name: "D1_CyanLine", mode: "neon", color: "#00DCFF", tIn: 70.10, tOut: 70.95, hRatio: 3.30, pos0: [960, 1960, 70], pos1: [960, 1920, 40], opacity: 72});
    addLineArtPortrait(ftJsna, {name: "D1_H3_Ink", mode: "ink", tIn: 72.74, tOut: 73.58, hRatio: 3.10, flipX: true, pos0: [720, 1875, 40], pos1: [770, 1860, 20], opacity: 32});
    addEyeSlit(74.92, 75.56, 780);
    addLineArtPortrait(ftJsna, {name: "D2_M3_Mag", mode: "neon", color: "#FF1E78", tIn: 75.56, tOut: 76.02, hRatio: 3.30, pos0: [960, 1970, 80], pos1: [960, 1930, 50], opacity: 84});
    addLineArtPortrait(ftJsna, {name: "D2_M4_Ink", mode: "ink", tIn: 76.02, tOut: 76.46, hRatio: 3.30, flipX: true, pos0: [960, 1970, 80], pos1: [960, 1930, 50], opacity: 44});
    addLineArtPortrait(ftJsna, {name: "D2_TurnCyn", mode: "neon", color: "#00DCFF", tIn: 76.46, tOut: 77.86, hRatio: 3.25, pos0: [1120, 1960, 85], pos1: [1040, 1920, 55], opacity: 64});
    addLineArtPortrait(ftJsna, {name: "D2_H2_Ink", mode: "ink", tIn: 78.80, tOut: 79.26, hRatio: 3.40, pos0: [960, 2000, 60], pos1: [960, 1965, 30], opacity: 38});
    addLineArtPortrait(ftJsna, {name: "D2_H4_Mag", mode: "neon", color: "#FF1E78", tIn: 79.72, tOut: 80.18, hRatio: 3.50, flipX: true, pos0: [960, 2040, 70], pos1: [960, 2010, 40], opacity: 76});
    addLivingPortrait(ftJsna, {name: "D2_FinaleFace", tIn: 82.20, tOut: 82.72, hRatio: 3.20, pos0: [960, 1950, 30], pos1: [960, 1900, 0], ghostCol: "#FF1E78", frontLeak: ftLL_Rose, frontLeakOp: 26});
    // Verse 2: Off-White Ink Portrait (82.72..86.38) + Sultry Purple-Lip Smirk e07a (86.38..90.04)!
    addLineArtPortrait(ftJsna, {name: "V2_InkOpening", mode: "ink", tIn: 82.72, tOut: 86.38, hRatio: 3.10, pos0: [1340, 1875, 40], pos1: [1290, 1855, 20], opacity: 24});
    addLivingPortrait(ftE07a, {name: "V2_Smirk", tIn: 86.38, tOut: 90.04, hRatio: 1.08, pos0: [960, 640, 40], pos1: [960, 620, 10], pos2: [960, 605, -20], opacity: 64, frontLeak: ftLL_Rose, frontLeakOp: 22});
    // Rap: DIAGONAL SCISSOR SPLIT WIPE on e07a (99.32..100.98) + 2.5D Hero Portrait (109.92..112.28)!
    (function addScissorSplitSmirk() {
        var halves = [[0, 0, 1920, 0, 1920, 420, 0, 680], [0, 680, 1920, 420, 1920, 1080, 0, 1080]];
        var shifts = [[-220, -140], [220, 140]];
        for (var hi = 0; hi < 2; hi++) {
            var sm = compK.layers.add(ftE07a);
            sm.name = "Rap_ScissorHalf_" + hi;
            sm.inPoint = snapF(99.32); sm.outPoint = snapF(100.98);
            sm.threeDLayer = true; sm.motionBlur = true;
            var s7 = (W * 1.06 / ftE07a.width) * 100;
            MV.tr(sm, "scale").setValue([s7, s7, 100]);
            MV.tr(sm, "opacity").setValue(58);
            var mp = sm.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            var sh = new Shape();
            var c = halves[hi];
            // Map comp coords to footage coords
            var fx = ftE07a.width / W, fy = ftE07a.height / H;
            sh.vertices = [[c[0]*fx, c[1]*fy], [c[2]*fx, c[3]*fy], [c[4]*fx, c[5]*fy], [c[6]*fx, c[7]*fy]];
            sh.closed = true;
            mp.property("ADBE Mask Shape").setValue(sh);
            // Splits cleanly right at 100.12s!
            safeKeys(MV.tr(sm, "position"), [
                [snapF(99.32), [960, 540, 20]],
                [snapF(100.10), [960, 540, 20]],
                [snapF(100.12) + 4 / FPS, [960 + shifts[hi][0], 540 + shifts[hi][1], -40]],
                [snapF(100.98), [960 + shifts[hi][0] * 1.25, 540 + shifts[hi][1] * 1.25, -60]]
            ], "out");
        }
    })();
    addLineArtPortrait(ftJsna, {name: "Rap_MoodInk", mode: "ink", tIn: 101.94, tOut: 102.80, hRatio: 3.30, pos0: [960, 1950, 50], pos1: [960, 1915, 20], opacity: 34});
    addLivingPortrait(ftJsna, {name: "Rap_MainStar", tIn: 109.92, tOut: 112.28, hRatio: 3.05, pos0: [1420, 1840, 0], pos1: [1320, 1820, 0], pos2: [1280, 1805, -40], ghostCol: "#00DCFF", frontLeak: ftLL_Mag, frontLeakOp: 24});
    // Chorus 2: Inverted Left-side Living Portrait (127.20..129.20) + Eye Slit (131.78..133.14) + Off-White Ink (133.14..134.58 & 136.34..139.28) + Back Queen (139.28..143.0)
    addLivingPortrait(ftJsna, {name: "C2_FaceLeft", tIn: 127.20, tOut: 129.20, hRatio: 3.10, flipX: true, pos0: [500, 1860, 0], pos1: [600, 1845, 0], pos2: [635, 1830, -40], ghostCol: "#FF1E78", frontLeak: ftLL_Teal, frontLeakOp: 22});
    addRails("rail_c1", 127.20, 129.20, 46);
    addEyeSlit(131.78, 133.14, 315);
    addLineArtPortrait(ftJsna, {name: "C2_InkAdd", mode: "ink", tIn: 133.14, tOut: 134.58, hRatio: 3.15, flipX: true, pos0: [700, 1890, 40], pos1: [745, 1870, 20], opacity: 28});
    addLineArtPortrait(ftJsna, {name: "C2_InkJama", mode: "ink", tIn: 136.34, tOut: 139.28, hRatio: 3.55, flipX: true, pos0: [590, 2110, 40], pos1: [630, 2095, 15], opacity: 44});
    addLivingPortrait(ftE04a, {name: "C2_BackQueen", tIn: 139.28, tOut: 143.00, hRatio: 2.05, pos0: [960, 1180, 40], pos1: [960, 1120, 10], pos2: [960, 1090, -20], monoAmt: 18, ghostCol: "#FF1E78", frontLeak: ftLL_Vio, frontLeakOp: 20});
    // Dance Break: Alternating Neon Line-Art & Macro Eyes
    addLineArtPortrait(ftJsna, {name: "DB_InkDrop", mode: "ink", tIn: 147.24, tOut: 148.44, hRatio: 3.30, pos0: [960, 1950, 50], pos1: [960, 1915, 20], opacity: 36});
    addEyeSlit(151.44, 155.06, 320);
    addLineArtPortrait(ftJsna, {name: "DB_MagLine", mode: "neon", color: "#FF1E78", tIn: 157.22, tOut: 161.20, hRatio: 3.35, pos0: [960, 1980, 60], pos1: [960, 1935, 25], opacity: 74});
    // Final Chorus: Full-Power 2.5D Living Portraits + Grand Finale!
    addLivingPortrait(ftJsna, {name: "FC_FaceRight", tIn: 192.68, tOut: 194.78, hRatio: 3.05, pos0: [1430, 1840, 0], pos1: [1325, 1825, 0], pos2: [1285, 1810, -40], ghostCol: "#00DCFF", frontLeak: ftLL_Mag, frontLeakOp: 24});
    addRails("rail_c1", 192.68, 194.78, 46);
    addEyeSlit(197.60, 198.84, 315);
    addLineArtPortrait(ftJsna, {name: "FC_InkAdd", mode: "ink", tIn: 198.84, tOut: 200.14, hRatio: 3.15, pos0: [1250, 1890, 40], pos1: [1205, 1870, 20], opacity: 28});
    addLineArtPortrait(ftJsna, {name: "FC_InkYoake", mode: "ink", tIn: 202.04, tOut: 205.06, hRatio: 3.35, flipX: true, pos0: [640, 1990, 40], pos1: [680, 1975, 15], opacity: 38});
    addLivingPortrait(ftE04a, {name: "FC_BackQueen", tIn: 205.06, tOut: 209.52, hRatio: 2.05, pos0: [960, 1180, 40], pos1: [960, 1120, 10], pos2: [960, 1090, -20], ghostCol: "#00DCFF", frontLeak: ftLL_Rose, frontLeakOp: 22});
    addLineArtPortrait(ftJsna, {name: "FC_InkDbl", mode: "ink", tIn: 213.40, tOut: 215.18, hRatio: 3.25, pos0: [960, 1940, 50], pos1: [960, 1910, 20], opacity: 32});
    addLivingPortrait(ftJsna, {name: "FC_GrandFinale", tIn: 219.20, tOut: 221.98, hRatio: 3.20, pos0: [960, 1950, 30], pos1: [960, 1900, 0], pos2: [960, 1875, -45], ghostCol: "#FF1E78", frontLeak: ftLL_Rose, frontLeakOp: 28});

    // --- 10-PATTERN NATIVE ILLUSTRATOR .ai KINETIC TYPOGRAPHY RENDERER ---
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

    function renderLyricCue(c) {
        var t0 = snapF(c.tIn);
        var tOut = Math.min(DUR, snapF(c.tOut));
        if (tOut <= t0 + 1 / FPS) tOut = t0 + 4 / FPS;
        var anim = c.anim || "mask_r";
        var pos = c.pos || [960, 540, -60];

        if (anim === "cascade5") {
            // Beyond-the-way 5-Row Wireframe Cascade -> Center Snaps 100% SOLID right on t0!
            var offs = c.offsetsY || [-270, -135, 0, 135, 270];
            for (var i = 0; i < offs.length; i++) {
                if (i === 2) continue;
                var dF = Math.abs(i - 2);
                var ts = Math.max(0, t0 + (dF - 1) / FPS); // staggered ripple!
                var pR = [pos[0], pos[1] + offs[i], pos[2] + 35];
                var rw = addBaseVec(c.wire || c.id, ts, tOut, c.w, c.h, pR, c.rotZ, "C5W_" + c.id + "_" + i).L;
                var dx = (i % 2 === 0 ? -90 : 90);
                safeKeys(MV.tr(rw, "position"), [[ts, [pR[0] + dx, pR[1], pR[2]]], [ts + 3 / FPS, pR], [tOut, [pR[0] - dx * 0.15, pR[1], pR[2]]]], "out");
                MV.tr(rw, "opacity").setValue(dF === 1 ? 40 : 22);
            }
            var cs = addBaseVec(c.id, t0, tOut, c.w, c.h, [pos[0], pos[1], pos[2] - 20], c.rotZ, "C5S_" + c.id);
            safeKeys(MV.tr(cs.L, "scale"), [[t0, [cs.sPct * 1.08, cs.sPct * 1.08, 100]], [t0 + 2 / FPS, [cs.sPct, cs.sPct, 100]]], "out");
            safeKeys(MV.tr(cs.L, "position"), [[t0, [pos[0], pos[1], pos[2] - 20]], [tOut, [pos[0], pos[1], pos[2] - 48]]], "linear");
            return;
        }

        if (anim === "mosaic") {
            // Word-meaning 4f ADBE Mosaic shatter handoff -> infinite crisp vector!
            var tHand = Math.min(tOut - 1 / FPS, t0 + 4 / FPS);
            var mObj = addBaseVec(c.id, t0, tHand, c.w, c.h, pos, c.rotZ, "Mos_" + c.id);
            var mFx = MV.fx(mObj.L, "ADBE Mosaic", {"ADBE Mosaic-0003": 1});
            safeKeys(MV.findProp(mFx, "ADBE Mosaic-0001"), [[t0, 20], [tHand, 95]], "out");
            safeKeys(MV.findProp(mFx, "ADBE Mosaic-0002"), [[t0, 12], [tHand, 65]], "out");
            var cln = addBaseVec(c.id, tHand, tOut, c.w, c.h, pos, c.rotZ, "Cln_" + c.id).L;
            safeKeys(MV.tr(cln, "position"), [[tHand, pos], [tOut, [pos[0] + 14, pos[1], pos[2] - 18]]], "linear");
            return;
        }

        // Optional staggered vector outline echo (+2f playful follow-through!)
        if (c.echo) {
            var te = t0 + 2 / FPS;
            var eObj = addBaseVec(c.echo, te, tOut, c.w, c.h, [pos[0] + 16, pos[1] + 14, pos[2] + 30], c.rotZ, "Echo_" + c.id).L;
            safeKeys(MV.tr(eObj, "opacity"), [[te, 66], [Math.min(tOut, te + 0.5), 22], [tOut, 0]], "linear");
        }

        // Start Track-Matte mask reveals 1f early so 85% of text is crisp RIGHT ON t0!
        var tStart = (anim.indexOf("mask_") === 0) ? Math.max(0, t0 - 1 / FPS) : t0;
        var obj = addBaseVec(c.id, tStart, tOut, c.w, c.h, pos, c.rotZ);
        var L = obj.L;

        if (anim.indexOf("mask_") === 0) {
            // SLEEK HIGH-FASHION TRACK-MATTE RAZOR MASK REVEAL (ZERO cheap zoom-in!)
            var padW = Math.max(120, Math.round(obj.wPx + 80));
            var padH = Math.max(90,  Math.round(obj.hPx + 60));
            var dx = 0, dy = 0;
            if (anim === "mask_r") dx = -48;
            else if (anim === "mask_l") dx = 48;
            else if (anim === "mask_d") dy = -56;
            else if (anim === "mask_u") dy = 56;

            var mL = MV.solid(compK, [1, 1, 1], "Matte_" + c.id + "_" + Math.round(t0 * 10), padW, padH);
            mL.inPoint = tStart; mL.outPoint = tOut;
            mL.threeDLayer = true;
            MV.tr(mL, "position").setValue(pos);
            if (c.rotZ) mL.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(c.rotZ);
            // Smooth razor matte expansion: hits 100% by t0 + 3/FPS
            var sx0 = (anim === "mask_r" || anim === "mask_l") ? 0 : 100;
            var sy0 = (anim === "mask_u" || anim === "mask_d") ? 0 : 100;
            safeKeys(MV.tr(mL, "scale"), [[tStart, [sx0, sy0, 100]], [t0 + 3 / FPS, [100, 100, 100]]], "out");
            MV.matte(L, mL, "alpha");

            safeKeys(MV.tr(L, "position"), [
                [tStart, [pos[0] + dx, pos[1] + dy, pos[2]]],
                [t0 + 3 / FPS, pos],
                [tOut, [pos[0] - dx * 0.25, pos[1] - dy * 0.18, pos[2] - 18]]
            ], "out");

        } else if (anim === "focus") {
            // OPTICAL BOKEH RACK-FOCUS REVEAL (Intro / Bridge / Outro luxury!)
            var bFx = MV.fx(L, "ADBE Gaussian Blur 2", {"ADBE Gaussian Blur 2-0003": 1});
            safeKeys(MV.findProp(bFx, "ADBE Gaussian Blur 2-0001"), [[t0, 32], [t0 + 6 / FPS, 0]], "out");
            safeKeys(MV.tr(L, "opacity"), [[t0, 0], [t0 + 5 / FPS, 100], [Math.max(t0 + 6 / FPS, tOut - 4 / FPS), 100], [tOut, 0]], "out");
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.04, obj.sPct * 1.04, 100]], [t0 + 7 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
            safeKeys(MV.tr(L, "position"), [[t0, pos], [tOut, [pos[0], pos[1] - 10, pos[2] - 24]]], "linear");

        } else if (anim === "tick") {
            // PLAYFUL CLOCKWORK MICRO-TICK ROTATION (clockwork beat)
            var rp = L.property("ADBE Transform Group").property("ADBE Rotate Z");
            safeKeys(rp, [[t0, -4], [t0 + 2 / FPS, -4], [t0 + 10 / FPS, 4], [t0 + 12 / FPS, 4], [t0 + 22 / FPS, 0]], "out");
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.06, obj.sPct * 1.06, 100]], [t0 + 2 / FPS, [obj.sPct, obj.sPct, 100]]], "out");

        } else {
            // "pop": FRAME-0 CRISP HARD-HIT (Zero blurred Z-flying lag -> already readable at final pos RIGHT ON t0!)
            safeKeys(MV.tr(L, "scale"), [[t0, [obj.sPct * 1.07, obj.sPct * 1.07, 100]], [t0 + 2 / FPS, [obj.sPct, obj.sPct, 100]]], "out");
            safeKeys(MV.tr(L, "position"), [[t0, pos], [tOut, [pos[0], pos[1], pos[2] - 34]]], "linear");
        }

        // Long-tone physical vocal shiver expression on belted sustains!
        if (c.shake_from) {
            MV.expr(MV.tr(L, "position"), "time >= " + c.shake_from + " ? value + (wiggle(24, 3.8) - value) : value;");
        }
    }

    var lyrList = SCORE.lyrics || [];
    for (var li2 = 0; li2 < lyrList.length; li2++) {
        renderLyricCue(lyrList[li2]);
    }


    // =================================================================
    // COMP 3: MV_Master (Audio + World + Kinetic3D + Long-Tone Analog Grit + Pre-Beat Transitions + Cinescope!)
    // =================================================================
    var compMaster = MV.comp(OUT_NAME + "_MAIN", W, H, DUR, FPS, C_OBS);

    var aL = compMaster.layers.add(ftAudio);
    aL.name = "Audio_NEON_FULL";
    aL.startTime = 0;
    aL.inPoint = 0; aL.outPoint = DUR;

    compMaster.layers.add(compWorld).name = "Layer_World";
    compMaster.layers.add(compK).name = "Layer_Kinetic3D";

    // --- 1. DEDICATED LONG-TONE ANALOG GRIT LAYER (analog grain + Micro Displace Tremor on Belted Sustains!) ---
    var adjGrit = MV.solid(compMaster, [1, 1, 1], "Master_LongToneGrit");
    adjGrit.adjustmentLayer = true;
    var nKeys = [[0, 0]], dKeys = [[0, 0]];
    var ltList = SCORE.long_tones || [];
    for (var lti = 0; lti < ltList.length; lti++) {
        var lt = ltList[lti];
        nKeys.push([snapF(lt.tIn), 0]);
        nKeys.push([snapF(lt.tPeak), lt.noise || 24]);
        nKeys.push([snapF(lt.tOut), 0]);
        dKeys.push([snapF(lt.tIn), 0]);
        dKeys.push([snapF(lt.tPeak), lt.disp || 14]);
        dKeys.push([snapF(lt.tOut), 0]);
    }
    nKeys.push([DUR, 0]); dKeys.push([DUR, 0]);
    var gritNoiseFx = MV.fx(adjGrit, "ADBE Noise2", {"ADBE Noise2-0002": 0});
    safeKeys(MV.findProp(gritNoiseFx, "ADBE Noise2-0001"), nKeys, "out");
    var gritDispFx = MV.fx(adjGrit, "ADBE Turbulent Displace", {"ADBE Turbulent Displace-0003": 16});
    safeKeys(MV.findProp(gritDispFx, "ADBE Turbulent Displace-0002"), dKeys, "out");
    MV.expr(MV.findProp(gritDispFx, "ADBE Turbulent Displace-0006"), "time * 480;");

    // --- 2. PRE-BEAT ANTICIPATORY TRANSITIONS (Blur Peaks at t-1f and Clears at t+1f -> ZERO Lyric Timing Lag!) ---
    var adjTrans = MV.solid(compMaster, [1, 1, 1], "Master_PreBeatTransitions");
    adjTrans.adjustmentLayer = true;

    var whipH = [16.10, 38.84, 52.08, 60.54, 68.24, 72.74, 75.56, 80.18, 82.72, 97.48, 112.28, 125.86, 133.14, 146.48, 191.32, 198.84, 209.52, 219.20];
    var dbHKeys = [[0, 0]], optKeys = [[0, 0]];
    for (var wi = 0; wi < whipH.length; wi++) {
        var wt = snapF(whipH[wi]);
        dbHKeys.push([wt - 3 / FPS, 0]);
        dbHKeys.push([wt - 1 / FPS, 145]); // Peaks BEFORE beat!
        dbHKeys.push([wt + 1 / FPS, 0]);   // Crystal sharp RIGHT ON beat!
        optKeys.push([wt - 3 / FPS, 0]);
        optKeys.push([wt - 1 / FPS, 66]);
        optKeys.push([wt + 2 / FPS, 0]);
    }
    dbHKeys.push([DUR, 0]); optKeys.push([DUR, 0]);
    var dbHFx = MV.fx(adjTrans, "ADBE Motion Blur", {"ADBE Motion Blur-0001": 90});
    safeKeys(MV.findProp(dbHFx, "ADBE Motion Blur-0002"), dbHKeys, "out");

    var whipV = [50.78, 57.16, 70.10, 77.42, 123.90, 130.38, 195.96];
    var dbVKeys = [[0, 0]];
    for (var vi = 0; vi < whipV.length; vi++) {
        var vt = snapF(whipV[vi]);
        dbVKeys.push([vt - 2 / FPS, 0]);
        dbVKeys.push([vt - 1 / FPS, 135]);
        dbVKeys.push([vt + 1 / FPS, 0]);
    }
    dbVKeys.push([DUR, 0]);
    var dbVFx = MV.fx(adjTrans, "ADBE Motion Blur", {"ADBE Motion Blur-0001": 0});
    safeKeys(MV.findProp(dbVFx, "ADBE Motion Blur-0002"), dbVKeys, "out");

    var optFx = MV.fx(adjTrans, "ADBE Optics Compensation", {"ADBE Optics Compensation-0002": 1});
    safeKeys(MV.findProp(optFx, "ADBE Optics Compensation-0001"), optKeys, "out");

    // 3f Horizontal Scanline Glitch on targeted high-tech accents (high-tech accents & Drops!)
    var dispMapComp = MV.comp("MV_GlitchMap", W, H, DUR, FPS, [0.5, 0.5, 0.5]);
    var gSol = MV.solid(dispMapComp, [0.5, 0.5, 0.5], "GlitchBlocks");
    MV.fx(gSol, "ADBE Fractal Noise", {
        "ADBE Fractal Noise-0002": 1, "ADBE Fractal Noise-0004": 260,
        "ADBE Fractal Noise-0009": 0, "ADBE Fractal Noise-0011": 1200,
        "ADBE Fractal Noise-0012": 24, "ADBE Fractal Noise-0015": 1
    });
    MV.expr(MV.findProp(gSol.property("ADBE Effect Parade").property(1), "ADBE Fractal Noise-0023"), "time * 900;");
    var gMapL = compMaster.layers.add(dispMapComp);
    gMapL.enabled = false;
    var dispFx = MV.fx(adjTrans, "ADBE Displacement Map", {
        "ADBE Displacement Map-0001": gMapL.index, "ADBE Displacement Map-0002": 5,
        "ADBE Displacement Map-0004": 5, "ADBE Displacement Map-0005": 0, "ADBE Displacement Map-0007": 1
    });
    var gHits = [39.70, 54.10, 61.48, 68.24, 75.56, 79.26, 98.24, 125.86, 134.58, 146.48, 191.32, 209.52];
    var gKeys = [[0, 0]];
    for (var gi = 0; gi < gHits.length; gi++) {
        var gt = snapF(gHits[gi]);
        gKeys.push([gt - 1 / FPS, 0]);
        gKeys.push([gt, 120]);
        gKeys.push([gt + 3 / FPS, 0]);
    }
    gKeys.push([DUR, 0]);
    safeKeys(MV.findProp(dispFx, "ADBE Displacement Map-0003"), gKeys, "out");

    // Pure-black theatrical cinescope bars (96px top & bottom)
    var barTop = MV.solid(compMaster, [0, 0, 0], "Cinescope_Top", W, 96);
    MV.tr(barTop, "position").setValue([W / 2, 48]);
    var barBot = MV.solid(compMaster, [0, 0, 0], "Cinescope_Bot", W, 96);
    MV.tr(barBot, "position").setValue([W / 2, H - 48]);

    var stills = [];
    var stList = P.stills || [];
    for (var sti = 0; sti < stList.length; sti++) {
        var stt = stList[sti];
        var snm = "still_" + ("00000" + Math.round(stt * 100)).slice(-5) + ".png";
        stills.push(MV.still(compMaster, stt, out(snm)));
    }
    var renderOut = null;
    if (P.render) renderOut = MV.addRender(compMaster, out(OUT_NAME + ".mp4"), P.render).file;
    var aep = MV.save(out(OUT_NAME + ".aep"));
    if (typeof mvlog === "function") mvlog("FULL 3m56s MV comp complete -> " + aep);
    if (typeof MVJOB !== "undefined") {
        MVJOB.result = { aep: aep, comp: compMaster.name, render: renderOut, stills: stills };
    }
})();
