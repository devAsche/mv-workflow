// probe_fonts.jsx - list the fonts Illustrator can use (for lettering), run by the runner's ai_script job.
// Writes fonts.json into MVJOB.outdir: [{name (PostScript), family, style}], and returns the count + Illustrator version.
(function () {
    var out = [], n = app.textFonts.length;
    for (var i = 0; i < n; i++) {
        var f = app.textFonts[i];
        out.push({name: f.name, family: f.family, style: f.style});
    }
    var file = new File(MVJOB.outdir + "\\fonts.json");
    file.encoding = "UTF-8";
    if (file.open("w")) { file.write(mvJSON(out)); file.close(); }
    MVJOB.result = {fonts: n, version: app.version, docs_open: app.documents.length};
})();
