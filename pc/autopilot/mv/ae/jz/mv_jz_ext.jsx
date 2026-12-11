// mv_jz_ext.jsx - lets the MV workflow drive the JIZURA After Effects engine (github.com/852wa/JIZURA, MIT) from a cut table.
// build_mvjz.py concatenates this file INSIDE JIZURA's closure, after all of JIZURA's parts, so every jz* function is in scope.
// ExtendScript is ES3: no JSON, no Array.prototype.indexOf / forEach, no trailing commas.
//
// What it changes compared with JIZURA's own planner (jzMakePlan):
//   * the cuts come from our plan: start / end / text per cut (from the char-level timing), and any field we name
//     (layout, enter, exit, hold, decor, treat, bg, cam, trans, scheme, params ...) is used as given. Only the fields we
//     leave out are picked by JIZURA's weighted pickers, from the parts the spec allows ("parts").
//   * char-level timing: a cut may carry "chars" (song time of every non-space glyph). With "sync": "word" every text layer
//     whose text is part of the lyric starts when its first glyph is sung; with "sync": "char" every glyph appears at its
//     own time (enter "mvSync"). Without "sync" the cut moves as JIZURA designs it, starting at the cut start.
//   * illustration under the lyric: a cut may carry "image" (a still); it goes into the cut's wrapper comp just above the
//     scheme background, with a slow camera (default: the median measured on the reference reels) and a shade.
//   * a "kit": decor parts with fixed parameters repeated on every cut (one look across the song).
//   * live-action shorts (0.2.0): "footage" puts a video under the lyric (no scheme backgrounds, paper or vignette), a cut's
//     "zone" ({x, y, w, h} in px) keeps its lyric inside that box (JIZURA's 中央を空ける stages), "subs" are small
//     translation lines, and cuts with "behind": true show the singer in front of the lyric (the footage again, through
//     a grey person matte).
// Spec format: see pc/autopilot/mv/ae/jz/README.md.

var MVJZ_VERSION = '0.2.1';
var MVJZ_IMG = {};

function mvJzIsArr(o) { return Object.prototype.toString.call(o) === '[object Array]'; }
function mvJzCopy(o) {
    if (o === null || typeof o !== 'object') return o;
    var r = mvJzIsArr(o) ? [] : {}, k;
    for (k in o) if (o.hasOwnProperty(k)) r[k] = mvJzCopy(o[k]);
    return r;
}
// deep merge: b over a copy of a (arrays and plain values replace)
function mvJzMerge(a, b) {
    var r = mvJzCopy(a) || {}, k, v;
    if (!b) return r;
    for (k in b) if (b.hasOwnProperty(k)) {
        v = b[k];
        if (v && typeof v === 'object' && !mvJzIsArr(v) && r[k] && typeof r[k] === 'object' && !mvJzIsArr(r[k])) r[k] = mvJzMerge(r[k], v);
        else r[k] = mvJzCopy(v);
    }
    return r;
}
var MVJZ_PLANLOG = [];      // planning notes (jzBuildStart clears JZLOG, so they are kept here as well)
function mvJzWarn(m) { if (MVJZ_PLANLOG.length < 200) MVJZ_PLANLOG.push(m); jzWarn('MVJZ: ' + m); }

// ---------------------------------------------------------------- fonts
// spec.fontCandidates = { key: [PostScript names ...] }: new keys (usable in style.fonts / params.font) or names tried
// before JIZURA's own list for an existing key. Nothing is changed unless the spec says so.
function mvJzFonts(map) {
    if (!map) return;
    for (var k in map) if (map.hasOwnProperty(k)) {
        var add = mvJzIsArr(map[k]) ? map[k] : [map[k]], old = JZ_FONT_CANDIDATES[k] || [], out = [], i;
        for (i = 0; i < add.length; i++) if (jzIndexOf(out, add[i]) < 0) out.push(add[i]);
        for (i = 0; i < old.length; i++) if (jzIndexOf(out, old[i]) < 0) out.push(old[i]);
        JZ_FONT_CANDIDATES[k] = out;
        if (JZ_DATA.fonts && !JZ_DATA.fonts[k]) JZ_DATA.fonts[k] = { label: k, family: add[0], weight: 400, kind: 'custom', extra: false };
    }
    JZ_FONT_CACHE = {};
}

// ---------------------------------------------------------------- style
// spec.style: a JIZURA style key ("noir", "paper", ...) or a whole style object; spec.styleOverride is merged over it.
function mvJzStyle(spec) {
    var base = typeof spec.style === 'object' && spec.style ? spec.style : (JZ_DATA.styles[spec.style || 'noir'] || JZ_DATA.styles.noir);
    var st = mvJzMerge(base, spec.styleOverride || null);
    if (!st.schemes || !st.schemes.length) throw new Error('MVJZ: the style has no colour schemes');
    if (!st.fonts) st.fonts = { display: ['gothic_black'], serif: ['mincho'], body: ['gothic_med'], mono: ['mono'] };
    var roles = ['display', 'serif', 'body', 'mono'];
    for (var i = 0; i < roles.length; i++) if (!st.fonts[roles[i]] || !st.fonts[roles[i]].length) st.fonts[roles[i]] = st.fonts.display || ['gothic_black'];
    return st;
}

// ---------------------------------------------------------------- which parts the pickers may use
// spec.parts = { extra, wa, horror, extra2 (JIZURA's part-set switches), tags: ["calm", ...] (only parts with one of these
//   mood tags), allow: { group: [keys] } (only these; overrides the switches and tags), deny: { group: [keys] },
//   noStrong: true (leave out parts JIZURA marks as strong: crash zooms, hard shakes ...) }
// Explicit fields on a cut are used even when the pickers may not choose them.
function mvJzEnabled(spec) {
    var o = spec.parts || {}, en = {}, g, i, k, ord, ok, m, t, hit;
    for (g = 0; g < JZ_GROUPS.length; g++) {
        var G = JZ_GROUPS[g];
        ord = jzOrder(G); en[G] = {};
        for (i = 0; i < ord.length; i++) {
            k = ord[i];
            if (o.allow && o.allow[G]) ok = jzIndexOf(o.allow[G], k) >= 0;
            else {
                ok = jzRandomOk(o, G, k);
                m = jzMeta(G, k);
                if (ok && o.tags && o.tags.length && m.tags && m.tags.length && G !== 'fx') {
                    hit = false;
                    for (t = 0; t < o.tags.length; t++) if (jzIndexOf(m.tags, o.tags[t]) >= 0) { hit = true; break; }
                    ok = hit;
                }
            }
            if (o.noStrong && jzMeta(G, k).strong) ok = false;
            if (o.deny && o.deny[G] && jzIndexOf(o.deny[G], k) >= 0) ok = false;
            en[G][k] = ok;
        }
    }
    if (en.enter) en.enter.mvSync = false;       // ours: only when a cut asks for "sync": "char"
    return en;
}
function mvJzCheck(g, k, dflt) {
    if (k == null || k === '' || k === 'none') return k;
    if (jzHas(g, k)) return k;
    var f = jzFallback(g, k, dflt);
    mvJzWarn(g + ' "' + k + '" is not built in AE; using ' + f);
    return f;
}

// ---------------------------------------------------------------- char timing
// chars: song times of the non-space glyphs of text -> times (seconds from cut start) for every glyph of text, spaces
// taking the time of the next glyph
function mvJzCharTimes(text, chars, start) {
    var cs = jzChars(text), out = [], nonsp = [], i, j = 0;
    for (i = 0; i < cs.length; i++) if (!/[\s\u3000]/.test(cs[i])) nonsp.push(i);
    if (!chars || !chars.length) return null;
    if (chars.length !== nonsp.length) mvJzWarn('"' + text + '": ' + chars.length + ' char times for ' + nonsp.length + ' glyphs');
    var compact = [];
    for (i = 0; i < nonsp.length; i++) {
        var t = chars[Math.min(i, chars.length - 1)];
        if (typeof t === 'object' && t) t = t.start != null ? t.start : t.t;
        compact.push(Math.max(0, t - start));
    }
    for (i = 0; i < cs.length; i++) {
        while (j < nonsp.length && nonsp[j] < i) j++;
        out.push(compact[Math.min(j, compact.length - 1)]);
    }
    return { all: out, compact: compact };
}

// ---------------------------------------------------------------- plan
function mvJzDecorList(list, rng, seedBase) {
    var out = [], i, d, id;
    for (i = 0; i < list.length; i++) {
        d = list[i]; id = typeof d === 'string' ? d : d.id;
        if (!id || !jzHas('decor', id)) { if (id) mvJzWarn('decor "' + id + '" is not built in AE; skipped'); continue; }
        var base = jzDecorParams(seedBase != null ? new JzRng(jzHash(seedBase, id, i)) : rng, id);
        out.push(typeof d === 'string' ? base : mvJzMerge(base, d));
    }
    return out;
}
// cut decor + the kit (a part the kit already has is not doubled)
function mvJzWithKit(decor, kit) {
    var ids = [], out = [], i;
    for (i = 0; i < kit.length; i++) ids.push(kit[i].id);
    for (i = 0; i < decor.length; i++) if (jzIndexOf(ids, decor[i].id) < 0) out.push(decor[i]);
    return out.concat(kit);
}
function mvJzPlan(spec) {
    if (!spec || !spec.cuts || !spec.cuts.length) throw new Error('MVJZ: the spec has no cuts');
    MVJZ_PLANLOG = [];
    mvJzSetBreaks(spec.cuts);
    mvJzFonts(spec.fontCandidates);
    var W = spec.width || 1920, H = spec.height || 1080, fps = spec.fps || 24, seed = spec.seed || 1;
    var st = mvJzStyle(spec), en = mvJzEnabled(spec);
    var fx = mvJzMerge({ motion: 0.6, glitch: 0.3, chroma: 0.5, decor: 0.5, density: 0.6, texture: 0.6, bgSwitch: 0.35, onTwos: true, flash: true, hud: false }, spec.fx || null);
    var lang = spec.lang || 'ja';
    var plan = { version: 2, generator: 'MVJZ ' + MVJZ_VERSION, title: spec.title || '', artist: spec.artist || '', W: W, H: H, width: W, height: H, fps: fps,
        duration: 0, style: st, styleKey: typeof spec.style === 'string' ? spec.style : 'custom', fx: fx, lines: [], cuts: [], events: [], hud: !!fx.hud,
        lang: lang, centerFree: false, zones: null };
    jzSetLang(lang);
    var hist = [], bgHist = [], fxHist = [], nS = st.schemes.length, schemeIdx = 0, prevLine = null, kitSeed = jzHash(seed, 'kit');
    var kit = spec.kit ? mvJzDecorList(spec.kit, null, kitSeed) : [];
    var cuts = spec.cuts, i, lastEnd = 0;
    for (i = 0; i < cuts.length; i++) {
        var sc = cuts[i], rng = new JzRng(jzHash(seed, i + 1, sc.seed || 0));
        var start = +sc.start, end = +sc.end;
        if (!(end > start)) { mvJzWarn('cut ' + (i + 1) + ' has end <= start; skipped'); continue; }
        var dur = end - start, text = sc.text == null ? '' : String(sc.text), nn = jzCount(text);
        var kind = sc.kind || (text ? 'lyric' : 'interlude'), emph = !!sc.emph, line = sc.line == null ? i : sc.line;
        var lastOfLine = !(i + 1 < cuts.length && (cuts[i + 1].line == null ? i + 1 : cuts[i + 1].line) === line);
        if (nS > 1 && sc.scheme == null && prevLine !== null && line !== prevLine && rng.chance(fx.bgSwitch * (emph ? 1.8 : 1))) schemeIdx = (schemeIdx + 1 + rng.int(0, nS - 2)) % nS;
        var scheme = sc.scheme != null ? sc.scheme % nS : schemeIdx;
        var c;
        if (kind === 'title' || kind === 'interlude') {
            // a title may take a lyric layout (e.g. "vcols" to keep it beside a face); otherwise JIZURA's centred title card
            var lay = kind === 'title' ? (sc.layout && jzHas('layout', sc.layout) && sc.layout !== 'interlude' ? sc.layout : 'title') : 'interlude';
            c = { index: 0, text: kind === 'title' ? (text || plan.title) : (text || plan.title || ''), lineText: '', note: sc.note != null ? sc.note : plan.artist, line: -1,
                start: start, end: end, dur: dur, layout: lay, enter: mvJzCheck('enter', sc.enter || 'blur', 'blur'), exit: mvJzCheck('exit', sc.exit || 'blur', 'blur'), hold: 'still',
                inDur: sc.inDur != null ? sc.inDur : 0.3, outDur: sc.outDur != null ? sc.outDur : 0.3,
                params: mvJzMerge(kind === 'title' ? { font: rng.pick(st.fonts.display) } : { variant: 'quiet', showTitle: false, titleText: '' }, sc.params || null),
                decor: sc.decor ? mvJzDecorList(sc.decor, rng) : (kind === 'interlude' ? jzPickDecor(rng, st, en, { decor: Math.max(0.6, fx.decor) }, 'interlude', hist) : []),
                scheme: scheme, seed: jzHash(seed, i, 405) % 1000000, emph: false, recap: false, words: [], stagger: 0.04,
                treat: 'none', treatP: {}, bg: sc.image ? (sc.bg || 'none') : mvJzCheck('bg', sc.bg || 'none', null), bgP: {}, cam: mvJzCheck('cam', sc.cam || 'push', 'push'), camP: {},
                trans: null, transP: {}, transDur: 0 };
            if (c.bg && c.bg !== 'none') c.bgP = mvJzMerge(jzPlanOf('bg', c.bg, rng, st), sc.bgP || null);
            c.decor = mvJzWithKit(c.decor, kit);
        } else {
            var layout = mvJzCheck('layout', sc.layout, 'center') || jzPickLayout(rng, st, en, nn, dur, hist, emph, !!sc.recap, H > W);
            var enter = mvJzCheck('enter', sc.enter, 'blur') || jzPickEnter(rng, st, en, layout, dur, hist, emph, nn);
            var exit = mvJzCheck('exit', sc.exit, 'blur') || jzPickExit(rng, st, en, layout, dur, lastOfLine, hist);
            var hold = mvJzCheck('hold', sc.hold, 'still') || jzPickHold(rng, en, fx, hist);
            // entrance / exit lengths: JIZURA's own rules (15_plan.jsx), unless the cut gives them
            var inDur = jzClamp(dur * 0.36, 0.12, 0.6);
            if (enter === 'type') inDur = jzClamp(nn * 0.055 + 0.1, 0.15, dur * 0.65);
            if (enter === 'assemble') inDur = jzClamp(dur * 0.45, 0.22, 0.75);
            var mIn = jzTab(jzMeta('enter', enter).inDur, dur, nn); if (mIn != null) inDur = mIn;
            if (enter === 'cut') inDur = 0.12;
            var outDur = exit === 'cut' ? 0 : jzClamp(dur * 0.3, 0.14, 0.55);
            if (/^(explode|fall|drift)$/.test(exit)) outDur = jzClamp(dur * 0.38, 0.25, 0.7);
            var mOut = jzTab(jzMeta('exit', exit).outDur, dur, nn); if (mOut != null) outDur = mOut;
            if (sc.inDur != null) inDur = sc.inDur;
            if (sc.outDur != null) outDur = sc.outDur;
            // readable before the voice: the entrance ends by readBy (song time of the first glyph minus the lead)
            if (sc.readBy != null && enter !== 'cut' && sc.inDur == null) inDur = jzClamp(Math.min(inDur, sc.readBy - start), 0.08, inDur);
            if (inDur + outDur > dur * 0.92) { var f = dur * 0.92 / (inDur + outDur); inDur *= f; outDur *= f; }
            var params = mvJzMerge(jzPlanOf('layout', layout, rng, st, { text: text, n: nn, W: W, H: H, dur: dur }), sc.params || null);
            var decor = sc.decor ? mvJzDecorList(sc.decor, rng) : jzPickDecor(rng, st, en, fx, layout, hist);
            decor = mvJzWithKit(decor, kit);
            var treat = mvJzCheck('treat', sc.treat, 'none') || jzPickTreat(rng, st, en, fx, layout, emph, hist);
            var treatP = treat && treat !== 'none' ? mvJzMerge(jzPlanOf('treat', treat, rng, st), sc.treatP || null) : {};
            var bg;
            if (sc.bg != null) bg = mvJzCheck('bg', sc.bg, null) || 'none';
            else if (sc.image) bg = 'none';                       // the illustration is the background
            else { bg = jzPickBg(rng, st, en, fx, bgHist); var LM = jzMeta('layout', layout); if (LM.busy && !jzMeta('bg', bg).subtle) bg = 'none'; }
            bgHist.push(bg);
            var bgP = bg && bg !== 'none' ? mvJzMerge(jzPlanOf('bg', bg, rng, st), sc.bgP || null) : {};
            var cam = mvJzCheck('cam', sc.cam, 'push') || jzPickCam(rng, st, en, fx, layout, emph, hist);
            var camP = mvJzMerge(jzPlanOf('cam', cam, rng, st), sc.camP || null);
            var prevCut = plan.cuts[plan.cuts.length - 1], trans = null, transP = {}, transDur = 0;
            if (prevCut && Math.abs(prevCut.end - start) < 0.06 && prevCut.layout !== 'interlude' && sc.trans !== false && sc.trans !== 'none') {
                if (sc.trans) trans = mvJzCheck('trans', sc.trans, null);
                else if (spec.autoTrans !== false && dur > 0.5) trans = jzPickTrans(rng, st, en, fx, emph, hist);
                if (trans) {
                    transDur = sc.transDur != null ? sc.transDur : jzClamp(jzMeta('trans', trans).dur || 0.35, 0.12, Math.min(0.6, dur * 0.45));
                    // the new screen is uncovered by readBy: a wipe still running when the voice starts hides part of the line
                    if (sc.transDur == null && sc.readBy != null && transDur > sc.readBy - start) transDur = Math.max(0.12, sc.readBy - start);
                    transP = mvJzMerge(jzPlanOf('trans', trans, rng, st), sc.transP || null);
                    enter = 'cut'; inDur = 0.12; prevCut.exit = 'cut'; prevCut.outDur = 0;
                }
            }
            c = { index: 0, text: text, lineText: sc.lineText || text, note: sc.note || null, line: line, start: start, end: end, dur: dur,
                layout: layout, enter: enter, exit: exit, hold: hold, inDur: inDur, outDur: outDur, params: params, decor: decor, scheme: scheme,
                seed: jzHash(seed, i, sc.seed || 0) % 1000000, emph: emph, recap: !!sc.recap, words: jzChunk(text), stagger: sc.stagger != null ? sc.stagger : rng.range(0.025, 0.06),
                treat: treat || 'none', treatP: treatP, bg: bg, bgP: bgP, cam: cam, camP: camP, trans: trans, transP: transP, transDur: transDur };
            var dids = []; for (var q = 0; q < decor.length; q++) dids.push(decor[q].id);
            hist.push({ layout: layout, enter: enter, exit: exit, hold: hold, treat: c.treat, cam: cam, trans: trans, decor: dids });
            if (sc.chars && sc.sync) {
                var ct = mvJzCharTimes(text, sc.chars, start);
                if (ct) { c.mvSync = sc.sync === 'char' ? 'char' : 'word'; c.mvCharT = ct.compact; c.mvSyncStyle = sc.syncStyle || 'fade'; c.mvSyncDur = sc.syncDur || 0.12;
                          c.mvLead = sc.lead != null ? sc.lead : (spec.lead != null ? spec.lead : 0.06);
                          mvJzKeepWhole(c, sc, spec); }
            } else if (sc.chars && spec.keepWhole !== false) mvJzWholeScreen(c, sc, spec, mvJzCharTimes(text, sc.chars, start));
            if (spec.autoEvents !== false) mvJzAutoEvents(plan, c, rng, st, en, fx, fxHist, emph, line !== prevLine && !!sc.impact);
        }
        c.mvImage = sc.image || null;
        if (sc.zone && sc.zone.w > 0 && sc.zone.h > 0) {
            c.zone = { x: Math.round(+sc.zone.x), y: Math.round(+sc.zone.y), w: Math.round(+sc.zone.w), h: Math.round(+sc.zone.h), side: sc.zone.side || 'zone' };
            plan.centerFree = true;
        }
        c.mvBehind = !!sc.behind;
        c.mvShade = sc.shade != null ? sc.shade : (spec.shade != null ? spec.shade : null);
        c.mvShift = sc.shift || null;
        c.mvBlood = sc.blood || null;
        plan.cuts.push(c);
        if (c.line >= 0 && line !== prevLine) plan.lines.push({ index: plan.lines.length, text: c.lineText, start: start, end: end, visEnd: end, note: c.note, impact: !!sc.impact });
        else if (c.line >= 0 && plan.lines.length) { var PL = plan.lines[plan.lines.length - 1]; PL.end = end; PL.visEnd = end; }
        if (c.line >= 0) prevLine = line;
        if (end > lastEnd) lastEnd = end;
    }
    plan.cuts.sort(function (a, b) { return a.start - b.start; });
    for (i = 0; i < plan.cuts.length; i++) plan.cuts[i].index = i;
    var ex = spec.events || [];
    for (i = 0; i < ex.length; i++) {
        var e = ex[i], known = { chroma: 1, slice: 1, block: 1, shake: 1, flash: 1, invert: 1, zoom: 1, mosaic: 1 };
        if (!known[e.type] && !jzHas('fx', e.type)) { mvJzWarn('event "' + e.type + '" is not built in AE; skipped'); continue; }
        var EM = jzMeta('fx', e.type);
        plan.events.push({ t: +e.t, type: e.type, amp: e.amp != null ? e.amp : (EM.amp || 1), dur: e.dur != null ? e.dur : (EM.dur || 3) / 24 });
    }
    plan.events.sort(function (a, b) { return a.t - b.t; });
    plan.duration = spec.duration || (lastEnd + 0.5);
    if (spec.keyBg) plan.keyBg = spec.keyBg;
    return plan;
}
// a sung line is whole on screen before it leaves (mv-rules-general: readable 0.25 s + 0.1 s per glyph after it, at most 1.4 s):
// the exit is shortened (or made a cut) so it starts after the last glyph is readable, and a glyph sung too close to the
// switch is shown earlier. spec.keepWhole: false turns this off; spec.readHold (0.25) / spec.readPer (0.1) / spec.readMax (1.4).
function mvJzKeepWhole(c, sc, spec) {
    if (spec.keepWhole === false || !c.mvCharT || !c.mvCharT.length) return;
    var T = c.mvCharT, n = T.length, hold = spec.readHold != null ? spec.readHold : 0.25, per = spec.readPer != null ? spec.readPer : 0.1,
        cap = spec.readMax != null ? spec.readMax : 1.4, lead = c.mvLead || 0, k, moved = 0;
    var room = c.dur - (T[n - 1] - lead + hold);
    if (sc.outDur == null && c.exit !== 'cut' && c.outDur > room) {
        if (room >= 0.15) c.outDur = room; else { c.exit = 'cut'; c.outDur = 0; }
    }
    var exitAt = c.dur - (c.outDur || 0), floor = Math.min(c.inDur || 0, exitAt * 0.5);
    for (k = n - 1; k >= 0; k--) {
        var lim = exitAt - Math.min(cap, hold + per * (n - 1 - k)) + lead;
        if (T[k] > lim) { T[k] = Math.max(lim, floor); moved++; }
    }
    for (k = 1; k < n; k++) if (T[k] < T[k - 1]) T[k] = T[k - 1];
    if (moved) MVJZ_PLANLOG.push('cut at ' + jzN(c.start) + ': ' + moved + ' glyph(s) shown early to stay readable');
}
// a line shown as one screen (no sync): every glyph is in by readBy (the per-glyph / per-layer stagger is squeezed into
// the time before the voice; mv-rules-general "the whole screen at once"), and the exit waits until the last glyph is sung
function mvJzWholeScreen(c, sc, spec, ct) {
    if (!ct) return;
    var T = ct.compact, n = T.length, k;
    if (sc.readBy != null && sc.stagger == null) {
        // a 'cut' entrance (also the one a transition forces) still shows glyphs / layers one stagger apart
        var avail = (+sc.readBy - c.start) - (c.enter === 'cut' ? 0 : (c.inDur || 0));
        c.stagger = jzClamp(avail / (n + 6), 0.004, c.stagger || 0.04);
    }
    var room = c.dur - (T[n - 1] + (spec.wholeHold != null ? spec.wholeHold : 0.1));
    if (sc.outDur == null && c.exit !== 'cut' && c.outDur > room) {
        if (room >= 0.15) c.outDur = room; else { c.exit = 'cut'; c.outDur = 0; }
    }
}
// the per-cut effect events of JIZURA's planner (15_plan.jsx), for cuts we place ourselves
function mvJzAutoEvents(plan, c, rng, st, en, fx, fxHist, emph, impactStart) {
    var F = 1 / 24, cs = c.start, dur = c.dur, g = fx.glitch * (st.glitchBoost || 1);
    function ev(t, type, amp, d) { plan.events.push({ t: t, type: type, amp: amp, dur: d }); }
    if (en.fx.chroma !== false) ev(cs, 'chroma', 1.4 + rng.range(0, 2) * fx.chroma + (emph ? 2.5 : 0), 0.25);
    if (en.fx.slice !== false && rng.chance(g * 0.5 + (emph ? 0.3 : 0))) ev(cs, 'slice', 0.6 + rng.range(0, 0.8) * g + (emph ? 0.5 : 0), rng.pick([2, 3, 4]) * F);
    if (en.fx.block !== false && rng.chance(g * 0.22)) ev(cs + rng.range(0, 0.05), 'block', 0.5 + g, rng.pick([2, 4]) * F);
    if (en.fx.shake !== false && (emph || rng.chance(fx.motion * 0.18))) ev(cs, 'shake', (emph ? 1 : 0.5) * fx.motion, 0.3);
    if (en.fx.flash !== false && fx.flash && impactStart) ev(cs, 'flash', 1, 3 * F);
    if (en.fx.invert !== false && rng.chance(0.035 * g)) ev(cs, 'invert', 1, 2 * F);
    if (en.fx.zoom !== false && ((emph && rng.chance(0.6)) || rng.chance(0.06 * fx.motion))) ev(cs, 'zoom', 0.7 + 0.5 * fx.motion, 0.22);
    if (en.fx.mosaic !== false && rng.chance(0.04 * g)) ev(cs, 'mosaic', 1, 3 * F);
    if (en.fx.slice !== false && dur > 0.8 && rng.chance(g * 0.4)) ev(cs + rng.range(0.35, 0.8) * dur, 'slice', 0.4 + g * 0.4, 2 * F);
    if (plan.cuts.length > 0) {
        var pe = jzPickFx(rng, st, en, fx, emph, fxHist, 'edge');
        if (pe) { var M1 = jzMeta('fx', pe); ev(cs - (M1.pre ? M1.pre * F : 0), pe, (M1.amp || 1) * (0.7 + 0.5 * g + (emph ? 0.3 : 0)), (M1.dur || 4) * F); fxHist.push(pe); }
    }
    if (dur > 1.1) { var pm = jzPickFx(rng, st, en, fx, emph, fxHist, 'mid'); if (pm) { var M2 = jzMeta('fx', pm); ev(cs + rng.range(0.4, 0.75) * dur, pm, (M2.amp || 1) * (0.5 + 0.4 * g), (M2.dur || 3) * F); } }
}

// ---------------------------------------------------------------- sync: text layers follow the sung glyphs
function mvJzLayerText(L) {
    try { return String(L.property('ADBE Text Properties').property('ADBE Text Document').value.text); } catch (e) { return null; }
}
function mvJzCompact(s) { return String(s).replace(/[\s\u3000]+/g, ''); }
// glyph offset of a text layer inside the cut's lyric (non-space glyphs), or -1. A text that occurs more than once
// ("A B A") takes the first occurrence no earlier layer of this cut has taken; copies of a text taken already (repeats,
// echoes) share its first occurrence.
function mvJzOffset(c, txt) {
    if (!txt) return -1;
    var S = '\u0001', a = S + jzChars(mvJzCompact(c.text)).join(S) + S, b = jzChars(mvJzCompact(txt)).join(S);
    if (!b) return -1;
    b = S + b + S;
    var used = c.mvUsed || (c.mvUsed = {}), first = -1, p = a.indexOf(b), off;
    while (p >= 0) {
        off = a.substr(0, p + 1).split(S).length - 2;
        if (first < 0) first = off;
        if (!used[off]) { used[off] = true; return off; }
        p = a.indexOf(b, p + 1);
    }
    return first;
}
var mvJzMotion0 = jzMotion;
jzMotion = function (ctx, L, o) {
    var c = ctx.cut;
    if (!c || !c.mvSync || !c.mvCharT || (o && o.text === false)) return mvJzMotion0(ctx, L, o);
    var txt = mvJzLayerText(L), off = mvJzOffset(c, txt);
    if (off < 0) return mvJzMotion0(ctx, L, o);
    var o2 = {}, k;
    for (k in o) if (o.hasOwnProperty(k)) o2[k] = o[k];
    // a layer is fully in (readable) "lead" seconds before its first glyph is sung: it starts lead + entrance earlier
    var lead = c.mvLead || 0, D = Math.max(0.03, c.mvSyncDur || 0.12);
    var d = Math.max(0, c.mvCharT[Math.min(off, c.mvCharT.length - 1)] - lead - (c.inDur || 0)), s0 = c.stagger;
    o2.mi = d > 0.0005 ? 1 : 0;
    if (c.mvSync === 'char') {
        var cs = jzChars(txt), ts = [], j = off, i;
        for (i = 0; i < cs.length; i++) {           // every character of the layer (AE's textIndex counts spaces too)
            ts.push(jzN(Math.max(0, c.mvCharT[Math.min(j, c.mvCharT.length - 1)] - lead - D)));
            if (!/[\s\u3000\r\n]/.test(cs[i])) j++;
        }
        c.mvTS = '[' + ts.join(',') + ']';
        o2.enter = 'mvSync'; o2.mi = 0;
    }
    c.stagger = d;
    try { return mvJzMotion0(ctx, L, o2); }
    finally { c.stagger = s0; c.mvTS = null; }
};
// every glyph appears at its own sung time (cut-relative times in c.mvTS); styles: fade, pop, drop, rise, blur
jzReg('enter', 'mvSync', { selfHide: true, apply: function (m) {
    var c = m.c, D = jzN(Math.max(0.03, c.mvSyncDur || 0.12)), sty = c.mvSyncStyle || 'fade', sz = m.size;
    var core = m.HD + 'var TS=' + (c.mvTS || '[0]') + ';var i=Math.min(textIndex-1,TS.length-1);var x=cl((time-TS[i])/' + D + ');';
    jzAnimator(m.L, 'MV Sync Hide', [['ADBE Text Opacity', 0]], core + 'time<TS[i]?100:(1-oc(x))*100');
    if (sty === 'pop') jzAnimator(m.L, 'MV Sync Pop', [['ADBE Text Scale 3D', [0, 0, 100]]], core + 'x<=0?100:(1-ob(x,2.2))*100');
    else if (sty === 'drop') jzAnimator(m.L, 'MV Sync Drop', [['ADBE Text Position 3D', [0, -0.35 * sz, 0]]], core + '(1-oe(x))*100');
    else if (sty === 'rise') jzAnimator(m.L, 'MV Sync Rise', [['ADBE Text Position 3D', [0, 0.3 * sz, 0]]], core + '(1-oe(x))*100');
    else if (sty === 'blur') jzAnimator(m.L, 'MV Sync Blur', [['ADBE Text Blur', [14, 14]]], core + '(1-oc(x))*100');
} });

// ---------------------------------------------------------------- line breaks on phrase boundaries
// A cut may carry "breaks": indices of the non-space glyphs of its text where a new line may start (phrase boundaries;
// tools/jz_spec.py makes them with BudouX). JIZURA breaks a line by kana / kanji changes and cuts vertical columns by
// count, which can split a word (kaori -> ka / ori) or leave one glyph alone in a column; with the hints a break falls
// on a phrase boundary whenever one fits. Texts without hints break as JIZURA does.
var MVJZ_BREAKS = {};
function mvJzSetBreaks(cuts) {
    MVJZ_BREAKS = {};
    for (var i = 0; i < cuts.length; i++) {
        var c = cuts[i];
        if (c && c.text && c.breaks && c.breaks.length) MVJZ_BREAKS['k' + mvJzCompact(c.text)] = c.breaks;
    }
}
function mvJzBreaksOf(text) { var k = 'k' + mvJzCompact(text); return MVJZ_BREAKS.hasOwnProperty(k) ? MVJZ_BREAKS[k] : null; }
// text -> lines: about nWant lines (one fewer or one more when that keeps the breaks on phrase boundaries), as even as
// can be, longer than maxPer only when that saves a break inside a phrase (the layouts fit the text to their box), no
// line starting with a small kana / closing mark
function mvJzHintLines(text, maxPer, hints, nWant) {
    var arr = jzChars(text), n = arr.length, fi = [], ok = {}, cand = [], k, i, f = 0;
    for (k = 0; k <= n; k++) { fi.push(f); if (k < n && !/[\s\u3000\r\n]/.test(arr[k])) f++; }
    for (i = 0; i < hints.length; i++) ok['p' + hints[i]] = true;
    for (k = 1; k < n; k++) {
        if (/[\s\u3000\r\n]/.test(arr[k])) continue;
        cand.push({ k: k, good: ok['p' + fi[k]] === true || /[\s\u3000]/.test(arr[k - 1]),
            bad: jzIsNoStart(arr, k) || '\u3063\u3083\u3085\u3087\u3041\u3043\u3045\u3047\u3049\u30c3\u30e3\u30e5\u30e7\u30fc\u3001\u3002\u2026'.indexOf(arr[k]) >= 0 });
    }
    function solve(nL) {
        var ideal = f / nL, memo = {};
        function lineCost(g) { var ov = Math.max(0, g - maxPer); return (g - ideal) * (g - ideal) + ov * ov * 8; }
        function best(s, l) {
            if (l === 1) return { c: lineCost(fi[n] - fi[s]), cuts: [] };
            var key = s + '_' + l;
            if (memo[key]) return memo[key];
            var r = { c: 1e12, cuts: [] };
            for (var j = 0; j < cand.length; j++) {
                var cd = cand[j], g = fi[cd.k] - fi[s];
                if (cd.k <= s || g < 1) continue;
                var sub = best(cd.k, l - 1), cost = lineCost(g) + (cd.good ? 0 : 80) + (cd.bad ? 400 : 0) + sub.c;
                if (cost < r.c) r = { c: cost, cuts: [cd.k].concat(sub.cuts) };
            }
            memo[key] = r;
            return r;
        }
        return best(0, nL);
    }
    var nL = Math.max(1, Math.min(nWant, f)), r = solve(nL), d, r2;
    for (d = -1; d <= 1; d += 2) {
        if (nL + d < 1 || nL + d > f) continue;
        r2 = solve(nL + d); r2.c += 12;
        if (r2.c < r.c) r = r2;
    }
    var cuts = [0].concat(r.cuts).concat([n]), out = [];
    for (i = 0; i < cuts.length - 1; i++) out.push(jzTrim(arr.slice(cuts[i], cuts[i + 1]).join('')));
    return out;
}
var mvJzSplit0 = jzSplitLines;
jzSplitLines = function (text, maxPer) {
    var h = text ? mvJzBreaksOf(text) : null;
    if (!h || jzIsLatinText(text)) return mvJzSplit0(text, maxPer);
    var n = jzChars(text).length;
    if (n <= maxPer) return text;
    return mvJzHintLines(text, maxPer, h, Math.ceil(n / maxPer)).join('\r');
};
// vertical columns ("split" variant) on phrase boundaries, sized by the longest column
var mvJzVcols0 = JZ_REG.layout.vcols.build;
JZ_REG.layout.vcols.build = function (ctx) {
    var W = ctx.W, H = ctx.H, sc = ctx.sc, c = ctx.cut, text = c.text.replace(/[\s\u3000]+/g, ''), n = jzCount(text), h = mvJzBreaksOf(c.text);
    var variant = jzP(ctx, 'variant', n <= 5 ? 'repeat' : 'split');
    if (!h || (variant === 'repeat' && n <= 9)) return mvJzVcols0(ctx);
    var font = jzFontOf(ctx, 'font', 'serif'), bb = null, i, mx = 1;
    var perCol = Math.max(2, Math.min(jzP(ctx, 'perCol', 4) + 1, Math.ceil(n / Math.ceil(n / 7))));
    var colsA = n <= perCol ? [text] : mvJzHintLines(text, perCol, h, Math.ceil(n / perCol));
    for (i = 0; i < colsA.length; i++) mx = Math.max(mx, jzCount(colsA[i]));
    var sz = Math.min(H * 0.74 / (mx * 1.03), W * 0.8 / (colsA.length * 1.4)), top = H / 2 - mx * sz * 1.03 / 2;
    for (i = 0; i < colsA.length; i++) {
        var x = W / 2 + ((colsA.length - 1) / 2 - i) * sz * 1.4;
        var cL = jzText(ctx, jzVertical(colsA[i]), { font: font, size: sz, color: sc.fg, x: x, y: 0, leading: sz * 1.03 });
        var hh = jzSize(cL)[1]; jzXf(cL, 'ADBE Position').setValue([x, top + hh / 2]);
        jzAnimate(ctx, cL, { size: sz, mi: i * 3 });
        bb = jzUnion(bb, jzBB(cL));
    }
    return bb;
};

// mixed (sizes by kind of glyph, two rows for a long line): JIZURA's own code (ae/30_layouts.jsx, v0.13.0, MIT) with the
// rows broken on a phrase boundary instead of the exact middle
JZ_REG.layout.mixed.build = function (ctx) {
    var W = ctx.W, H = ctx.H, sc = ctx.sc, c = ctx.cut, seed = c.seed;
    // Latin lyrics keep the spaces between words and break rows between words (same as the browser)
    var srcT = jzTrim(c.text).replace(/[\s\u3000]+/g, ' '), latin = jzIsLatinText(srcT) && srcT.indexOf(' ') > 0, rowChars = [], n = 0, off = 0, r, i;
    if (latin) {
        var len = jzChars(srcT).length, parts = (len > 9 ? jzSplitLines(srcT, Math.ceil(len / (len > 30 ? 3 : 2))) : srcT).split('\r');
        for (r = 0; r < parts.length; r++) rowChars.push(jzChars(parts[r]));
    } else {
        var chars = jzChars(srcT.replace(/ /g, '')), per = Math.ceil(chars.length / (chars.length > 9 ? 2 : 1)), hm = mvJzBreaksOf(c.text), hl;
        if (chars.length > 9 && hm) { hl = mvJzHintLines(chars.join(''), per, hm, 2); for (r = 0; r < hl.length; r++) rowChars.push(jzChars(hl[r])); }   // MVJZ: rows on phrases
        else if (chars.length > 9) { rowChars.push(chars.slice(0, per)); rowChars.push(chars.slice(per)); } else rowChars.push(chars);
    }
    var rows = rowChars.length;
    for (r = 0; r < rows; r++) n += rowChars[r].length;
    var fB = jzFontOf(ctx, 'fontBig', 'display'), fS = jzFontOf(ctx, 'fontSmall', 'serif'), smallK = jzP(ctx, 'smallK', 0.52), rotA = jzP(ctx, 'rotAmp', 6), mode = jzP(ctx, 'mode', 'line');
    var bb = null;
    for (r = 0; r < rows; off += rowChars[r].length, r++) {
        var row = rowChars[r], Ls = [], ks = [], widths = [], sum = 0;
        for (i = 0; i < row.length; i++) {
            var ch = row[i], gi = off + i;
            if (ch === ' ') { Ls.push(null); ks.push(0.8); widths.push(26); sum += 26; continue; }
            var k = jzIsKanji(ch) ? 1 : jzIsKata(ch) ? 0.88 : jzIsLatin(ch) ? 0.8 : jzIsPunct(ch) ? 0.42 : smallK + jzR(seed, gi, 3) * 0.14;
            var font = (jzIsKanji(ch) || jzIsKata(ch)) ? fB : (jzR(seed, gi, 4) < 0.55 ? fS : fB);
            var L = jzText(ctx, ch, { font: font, size: 100 * k, color: sc.fg, x: 0, y: 0 });
            var sz = jzSize(L); Ls.push(L); ks.push(k); widths.push(Math.max(sz[0], 100 * k * 0.6)); sum += widths[i];
        }
        if (!sum) continue;
        var s = Math.min(W * 0.86 / sum, (H * (rows > 2 ? 0.24 : rows > 1 ? 0.3 : 0.4)) / 100);
        var x = W / 2 - sum * s / 2, base = 100 * s, baseline = H / 2 + base * 0.38 + (r - (rows - 1) / 2) * base * 1.05;
        for (i = 0; i < Ls.length; i++) {
            if (!Ls[i]) { x += widths[i] * s; continue; }
            var gi2 = off + i, src = Ls[i].property('ADBE Text Properties').property('ADBE Text Document'), td = src.value;
            td.fontSize = 100 * ks[i] * s; if (gi2 === (jzP(ctx, 'accentIdx', 99) % n) && !jzIsKanji(row[i])) td.fillColor = jzHex(sc.accent);
            src.setValue(td); jzAnchor(Ls[i]);
            var size = 100 * ks[i] * s, y = baseline - size / 2 + (jzR(seed, gi2, 5) * 2 - 1) * base * 0.06;
            if (mode === 'stair') y += (i - (Ls.length - 1) / 2) * base * 0.12;
            if (mode === 'wave') y += Math.sin(i * 1.1) * base * 0.1;
            jzXf(Ls[i], 'ADBE Position').setValue([x + widths[i] * s / 2, y]);
            jzXf(Ls[i], 'ADBE Rotate Z').setValue((jzR(seed, gi2, 6) * 2 - 1) * rotA);
            jzMotion(ctx, Ls[i], { size: size, mi: gi2 });
            bb = jzUnion(bb, jzBB(Ls[i]));
            x += widths[i] * s;
        }
    }
    return bb;
};
// ---------------------------------------------------------------- after the build: illustrations under the lyric
function mvJzImport(path) {
    if (MVJZ_IMG[path]) return MVJZ_IMG[path];
    var f = new File(path);
    if (!f.exists) throw new Error('MVJZ: image not found: ' + path);
    var it = app.project.importFile(new ImportOptions(f));
    MVJZ_IMG[path] = it;
    return it;
}
function mvJzFindLayer(C, name) { for (var i = 1; i <= C.numLayers; i++) if (C.layer(i).name === name) return C.layer(i); return null; }
// wrapper comps of the built project, by cut index (main-comp layers are named "001 lyric..." with the wrapper as source)
function mvJzWrappers(comp) {
    var out = {}, i, L, m;
    for (i = 1; i <= comp.numLayers; i++) {
        L = comp.layer(i);
        m = /^(\d{3}) /.exec(L.name);
        if (m && L.source && L.source.numLayers != null) out[parseInt(m[1], 10) - 1] = { layer: L, comp: L.source };
    }
    return out;
}
// image = "path" or { path, focus: [x, y] (0..1 point of the picture kept in the centre), zoom: 1 (extra cover factor),
//   cam: { zoom: %/s (default 0.75, negative = pull out), rot: deg/s (0.3), pan: [px/s, px/s] at 1920 wide ([12, 0]) } | false,
//   keepPaper: true, opacity: 100 }
function mvJzPlaceImage(wc, cut, sc, W, H, spec) {
    var im = typeof cut.mvImage === 'string' ? { path: cut.mvImage } : cut.mvImage, item = mvJzImport(im.path);
    var bgL = mvJzFindLayer(wc, 'JZ BG');
    var L = wc.layers.add(item);
    L.name = 'MV Art';
    if (bgL) L.moveBefore(bgL); else L.moveToEnd();
    var dur = wc.duration;
    try { L.startTime = 0; L.inPoint = 0; L.outPoint = dur; } catch (eo) {}
    var iw = item.width || W, ih = item.height || H;
    var defCam = spec.imageCam != null ? spec.imageCam : { zoom: 0.75, rot: 0.3, pan: [12, 0] };
    var cam = im.cam === false ? { zoom: 0, rot: 0, pan: [0, 0] } : mvJzMerge(defCam, im.cam || null);
    var rng = new JzRng(jzHash(cut.seed, 'art'));
    var dirs = rng.chance(0.5) ? 1 : -1, ux = W / 1920;
    var rot = (cam.rot || 0) * dur * (im.cam && im.cam.rot != null ? 1 : dirs);
    var pan = cam.pan || [0, 0], px = pan[0] * ux * dur * (im.cam && im.cam.pan ? 1 : -dirs), py = (pan[1] || 0) * ux * dur;
    var z = (cam.zoom || 0) / 100 * dur;
    // cover the frame through the whole move: rotation needs cos + aspect * sin, the pan needs its distance on each side
    var th = Math.abs(rot) * Math.PI / 180, need = Math.cos(th) + Math.max(W, H) / Math.min(W, H) * Math.sin(th);
    var cover = Math.max((W + 2 * Math.abs(px)) / iw, (H + 2 * Math.abs(py)) / ih) * need * 100 * (im.zoom || 1);
    var fo = im.focus || [0.5, 0.5];
    var A = jzXf(L, 'ADBE Anchor Point'), P = jzXf(L, 'ADBE Position'), S = jzXf(L, 'ADBE Scale'), R = jzXf(L, 'ADBE Rotate Z');
    // keep the focus point where the frame (plus the pan and the rotation) still lies inside the picture
    var s0 = cover / 100, halfW = (W / 2 + Math.abs(px) / 2) * need / s0, halfH = (H / 2 + Math.abs(py) / 2) * need / s0;
    A.setValue([jzClamp(iw * fo[0], Math.min(halfW, iw / 2), Math.max(iw - halfW, iw / 2)), jzClamp(ih * fo[1], Math.min(halfH, ih / 2), Math.max(ih - halfH, ih / 2))]);
    var s1 = z >= 0 ? cover : cover * (1 - z), s2 = z >= 0 ? cover * (1 + z) : cover;
    if (dur > 0 && (z !== 0 || rot !== 0 || px !== 0 || py !== 0)) {
        S.setValueAtTime(0, [s1, s1]); S.setValueAtTime(dur, [s2, s2]);
        P.setValueAtTime(0, [W / 2 - px / 2, H / 2 - py / 2]); P.setValueAtTime(dur, [W / 2 + px / 2, H / 2 + py / 2]);
        if (rot !== 0) { R.setValueAtTime(0, -rot / 2); R.setValueAtTime(dur, rot / 2); }
    } else { S.setValue([cover, cover]); P.setValue([W / 2, H / 2]); }
    if (im.opacity != null) jzXf(L, 'ADBE Opacity').setValue(im.opacity);
    mvJzShade(wc, cut, sc, W, H, spec, L);
    if (im.keepPaper === false) { var pp = mvJzFindLayer(wc, 'JZ Paper'); if (pp) pp.enabled = false; }
    return L;
}
// shade between picture (or footage) and lyric (rule 2026-11-18: the picture stays clear, only the area under the lyric darkens).
//   "halo" (default): a blurred, filled copy of the cut's lyric under it, dark under light text and light under dark
//   "cloud": the same, but from the lyric alone (no decor), spread first (2 x Simple Choker) and blurred wider, so the
//            whole line sits in a soft shade (v2 of 黒薔薇: the halo left 10-40 % of the lyric on light background)
//   "full": a solid over the whole picture. shade = number (opacity) | { mode, color, opacity, blur, spread (px at 1080) } | false
// under: the layer the shade goes right above (the picture); null = the bottom of the wrapper (footage mode).
// With a zone, the lyric is the "stage (...)" layer instead of "content".
function mvJzShade(wc, cut, sc, W, H, spec, under) {
    var sh = cut.mvShade, light = jzLum(sc.fg) > 0.5;
    if (sh === false || sh === 0) return null;
    var so = sh && typeof sh === 'object' ? sh : {}, mode = so.mode || spec.shadeMode || 'halo', cl = mode === 'cloud';
    var col = so.color || (light ? '#000000' : '#ffffff');
    var op = typeof sh === 'number' ? sh : (so.opacity != null ? so.opacity : (cl ? (light ? 80 : 70) : mode === 'halo' ? (light ? 75 : 70) : (light ? 32 : 30)));
    var CL = null, i;
    if (mode === 'halo' || cl) {
        CL = mvJzFindLayer(wc, 'content');
        if (!CL) for (i = 1; i <= wc.numLayers; i++) if (/^stage \(/.test(wc.layer(i).name)) { CL = wc.layer(i); break; }
    }
    function place(X) { if (under) X.moveBefore(under); else X.moveToEnd(); }
    if (CL) {
        var HL = CL.duplicate();
        HL.name = 'MV Halo';
        place(HL);
        if (cl) {
            try {          // the lyric without the decor layers (MV_DECOR): corners and running heads get no cloud
                var hs = CL.source.duplicate(), hi;
                hs.name = CL.source.name + ' halo';
                try { hs.parentFolder = CL.source.parentFolder; } catch (ef) {}
                for (hi = 1; hi <= hs.numLayers; hi++) if (mvJzHasTag(hs.layer(hi), 'MV_DECOR')) hs.layer(hi).enabled = false;
                HL.replaceSource(hs, false);
            } catch (eh) { mvJzWarn('cut ' + (cut.index + 1) + ' cloud source: ' + eh.toString()); }
        }
        var fe = jzEffect(HL, 'ADBE Fill', 'MV Halo Fill'); jzEP(fe, 3, jzHex(col)); jzEP(fe, 7, 1);
        if (cl) {
            var sp = (so.spread != null ? so.spread : 24) * H / 1080;
            for (var ci2 = 0; ci2 < 2; ci2++) { var ch = jzEffect(HL, 'ADBE Simple Choker', 'MV Cloud Spread ' + (ci2 + 1)); jzEP(ch, 2, -sp / 2); }
        }
        var bl = jzEffect(HL, 'ADBE Gaussian Blur 2', 'MV Halo Blur'); jzEP(bl, 1, (so.blur != null ? so.blur : (cl ? 70 : 46)) * H / 1080); jzEP(bl, 3, 0);
        jzXf(HL, 'ADBE Opacity').setValue(op);
        return HL;
    }
    var SL = wc.layers.addSolid(jzHex(col), 'MV Shade', W, H, 1, wc.duration);
    place(SL);
    jzXf(SL, 'ADBE Opacity').setValue(op);
    return SL;
}
// shift = { x, y, s }: moves the cut's lyric (its camera null, so the content, its ghosts and the halo made from it) by
// x * W and y * H and scales it by s (static, before the camera's own moves). Used to put a line on a dark part of the
// picture instead of darkening the picture under it (rule 2026-11-13: no black rims; move the lyric to a dark area).
// Only the lyric and the parts built on it move: the decor (kit corners, running head, petals...) stays where the
// layout put it. jzDecorate is wrapped so the layers it adds carry the tag MV_DECOR in their comment (JIZURA keeps its
// own tags there too, e.g. JZ_NOGHOST, and reads them with indexOf: tags are appended, never replaced).
function mvJzTag(L, tag) { try { var c = String(L.comment || ''); if (c.indexOf(tag) < 0) L.comment = (c ? c + ' ' : '') + tag; } catch (e) {} }
function mvJzHasTag(L, tag) { try { return String(L.comment || '').indexOf(tag) >= 0; } catch (e) { return false; } }
var mvJzDecorate0 = jzDecorate;
jzDecorate = function (ctx, bb) {
    var C = ctx.comp, i;
    for (i = 1; i <= C.numLayers; i++) mvJzTag(C.layer(i), 'MV_PRE');
    var r = mvJzDecorate0(ctx, bb);
    for (i = 1; i <= C.numLayers; i++) if (!mvJzHasTag(C.layer(i), 'MV_PRE')) mvJzTag(C.layer(i), 'MV_DECOR');
    return r;
};
// No numbering labels (rule 2026-11-20, 凌さん: "No." and numbers whose meaning is unclear are not wanted). JIZURA
// prints line numbers, cut folios, "No.xx", timecodes and counters as labels in many layouts and decor; with
// spec.noNumbers (on unless false) those text layers are switched off after they are built, so every pick, position and
// random draw stays as planned and only the numbers vanish. A label is a text layer with a digit, "No." or "№" that is
// not part of the lyric itself. tyRunningHead (line number + line, and the cut folio with its rules) is numbering as a
// whole, so all its layers go off. JIZURA's tidy pass (jzTidyComp) then removes the switched-off layers.
var MVJZ_NO_NUMBERS = true;
function mvJzNumberLabel(ctx, str) {
    var s = String(str == null ? '' : str);
    if (!/[0-9\uFF10-\uFF19\u2116]|No\./.test(s)) return false;
    var c = ctx && ctx.cut ? ctx.cut : {}, t = jzStrip(s);
    var lyr = jzStrip(String(c.lineText || '')) + '\n' + jzStrip(String(c.text || ''));
    return !(t && lyr.indexOf(t) >= 0);
}
var mvJzText0 = jzText;
jzText = function (ctx, str, o) {
    var L = mvJzText0(ctx, str, o);
    if (MVJZ_NO_NUMBERS && mvJzNumberLabel(ctx, str)) { try { L.enabled = false; mvJzTag(L, 'MV_NONUMBER'); } catch (e) {} }
    return L;
};
if (JZ_REG.decor && JZ_REG.decor.tyRunningHead) (function (def) {
    var b0 = def.build;
    def.build = function (ctx, bb, d) {
        var C = ctx.comp, i;
        if (!MVJZ_NO_NUMBERS) return b0.apply(this, arguments);
        for (i = 1; i <= C.numLayers; i++) mvJzTag(C.layer(i), 'MV_RHPRE');
        var r = b0.apply(this, arguments);
        for (i = 1; i <= C.numLayers; i++) if (!mvJzHasTag(C.layer(i), 'MV_RHPRE')) { try { C.layer(i).enabled = false; } catch (e) {} mvJzTag(C.layer(i), 'MV_NONUMBER'); }
        return r;
    };
})(JZ_REG.decor.tyRunningHead);
function mvJzShift(wc, cut, W, H) {
    var sh = cut.mvShift, CL = mvJzFindLayer(wc, 'content'), pc = CL ? CL.source : null;
    if (!pc || pc.numLayers == null) { mvJzWarn('cut ' + (cut.index + 1) + ': no content comp in the wrapper; shift skipped'); return false; }
    try {
        var CW = pc.width, CH = pc.height, nl = pc.layers.addNull(pc.duration), n = 0, i, L;
        nl.name = 'MV Shift'; mvJzTag(nl, 'MV_SHIFT');
        jzXf(nl, 'ADBE Anchor Point').setValue([CW / 2, CH / 2]); jzXf(nl, 'ADBE Position').setValue([CW / 2, CH / 2]);
        for (i = 1; i <= pc.numLayers; i++) {
            L = pc.layer(i);
            if (L.index === nl.index || mvJzHasTag(L, 'MV_DECOR') || mvJzHasTag(L, 'MV_SHIFT') || L.parent || L.adjustmentLayer) continue;
            L.parent = nl; n++;
        }
        jzXf(nl, 'ADBE Position').setValue([CW / 2 + (sh.x || 0) * W, CH / 2 + (sh.y || 0) * H]);
        if (sh.s != null && sh.s !== 1) jzXf(nl, 'ADBE Scale').setValue([100 * sh.s, 100 * sh.s]);
        if (!n) mvJzWarn('cut ' + (cut.index + 1) + ': shift found no lyric layers');
    } catch (e) { mvJzWarn('cut ' + (cut.index + 1) + ' shift: ' + e.toString()); return false; }
    return true;
}
// blood = { dir: folder of tools/blood_split.py output, meta: its blood.json, t0: seconds the blood has already been
//   running when the cut starts (continues it across cuts), speed: 1, seed: 0, bandIn: 0.9 (s), spread: 1.4 (s of start
//   delays between the drips) }. Painted blood (H3 picture split into a band along the top edge and one strip per drip)
//   seeps in from the top and each drip slides down at its own pace, slowing like a thick liquid; the strips are clipped
//   just under the band so they come out of it. Sits under the lyric, over the picture and its shade.
function mvJzBlood(wc, cut, W, H) {
    var B = cut.mvBlood, M = B.meta, k = W / (M.W || 1920), t0 = B.t0 || 0, dur = wc.duration + t0, i;
    var dir = String(B.dir).replace(/[\\\/]+$/, '') + '\\';
    var rng = new JzRng(jzHash(cut.seed, 'blood', B.seed || 0));
    var bc = app.project.items.addComp('MV Blood ' + (cut.index + 1), W, H, 1, dur, wc.frameRate);
    var dc = app.project.items.addComp('MV Blood drips ' + (cut.index + 1), W, H, 1, dur, wc.frameRate);
    try { bc.parentFolder = wc.parentFolder; dc.parentFolder = wc.parentFolder; } catch (ef) {}
    var bandH = M.band.h * k, sp = B.speed || 1, spread = B.spread != null ? B.spread : 1.4, bandIn = B.bandIn != null ? B.bandIn : 0.9;
    function addPng(C, file) {
        var L = C.layers.add(mvJzImport(dir + file));
        jzXf(L, 'ADBE Anchor Point').setValue([0, 0]); jzXf(L, 'ADBE Position').setValue([0, 0]); jzXf(L, 'ADBE Scale').setValue([100 * k, 100 * k]);
        try { L.startTime = 0; L.outPoint = dur; } catch (eo) {}
        return L;
    }
    for (i = 0; i < M.drips.length; i++) {
        var d = M.drips[i], L = addPng(dc, d.file), len = (d.len + 24) * k;
        var dl = bandIn * 0.5 + rng.range(0, spread), T = (1.6 + d.len * k / H * 5.5) / sp * rng.range(0.8, 1.25);
        // p: progress of the slide; it starts slow (the drop swells), runs, and creeps to a stop
        jzSetExpr(jzXf(L, 'ADBE Position'), 'var p=Math.max(0,Math.min(1,(time-' + jzN(dl) + ')/' + jzN(T) + '));' +
            'var f=1-Math.pow(1-Math.pow(p,1.35),2.4);[value[0],value[1]-' + jzN(len) + '*(1-f)]');
        L.name = 'drip ' + (i + 1);
    }
    var DL = bc.layers.add(dc); DL.name = 'drips';
    // clip the strips just under the band (the mask stays put while the strips slide)
    var mk = DL.property('ADBE Mask Parade').addProperty('ADBE Mask Atom'), sh = new Shape(), y0 = Math.max(0, bandH - 22 * k);
    sh.vertices = [[0, y0], [W, y0], [W, H], [0, H]]; sh.closed = true;
    mk.property('ADBE Mask Shape').setValue(sh); mk.property('ADBE Mask Feather').setValue([0, 10 * k]);
    var BL = addPng(bc, M.band.file); BL.name = 'band';
    jzSetExpr(jzXf(BL, 'ADBE Position'), 'var p=Math.max(0,Math.min(1,time/' + jzN(bandIn) + '));var f=1-Math.pow(1-p,2.2);[value[0],value[1]-' + jzN(bandH * 1.15) + '*(1-f)]');
    var WL = wc.layers.add(bc); WL.name = 'MV Blood';
    try { WL.startTime = -t0; WL.inPoint = 0; WL.outPoint = wc.duration; } catch (e2) {}
    if (B.flip) jzXf(WL, 'ADBE Scale').setValue([-100, 100]);   // mirrored, so a second use of one painting reads as new drips
    var CL = mvJzFindLayer(wc, 'content');
    if (CL) WL.moveAfter(CL);
    return WL;
}
function mvJzPost(comp, plan, spec) {
    var wr = mvJzWrappers(comp), n = 0, i, W = plan.width, H = plan.height, shades = 0;
    for (i = 0; i < plan.cuts.length; i++) {
        var c = plan.cuts[i];
        if (c.mvShift && wr[i]) mvJzShift(wr[i].comp, c, W, H);
        if (c.mvBlood && wr[i]) { try { mvJzBlood(wr[i].comp, c, W, H); } catch (eb) { mvJzWarn('cut ' + (i + 1) + ' blood: ' + eb.toString() + (eb.line ? ' (line ' + eb.line + ')' : '')); } }
        if (!c.mvImage && spec.footage && wr[i] && c.line >= 0) {     // footage mode: the shade sits right on the footage
            var sc0 = plan.style.schemes[(c.scheme || 0) % plan.style.schemes.length];
            try { if (mvJzShade(wr[i].comp, c, sc0, W, H, spec, null)) shades++; }
            catch (es) { mvJzWarn('cut ' + (i + 1) + ' shade: ' + es.toString() + (es.line ? ' (line ' + es.line + ')' : '')); }
        }
        if (!c.mvImage) continue;
        if (!wr[i]) { mvJzWarn('cut ' + (i + 1) + ': wrapper comp not found; image skipped'); continue; }
        var sc = plan.style.schemes[(c.scheme || 0) % plan.style.schemes.length];
        try { mvJzPlaceImage(wr[i].comp, c, sc, W, H, spec); n++; }
        catch (e) { mvJzWarn('cut ' + (i + 1) + ' image: ' + e.toString() + (e.line ? ' (line ' + e.line + ')' : '')); }
    }
    return { images: n, shades: shades };
}

// credits = [{ start, end (section seconds), rows: [[role, name], ...], x, y (where the block sits, 0..1 of the frame; with
//   align 'right' x is the right end of the names, 'left' the left end of the roles, 'center' the gutter), size (name height
//   / H, 0.026), labelScale (0.62), lead (row pitch / name size, 1.75), labelFont / valueFont (font keys, 'mono' / 'body'),
//   labelColor / valueColor (default: sub / fg of the scheme of the cut at start), labelTrack / valueTrack, fadeIn (1.2 s),
//   fadeOut (0.6 s), stagger (s between rows, 0.3), rise (px the row drifts up while it fades in, 0.006 * H) }].
// Credits sit on top of the section comp and stay put on the frame (the camera does not move them): each row is a small
// role in the label font, right-aligned, then the name after a narrow gutter. They fade and settle; nothing grows or shrinks.
function mvJzCredits(comp, plan, spec) {
    var list = spec.credits, n = 0, W = plan.width, H = plan.height, i, j;
    if (!list) return 0;
    if (!(list instanceof Array)) list = [list];
    function cutAt(t) { for (var k = 0; k < plan.cuts.length; k++) if (t >= plan.cuts[k].start && t < plan.cuts[k].end) return plan.cuts[k]; return plan.cuts[0]; }
    for (i = 0; i < list.length; i++) {
        var cr = list[i], rows = cr.rows || [];
        if (!rows.length) continue;
        try {
            var t0 = +cr.start || 0, t1 = cr.end != null ? +cr.end : comp.duration;
            var fi = cr.fadeIn != null ? +cr.fadeIn : 1.2, fo = cr.fadeOut != null ? +cr.fadeOut : 0.6, st = cr.stagger != null ? +cr.stagger : 0.3;
            var c0 = cutAt(t0), sc = plan.style.schemes[((c0 && c0.scheme) || 0) % plan.style.schemes.length];
            var fs = (cr.size || 0.026) * H, ls = fs * (cr.labelScale || 0.62), rowH = fs * (cr.lead || 1.75), gut = fs * 0.9;
            var rise = cr.rise != null ? +cr.rise : 0.006 * H;
            var ctx = { comp: comp, roles: null, cut: {}, W: W, H: H };
            var labs = [], vals = [], wL = 0, wV = 0;
            for (j = 0; j < rows.length; j++) {
                var Lb = jzText(ctx, String(rows[j][0]), { font: cr.labelFont || 'mono', size: ls, color: cr.labelColor || sc.sub, align: 'right', track: cr.labelTrack != null ? cr.labelTrack : 0.24, x: 0, y: 0, name: 'MV Credit role ' + (j + 1) });
                var Lv = jzText(ctx, String(rows[j][1]), { font: cr.valueFont || 'body', size: fs, color: cr.valueColor || sc.fg, align: 'left', track: cr.valueTrack != null ? cr.valueTrack : 0.06, x: 0, y: 0, name: 'MV Credit name ' + (j + 1) });
                labs.push(Lb); vals.push(Lv);
                wL = Math.max(wL, jzSize(Lb)[0]); wV = Math.max(wV, jzSize(Lv)[0]);
            }
            var ax = (cr.x != null ? cr.x : 0.93) * W, ay = (cr.y != null ? cr.y : 0.82) * H, al = cr.align || 'right';
            var xg = al === 'right' ? ax - wV - gut / 2 : (al === 'left' ? ax + wL + gut / 2 : ax);   // centre of the gutter
            for (j = 0; j < rows.length; j++) {
                var y = ay + j * rowH, d0 = t0 + j * st, pair = [[labs[j], xg - gut / 2], [vals[j], xg + gut / 2]];
                for (var q = 0; q < 2; q++) {
                    var L = pair[q][0];
                    mvJzTag(L, 'MV_CREDIT'); jzNoGhost(L);
                    try { L.inPoint = Math.max(0, d0); L.outPoint = Math.min(comp.duration, t1); } catch (eio) {}
                    jzXf(L, 'ADBE Position').setValue([pair[q][1], y]);
                    jzSetExpr(jzXf(L, 'ADBE Position'), 'var e=ease(time,' + jzN(d0) + ',' + jzN(d0 + fi * 1.3) + ',0,1);value+[0,' + jzN(rise) + '*(1-e)]');
                    jzSetExpr(jzXf(L, 'ADBE Opacity'), 'value*ease(time,' + jzN(d0) + ',' + jzN(d0 + fi) + ',0,1)*ease(time,' + jzN(t1 - fo) + ',' + jzN(t1) + ',1,0)');
                }
            }
            n++;
        } catch (e) { mvJzWarn('credits ' + (i + 1) + ': ' + e.toString() + (e.line ? ' (line ' + e.line + ')' : '')); }
    }
    return n;
}

// ---------------------------------------------------------------- live-action shorts (0.2.0)
// footage = { path, start: 0 (seconds of the file at comp time 0), matte: path of the grey person matte (same timing as
//   the footage; white = person), fit: "cover" | "contain", audio: true (the footage's own sound is the comp's sound) }
// The lyric comp (JIZURA's build) goes over the footage in an outer comp, so JIZURA's global effects (frames on twos,
// shake, slice warp) touch the lyric only. Scheme backgrounds, paper, base and vignette are turned off.
function mvJzFootageOff(comp) {
    var off = { 'JZ Background': 1, 'JZ Vignette': 1, 'JZ BG': 1, 'JZ Paper': 1 }, n = 0, seen = {};
    function walk(C) {
        if (seen[C.id]) return;
        seen[C.id] = true;
        for (var j = 1; j <= C.numLayers; j++) {       // local j: the walk recurses (a shared j skipped most cuts)
            var L = C.layer(j);
            if (off[L.name] && L.enabled) { L.enabled = false; n++; }
            else if (L.source && L.source.numLayers != null) walk(L.source);
        }
    }
    walk(comp);
    try { comp.bgColor = [0, 0, 0]; } catch (e) {}
    return n;
}
function mvJzFit(L, item, W, H, fit) {
    var iw = item.width || W, ih = item.height || H;
    var k = fit === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
    jzXf(L, 'ADBE Anchor Point').setValue([iw / 2, ih / 2]);
    jzXf(L, 'ADBE Position').setValue([W / 2, H / 2]);
    jzXf(L, 'ADBE Scale').setValue([k * 100, k * 100]);
}
function mvJzIntervalsExpr(iv, on) {
    var a = [], i;
    for (i = 0; i < iv.length; i++) a.push('[' + jzN(iv[i][0]) + ',' + jzN(iv[i][1]) + ']');
    return 'var iv=[' + a.join(',') + '];var o=0;for(var i=0;i<iv.length;i++){if(time>=iv[i][0]&&time<iv[i][1]){o=' + on + ';break;}}o';
}
function mvJzFootage(inner, plan, spec, name) {
    var F = spec.footage, W = plan.width, H = plan.height, fps = plan.fps;
    var item = mvJzImport(F.path);
    var dur = spec.duration || plan.duration || item.duration;
    var outer = app.project.items.addComp(name || ('SHORT ' + (plan.title || '')), W, H, 1, dur, fps);
    var FL = outer.layers.add(item);
    FL.name = 'MV Footage';
    FL.startTime = -(+F.start || 0);
    mvJzFit(FL, item, W, H, F.fit);
    if (F.audio === false) try { FL.audioEnabled = false; } catch (ea) {}
    var off = mvJzFootageOff(inner);
    var LL = outer.layers.add(inner);
    LL.name = 'MV Lyric';
    LL.moveToBeginning();
    try { LL.audioEnabled = false; } catch (eb) {}
    var res = { comp: outer, lyric: LL, footage: FL, bgOff: off, behind: 0 };
    // the singer in front of the lyric: the footage again on top, through the matte, during the cuts marked "behind"
    var iv = [], i;
    for (i = 0; i < plan.cuts.length; i++) if (plan.cuts[i].mvBehind) iv.push([plan.cuts[i].start, plan.cuts[i].end]);
    if (iv.length && F.matte) {
        try {
            var mi = mvJzImport(F.matte);
            var TL = outer.layers.add(item); TL.name = 'MV Singer (front)'; TL.startTime = FL.startTime; mvJzFit(TL, item, W, H, F.fit);
            try { TL.audioEnabled = false; } catch (ec) {}
            var ML = outer.layers.add(mi); ML.name = 'MV Person Matte'; ML.startTime = FL.startTime; mvJzFit(ML, mi, W, H, F.fit);
            try { ML.audioEnabled = false; } catch (ed) {}
            TL.moveToBeginning(); ML.moveBefore(TL);
            var mf = jzEffect(ML, 'ADBE Simple Choker', 'MV Matte Choke'); jzEP(mf, 2, F.choke != null ? F.choke : 1.5);
            var mb = jzEffect(ML, 'ADBE Gaussian Blur 2', 'MV Matte Soften'); jzEP(mb, 1, F.feather != null ? F.feather : 3); jzEP(mb, 3, 1);
            if (TL.setTrackMatte) { TL.setTrackMatte(ML, TrackMatteType.LUMA); try { ML.enabled = false; } catch (ee) {} }
            else TL.trackMatteType = TrackMatteType.LUMA;
            jzSetExpr(jzXf(TL, 'ADBE Opacity'), mvJzIntervalsExpr(iv, 100));
            res.behind = iv.length;
        } catch (em) { mvJzWarn('behind: ' + em.toString() + (em.line ? ' (line ' + em.line + ')' : '')); }
    } else if (iv.length) mvJzWarn('cuts marked "behind" but the footage has no matte; the lyric stays in front');
    return res;
}
// subs = [{ text, start, end, x, y (centre, 0..1 of the frame), size (glyph height / H, 0.022), color, font ('body'),
//   opacity (0..100), fadeIn (0.12), fadeOut (0.18) }]: small lines (translations) that stay put on the frame. Each is in
//   (fully visible) at its start, so give the start of its sung line minus the lead.
function mvJzSubs(comp, plan, spec) {
    var list = spec.subs || [], W = plan.width, H = plan.height, n = 0, i;
    var sc = plan.style.schemes[0];
    for (i = 0; i < list.length; i++) {
        var u = list[i];
        if (!u || !u.text) continue;
        try {
            var ctx = { comp: comp, roles: null, cut: {}, W: W, H: H };
            var t0 = +u.start, t1 = +u.end, fi = u.fadeIn != null ? +u.fadeIn : 0.12, fo = u.fadeOut != null ? +u.fadeOut : 0.18;
            var L = jzText(ctx, String(u.text).replace(/\n/g, '\r'), { font: u.font || 'body', size: (u.size || 0.022) * H, color: u.color || sc.sub || sc.fg,
                align: 'center', x: (u.x != null ? u.x : 0.5) * W, y: (u.y != null ? u.y : 0.6) * H, name: 'MV Sub ' + (i + 1),
                maxW: (u.maxW || 0.84) * W, maxSize: (u.size || 0.022) * H, leading: (u.size || 0.022) * H * 1.45 });   // shrink to fit, never grow
            mvJzTag(L, 'MV_SUB'); jzNoGhost(L);
            L.inPoint = Math.max(0, t0 - fi); L.outPoint = Math.min(comp.duration, t1);
            var ds = jzEffect(L, 'ADBE Drop Shadow', 'MV Sub Shadow'); jzEP(ds, 2, 0.75 * 255); jzEP(ds, 4, 0); jzEP(ds, 5, 0.6 * (u.size || 0.022) * H);
            jzSetExpr(jzXf(L, 'ADBE Opacity'), jzN(u.opacity != null ? u.opacity : 92) + '*ease(time,' + jzN(t0 - fi) + ',' + jzN(t0) + ',0,1)*ease(time,' + jzN(t1 - fo) + ',' + jzN(t1) + ',1,0)');
            L.moveToBeginning();
            n++;
        } catch (e) { mvJzWarn('sub ' + (i + 1) + ': ' + e.toString() + (e.line ? ' (line ' + e.line + ')' : '')); }
    }
    return n;
}

// plan + build + post in one call. opt: { light, roles, audioItem, audioStart, hud, ghosts }
function mvJzRun(spec, opt) {
    MVJZ_NO_NUMBERS = !(spec && spec.noNumbers === false);
    var plan = mvJzPlan(spec);
    var comp = jzBuild(plan, opt || {});
    var post = mvJzPost(comp, plan, spec);
    if (spec.credits) mvJzCredits(comp, plan, spec);
    var subs = spec.subs ? mvJzSubs(comp, plan, spec) : 0, fr = null;
    if (spec.footage) {
        fr = mvJzFootage(comp, plan, spec, opt && opt.name);
        comp = fr.comp;
    }
    return { comp: comp, lyricComp: fr ? fr.lyric.source : comp, footage: fr ? { bgOff: fr.bgOff, behind: fr.behind } : null, subs: subs,
        shades: post.shades || 0, plan: plan, images: post.images, planLog: MVJZ_PLANLOG.slice(0), log: JZLOG.slice(0), fallbacks: JZ_FALLBACKS, fallbackKeys: JZ_FALLBACK_KEYS.slice(0), missingFonts: jzMissingFonts() };
}
// fonts each key resolves to on this machine (for checking a style before a build)
function mvJzFontReport(keys) {
    var out = {}, i;
    if (!keys) { keys = []; for (var k in JZ_FONT_CANDIDATES) if (JZ_FONT_CANDIDATES.hasOwnProperty(k)) keys.push(k); }
    for (i = 0; i < keys.length; i++) out[keys[i]] = jzFont(keys[i]);
    return out;
}

$.global.MVJZ = { version: MVJZ_VERSION, jizura: JZ_PANEL_VERSION, plan: mvJzPlan, post: mvJzPost, run: mvJzRun, build: jzBuild, parse: jzParseJSON,
    fonts: mvJzFonts, fontReport: mvJzFontReport, enabled: mvJzEnabled, log: function () { return JZLOG; }, planLog: function () { return MVJZ_PLANLOG; }, data: JZ_DATA, groups: JZ_GROUPS,
    order: jzOrder, meta: jzMeta };
