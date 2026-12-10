"""Thumbnail "Semua Copas Kode AI": vertikal 1080x1920 + 16:9 1280x720. Frame bersih (#noov): stills/thumb/f0420 (Uki bingung), f0010 (hasil 55), f1200 (kode)."""
import importlib.util, sys
from pathlib import Path
from PIL import Image
D = Path(__file__).resolve().parent
src = (D / "kabel_thumb.py").read_text(encoding="utf-8")
head = src[:src.index("def vertical")]
head = head.replace('[Image.open(T / f).convert("RGB") for f in ("f1937.jpg", "f1880.jpg", "f0345.jpg")]', '[Image.open(T / f).convert("RGB") for f in ("f0420.jpg", "f0010.jpg", "f1200.jpg")]')
ns = {"__file__": str(D / "kabel_thumb.py")}
exec(compile(head, "head", "exec"), ns)
pop, text, inset, shadowed = ns["pop"], ns["text"], ns["inset"], ns["shadowed"]
YEL, RED, WHITE, INK = ns["YEL"], ns["RED"], ns["WHITE"], ns["INK"]
FACE, TEST, BITE = ns["FACE"], ns["TEST"], ns["BITE"]
from PIL import ImageDraw
def vertical():
    b = pop(FACE).resize((1080, 1920)).convert("RGBA")
    g = Image.new("RGBA", b.size, (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for y in range(620): d.line((0, y, 1080, y), fill=(0, 0, 0, int(170 * (1 - y / 620))))
    b.alpha_composite(g)
    text(b, (540, 190), "COPAS KODE AI", 138, YEL, maxw=1000)
    text(b, (540, 345), "KOK SEMUA 55?!", 150, WHITE, sw=12, maxw=1000)
    tc = TEST.crop((60, 330, 1020, 1480))
    inset(b, tc, (450, 1060, 1030, 1660), -5)
    text(b, (740, 1755), "SALAHNYA DI MANA?", 80, RED, sw=9, maxw=560)
    b.convert("RGB").save(D / "out/thumb_vertical.jpg", quality=92)
def wide():
    b = Image.new("RGBA", (1280, 720), (30, 60, 110, 255))
    f = pop(FACE); f = f.crop((0, 230, 1080, 1230)).resize((778, 720))
    b.alpha_composite(f.convert("RGBA"), (502, 0))
    g = Image.new("RGBA", b.size, (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for x in range(760): d.line((x, 0, x, 720), fill=(10, 20, 45, int(235 * min(1, (760 - x) / 260))))
    b.alpha_composite(g)
    text(b, (330, 140), "COPAS KODE AI", 110, YEL, maxw=620)
    text(b, (330, 270), "KOK SEMUA 55?!", 118, WHITE, sw=10, maxw=620)
    inset(b, TEST.crop((60, 330, 1020, 1480)), (70, 320, 380, 640), -4)
    text(b, (330, 685), "SALAHNYA DI MANA?", 52, RED, sw=8, maxw=560)
    b.convert("RGB").save(D / "out/thumb_16x9.jpg", quality=92)
vertical(); wide(); print("ok")
