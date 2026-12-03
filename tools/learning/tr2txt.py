import json, sys
d = json.load(open(sys.argv[1])); out = []; cur = None
for s in d["segments"]:
    if cur is None or s["start"] - cur[0] > 25: cur = [s["start"], []]; out.append(cur)
    cur[1].append(s["text"].strip())
txt = "\n".join(f"[{int(t//60):02d}:{t%60:04.1f}] " + " ".join(l) for t, l in out)
open(sys.argv[2], "w").write(txt); print(txt)
