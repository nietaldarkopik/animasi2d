"""Thumbnail khusus "Bekal Dua Porsi": vertikal 1080x1920 (Shorts) + 16:9 1280x720 (pencarian/desktop).
Frame bersih dari engine (render.mjs dengan HASH=#noov): f2215 Riska menangis, f2110 bekal berbungkus kain pink.
Pakai: py -3.12 make_thumb.py
"""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from pathlib import Path

D = Path(__file__).resolve().parent
FACE, BOX = Image.open(D / "stills/thumb/f2215.jpg").convert("RGB"), Image.open(D / "stills/thumb/f2600.jpg").convert("RGB")
IMPACT = "C:/Windows/Fonts/impact.ttf"
YEL, RED, INK = (255, 228, 0), (226, 30, 38), (12, 10, 18)


def pop(im):  # lebih mencolok: saturasi, kontras, ketajaman
    im = ImageEnhance.Color(im).enhance(1.22); im = ImageEnhance.Contrast(im).enhance(1.1)
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))


def text_stroke(dr, xy, s, font, fill, stroke, sw, anchor="mm"):
    dr.text(xy, s, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)


def shadowed(base, draw_fn, off=(10, 12), blur=10, alpha=170):
    sh = Image.new("RGBA", base.size, (0, 0, 0, 0)); draw_fn(ImageDraw.Draw(sh), (0, 0, 0, alpha))
    sh = sh.filter(ImageFilter.GaussianBlur(blur)); base.alpha_composite(sh, off)
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0)); draw_fn(ImageDraw.Draw(layer), None); base.alpha_composite(layer)


def fit_font(text, max_w, start):
    s = start
    while s > 20:
        f = ImageFont.truetype(IMPACT, s)
        if f.getbbox(text)[2] - f.getbbox(text)[0] <= max_w: return f
        s -= 4
    return ImageFont.truetype(IMPACT, s)


def circle_inset(src, box, size, ring=14):
    c = src.crop(box).resize((size, size), Image.LANCZOS); c = pop(c)
    m = Image.new("L", (size, size), 0); ImageDraw.Draw(m).ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size + 2 * ring + 12, size + 2 * ring + 12), (0, 0, 0, 0)); d = ImageDraw.Draw(out)
    d.ellipse((0, 0, out.width - 1, out.height - 1), fill=RED + (255,))
    d.ellipse((6, 6, out.width - 7, out.height - 7), fill=(255, 255, 255, 255))
    out.paste(c, (ring + 6, ring + 6), m); return out


def banner(text, font, pad=(42, 22), fill=RED, fg=(255, 255, 255), rot=-3):
    bb = font.getbbox(text); w, h = bb[2] - bb[0] + 2 * pad[0], bb[3] - bb[1] + 2 * pad[1]
    im = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((20, 20, 20 + w, 20 + h), radius=18, fill=fill + (255,), outline=(255, 255, 255, 255), width=6)
    d.text((20 + w / 2, 20 + h / 2), text, font=font, fill=fg, anchor="mm")
    return im.rotate(rot, resample=Image.BICUBIC, expand=True)


def vertical():
    W, H = 1080, 1920
    base = pop(FACE.copy()).convert("RGBA")
    base = base.resize((int(W * 1.08), int(H * 1.08)), Image.LANCZOS).crop((int(W * 0.04), int(H * 0.02), int(W * 0.04) + W, int(H * 0.02) + H))  # wajah sedikit lebih besar
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)  # gelap di bawah & atas agar teks kontras
    for y in range(H):
        a = max(0, (y - 1300) / 620) ** 1.4 * 235 if y > 1300 else (max(0, (330 - y) / 330) ** 2 * 120)
        gd.line((0, y, W, y), fill=(10, 6, 20, int(a)))
    base.alpha_composite(g)
    # kalimat pemancing di langit
    b = banner("DIA TAHU DARI AWAL...", ImageFont.truetype(IMPACT, 92)); base.alpha_composite(b, ((W - b.width) // 2, 120))
    # inset bekal pink
    ins = circle_inset(BOX, (90, 760, 560, 1230), 300); base.alpha_composite(ins, (W - ins.width - 36, 1040))
    # judul besar
    f1, f2 = fit_font("BEKAL", 760, 300), fit_font("DUA PORSI", 1000, 260)
    def title(d, shadow):
        if shadow:
            d.text((W / 2, 1540), "BEKAL", font=f1, fill=shadow, anchor="mm", stroke_width=18, stroke_fill=shadow)
            d.text((W / 2, 1765), "DUA PORSI", font=f2, fill=shadow, anchor="mm", stroke_width=18, stroke_fill=shadow)
        else:
            text_stroke(d, (W / 2, 1540), "BEKAL", f1, YEL, INK, 16); text_stroke(d, (W / 2, 1765), "DUA PORSI", f2, (255, 255, 255), INK, 16)
    shadowed(base, title)
    base.convert("RGB").save(D / "out/thumbnail_vertikal.jpg", quality=92, optimize=True)


def landscape():
    W, H = 1280, 720
    sky = pop(FACE.crop((0, 0, 1080, 608))).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(14)).convert("RGBA")
    face = pop(FACE.crop((90, 420, 1010, 1455))).resize((640, 720), Image.LANCZOS).convert("RGBA")
    fade = Image.new("L", face.size, 255); fd = ImageDraw.Draw(fade)
    for x in range(560, 640): fd.line((x, 0, x, 720), fill=int(255 * (640 - x) / 80))
    sky.alpha_composite(Image.new("RGBA", (W, H), (20, 8, 30, 70)))
    base = sky; base.paste(face, (0, 0), fade)
    b = banner("DIA TAHU DARI AWAL...", ImageFont.truetype(IMPACT, 58), pad=(28, 14)); base.alpha_composite(b, (650, 40))
    f1, f2 = fit_font("BEKAL", 520, 190), fit_font("DUA PORSI", 580, 150)
    def title(d, shadow):
        c1, c2 = (shadow, shadow) if shadow else (YEL, (255, 255, 255))
        for (y, s, f, c) in ((285, "BEKAL", f1, c1), (440, "DUA PORSI", f2, c2)):
            d.text((960, y), s, font=f, fill=c, anchor="mm", stroke_width=14, stroke_fill=shadow or INK)
    shadowed(base, title, off=(8, 10), blur=8)
    ins = circle_inset(BOX, (90, 760, 560, 1230), 160, ring=10); base.alpha_composite(ins, (960 - ins.width // 2, H - ins.height - 14))
    base.convert("RGB").save(D / "out/thumbnail_16x9.jpg", quality=92, optimize=True)


if __name__ == "__main__":
    vertical(); landscape()
    for n in ("thumbnail_vertikal.jpg", "thumbnail_16x9.jpg"):
        p = D / "out" / n; print(n, Image.open(p).size, f"{p.stat().st_size / 1024:.0f} KB")
