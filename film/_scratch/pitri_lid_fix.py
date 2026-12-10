"""Bangun kelopak HD Pitri dari kelopak Riska (alpha benar), digeser ke posisi matanya."""
from PIL import Image
import sys
K = "C:/wamp64/www/animasi2d/karakter"
dx, dy = int(sys.argv[1]), int(sys.argv[2])
r_lid = Image.open(f"{K}/riska/hd/x4/riska_kelopak.png").convert("RGBA")
new = Image.new("RGBA", r_lid.size, (0, 0, 0, 0)); new.paste(r_lid, (dx, dy))
new.save(f"{K}/pitri/hd/x4/pitri_kelopak.png")
h = Image.open(f"{K}/pitri/hd/x4/pitri_kepala_netral.png").convert("RGBA"); t = h.copy(); t.alpha_composite(new)
c = lambda im: im.crop((400, 740, 1200, 980)).convert("RGB")
sh = Image.new("RGB", (800, 500)); sh.paste(c(h), (0, 0)); sh.paste(c(t), (0, 250))
sh.save("C:/wamp64/www/animasi2d/film/copas3d/stills/pitri_lid_new.jpg"); print("ok")
