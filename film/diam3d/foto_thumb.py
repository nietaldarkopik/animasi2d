"""Thumbnail "Dia Selalu Ngerusak Foto Kelas": vertikal 1080x1920 + 16:9 1280x720.
Frame bersih (HASH=#noov): stills/thumb/f1540.jpg (Riska menangis), f1225.jpg (polaroid + lingkaran merah). Pakai: py -3.12 foto_thumb.py"""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from pathlib import Path
D = Path(__file__).resolve().parent; T = D / 'stills/thumb'; O = D / 'out'
FACE = Image.open(T / 'f1540.jpg').convert('RGB'); POL = Image.open(T / 'f1225.jpg').convert('RGB')
IMP = 'C:/Windows/Fonts/impact.ttf'; YEL, RED, INK, WHITE = (255, 228, 0), (226, 30, 38), (12, 10, 18), (255, 255, 255)

def pop(im):
    im = ImageEnhance.Color(im).enhance(1.2); im = ImageEnhance.Contrast(im).enhance(1.1)
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
def fit(s, w, size):
    while size > 20:
        f = ImageFont.truetype(IMP, size)
        if ImageDraw.Draw(Image.new('RGB', (1, 1))).textlength(s, font=f) <= w: return f
        size -= 4
    return f
def text(base, xy, s, w, size, fill, sw=10):
    f = fit(s, w, size); sh = Image.new('RGBA', base.size, (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    d.text(xy, s, font=f, fill=(0, 0, 0, 190), anchor='mm', stroke_width=sw, stroke_fill=(0, 0, 0, 190))
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)), (8, 10))
    ImageDraw.Draw(base).text(xy, s, font=f, fill=fill, anchor='mm', stroke_width=sw, stroke_fill=INK)
def banner(base, xy, s, w, size, rot=-3):
    f = fit(s, w, size); tmp = Image.new('RGBA', (w + 120, size + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(tmp)
    d.rounded_rectangle((0, 0, tmp.width - 1, tmp.height - 1), 22, fill=RED, outline=WHITE, width=6); d.text((tmp.width // 2, tmp.height // 2), s, font=f, fill=WHITE, anchor='mm')
    tmp = tmp.rotate(rot, expand=True, resample=Image.BICUBIC); base.alpha_composite(tmp, (xy[0] - tmp.width // 2, xy[1] - tmp.height // 2))
def inset(base, src, box, ring=14, rot=0):
    x0, y0, x1, y1 = box; im = src.resize((x1 - x0, y1 - y0), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), 30, fill=255); im.putalpha(m)
    frame = Image.new('RGBA', (im.width + 2 * ring, im.height + 2 * ring), (0, 0, 0, 0)); ImageDraw.Draw(frame).rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), 36, fill=YEL)
    frame.alpha_composite(im, (ring, ring)); frame = frame.rotate(rot, expand=True, resample=Image.BICUBIC)
    sh = Image.new('RGBA', base.size, (0, 0, 0, 0)); sh.paste((0, 0, 0, 170), (x0 - ring + 12, y0 - ring + 14), frame.split()[3]); base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
    base.alpha_composite(frame, (x0 - ring - (frame.width - im.width - 2 * ring) // 2, y0 - ring - (frame.height - im.height - 2 * ring) // 2))

def vertical():
    base = pop(FACE).convert('RGBA')
    ov = Image.new('RGBA', base.size, (0, 0, 0, 0)); g = ImageDraw.Draw(ov)
    for y in range(0, 560): g.line((0, y, 1080, y), fill=(0, 0, 0, int(150 * (1 - y / 560))))
    base.alpha_composite(ov)
    text(base, (540, 190), 'KENAPA DIA SELALU', 980, 150, WHITE); text(base, (540, 345), 'NGERUSAK FOTO KELAS?', 1000, 150, YEL)
    inset(base, POL.crop((120, 140, 1000, 760)), (600, 1090, 1010, 1380), rot=-5)
    banner(base, (540, 1745), 'ALASANNYA ADA DI ALBUM INI', 900, 74)
    base.convert('RGB').save(O / 'thumb_vertical.jpg', quality=92)
def landscape():
    W, H = 1280, 720; base = Image.new('RGBA', (W, H), (20, 14, 26, 255))
    f = pop(FACE).convert('RGBA'); s = H / f.height * 1.45; f = f.resize((int(f.width * s), int(f.height * s)), Image.LANCZOS)
    base.alpha_composite(f, (-int(f.width * 0.18), -int(f.height * 0.02)))
    ov = Image.new('RGBA', base.size, (0, 0, 0, 0)); g = ImageDraw.Draw(ov)
    for x in range(W): g.line((x, 0, x, H), fill=(10, 8, 16, int(200 * min(1, max(0, (x - 380) / 360)))))
    base.alpha_composite(ov)
    inset(base, POL.crop((120, 140, 1000, 760)), (770, 50, 1210, 360), rot=3)
    text(base, (880, 490), 'NGERUSAK FOTO?', 700, 100, YEL, 9); banner(base, (880, 625), 'LIHAT ALBUMNYA', 520, 54, -2)
    base.convert('RGB').save(O / 'thumb_16x9.jpg', quality=92)
vertical(); landscape(); print('thumbs ok')
