"""Audit when lyric layers appear against the singing (2026-12-17, 脳内777 jk2 「歌詞のずれがまだある」).

The character alignment (timing_chars.json from align_lyrics.py) is right most of the time but can put a line start far too
early after a long held note, and section scripts that copy a repeated chorus by a fixed offset drift from the singer.
So the audit does not trust the alignment alone: it draws the vocal stem as a spectrogram strip with
  - yellow ticks + characters on top: the aligned character starts,
  - green lines + names at the bottom: the time each lyric layer first becomes readable (opacity >= 50 % and scale >= 25 %),
and you read off whether each green line sits on the start of the syllable it shows. For laughs and stabs (HAHA, BET) the
vocal RMS bursts are more reliable than the alignment: `--bursts t0:t1` prints them.

usage
  python3 lyric_sync_audit.py events  <job.json> [<job.json> ...] --match '(type|brush|letter)' > events.json
  python3 lyric_sync_audit.py sheet   vocals.wav timing_chars.json events.json out.jpg 151:157 157:163 ...
  python3 lyric_sync_audit.py bursts  vocals.wav 171.9:175.1

Job files are build_kinetic jobs ({"params": {"layers": [...]}}) with keys as [t, value, ease] lists.
Nothing song-specific is stored here; lyrics come from the private timing file at run time.
"""
import json
import re
import sys

import numpy as np


def _jpfont(size):
    # Linux (cloud) first, then the fonts every Windows 11 PC has
    from PIL import ImageFont
    for p in ("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", "/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf",
              "C:/Windows/Fonts/YuGothM.ttc", "C:/Windows/Fonts/meiryo.ttc", "C:/Windows/Fonts/msgothic.ttc"):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()


F = 1 / 24


def _val(k, t):
    if not isinstance(k, list) or not k or not isinstance(k[0], list):
        return k
    if t <= k[0][0]:
        return k[0][1]
    for a, b in zip(k, k[1:]):
        if a[0] <= t < b[0]:
            if len(a) > 2 and a[2] == "hold":
                return a[1]
            u = (t - a[0]) / max(1e-9, b[0] - a[0])
            if isinstance(a[1], list):
                return [x + (y - x) * u for x, y in zip(a[1], b[1])]
            return a[1] + (b[1] - a[1]) * u
    return k[-1][1]


def visible_from(layer):
    """first frame time at which the layer is readable (opacity >= 50, |scale| >= 25 %), or None."""
    tr = layer.get("tr", {})
    op, sc = tr.get("opacity", 100), tr.get("scale", [100, 100])
    t = layer["t0"]
    while t < layer["t1"] - 1e-6:
        o, s = _val(op, t), _val(sc, t)
        s = s[0] if isinstance(s, list) else s
        if (o is None or o >= 50) and (s is None or abs(s) >= 25):
            return t
        t += F
    return None


def events(paths, match):
    pat = re.compile(match, re.I)
    out, seen = [], set()
    for p in paths:
        for ly in json.load(open(p, encoding="utf-8"))["params"]["layers"]:
            im = ly.get("image")
            path = im.get("path", "") if isinstance(im, dict) else ""
            if not (path and pat.search(path)) and not pat.search(ly["name"]):
                continue
            if "drip" in ly["name"] or path.endswith("_d.png"):
                continue
            v = visible_from(ly)
            if v is None or round(v, 3) in seen:
                continue
            seen.add(round(v, 3))
            out.append([round(v, 4), ly["name"]])
    return sorted(out)


def sheet(wav, timing, evfile, out, ranges):
    import librosa
    from PIL import Image, ImageDraw, ImageFont
    y, sr = librosa.load(wav, sr=22050, mono=True)
    tc = json.load(open(timing, encoding="utf-8"))
    chars = [(c["start"], c["c"]) for ln in tc["lines"] for c in ln.get("chars", []) if c["c"].strip()]
    ev = json.load(open(evfile, encoding="utf-8"))
    fj, fs = _jpfont(15), _jpfont(12)
    W, H, TOP, BOT = 1900, 170, 22, 40
    ims = []
    for t0, t1 in ranges:
        seg = y[int(t0 * sr):int(t1 * sr)]
        S = librosa.amplitude_to_db(np.abs(librosa.stft(seg, n_fft=1024, hop_length=64)), ref=np.max)[:200]
        S = np.clip((S + 60) / 60, 0, 1)
        sp = Image.fromarray((255 * S[::-1]).astype(np.uint8)).resize((W, H)).convert("RGB")
        im = Image.new("RGB", (W, H + TOP + BOT)); im.paste(sp, (0, TOP)); d = ImageDraw.Draw(im)
        X = lambda t: (t - t0) / (t1 - t0) * W
        t = np.ceil(t0 * 2) / 2
        while t < t1:
            d.line([(X(t), TOP + H), (X(t), TOP + H + 6)], fill=(200, 200, 200))
            d.text((X(t) + 2, TOP + H + 22), f"{t:.1f}", fill=(160, 160, 160), font=fs)
            t += 0.5
        for t, c in chars:
            if t0 <= t < t1:
                d.line([(X(t), TOP - 4), (X(t), TOP + 10)], fill=(255, 210, 0)); d.text((X(t) + 1, 1), c, fill=(255, 210, 0), font=fj)
        for t, n in ev:
            if t0 <= t < t1:
                d.line([(X(t), TOP), (X(t), TOP + H + 4)], fill=(0, 255, 90), width=2)
                d.text((X(t) + 2, TOP + H + 6), n, fill=(0, 255, 90), font=fs)
        ims.append(im)
    out_im = Image.new("RGB", (W, sum(i.height + 4 for i in ims)))
    y0 = 0
    for i in ims:
        out_im.paste(i, (0, y0)); y0 += i.height + 4
    out_im.save(out, quality=85)
    print(out, out_im.size)


def bursts(wav, t0, t1, rel=0.3):
    """rising edges of the vocal RMS (5 ms hop): where each laugh / stab starts."""
    import librosa
    y, sr = librosa.load(wav, sr=22050, mono=True, offset=t0, duration=t1 - t0)
    hop = 110
    r = librosa.feature.rms(y=y, frame_length=1024, hop_length=hop)[0]
    rs = np.convolve(r, np.ones(5) / 5, "same")
    t = t0 + np.arange(len(rs)) * hop / sr
    out = []
    for i in range(3, len(rs) - 3):
        if rs[i] >= rs[i - 3:i + 4].max() and rs[i] > rel * rs.max():
            j = i
            while j > 0 and rs[j - 1] < rs[j] and rs[j] > 0.35 * rs[i]:
                j -= 1
            out.append(round(float(t[j]), 2))
    return out


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "events":
        args = sys.argv[2:]
        match = r"(type|brush|letter)"
        if "--match" in args:
            i = args.index("--match"); match = args[i + 1]; args = args[:i] + args[i + 2:]
        print(json.dumps(events(args, match), ensure_ascii=False))
    elif cmd == "sheet":
        wav, timing, evf, out = sys.argv[2:6]
        sheet(wav, timing, evf, out, [tuple(map(float, a.split(":"))) for a in sys.argv[6:]])
    elif cmd == "bursts":
        t0, t1 = map(float, sys.argv[3].split(":"))
        print(bursts(sys.argv[2], t0, t1))
    else:
        sys.exit(__doc__)
