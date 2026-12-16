# kin_render.py - build_kinetic.jsx のレイヤー表をクラウドで描く（AEの前に見た目と時刻を確かめる用の下見）。
# 対応: solid / shape（rings・rect、fill・stroke・trim・dash）/ image（動画・静止画、fit・start）/ null（親子）、
#       tr（anchor・pos・scale・rot・opacity、キーと out/in/inout/snap/soft/linear/hold の緩急）、fx はガウスぼかしだけ、
#       matte（alpha / alphaInv / luma / lumaInv）、hidden。3D・カメラ・text・write は描かない（警告を出す）。
# AEの緩急は「出ていくキーの影響度・次のキーへ入る影響度」なので、区間ごとに 3 次ベジェ (o/100, 0)-(1-i/100, 1) で近似する。
#
# usage: python3 kin_render.py job.json out.mp4 --from 33.5 --to 45 --scale 0.5 [--map "C:\\path.mp4=/local.mp4"] [--stills 34,35]
import argparse, json, math, os, subprocess, sys
import numpy as np
import skia

EASE = {"out": [0.1, 95], "in": [95, 0.1], "inout": [75, 75], "snap": [0.1, 99], "soft": [20, 60]}


def is_keys(v):
    return isinstance(v, list) and v and isinstance(v[0], list) and len(v[0]) >= 2 and isinstance(v[0][0], (int, float)) \
        and (len(v[0]) == 3 or len(v[0]) == 2) and isinstance(v[0][1], (list, int, float, str))


def bez(u, x1, x2):
    """y on the cubic (0,0)-(x1,0)-(x2,1)-(1,1) at x = u"""
    lo, hi = 0.0, 1.0
    for _ in range(30):
        s = (lo + hi) / 2
        x = 3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s * s * x2 + s ** 3
        if x < u:
            lo = s
        else:
            hi = s
    s = (lo + hi) / 2
    return 3 * (1 - s) * s * s + s ** 3


def val(v, t):
    if isinstance(v, dict):
        v = v.get("value")
    if not is_keys(v):
        return v
    ks = sorted(v, key=lambda k: k[0])
    if t <= ks[0][0]:
        return ks[0][1]
    for a, b in zip(ks, ks[1:]):
        if a[0] <= t < b[0]:
            e = a[2] if len(a) > 2 else "linear"
            u = (t - a[0]) / (b[0] - a[0])
            if e == "hold":
                f = 0.0
            elif e == "linear":
                f = u
            else:
                oe = EASE.get(e, [33, 33])[0]
                ie = EASE.get(e, [33, 33])[1]
                f = bez(u, max(0.001, oe / 100), 1 - max(0.001, ie / 100))
            if isinstance(a[1], list):
                return [a[1][i] + (b[1][i] - a[1][i]) * f for i in range(len(a[1]))]
            if isinstance(a[1], str):
                return a[1] if f < 1 else b[1]
            return a[1] + (b[1] - a[1]) * f
    return ks[-1][1]


def col(c, a=1.0):
    if isinstance(c, str):
        c = c.lstrip("#")
        r, g, b = int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)
    else:
        r, g, b = [int(round(x * 255)) for x in c[:3]]
    return skia.Color(r, g, b, int(round(255 * a)))


class Video:
    """frames of a file read in order (seek once, then sequential)"""

    def __init__(self, path, w, h, t0):
        self.path, self.w, self.h = path, w, h
        self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", "%.3f" % max(0, t0), "-i", path, "-vf",
                                   "scale=%d:%d,fps=30" % (w, h), "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
                                  stdout=subprocess.PIPE)
        self.t, self.cur = max(0, t0) - 1 / 30, None

    def at(self, t):
        while self.cur is None or self.t + 1 / 60 < t:
            buf = self.p.stdout.read(self.w * self.h * 4)
            if len(buf) < self.w * self.h * 4:
                break
            self.cur = np.frombuffer(buf, np.uint8).reshape(self.h, self.w, 4).copy()
            self.t += 1 / 30
        return self.cur


class R:
    def __init__(self, P, scale, mp, t_from):
        self.P, self.s, self.mp = P, scale, mp
        self.W, self.H = int(round(P["w"] * scale)), int(round(P["h"] * scale))
        self.by = {o["name"]: o for o in P["layers"]}
        self.vid, self.warned = {}, set()
        self.t_from = t_from

    def warn(self, s):
        if s not in self.warned:
            self.warned.add(s)
            print("warn:", s, file=sys.stderr)

    def mat(self, o, t):
        """layer -> comp matrix (parents first)"""
        tr = o.get("tr", {})
        a = val(tr.get("anchor", [0, 0]), t) or [0, 0]
        p = val(tr.get("pos"), t)
        if p is None:
            p = [self.P["w"] / 2, self.P["h"] / 2]
        sc = val(tr.get("scale", [100, 100]), t)
        if isinstance(sc, (int, float)):
            sc = [sc, sc]
        r = val(tr.get("rot", 0), t) or 0
        m = skia.Matrix()
        m.setTranslate(p[0], p[1])
        m.preRotate(r)
        m.preScale(sc[0] / 100, sc[1] / 100)
        m.preTranslate(-a[0], -a[1])
        if o.get("parent"):
            pm = self.mat(self.by[o["parent"]], t)
            m = skia.Matrix.Concat(pm, m)
        return m

    def alive(self, o, t):
        return (o.get("t0") is None or t >= o["t0"] - 1e-6) and (o.get("t1") is None or t < o["t1"] - 1e-6)

    def ring_path(self, rings, closed=True, trim=None):
        path = skia.Path()
        for r in rings:
            pts = [tuple(p) for p in r]
            if closed:
                pts = pts + [pts[0]]
            if trim:
                a, b = trim
                L = [math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
                tot = sum(L) or 1
                A, B = tot * a / 100, tot * b / 100
                if B <= A:
                    continue
                acc, out = 0.0, []
                for i, l in enumerate(L):
                    s0, s1 = acc, acc + l
                    if s1 >= A and s0 <= B and l > 0:
                        u0, u1 = max(0, (A - s0) / l), min(1, (B - s0) / l)
                        p0 = (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u0, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u0)
                        p1 = (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u1, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u1)
                        if not out:
                            out.append(p0)
                        out.append(p1)
                    acc = s1
                if len(out) >= 2:
                    path.moveTo(*out[0])
                    for q in out[1:]:
                        path.lineTo(*q)
                continue
            path.moveTo(*pts[0])
            for q in pts[1:]:
                path.lineTo(*q)
            if closed:
                path.close()
        return path

    @staticmethod
    def curve_path(curves):
        """build_kinetic "curves" (Illustrator Beziers: vertices, in/out tangents relative to the vertex), non-zero fill."""
        path = skia.Path()
        for c in curves:
            v, i, o = c["v"], c["i"], c["o"]
            n = len(v)
            if not n:
                continue
            path.moveTo(*v[0])
            segs = n if c.get("closed", True) else n - 1
            for k in range(segs):
                a, b = k, (k + 1) % n
                path.cubicTo(v[a][0] + o[a][0], v[a][1] + o[a][1], v[b][0] + i[b][0], v[b][1] + i[b][1], v[b][0], v[b][1])
            if c.get("closed", True):
                path.close()
        return path

    def draw_shape(self, cv, o, t):
        S = o["shape"]
        trim = None
        if S.get("trim"):
            T = S["trim"]
            trim = (val(T.get("start", 0), t) or 0, val(T.get("end", 100), t))
            if trim[1] is None:
                trim = (trim[0], 100)
            if trim == (0, 100):
                trim = None
        groups = list(S.get("groups") or [])
        if S.get("rect"):
            sz = val(S["rect"]["size"], t)
            rr = skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(-sz[0] / 2, -sz[1] / 2, sz[0], sz[1]),
                                       S["rect"].get("round", 0), S["rect"].get("round", 0))
            p = skia.Paint(AntiAlias=True, Color=col(val(S.get("fill"), t) or "#ffffff"))
            if S.get("fill"):
                cv.drawRRect(rr, p)
            if S.get("stroke"):
                cv.drawRRect(rr, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style,
                                            StrokeWidth=val(S.get("sw", 2), t), Color=col(val(S["stroke"], t))))
        if S.get("ellipse"):
            sz = val(S["ellipse"]["size"], t)
            r = skia.Rect.MakeXYWH(-sz[0] / 2, -sz[1] / 2, sz[0], sz[1])
            if S.get("fill"):
                cv.drawOval(r, skia.Paint(AntiAlias=True, Color=col(val(S["fill"], t))))
            if S.get("stroke"):
                cv.drawOval(r, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=val(S.get("sw", 2), t),
                                          Color=col(val(S["stroke"], t))))
        for G in groups:
            if G.get("curves"):
                path = self.curve_path(G["curves"])
                fill, stroke = G.get("fill", S.get("fill")), G.get("stroke", S.get("stroke"))
                if fill:
                    cv.drawPath(path, skia.Paint(AntiAlias=True, Color=col(val(fill, t))))
                if stroke:
                    cv.drawPath(path, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style,
                                                 StrokeWidth=val(G.get("sw") or S.get("sw") or 2, t), Color=col(val(stroke, t))))
                if not G.get("rings"):
                    continue
            fill = G.get("fill", S.get("fill"))
            stroke = G.get("stroke", S.get("stroke"))
            sw = G.get("sw") or S.get("sw") or 2
            closed = not G.get("open")
            if fill and closed:
                path = self.ring_path(G["rings"], True, trim if not stroke else None) if not trim else None
                if path is not None:
                    if G.get("evenodd"):
                        path.setFillType(skia.PathFillType.kEvenOdd)
                    cv.drawPath(path, skia.Paint(AntiAlias=True, Color=col(val(fill, t))))
            if stroke:
                path = self.ring_path(G["rings"], closed, trim)
                p = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=val(sw, t), Color=col(val(stroke, t)),
                               StrokeJoin=skia.Paint.kRound_Join)
                if S.get("dash"):
                    p.setPathEffect(skia.DashPathEffect.Make(list(S["dash"]), 0))
                cv.drawPath(path, p)
            elif fill and trim:
                self.warn("trim on a filled shape without stroke is drawn as a stroke only in AE terms; skipped fill")

    def video(self, o, t):
        path = o["image"]["path"]
        path = self.mp.get(path, path)
        if path not in self.vid:
            if path.lower().endswith((".png", ".jpg", ".jpeg")):
                im = skia.Image.open(path)
                self.vid[path] = ("img", im)
            else:
                pr = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                     "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip().split(",")
                sw_, sh_ = int(pr[0]), int(pr[1])
                fit = o["image"].get("fit")
                k = max(fit[0] / sw_, fit[1] / sh_) if fit else 1.0
                vw, vh = int(round(sw_ * k * self.s / 2)) * 2, int(round(sh_ * k * self.s / 2)) * 2
                st = o["image"].get("start", 0)
                self.vid[path] = ("vid", Video(path, vw, vh, self.t_from - st), (sw_, sh_), k)
        e = self.vid[path]
        if e[0] == "img":
            return e[1], None
        a = e[1].at(t - o["image"].get("start", 0))
        if a is None:
            return None, None
        return skia.Image.fromarray(a, colorType=skia.ColorType.kRGBA_8888_ColorType), e

    def layer_image(self, o, t):
        """the layer drawn alone on a transparent comp-sized surface (scaled), with its opacity and blur"""
        surf = skia.Surface(self.W, self.H)
        cv = surf.getCanvas()
        cv.clear(skia.ColorTRANSPARENT)
        cv.scale(self.s, self.s)
        k = o["kind"]
        if k == "solid":
            S = o.get("solid", {})
            cv.concat(self.mat(o, t))
            w_, h_ = S.get("w") or self.P["w"], S.get("h") or self.P["h"]
            cv.drawRect(skia.Rect.MakeXYWH(-w_ / 2, -h_ / 2, w_, h_), skia.Paint(Color=col(S.get("color", "#000000"))))
        elif k == "shape":
            cv.concat(self.mat(o, t))
            self.draw_shape(cv, o, t)
        elif k == "image":
            im, e = self.video(o, t)
            if im is not None:
                if e is None:
                    cv.concat(self.mat(o, t))
                    cv.drawImage(im, 0, 0)
                else:
                    (sw_, sh_), kk = e[2], e[3]
                    tr = o.get("tr", {})
                    if not tr:          # AE default: centred, scaled to fit
                        cv.resetMatrix()
                        cv.drawImage(im, (self.W - im.width()) / 2, (self.H - im.height()) / 2)
                    else:
                        cv.concat(self.mat(o, t))
                        cv.scale(1 / self.s, 1 / self.s)
                        cv.drawImage(im, 0, 0)
        elif k in ("null", "adjust"):
            return None
        else:
            self.warn("kind %s not drawn" % k)
            return None
        img = surf.makeImageSnapshot()
        op = val(o.get("tr", {}).get("opacity", 100), t)
        blur = 0
        for fx in o.get("fx") or []:
            if fx["m"] == "ADBE Gaussian Blur 2":
                blur = val(fx["p"].get("ADBE Gaussian Blur 2-0001", 0), t) or 0
            else:
                self.warn("fx %s not drawn" % fx["m"])
        if blur > 0.3 or op < 99.9:
            s2 = skia.Surface(self.W, self.H)
            c2 = s2.getCanvas()
            c2.clear(skia.ColorTRANSPARENT)
            p = skia.Paint(Alphaf=max(0, min(1, op / 100)))
            if blur > 0.3:
                sg = blur * self.s * 0.5
                p.setImageFilter(skia.ImageFilters.Blur(sg, sg))
            c2.drawImage(img, 0, 0, skia.SamplingOptions(), p)
            img = s2.makeImageSnapshot()
        return img

    def frame(self, t):
        surf = skia.Surface(self.W, self.H)
        cv = surf.getCanvas()
        cv.clear(col(self.P.get("bg", "#000000")))
        mattes = {o["matte"]["layer"] for o in self.P["layers"] if o.get("matte")}
        for o in self.P["layers"]:
            if o.get("hidden") or not self.alive(o, t) or (o["name"] in mattes and not o.get("matte_visible")):
                continue
            if o.get("adjustLayer"):              # adjustment layers (Transform, Wave Warp ...) are not drawn here
                self.warn("adjustment layer %s not applied" % o["name"].split("_")[0])
                continue
            if o.get("blend") and o["blend"] not in ("normal",):
                self.warn("blend %s drawn as normal" % o["blend"])
            img = self.layer_image(o, t)
            if img is None:
                continue
            if o.get("matte"):
                M = self.by[o["matte"]["layer"]]
                kind = o["matte"].get("kind", "alpha")
                mi = self.layer_image(M, t) if self.alive(M, t) else None
                a = img.toarray(colorType=skia.ColorType.kRGBA_8888_ColorType).astype(np.float32)
                if mi is None:
                    m = np.zeros(a.shape[:2], np.float32)
                else:
                    ma = mi.toarray(colorType=skia.ColorType.kRGBA_8888_ColorType).astype(np.float32)
                    if kind.startswith("luma"):
                        m = (0.299 * ma[..., 0] + 0.587 * ma[..., 1] + 0.114 * ma[..., 2]) / 255.0   # premultiplied
                    else:
                        m = ma[..., 3] / 255.0
                if kind.endswith("Inv"):
                    m = 1 - m
                a *= m[..., None]
                img = skia.Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), colorType=skia.ColorType.kRGBA_8888_ColorType)
            cv.drawImage(img, 0, 0)
        return surf.makeImageSnapshot().toarray(colorType=skia.ColorType.kRGBA_8888_ColorType)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("job")
    ap.add_argument("out")
    ap.add_argument("--from", dest="t0", type=float, default=None)
    ap.add_argument("--to", dest="t1", type=float, default=None)
    ap.add_argument("--scale", type=float, default=0.5)
    ap.add_argument("--map", action="append", default=[])
    ap.add_argument("--stills", default="")
    ap.add_argument("--audio", default=None, help="file whose sound goes under the preview (song time 0 = file time 0)")
    a = ap.parse_args()
    J = json.load(open(a.job, encoding="utf-8"))
    P = J.get("params", J)
    mp = dict(m.split("=", 1) for m in a.map)
    fps = P.get("fps", 30)
    t0 = a.t0 if a.t0 is not None else P.get("offset", 0)
    t1 = a.t1 if a.t1 is not None else P.get("offset", 0) + P["dur"]
    r = R(P, a.scale, mp, t0)
    if a.stills:
        from PIL import Image
        for s in a.stills.split(","):
            s = float(s)
            r = R(P, a.scale, mp, s)
            Image.fromarray(r.frame(s)[..., :3]).save(a.out.replace(".mp4", "") + "_%06.2f.png" % s)
        return
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", "%dx%d" % (r.W, r.H), "-r", str(fps), "-i", "-"]
    if a.audio:
        cmd += ["-ss", "%.3f" % t0, "-t", "%.3f" % (t1 - t0), "-i", a.audio, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "128k"]
    cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "veryfast", a.out]
    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(round((t1 - t0) * fps))
    for i in range(n):
        t = t0 + i / fps
        enc.stdin.write(r.frame(t).tobytes())
    enc.stdin.close()
    enc.wait()


if __name__ == "__main__":
    main()
