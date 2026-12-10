"""SFX orisinal untuk "Belum Monetisasi, Sudah Takut Kehilangan" (sintesis numpy): suasana teras sore, ketukan/gulir/kunci HP, akor kartu akhir.
Pakai (dari folder monet3d): py -3.12 monet_sfx.py"""
import json, wave
import numpy as np

SR = 48000
tl = json.load(open('web/timeline.json', encoding='utf-8'))
DUR = round(tl['duration'] * 30) / 30
N = int(DUR * SR) + SR
sfx = np.zeros(N, np.float32)
rng = np.random.default_rng(5)

def tt(d): return np.arange(int(d * SR)) / SR
def place(sig, t0, g=1.0):
    i = int(t0 * SR)
    if i < 0 or i >= N: return
    n = min(len(sig), N - i); sfx[i:i + n] += g * sig[:n]
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def lp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X /= 1 + (f / fc) ** 4; return np.fft.irfft(X, len(x)).astype(np.float32)
def hp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= (f / fc) ** 4 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def whoosh(d=0.35, f0=500, f1=3000):
    t = tt(d); n = noise(d) * np.sin(np.pi * t / d) ** 2
    return (lp(hp(n, f0), f1) * 0.9).astype(np.float32)
def thud(d=0.25, f=110):
    t = tt(d); return (np.sin(2 * np.pi * f * (1 - 0.4 * t / d) * t) * np.exp(-t / 0.07)).astype(np.float32)
def pop(f=900, d=0.12):
    t = tt(d); return (np.sin(2 * np.pi * f * (1 + 0.5 * t / d) * t) * np.exp(-t / 0.03)).astype(np.float32)
def beep(f=880, d=0.12):
    t = tt(d); return (np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.005) * np.exp(-t / 0.09)).astype(np.float32)
def shutter():
    a = hp(noise(0.03), 2500) * np.exp(-tt(0.03) / 0.008); b = hp(noise(0.05), 1500) * np.exp(-tt(0.05) / 0.015)
    out = np.zeros(int(0.2 * SR), np.float32); out[:len(a)] += a * 1.2; out[int(0.09 * SR):int(0.09 * SR) + len(b)] += b; return out
def rustle(d=0.45):
    t = tt(d); n = hp(noise(d), 1800) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) ** 2 * np.sin(np.pi * t / d); return (lp(n, 7000) * 0.5).astype(np.float32)
def chime(f, d=1.4):
    t = tt(d); return ((np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t)) * np.minimum(1, t / 0.004) * np.exp(-t / 0.5)).astype(np.float32)
def sting(d=0.9):
    t = tt(d); return ((np.sin(2 * np.pi * 220 * t) + np.sin(2 * np.pi * 233 * t)) * np.exp(-t / 0.35) * np.minimum(1, t / 0.02)).astype(np.float32)

shots = []
for s in tl['scenes']:
    sh = s['shots']
    for i, x in enumerate(sh):
        a = s['t0'] if i == 0 else x['t']; b = sh[i + 1]['t'] if i + 1 < len(sh) else s['t1']
        shots.append((s['name'], x['shot'], a, b))

def tap(): return (hp(noise(0.018), 2000) * np.exp(-tt(0.018) / 0.004)).astype(np.float32)
def lockclick():
    a = hp(noise(0.02), 1200) * np.exp(-tt(0.02) / 0.004); b = thud(0.08, 180) * 0.5; out = np.zeros(int(0.12 * SR), np.float32); out[:len(a)] += a; out[:len(b)] += b; return out
def bird(f0):
    d = 0.16; t = tt(d); f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 14 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.sin(np.pi * t / d) ** 2).astype(np.float32)

# suasana: angin halus sepanjang film + burung jauh sesekali (hanya scene sore), jangkrik pelan di senja
bed = lp(noise(N / SR), 500) * 0.06; sfx += bed[:N]
for s in tl['scenes']:
    t = s['t0'] + 0.8
    while t < s['t1'] - 0.5:
        if s['time'] == 'sore':
            for k in range(2 + int(rng.random() * 2)): place(bird(2600 + rng.random() * 900), t + k * 0.2, 0.05)
            t += 3.5 + rng.random() * 3
        else:
            cr = (np.sin(2 * np.pi * 4300 * tt(0.9)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 28 * tt(0.9)))) * np.sin(np.pi * tt(0.9) / 0.9)).astype(np.float32)
            place(cr, t, 0.018); t += 1.6 + rng.random() * 1.4

for name, shot, a, b in shots:
    if shot == 'insert:hp_feed':
        place(tap(), a + 0.7, 0.45); place(whoosh(0.5, 900, 5000), a + 0.8, 0.12); place(whoosh(0.5, 900, 5000), a + 3.6, 0.1)
    elif shot == 'insert:hp_channel':
        place(tap(), a + 0.15, 0.45)
    elif shot == 'insert:hp_kunci':
        place(lockclick(), a + 0.5, 0.6)

ec = next((e for s in tl['scenes'] for e in s.get('endcards', [])), None)
if ec:
    for f, d in ((440, 0), (523, 0.1), (659, 0.2)): place(chime(f, 2.4), ec['t0'] + 0.25 + d, 0.18)

sfx = np.clip(sfx, -1, 1)
with wave.open('sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((sfx[:int(DUR * SR)] * 32767).astype(np.int16).tobytes())
print('sfx OK', round(DUR, 1), 's')
