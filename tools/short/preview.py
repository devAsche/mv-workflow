#!/usr/bin/env python3
"""Timing preview of a planned short, made in the cloud before After Effects: the footage proxy with every glyph drawn
at the moment the spec makes it readable, in its zone, with the song's sound. For checking that words land on the
voice (and where the lyric sits); the look comes from After Effects later.

    python tools/short/preview.py spec.json proxy.mp4 -o preview.mp4 [--font path.ttf] [--zones] [--clock]

Rules drawn here are the ones MVJZ builds with (mv_jz_ext.jsx): sync "char" -> a glyph is fully in at (its sung time
- lead), sync "word" -> a word (a run between spaces) is fully in at its first glyph's time - lead, no sync -> the whole
screen is in by readBy. Glyphs fade in over syncDur before that moment. Glyphs sung too close to the switch are moved
earlier as mvJzKeepWhole does (--marks tints them); After Effects groups words into layers by layout, so in "word" sync a
layer of several words follows its first word. Subs show from their start to their end.
"""
import argparse, os, subprocess, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

BASIC = ImageFont.Layout.BASIC


def TT(path, size):
    return ImageFont.truetype(path, size, layout_engine=BASIC)

SPACE = set(' 　\t')
FONTS = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',
         'C:/Windows/Fonts/YuGothB.ttc', '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',
         '/usr/share/fonts/truetype/fonts-japanese-gothic.ttf']


def font_path(p):
    for f in ([p] if p else []) + FONTS:
        if f and os.path.exists(f):
            return f
    sys.exit('no Japanese font found: give --font')


def keep_whole(T, c, spec, lead, out_dur=0.25):
    """mvJzKeepWhole (mv_jz_ext.jsx): a glyph sung too close to the switch is shown earlier so the line is whole for
    readHold + readPer per glyph after it (at most readMax) before it leaves. The exit length is only known inside
    After Effects; 0.25 s (shortened to the room left, as there) stands in for it. Returns times and moved flags."""
    T = list(T)
    n = len(T)
    if not n or spec.get('keepWhole') is False:
        return T, [False] * n
    hold, per, cap = spec.get('readHold', 0.25), spec.get('readPer', 0.1), spec.get('readMax', 1.4)
    dur = c['end'] - c['start']
    rel = [t - c['start'] for t in T]
    room = dur - (rel[-1] - lead + hold)
    out = min(out_dur, room) if room >= 0.15 else 0
    exit_at = dur - out
    floor = min(0.1, exit_at * 0.5)
    moved = [False] * n
    for k in range(n - 1, -1, -1):
        lim = exit_at - min(cap, hold + per * (n - 1 - k)) + lead
        if rel[k] > lim + 1e-6:
            rel[k] = max(lim, floor)
            moved[k] = True
    for k in range(1, n):
        rel[k] = max(rel[k], rel[k - 1])
    return [c['start'] + r for r in rel], moved


def glyph_times(c, spec, lead):
    """time each character of c['text'] becomes fully visible (spaces / breaks: None), and whether the time was moved
    earlier than the voice by the keep-whole rule"""
    text, ts = c['text'], c.get('chars') or []
    sync = c.get('sync')
    moved = [False] * len(ts)
    if sync and ts:
        ts, moved = keep_whole(ts, c, spec, lead)
    out, mv, j = [], [], 0
    word_t = word_m = None
    for ch in text:
        if ch in SPACE or ch == '\n':
            out.append(None)
            mv.append(False)
            word_t = None
            continue
        k = min(j, len(ts) - 1)
        t = ts[k] if ts else c['start']
        j += 1
        if sync == 'char':
            out.append(max(c['start'], t - lead))
            mv.append(bool(ts) and moved[k])
        elif sync == 'word':
            if word_t is None:
                word_t, word_m = max(c['start'], t - lead), bool(ts) and moved[k]
            out.append(word_t)
            mv.append(word_m)
        else:
            out.append(max(c['start'], (c.get('readBy') or c['start'])) if ts else c['start'])
            mv.append(False)
    return out, mv


def layout(text, font_file, box, max_size):
    """wrap text into the box (px): returns size, [(line string, [char indices])]"""
    x0, y0, w, h = box
    words_mode = '\n' not in text and any(ch in SPACE for ch in text)
    size = max_size
    while size > 14:
        f = TT(font_file, size)
        lines, cur, cur_idx = [], '', []
        if words_mode:
            tokens, buf, idx = [], '', []
            for i, ch in enumerate(text + ' '):
                if ch in SPACE:
                    if buf:
                        tokens.append((buf, idx))
                    buf, idx = '', []
                else:
                    buf += ch
                    idx.append(i)
            for tok, idx in tokens:
                trial = (cur + ' ' + tok) if cur else tok
                if f.getlength(trial) <= w * 0.92 or not cur:
                    cur, cur_idx = trial, cur_idx + ([None] if cur else []) + idx
                else:
                    lines.append((cur, cur_idx))
                    cur, cur_idx = tok, list(idx)
        else:
            for i, ch in enumerate(text):
                if ch == '\n':
                    if cur:
                        lines.append((cur, cur_idx))
                    cur, cur_idx = '', []
                    continue
                if f.getlength(cur + ch) <= w * 0.92 or not cur:
                    cur += ch
                    cur_idx.append(i)
                else:
                    lines.append((cur, cur_idx))
                    cur, cur_idx = ch, [i]
        if cur:
            lines.append((cur, cur_idx))
        if len(lines) * size * 1.3 <= h * 0.9 and all(f.getlength(l) <= w * 0.95 for l, _ in lines):
            return size, lines
        size -= 4
    return size, lines


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('spec')
    ap.add_argument('proxy')
    ap.add_argument('-o', '--out', required=True)
    ap.add_argument('--font')
    ap.add_argument('--zones', action='store_true', help='draw the zones and the Shorts safe area')
    ap.add_argument('--clock', action='store_true', help='print the time in the corner')
    ap.add_argument('--fps', type=float, default=30)
    ap.add_argument('--marks', action='store_true', help='tint yellow the glyphs shown before their voice by the keep-whole rule')
    a = ap.parse_args()
    import json
    spec = json.load(open(a.spec, encoding='utf-8'))
    ff = font_path(a.font)
    W, H = spec['width'], spec['height']
    pw, ph = 540, 960
    k = pw / W
    lead = spec.get('lead', 0.06)
    cuts = []
    for c in spec['cuts']:
        if c.get('kind', 'lyric') != 'lyric' and not c.get('text'):
            continue
        z = c.get('zone') or {'x': 0.06 * W, 'y': 0.25 * H, 'w': 0.88 * W, 'h': 0.25 * H}
        box = (z['x'] * k, z['y'] * k, z['w'] * k, z['h'] * k)
        text = c['text'].replace('\n', ' ') if c.get('kind', 'lyric') == 'lyric' else c['text']
        cc = dict(c, text=text)
        size, lines = layout(text, ff, box, int(min(box[3] / 2.2, 64 if c.get('emph') else 48)))
        gt, gm = glyph_times(cc, spec, lead)
        cuts.append((cc, box, size, lines, gt, gm, max(0.03, c.get('syncDur') or 0.12)))
    subs = spec.get('subs', [])
    sfont = TT(ff, 15)
    dur = spec.get('duration') or max(c['end'] for c in spec['cuts'])
    n = int(dur * a.fps)
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', a.proxy, '-vf', f'scale={pw}:{ph},fps={a.fps}', '-f', 'rawvideo',
                            '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{pw}x{ph}', '-r', str(a.fps),
                            '-i', '-', '-i', a.proxy, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '23', '-preset', 'veryfast',
                            '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', a.out], stdin=subprocess.PIPE)
    fonts = {}
    for fi in range(n):
        raw = dec.stdout.read(pw * ph * 3)
        if len(raw) < pw * ph * 3:
            break
        t = fi / a.fps
        im = Image.frombuffer('RGB', (pw, ph), raw).convert('RGBA')
        layer = Image.new('RGBA', (pw, ph), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        if a.zones:
            d.rectangle([0.06 * pw, 0.115 * ph, 0.82 * pw, 0.78 * ph], outline=(200, 200, 200, 90))
        for c, box, size, lines, gt, gm, fade in cuts:
            if not (c['start'] <= t < c['end']):
                continue
            f = fonts.setdefault(size, TT(ff, size))
            x0, y0, bw, bh = box
            if a.zones:
                d.rectangle([x0, y0, x0 + bw, y0 + bh], outline=(255, 80, 80, 140))
            total_h = len(lines) * size * 1.3
            y = y0 + (bh - total_h) / 2
            for line, idx in lines:
                lw = f.getlength(line)
                x = x0 + (bw - lw) / 2
                for ch, i in zip(line, idx):
                    adv = f.getlength(ch)
                    if i is not None and gt[i] is not None:
                        al = 1.0 if t >= gt[i] else max(0.0, 1 - (gt[i] - t) / fade)
                        if al > 0:
                            d.text((x + 1.5, y + 1.5), ch, font=f, fill=(0, 0, 0, int(150 * al)))
                            col = (255, 226, 120) if (a.marks and gm[i]) else (255, 255, 255)
                            d.text((x, y), ch, font=f, fill=col + (int(255 * al),))
                    x += adv
                y += size * 1.3
        for s in subs:
            if s['start'] - 0.12 <= t < s['end']:
                al = min(1.0, max(0.0, (t - s['start'] + 0.12) / 0.12))
                txt = s['text']
                tw = sfont.getlength(txt)
                x = s.get('x', 0.5) * pw - tw / 2
                y = s.get('y', 0.6) * ph
                d.text((x + 1, y + 1), txt, font=sfont, fill=(0, 0, 0, int(160 * al)))
                d.text((x, y), txt, font=sfont, fill=(235, 235, 235, int(235 * al)))
        if a.clock:
            d.text((8, ph - 22), f'{t:6.2f}', font=sfont, fill=(255, 255, 0, 220))
        im = Image.alpha_composite(im, layer).convert('RGB')
        enc.stdin.write(im.tobytes())
    enc.stdin.close()
    enc.wait()
    dec.kill()
    print('preview ->', a.out)


if __name__ == '__main__':
    main()
