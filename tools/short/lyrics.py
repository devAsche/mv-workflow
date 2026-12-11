"""Read a short's lyric sheet and give every glyph the sound it is sung with.

The sheet (lyrics.txt, UTF-8) is plain text, one sung line per line:

    # a comment
    [サビ]                          a section name (kept on the following lines; a section starting with
                                    サビ / chorus / hook makes its lines emphasised)
    When I'm away from you, I miss your touch
    > 俺が君の側に居れない時、君に触ることができないなんて
                                    a line starting with ">" is the translation of the line above it: shown
                                    small with that line, never aligned to the voice
    {運命|さだめ}に抗って            {shown|sung} when the sung reading is not the usual one (also for
                                    censored words: {f*ck|fuck}, numbers: {1000|せん}, {24/7|twenty four seven})
    !この感情は                     "!" in front: this line is a highlight (bigger, stronger motion)
    (blank line)                    blank lines group lines into screens / blocks (a hint for the plan)

Every glyph gets (glyph, reading, lang): lang "ja" readings are katakana for the Japanese CTC model
(reazon-research/japanese-wav2vec2-large-rs35kh), lang "en" readings are upper-case letters and
apostrophes for the English one (facebook/wav2vec2-large-960h-lv60-self). Spaces and punctuation get an empty
reading (they take the time of the next sung glyph). Kanji readings come from MeCab + UniDic (fugashi,
unidic-lite: pip install fugashi unidic-lite); a word written in several kanji is split by the readings
each kanji has alone (雨粒 アマツブ -> 雨 アマ / 粒 ツブ).
"""
import re
import unicodedata

SPACE = set(' 　\t')
SMALL = set('ァィゥェォャュョヮぁぃぅぇぉゃゅょゎ')
_TAGGER = []

JA_DIGIT = {'0': 'ゼロ', '1': 'イチ', '2': 'ニ', '3': 'サン', '4': 'ヨン', '5': 'ゴ', '6': 'ロク', '7': 'ナナ', '8': 'ハチ',
            '9': 'キュウ'}


def ja_number(n):
    """katakana reading of a whole number below 10^8 (1000 -> セン, 24 -> ニジュウヨン)"""
    if n == 0:
        return 'ゼロ'
    D = ['', 'イチ', 'ニ', 'サン', 'ヨン', 'ゴ', 'ロク', 'ナナ', 'ハチ', 'キュウ']
    SP = {(3, 100): 'サンビャク', (6, 100): 'ロッピャク', (8, 100): 'ハッピャク', (3, 1000): 'サンゼン', (8, 1000): 'ハッセン',
          (1, 1000): 'セン', (1, 100): 'ヒャク', (1, 10): 'ジュウ'}

    def below(n):
        out = ''
        for u, name in ((1000, 'セン'), (100, 'ヒャク'), (10, 'ジュウ')):
            d, n = divmod(n, u)
            if d:
                out += SP.get((d, u), D[d] + name)
        return out + D[n]
    man, rest = divmod(n, 10000)
    return (below(man) + 'マン' if man else '') + (below(rest) if rest else '')


def en_number(n):
    ones = 'ZERO ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINE TEN ELEVEN TWELVE THIRTEEN FOURTEEN FIFTEEN SIXTEEN SEVENTEEN EIGHTEEN NINETEEN'.split()
    tens = 'x x TWENTY THIRTY FORTY FIFTY SIXTY SEVENTY EIGHTY NINETY'.split()
    if n < 20:
        return ones[n]
    if n < 100:
        return tens[n // 10] + ('' if n % 10 == 0 else ' ' + ones[n % 10])
    if n < 1000:
        return ones[n // 100] + ' HUNDRED' + ('' if n % 100 == 0 else ' ' + en_number(n % 100))
    if n < 1000000:
        return en_number(n // 1000) + ' THOUSAND' + ('' if n % 1000 == 0 else ' ' + en_number(n % 1000))
    return ' '.join(ones[int(c)] for c in str(n))


def tagger():
    if not _TAGGER:
        import fugashi
        _TAGGER.append(fugashi.Tagger())
    return _TAGGER[0]


def to_kata(s):
    return ''.join(chr(ord(c) + 0x60) if 0x3041 <= ord(c) <= 0x3096 else c for c in s)


def is_kanji(c):
    return '一' <= c <= '鿿' or '㐀' <= c <= '䶿' or c in '々〆ヶ'


def is_kana(c):
    return 'ぁ' <= c <= 'ゟ' or '゠' <= c <= 'ヿ'


def is_latin(c):
    c = unicodedata.normalize('NFKC', c)
    return c.isascii() and (c.isalpha() or c in "'’")


def morae(kata):
    out = []
    for c in kata:
        if out and (c in SMALL):
            out[-1] += c
        else:
            out.append(c)
    return out


def kanji_alone(c):
    """the reading a single kanji has on its own (for splitting a word's reading between its kanji)"""
    try:
        w = list(tagger()(c))
        if len(w) == 1 and w[0].feature.kana:
            return w[0].feature.kana
    except Exception:
        pass
    return ''


def split_run(run, reading):
    """share a reading (katakana) between the kanji of a run, by the length each kanji's own reading has"""
    m = morae(reading)
    if len(run) == 1 or not m:
        return [reading] + [''] * (len(run) - 1)
    w = [max(1, len(morae(kanji_alone(c)) or ['x'])) for c in run]
    if len(m) < len(run):
        return [''.join(m[i:i + 1]) for i in range(len(run) - 1)] + [''.join(m[len(run) - 1:])]
    tot, acc, cuts = sum(w), 0, []
    for i in range(len(run) - 1):
        acc += w[i]
        cuts.append(round(acc / tot * len(m)))
    # every kanji gets at least one mora, cuts increase
    fixed, prev = [], 0
    for i, k in enumerate(cuts):
        k = max(prev + 1, min(k, len(m) - (len(run) - 1 - i)))
        fixed.append(k)
        prev = k
    bounds = [0] + fixed + [len(m)]
    return [''.join(m[bounds[i]:bounds[i + 1]]) for i in range(len(run))]


def token_chars(surface, kana):
    """[(glyph, reading)] for one MeCab token: kana glyphs read as themselves, the rest of the reading goes to the kanji"""
    if not kana or kana == '*':
        return [(c, to_kata(c) if is_kana(c) else (JA_DIGIT.get(c, ''))) for c in surface]
    kana = to_kata(kana)
    segs = []                          # (is_kanji_run, text)
    for c in surface:
        k = not is_kana(c)
        if segs and segs[-1][0] == k:
            segs[-1] = (k, segs[-1][1] + c)
        else:
            segs.append((k, c))
    pat = ''.join('(.+?)' if k else '(' + re.escape(to_kata(t)) + ')' for k, t in segs)
    mt = re.fullmatch(pat, kana)
    if not mt:                         # reading does not follow the spelling: share it over all glyphs
        return list(zip(surface, split_run(surface, kana)))
    out = []
    for (k, t), g in zip(segs, mt.groups()):
        if k:
            out += list(zip(t, split_run(t, g)))
        else:
            out += [(c, to_kata(c)) for c in t]
    return out


def ja_chars(text):
    out = []
    for w in tagger()(text):
        out += token_chars(w.surface, w.feature.kana)
    # MeCab drops spaces: put them back where the text has them
    res, j = [], 0
    for c in text:
        if j < len(out) and out[j][0] == c:
            res.append((c, out[j][1]))
            j += 1
        else:
            res.append((c, ''))
    return res


def en_word_reading(word):
    w = unicodedata.normalize('NFKC', word).replace('’', "'")
    if w.isdigit():
        return en_number(int(w))
    return ''.join(ch.upper() for ch in w if ch.isalpha() or ch == "'")


def parse_overrides(line):
    """'{運命|さだめ}に' -> display text, and a list of (start, end, reading) spans in it"""
    text, spans = '', []
    for m in re.finditer(r'\{([^|{}]+)\|([^{}]*)\}|([^{]+|\{)', line):
        if m.group(1) is not None:
            spans.append((len(text), len(text) + len(m.group(1)), m.group(2)))
            text += m.group(1)
        else:
            text += m.group(3)
    return text, spans


def lang_of(reading_src):
    return 'en' if any(c.isascii() and c.isalpha() for c in reading_src) and not any(is_kana(c) or is_kanji(c) for c in reading_src) else 'ja'


def glyph_readings(raw):
    """display text and [(glyph, reading, lang)] for one sung line (overrides already in raw)"""
    text, spans = parse_overrides(raw)
    lat = sum(1 for c in text if is_latin(c))
    lang_hint = 'en' if lat > sum(1 for c in text if is_kana(c) or is_kanji(c)) else 'ja'
    out = [None] * len(text)
    for s, e, r in spans:                   # an override: its reading is shared over its glyphs
        lg = lang_of(r)
        if lg == 'en':
            words = r.split()
            vis = [i for i in range(s, e) if text[i] not in SPACE]
            rd = [en_word_reading(x) for x in words]
            # the whole reading sits on the first glyph of each visible word; other glyphs are silent
            starts = [i for i in vis if i == s or text[i - 1] in SPACE]
            for i in range(s, e):
                out[i] = (text[i], '', 'en')
            for k, i in enumerate(starts):
                out[i] = (text[i], ' '.join(rd[k:]) if k == len(starts) - 1 else rd[k], 'en')
        else:
            kat = to_kata(r.replace(' ', ''))
            parts = split_run(text[s:e], kat) if all(not is_kana(c) for c in text[s:e]) else [to_kata(c) for c in r]
            if len(parts) != e - s:
                parts = [kat] + [''] * (e - s - 1)
            for k, i in enumerate(range(s, e)):
                out[i] = (text[i], parts[k], 'ja')
    # the rest: latin runs are English words, everything else Japanese
    i = 0
    while i < len(text):
        if out[i] is not None:
            i += 1
            continue
        j = i
        while j < len(text) and out[j] is None:
            j += 1
        seg = text[i:j]
        k = 0
        while k < len(seg):
            c = seg[k]
            if c.isdigit():                 # a number: English when the nearest letter before or after it is latin
                m = k
                while m < len(seg) and seg[m].isdigit():
                    m += 1
                near = [x for x in (text[:i + k].rstrip(' ,.!?')[-1:], text[i + m:].lstrip(' ,.!?')[:1]) if x and not x.isdigit()]
                num = int(unicodedata.normalize('NFKC', seg[k:m]))
                en = bool(near) and all(is_latin(x) for x in near) or (not near and lang_hint == 'en')
                rd = en_number(num) if en else ja_number(num)
                for q in range(k, m):
                    out[i + q] = (seg[q], rd if q == k else '', 'en' if en else 'ja')
                k = m
                continue
            if is_latin(c):
                m = k
                while m < len(seg) and (is_latin(seg[m]) or seg[m] == '-'):
                    m += 1
                word = seg[k:m]
                rd = en_word_reading(word.replace('-', ''))
                # letters read as themselves, so a word's glyphs keep their own sounds
                for q, ch in enumerate(word):
                    up = unicodedata.normalize('NFKC', ch).replace('’', "'").upper()
                    if ch.isdigit():
                        out[i + k + q] = (ch, rd if q == 0 else '', 'en')
                    else:
                        out[i + k + q] = (ch, up if (up.isalpha() or up == "'") else '', 'en')
                k = m
            else:
                m = k
                while m < len(seg) and not (is_latin(seg[m]) or seg[m].isdigit()):
                    m += 1
                for q, (ch, r) in enumerate(ja_chars(seg[k:m])):
                    if ch.isdigit() and not r:
                        r = JA_DIGIT.get(unicodedata.normalize('NFKC', ch), '')
                    out[i + k + q] = (ch, r, 'ja')
                k = m
        i = j
    return text, out


CHORUS = re.compile(r'(サビ|chorus|hook|refrain)', re.I)


ANCHOR = re.compile(r'@(?:(\d+):)?(\d+(?:\.\d+)?)\s?')


def strip_anchors(s):
    """'@22.5 Oh, @1:03.2 ooh' -> 'Oh, ooh' and [(display glyph index, seconds)]: the glyph after an anchor is sung at
    that time (+-0.12 s). For words a speech model cannot place (vowel-only ad-libs such as "Oh, ooh-woah", humming,
    a long held note before the word): listen once and write the time in front of the word."""
    out, anchors, pos = '', [], 0
    for m in ANCHOR.finditer(s):
        out += s[pos:m.start()]
        t = float(m.group(2)) + 60 * float(m.group(1) or 0)
        anchors.append((len(parse_overrides(out)[0]), t))
        pos = m.end()
    out += s[pos:]
    return out, anchors


def read_sheet(path_or_text):
    """lyrics.txt -> {"lines": [{text, raw, sub, section, emph, group, glyphs: [[c, reading, lang]], lang}]}"""
    try:
        src = open(path_or_text, encoding='utf-8-sig').read()
    except (OSError, ValueError):
        src = path_or_text
    lines, section, group, gap = [], '', 0, False
    for raw in src.splitlines():
        s = raw.strip()
        if not s:
            gap = True
            continue
        if s.startswith('#'):
            continue
        m = re.fullmatch(r'[\[【](.+?)[\]】]', s)
        if m:
            section = m.group(1).strip()
            gap = True
            continue
        if s.startswith('>') or s.startswith('＞'):
            if lines:
                sub = s[1:].strip()
                lines[-1]['sub'] = (lines[-1]['sub'] + '\n' + sub) if lines[-1]['sub'] else sub
            continue
        emph = s.startswith('!') or s.startswith('！')
        if emph:
            s = s[1:].strip()
        if gap and lines:
            group += 1
        gap = False
        s, anchors = strip_anchors(s)
        text, gl = glyph_readings(s)
        langs = [g[2] for g in gl if g[1]]
        lines.append({'text': text, 'raw': s, 'sub': '', 'section': section, 'emph': emph or bool(CHORUS.search(section)),
                      'group': group, 'glyphs': [list(g) for g in gl], 'anchors': anchors,
                      'lang': 'en' if langs and langs.count('en') > len(langs) / 2 else 'ja'})
    return {'lines': lines}


if __name__ == '__main__':
    import json, sys
    print(json.dumps(read_sheet(sys.argv[1]), ensure_ascii=False, indent=1))
