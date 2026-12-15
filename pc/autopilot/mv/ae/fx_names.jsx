// fx_names.jsx - list the parameters (matchName, display name, value type, default) of effects on this AE install,
// so layer tables can address them by matchName (the UI is Japanese, so display names cannot be used).
// params = {effects: ["ADBE Tint", ...]}; result.effects[matchName] = {ok, name, props: [[index, matchName, name, type, value]]}
(function () {
    var P = MVJOB.params, res = {effects: {}};
    MV.newProject();
    var comp = MV.comp("MV_fx_names", 640, 360, 1, 24, [0, 0, 0]);
    var sol = comp.layers.addSolid([0.5, 0.5, 0.5], "probe", 640, 360, 1, 1);
    var T = {};
    T[PropertyValueType.NO_VALUE] = "none"; T[PropertyValueType.OneD] = "1d"; T[PropertyValueType.TwoD] = "2d";
    T[PropertyValueType.TwoD_SPATIAL] = "2ds"; T[PropertyValueType.ThreeD] = "3d"; T[PropertyValueType.ThreeD_SPATIAL] = "3ds";
    T[PropertyValueType.COLOR] = "color"; T[PropertyValueType.LAYER_INDEX] = "layer"; T[PropertyValueType.MASK_INDEX] = "mask";
    T[PropertyValueType.CUSTOM_VALUE] = "custom";
    for (var i = 0; i < P.effects.length; i++) {
        var m = P.effects[i], r = {ok: false, props: []};
        try {
            var e = sol.property("ADBE Effect Parade").addProperty(m);
            r.ok = true; r.name = e.name;
            for (var k = 1; k <= e.numProperties; k++) {
                var p = e.property(k), v = null;
                try { if (p.propertyValueType !== PropertyValueType.NO_VALUE && p.propertyValueType !== PropertyValueType.CUSTOM_VALUE) v = p.value; } catch (x) {}
                r.props.push([k, p.matchName, p.name, T[p.propertyValueType] || String(p.propertyValueType), v]);
            }
            e.remove();
        } catch (err) { r.error = String(err); }
        res.effects[m] = r;
    }
    app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);
    MVJOB.result = res;
})();
