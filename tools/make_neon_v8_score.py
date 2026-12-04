"""make_v8_score.py - v8 score = retimed v8 cues + solid lettering ids + beat data for the v8 engine."""
import json, sys
SRC, TIM, OUT = sys.argv[1:4]
s = json.load(open(SRC, encoding="utf-8"))
t = json.load(open(TIM, encoding="utf-8"))
SOLID = ["i_lights_off", "i_canyou", "i_welcome", "v1_dontshy", "pc_tick", "pc_nomore2", "s6_elec", "s10_tonight",
         "s10_imthe", "s10_ofthe", "d_turn_short", "d_dont", "v2_onemore", "r_makemove", "r_insane", "db_q_wire_wht",
         "db_rhythm", "br_wakeup", "br_bringdn", "s3_neon_wire", "s3_add_out"]
n = 0
for c in s["lyrics"]:
    if c["id"] == "db_q_wire_blk":
        c["id"] = "db_q_wire_wht_s8k"; n += 1
    elif c["id"] == "v1_uso_k":  # v1_uso_k.png came out empty (stencil_cut on one kanji); re-lettered without it
        c["id"] = "v1_uso_s8"; n += 1
    elif c["id"] in SOLID:
        c["id"] = c["id"] + "_s8"; n += 1
# v8d: the big 嘘 and the line after it overlapped (35.6 s); lift 嘘 and push the tail line down-right
POS = {"v1_uso_s8": ([960, 500, -80], {"h": 460}), "v1_iranai": ([1400, 800, -90], {})}
for c in s["lyrics"]:
    if c["id"] in POS:
        c["pos"] = POS[c["id"]][0]; c.update(POS[c["id"]][1])
s["beats"] = t["beats"]
s["downbeats"] = t["downbeats"]
s["sections"] = [{"label": {"Instrumental Dance Break": "Bass Drop"}.get(x["label"], x["label"]), "start": x["start"]} for x in t["sections"]]
a = s["anchors"]
s["db_kicks"] = [b for b in t["beats"] if a.get("db_drop", 147.96) - 0.03 <= b < a.get("br_seijaku", 162.84) - 0.1]
s["version"] = "v8d"
json.dump(s, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("solid ids", n, "db beats", len(s["db_kicks"]), "sections", [x["label"] for x in s["sections"]])
