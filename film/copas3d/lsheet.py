import sys,os
from PIL import Image,ImageDraw,ImageFont
d,out=sys.argv[1],sys.argv[2]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 6
fs=sorted(x for x in os.listdir(d) if x.endswith('.jpg'))
w,h=270,480; rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(cols*w,rows*h)); D=ImageDraw.Draw(S)
try: F=ImageFont.truetype('arial.ttf',28)
except: F=None
for i,f in enumerate(fs):
    im=Image.open(os.path.join(d,f)).resize((w,h)); S.paste(im,((i%cols)*w,(i//cols)*h))
    D.rectangle([(i%cols)*w,(i//cols)*h,(i%cols)*w+90,(i//cols)*h+34],fill='black'); D.text(((i%cols)*w+4,(i//cols)*h+2),f[1:5],fill='yellow',font=F)
S.save(out,quality=85); print(out,len(fs))
