import json, pathlib
import whisper

wav = r"c:\Users\user\Videos\MV制作\脳内777\脳内777.wav"
out = pathlib.Path(r"c:\Users\user\Videos\MV制作\脳内777_ag\analysis_whisper.json")

model = whisper.load_model("medium", device="cuda")
res = model.transcribe(wav, language="ja", word_timestamps=True, condition_on_previous_text=False)
segs = []
for s in res["segments"]:
    segs.append({
        "start": round(float(s["start"]), 3),
        "end": round(float(s["end"]), 3),
        "text": s["text"].strip(),
        "words": [
            {"w": w["word"].strip(), "s": round(float(w["start"]), 3), "e": round(float(w["end"]), 3)}
            for w in s.get("words", [])
        ]
    })
out.write_text(json.dumps({"segments": segs}, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Extracted {len(segs)} segments")
for s in segs[:25]:
    print(f"  {s['start']:6.2f} - {s['end']:6.2f} | {s['text']}")
