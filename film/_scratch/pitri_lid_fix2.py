"""Kelopak HD Pitri dari kelopak Riska: tiap mata diskalakan ke ukuran mata Pitri (lebih besar), digeser ke posisinya."""
from PIL import Image
import sys
K = "C:/wamp64/www/animasi2d/karakter"
sx, sy, dx, dy = [float(v) for v in sys.argv[1:5]]
r = Image.open(f"{K}/riska/hd/x4/riska_kelopak.png").convert("RGBA")
W, H = r.size; mid = (r.getbbox()[0] + r.getbbox()[2]) // 2
out = Image.new("RGBA", r.size, (0, 0, 0, 0))
for x0, x1 in ((0, mid), (mid, W)):
    half = r.crop((x0, 0, x1, H)); bb = half.getbbox(); piece = half.crop(bb)
    nw, nh = round(piece.width * sx), round(piece.height * sy)
    piece = piece.resize((nw, nh), Image.LANCZOS)
    cx, cy = x0 + (bb[0] + bb[2]) / 2 + dx, (bb[1] + bb[3]) / 2 + dy
    out.alpha_composite(piece, (round(cx - nw / 2), round(cy - nh / 2)))
import numpy as np
a = np.array(out); m = (a[..., :3].min(2) > 225) & (a[..., 3] > 0); a[m, 3] = 0; out = Image.fromarray(a)
out.save(f"{K}/pitri/hd/x4/pitri_kelopak.png")
h = Image.open(f"{K}/pitri/hd/x4/pitri_kepala_netral.png").convert("RGBA"); t = h.copy(); t.alpha_composite(out)
c = lambda im: im.crop((400, 740, 1200, 980)).convert("RGB")
sh = Image.new("RGB", (800, 500)); sh.paste(c(h), (0, 0)); sh.paste(c(t), (0, 250))
sh.save("C:/wamp64/www/animasi2d/film/copas3d/stills/pitri_lid_new.jpg"); print(out.getbbox())
