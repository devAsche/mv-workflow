import sys
import pathlib
import numpy as np
from PIL import Image
from collections import deque

def cutout_white_bg(src_path: str, dst_path: str, thresh: int = 238, soft: int = 26):
    img = Image.open(src_path).convert("RGBA")
    arr = np.array(img, dtype=np.uint8)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0].astype(np.int16), arr[:, :, 1].astype(np.int16), arr[:, :, 2].astype(np.int16)

    # Candidate background pixels: bright & low saturation (near white)
    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    sat = max_c - min_c
    is_bg_cand = (min_c >= thresh) & (sat <= 24)

    # Flood fill from all 4 borders so inner white (tank top, eyes, teeth) is preserved!
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg_cand[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_bg_cand[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg_cand[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_bg_cand[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(visited, 0, 255).astype(np.uint8)

    # Soft fringe cleanup: 1-2px neighbor of visited that is very light white
    padded = np.pad(visited, 1, mode="constant", constant_values=True)
    near_bg = (
        padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:] |
        padded[:-2, :-2] | padded[:-2, 2:] | padded[2:, :-2] | padded[2:, 2:]
    )
    fringe = (~visited) & near_bg & (min_c >= (thresh - soft)) & (sat <= 32)
    alpha[fringe] = np.clip((thresh - min_c[fringe]) * (255.0 / max(1, soft)), 0, 255).astype(np.uint8)

    arr[:, :, 3] = alpha

    # Auto-crop transparent padding with small margin
    ys, xs = np.where(alpha > 10)
    if len(ys) > 0:
        y0, y1 = max(0, ys.min() - 4), min(h, ys.max() + 5)
        x0, x1 = max(0, xs.min() - 4), min(w, xs.max() + 5)
        arr = arr[y0:y1, x0:x1]

    out = Image.fromarray(arr, mode="RGBA")
    pathlib.Path(dst_path).parent.mkdir(parents=True, exist_ok=True)
    out.save(dst_path)
    print(f"Saved cutout: {dst_path} ({out.size[0]}x{out.size[1]})")

if __name__ == "__main__":
    cutout_white_bg(sys.argv[1], sys.argv[2])
