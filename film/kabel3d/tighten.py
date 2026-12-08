# Shrink every pause in the TTS narration (user asked: no pauses, faster read).
# usage: python tighten.py voice_raw.wav voice_tight.wav [keep_s=0.07] [thr_db=-38] [min_s=0.12]
import sys, wave, numpy as np
src, dst = sys.argv[1], sys.argv[2]
keep = float(sys.argv[3]) if len(sys.argv) > 3 else 0.07
thr = 10 ** ((float(sys.argv[4]) if len(sys.argv) > 4 else -38) / 20)
min_s = float(sys.argv[5]) if len(sys.argv) > 5 else 0.12
w = wave.open(src); sr = w.getframerate(); n = w.getnframes(); ch = w.getnchannels()
x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
if ch > 1: x = x.reshape(-1, ch).mean(1)
win = int(sr * 0.01); m = len(x) // win
rms = np.sqrt((x[:m * win].reshape(m, win) ** 2).mean(1))
quiet = rms < thr
segs, i = [], 0
while i < m:
    if quiet[i]:
        j = i
        while j < m and quiet[j]: j += 1
        if (j - i) * 0.01 >= min_s or i == 0 or j == m: segs.append((i * win, j * win))
        i = j
    else: i += 1
out, pos, half, fade = [], 0, int(sr * keep / 2), int(sr * 0.008)
for a, b in segs:
    lead = a == 0; tail = b >= m * win
    ka = a + (int(sr * 0.03) if lead else half)
    kb = b - (int(sr * 0.03) if tail else half)
    if lead: out.append(x[ka - int(sr * 0.03):ka] * 0); pos = b - int(sr * 0.03) if not tail else b; continue
    if kb <= ka: continue
    out.append(x[pos:ka]); pos = kb
out.append(x[pos:])
y = np.concatenate(out)
y[:fade] *= np.linspace(0, 1, fade); y[-fade:] *= np.linspace(1, 0, fade)
o = wave.open(dst, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr)
o.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); o.close()
print(f"{n / sr:.2f}s -> {len(y) / sr:.2f}s, {len(segs)} gaps shrunk")
