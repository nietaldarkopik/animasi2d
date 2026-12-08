import sys, wave, json
sys.path.insert(0, 'C:/wamp64/www/animasi2d/film')
import split_tts as s, numpy as np
from pathlib import Path
d = Path('C:/wamp64/www/animasi2d/film/out/foto-kelas/tts')
G = {  # region index ranges (inclusive) per line
 'riska': [(0,1),(2,2),(3,3),(4,5),(6,6),(7,8),(9,9),(10,10),(11,11)],
 'arum':  [(0,0),(1,2),(3,3),(4,6),(7,8),(9,10),(11,11),(13,13)],
}
for who, groups in G.items():
    lines = [x.strip() for x in (d/f'{who}.txt').read_text(encoding='utf-8').split('\n\n') if x.strip()]
    assert len(lines) == len(groups), (who, len(lines), len(groups))
    a = s.load(d/f'{who}.wav'); r = s.regions(a)
    for idx, ((i, j), t) in enumerate(zip(groups, lines)):
        st, en = r[i][0], r[j][1]
        s0, e0 = max(0, int((st-0.05)*s.SR)), min(len(a), int((en+0.08)*s.SR))
        seg = a[s0:e0].copy(); f = int(0.01*s.SR); seg[:f] *= np.linspace(0,1,f); seg[-f:] *= np.linspace(1,0,f)
        with wave.open(str(d/f'{who}_{idx:02d}.wav'), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(s.SR); w.writeframes((seg*32767).astype(np.int16).tobytes())
        print(who, idx, round(en-st, 2), t)
