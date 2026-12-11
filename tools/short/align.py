#!/usr/bin/env python3
"""Time every glyph of a short's lyric sheet on its vocal, Japanese and English in one pass.

    python tools/short/align.py --sheet lyrics.txt --vocals vocals.wav \
        --emissions-ja emissions_ja.npz --emissions-en emissions_en.npz --out timing_chars.json [--plots DIR]

Two CTC models listened to the same vocal on the same 20 ms frames (the mv_align job, once per model):
  ja  reazon-research/japanese-wav2vec2-large-rs35kh   (Apache-2.0, kana + kanji)
  en  facebook/wav2vec2-large-960h-lv60-self            (Apache-2.0, A-Z, apostrophe, "|" between words)
Both matrices are put side by side, so one Viterbi pass can take each target from its own model: a Japanese glyph's
kana from the Japanese columns, an English letter from the English ones, and the blank between two targets from the
model of the target after it. That keeps lines that mix the two languages (Baby, 運命に抗って) in one order.

After the pass, the start of a Japanese glyph and of the first letter of an English word moves to the nearest rise of
the vocal (an onset) within -0.12 / +0.06 s (tools/align_lyrics.py does the same for whole songs). Letters inside a word
keep the model's time; the plan shows English word by word.

Output (same shape as the songs' timing_chars.json, so tools/jz_spec.py reads it):
  {"duration", "lines": [{text, sub, section, emph, group, lang, start, end,
     chars: [{c, start, end, lang, ctc, onset, conf}], words: [{text, start, end}]}],
   "beats", "downbeats" (when --timing gives them), "report": {...}}
Low-confidence lines are listed in report.weak: listen to those first (and check that the sheet holds only what is sung).
"""
import argparse, json, math, os, sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import lyrics as LY                                   # noqa: E402

NEG = -1e9
SPACE = set(' 　\t')


def load_em(path):
    z = np.load(path)
    return {'logp': z['logp'].astype(np.float32), 'tokens': [str(t) for t in z['tokens']], 'blank': int(z['blank']),
            'fs': float(z['frame_sec'])}


def viterbi(logp, cols, blanks, allowed):
    """CTC forced alignment with a blank column per blank state.
    cols: column of every target; blanks: column of the blank before target k (len L + 1, the last one after the end);
    allowed: (lo, hi) frame range per target. Returns the state of every frame (odd = target k = s // 2)."""
    T, L = logp.shape[0], len(cols)
    S = 2 * L + 1
    col = np.empty(S, dtype=np.int64)
    col[0::2] = blanks
    col[1::2] = cols
    lo = np.zeros(S, dtype=np.int64)
    hi = np.full(S, T, dtype=np.int64)
    for k, w in enumerate(allowed):
        lo[2 * k + 1], hi[2 * k + 1] = w[0], w[1]
        if len(w) > 2:                       # anchor: the blank before target k is over by then too
            hi[2 * k] = min(hi[2 * k], w[2])
    skip = np.zeros(S, dtype=bool)
    skip[3::2] = col[3::2] != col[1:-2:2]
    bp = np.zeros((T, S), dtype=np.int8)
    dp = np.full(S, NEG, dtype=np.float64)
    dp[0] = logp[0, col[0]]
    if lo[1] <= 0 < hi[1]:
        dp[1] = logp[0, col[1]]
    rng = np.arange(S)
    for t in range(1, T):
        s1 = np.concatenate(([NEG], dp[:-1]))
        s2 = np.where(skip, np.concatenate(([NEG, NEG], dp[:-2])), NEG)
        cand = np.stack([dp, s1, s2])
        arg = cand.argmax(0)
        best = cand[arg, rng]
        ok = (t >= lo) & (t < hi)
        dp = np.where(ok, best + logp[t, col], NEG)
        bp[t] = arg
    s = S - 1 if dp[S - 1] >= dp[S - 2] else S - 2
    if dp[s] <= NEG / 2:
        raise RuntimeError('no alignment fits: is every line of the sheet sung in this audio?')
    path = np.empty(T, dtype=np.int64)
    for t in range(T - 1, -1, -1):
        path[t] = s
        s -= int(bp[t, s])
    return path


def vocal_onsets(vocals, hop_s=0.01):
    import librosa
    y, sr = librosa.load(vocals, sr=22050, mono=True)
    hop = int(sr * hop_s)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop, aggregate=np.median, n_mels=96, fmax=8000)
    peaks = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=hop, units='frames', backtrack=False,
                                       delta=0.04, wait=4)
    strength = env[peaks] / (env.max() or 1)
    return librosa.frames_to_time(peaks, sr=sr, hop_length=hop), strength, y, sr


def build(sheet, ems, a):
    """targets for the whole sheet -> (logp, cols, blanks, owner)"""
    have = [k for k in ('ja', 'en') if k in ems]
    T = min(ems[k]['logp'].shape[0] for k in have)
    mats, base, index, blank_col = [], 0, {}, {}
    for k in have:
        e = ems[k]
        mats.append(e['logp'][:T])
        index[k] = {t: base + i for i, t in enumerate(e['tokens']) if i != e['blank'] and t}
        blank_col[k] = base + e['blank']
        base += e['logp'].shape[1]
    logp = np.concatenate(mats, axis=1)
    extra, merged = [], {}
    cols, langs, owner, missing = [], [], [], []

    def col_for(lang, spellings):
        ids = tuple(sorted({index[lang][v] for v in spellings if v in index[lang]}))
        if not ids:
            return None
        if len(ids) == 1:
            return ids[0]
        if ids not in merged:
            merged[ids] = logp.shape[1] + len(extra)
            extra.append(np.logaddexp.reduce(logp[:, list(ids)], axis=1))
        return merged[ids]

    for i, ln in enumerate(sheet['lines']):
        prev_en_word = False
        for j, (c, r, lg) in enumerate(ln['glyphs']):
            if not r:
                if c in SPACE or not c.strip():
                    prev_en_word = False
                continue
            if lg not in index:                       # no model for this language: borrow the other one
                lg = have[0]
            if lg == 'en':
                if prev_en_word is False and cols and langs[-1] == 'en' and owner[-1][0] == i and '|' in index['en']:
                    cols.append(index['en']['|']); langs.append('en'); owner.append((i, None))
                for q, ch in enumerate(r):
                    if ch == ' ':
                        if '|' in index['en']:
                            cols.append(index['en']['|']); langs.append('en'); owner.append((i, None))
                        continue
                    cl = col_for('en', (ch.upper(), ch.lower()))
                    if cl is None:
                        missing.append(ch)
                        continue
                    cols.append(cl); langs.append('en'); owner.append((i, j))
                prev_en_word = True
            else:
                for ch in r:
                    hira = LY.to_kata(ch)
                    sp = (ch, hira, ''.join(chr(ord(x) - 0x60) if 0x30A1 <= ord(x) <= 0x30F6 else x for x in ch))
                    cl = col_for(lg, sp)
                    if cl is None:
                        missing.append(ch)
                        continue
                    cols.append(cl); langs.append(lg); owner.append((i, j))
                prev_en_word = False
    if extra:
        logp = np.concatenate([logp, np.stack(extra, axis=1)], axis=1)
    blanks = [blank_col[langs[k]] for k in range(len(cols))] + [blank_col[langs[-1]]]
    return logp, cols, blanks, owner, langs, missing


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--sheet', required=True, help='lyrics.txt (see tools/short/lyrics.py)')
    ap.add_argument('--emissions-ja')
    ap.add_argument('--emissions-en')
    ap.add_argument('--vocals', help='separated (or dry) vocal: onsets for the final snap')
    ap.add_argument('--timing', help='timing.json of mv_analyze: beats / downbeats / duration are copied')
    ap.add_argument('--offset', type=float, default=0.0, help='seconds to add to every time (audio cut before alignment)')
    ap.add_argument('--onset-before', type=float, default=0.12)
    ap.add_argument('--onset-after', type=float, default=0.06)
    ap.add_argument('--out', required=True)
    ap.add_argument('--plots')
    a = ap.parse_args()

    sheet = LY.read_sheet(a.sheet)
    ems = {}
    if a.emissions_ja:
        ems['ja'] = load_em(a.emissions_ja)
    if a.emissions_en:
        ems['en'] = load_em(a.emissions_en)
    if not ems:
        sys.exit('give --emissions-ja and/or --emissions-en')
    fs = next(iter(ems.values()))['fs']
    logp, cols, blanks, owner, langs, missing = build(sheet, ems, a)
    if missing:
        print('no token for:', ''.join(sorted(set(missing))), file=sys.stderr)
    T = logp.shape[0]
    allowed = [[0, T, T] for _ in cols]
    first_target = {}
    for k, o in enumerate(owner):
        if o[1] is not None:
            first_target.setdefault(o, k)
    for i, ln in enumerate(sheet['lines']):          # @time anchors of the sheet: the glyph starts within +-0.12 s
        for gi, t in ln.get('anchors', []):
            j = gi
            while j < len(ln['glyphs']) and (i, j) not in first_target:
                j += 1
            k = first_target.get((i, j))
            if k is None:
                continue
            f0, f1 = int((t - a.offset - 0.12) / fs), int((t - a.offset + 0.12) / fs)
            allowed[k][0] = max(allowed[k][0], f0)
            allowed[k][2] = min(allowed[k][2], f1)
            for q in range(k - 1, -1, -1):           # every earlier target and blank is over by then
                if allowed[q][1] <= f1:
                    break
                allowed[q][1] = f1
                allowed[q][2] = min(allowed[q][2], f1)
    path = viterbi(logp, cols, blanks, [tuple(x) for x in allowed])
    L = len(cols)
    st = np.full(L, -1); en = np.full(L, -1)
    for t, s in enumerate(path):
        if s % 2 == 1:
            k = s // 2
            if st[k] < 0:
                st[k] = t
            en[k] = t
    conf = np.array([float(np.mean(logp[st[k]:en[k] + 1, cols[k]])) for k in range(L)])

    onsets = strength = None
    y = sr = None
    if a.vocals:
        onsets, strength, y, sr = vocal_onsets(a.vocals)

    def snap(t):
        if onsets is None:
            return None
        m = (onsets >= t - a.onset_before) & (onsets <= t + a.onset_after)
        if not m.any():
            return None
        cand, sc = onsets[m], strength[m]
        return float(cand[np.argmax(sc / (0.03 + np.abs(cand - t)))])

    by_glyph = {}
    for k, o in enumerate(owner):
        if o[1] is not None:
            by_glyph.setdefault(o, []).append(k)
    out_lines, weak = [], []
    off = a.offset
    for i, ln in enumerate(sheet['lines']):
        chars = []
        word_start = True
        for j, (c, r, lg) in enumerate(ln['glyphs']):
            ks = by_glyph.get((i, j))
            if c in SPACE:
                word_start = True
            if not ks:
                chars.append({'c': c, 'start': None, 'lang': lg})
                continue
            ctc = st[ks[0]] * fs + fs / 2
            first_letter = lg != 'en' or word_start
            on = snap(ctc) if first_letter else None
            chars.append({'c': c, 'start': round((on if on is not None else ctc) + off, 3), 'lang': lg,
                          'ctc': round(ctc + off, 3), 'onset': None if on is None else round(on + off, 3),
                          'conf': round(float(np.mean(conf[ks])), 2)})
            word_start = False
        nxt = None
        for ch in reversed(chars):
            if ch['start'] is None:
                ch['start'] = nxt
            else:
                nxt = ch['start']
        prev = -1.0
        for ch in chars:
            if ch['start'] is None:
                ch['start'] = prev
            if ch['start'] <= prev:
                ch['start'] = round(prev + 0.01, 3)
            prev = ch['start']
        ks_line = [k for k, o in enumerate(owner) if o[0] == i and o[1] is not None]
        line_end = round((en[max(ks_line)] + 1) * fs + off, 3) if ks_line else prev + 0.3
        for j, ch in enumerate(chars):
            ch['end'] = chars[j + 1]['start'] if j + 1 < len(chars) else round(max(line_end, ch['start'] + 0.1), 3)
        # words: runs between spaces (an English word, or a Japanese phrase written with spaces)
        words, cur = [], []
        for ch in chars + [{'c': ' '}]:
            if ch['c'] in SPACE:
                if cur:
                    words.append({'text': ''.join(x['c'] for x in cur), 'start': cur[0]['start'], 'end': cur[-1]['end']})
                cur = []
            else:
                cur.append(ch)
        cf = [ch['conf'] for ch in chars if ch.get('conf') is not None]
        mean_conf = round(float(np.mean(cf)), 2) if cf else None
        nl = {k: ln[k] for k in ('text', 'sub', 'section', 'emph', 'group', 'lang')}
        nl.update({'start': chars[0]['start'], 'end': chars[-1]['end'], 'conf': mean_conf, 'chars': chars, 'words': words})
        out_lines.append(nl)
        if mean_conf is not None and mean_conf < -4.0:
            weak.append({'line': i, 'text': ln['text'], 'conf': mean_conf})

    res = {'version': 'short-align 1', 'duration': round(T * fs + off, 3), 'lines': out_lines,
           'models': {k: os.path.basename(p) for k, p in (('ja', a.emissions_ja), ('en', a.emissions_en)) if p}}
    if a.timing:
        tj = json.load(open(a.timing, encoding='utf-8'))
        for k in ('beats', 'downbeats', 'bpm', 'duration'):
            if k in tj:
                res[k] = tj[k]
    n_on = sum(1 for l in out_lines for c in l['chars'] if c.get('onset') is not None)
    n_all = sum(1 for l in out_lines for c in l['chars'] if c.get('ctc') is not None)
    res['report'] = {'lines': len(out_lines), 'timed_glyphs': n_all, 'snapped_to_onset': n_on, 'weak': weak,
                     'missing_tokens': ''.join(sorted(set(missing)))}
    json.dump(res, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{len(out_lines)} lines, {n_all} timed glyphs, {n_on} on a vocal onset -> {a.out}")
    for i, l in enumerate(out_lines, 1):
        print(f"{i:3d} {l['start']:7.2f}-{l['end']:7.2f} conf {l['conf']}  {l['text']}")
    for w in weak:
        print('WEAK line', w['line'] + 1, w['conf'], w['text'], file=sys.stderr)
    if a.plots and y is not None:
        plot(a.plots, out_lines, res.get('beats', []), y, sr, off)


def plot(outdir, lines, beats, y, sr, off):
    import librosa
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib import font_manager
    for f in ('Noto Sans CJK JP', 'IPAGothic', 'IPAexGothic', 'Yu Gothic', 'MS Gothic'):
        if any(f == x.name for x in font_manager.fontManager.ttflist):
            plt.rcParams['font.family'] = f
            break
    os.makedirs(outdir, exist_ok=True)
    hop = 256
    S = librosa.amplitude_to_db(np.abs(librosa.stft(y, n_fft=1024, hop_length=hop)), ref=np.max)
    S = S[: S.shape[0] // 3]
    beats = np.array(beats or [])
    for n, l in enumerate(lines, 1):
        t0, t1 = l['start'] - off - 0.4, l['end'] - off + 0.3
        f0, f1 = max(0, int(t0 * sr / hop)), int(t1 * sr / hop)
        fig, ax = plt.subplots(figsize=(max(8, (t1 - t0) * 3.2), 3.2), dpi=100)
        top = S.shape[0] * sr / 1024
        ax.imshow(S[:, f0:f1], origin='lower', aspect='auto', cmap='magma', extent=[t0, t1, 0, top], vmin=-70, vmax=0)
        for b in beats[(beats >= t0 + off) & (beats <= t1 + off)] - off:
            ax.axvline(b, ymax=0.06, color='#7fd3ff', lw=2)
        for ch in l['chars']:
            if not ch['c'].strip() or ch.get('ctc') is None:
                continue
            col = '#ffffff' if ch.get('onset') is not None else '#ffd84a'
            ax.axvline(ch['start'] - off, color=col, lw=1.0)
            ax.text(ch['start'] - off + 0.01, top * 0.86, ch['c'], color=col, fontsize=13, va='top')
        ax.set_xlim(t0, t1)
        ax.set_yticks([])
        ax.set_title(f"line {n}  {l['start']:.2f}-{l['end']:.2f}  conf {l['conf']}", fontsize=9)
        fig.tight_layout()
        fig.savefig(os.path.join(outdir, f'line{n:02d}.png'))
        plt.close(fig)


if __name__ == '__main__':
    main()
