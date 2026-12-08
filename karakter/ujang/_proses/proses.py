# Proses aset UJANG dari _mentah (Google Flow, kunci hijau). Jalankan dari folder karakter\ujang:
#   py -3.12 _proses/proses.py            -> tulis ujang_*.png + character.json + _proses/prev_*.jpg
import sys,json,os; sys.path.insert(0,r'C:\wamp64\www\animasi2d\karakter\arum\_proses')
import numpy as np
from PIL import Image, ImageFilter
from kunci import key, runs
M='_mentah/'; P='_proses/'
FEET=1375; HAIR_TOP=75; CHAR_H=1300
# ---- ukuran sheet (hasil ukur): acuan rambut y=10..kaki; kepala sheet 283 px dagu; skala dari rasio kepala/tinggi
ACU_TOP=10; ACU_FEET=755
S=CHAR_H/(ACU_FEET-ACU_TOP)            # sheet badan -> kanvas
FB=S
HEAD_H_ACU=128.0; HEAD_H_SHEET=283.0   # rambut->dagu (acuan vs lembar kepala)
FH=S*HEAD_H_ACU/HEAD_H_SHEET           # lembar kepala -> kanvas
CHIN_CANVAS=HAIR_TOP+283*FH
EYES_N=((83,185),(166,183)); MOUTH_N=(126,242)   # relatif ke bbox sel kepala 0 (kiri x=12, atas y=8 pada lembar)
K_M=0.22; K_L=FH*83/476.5
JAW_SLOPE=0.95; JAW_HALF=58
def bbox(al):
    ys=np.where(al.any(1))[0]; xs=np.where(al.any(0))[0]; return xs[0],ys[0],xs[-1]+1,ys[-1]+1
def clip_bottom(im,row=757):
    a=np.asarray(im).copy(); a[row:,:,3]=0; return Image.fromarray(a,'RGBA')
# ---------- KEPALA ----------
H=key(M+'ujang_lembar_kepala.png')
rows=[(8,355),(405,737)]
cols=[[(12,257),(286,532),(562,807),(837,1083),(1112,1358)],[(15,259),(287,531),(565,808),(841,1084),(1113,1359)]]
names=['netral','senang','kaget','sinis','sedih','marah','bingung','mengantuk','sombong','malu']
k=0; chins=[]; info_h={}
os.makedirs(P+'kepala_asli',exist_ok=True)
for r,(y0,y1) in enumerate(rows):
    for (x0,x1) in cols[r]:
        cell=H.crop((x0-4,y0-4,x1+4,y1+4)); arr=np.asarray(cell).copy(); a=arr[...,3]>128
        bx0,by0,bx1,by1=bbox(a); arr=arr[by0:by1,bx0:bx1].copy(); w,h=arr.shape[1],arr.shape[0]
        rgb=arr[...,:3].astype(np.float32); lum=rgb.mean(2); op=arr[...,3]>128
        cx0=w/2.0; dark=(lum<95)&op
        zy0=265; zy1=min(h,306)
        sub=dark[zy0:zy1,int(cx0-14):int(cx0+15)]; ys=np.where(sub.any(1))[0]
        chin=zy0+ys.max() if len(ys) else 279
        chin=279 if names[k]=='sombong' else (chin if 276<=chin<=282 else 279)   # sombong = dagu terangkat; lainnya deteksi gagal -> 279
        cx=126.5                                   # pusat wajah relatif bbox (terukur pada 7 dari 10 sel)
        yy,xx=np.mgrid[:h,:w]
        # garis rahang: perkiraan parabola lalu dipertajam ke garis tepi gelap asli (garis rahang ikut dipertahankan)
        yj=np.zeros(w)
        for x in range(w):
            dx=min(abs(x-cx),58.0); est=int(round(chin-0.0148*dx*dx))
            lo=max(0,est-10); hi=min(h,est+11)
            col=np.where(dark[lo:hi,x])[0]
            yj[x]=lo+col.max() if (len(col) and abs(x-cx)<=58) else est
        yj=np.convolve(np.pad(yj,3,mode='edge'),np.ones(7)/7,mode='valid')
        keep=yy<=yj[None,:]+2.5
        al=arr[...,3].astype(np.float32)*keep
        al=np.asarray(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)),dtype=np.float32)
        arr[...,3]=np.where(keep,arr[...,3],al*0+np.minimum(al,arr[...,3])).astype(np.uint8)
        arr[...,3]=np.where(keep,arr[...,3],0)
        hd=Image.fromarray(arr,'RGBA'); hd.save(P+f'kepala_asli/{names[k]}.png')
        hd=hd.resize((max(1,round(w*FH)),max(1,round(h*FH))),Image.LANCZOS)
        can=Image.new('RGBA',(400,400),(0,0,0,0)); can.alpha_composite(hd,(round(200-cx*FH),HAIR_TOP))
        can.save(f'ujang_kepala_{names[k]}.png')
        info_h[names[k]]=dict(chin=int(chin),cx=float(cx),w=int(w),h=int(h)); chins.append(chin); k+=1
print('kepala',info_h)
# kulit kepala (netral): pipi bawah mata
nz=np.asarray(Image.open('ujang_kepala_netral.png').convert('RGBA'))
n=nz[225:245,185:215].reshape(-1,4); n=n[n[:,3]>200][:,:3]; skin_h=np.median(n,0); print('skin_h',skin_h)
n0=info_h['netral']
def to_canvas(xs,ys):   # koordinat relatif bbox sel netral -> kanvas kepala
    return (200+(xs-n0['cx'])*FH, HAIR_TOP+ys*FH)
# ---------- MULUT ----------
Mo=key(M+'ujang_lembar_mulut.png'); mcols=[(21,276),(291,546),(560,816),(830,1085),(1100,1355)]
mouth_cy=[]
for name,(x0,x1) in zip('aiueo',mcols):
    cell=Mo.crop((x0,264,x1,511)); c=np.asarray(cell).astype(np.float32); hh,ww=c.shape[:2]
    pa=np.concatenate([c[100:160,30:50,:3].reshape(-1,3),c[100:160,ww-50:ww-30,:3].reshape(-1,3)])
    skin_c=np.median(pa,0)
    diff=np.abs(c[...,:3]-skin_c).sum(2); inner=np.zeros(diff.shape,bool); inner[55:200,25:ww-25]=True
    mask=(diff>70)&inner&(c[...,3]>128)
    ys,xs=np.where(mask); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; mouth_cy.append(cy)
    m=Image.fromarray((mask*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(17))
    yy,xx=np.mgrid[:hh,:ww]; ell=(((xx-cx)/62)**2+((yy-cy)/28)**2<=1)
    base=np.maximum(np.asarray(m)>0,ell).astype(np.uint8)*255
    al_=Image.fromarray(base).filter(ImageFilter.GaussianBlur(6))
    rgb=(c[...,:3]*(skin_h/skin_c)).clip(0,255); rgb=np.where(mask[...,None],c[...,:3],rgb).astype(np.uint8)
    pad=np.pad(np.dstack([rgb,np.asarray(al_)]),((60,60),(100,100),(0,0)))
    p=Image.fromarray(pad,'RGBA').crop((int(cx+100-75),int(cy+60-40),int(cx+100+75),int(cy+60+40)))
    p=p.resize((round(p.size[0]*K_M),round(p.size[1]*K_M)),Image.LANCZOS)
    can=Image.new('RGBA',(120,80),(0,0,0,0)); can.alpha_composite(p,(60-p.size[0]//2,40-p.size[1]//2)); can.save(f'ujang_mulut_{name}.png')
mx,my=to_canvas(MOUTH_N[0]-0,MOUTH_N[1])   # MOUTH_N sudah relatif ke bbox sel netral
# ---------- KELOPAK ----------
L=key(M+'ujang_lembar_kelopak.png'); lc=[(309,590),(785,1067)]
kel=Image.new('RGBA',(400,400),(0,0,0,0)); ey=[to_canvas(*e) for e in EYES_N]
for (x0,x1),(ex,ey_) in zip(lc,ey):
    p=L.crop((x0-2,302-2,x1+2,461+2)); a=np.asarray(p).astype(np.float32)
    sk=a[(a[...,3]>200)&(a[...,0]>150)][:,:3]; skin_l=np.median(sk,0)
    near=(np.abs(a[...,:3]-skin_l).sum(2)<60)[...,None]
    a[...,:3]=np.where(near,(a[...,:3]*(skin_h/skin_l)).clip(0,255),a[...,:3])
    p=Image.fromarray(a.astype(np.uint8),'RGBA'); p=p.resize((round(p.size[0]*K_L),round(p.size[1]*K_L)),Image.LANCZOS)
    kel.alpha_composite(p,(round(ex-p.size[0]/2),round(ey_-p.size[1]/2)))
kel.save('ujang_kelopak.png')
# ---------- BADAN ----------
poses={'A':['diam','tunjuk','angkat'],'B':['lambai','pinggang','pelipis'],'C':['dagu','jempol','silang']}
bcols={'A':[(231,439),(521,796),(883,1244)],'B':[(182,440),(581,834),(952,1167)],'C':[(243,436),(535,796),(966,1160)]}
info={}; head_dx={}
for g in 'ABC':
    B=clip_bottom(key(M+f'ujang_badan_{g}.png')); arr=np.asarray(B)
    for pose,(x0,x1) in zip(poses[g],bcols[g]):
        sub=arr[:,max(0,x0-6):x1+6]; sa=sub[...,3]>128
        bx0,by0,bx1,by1=bbox(sa); crop=Image.fromarray(sub[by0:by1,bx0:bx1],'RGBA')
        row=sa[by1-45]; xs=np.where(row)[0]; cxs=(xs.min()+xs.max())/2-bx0
        win=sa[:,int(bx0+cxs)-70:int(bx0+cxs)+70].any(1); neck=int(np.where(win)[0][0]-by0)
        nr=np.where(sa[by0+neck+6,int(bx0+cxs)-70:int(bx0+cxs)+70])[0]; ncx=(nr.min()+nr.max())/2+int(bx0+cxs)-70-bx0
        im=crop.resize((round(crop.size[0]*FB),round(crop.size[1]*FB)),Image.LANCZOS)
        can=Image.new('RGBA',(800,1400),(0,0,0,0)); ox=round(400-cxs*FB); assert ox>=0 and ox+im.size[0]<=800,(pose,ox,im.size)
        can.alpha_composite(im,(ox,FEET-im.size[1])); can.save(f'ujang_badan_{pose}.png')
        ny=FEET-im.size[1]+neck*FB; nx=ox+ncx*FB
        info[pose]=dict(h=int(by1-by0),neck=neck,neck_y=round(ny,1),neck_x=round(nx,1),feet_cx=round(cxs,1)); head_dx[pose]=int(round(nx-400))
print(json.dumps(info,indent=0)); print('head_dx',head_dx,'chin_canvas',CHIN_CANVAS,'mouth',mx,my,'eyes',ey)
json.dump(info,open(P+'info_badan.json','w'),indent=1)
# ---------- character.json ----------
cj=json.load(open('../uki/character.json')); cj['name']='ujang'
cj['style']='japanese-anime cel-shade, ~6 kepala, dipakai di render 540p'
cj['source']='Google Flow, diproses dari _mentah (kunci hijau, potong grid, skala) oleh _proses/proses.py'
cj['body']['hair_top_y_when_headed']=HAIR_TOP; cj['body']['char_height_px']=CHAR_H; cj['body']['head_dx']=head_dx
cj['head']['chin_y']=int(round(CHIN_CANVAS))
cj['mouth']['center_on_head']=[int(round(mx)),int(round(my))]; cj['mouth']['paste_on_head_topleft']=[int(round(mx))-60,int(round(my))-40]
cj['blink']['eyes_on_head']=[[int(round(e[0])),int(round(e[1]))] for e in ey]
for kx in ['pose_families','pose_reference_catalog']: cj.pop(kx,None)
cj['note_3q']='ujang_badan_34.png / ujang_lembar_kepala34.png di _mentah belum diproses (3/4 belum dipakai engine)'
json.dump(cj,open('character.json','w'),indent=2,ensure_ascii=False)
