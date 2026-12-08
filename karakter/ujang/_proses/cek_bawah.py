import sys; sys.path.insert(0,r'C:\wamp64\www\animasi2d\karakter\arum\_proses')
import numpy as np
from PIL import Image
from kunci import key
for f in ['acuan','badan_A','lembar_kepala']:
    im=key(f'_mentah/ujang_{f}.png'); a=np.asarray(im)
    al=a[...,3]>128
    for y in [700,720,730,735,740,745,750,760,767]:
        xs=np.where(al[y])[0]; print(f,y,len(xs),(xs.min(),xs.max()) if len(xs) else None)
    raw=np.asarray(Image.open(f'_mentah/ujang_{f}.png').convert('RGB'))
    print('raw bottom row sample',raw[767,::300].tolist(), raw[750,::300].tolist())
