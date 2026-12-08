import sys
sys.path.insert(0, r'C:\wamp64\www\animasi2d\karakter'); sys.path.insert(0, r'C:\wamp64\www\animasi2d\karakter\arum\_proses')
import numpy as np
import proses_karakter as pk
from kunci import key
M = 'C:/wamp64/www/animasi2d/karakter/devi/_mentah/'


def fig_cells(f, n=3, gap=40):
    a = np.asarray(key(M + f'devi_{f}.png')).copy(); al = a[..., 3] > 128
    al[:, int(al.shape[1] * .93):] = False; al[int(al.shape[0] * .985):, :] = False
    cs = pk.runs(al.any(0), minlen=20, gap=gap)
    return a, al, cs


def metrics(f, gap):
    a, al, cs = fig_cells(f, gap=gap)
    print(f, 'spans', cs)
    for (x0, x1) in cs:
        sub = al[:, x0:x1]; bx0, by0, bx1, by1 = pk.bbox(sub)
        rgb = a[..., :3].astype(int)
        skin = (rgb[..., 0] - rgb[..., 2] > 40) & (rgb.sum(2) > 400) & al
        # leher: baris atas, lebar kulit 8..30 px di bawah puncak
        rows = [(y, int(skin[y, x0:x1].sum())) for y in range(by0 + 4, by0 + 30, 6)]
        sw = [int(sub[by0 + 70 + k].sum()) for k in (0, 10)]
        print('  cell', x0, x1, 'top', by0, 'bot', by1, 'h', by1 - by0, 'neckw', rows[:3], 'row+70 width', sw)


metrics('badan_A', 40)
for f in ['duduk_kursi_depan', 'duduk_kursi_34', 'duduk_sila_depan', 'duduk_sila_34', 'duduk_sila_samping', 'jongkok']:
    metrics(f, 10)
