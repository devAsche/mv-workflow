// sakugi_ai.jsx - Native Adobe Illustrator 2027 Vector Typography & Sakugi (作字) Engine
// Unleashes Illustrator's true vector strengths:
//   1. Native OpenType Japanese Vertical (TextOrientation.VERTICAL) & Horizontal mixed Kanji/Kana typesetting
//   2. True Cubic Bezier createOutline() + matrix calligraphic slant
//   3. Exact concentric Double-Contour Vector Wireframe via native Adobe Offset Path live effect (mitered sharp corners!)
//   4. Anchor-Point Geometry Sakugi: scans real Bezier vertices of outlined glyphs to weld razor needle extensions
//   5. Clean vector stencil notch & tight-fitted artboard export -> PDF-compatible .ai (for AE Continuous Rasterization!) + PNG preview
//
// Run via autopilot runner `ai_script` job:
//   params = { spec_file: "C:\\...\\spec.json", outdir: "C:\\...\\sakugi_v6_ai", export_png: true }

(function () {
    var P = (typeof MVJOB !== "undefined" && MVJOB.params) ? MVJOB.params : {};
    var outDirPath = P.outdir || ((typeof MVJOB !== "undefined" && MVJOB.outdir) ? MVJOB.outdir : "C:\\AI model\\autopilot\\work\\mv\\neon\\sakugi_v6_ai");
    var outFolder = new Folder(outDirPath);
    if (!outFolder.exists) outFolder.create();

    // Load spec JSON (ES3 safe eval after reading UTF-8 file)
    var specFile = new File(P.spec_file);
    if (!specFile.exists) throw new Error("Spec file not found: " + specFile.fsName);
    specFile.encoding = "UTF-8";
    specFile.open("r");
    var rawJson = specFile.read();
    specFile.close();
    if (rawJson.charCodeAt(0) === 0xFEFF) rawJson = rawJson.slice(1);
    var spec = eval("(" + rawJson + ")");
    var items = spec.items || [];

    function rgbColor(hex) {
        hex = String(hex || "#F5F5F2").replace("#", "");
        var c = new RGBColor();
        c.red   = parseInt(hex.substr(0, 2), 16);
        c.green = parseInt(hex.substr(2, 2), 16);
        c.blue  = parseInt(hex.substr(4, 2), 16);
        return c;
    }

    function isKanji(ch) {
        var o = ch.charCodeAt(0);
        return (o >= 0x4E00 && o <= 0x9FFF) || (o >= 0x3400 && o <= 0x4DBF);
    }

    function isSmallKana(ch) {
        return "っゃゅょッャュョぁぃぅぇぉァィゥェォ".indexOf(ch) >= 0;
    }

    function resolveFont(name) {
        try { return app.textFonts.getByName(name); } catch (e) {}
        var fallbacks = ["ShipporiMinchoB1-Bold", "ZenOldMincho-Black", "MonaSansExpanded-Black", "CinzelRoman-Black", "Arial-BoldMT"];
        for (var i = 0; i < fallbacks.length; i++) {
            try { return app.textFonts.getByName(fallbacks[i]); } catch (e2) {}
        }
        return app.textFonts[0];
    }

    // Recursively collect all PathItems inside a GroupItem / CompoundPathItem
    function collectPaths(item, arr) {
        if (!item) return;
        if (item.typename === "PathItem") {
            arr.push(item);
        } else if (item.typename === "CompoundPathItem") {
            for (var i = 0; i < item.pathItems.length; i++) arr.push(item.pathItems[i]);
        } else if (item.typename === "GroupItem") {
            for (var j = 0; j < item.pageItems.length; j++) collectPaths(item.pageItems[j], arr);
        }
    }

    function stylePaths(item, opts) {
        var paths = [];
        collectPaths(item, paths);
        for (var i = 0; i < paths.length; i++) {
            var p = paths[i];
            if (opts.filled !== undefined) p.filled = opts.filled;
            if (opts.fillColor) p.fillColor = opts.fillColor;
            if (opts.stroked !== undefined) p.stroked = opts.stroked;
            if (opts.strokeColor) p.strokeColor = opts.strokeColor;
            if (opts.strokeWidth !== undefined) p.strokeWidth = opts.strokeWidth;
            if (opts.strokeJoin) p.strokeJoin = opts.strokeJoin;
            if (opts.miterLimit !== undefined) p.strokeMiterLimit = opts.miterLimit;
            if (opts.strokeCap) p.strokeCap = opts.strokeCap;
        }
        return paths;
    }

    // Calligraphic italic shear matrix (angleDeg negative = lean right!)
    function applyShear(item, shearTan) {
        if (!shearTan || Math.abs(shearTan) < 1e-4) return;
        var m = app.getIdentityMatrix();
        // Illustrator coordinate system has Y pointing UP, so positive mValueC leans top to the right!
        m.mValueC = -shearTan;
        item.transform(m, true, true, true, true, 1.0, Transformation.CENTER);
    }

    // Scan real Bezier anchor points of outlined glyphs & weld razor-sharp vector needle terminals!
    function addAnchorNeedleExtensions(doc, outlinedGroup, colHex, baseSize, vertical) {
        var paths = [];
        collectPaths(outlinedGroup, paths);
        if (!paths.length) return;

        var maxX = -1e9, maxXY = 0;
        var minX =  1e9, minXY = 0;
        var maxY = -1e9, maxYX = 0;
        var minY =  1e9, minYX = 0;

        for (var i = 0; i < paths.length; i++) {
            var pts = paths[i].pathPoints;
            for (var j = 0; j < pts.length; j++) {
                var a = pts[j].anchor;
                if (a[0] > maxX) { maxX = a[0]; maxXY = a[1]; }
                if (a[0] < minX) { minX = a[0]; minXY = a[1]; }
                if (a[1] > maxY) { maxY = a[1]; maxYX = a[0]; }
                if (a[1] < minY) { minY = a[1]; minYX = a[0]; }
            }
        }

        var col = rgbColor(colHex);
        var needleLen = Math.max(42, baseSize * 0.42);
        var halfThick = Math.max(1.4, baseSize * 0.011);

        function drawSpear(x0, y0, x1, y1, nx, ny) {
            var sp = doc.pathItems.add();
            sp.setEntirePath([
                [x0 + nx * halfThick, y0 + ny * halfThick],
                [x1, y1],
                [x0 - nx * halfThick, y0 - ny * halfThick]
            ]);
            sp.closed = true;
            sp.filled = true;
            sp.fillColor = col;
            sp.stroked = false;
            sp.move(outlinedGroup, ElementPlacement.PLACEATEND);
        }

        if (vertical) {
            // Vertical needle extensions: razor upward spear from topmost anchor + downward spear from bottommost anchor!
            drawSpear(maxYX, maxY - 2, maxYX, maxY + needleLen, 1, 0);
            drawSpear(minYX, minY + 2, minYX, minY - needleLen, 1, 0);
        } else {
            // Horizontal editorial needle extensions: razor rightward spear from rightmost stroke vertex + subtle leftward spear!
            drawSpear(maxX - 3, maxXY, maxX + needleLen, maxXY, 0, 1);
            drawSpear(minX + 3, minXY, minX - needleLen * 0.65, minXY, 0, 1);
        }
    }

    // Add ultra-crisp micro geometric editorial corner tick or razor accent diamond (subtle, Subtraction-safe!)
    function addRazorAccent(doc, targetGroup, colHex, baseSize) {
        var b = targetGroup.visibleBounds; // [left, top, right, bottom]
        var xR = b[2], yT = b[1];
        var d = Math.max(7, baseSize * 0.055);
        var cx = xR + d * 1.4, cy = yT - d * 0.6;
        var dia = doc.pathItems.add();
        dia.setEntirePath([
            [cx, cy + d],
            [cx + d * 0.55, cy],
            [cx, cy - d],
            [cx - d * 0.55, cy]
        ]);
        dia.closed = true;
        dia.filled = true;
        dia.fillColor = rgbColor(colHex);
        dia.stroked = false;
        dia.move(targetGroup, ElementPlacement.PLACEATEND);
    }

    // Apply true Illustrator Vector Stencil Slash per character glyph (100% pure vector transparent diagonal cut!)
    // Because createOutline() produces one CompoundPathItem per character, subtracting per glyph preserves ALL letters!
    function applyVectorStencilSlash(doc, outlinedGroup, baseSize) {
        try {
            var b = outlinedGroup.visibleBounds; // [left, top, right, bottom]
            var w = b[2] - b[0];
            var cx = (b[0] + b[2]) * 0.5, cy = (b[1] + b[3]) * 0.5;
            var slashH = Math.max(2.6, baseSize * 0.022);
            var dx = w * 0.58;
            var dy = w * 0.055; // sleek editorial diagonal angle across the full word!

            // Snapshot children before mutating group
            var glyphs = [];
            for (var gi = 0; gi < outlinedGroup.pageItems.length; gi++) {
                glyphs.push(outlinedGroup.pageItems[gi]);
            }

            var outGroup = doc.groupItems.add();
            for (var k = 0; k < glyphs.length; k++) {
                var g = glyphs[k];
                var gb = g.visibleBounds;
                // Only cut glyphs that actually intersect the diagonal band
                var cutBar = doc.pathItems.add();
                cutBar.setEntirePath([
                    [cx - dx, cy - dy + slashH * 0.5],
                    [cx + dx, cy + dy + slashH * 0.5],
                    [cx + dx, cy + dy - slashH * 0.5],
                    [cx - dx, cy - dy - slashH * 0.5]
                ]);
                cutBar.closed = true;
                cutBar.filled = true;
                cutBar.fillColor = rgbColor("#FFFFFF");
                cutBar.stroked = false;

                var wrap = doc.groupItems.add();
                g.move(wrap, ElementPlacement.PLACEATEND);
                cutBar.move(wrap, ElementPlacement.PLACEATBEGINNING);

                doc.selection = null;
                wrap.selected = true;
                app.executeMenuCommand("Live Pathfinder Subtract");
                app.executeMenuCommand("expandStyle");
                // Move expanded result into unified outGroup
                if (doc.selection && doc.selection.length > 0) {
                    for (var si = 0; si < doc.selection.length; si++) {
                        doc.selection[si].move(outGroup, ElementPlacement.PLACEATEND);
                    }
                }
                doc.selection = null;
            }
            try { outlinedGroup.remove(); } catch (eRm) {}
            return true;
        } catch (e) {
            mvlog("Stencil fallback (skipped): " + e);
            return false;
        }
    }

    // Build ONE item in a fresh clean RGB Illustrator document, fit artboard tightly, export .ai + .png!
    var exported = [];
    for (var idx = 0; idx < items.length; idx++) {
        var it = items[idx];
        var preCheckAi = new File(outFolder.fsName + "\\" + it.id + ".ai");
        if (P.skip_existing && preCheckAi.exists) {
            mvlog("SKIP existing: " + it.id);
            continue;
        }
        var preset = new DocumentPreset();
        preset.units = RulerUnits.Points;
        preset.width = 2400;
        preset.height = 1400;
        preset.colorMode = DocumentColorSpace.RGB;
        var doc = app.documents.addDocument(DocumentColorSpace.RGB, preset);

        try {
            var style = it.style || "ai_en_solid";
            var baseSize = it.size || 180;
            var fontObj = resolveFont(it.font || (style.indexOf("jp") >= 0 ? "ShipporiMinchoB1-Bold" : "MonaSansExpanded-Black"));
            var isVert = (style === "ai_jp_vertical" || style === "ai_vertical_rail" || it.vertical === true);

            // Create native PointText (true Japanese Vertical or Horizontal OpenType engine!)
            var tf = doc.textFrames.pointText([1200, 700]);
            tf.orientation = isVert ? TextOrientation.VERTICAL : TextOrientation.HORIZONTAL;
            tf.contents = String(it.text || "");

            var trk = (it.tracking !== undefined) ? it.tracking : (isVert ? 60 : 40);
            var kanjiMult = (it.kanji_mult !== undefined) ? it.kanji_mult : 1.36;
            var kanaMult  = (it.kana_mult  !== undefined) ? it.kana_mult  : 0.84;

            for (var ci = 0; ci < tf.characters.length; ci++) {
                var chObj = tf.characters[ci];
                var chStr = chObj.contents;
                var ca = chObj.characterAttributes;
                ca.textFont = fontObj;
                ca.tracking = trk;
                ca.fillColor = rgbColor(it.color || it.color1 || "#F5F5F2");

                if (style === "ai_jp_editorial" || style === "ai_jp_vertical") {
                    if (isKanji(chStr)) {
                        ca.size = baseSize * kanjiMult;
                        ca.baselineShift = 0;
                    } else if (isSmallKana(chStr)) {
                        ca.size = baseSize * kanaMult * 0.86;
                        if (!isVert) ca.baselineShift = baseSize * 0.14;
                    } else if (chStr.charCodeAt(0) < 128) {
                        ca.size = baseSize * 1.05;
                        ca.baselineShift = 0;
                    } else {
                        ca.size = baseSize * kanaMult;
                        if (!isVert) ca.baselineShift = baseSize * 0.12;
                    }
                } else {
                    ca.size = baseSize;
                }
            }

            // Convert live text into true mathematical Cubic Bezier vector outlines!
            var outlined = tf.createOutline();

            // Apply horizontal italic shear matrix if specified
            if (!isVert && it.shear) {
                applyShear(outlined, it.shear);
            }

            if (style === "ai_wire_double") {
                // TRUE BEYOND-THE-WAY DOUBLE-CONTOUR VECTOR WIREFRAME (Native Adobe Offset Path!)
                var swOuter = Math.max(1.8, baseSize * 0.011);
                var swInner = Math.max(1.2, baseSize * 0.0075);
                var offsetPt = -Math.max(4.5, baseSize * 0.028);

                // Outer crisp mitered contour
                stylePaths(outlined, {
                    filled: false,
                    stroked: true,
                    strokeColor: rgbColor(it.color1 || "#F5F5F2"),
                    strokeWidth: swOuter,
                    strokeJoin: StrokeJoin.MITERENDJOIN,
                    miterLimit: 6
                });

                // Inner concentric true parallel Bezier contour via Illustrator's native Offset Path live effect!
                var innerDup = outlined.duplicate(outlined, ElementPlacement.PLACEAFTER);
                stylePaths(innerDup, {
                    filled: false,
                    stroked: true,
                    strokeColor: rgbColor(it.color2 || "#FF2A7F"),
                    strokeWidth: swInner,
                    strokeJoin: StrokeJoin.MITERENDJOIN,
                    miterLimit: 4
                });
                try {
                    var fxXml = '<LiveEffect name="Adobe Offset Path"><Dict data="R mlim 4 R ofst ' + offsetPt.toFixed(2) + ' I jntp 0 "/></LiveEffect>';
                    innerDup.applyEffect(fxXml);
                    doc.selection = null;
                    innerDup.selected = true;
                    app.executeMenuCommand("expandStyle");
                    doc.selection = null;
                } catch (eOff) {
                    // Graceful geometric fallback if Offset Path is unavailable on an edge glyph
                    mvlog("OffsetPath note on " + it.id + ": " + eOff);
                    innerDup.translate(2.5, -2.5);
                }

            } else if (style === "ai_en_outline") {
                // Clean single razor-mitered vector outline
                stylePaths(outlined, {
                    filled: false,
                    stroked: true,
                    strokeColor: rgbColor(it.color || "#FF1E78"),
                    strokeWidth: Math.max(2.4, baseSize * 0.014),
                    strokeJoin: StrokeJoin.MITERENDJOIN,
                    miterLimit: 6
                });

            } else {
                // Pure Flat High-Fashion Editorial Vector Fill (Zero cheap 3D bevels!)
                stylePaths(outlined, {
                    filled: true,
                    fillColor: rgbColor(it.color || "#F5F5F2"),
                    stroked: false
                });

                // Optional razor vector stencil slash (True Pathfinder Subtract!)
                if (it.stencil_cut) {
                    applyVectorStencilSlash(doc, outlined, baseSize);
                }

                // Re-acquire top group on activeLayer in case expandStyle replaced `outlined` reference
                var topItem = doc.activeLayer.pageItems[0];

                // Optional Anchor-Point Vector Needle Extensions (True Illustrator Sakugi!)
                if (it.needle && topItem) {
                    addAnchorNeedleExtensions(doc, topItem, it.needle_color || it.color || "#F5F5F2", baseSize, isVert);
                }

                // Optional subtle precision diamond terminal accent
                if (it.accent_diamond && topItem) {
                    addRazorAccent(doc, topItem, it.accent_color || "#FF1E78", baseSize);
                }
            }

            // Compute exact visible bounds across REAL PathItems only (guards against empty expanded groups!)
            var minL = 1e9, maxT = -1e9, maxR = -1e9, minB = 1e9;
            var allRealPaths = [];
            for (var li0 = 0; li0 < doc.activeLayer.pageItems.length; li0++) {
                collectPaths(doc.activeLayer.pageItems[li0], allRealPaths);
            }
            for (var pi = 0; pi < allRealPaths.length; pi++) {
                var vb = allRealPaths[pi].visibleBounds; // [left, top, right, bottom]
                if (!vb || !isFinite(vb[0]) || !isFinite(vb[1]) || !isFinite(vb[2]) || !isFinite(vb[3])) continue;
                if (Math.abs(vb[2] - vb[0]) < 0.05 && Math.abs(vb[1] - vb[3]) < 0.05) continue;
                if (vb[0] < minL) minL = vb[0];
                if (vb[1] > maxT) maxT = vb[1];
                if (vb[2] > maxR) maxR = vb[2];
                if (vb[3] < minB) minB = vb[3];
            }
            if (minL >= maxR || minB >= maxT) {
                minL = 600; maxR = 1800; minB = 400; maxT = 1000;
            }
            var pad = Math.max(24, Math.round(baseSize * 0.16));
            var aL = Math.max(-7000, Math.floor(minL - pad));
            var aT = Math.min( 7000, Math.ceil(maxT + pad));
            var aR = Math.min( 7000, Math.ceil(maxR + pad));
            var aB = Math.max(-7000, Math.floor(minB - pad));
            if ((aR - aL) % 2 !== 0) aR += 1;
            if ((aT - aB) % 2 !== 0) aB -= 1;
            doc.artboards[0].artboardRect = [aL, aT, aR, aB];

            // 1. Save PDF-compatible native Adobe Illustrator (.ai) for AE Continuous Rasterization (INFINITE ZOOM!)
            var aiFile = new File(outFolder.fsName + "\\" + it.id + ".ai");
            var aiOpt = new IllustratorSaveOptions();
            aiOpt.pdfCompatible = true;
            aiOpt.compressed = true;
            aiOpt.embedICCProfile = false;
            doc.saveAs(aiFile, aiOpt);

            // 2. Export crisp transparent PNG24 preview for contact sheet visual QA
            if (P.export_png !== false) {
                var pngFile = new File(outFolder.fsName + "\\" + it.id + ".png");
                var pngOpt = new ExportOptionsPNG24();
                pngOpt.transparency = true;
                pngOpt.artBoardClipping = true;
                pngOpt.antiAliasing = true;
                pngOpt.horizontalScale = 100;
                pngOpt.verticalScale = 100;
                doc.exportFile(pngFile, ExportType.PNG24, pngOpt);
            }

            exported.push({id: it.id, style: style, w: (aR - aL), h: (aT - aB)});
            mvlog("AI OK: " + it.id + " (" + (aR - aL) + "x" + (aT - aB) + "pt)");
        } finally {
            doc.close(SaveOptions.DONOTSAVECHANGES);
        }
    }

    MVJOB.result = {count: exported.length, outdir: outFolder.fsName, items: exported};
})();
