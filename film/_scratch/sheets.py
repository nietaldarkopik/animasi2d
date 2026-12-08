import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
fs = sorted(glob.glob(d + '/f*.jpg'))
per = 6
for si in range(0, len(fs), per):
    grp = fs[si:si + per]
    sheet = Image.new('RGB', (540 * 3, 960 * 2), (20, 20, 20))
    for i, p in enumerate(grp):
        im = Image.open(p).convert('RGB').resize((540, 960), Image.LANCZOS)
        ImageDraw.Draw(im).text((10, 10), os.path.basename(p), fill=(255, 255, 0))
        sheet.paste(im, ((i % 3) * 540, (i // 3) * 960))
    sheet.save(f'{out}_{si // per + 1}.jpg', quality=88)
print(len(fs), 'frames ->', (len(fs) + per - 1) // per, 'sheets')
