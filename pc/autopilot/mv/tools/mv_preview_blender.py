# mv_preview_blender.py - run by the runner's `blender` job (blender -b --python this.py -- ARGS --outdir DIR).
# Blender is only the host: the script calls ffmpeg/ffprobe on a finished MV render to
#   1) write probe.json (streams, durations),
#   2) make a light 720p copy for phones (<name>_light.mp4),
#   3) grab check frames (frame_<sec>.jpg).
# Args: --input MP4 [--name NAME] [--times 1.0,2.5,...] [--ffmpeg PATH] [--crf 26] [--height 720] --outdir DIR
import json, os, shutil, subprocess, sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
opt = {}
i = 0
while i < len(argv):
    if argv[i].startswith("--") and i + 1 < len(argv):
        opt[argv[i][2:]] = argv[i + 1]; i += 2
    else:
        i += 1
src = opt["input"]
out = opt["outdir"]
os.makedirs(out, exist_ok=True)
name = opt.get("name") or os.path.splitext(os.path.basename(src))[0]
ff = opt.get("ffmpeg") or shutil.which("ffmpeg") or "ffmpeg"
fp = opt.get("ffprobe") or os.path.join(os.path.dirname(ff), "ffprobe.exe" if os.name == "nt" else "ffprobe")
if not os.path.exists(fp):
    fp = shutil.which("ffprobe") or "ffprobe"
log = open(os.path.join(out, "preview_log.txt"), "w", encoding="utf-8")


def run(cmd):
    log.write("RUN " + " ".join(cmd) + "\n"); log.flush()
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    log.write(r.stderr[-3000:] + "\n"); log.flush()
    return r


r = run([fp, "-v", "error", "-show_format", "-show_streams", "-of", "json", src])
open(os.path.join(out, "probe.json"), "w", encoding="utf-8").write(r.stdout)

h = int(opt.get("height", 720))
light = os.path.join(out, name + "_light.mp4")
run([ff, "-y", "-i", src, "-vf", "scale=-2:%d" % h, "-c:v", "libx264", "-preset", "veryfast",
     "-crf", str(opt.get("crf", 26)), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
     "-movflags", "+faststart", light])

for t in [x for x in opt.get("times", "").split(",") if x.strip()]:
    run([ff, "-y", "-ss", t, "-i", src, "-frames:v", "1", "-vf", "scale=960:-2", "-q:v", "3",
         os.path.join(out, "frame_%07.2f.jpg" % float(t))])
log.write("DONE\n"); log.close()
print("mv_preview done", light)
