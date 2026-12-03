"""Print title, duration, chapters and description from yt-dlp info.json."""
import sys, json
d = json.load(open(sys.argv[1], encoding="utf-8"))
print("#", d.get("title"), "|", d.get("uploader"), "|", d.get("upload_date"), "|", d.get("duration_string"))
for c in d.get("chapters") or []:
    print(f"  {int(c['start_time']//60):02d}:{int(c['start_time']%60):02d} {c['title']}")
print("--- description"); print(d.get("description", ""))
