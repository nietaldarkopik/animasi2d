"""Thumbnail "Satu Lab, Satu Kabel": vertikal 1080x1920 + 16:9 1280x720.
Frame bersih (HASH=#noov): stills/thumb/f1937.jpg (Uki kaget, close-up), f1880.jpg (tester: lampu 7-8 mati), f0345.jpg (kabel bekas gigitan).
Pakai: py -3.12 kabel_thumb.py
"""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from pathlib import Path

D = Path(__file__).resolve().parent
T = D / "stills/thumb"
FACE, TEST, BITE = [Image.open(T / f).convert("RGB") for f in ("f1937.jpg", "f1880.jpg", "f0345.jpg")]
IMPACT = "C:/Windows/Fonts/impact.ttf"
YEL, RED, INK, WHITE = (255, 228, 0), (226, 30, 38), (12, 10, 18), (255, 255, 255)


def pop(im):
    im = ImageEnhance.Color(im).enhance(1.22); im = ImageEnhance.Contrast(im).enhance(1.1)
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))


def shadowed(base, fn, off=(10, 12), blur=10, alpha=170):
    sh = Image.new("RGBA", base.size, (0, 0, 0, 0)); fn(ImageDraw.Draw(sh), (0, 0, 0, alpha))
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)), off)


def text(base, xy, s, size, fill, sw=10, anchor="mm", maxw=None):
    f = ImageFont.truetype(IMPACT, size)
    if maxw:
        while ImageDraw.Draw(base).textlength(s, font=f) > maxw and size > 40: size -= 4; f = ImageFont.truetype(IMPACT, size)
    shadowed(base, lambda d, c: d.text(xy, s, font=f, fill=c, anchor=anchor, stroke_width=sw, stroke_fill=c))
    ImageDraw.Draw(base).text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=sw, stroke_fill=INK)


def inset(base, im, box, rot):
    w, h = box[2] - box[0], box[3] - box[1]
    s = max(w / im.width, h / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2; im = im.crop((l, t, l + w, t + h)).convert("RGBA")
    fr = Image.new("RGBA", (w + 24, h + 24), WHITE + (255,)); fr.paste(im, (12, 12)); fr = fr.rotate(rot, expand=True, resample=Image.BICUBIC)
    shadowed(base, lambda d, c: d.rectangle((box[0] + 8, box[1] + 8, box[0] + w + 24, box[1] + h + 24), fill=c), off=(14, 16), blur=14)
    base.alpha_composite(fr, (box[0] - 10, box[1] - 10))


def vertical():
    b = pop(FACE).resize((1080, 1920)).convert("RGBA")
    g = Image.new("RGBA", b.size, (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for y in range(560): d.line((0, y, 1080, y), fill=(0, 0, 0, int(150 * (1 - y / 560))))
    b.alpha_composite(g)
    text(b, (540, 190), "BIKIN KABEL LAN", 128, YEL, maxw=1000)
    text(b, (540, 340), "PAKE GIGI?!", 170, WHITE, sw=12)
    tc = TEST.crop((0, 300, 1080, 1100))
    inset(b, tc, (560, 1150, 1020, 1610), -5)
    text(b, (790, 1700), "7-8 MATI!", 96, RED, sw=9)
    b.convert("RGB").save(D / "out/thumb_vertical.jpg", quality=92)


def wide():
    b = Image.new("RGBA", (1280, 720), (30, 60, 110, 255))
    f = pop(FACE); f = f.crop((0, 230, 1080, 1230)).resize((778, 720))
    b.alpha_composite(f.convert("RGBA"), (502, 0))
    g = Image.new("RGBA", b.size, (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for x in range(760): d.line((x, 0, x, 720), fill=(10, 20, 45, int(235 * min(1, (760 - x) / 260))))
    b.alpha_composite(g)
    text(b, (40, 120), "BIKIN KABEL LAN", 96, YEL, anchor="lm", maxw=680)
    text(b, (40, 245), "PAKE GIGI?!", 128, WHITE, anchor="lm", sw=10)
    inset(b, TEST.crop((0, 300, 1080, 1100)), (60, 360, 400, 612), -4)
    text(b, (440, 560), "URUTAN T568B", 54, YEL, anchor="lm", sw=6)
    b.convert("RGB").save(D / "out/thumb_16x9.jpg", quality=92)


vertical(); wide(); print("ok")
