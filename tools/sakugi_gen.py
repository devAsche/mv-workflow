#!/usr/bin/env python3
"""sakugi_gen.py - Bespoke Custom Typography (作字) & Screen Filter Texture Generator for MV Production.

Generates supersampled transparent RGBA graphic lettering assets (NOT raw flat fonts!) using:
  - Signed Distance Field (SDF) 3D Bevel & Sobel Surface Normals (scipy.ndimage)
  - Style 'chrome_y2k': Liquid Chrome 3D metallic env-map + cyan/magenta rim Fresnel + 4-point star glints
  - Style 'wire_gothic': Double-contour hollow neon wireframe lettering (Cyber-Gothic / Beyond-the-way style)
  - Style 'sakugi_jp': Custom Japanese作字 (1.55x Kanji / 0.82x Kana, cyber italic shear, diagonal stencil
                       cutouts, extended razor needle strokes, diamond terminals, integrated micro-EN subtag)
  - Style 'editorial_mincho': Razor-slanted calligraphic Mincho with soft halation & delicate star glint
  - Style 'vertical_rail': Ultra-clean thin editorial vertical margin text rail
  - Filter textures: 1920x1080 monochrome halftone dot-matrix screen, CRT scanline overlay, editorial HUD frame.

Usage:
    python sakugi_gen.py --spec spec.json --outdir out_dir [--preview preview.jpg]
"""
import argparse, json, math, os, unicodedata
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage

FONT_DIRS = [
    os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Windows\Fonts"),
    r"C:\Windows\Fonts",
]

def find_font(filename):
    for d in FONT_DIRS:
        p = os.path.join(d, filename)
        if os.path.isfile(p):
            return p
    raise FileNotFoundError(f"Font not found: {filename}")

def is_kanji(ch):
    o = ord(ch)
    return (0x4E00 <= o <= 0x9FFF) or (0x3400 <= o <= 0x4DBF)

def hex_rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)], dtype=np.float32)

def draw_star_glint(canvas_rgba, cx, cy, size=56, color=(255, 255, 255), accent=(0, 240, 255)):
    """Draws a razor-sharp 4-point vector diamond star glint with soft neon bloom."""
    h, w, _ = canvas_rgba.shape
    cx, cy = int(cx), int(cy)
    r = int(size * 1.4)
    y0, y1 = max(0, cy - r), min(h, cy + r)
    x0, x1 = max(0, cx - r), min(w, cx + r)
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1]
    dx = (xx - cx).astype(np.float32)
    dy = (yy - cy).astype(np.float32)
    # Razor cross spikes + tiny glowing core
    spike_h = np.exp(-np.abs(dy) / 2.2) * np.exp(-np.abs(dx) / (size * 0.42))
    spike_v = np.exp(-np.abs(dx) / 2.2) * np.exp(-np.abs(dy) / (size * 0.55))
    core = np.exp(-(dx * dx + dy * dy) / ((size * 0.14) ** 2))
    halo = np.exp(-(dx * dx + dy * dy) / ((size * 0.45) ** 2)) * 0.35
    val = np.clip(spike_h + spike_v + core * 1.3, 0.0, 1.0)
    acc = np.clip(halo, 0.0, 0.7)

    sub = canvas_rgba[y0:y1, x0:x1].astype(np.float32)
    for c in range(3):
        sub[:, :, c] = np.clip(sub[:, :, c] + val * color[c] + acc * accent[c], 0, 255)
    sub[:, :, 3] = np.clip(sub[:, :, 3] + np.maximum(val, acc) * 255.0, 0, 255)
    canvas_rgba[y0:y1, x0:x1] = sub.astype(np.uint8)

def shear_pil(im, shear_x=-0.18):
    """Affine horizontal italic shear preserving crispness."""
    w, h = im.size
    extra = int(abs(shear_x) * h) + 20
    nw = w + extra
    shift = extra * 0.5 if shear_x < 0 else 0
    # x_src = x_dst + shear_x * (y_dst - h/2) - shift
    return im.transform(
        (nw, h),
        Image.Transform.AFFINE,
        (1.0, -shear_x, -shift + shear_x * (h * 0.5), 0.0, 1.0, 0.0),
        resample=Image.Resampling.BICUBIC,
    )

def crop_tight(im, pad=44):
    bbox = im.getbbox()
    if not bbox:
        return im
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - pad); y0 = max(0, y0 - pad)
    x1 = min(im.width, x1 + pad); y1 = min(im.height, y1 + pad)
    return im.crop((x0, y0, x1, y1))

def render_mask_jp_mixed(text, font_path, base_size, kanji_mult=1.50, kana_mult=0.84, tracking=8, shear=-0.16):
    """Renders high-res antialiased alpha mask with custom Kanji-big / Kana-small rhythm + baseline stagger."""
    f_kanji = ImageFont.truetype(font_path, int(base_size * kanji_mult))
    f_kana  = ImageFont.truetype(font_path, int(base_size * kana_mult))
    f_en    = ImageFont.truetype(font_path, int(base_size * 1.15))

    glyphs = []
    total_w = 0
    max_h = int(base_size * kanji_mult * 1.4)
    for idx, ch in enumerate(text):
        if is_kanji(ch):
            fn = f_kanji; dy = 0
        elif ord(ch) < 128:
            fn = f_en; dy = int(base_size * 0.20)
        else:
            fn = f_kana; dy = int(base_size * 0.44) + (idx % 2) * int(base_size * 0.03)
        bb = fn.getbbox(ch)
        gw = (bb[2] - bb[0]) if bb else int(base_size * 0.4)
        gh = (bb[3] - bb[1]) if bb else base_size
        adv = int(fn.getlength(ch)) + tracking
        glyphs.append((ch, fn, total_w, dy, gw, gh, bb))
        total_w += adv

    pad_x, pad_y = int(base_size * 1.4), int(base_size * 0.9)
    W = total_w + pad_x * 2
    H = max_h + pad_y * 2
    mask = Image.new("L", (W, H), 0)
    dr = ImageDraw.Draw(mask)
    base_y = pad_y + int(base_size * 0.2)
    meta = []
    for ch, fn, gx, dy, gw, gh, bb in glyphs:
        px = pad_x + gx
        py = base_y + dy
        dr.text((px, py), ch, fill=255, font=fn)
        meta.append((ch, px, py, gw, gh, is_kanji(ch)))
    if abs(shear) > 1e-4:
        mask = shear_pil(mask, shear)
    return mask, meta

def render_mask_simple(text, font_path, size, tracking=18, shear=-0.12):
    fn = ImageFont.truetype(font_path, size)
    total_w = sum(int(fn.getlength(c)) + tracking for c in text)
    pad_x, pad_y = int(size * 1.2), int(size * 0.8)
    W = total_w + pad_x * 2
    H = int(size * 1.6) + pad_y * 2
    mask = Image.new("L", (W, H), 0)
    dr = ImageDraw.Draw(mask)
    x = pad_x
    y = pad_y
    for c in text:
        dr.text((x, y), c, fill=255, font=fn)
        x += int(fn.getlength(c)) + tracking
    if abs(shear) > 1e-4:
        mask = shear_pil(mask, shear)
    return mask

# ---------------------------------------------------------------------
# STYLE 1: Y2K LIQUID CHROME 3D BEVEL + CYAN/MAGENTA FRESNEL + STAR GLINTS
# ---------------------------------------------------------------------
def style_chrome_y2k(item):
    font_path = find_font(item.get("font", "MonaSansExpanded-Black.ttf"))
    size = item.get("size", 240)
    mask = render_mask_simple(item["text"], font_path, size, item.get("tracking", 20), item.get("shear", -0.14))
    a = np.array(mask, dtype=np.float32) / 255.0
    H, W = a.shape

    # Optional razor diagonal stencil slash across chrome letters
    if item.get("stencil_slash", True):
        yy, xx = np.mgrid[0:H, 0:W]
        band = np.abs((yy - H * 0.52) + 0.14 * (xx - W * 0.5))
        cut = (band < max(3.0, size * 0.018))
        # Apply thin cut only across inner 70% width for sleek logo feel
        cut &= (xx > W * 0.18) & (xx < W * 0.82)
        a = np.where(cut, a * 0.0, a)

    # Signed Distance Field inside letters for true 3D curved chrome bevel!
    dist = ndimage.distance_transform_edt(a > 0.35).astype(np.float32)
    bevel_r = max(14.0, size * 0.11)
    hmap = np.clip(dist / bevel_r, 0.0, 1.0)
    # Smooth dome profile: sqrt(1 - (1-x)^2)
    hmap = np.sqrt(np.clip(1.0 - (1.0 - hmap) ** 2, 0.0, 1.0))
    hmap = ndimage.gaussian_filter(hmap, sigma=1.6)

    # Surface normals via Sobel
    nx = ndimage.sobel(hmap, axis=1) * 2.2
    ny = ndimage.sobel(hmap, axis=0) * 2.2
    nz = np.ones_like(hmap) * 0.65
    norm = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    nx /= norm; ny /= norm; nz /= norm

    # Y2K Chrome Environment Reflection Map (horizon curve driven by ny + diagonal sheen!)
    yy_n = (np.linspace(-1, 1, H)[:, None] * 0.5 + ny * 0.85 + nx * 0.25)
    # Chrome metallic wave bands: deep indigo-black horizon, blinding silver crest, cyan/magenta rim!
    c_top = hex_rgb(item.get("chrome_top", "#F5FAFF"))
    c_mid = hex_rgb(item.get("chrome_mid", "#161B38"))
    c_bot = hex_rgb(item.get("chrome_bot", "#D8F8FF"))
    c_acc1 = hex_rgb(item.get("accent1", "#00F0FF"))
    c_acc2 = hex_rgb(item.get("accent2", "#FF127A"))

    # Multi-band liquid chrome reflection
    ref = np.sin(yy_n * 4.8) * 0.5 + 0.5
    sharp_band = np.clip((ref - 0.52) / 0.18, 0.0, 1.0)
    rgb = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        base = c_mid[c] * (1.0 - sharp_band) + c_top[c] * sharp_band
        # Bottom sky bounce
        bot_w = np.clip((yy_n + 0.15) * 1.4, 0.0, 1.0) * 0.45
        base = base * (1.0 - bot_w) + c_bot[c] * bot_w
        rgb[:, :, c] = base

    # Fresnel neon rim reflections (left-top cyan, right-bottom hot magenta!)
    fresnel = np.clip(1.0 - nz, 0.0, 1.0) ** 1.4
    rim_cyn = fresnel * np.clip(-nx * 0.7 - ny * 0.7 + 0.35, 0.0, 1.0) * 1.35
    rim_mag = fresnel * np.clip( nx * 0.7 + ny * 0.7 + 0.35, 0.0, 1.0) * 1.35
    # Specular key light glint
    spec = np.clip(-nx * 0.45 - ny * 0.75 + nz * 0.55, 0.0, 1.0) ** 10.0 * 1.5

    for c in range(3):
        rgb[:, :, c] = np.clip(rgb[:, :, c] + rim_cyn * c_acc1[c] + rim_mag * c_acc2[c] + spec * 255.0, 0, 255)

    # Dark-mode invert option (Liquid Gunmetal Obsidian Chrome with razor silver specular band for White Atrium!)
    if item.get("dark_chrome", False):
        gun_band = np.clip((ref - 0.58) / 0.14, 0.0, 1.0)
        rgb = rgb * 0.24 + gun_band[:, :, None] * np.array([155.0, 175.0, 210.0], dtype=np.float32)
        for c in range(3):
            rgb[:, :, c] = np.clip(rgb[:, :, c] + rim_cyn * c_acc1[c] * 1.15 + rim_mag * c_acc2[c] * 1.15 + spec * 230.0, 0, 255)

    # Crisp thin outer metallic contour edge
    edge = np.clip((dist > 0.2) & (dist <= 3.0), 0.0, 1.0).astype(np.float32)
    edge_col = c_acc1 if not item.get("dark_chrome", False) else c_acc2
    for c in range(3):
        rgb[:, :, c] = np.clip(rgb[:, :, c] * (1.0 - edge * 0.65) + edge_col[c] * edge * 0.85, 0, 255)

    # Subtle outer neon bloom halo
    glow_m = ndimage.gaussian_filter(a, sigma=max(6.0, size * 0.035)) * 0.45
    halo_col = c_acc2 if not item.get("dark_chrome", False) else c_acc1
    out_a = np.clip(np.maximum(a, glow_m * 0.65), 0.0, 1.0)
    for c in range(3):
        rgb[:, :, c] = np.clip(rgb[:, :, c] * a + halo_col[c] * glow_m * (1.0 - a), 0, 255)

    rgba = np.dstack([rgb, out_a * 255.0]).astype(np.uint8)

    # Place 2-3 precision 4-point diamond star glints on brightest upper-left bevel peaks!
    peaks = (a > 0.8) & (spec > 0.35)
    ys, xs = np.where(peaks)
    if len(xs) > 30:
        # pick 2 well-separated highlight vertices
        order = np.argsort(xs)
        picks = [order[int(len(order) * 0.14)], order[int(len(order) * 0.78)]]
        for pi in picks:
            draw_star_glint(rgba, xs[pi], ys[pi], size=int(size * 0.36),
                            color=(255, 255, 255), accent=(int(c_acc1[0]), int(c_acc1[1]), int(c_acc1[2])))

    return crop_tight(Image.fromarray(rgba, "RGBA"), pad=40)

# ---------------------------------------------------------------------
# STYLE 2: DOUBLE-CONTOUR WIREFRAME CYBER-GOTHIC (Screenshot 1 'You make me' aesthetic!)
# ---------------------------------------------------------------------
def style_wire_gothic(item):
    font_path = find_font(item.get("font", "Cinzel[wght].ttf"))
    size = item.get("size", 260)
    mask = render_mask_simple(item["text"], font_path, size, item.get("tracking", 22), item.get("shear", -0.08))
    a = np.array(mask, dtype=np.float32) / 255.0
    H, W = a.shape

    dist_in = ndimage.distance_transform_edt(a > 0.4).astype(np.float32)
    dist_out = ndimage.distance_transform_edt(a <= 0.4).astype(np.float32)

    # Outer razor wire + inner concentric double-contour wire (brighter, cleaner, ZERO cheap side sticks!)
    w1 = max(3.2, size * 0.017)
    gap = max(8.5, size * 0.042)
    w2 = max(2.4, size * 0.013)
    outer_line = np.clip(1.0 - np.abs(dist_in - w1 * 0.55) / (w1 * 0.75), 0.0, 1.0) * (a > 0.08)
    inner_line = np.clip(1.0 - np.abs(dist_in - (w1 + gap)) / (w2 * 0.85), 0.0, 1.0) * (a > 0.08)
    outer_ghost = np.clip(1.0 - np.abs(dist_out - 5.5) / 2.0, 0.0, 1.0) * 0.52
    wires = np.clip(outer_line * 1.15 + inner_line * 1.0 + outer_ghost, 0.0, 1.0)

    # Translucent smoky glass interior so rich 3D stage shines straight through!
    fill_alpha = a * item.get("glass_opacity", 0.16)

    # Chromatic vertical gradient across the double wireframe (Ice-Cyan -> Pure White -> Hot-Magenta)
    c1 = hex_rgb(item.get("color1", "#00F0FF"))
    c2 = hex_rgb(item.get("color2", "#FFFFFF"))
    c3 = hex_rgb(item.get("color3", "#FF127A"))
    gy = np.linspace(0.0, 1.0, H)[:, None]
    grad = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        top_half = c1[c] * (1.0 - gy * 2.0) + c2[c] * (gy * 2.0)
        bot_half = c2[c] * (2.0 - gy * 2.0) + c3[c] * (gy * 2.0 - 1.0)
        grad[:, :, c] = np.where(gy < 0.5, top_half, bot_half)

    # Luminous neon glass tube bloom
    wire_glow = ndimage.gaussian_filter(wires, sigma=7.0) * 0.95
    tot_a = np.clip(np.maximum(wires, np.maximum(fill_alpha, wire_glow * 0.85)), 0.0, 1.0)
    rgb = np.clip(grad * np.clip(wires * 1.1 + wire_glow * 0.95 + fill_alpha * 0.5, 0.0, 1.35)[:, :, None], 0, 255)
    rgba = np.dstack([rgb, tot_a * 255.0]).astype(np.uint8)
    return crop_tight(Image.fromarray(rgba, "RGBA"), pad=36)

# ---------------------------------------------------------------------
# STYLE 3: BESPOKE JAPANESE 作字 (Kanji-Giant / Kana-Tight / Stencil Cuts / Needle Extensions / Micro-EN Tag!)
# ---------------------------------------------------------------------
def style_sakugi_jp(item):
    font_path = find_font(item.get("font", "ZenKakuGothicNew-Black.ttf"))
    base_size = item.get("size", 180)
    mask, meta = render_mask_jp_mixed(
        item["text"], font_path, base_size,
        kanji_mult=item.get("kanji_mult", 1.52),
        kana_mult=item.get("kana_mult", 0.82),
        tracking=item.get("tracking", 12),
        shear=item.get("shear", -0.15)
    )
    a = np.array(mask, dtype=np.float32) / 255.0
    H, W = a.shape
    ys, xs = np.where(a > 0.4)
    if len(xs) == 0:
        return Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    yc = (y0 + y1) * 0.5

    # 1. TRUE 作字: Carve crisp razor-thin diagonal stencil slashes through heavy strokes!
    if item.get("stencil_cuts", True):
        yy, xx = np.mgrid[0:H, 0:W]
        # Primary razor diagonal cut across upper-mid kanji band
        s1 = np.abs((yy - (y0 + (y1 - y0) * 0.42)) + 0.22 * (xx - (x0 + (x1 - x0) * 0.45)))
        cut1 = (s1 < max(2.8, base_size * 0.019)) & (xx > x0 + 20) & (xx < x1 - 20)
        a = np.where(cut1, 0.0, a)

    # 2. FULL 3D SDF Liquid-Silver Chrome Bevel + Cyber Fresnel Rim (matches Y2K Chrome luxury level!)
    dist = ndimage.distance_transform_edt(a > 0.35).astype(np.float32)
    hmap = np.sqrt(np.clip(1.0 - (1.0 - np.clip(dist / max(12.0, base_size * 0.10), 0.0, 1.0)) ** 2, 0.0, 1.0))
    hmap = ndimage.gaussian_filter(hmap, sigma=1.4)
    nx = ndimage.sobel(hmap, axis=1) * 2.1
    ny = ndimage.sobel(hmap, axis=0) * 2.1
    nz = np.ones_like(hmap) * 0.65
    nrm = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    nx /= nrm; ny /= nrm; nz /= nrm

    c_top = hex_rgb(item.get("color_top", "#FFFFFF"))
    c_bot = hex_rgb(item.get("color_bot", "#BCEEFF"))
    c_mid = np.array([34.0, 44.0, 78.0], dtype=np.float32)
    c_acc = hex_rgb(item.get("accent", "#FF127A"))
    c_cyn = np.array([0.0, 240.0, 255.0], dtype=np.float32)

    gy = np.clip((np.arange(H)[:, None] - y0) / max(1.0, (y1 - y0)), 0.0, 1.0)
    # Liquid chrome horizon reflection band across Japanese glyphs!
    yy_n = (gy * 2.0 - 1.0) * 0.55 + ny * 0.75 + nx * 0.20
    ref = np.sin(yy_n * 4.2) * 0.5 + 0.5
    crest = np.clip((ref - 0.38) / 0.22, 0.0, 1.0)
    rgb = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        grad_c = c_top[c] * (1.0 - gy) + c_bot[c] * gy
        rgb[:, :, c] = c_mid[c] * (1.0 - crest) + grad_c * crest

    fresnel = np.clip(1.0 - nz, 0.0, 1.0) ** 1.35
    rim_c = fresnel * np.clip(-nx * 0.6 - ny * 0.7 + 0.35, 0.0, 1.0) * 1.15
    rim_a = fresnel * np.clip( nx * 0.6 + ny * 0.7 + 0.35, 0.0, 1.0) * 1.15
    spec = np.clip(-nx * 0.4 - ny * 0.8 + nz * 0.5, 0.0, 1.0) ** 8.0 * 1.4
    for c in range(3):
        rgb[:, :, c] = np.clip(rgb[:, :, c] + rim_c * c_cyn[c] + rim_a * c_acc[c] + spec * 240.0, 0, 255)

    # Crisp subtle chrome edge highlight
    edge = np.clip((dist > 0.2) & (dist <= 2.6), 0.0, 1.0).astype(np.float32)
    for c in range(3):
        rgb[:, :, c] = np.clip(rgb[:, :, c] * (1.0 - edge * 0.45) + 255.0 * edge * 0.65, 0, 255)

    # Clean deep dark editorial drop-shadow (high contrast without ugly outline)
    sh_a = ndimage.gaussian_filter(ndimage.shift(a, (7, 7), order=1, mode='constant', cval=0.0), sigma=6.0) * 0.78
    gl_a = ndimage.gaussian_filter(a, sigma=7.0) * 0.35
    out_rgb = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        out_rgb[:, :, c] = np.clip(rgb[:, :, c] * a + c_acc[c] * gl_a * (1.0 - a), 0, 255)
    out_a = np.clip(np.maximum(a, np.maximum(sh_a, gl_a * 0.75)), 0.0, 1.0)

    rgba = np.dstack([out_rgb, out_a * 255.0]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    dr = ImageDraw.Draw(im)

    # Integrated high-contrast micro-editorial sub-caption with crisp subtle shadow
    sub = item.get("subtag", "")
    if sub:
        try:
            f_sub = ImageFont.truetype(find_font("MonaSansCondensed-Bold.ttf"), max(24, int(base_size * 0.17)))
        except Exception:
            f_sub = ImageFont.truetype(find_font("MonaSans-Bold.ttf"), max(24, int(base_size * 0.17)))
        sx = x0 + 8
        sy = y1 + 18
        for ch in sub.upper():
            dr.text((sx + 2, sy + 2), ch, fill=(0, 0, 0, 200), font=f_sub)
            dr.text((sx, sy), ch, fill=(235, 248, 255, 235), font=f_sub)
            sx += int(f_sub.getlength(ch)) + 12

    rgba2 = np.array(im)
    draw_star_glint(rgba2, x0 + 22, y0 + 20, size=int(base_size * 0.36), color=(255, 255, 255), accent=(0, 240, 255))
    return crop_tight(Image.fromarray(rgba2, "RGBA"), pad=36)

# ---------------------------------------------------------------------
# STYLE 4: RAZOR SLANTED EDITORIAL CALLIGRAPHIC MINCHO (Screenshot 2 'どうしょうもない' aesthetic!)
# ---------------------------------------------------------------------
def style_editorial_mincho(item):
    font_path = find_font(item.get("font", "ShipporiMinchoB1-ExtraBold.ttf"))
    base_size = item.get("size", 175)
    mask, _ = render_mask_jp_mixed(
        item["text"], font_path, base_size,
        kanji_mult=item.get("kanji_mult", 1.38),
        kana_mult=item.get("kana_mult", 0.88),
        tracking=item.get("tracking", 20),
        shear=item.get("shear", -0.24)  # dramatic calligraphic slant just like Screenshot 2!
    )
    a = np.array(mask, dtype=np.float32) / 255.0
    H, W = a.shape
    c_main = hex_rgb(item.get("color", "#FFFFFF"))
    c_acc  = hex_rgb(item.get("accent", "#00F0FF"))

    # Crisp pure-white calligraphic body + delicate chromatic edge halation + subtle dark halo for B&W halftone legibility
    dark_halo = ndimage.gaussian_filter(a, sigma=14.0) * 0.82
    soft_glow = ndimage.gaussian_filter(a, sigma=4.5) * 0.45
    # Slight 2px cyan/pink chromatic micro-fringe (high-fashion print aesthetic!)
    r_ch = ndimage.shift(a, (0, -2.5), order=1, mode='constant', cval=0.0)
    b_ch = ndimage.shift(a, (0,  2.5), order=1, mode='constant', cval=0.0)

    rgb = np.zeros((H, W, 3), dtype=np.float32)
    rgb[:, :, 0] = np.clip(r_ch * c_main[0] + soft_glow * 255.0 * 0.3, 0, 255)
    rgb[:, :, 1] = np.clip(a    * c_main[1] + soft_glow * c_acc[1] * 0.25, 0, 255)
    rgb[:, :, 2] = np.clip(b_ch * c_main[2] + soft_glow * 255.0 * 0.35, 0, 255)

    # Dark backing halo stays pure dark (RGB=0) with alpha=dark_halo so text pops cleanly over bright halftone!
    out_a = np.clip(np.maximum(np.maximum(a, np.maximum(r_ch, b_ch) * 0.7), dark_halo), 0.0, 1.0)
    # Premultiply mix: where only dark_halo exists, rgb stays near 0
    fg = np.clip(np.maximum(a, soft_glow * 0.8), 0.0, 1.0)[:, :, None]
    rgb = rgb * fg
    rgba = np.dstack([rgb, out_a * 255.0]).astype(np.uint8)

    ys, xs = np.where(a > 0.6)
    if len(xs) > 0:
        draw_star_glint(rgba, int(xs.max()) - 10, int(ys.min()) + 12, size=int(base_size * 0.30),
                        color=(255, 255, 255), accent=(0, 240, 255))
    return crop_tight(Image.fromarray(rgba, "RGBA"), pad=42)

# ---------------------------------------------------------------------
# STYLE 5: VERTICAL EDITORIAL MARGIN RAIL (Screenshot 1 left/right side rails!)
# ---------------------------------------------------------------------
def style_vertical_rail(item):
    font_path = find_font(item.get("font", "ShipporiMinchoB1-SemiBold.ttf"))
    size = item.get("size", 26)
    fn = ImageFont.truetype(font_path, size)
    text = item["text"]
    step = int(size * 1.48)
    W = int(size * 3.0)
    H = step * len(text) + 60
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    y = 30
    col = tuple(int(v) for v in hex_rgb(item.get("color", "#E6F4FF"))) + (205,)
    for ch in text:
        if ch == " ":
            y += int(step * 0.7)
            continue
        bb = fn.getbbox(ch)
        cw = (bb[2] - bb[0]) if bb else size
        dr.text(((W - cw) // 2, y), ch, fill=col, font=fn)
        y += step
    return crop_tight(im, pad=16)

# ---------------------------------------------------------------------
# LOCAL SCREEN FILTER TEXTURES (Screenshot 2 Monochrome Halftone Dot Matrix + CRT + HUD)
# ---------------------------------------------------------------------
def generate_filter_textures(outdir):
    W, H = 1920, 1080
    # 1. Razor Halftone Dot-Matrix Screen (10px pitch grid — exact Screenshot 2 cyberprint look!)
    pitch = 10
    yy, xx = np.mgrid[0:H, 0:W]
    gx = (xx % pitch) - pitch * 0.5
    gy = (yy % pitch) - pitch * 0.5
    rad = np.sqrt(gx * gx + gy * gy)
    # Crisp circular dot grid: white bright dot center, black dark inter-dot lattice
    dot = np.clip((3.7 - rad) * 1.6, 0.0, 1.0)
    # Slight organic halftone vignette (denser near edges)
    vn = np.sqrt(((xx - W * 0.5) / (W * 0.55)) ** 2 + ((yy - H * 0.5) / (H * 0.55)) ** 2)
    dot_v = np.clip(dot * (1.0 - np.clip(vn - 0.65, 0.0, 0.75) * 0.65), 0.0, 1.0)
    ht_u8 = (dot_v * 255.0).astype(np.uint8)
    Image.fromarray(np.dstack([ht_u8, ht_u8, ht_u8]), "RGB").save(os.path.join(outdir, "filter_halftone_dots.png"))

    # 2. Fine CRT Scanlines (4px pitch)
    scan = np.where((yy % 4) < 2, 255, 115).astype(np.uint8)
    Image.fromarray(np.dstack([scan, scan, scan]), "RGB").save(os.path.join(outdir, "filter_crt_scanlines.png"))

    # 3. Editorial Micro-Typography Frame (Screenshot 2 top-left subtle cyberprint text + corner crosshairs!)
    hud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(hud)
    try:
        f_micro = ImageFont.truetype(find_font("MonaSansCondensed-Regular.ttf"), 15)
    except Exception:
        f_micro = ImageFont.truetype(find_font("MonaSans-Regular.ttf"), 15)
    micro_lines = [
        "SYS.RENDER // OVERDRIVE.FREQUENCY.131BPM",
        "CHROMATIC.SPECTRUM // HIGH-CONTRAST.HALFTONE",
        "OPTICAL.LOCK // 3D.SPATIAL.KINETICS.ACTIVE",
        "SIGNAL.GAIN // +18.4DB  SYNC.MODE:EXACT",
    ]
    for i, ln in enumerate(micro_lines):
        dr.text((76, 128 + i * 20), ln, fill=(210, 235, 255, 130), font=f_micro)
    # Precision corner crosshairs inside 96px cinescope safe zone
    for cx, cy in [(68, 124), (W - 68, 124), (68, H - 124), (W - 68, H - 124)]:
        dr.line([(cx - 12, cy), (cx + 12, cy)], fill=(255, 255, 255, 140), width=2)
        dr.line([(cx, cy - 12), (cx, cy + 12)], fill=(255, 255, 255, 140), width=2)
    hud.save(os.path.join(outdir, "filter_editorial_hud.png"))

# ---------------------------------------------------------------------
# V5 SUBTRACTION AESTHETIC STYLES (100% FLAT, ZERO 3D CHROME, ZERO STAR STICKERS!)
# ---------------------------------------------------------------------
def style_flat_jp_editorial(item):
    """Pure flat high-fashion Japanese editorial作字: Kanji 1.52x / Kana 0.80x, razor slant, optional clean stencil notch, zero bevel/chrome."""
    font_path = find_font(item.get("font", "ShipporiMinchoB1-ExtraBold.ttf"))
    base_size = item.get("size", 185)
    mask, _ = render_mask_jp_mixed(
        item["text"], font_path, base_size,
        kanji_mult=item.get("kanji_mult", 1.50),
        kana_mult=item.get("kana_mult", 0.80),
        tracking=item.get("tracking", 18),
        shear=item.get("shear", -0.18)
    )
    a = np.array(mask, dtype=np.float32) / 255.0
    H, W = a.shape
    ys, xs = np.where(a > 0.4)
    if len(xs) == 0:
        return Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())

    # Optional ultra-clean razor stencil notch (minimal graphic cut, zero clutter)
    if item.get("stencil_cut", False):
        yy, xx = np.mgrid[0:H, 0:W]
        s1 = np.abs((yy - (y0 + (y1 - y0) * 0.46)) + 0.16 * (xx - (x0 + (x1 - x0) * 0.5)))
        cut = (s1 < max(2.2, base_size * 0.015)) & (xx > x0 + 25) & (xx < x1 - 25)
        a = np.where(cut, 0.0, a)

    col = hex_rgb(item.get("color", "#F4F4F1"))
    rgb = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        rgb[:, :, c] = col[c]

    # Subtle crisp offset accent shadow ONLY if requested (2px hard offset, zero muddy glow!)
    if item.get("micro_chroma", False):
        r_ch = ndimage.shift(a, (0, -2.0), order=1, mode='constant', cval=0.0)
        b_ch = ndimage.shift(a, (0,  2.0), order=1, mode='constant', cval=0.0)
        rgb[:, :, 0] = np.clip(r_ch * col[0], 0, 255)
        rgb[:, :, 1] = np.clip(a    * col[1], 0, 255)
        rgb[:, :, 2] = np.clip(b_ch * col[2], 0, 255)
        out_a = np.clip(np.maximum(a, np.maximum(r_ch, b_ch) * 0.65), 0.0, 1.0)
    else:
        out_a = a

    rgba = np.dstack([rgb, out_a * 255.0]).astype(np.uint8)
    return crop_tight(Image.fromarray(rgba, "RGBA"), pad=32)

def style_flat_wire_delicate(item):
    """Exact Beyond-the-way Screenshot 1 aesthetic: razor-thin FLAT double-contour wireframe, ZERO bevel/chrome/glow bloat."""
    font_path = find_font(item.get("font", "Cinzel[wght].ttf"))
    size = item.get("size", 280)
    mask = render_mask_simple(item["text"], font_path, size, item.get("tracking", 26), item.get("shear", -0.06))
    a = np.array(mask, dtype=np.float32) / 255.0
    H, W = a.shape
    dist_in = ndimage.distance_transform_edt(a > 0.4).astype(np.float32)

    w1 = max(2.2, size * 0.011)
    gap = max(7.5, size * 0.036)
    w2 = max(1.6, size * 0.008)
    l1 = np.clip(1.0 - np.abs(dist_in - w1 * 0.6) / (w1 * 0.7), 0.0, 1.0) * (a > 0.08)
    l2 = np.clip(1.0 - np.abs(dist_in - (w1 + gap)) / (w2 * 0.8), 0.0, 1.0) * (a > 0.08)
    wires = np.clip(l1 + l2 * 0.88, 0.0, 1.0)

    c1 = hex_rgb(item.get("color1", "#F2F2EE"))
    c2 = hex_rgb(item.get("color2", "#FF3D8E"))
    gy = np.linspace(0.0, 1.0, H)[:, None]
    rgb = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        rgb[:, :, c] = c1[c] * (1.0 - gy * 0.55) + c2[c] * (gy * 0.55)

    # Pure crisp vector-like double line (no muddy bloom!)
    rgba = np.dstack([rgb, wires * 255.0]).astype(np.uint8)
    return crop_tight(Image.fromarray(rgba, "RGBA"), pad=28)

def style_flat_solid_en(item):
    """Pure flat razor-sharp high-fashion English display lettering (single crisp color, optional horizontal stretch/stencil, zero 3D chrome!)."""
    font_path = find_font(item.get("font", "MonaSansExpanded-Black.ttf"))
    size = item.get("size", 240)
    mask = render_mask_simple(item["text"], font_path, size, item.get("tracking", 24), item.get("shear", -0.10))
    a = np.array(mask, dtype=np.float32) / 255.0
    H, W = a.shape
    ys, xs = np.where(a > 0.4)
    if len(xs) > 0 and item.get("stencil_cut", False):
        x0, x1 = int(xs.min()), int(xs.max())
        y0, y1 = int(ys.min()), int(ys.max())
        yy, xx = np.mgrid[0:H, 0:W]
        s1 = np.abs((yy - (y0 + (y1 - y0) * 0.50)) + 0.10 * (xx - (x0 + (x1 - x0) * 0.5)))
        cut = (s1 < max(2.2, size * 0.014)) & (xx > x0 + 20) & (xx < x1 - 20)
        a = np.where(cut, 0.0, a)

    col = hex_rgb(item.get("color", "#F4F4F1"))
    rgb = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        rgb[:, :, c] = col[c]

    if item.get("outline_only", False):
        dist_in = ndimage.distance_transform_edt(a > 0.4).astype(np.float32)
        w = max(2.6, size * 0.015)
        a = np.clip(1.0 - np.abs(dist_in - w * 0.6) / (w * 0.7), 0.0, 1.0) * (a > 0.08)

    rgba = np.dstack([rgb, a * 255.0]).astype(np.uint8)
    return crop_tight(Image.fromarray(rgba, "RGBA"), pad=28)

def style_flat_jp_vertical(item):
    """High-fashion editorial vertical Japanese typography (縦書き巨大変調明朝: Phony / Yoidore Shirazu rail)."""
    font_path = find_font(item.get("font", "ShipporiMinchoB1-ExtraBold.ttf"))
    base_size = item.get("size", 160)
    kanji_mult = item.get("kanji_mult", 1.32)
    kana_mult  = item.get("kana_mult", 0.84)
    tracking   = item.get("tracking", 14)

    f_kanji = ImageFont.truetype(font_path, int(base_size * kanji_mult))
    f_kana  = ImageFont.truetype(font_path, int(base_size * kana_mult))
    text = item["text"]

    glyphs = []
    total_h = 0
    max_w = int(base_size * kanji_mult * 1.4)
    for ch in text:
        fn = f_kanji if is_kanji(ch) else f_kana
        bb = fn.getbbox(ch)
        gw = (bb[2] - bb[0]) if bb else base_size
        gh = (bb[3] - bb[1]) if bb else base_size
        # Tighten small kana (っ/ゃ/ゅ/ょ) slightly for true Japanese vertical typesetting feel
        tight = 0.72 if ch in "っゃゅょッャュョ" else 0.94
        adv = int(gh * tight) + tracking
        glyphs.append((ch, fn, total_h, gw, gh, bb))
        total_h += adv

    pad_x, pad_y = int(base_size * 0.8), int(base_size * 0.7)
    W = max_w + pad_x * 2
    H = total_h + pad_y * 2
    mask = Image.new("L", (W, H), 0)
    dr = ImageDraw.Draw(mask)
    cx = W // 2
    for ch, fn, gy, gw, gh, bb in glyphs:
        bx0 = bb[0] if bb else 0
        by0 = bb[1] if bb else 0
        # Slight rightward optical shift for small っ/ゃ in vertical Japanese typography
        opt_x = int(base_size * 0.10) if ch in "っゃゅょッャュョ" else 0
        px = cx - gw // 2 - bx0 + opt_x
        py = pad_y + gy - by0
        dr.text((px, py), ch, fill=255, font=fn)

    a = np.array(mask, dtype=np.float32) / 255.0
    col = hex_rgb(item.get("color", "#F4F4F1"))
    rgb = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        rgb[:, :, c] = col[c]

    if item.get("micro_chroma", False):
        r_ch = ndimage.shift(a, (0, -2.0), order=1, mode='constant', cval=0.0)
        b_ch = ndimage.shift(a, (0,  2.0), order=1, mode='constant', cval=0.0)
        rgb[:, :, 0] = np.clip(r_ch * col[0], 0, 255)
        rgb[:, :, 1] = np.clip(a    * col[1], 0, 255)
        rgb[:, :, 2] = np.clip(b_ch * col[2], 0, 255)
        out_a = np.clip(np.maximum(a, np.maximum(r_ch, b_ch) * 0.65), 0.0, 1.0)
    else:
        out_a = a

    rgba = np.dstack([rgb, out_a * 255.0]).astype(np.uint8)
    return crop_tight(Image.fromarray(rgba, "RGBA"), pad=30)

STYLES = {
    "chrome_y2k": style_chrome_y2k,
    "wire_gothic": style_wire_gothic,
    "sakugi_jp": style_sakugi_jp,
    "editorial_mincho": style_editorial_mincho,
    "vertical_rail": style_vertical_rail,
    "flat_jp_editorial": style_flat_jp_editorial,
    "flat_jp_vertical": style_flat_jp_vertical,
    "flat_wire_delicate": style_flat_wire_delicate,
    "flat_solid_en": style_flat_solid_en,
}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--preview", help="Optional contact sheet JPG path")
    a = ap.parse_args()

    os.makedirs(a.outdir, exist_ok=True)
    spec = json.load(open(a.spec, encoding="utf-8"))
    generate_filter_textures(a.outdir)

    rendered = []
    for item in spec.get("items", []):
        fn = STYLES[item["style"]]
        im = fn(item)
        out_p = os.path.join(a.outdir, item["id"] + ".png")
        im.save(out_p)
        rendered.append((item["id"], item["style"], out_p, im.size, item.get("dark_chrome", False)))
        print(f"OK {item['id']:<18} [{item['style']:<16}] -> {im.size}")

    if a.preview and rendered:
        cols = 4
        rows = math.ceil(len(rendered) / cols)
        tw, th = 520, 220
        sheet = Image.new("RGB", (cols * tw, rows * th), (10, 12, 22))
        dr = ImageDraw.Draw(sheet)
        for idx, (iid, st, path, _, is_dark) in enumerate(rendered):
            r, c = divmod(idx, cols)
            x0, y0 = c * tw, r * th
            if is_dark:
                dr.rectangle([x0, y0, x0 + tw, y0 + th], fill=(238, 244, 252))
            else:
                dr.rectangle([x0, y0, x0 + tw, y0 + th], fill=(12, 13, 24))
            dr.rectangle([x0, y0, x0 + tw - 1, y0 + th - 1], outline=(45, 55, 80))
            im = Image.open(path).convert("RGBA")
            im.thumbnail((tw - 28, th - 46), Image.Resampling.LANCZOS)
            px = x0 + (tw - im.width) // 2
            py = y0 + 28 + (th - 36 - im.height) // 2
            sheet.paste(im, (px, py), im)
            dr.text((x0 + 8, y0 + 6), f"{iid} ({st})", fill=(20, 20, 30) if is_dark else (0, 240, 255))
        sheet.save(a.preview, quality=92)
        print("PREVIEW:", a.preview)

if __name__ == "__main__":
    main()
