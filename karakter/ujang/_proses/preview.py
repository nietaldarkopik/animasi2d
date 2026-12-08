import json
from PIL import Image
cj=json.load(open('character.json'))
dx=cj['body']['head_dx']; poses=list(dx)
BG=(110,150,170,255)
def comp(pose,expr='netral',mouth=None,blink=False):
    b=Image.open(f'ujang_badan_{pose}.png').convert('RGBA')
    h=Image.open(f'ujang_kepala_{expr}.png').convert('RGBA')
    can=Image.new('RGBA',(800,1400),BG); can.alpha_composite(b)
    hc=Image.new('RGBA',(400,400),(0,0,0,0)); hc.alpha_composite(h)
    if mouth:
        m=Image.open(f'ujang_mulut_{mouth}.png').convert('RGBA'); tl=cj['mouth']['paste_on_head_topleft']; hc.alpha_composite(m,tuple(tl))
    if blink: hc.alpha_composite(Image.open('ujang_kelopak.png').convert('RGBA'))
    can.alpha_composite(hc,(200+dx[pose],0)); return can
# 9 pose
sheet=Image.new('RGB',(800*5,1400*2),BG[:3])
for i,p in enumerate(poses): sheet.paste(comp(p).convert('RGB'),((i%5)*800,(i//5)*1400))
sheet.resize((1500,1050)).save('_proses/prev_all.jpg',quality=90)
sheet.crop((0,0,2400,1400)).resize((1440,840)).save('_proses/prev_all_big.jpg',quality=90)
# kepala 10 ekspresi (crop atas)
ex=['netral','senang','kaget','sinis','sedih','marah','bingung','mengantuk','sombong','malu']
hs=Image.new('RGB',(400*5,400*2),BG[:3])
for i,e in enumerate(ex):
    c=Image.new('RGBA',(400,400),BG); c.alpha_composite(Image.open(f'ujang_kepala_{e}.png').convert('RGBA')); hs.paste(c.convert('RGB'),((i%5)*400,(i//5)*400))
hs.resize((1500,600)).save('_proses/prev_heads.jpg',quality=90)
# mulut + kedip pada kepala netral/senang (crop wajah)
fs=Image.new('RGB',(7*300,300),BG[:3])
for i,(e,m,bl) in enumerate([('netral',None,False),('netral','a',False),('netral','i',False),('netral','u',False),('netral','e',False),('netral','o',False),('netral',None,True)]):
    c=Image.new('RGBA',(400,400),BG)
    c.alpha_composite(Image.open(f'ujang_kepala_{e}.png').convert('RGBA'))
    if m: c.alpha_composite(Image.open(f'ujang_mulut_{m}.png').convert('RGBA'),tuple(cj['mouth']['paste_on_head_topleft']))
    if bl: c.alpha_composite(Image.open('ujang_kelopak.png').convert('RGBA'))
    fs.paste(c.crop((50,50,350,350)).convert('RGB'),(i*300,0))
fs.save('_proses/prev_mulut.jpg',quality=90)
print('ok')
