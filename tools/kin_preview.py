"""下見: build_kinetic の層の表を手元で描く（kin_render に、差・加算・スクリーン・乗算・オーバーレイ、画面全体の Transform、露出、色かぶり、横裂けを足したもの）。
usage: python kin_preview.py job.json out.mp4|out.jpg [--from t --to t] [--scale .5] [--stills t,t,...] [--sheet cols --step s]"""
import json, math, os, subprocess, sys
import cv2
import numpy as np
import skia

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "short"))
import kin_render as K

BL = {"screen": skia.BlendMode.kScreen, "add": skia.BlendMode.kPlus, "multiply": skia.BlendMode.kMultiply, "overlay": skia.BlendMode.kOverlay,
      "soft_light": skia.BlendMode.kSoftLight, "difference": skia.BlendMode.kDifference}
RG = skia.ColorType.kRGBA_8888_ColorType
LIN = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
_img = {}


def arr(s): return s.makeImageSnapshot().toarray(colorType=RG)
def im(a): return skia.Image.fromarray(np.ascontiguousarray(a), colorType=RG)


class P(K.R):
    def load(self, path):
        if path not in _img:
            i = skia.Image.open(path); m = 1.0
            if i.width() > 2200:
                m = 2.0; i = i.resize(i.width() // 2, i.height() // 2, skia.SamplingOptions(skia.CubicResampler.Mitchell()))
            _img[path] = (i.withDefaultMipmaps() if hasattr(i, "withDefaultMipmaps") else i, m)
        return _img[path]

    def draw(self, cv, o, t, paint):
        cv.save(); cv.scale(self.s, self.s); k = o["kind"]
        if k == "image":
            path = o["image"]["path"]
            if path.lower().endswith((".mp4", ".mov")):
                i = self.vfile(o, t)
                if i is not None: cv.concat(self.mat(o, t)); cv.drawImage(i, 0, 0, LIN, paint)
            else:
                i, m = self.load(path); cv.concat(self.mat(o, t)); cv.scale(m, m); cv.drawImage(i, 0, 0, LIN, paint)
        elif k == "solid":
            q = skia.Paint(paint); q.setColor(K.col(o["solid"]["color"])); q.setAlphaf(paint.getAlphaf()); cv.drawRect(skia.Rect.MakeWH(self.P["w"], self.P["h"]), q)
        elif k == "shape":
            layered = paint.getAlphaf() < .999 or paint.getImageFilter() is not None
            if layered: cv.saveLayer(None, paint)
            cv.concat(self.mat(o, t)); self.draw_shape(cv, o, t)
            if layered: cv.restore()
        cv.restore()

    def vfile(self, o, t):
        path = o["image"]["path"]
        if path not in self.vid: self.vid[path] = {"cap": cv2.VideoCapture(path), "i": -1, "fr": None}
        v = self.vid[path]; st = o["image"].get("start", self.P.get("offset", 0)); i = max(0, int(round((t - st) * 24)))
        if i != v["i"]:
            if i != v["i"] + 1: v["cap"].set(cv2.CAP_PROP_POS_FRAMES, i)
            ok, f = v["cap"].read()
            if ok: v["fr"] = im(cv2.cvtColor(f, cv2.COLOR_BGR2RGBA))
            v["i"] = i
        return v["fr"]

    def frame(self, t):
        surf = skia.Surface(self.W, self.H); cv = surf.getCanvas(); cv.clear(K.col(self.P.get("bg", "#000000")))
        mattes = {o["matte"]["layer"] for o in self.P["layers"] if o.get("matte")}
        for o in self.P["layers"]:
            if o.get("hidden") or not self.alive(o, t) or o["name"] in mattes: continue
            if o.get("adjustLayer"):
                cv.drawImage(im(self.adjust(arr(surf), o, t)), 0, 0, skia.SamplingOptions(), skia.Paint(BlendMode=skia.BlendMode.kSrc)); continue
            op = max(0, min(1, K.val(o.get("tr", {}).get("opacity", 100), t) / 100))
            if op <= 0.002: continue
            pt = skia.Paint(AntiAlias=True, Alphaf=op); bm = BL.get(o.get("blend")); fxs = o.get("fx") or []
            blur = sum((K.val(f["p"].get("ADBE Gaussian Blur 2-0001", 0), t) or 0) for f in fxs if f["m"] == "ADBE Gaussian Blur 2")
            if blur > .3: pt.setImageFilter(skia.ImageFilters.Blur(blur * self.s * .5, blur * self.s * .5))
            other = [f for f in fxs if f["m"] != "ADBE Gaussian Blur 2"]
            if o.get("matte") or other or (bm is not None and o["kind"] == "shape"):
                s2 = skia.Surface(self.W, self.H); s2.getCanvas().clear(0); self.draw(s2.getCanvas(), o, t, skia.Paint(AntiAlias=True)); a = arr(s2)
                for f in other: a = self.fxone(a, f, t)
                if o.get("matte"):
                    M = self.by[o["matte"]["layer"]]; s3 = skia.Surface(self.W, self.H); s3.getCanvas().clear(0)
                    if self.alive(M, t): self.draw(s3.getCanvas(), M, t, skia.Paint(AntiAlias=True, Alphaf=max(0, min(1, K.val(M.get("tr", {}).get("opacity", 100), t) / 100))))
                    b = arr(s3).astype(np.float32); kd = o["matte"].get("kind", "alpha"); m = (b[..., :3].mean(2) if kd.startswith("luma") else b[..., 3]) / 255
                    a = (a.astype(np.float32) * ((1 - m) if kd.endswith("Inv") else m)[..., None]).astype(np.uint8)
                if bm is not None: pt.setBlendMode(bm)
                cv.drawImage(im(a), 0, 0, skia.SamplingOptions(), pt)
            else:
                if bm is not None: pt.setBlendMode(bm)
                self.draw(cv, o, t, pt)
        return arr(surf)

    def fxone(self, a, f, t):
        m, p = f["m"], f["p"]; g = lambda k, d=0: K.val(p.get(k, d), t)
        if m == "ADBE Exposure2":
            b = a.astype(np.float32); b[..., :3] = np.minimum(b[..., :3] * 2 ** g("ADBE Exposure2-0003"), b[..., 3:]); return b.astype(np.uint8)
        if m == "ADBE Tint":
            lo, hi = [np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32) for c in (g("ADBE Tint-0001", "#000000"), g("ADBE Tint-0002", "#ffffff"))]
            k = g("ADBE Tint-0003", 100) / 100; b = a.astype(np.float32); al = b[..., 3:] / 255; y = (b[..., :3] @ np.array([.299, .587, .114], np.float32))[..., None] / 255
            b[..., :3] = b[..., :3] * (1 - k) + (lo * al + (hi - lo) * y) * k; return np.clip(b, 0, 255).astype(np.uint8)
        if m == "ADBE Wave Warp":
            hg = g("ADBE Wave Warp-0002") * self.s; bw = max(4, int(g("ADBE Wave Warp-0003", 40) * self.s)); r = np.random.default_rng(int(t * 24)); h = a.shape[0]
            if hg < 1: return a
            sh = np.repeat(r.uniform(-1, 1, h // bw + 2), bw)[:h] * hg
            mx = (np.arange(a.shape[1])[None] - sh[:, None]).astype(np.float32); my = np.repeat(np.arange(h, dtype=np.float32)[:, None], a.shape[1], 1)
            return cv2.remap(a, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        if m == "ADBE Motion Blur":
            L = int(g("ADBE Motion Blur-0002") * self.s)
            if L < 2: return a
            an = math.radians(g("ADBE Motion Blur-0001")); k = np.zeros((L * 2 + 1,) * 2, np.float32); dx, dy = L * math.sin(an), -L * math.cos(an)
            cv2.line(k, (int(L - dx), int(L - dy)), (int(L + dx), int(L + dy)), 1.); return cv2.filter2D(a, -1, k / k.sum())
        if m == "ADBE Gaussian Blur 2":
            v = g("ADBE Gaussian Blur 2-0001") * self.s * .5; return cv2.GaussianBlur(a, (0, 0), v) if v > .3 else a
        self.warn("fx " + m); return a

    def adjust(self, a, o, t):
        op = K.val(o.get("tr", {}).get("opacity", 100), t) / 100; src = a
        for f in o["fx"]:
            if f["m"] == "ADBE Geometry2":
                p = f["p"]; g = lambda k, d: K.val(p.get(k, d), t); an, po, sc, r, s = g("ADBE Geometry2-0001", [960, 540]), g("ADBE Geometry2-0002", [960, 540]), g("ADBE Geometry2-0003", 100) / 100, g("ADBE Geometry2-0007", 0), self.s
                M = cv2.getRotationMatrix2D((an[0] * s, an[1] * s), -r, sc); M[0, 2] += (po[0] - an[0]) * s; M[1, 2] += (po[1] - an[1]) * s
                a = cv2.warpAffine(a, M, (a.shape[1], a.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
            else: a = self.fxone(a, f, t)
        return a if op > .999 else cv2.addWeighted(a, op, src, 1 - op, 0)


def main():
    A = sys.argv; job, out = A[1], A[2]; g = lambda k, d=None: A[A.index(k) + 1] if k in A else d
    J = json.load(open(job, encoding="utf-8"))["params"]; sc = float(g("--scale", .5)); t0 = float(g("--from", J["offset"])); t1 = float(g("--to", J["offset"] + J["dur"])); r = P(J, sc, {}, t0)
    if "--stills" in A or "--sheet" in A:
        c = int(g("--sheet", 4)); ts = [float(x) for x in g("--stills").split(",")] if "--stills" in A else list(np.arange(t0, t1 - .02, float(g("--step", .5)))); ims = []
        for t in ts:
            f = cv2.cvtColor(r.frame(round(t * 24) / 24 + 1e-4), cv2.COLOR_RGBA2BGR).copy(); cv2.putText(f, "%.2f" % t, (8, 20), 0, .55, (0, 255, 255), 1, cv2.LINE_AA); ims.append(f)
        h, w = ims[0].shape[:2]; n = (len(ims) + c - 1) // c; sh = np.zeros((n * (h + 4), c * (w + 4), 3), np.uint8)
        for i, f in enumerate(ims): sh[(i // c) * (h + 4):(i // c) * (h + 4) + h, (i % c) * (w + 4):(i % c) * (w + 4) + w] = f
        cv2.imencode(".jpg", sh, [1, 88])[1].tofile(out); print(out, sh.shape); return
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{r.W}x{r.H}", "-r", "24", "-i", "-", "-ss", f"{t0:.3f}", "-t", f"{t1 - t0:.3f}", "-i", J["audio"],
                          "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "160k", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for i in range(int(round((t1 - t0) * 24))): p.stdin.write(r.frame(t0 + i / 24 + 1e-4).tobytes())
    p.stdin.close(); p.wait(); print(out)


if __name__ == "__main__": main()
