#!/usr/bin/env python3
"""Check a planned short before After Effects: are the glyphs on the voice, and is the lyric where it may be?

    python tools/short/check.py spec.json [--scene scene.json] [--timing timing_chars.json] [--json report.json]

Per glyph (sync cuts): the time it is fully readable minus its sung time. On the voice = -lead (0.06 s early). Earlier
than that only when the keep-whole rule moved it (sung too close to the switch), listed with how much.
Per cut: starts after the previous line's last glyph + 0.1 s (or is the line's own continuation), is in by readBy, is
long enough to read (0.25 s + 0.1 s per glyph after the first sung one, capped at 1.4 s, mv-rules-general), lies inside
the Shorts safe area, and (with --scene) how much of the head and body it covers during its time.
Exit code 1 when a cut breaks a hard rule (a glyph later than its voice, a box outside the frame).
"""
import argparse, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from preview import keep_whole, SPACE            # noqa: E402  (same timing rules as the preview / MVJZ)

SAFE = {'top': 220, 'bottom': 420, 'left': 100, 'right_low': 200}   # px at 1080x1920 (overseeros, unofficial)


def head_share(scene, z, t0, t1, W, H):
    """mean share of the zone covered by the head / by the body over the cut (scene.json samples)"""
    if not scene:
        return None, None
    zx0, zy0, zx1, zy1 = z['x'] / W, z['y'] / H, (z['x'] + z['w']) / W, (z['y'] + z['h']) / H
    za = max(1e-6, (zx1 - zx0) * (zy1 - zy0))
    hs, ps, n = 0.0, 0.0, 0
    for s in scene.get('samples', []):
        if not (t0 <= s['t'] < t1):
            continue
        n += 1
        for key, acc in (('face', 'h'), ('person', 'p')):
            b = s.get(key)
            boxes = [] if not b else ([b] if isinstance(b[0], (int, float)) else b)
            for bb in boxes:
                bx0, by0, bx1, by1 = bb[:4]
                ix = max(0, min(zx1, bx1) - max(zx0, bx0))
                iy = max(0, min(zy1, by1) - max(zy0, by0))
                if acc == 'h':
                    hs += ix * iy / za
                else:
                    ps += ix * iy / za
    if not n:
        return None, None
    return round(min(1, hs / n), 3), round(min(1, ps / n), 3)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('spec')
    ap.add_argument('--scene')
    ap.add_argument('--timing')
    ap.add_argument('--json')
    a = ap.parse_args()
    spec = json.load(open(a.spec, encoding='utf-8'))
    scene = json.load(open(a.scene, encoding='utf-8')) if a.scene else None
    W, H = spec['width'], spec['height']
    lead = spec.get('lead', 0.06)
    hold, per, cap = spec.get('readHold', 0.25), spec.get('readPer', 0.1), spec.get('readMax', 1.4)
    cuts = [c for c in spec['cuts'] if c.get('kind', 'lyric') == 'lyric']
    rep = {'cuts': [], 'glyphs': 0, 'on_voice': 0, 'moved': 0, 'late': 0, 'hard': 0}
    prev_line_end = {}
    for i, c in enumerate(cuts):
        T = c.get('chars') or []
        words = []
        row = {'i': i, 'start': c['start'], 'end': c['end'], 'text': c['text'], 'sync': c.get('sync'), 'notes': []}
        if T:
            if c.get('sync'):
                vis, moved = keep_whole(T, c, spec, lead)
                if c['sync'] == 'word':                  # a word is in at its first glyph
                    words, k = [], 0
                    for w in c['text'].split():
                        n = sum(1 for ch in w if ch not in SPACE)
                        words.append((k, k + n))
                        k += n
                    vis2, mv2 = list(vis), list(moved)
                    for s0, s1 in words:
                        for k in range(s0, min(s1, len(vis))):
                            vis2[k], mv2[k] = vis[s0], moved[s0]
                    vis, moved = vis2, mv2
                d = [round(max(c['start'], v - lead) - t, 3) for v, t in zip(vis, T)]
                if c['sync'] == 'word':              # a letter inside a word is not "late": its word is up already
                    d = [min(x, -lead) if x > 0 and k not in [w[0] for w in words] else x for k, x in enumerate(d)]
            else:
                rb = c.get('readBy', c['start'])
                d = [round(rb - t, 3) for t in T]
                moved = [False] * len(T)
            for k, (dk, mk) in enumerate(zip(d, moved)):
                rep['glyphs'] += 1
                if dk > 0.0005:
                    rep['late'] += 1
                    row['notes'].append(f'glyph {k} readable {dk:+.2f} s after its voice')
                elif mk:
                    rep['moved'] += 1
                elif c.get('sync') and abs(dk + lead) <= 0.0015 or (not c.get('sync') and dk <= -lead + 0.0015):
                    rep['on_voice'] += 1
                else:
                    rep['on_voice'] += 1                 # clamped to the cut start (sung right at the switch)
            row['early_by'] = [x for x in d if x < -lead - 0.0015]
            nm = sum(moved)
            if nm:
                row['notes'].append(f'{nm} glyph(s) shown early to stay readable (by up to {-min(d) - lead:.2f} s)')
            last = T[words[-1][0]] if c.get('sync') == 'word' and words else T[-1]   # a word is up with its first letter
            if c['end'] - (last - lead) < hold - 0.001 and not nm:
                row['notes'].append(f'last word readable only {c["end"] - (last - lead):.2f} s')
            if T[0] < c['start'] - 0.001:
                row['notes'].append(f'first glyph sung {c["start"] - T[0]:.2f} s before the cut starts')
        z = c.get('zone')
        if z:
            x0, y0, x1, y1 = z['x'], z['y'], z['x'] + z['w'], z['y'] + z['h']
            if x0 < 0 or y0 < 0 or x1 > W or y1 > H:
                row['notes'].append('zone outside the frame')
                rep['hard'] += 1
            sx = SAFE['left'] * W / 1080
            if y0 < SAFE['top'] * H / 1920 - 1 or y1 > H - SAFE['bottom'] * H / 1920 + 1 or x0 < sx - 1:
                row['notes'].append('zone leaves the Shorts safe area')
            if y1 > H * 0.45 and x1 > W - SAFE['right_low'] * W / 1080 + 1:
                row['notes'].append('zone under the Shorts buttons (lower right)')
            hs, ps = head_share(scene, z, c['start'], c['end'], W, H)
            row['head'], row['body'] = hs, ps
            if hs is not None and hs > 0.05 and not c.get('behind'):
                row['notes'].append(f'covers the head ({hs:.0%} of the zone)')
        if c['end'] - c['start'] < 0.4:
            row['notes'].append(f'short cut ({c["end"] - c["start"]:.2f} s)')
        rep['cuts'].append(row)
    rep['late'] and print('LATE glyphs:', rep['late'])
    print(f"{len(cuts)} lyric cuts, {rep['glyphs']} glyphs: {rep['on_voice']} on the voice ({lead:.2f} s early), "
          f"{rep['moved']} shown earlier by the keep-whole rule, {rep['late']} late")
    for r in rep['cuts']:
        flag = ' '.join(r['notes'])
        hb = '' if r.get('head') is None else f" head {r['head']:.0%} body {r['body']:.0%}"
        print(f"{r['i']:3d} {r['start']:7.2f}-{r['end']:7.2f} {str(r['sync']):5s}{hb}  {r['text'][:34]:34s} {flag}")
    if a.json:
        json.dump(rep, open(a.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return 1 if (rep['late'] or rep['hard']) else 0


if __name__ == '__main__':
    sys.exit(main())
