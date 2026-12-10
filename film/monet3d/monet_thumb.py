"""Thumbnail "Belum Monetisasi, Sudah Takut Kehilangan": vertikal 1080x1920 + 16:9 1280x720.
Frame bersih (HASH=#noov): f0830 cu Uki ("dua-duanya"), f1400 layar channel 128 subscriber.
Pakai: py -3.12 monet_thumb.py"""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from pathlib import Path
D = Path(__file__).resolve().parent
FACE, PHONE = Image.open(D / "stills/thumb/f0830.jpg").convert("RGB"), Image.open(D / "stills/thumb/f1400.jpg").convert("RGB")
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



def phone_card(size_h, rot=6):
    c = pop(PHONE.crop((150, 160, 930, 1120))); w = int(c.width * size_h / c.height); c = c.resize((w, size_h), Image.LANCZOS).convert("RGBA")
    out = Image.new("RGBA", (w + 24, size_h + 24), (255, 255, 255, 255)); out.alpha_composite(c, (12, 12))
    return out.rotate(rot, resample=Image.BICUBIC, expand=True)

def vertical():
    W, H = 1080, 1920
    base = pop(FACE.copy()).convert("RGBA")
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
    for y in range(H):
        a = max(0, (y - 1250) / 670) ** 1.3 * 240 if y > 1250 else (max(0, (360 - y) / 360) ** 2 * 140)
        gd.line((0, y, W, y), fill=(10, 6, 20, int(a)))
    base.alpha_composite(g)
    b = banner("128 SUBSCRIBER...", ImageFont.truetype(IMPACT, 88)); base.alpha_composite(b, ((W - b.width) // 2, 110))
    pc = phone_card(470, 7); base.alpha_composite(pc, (W - pc.width - 30, 860))
    f1, f2 = fit_font("BELUM CUAN", 1000, 230), fit_font("UDAH MAU NYERAH?", 1000, 170)
    def title(d, shadow):
        for (y, s, f, c) in ((1520, "BELUM CUAN", f1, YEL), (1735, "UDAH MAU NYERAH?", f2, (255, 255, 255))):
            if shadow: d.text((W / 2, y), s, font=f, fill=shadow, anchor="mm", stroke_width=18, stroke_fill=shadow)
            else: text_stroke(d, (W / 2, y), s, f, c, INK, 16)
    shadowed(base, title)
    base.convert("RGB").save(D / "out/thumbnail_vertikal.jpg", quality=92, optimize=True)

def landscape():
    W, H = 1280, 720
    bg = pop(FACE.crop((0, 300, 1080, 908))).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(16)).convert("RGBA")
    bg.alpha_composite(Image.new("RGBA", (W, H), (20, 8, 30, 90)))
    face = pop(FACE.crop((40, 200, 1040, 1325))).resize((640, 720), Image.LANCZOS).convert("RGBA")
    fade = Image.new("L", face.size, 255); fd = ImageDraw.Draw(fade)
    for x in range(560, 640): fd.line((x, 0, x, 720), fill=int(255 * (640 - x) / 80))
    base = bg; base.paste(face, (0, 0), fade)
    f1, f2 = fit_font("BELUM CUAN", 600, 170), fit_font("UDAH MAU NYERAH?", 600, 110)
    def title(d, shadow):
        for (y, s, f, c) in ((200, "BELUM CUAN", f1, YEL), (330, "UDAH MAU NYERAH?", f2, (255, 255, 255))):
            d.text((960, y), s, font=f, fill=shadow or c, anchor="mm", stroke_width=14, stroke_fill=shadow or INK)
    shadowed(base, title, off=(8, 10), blur=8)
    pc = phone_card(300, -5); base.alpha_composite(pc, (960 - pc.width // 2, H - pc.height - 6))
    base.convert("RGB").save(D / "out/thumbnail_16x9.jpg", quality=92, optimize=True)

if __name__ == "__main__":
    vertical(); landscape()
    for n in ("thumbnail_vertikal.jpg", "thumbnail_16x9.jpg"):
        p = D / "out" / n; print(n, Image.open(p).size, f"{p.stat().st_size / 1024:.0f} KB")
