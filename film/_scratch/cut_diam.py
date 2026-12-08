import sys, wave
sys.path.insert(0, 'C:/wamp64/www/animasi2d/film')
import split_tts as s, numpy as np
from pathlib import Path
d = Path('C:/wamp64/www/animasi2d/film/out/yang-cuma-diam/tts')
counts = {'seni':[2,1,2,3,3,3,1,1], 'arum':[2,2,2,2], 'uki':[2,2,1,2,2,2,1,2,3,2,1]}
for who, cnt in counts.items():
    lines = [x.strip() for x in (d/f'{who}.txt').read_text(encoding='utf-8').split('\n\n') if x.strip()]
    a = s.load(d/f'{who}.wav'); r = s.regions(a)
    assert len(lines)==len(cnt) and sum(cnt)==len(r), (who, len(lines), sum(cnt), len(r))
    k = 0
    for idx, (c, t) in enumerate(zip(cnt, lines)):
        st, en = r[k][0], r[k+c-1][1]; k += c
        s0, e0 = max(0, int((st-0.05)*s.SR)), min(len(a), int((en+0.08)*s.SR))
        seg = a[s0:e0].copy(); f = int(0.01*s.SR); seg[:f] *= np.linspace(0,1,f); seg[-f:] *= np.linspace(1,0,f)
        with wave.open(str(d/f'{who}_{idx:02d}.wav'), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(s.SR); w.writeframes((seg*32767).astype(np.int16).tobytes())
        print(who, idx, round(en-st,2), t)
