"""Musik + SFX orisinal untuk "Semua Copas Kode AI" (sintesis numpy, aman hak cipta). py -3.12 copas_audio.py
Groove ceria (marimba + bass + drum ringan); drum berhenti dan pad tegang saat hasil 55 vs 75 tidak cocok;
kembali cerah saat kode diperbaiki; SFX: ketikan saat print ditulis, pop di callout, buzz error, ding saat 75.0.
"""
import json, wave
import numpy as np

SR = 48000
tl = json.load(open('web/timeline.json', encoding='utf-8'))
DUR = round(tl['duration'] * 30) / 30
N = int(DUR * SR) + SR
music = np.zeros(N, np.float32); sfx = np.zeros(N, np.float32)
rng = np.random.default_rng(11)
midi = lambda m: 440 * 2 ** ((m - 69) / 12)

def place(buf, sig, t0, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf) or i + len(sig) <= 0: return
    a = max(0, -i); n = min(len(sig) - a, len(buf) - i - a)
    buf[i + a:i + a + n] += g * sig[a:a + n]
def tt(d): return np.arange(int(d * SR)) / SR
def env(d, a=0.004, r=0.2): t = tt(d); return np.minimum(1, t / a) * np.exp(-t / r)
def lp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X /= 1 + (f / fc) ** 4; return np.fft.irfft(X, len(x)).astype(np.float32)
def hp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= (f / fc) ** 4 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)

# ---------- instrumen ----------
def marimba(m, d=0.45): t = tt(d); f = midi(m); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.03)) * env(d, 0.002, 0.16)
def pluck(m, d=0.3): t = tt(d); f = midi(m); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t)) * env(d, 0.003, 0.12)
def bell(m, d=0.9): t = tt(d); f = midi(m); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.2)) * env(d, 0.002, 0.35)
def kick(): t = tt(0.22); return np.sin(2 * np.pi * (50 + 90 * np.exp(-t / 0.03)) * t) * env(0.22, 0.001, 0.08)
def hat(): return hp(noise(0.05), 7000) * env(0.05, 0.001, 0.015)
def clap(): return lp(hp(noise(0.12), 900), 5000) * env(0.12, 0.001, 0.04)
def pad(ms, d, cut=1200):
    t = tt(d); x = sum(np.sin(2 * np.pi * midi(m) * t * (1 + 0.003 * k)) for m in ms for k in (-1, 1)) / (2 * len(ms))
    e = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8); return lp((x * e).astype(np.float32), cut)

PROG = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62])]  # C Am F G
MEL = [[72, 76, 79, 76], [76, 72, 69, 72], [77, 76, 72, 69], [71, 74, 79, 74]]
def groove(a, b, bpm=112, g=1.0, drums=True, bright=False):
    beat = 60 / bpm; t = a; i = 0
    while t < b - 0.05:
        bass, tri = PROG[(i // 8) % 4]; step = i % 8
        place(music, marimba(tri[step % 3] + (12 if step % 4 == 3 else 0), 0.4), t, 0.32 * g)
        if step % 2 == 0: place(music, pluck(bass - 12 + (7 if step == 4 else 0), 0.35), t, 0.55 * g)
        if bright and step in (0, 3, 6): place(music, bell(MEL[(i // 8) % 4][(step // 2) % 4] + 12, 0.7), t, 0.12 * g)
        if drums:
            if step % 4 == 0: place(music, kick(), t, 0.5 * g)
            if step % 4 == 2: place(music, clap(), t, 0.18 * g)
            place(music, hat(), t, 0.12 * g)
        t += beat / 2; i += 1


lines = [l for s in tl['scenes'] for l in s['lines']]
shots = []
for s in tl['scenes']:
    for i, x in enumerate(s['shots']):
        aa = s['t0'] if i == 0 else x['t']; bb = s['shots'][i + 1]['t'] if i + 1 < len(s['shots']) else s['t1']; shots.append((x['shot'], aa, bb))
def line(p): return next(l for l in lines if l['text'].startswith(p))
def wt(l, p): return next(w[1] for w in l['words'] if w[0].lower().startswith(p))
t_nah = line('Nah.')['t0']; t_cek = line('Cek sendiri')['t0']; t_err = line('Udah.')['t0']
t_ind = line('Indeks mulai'); t_fix = wt(t_ind, 'ganti'); t_print = wt(line('Cek sendiri'), 'taruh')
groove(0.0, t_nah - 0.1, g=1.0)
place(music, pad([45, 52, 57], t_cek + 1.0 - t_nah, 700), t_nah, 0.3)
for k, m in enumerate([58, 57, 56]):
    d = 0.3; t = tt(d); f = midi(m); x = np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * f * t); x = lp(x.astype(np.float32), 1100) * env(d, 0.02, 0.25)
    place(music, x, t_err + k * 0.28, 0.35)
groove(t_cek + 0.9, t_ind['t0'], g=0.8, drums=False)
groove(t_fix - 0.1, DUR - 1.6, g=1.0, bright=True)
for k, m in enumerate([60, 64, 67, 72]): place(music, bell(m, 1.8), DUR - 1.6 + k * 0.08, 0.22)
fade = np.minimum(1, np.maximum(0, (DUR - np.arange(N) / SR) / 0.5)); music *= fade.astype(np.float32)

# ---------- SFX ----------
def whoosh(d=0.28): x = noise(d); return lp(hp(x, 600), 3000) * np.sin(np.pi * tt(d) / d) ** 2
def rip(d=1.1): x = hp(noise(d), 1500) * (0.5 + 0.5 * (rng.random(int(d * SR)) > 0.7)); return x * np.minimum(1, tt(d) / 0.05) * np.minimum(1, (d - tt(d)) / 0.1)
def snip(): t = tt(0.07); return (hp(noise(0.07), 3000) + np.sin(2 * np.pi * 2400 * t)) * env(0.07, 0.001, 0.02)
def click(): t = tt(0.05); return (np.sin(2 * np.pi * 1800 * t) + hp(noise(0.05), 2000)) * env(0.05, 0.0005, 0.012)
def crunch(): return lp(hp(noise(0.25), 300), 4000) * env(0.25, 0.001, 0.06) + np.pad(click(), (0, int(0.25 * SR) - len(click())))
def beep(f=2200, d=0.06): t = tt(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.006)
def buzz(d=0.45): t = tt(d); return lp((np.sign(np.sin(2 * np.pi * 110 * t)) * 0.6).astype(np.float32), 1600) * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.05)
def ding(): return bell(88, 1.0) + 0.6 * bell(84, 1.0)
def pop(): t = tt(0.08); return np.sin(2 * np.pi * (500 + 900 * t / 0.08) * t) * env(0.08, 0.001, 0.03)
def key(): return lp(click(), 5000)

for k, aa, bb in shots[1:]:
    if k.startswith('insert'): place(sfx, whoosh(), aa - 0.12, 0.35)
place(sfx, buzz(0.3), 0.15, 0.25)
for i in range(18): place(sfx, key(), t_print + i / 16, 0.5)
place(sfx, click(), t_fix + 0.3, 0.8); place(sfx, ding(), t_fix + 1.1, 0.4)
place(sfx, buzz(0.35), t_err - 0.05, 0.3)
for l in lines:
    if l.get('callout'): place(sfx, pop(), l['t0'] - 0.1, 0.5)

def save(path, x):
    x = x[:int(DUR * SR)]; x = x / max(1e-9, np.abs(x).max()) * 0.9
    with wave.open(path, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
save('music.wav', music); save('sfx.wav', sfx)
print('music+sfx', DUR, 's')
