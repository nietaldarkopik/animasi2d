import sys, os
sys.path.insert(0, r'C:\wamp64\www\animasi2d\karakter')
import numpy as np
from PIL import Image
import proses_karakter as pk
from kunci import key

nama = sys.argv[1] if len(sys.argv) > 1 else 'devi'
M = f'C:/wamp64/www/animasi2d/karakter/{nama}/_mentah/'


def cells(path, n, minlen=20, gap=40):
    a = np.asarray(key(path))
    al = a[..., 3] > 128
    al[:, int(al.shape[1] * 0.93):] = False
    al[int(al.shape[0] * 0.985):, :] = False
    cs = pk.split_n(pk.runs(al.any(0), minlen=minlen, gap=gap), n)
    out = []
    for (x0, x1) in cs:
        sub = al[:, x0:x1]; bx0, by0, bx1, by1 = pk.bbox(sub)
        # leher: lebar kulit di baris teratas
        rgb = a[by0:by0 + 40, x0 + bx0:x0 + bx1, :3].astype(int)
        out.append(dict(x0=x0 + bx0, x1=x0 + bx1, y0=by0, y1=by1, w=bx1 - bx0, h=by1 - by0))
    return out


for f, n in [('badan_A', 3), ('duduk_kursi_depan', 3), ('duduk_kursi_34', 3), ('duduk_sila_depan', 3), ('duduk_sila_34', 3), ('duduk_sila_samping', 3), ('jongkok', 3)]:
    for i, c in enumerate(cells(M + f'{nama}_{f}.png', n)):
        print(f, i, c)
