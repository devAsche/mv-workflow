"""Collapse YouTube (auto) VTT into deduped lines with start times, merged into ~N-second paragraphs.
usage: python -I vtt2txt.py <in.vtt> <out.txt> [para_seconds]"""
import sys, re
src, dst = sys.argv[1], sys.argv[2]; P = float(sys.argv[3]) if len(sys.argv) > 3 else 20
txt = open(src, encoding="utf-8").read()
blocks = re.split(r"\n\n+", txt)
def ts(s):
    h, m, r = s.split(":"); return int(h) * 3600 + int(m) * 60 + float(r)
seen = []; out = []
for b in blocks:
    m = re.search(r"(\d+:\d+:\d+\.\d+) --> (\d+:\d+:\d+\.\d+)", b)
    if not m: continue
    lines = [re.sub(r"<[^>]+>", "", l).strip() for l in b.split("\n")[1:] if "-->" not in l]
    for l in lines:
        if not l or (seen and l == seen[-1]) or l in seen[-3:]: continue
        seen.append(l); out.append((ts(m.group(1)), l))
paras = []; cur = None
for t, l in out:
    if cur is None or t - cur[0] > P:
        cur = [t, [l]]; paras.append(cur)
    else: cur[1].append(l)
with open(dst, "w", encoding="utf-8") as f:
    for t, ls in paras:
        f.write(f"[{int(t//60):02d}:{t%60:04.1f}] " + " ".join(ls) + "\n")
print(dst, len(out), "lines")
