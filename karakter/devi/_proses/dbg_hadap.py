import sys
sys.path.insert(0, r'C:\wamp64\www\animasi2d\karakter'); sys.path.insert(0, r'C:\wamp64\www\animasi2d\karakter\arum\_proses')
import numpy as np
import proses_duduk as pd
M = r'C:/wamp64/www/animasi2d/karakter/devi/_mentah/'
for f in ['duduk_kursi_34','duduk_sila_34','duduk_sila_samping','jongkok']:
    for i, fg in enumerate(pd.sheet_figs(M + f'devi_{f}.png', 3)):
        c = fg['img']; h, w = c.shape[:2]; top = int(np.where(c[..., 3] > 128)[0].min())
        r, g, b = [c[..., k].astype(int) for k in range(3)]
        loose = (r - b > 28) & (r + g + b > 300) & (c[..., 3] > 200); xs = np.where(loose[top:top + 24].any(0))[0]; nx = int(xs.mean())
        low = c[int(h * .55):, :, 3] > 128; cxl = np.where(low)[1].mean()
        xa = np.where((c[..., 3] > 128).any(0))[0]
        lum = (r + g + b) / 3; shoe = (lum < 55) & (c[..., 3] > 200); shoe[:int(h * .45)] = False
        sx = np.where(shoe)[1]
        print(f, i, 'w', w, 'nx', nx, 'cxl-nx', round(cxl - nx), 'ext', nx - xa.min(), xa.max() - nx, 'shoe', len(sx), round(sx.mean() - nx) if len(sx) else None)
