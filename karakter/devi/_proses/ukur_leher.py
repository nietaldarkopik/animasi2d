import sys, json
sys.path.insert(0, r'C:\wamp64\www\animasi2d\karakter'); sys.path.insert(0, r'C:\wamp64\www\animasi2d\karakter\arum\_proses')
import numpy as np
from PIL import Image
import proses_duduk as pd
from kunci import key
M = r'C:/wamp64/www/animasi2d/karakter/devi/_mentah/'


def neck_w(c):
    r, g, b = [c[..., i].astype(int) for i in range(3)]
    loose = (r - b > 28) & (r + g + b > 300) & (c[..., 3] > 200)
    top = int(np.where(c[..., 3] > 128)[0].min())
    out = []
    for off in (8, 14, 20, 28):
        row = loose[top + off]; xs = np.where(row)[0]
        out.append(int(xs.max() - xs.min() + 1) if len(xs) else 0)
    return out


def sh_w(c):  # lebar siluet 60 px di bawah leher
    top = int(np.where(c[..., 3] > 128)[0].min()); return int((c[top + 60, :, 3] > 128).sum())


for f in ['badan_A', 'badan_B', 'badan_C', 'duduk_kursi_depan', 'duduk_kursi_34', 'duduk_kursi_samping', 'duduk_sila_depan', 'duduk_sila_34', 'duduk_sila_samping', 'jongkok']:
    figs = pd.sheet_figs(M + f'devi_{f}.png', 3)
    print(f, [(neck_w(x['img']), x['img'].shape[0]) for x in figs])
