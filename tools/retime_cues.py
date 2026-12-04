"""retime_cues.py - lyric timing v8 for NEON ADDICTION (replaces v7's MMS phrase starts).
Measured 2026-12-04: v7's MMS starts sit no closer to the vocal onsets than random times (23% within 20 ms,
random 24%), while the CTC character starts (timing_chars_ctc.json) sit within 20 ms of a vocal onset 67% of the time.
Method per cue, in song order:
  1. find the cue's text in the CTC character stream, moving forward only (repeated words such as
     "higher higher" are matched in order), within +-0.6 s of the old time;
  2. move it to the strongest vocal onset (demucs vocals, spectral flux) within +-50 ms;
  3. cues not found in the CTC stream, or where CTC is more than 150 ms from MMS (CTC's mistakes cluster in the
     drops): strongest vocal onset within 80 ms around MMS-20 ms (MMS runs 20-40 ms late), else unchanged;
  4. floor to the video frame so the word never appears after its sound.
Every time in the score that equals an old cue start (worlds, anchors, lyric in/out) moves with it, so the
picture, effects and words still change on the same frame. Lyrics stay in project files only."""
import json, re, sys, unicodedata, math
import numpy as np

SRC_CUES, SRC_MMS, SRC_CTC, FEATS, OUT = sys.argv[1:6]
FPS = 30
DISPUTE = 0.15     # CTC farther than this from MMS is treated as a CTC mistake

def norm(s):
    s = unicodedata.normalize("NFKC", s).lower()
    return re.sub(r"[\s,.'’!?！？、。・\-~〜…\"「」()]", "", s)

F = np.load(FEATS)
oenv, rms, hop, sr = F["oenv"], F["rms"], int(F["hop"]), int(F["sr"])
dt = hop / sr

def best_onset(t, win):
    """strongest local maximum of the vocal onset envelope within t+-win (None if flat)"""
    i0, i1 = max(1, int((t - win) / dt)), min(len(oenv) - 2, int((t + win) / dt))
    if i1 <= i0:
        return None
    seg = oenv[i0:i1 + 1]
    loc = [i for i in range(i0, i1 + 1) if oenv[i] >= oenv[i - 1] and oenv[i] >= oenv[i + 1]]
    if not loc:
        return None
    thr = np.percentile(oenv, 60)
    loc = [i for i in loc if oenv[i] > thr]
    if not loc:
        return None
    # prefer strength, lightly penalise distance
    sc = [oenv[i] * (1 - 0.35 * abs(i * dt - t) / win) for i in loc]
    return loc[int(np.argmax(sc))] * dt

ctc = json.load(open(SRC_CTC, encoding="utf-8"))
seq = []
for ln in ctc["lines"]:
    for ch in ln.get("chars", []):
        for cc in norm(ch["c"]):
            seq.append((cc, ch["start"]))
flat = "".join(c for c, _ in seq)

phr = sorted(json.load(open(SRC_MMS, encoding="utf-8"))["phrases"], key=lambda p: p["start"])
score = json.load(open(SRC_CUES, encoding="utf-8"))

ptr = 0
rep, newT = [], {}
for p in phr:
    n = norm(p["text"])
    tc, how = None, None
    for L in ([len(n)] if len(n) <= 3 else [len(n), 3]):
        pat = n[:L]
        cands = [(ptr + m.start(), seq[ptr + m.start()][1]) for m in re.finditer("(?=" + re.escape(pat) + ")", flat[ptr:])]
        cands = [(i, ts) for i, ts in cands if abs(ts - p["start"]) < 0.6]
        if cands:
            i, ts = cands[0]
            # among in-window matches take the first one, unless a later one is much closer in time
            for j, tj in cands[1:]:
                if abs(tj - p["start"]) + 0.15 < abs(ts - p["start"]):
                    i, ts = j, tj
            tc, how = ts, ("ctc" if L == len(n) else "ctc3")
            ptr = i + len(pat)
            break
    if tc is not None and abs(tc - p["start"]) <= DISPUTE:
        on = best_onset(tc, 0.05)
        t = on if on is not None else tc
        src = how + ("+onset" if on is not None else "")
    elif tc is not None:
        # CTC and MMS disagree by more than DISPUTE: CTC fails most often in the drops and dance break,
        # MMS is mostly 20-40 ms late, so take the strongest onset just around (mostly before) the MMS time
        on = best_onset(p["start"] - 0.02, 0.08)
        t = on if on is not None else p["start"]
        src = "dispute->mms-onset"
    else:
        on = best_onset(p["start"] - 0.02, 0.08)
        t = on if on is not None else p["start"]
        src = "mms-onset" if on is not None else "mms"
    tf = math.floor(t * FPS + 1e-6) / FPS
    if rep and tf < rep[-1]["new"] + 2.0 / FPS:
        tf = max(math.floor(p["start"] * FPS + 1e-6) / FPS, rep[-1]["new"] + 2.0 / FPS)
        src += "+order"
    newT[p["key"]] = round(tf, 3)
    rep.append({"key": p["key"], "mms": p["start"], "ctc": tc, "new": newT[p["key"]], "src": src,
                "shift_ms": round((newT[p["key"]] - p["start"]) * 1000)})

old2new = {round(p["start"], 3): newT[p["key"]] for p in phr}
def rm(x):
    return old2new.get(round(x, 3), x) if isinstance(x, (int, float)) else x
for w in score["worlds"]:
    w["tIn"], w["tOut"] = rm(w["tIn"]), rm(w["tOut"])
score["anchors"] = {k: rm(v) for k, v in score["anchors"].items()}
for c in score["lyrics"]:
    c["tIn"], c["tOut"] = rm(c["tIn"]), rm(c["tOut"])
score["timing"] = "v8: CTC text match (forward only) + vocal onset +-50ms, floored to frame"
json.dump(score, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(rep, open(OUT.replace(".json", "_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
d = np.array([r["shift_ms"] for r in rep])
from collections import Counter
print("cues", len(rep), Counter(r["src"] for r in rep))
print("shift ms: mean %.1f  median %.1f  |shift|>33: %d  >66: %d  >150: %d" % (d.mean(), np.median(d), (abs(d) > 33).sum(), (abs(d) > 66).sum(), (abs(d) > 150).sum()))
