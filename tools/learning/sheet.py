"""usage: python -I sheet.py <video> <outprefix> <every_n_frames> [cols] [thumb_w] [per_sheet] [start_frame] [end_frame]"""
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, pre, step = sys.argv[1], sys.argv[2], int(sys.argv[3])
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 6
tw = int(sys.argv[5]) if len(sys.argv) > 5 else 320
per = int(sys.argv[6]) if len(sys.argv) > 6 else 36
s0 = int(sys.argv[7]) if len(sys.argv) > 7 else 0
s1 = int(sys.argv[8]) if len(sys.argv) > 8 else 10**9
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS)
def _jpfont(size):
    # Linux (cloud) first, then the fonts every Windows 11 PC has
    for p in ("/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf", "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", "C:/Windows/Fonts/YuGothM.ttc", "C:/Windows/Fonts/meiryo.ttc", "C:/Windows/Fonts/msgothic.ttc"):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()
F = _jpfont(16)
frames = []; i = 0
while True:
    ok, f = cap.read()
    if not ok or i > s1: break
    if i >= s0 and (i - s0) % step == 0:
        th = int(f.shape[0] * tw / f.shape[1])
        im = Image.fromarray(cv2.cvtColor(cv2.resize(f, (tw, th), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB))
        d = ImageDraw.Draw(im); lab = f"{i/fps:5.2f}s f{i}"
        d.rectangle((0, 0, 118, 18), fill=(0, 0, 0)); d.text((3, 1), lab, font=F, fill=(255, 255, 0))
        frames.append(im)
    i += 1
th = frames[0].height
for k in range(0, len(frames), per):
    chunk = frames[k:k + per]; rows = (len(chunk) + cols - 1) // cols
    sh = Image.new("RGB", (cols * (tw + 4), rows * (th + 4)), (40, 40, 40))
    for j, im in enumerate(chunk):
        sh.paste(im, ((j % cols) * (tw + 4), (j // cols) * (th + 4)))
    sh.save(f"{pre}_{k//per:02d}.jpg", quality=85)
    print(f"{pre}_{k//per:02d}.jpg", sh.size)
