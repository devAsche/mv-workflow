#!/usr/bin/env python3
"""Plan a live-action short: lyric timing + where the singer is + a genre preset -> MVJZ spec for build_jz.jsx.

    python tools/short/plan.py short.json -o spec.json [--report] [--zones-sheet zones.jpg]

short.json (one per short; paths on the PC are for After Effects, the others are read here):
{
  "title": "Song", "artist": "Original artist",
  "preset": "rnb",                         a key of tools/short/presets.json
  "timing": "timing_chars.json",           tools/short/align.py
  "scene": "scene.json",                   tools/short/scene.py (optional: without it the lyric keeps to the upper band)
  "footage": "C:\\\\...\\\\footage.mp4", "matte": "C:\\\\...\\\\matte.mp4",   (PC paths, for AE)
  "width": 1080, "height": 1920, "fps": 30, "duration": 50.47,
  "seed": 1,
  "behind": "emph" | "all" | false,        lyric behind the singer (needs the matte): on highlight lines, all, or never
  "outro": {"start": 45.0, "text": "...", "credits": [["Music", "..."], ["Cover", "..."]]},
  "override": {"3": {"layout": "center"}, ...},   fields for cut N (0-based, as in the report), applied last
  "preset_override": {...}                 merged over the preset (e.g. {"split": {"ja": 6}})
}

How a screen is made
  * Lines are cut into screens at phrase breaks (BudouX for Japanese, word gaps for English) so that a screen holds at
    most preset.split[lang] glyphs / words; a pause of 0.6 s or more inside a line always starts a new screen.
  * Switch times follow tools/jz_spec.py (mv-rules-general): readable 0.06 s before the voice, change 0.1 s after the
    previous line ends and at the latest 0.34 s before the next line (0.16 s for glyph-by-glyph screens).
  * Each screen gets a zone (a box in the Shorts safe area) that keeps it off the head and, as far as possible, off the
    body during its own time, and differs from the screen before when another zone is nearly as good.
  * The layout fits the zone (vertical text only in tall zones), from the preset's list; highlight lines (! in the
    sheet, or a chorus section) take the preset's emphLayouts and a larger zone.
"""
import argparse, json, math, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import jz_spec                                         # noqa: E402

SPACE = set(' \u3000\t')
# Shorts safe area (fractions of 1080x1920): top 220 px, bottom 420 px, left 100 px, right 200 px in the lower half where
# the buttons are (overseeros guide; YouTube publishes no exact figures). The upper right is free of buttons.
SAFE = {'top': 0.1146, 'bottom': 0.7812, 'left': 0.0926, 'right_low': 0.8148, 'right_high': 0.94, 'split_y': 0.45}
VERTICAL_LAYOUTS = {'vcols', 'columnsBig', 'hanging'}


def zones_for(safe=SAFE):
    """candidate boxes (fractions x0, y0, x1, y1) and their shape"""
    L, T, B = safe['left'], safe['top'], safe['bottom']
    RH, RL = safe['right_high'], safe['right_low']
    return {
        'top':      ((L, T, RH, 0.36), 'h'),
        'upper':    ((L, 0.27, RL, 0.50), 'h'),       # reaches below split_y: keep clear of the buttons
        'middle':   ((L, 0.42, RL, 0.64), 'h'),
        'lower':    ((L, 0.56, RL, B), 'h'),
        'colLeft':  ((L, 0.16, 0.40, 0.74), 'v'),
        'colRight': ((0.58, T, RH, safe['split_y']), 'v'),
        'bigUpper': ((L, T, RL, 0.55), 'big'),
        'bigLower': ((L, 0.42, RL, B), 'big'),
    }


def grid_mean(grid, box):
    gh, gw = len(grid), len(grid[0])
    x0, y0, x1, y1 = box
    i0, i1 = int(x0 * gw), max(int(x0 * gw) + 1, int(math.ceil(x1 * gw)))
    j0, j1 = int(y0 * gh), max(int(y0 * gh) + 1, int(math.ceil(y1 * gh)))
    vals = [grid[j][i] for j in range(j0, min(j1, gh)) for i in range(i0, min(i1, gw))]
    return sum(vals) / max(1, len(vals)), max(vals) if vals else 0.0


def share_in(grid, box):
    gh, gw = len(grid), len(grid[0])
    tot = sum(sum(r) for r in grid)
    if tot <= 1e-6:
        return 0.0
    x0, y0, x1, y1 = box
    i0, i1 = int(x0 * gw), max(int(x0 * gw) + 1, int(math.ceil(x1 * gw)))
    j0, j1 = int(y0 * gh), max(int(y0 * gh) + 1, int(math.ceil(y1 * gh)))
    return sum(grid[j][i] for j in range(j0, min(j1, gh)) for i in range(i0, min(i1, gw))) / tot


def scene_at(scene, t0, t1):
    """per-cell max of person / face and mean luma over the 1 s windows that touch [t0, t1]"""
    if not scene:
        return None
    ws = [w for w in scene['windows'] if w['t1'] > t0 and w['t0'] < t1] or scene['windows'][:1]
    gh, gw = len(ws[0]['person']), len(ws[0]['person'][0])
    P = [[max(w['person'][j][i] for w in ws) for i in range(gw)] for j in range(gh)]
    F = [[max(w['face'][j][i] for w in ws) for i in range(gw)] for j in range(gh)]
    Lm = [[sum(w['luma'][j][i] for w in ws) / len(ws) for i in range(gw)] for j in range(gh)]
    return P, F, Lm


def zone_cost(name, box, shape, at, n_units, emph, vertical_ok, prev_zone, behind=False):
    if at is None:
        base = {'upper': 0.0, 'top': 0.15, 'middle': 0.3, 'lower': 0.5}.get(name, 1.0)
        return base + (0.4 if name == prev_zone else 0)
    P, F, Lm = at
    pm, _ = grid_mean(P, box)
    lm, _ = grid_mean(Lm, box)
    # the share of the head (face) area that falls inside the zone: touching the top of the hair costs little,
    # covering the face costs a lot
    if behind:      # the singer will be in front: the lyric should go partly behind the body (about a third of the
        # zone), not under the head and not wholly behind a body that fills the zone (STAY test: invisible words)
        cost = 4 * share_in(F, box) + 2 * abs(pm - 0.3) + 0.8 * max(0.0, lm - 0.55) + (100 if shape == 'v' else 0)
    else:
        cost = 6.0 * share_in(F, box) + 2.2 * pm + 0.8 * max(0.0, lm - 0.55)
    if shape == 'v' and not vertical_ok:
        cost += 100
    if shape == 'big' and not emph:
        cost += 0.6
    if shape == 'big' and emph:
        cost -= 0.15
    if shape == 'v' and n_units > 12:
        cost += 1.0
    if name == prev_zone:
        cost += 0.18
    return cost


def split_line(line, lang, maxn, pause=0.6):
    """glyph ranges [a, b) (non-space glyphs) of one timing line, one per screen"""
    g = jz_spec.line_glyphs(line)
    n = len(g)
    starts = [rec['start'] for _, rec in g]
    ends = [rec.get('end', rec['start']) for _, rec in g]
    text = line['text']
    if lang == 'en':
        # word starts: glyph after a space
        word_first = [0] + [k for k in range(1, n) if any(ch in SPACE for ch in text[g[k - 1][0] + 1:g[k][0]])]
        units = word_first
    else:
        units = [0] + jz_spec.phrase_breaks(text)
    units = sorted(set(u for u in units if 0 <= u < n))
    # hard breaks at long pauses
    hard = {k for k in range(1, n) if starts[k] - ends[k - 1] >= pause or starts[k] - starts[k - 1] >= pause + 0.4}
    if lang == 'en':                                   # a held note inside a word (ooh-woah) never splits the word
        hard &= set(units)
    bounds = sorted(set(units) | hard)

    def size(a, b):
        if lang == 'en':
            return sum(1 for u in units if a <= u < b)
        return b - a
    out, a = [], 0
    cand = bounds[1:] + [n]
    while a < n:
        nxt = [b for b in cand if b > a]
        best = None
        for b in nxt:
            if any(a < h < b for h in hard):
                break
            if size(a, b) <= maxn or best is None:
                best = b
            if size(a, b) >= maxn:
                break
        best = best or n
        # do not leave a tiny tail (one glyph / word) alone
        if 0 < n - best and size(best, n) <= (1 if lang == 'en' else 2) and not any(best <= h < n for h in hard) and size(a, n) <= maxn + 3:
            best = n
        out.append((a, best))
        a = best
    return out


def load_preset(name, override=None):
    P = json.load(open(os.path.join(HERE, 'presets.json'), encoding='utf-8'))
    if name not in P or name.startswith('_'):
        sys.exit(f'unknown preset {name!r}; choose from: ' + ', '.join(k for k in P if not k.startswith('_')))
    base = json.loads(json.dumps(P['_common']))

    def merge(a, b):
        for k, v in (b or {}).items():
            if isinstance(v, dict) and isinstance(a.get(k), dict):
                merge(a[k], v)
            else:
                a[k] = v
        return a
    return merge(merge(base, P[name]), override or {})


def make(cfg, base_dir='.'):
    def path(p):
        return p if os.path.isabs(p) else os.path.join(base_dir, p)
    pr = load_preset(cfg['preset'], cfg.get('preset_override'))
    timing = json.load(open(path(cfg['timing']), encoding='utf-8'))
    scene = json.load(open(path(cfg['scene']), encoding='utf-8')) if cfg.get('scene') else None
    W, H = int(cfg.get('width', 1080)), int(cfg.get('height', 1920))
    rnd = random.Random(cfg.get('seed', 1))
    lines = timing['lines']
    rows = []
    for li, ln in enumerate(lines):
        lang = ln.get('lang', 'ja')
        maxn = pr['split'].get(lang, 10)
        for (a, b) in split_line(ln, lang, maxn):
            rows.append({'line': li, 'glyphs': [a, b], 'lang': lang, 'emph': bool(ln.get('emph')), 'first': a == 0})
    sync_of = pr['sync']
    cuts_cfg = []
    for r in rows:
        sync = sync_of.get(r['lang'], 'word')
        c = {'line': r['line'], 'glyphs': r['glyphs'], 'emph': r['emph'], 'bg': 'none', 'trans': 'none'}
        if sync in ('char', 'word'):
            c.update({'sync': sync, 'syncStyle': pr.get('syncStyle', 'fade'), 'syncDur': pr.get('syncDur', 0.12)})
        if r['emph'] and r['first']:
            c['impact'] = True
        cuts_cfg.append(c)
    # words and glyphs come in with their voice, so a screen needs no reading time before its first word, and the screen
    # before it stays until its last word has been readable 0.25 s (jz_spec "voiced_sync")
    jcfg = {'timing': path(cfg['timing']), 'offset': 0, 'lead': pr.get('lead', 0.06), 'cuts': cuts_cfg,
            'tail': cfg.get('tail', 0.8), 'voiced_sync': ['char', 'word']}
    spec, notes = jz_spec.make(jcfg)
    for c in spec['cuts']:
        if c['start'] < 0:
            c['start'] = 0.0
    # zones and layouts
    Z = zones_for()
    allowed = pr['parts']['allow']['layout']
    prev_zone, prev_layout = None, None
    lyric_cuts = [c for c in spec['cuts'] if c.get('kind', 'lyric') == 'lyric']
    for k, c in enumerate(lyric_cuts):
        r = rows[k]
        ln = lines[r['line']]
        text = c['text']
        n_glyph = sum(1 for ch in text if ch not in SPACE)
        n_units = len(text.split()) if r['lang'] == 'en' else n_glyph
        vertical_ok = r['lang'] == 'ja' and n_glyph <= 12 and rnd.random() < pr.get('vertical', 0.2) * (1.6 if r['emph'] else 1)
        at = scene_at(scene, c['start'], c['end'])
        behind = bool(at) and (cfg.get('behind') == 'all' or (cfg.get('behind') == 'emph' and r['emph']))
        costs = sorted((zone_cost(nm, box, shp, at, n_units, r['emph'], vertical_ok, prev_zone, behind), nm) for nm, (box, shp) in Z.items())
        zname = costs[0][1]
        box, shape = Z[zname]
        if shape == 'v':
            pool = [l for l in allowed if l in VERTICAL_LAYOUTS]
        else:
            pool = [l for l in allowed if l not in VERTICAL_LAYOUTS]
        if r['emph']:
            ep = [l for l in pr.get('emphLayouts', []) if l in pool]
            pool = ep or pool
        if r['lang'] == 'en':
            pool = [l for l in pool if l not in ('kanjiFocus',)] or pool
        if len(pool) > 1 and prev_layout in pool:
            pool = [l for l in pool if l != prev_layout]
        layout = rnd.choice(pool) if pool else 'center'
        x0, y0, x1, y1 = box
        c['zone'] = {'x': round(x0 * W), 'y': round(y0 * H), 'w': round((x1 - x0) * W), 'h': round((y1 - y0) * H), 'side': zname}
        c['layout'] = layout
        c['_zone_cost'] = round(costs[0][0], 3)
        if behind and 0.12 <= grid_mean(at[0], box)[0] <= 0.55:   # only where the singer partly overlaps the lyric
            c['behind'] = True
        prev_zone, prev_layout = zname, layout
    # translation lines: under (or over) the zone of the line's first screen, for the whole line
    subs = []
    first_cut_of = {}
    for k, c in enumerate(lyric_cuts):
        first_cut_of.setdefault(rows[k]['line'], []).append(c)
    for li, cs in first_cut_of.items():
        sub = lines[li].get('sub')
        if not sub:
            continue
        z = cs[0]['zone']
        below = (z['y'] + z['h']) / H + pr['sub']['gap']
        y = below + pr['sub']['size'] * 0.9 if below < SAFE['bottom'] - 0.03 else z['y'] / H - pr['sub']['gap'] - pr['sub']['size']
        subs.append({'text': sub, 'start': round(cs[0]['readBy'], 3), 'end': round(cs[-1]['end'], 3), 'x': 0.5 if z['side'] in ('top', 'upper', 'bigUpper') else (SAFE['left'] + SAFE['right_low']) / 2,
                     'y': round(y, 4), 'size': pr['sub']['size'], 'opacity': pr['sub']['opacity']})
    # overrides by cut number
    for key, v in (cfg.get('override') or {}).items():
        lyric_cuts[int(key)].update(v)
    # spec fields
    spec.update({'title': cfg.get('title', ''), 'artist': cfg.get('artist', ''), 'width': W, 'height': H,
                 'fps': cfg.get('fps', 30), 'seed': cfg.get('seed', 1), 'style': pr['style'],
                 'styleOverride': {'schemes': pr['schemes'], 'fonts': pr['fonts']},
                 'fx': pr['fx'], 'parts': pr['parts'], 'shade': pr['shade'], 'shadeMode': pr['shade'].get('mode', 'cloud'),
                 'lead': pr.get('lead', 0.06), 'autoTrans': False, 'noNumbers': True, 'kit': [],
                 'readHold': pr.get('readHold', 0.25), 'readPer': pr.get('readPer', 0.02), 'readMax': pr.get('readMax', 0.6)})
    if subs:
        spec['subs'] = subs
    if cfg.get('fontCandidates'):
        spec['fontCandidates'] = cfg['fontCandidates']
    if cfg.get('footage'):
        spec['footage'] = {'path': cfg['footage'], 'start': cfg.get('footage_start', 0), 'fit': 'cover'}
        if cfg.get('matte'):
            spec['footage']['matte'] = cfg['matte']
    if cfg.get('duration'):
        spec['duration'] = cfg['duration']
    outro = cfg.get('outro')
    if outro:
        end = cfg.get('duration') or (outro['start'] + 4)
        if outro.get('text'):
            spec['cuts'].append({'kind': 'title', 'text': outro['text'], 'start': outro['start'], 'end': end, 'layout': outro.get('layout', 'center'),
                                 'zone': {'x': round(SAFE['left'] * W), 'y': round(0.25 * H), 'w': round((SAFE['right_low'] - SAFE['left']) * W),
                                          'h': round(0.3 * H), 'side': 'outro'}, 'bg': 'none'})
        if outro.get('credits'):
            spec['credits'] = [{'start': outro.get('credits_start', outro['start'] + 0.6), 'end': end, 'rows': outro['credits'],
                                'x': 0.5, 'y': 0.6, 'align': 'center', 'size': 0.024}]
    spec['cuts'].sort(key=lambda c: c['start'])
    for c in spec['cuts']:
        c.pop('_zone_cost', None) if not cfg.get('keep_debug') else None
    return spec, notes, rows


def zones_sheet(spec, scene, proxy, out, W=1080, H=1920, cols=8):
    """one frame per screen with its zone drawn (red) and the safe area (grey)"""
    import cv2
    import numpy as np
    cap = cv2.VideoCapture(proxy)
    tiles = []
    for c in spec['cuts']:
        if c.get('kind', 'lyric') != 'lyric':
            continue
        t = (c['start'] + c['end']) / 2
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, fr = cap.read()
        if not ok:
            continue
        fr = cv2.resize(fr, (180, 320))
        sx, sy = 180 / W, 320 / H
        cv2.rectangle(fr, (int(SAFE['left'] * 180), int(SAFE['top'] * 320)), (int(SAFE['right_low'] * 180), int(SAFE['bottom'] * 320)), (160, 160, 160), 1)
        z = c['zone']
        cv2.rectangle(fr, (int(z['x'] * sx), int(z['y'] * sy)), (int((z['x'] + z['w']) * sx), int((z['y'] + z['h']) * sy)), (40, 40, 255), 2)
        cv2.putText(fr, f"{c['start']:.1f} {c.get('layout', '')}", (4, 314), cv2.FONT_HERSHEY_SIMPLEX, 0.36, (255, 255, 255), 1)
        tiles.append(fr)
    if not tiles:
        return
    rows = int(math.ceil(len(tiles) / cols))
    sheet = np.zeros((rows * 320, cols * 180, 3), np.uint8)
    for k, im in enumerate(tiles):
        r, cc = divmod(k, cols)
        sheet[r * 320:(r + 1) * 320, cc * 180:(cc + 1) * 180] = im
    cv2.imwrite(out, sheet, [cv2.IMWRITE_JPEG_QUALITY, 82])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('config')
    ap.add_argument('-o', '--out', required=True)
    ap.add_argument('--report', action='store_true')
    ap.add_argument('--zones-sheet', help='jpg: one frame per screen with its zone (needs "proxy" in the config)')
    a = ap.parse_args()
    cfg = json.load(open(a.config, encoding='utf-8'))
    base = os.path.dirname(os.path.abspath(a.config))
    spec, notes, rows = make(cfg, base)
    json.dump(spec, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if a.report:
        for k, c in enumerate([c for c in spec['cuts'] if c.get('kind', 'lyric') == 'lyric']):
            z = c.get('zone', {})
            print(f"{k:3d} {c['start']:7.2f}-{c['end']:7.2f} {c.get('sync', '-'):4s} {z.get('side', ''):8s} {c.get('layout', ''):10s} "
                  f"{'!' if c.get('emph') else ' '}{'B' if c.get('behind') else ' '} {c['text']}")
        for s in spec.get('subs', []):
            print(f"sub {s['start']:7.2f}-{s['end']:7.2f} y={s['y']:.3f} {s['text']}")
    for n in notes:
        print('NOTE', n, file=sys.stderr)
    if a.zones_sheet and cfg.get('proxy'):
        zones_sheet(spec, None, os.path.join(base, cfg['proxy']) if not os.path.isabs(cfg['proxy']) else cfg['proxy'], a.zones_sheet,
                    spec['width'], spec['height'])
    print(f"{len(spec['cuts'])} cuts, {len(spec.get('subs', []))} subs -> {a.out}")


if __name__ == '__main__':
    main()
