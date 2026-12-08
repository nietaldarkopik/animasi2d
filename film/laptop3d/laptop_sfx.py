"""SFX orisinal untuk "Laptop Pertama Uki" (sintesis numpy). Menulis sfx.wav (mono 48 kHz) sepanjang timeline.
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

def engsel(d=0.16):  # klik engsel laptop terbuka
    t = tt(d); return ((np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.012)) + 0.6 * hp(noise(d), 3000) * np.exp(-t / 0.02)).astype(np.float32)
def startup(d=1.6):  # nada boot lembut naik
    out = np.zeros(int(d * SR), np.float32)
    for k, f in enumerate((392, 523, 659, 784)):
        c = chime(f, 1.2); i = int(k * 0.16 * SR); n = min(len(c), len(out) - i); out[i:i + n] += c[:n] * 0.5
    return out
def motor_lewat(d=2.6):  # motor orang lain lewat jauh: dengung rendah, nada naik lalu turun (Doppler sederhana)
    t = tt(d); env = np.sin(np.pi * t / d) ** 2; f = 70 + 28 * np.sin(np.pi * t / d)
    base = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(6 * np.pi * np.cumsum(f) / SR)
    return (lp(base.astype(np.float32) + 0.6 * noise(d), 900) * env * 0.5).astype(np.float32)
def angin(d):
    t = tt(d); return (lp(noise(d), 500) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t)) * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5)).astype(np.float32)

sc = {s['name']: s for s in tl['scenes']}
# pergantian adegan: whoosh lembut (kecuali awal video, supaya loop bersih)
for s in tl['scenes'][1:]: place(whoosh(0.35, 250, 1800), s['t0'] - 0.1, 0.45)
# Gerbang: dengung ramai halaman sekolah sangat pelan
g = sc['Gerbang']; place(angin(g['t1'] - g['t0']), g['t0'], 0.25)
# Teras: angin sore + motor orang lain lewat saat kamera menyorot bekas parkir
te = sc['Teras']; place(angin(te['t1'] - te['t0']), te['t0'], 0.5)
place(motor_lewat(), te['t0'] + 0.3, 0.55)
# Malam: laptop dibuka (klik engsel) lalu nada boot
ma = sc['Malam']; l = next(x for x in ma['lines'] if x.get('text', '').startswith('Sudah. Buka'))
place(engsel(), l['t1'] + 0.12, 0.9); place(startup(), l['t1'] + 0.3, 0.45)

sfx = np.clip(sfx, -1, 1)
with wave.open('sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((sfx * 32767).astype(np.int16).tobytes())
print('sfx.wav', len(sfx) / SR, 's')
