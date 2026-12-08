"""SFX orisinal untuk "Dia Selalu Ngerusak Foto Kelas" (sintesis numpy). Menulis sfx.wav (mono 48 kHz) sepanjang timeline.
Pakai (dari folder foto3d): py -3.12 foto_sfx.py"""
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

for name, shot, a, b in shots:
    if shot == 'insert:lensa':
        place(whoosh(0.3, 300, 2500), a + 0.02, 0.7); place(thud(0.22, 90), a + 0.26, 0.8)
    elif shot.startswith('insert:album'):
        place(rustle(), a - 0.05, 0.8)
        for k, dt in enumerate((0.05, 0.3, 0.55, 0.8) if shot == 'insert:album' else (0.0,)):
            place(pop(800 + 90 * k), a + dt, 0.5)
        if shot == 'insert:album_kosong':
            for k in range(6): place(pop(700 + 60 * k, 0.08), a + k * 0.07, 0.35)
    elif shot == 'insert:foto_bayangan':
        place(rustle(0.35), a - 0.05, 0.7); place(pop(700), a, 0.5); place(sting(), a + 0.95, 0.5)
    elif shot == 'insert:foto_hasil':
        place(pop(600), a, 0.5)
    if shot.startswith('insert') or name == 'Foto' and shot == 'wide':
        pass

# hitung mundur 3-2-1 + klik rana + flash
foto = next(s for s in tl['scenes'] if s['name'] == 'Foto')
i = next(k for k, l in enumerate(foto['lines']) if l.get('text', '').startswith('Senyum'))
ca, cb = foto['lines'][i]['t1'], foto['lines'][i + 1]['t0']
for k in range(3): place(beep(880 if k < 2 else 1175), ca + (cb - ca) * k / 3, 0.6)
place(shutter(), cb - 0.1, 1.0)
place(chime(784, 1.0), cb + 0.15, 0.25); place(chime(988, 1.2), cb + 0.3, 0.2)

# kartu akhir: akor lembut
ec = next((e for s in tl['scenes'] for e in s.get('endcards', [])), None)
if ec:
    for f, d in ((523, 0), (659, 0.08), (784, 0.16)): place(chime(f, 2.0), ec['t0'] + 0.2 + d, 0.25)

sfx = np.clip(sfx, -1, 1)
with wave.open('sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((sfx[:int(DUR * SR)] * 32767).astype(np.int16).tobytes())
print('sfx OK', round(DUR, 1), 's')
