# Ukur sel pada lembar mentah ujang. Jalankan dari karakter\ujang
import sys,os; sys.path.insert(0,r'C:\wamp64\www\animasi2d\karakter\arum\_proses')
import numpy as np
from PIL import Image, ImageDraw
from kunci import key, runs
M='_mentah/'
SC=os.environ['TMPDIR'] if 'TMPDIR' in os.environ else '.'
def ruler(im,box,scale,name):
    c=im.convert('RGB').crop(box).resize(((box[2]-box[0])*scale,(box[3]-box[1])*scale),Image.LANCZOS)
    dr=ImageDraw.Draw(c)
    for y in range(box[1]-box[1]%20+20,box[3],20):
        dr.line((0,(y-box[1])*scale,c.size[0],(y-box[1])*scale),fill=(255,0,255),width=1); dr.text((2,(y-box[1])*scale+1),str(y),fill=(0,0,255))
    for x in range(box[0]-box[0]%20+20,box[2],20):
        dr.line(((x-box[0])*scale,0,(x-box[0])*scale,c.size[1]),fill=(255,0,255),width=1); dr.text(((x-box[0])*scale+1,2),str(x),fill=(0,0,255))
    c.save(os.path.join(SC,name)); print(os.path.join(SC,name))
if __name__=='__main__':
    for f in ['lembar_kepala','acuan','badan_A','badan_B','badan_C','lembar_mulut','lembar_kelopak']:
        im=key(M+f'ujang_{f}.png'); a=np.asarray(im)[...,3]>128
        rows=runs(a.any(1)); print(f,rows)
        for y0,y1 in rows: print('   cols',runs(a[y0:y1].any(0),minlen=6,gap=6))
    A=key(M+'ujang_acuan.png'); H=key(M+'ujang_lembar_kepala.png')
    ruler(A,(250,0,450,160),5,'acuan_head.png')
    ruler(H,(0,0,280,370),3,'cell0.png')
