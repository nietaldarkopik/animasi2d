"""Kepala tanpa mulut bawaan (untuk dipakai saat bentuk mulut a/i/u/e/o ditempel), supaya mulut tidak dobel.
Mulut bawaan dihapus di zona elips sekitar center_on_head: piksel yang jauh lebih gelap/merah dari kulit -> inpaint (OpenCV TELEA).
Dipakai prep_chars.py; uji: py -3.12 nomouth.py  -> stills/nomouth_check.png
"""
import json
import numpy as np
import cv2
from PIL import Image

ZONE = dict(rx=46, ry=21, ryTop=24, dy=-1)  # dalam px kepala asli (canvas 400)


def nomouth(im, cx, cy, k=1.0, chin=None):
    """im: PIL RGBA kepala pada skala k (k=1 -> canvas asli). Mengembalikan PIL RGBA tanpa mulut bawaan.
    Deteksi = black-hat (fitur gelap yang lebih kecil dari kernel): garis/isi mulut tertangkap, blush & gradasi kulit tidak."""
    a = np.array(im.convert("RGBA")); rgb = a[..., :3]
    H, W = rgb.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    ey0 = cy + ZONE["dy"]; ry = min(ZONE["ry"], chin - 12 - ey0) if chin else ZONE["ry"]  # zona tak boleh menyentuh garis dagu
    ex, ey = cx * k, ey0 * k
    RY = np.where(yy < ey, ZONE["ryTop"] * k, ry * k)  # ke atas lebih tinggi (mulut sombong/miring letaknya lebih tinggi)
    zone = ((xx - ex) / (ZONE["rx"] * k)) ** 2 + ((yy - ey) / RY) ** 2 <= 1
    lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    kz = int(17 * k) | 1
    bh = cv2.morphologyEx(lum, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kz, kz)))
    mask = ((bh > 9) & zone & (a[..., 3] > 0)).astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(7 * k) | 1, int(7 * k) | 1)))
    cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    inner = (((xx - ex) / (ZONE["rx"] * k * 0.6)) ** 2 + ((yy - ey) / (RY * 0.75)) ** 2 <= 1).astype(np.uint8)
    keep = np.zeros_like(mask)
    for c in cs:  # hanya komponen yang menyentuh pusat mulut (garis rahang/rambut di tepi zona dibiarkan)
        one = np.zeros_like(mask); cv2.drawContours(one, [c], -1, 255, -1)
        if (one & (inner * 255)).any(): keep |= one
    mask = keep  # kontur terisi = lidah/rongga ikut terhapus
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(5 * k) | 1, int(5 * k) | 1)))
    opaque = cv2.erode((a[..., 3] == 255).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(9 * k) | 1, int(9 * k) | 1)))
    mask &= (zone & (opaque > 0)).astype(np.uint8) * 255  # jangan sentuh tepi rahang yang semi-transparan
    bgr = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2BGR)
    skin = np.median(bgr[(opaque > 0) & zone & (mask == 0)], axis=0) if ((opaque > 0) & zone & (mask == 0)).any() else np.array([180, 200, 240])
    bgr[a[..., 3] < 255] = skin.astype(np.uint8)  # sumber inpaint tidak boleh piksel transparan (hitam)
    out = cv2.inpaint(bgr, mask, max(3, int(4 * k)), cv2.INPAINT_TELEA)
    m = mask > 0
    a[..., :3][m] = cv2.cvtColor(out, cv2.COLOR_BGR2RGB)[m]
    return Image.fromarray(a, "RGBA"), int((mask > 0).sum())


if __name__ == "__main__":
    from pathlib import Path
    KAR = Path(__file__).resolve().parent.parent.parent / "karakter"
    tiles = []
    for ch in ["uki", "riska", "seni", "arum"]:
        c = json.load(open(KAR / ch / "character.json", encoding="utf-8")); m = c["mouth"]; cx, cy = m["center_on_head"]; tl = m["paste_on_head_topleft"]
        for e in c["head"]["expressions"]:
            h = Image.open(KAR / ch / f"{ch}_kepala_{e}.png").convert("RGBA"); nm, n = nomouth(h, cx, cy, chin=c["head"].get("chin_y"))
            for im, s in ((h, None), (nm, None), (nm, "a"), (nm, "o")):
                t = Image.new("RGBA", h.size, "white"); t.alpha_composite(im)
                if s: t.alpha_composite(Image.open(KAR / ch / f"{ch}_mulut_{s}.png").convert("RGBA"), tuple(tl))
                tiles.append(t.crop((cx - 70, cy - 45, cx + 70, cy + 30)).resize((280, 150)))
    cols = 8; s = Image.new("RGB", (280 * cols, 150 * ((len(tiles) + cols - 1) // cols)), "gray")
    for i, t in enumerate(tiles): s.paste(t, ((i % cols) * 280, (i // cols) * 150))
    s.save(Path(__file__).resolve().parent / "stills/nomouth_check.png"); print(s.size)
