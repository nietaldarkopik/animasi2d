"""Music bed + SFX for Seblak Bu Eha."""
import numpy as np, subprocess, wave

SR = 48000
DUR = 2551 / 30
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.wav", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy()
    out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out

def env(n, a=0.005, r=0.2, sus=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e

def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y

def lp_fast(x, cutoff):
    # FFT brick-ish low-pass (fast, fine for beds)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
music = np.zeros(N, np.float32)
def pluck(f, dur=0.35, bright=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)
def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)
def kick():
    n = int(0.3 * SR); t = np.arange(n) / SR; f = 50 + 80 * np.exp(-t * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10)).astype(np.float32)
def hat():
    n = int(0.06 * SR); t = np.arange(n) / SR
    return hp_fast((rng.standard_normal(n) * np.exp(-t * 70)).astype(np.float32), 6000)
def snap_():
    n = int(0.15 * SR); t = np.arange(n) / SR
    return hp_fast((rng.standard_normal(n) * np.exp(-t * 35)).astype(np.float32), 1200) * 0.6
def marimba(f, dur=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    return ((np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * np.exp(-t * 7) * np.minimum(1, t / 0.002)).astype(np.float32)
def pad(fs, dur, att=0.8, rel=1.0, cut=1400):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        for det in (-0.004, 0.0, 0.0045):
            ph = 2 * np.pi * f * (1 + det) * t
            s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.6 for k in range(6))
    e = np.minimum(1, t / att) * np.minimum(1, (dur - t) / rel).clip(0)
    return lp_fast((s * e).astype(np.float32), cut) / (3 * len(fs))

F = lambda f: f / 30
def groove(a, b, prog, bpm, g=1.0, hook=None, snare=True):
    bt = 60 / bpm; tt = a; bar = 0
    while tt < b - 0.2:
        ch = prog[bar % len(prog)]
        place(music, pad([midi(m + 12) for m in ch], min(bt * 4 + 0.5, b - tt + 0.3)), tt, 0.28 * g)
        for k in range(4):
            tb = tt + k * bt
            if tb >= b - 0.1: break
            place(music, pluck(midi(ch[0] - 12 + (7 if k == 2 else 0)), 0.42, 0.35), tb, 0.45 * g)
            if snare:
                if k in (0, 2): place(music, kick(), tb, 0.4 * g)
                if k in (1, 3): place(music, snap_(), tb, 0.3 * g)
            place(music, hat(), tb + bt / 2, 0.15 * g)
        if hook:
            for j, m in enumerate(hook[bar % len(hook)]):
                if m and tt + j * bt / 2 < b - 0.1: place(music, marimba(midi(m)), tt + j * bt / 2, 0.22 * g)
        bar += 1; tt += bt * 4
def sneaky(a, b, bpm=104, g=1.0):  # minor staccato pizzicato walk
    bt = 60 / bpm; tt = a; line = [45, 0, 48, 0, 52, 0, 51, 0, 50, 0, 53, 0, 52, 0, 48, 0]; k = 0
    while tt < b - 0.1:
        m = line[k % len(line)]
        if m: place(music, pluck(midi(m), 0.18, 0.25), tt, 0.55 * g)
        if k % 4 == 0: place(music, pluck(midi(33 + (5 if (k // 16) % 2 else 0)), 0.3, 0.2), tt, 0.5 * g)
        if k % 8 == 6: place(music, marimba(midi(76 if (k // 8) % 2 else 75), 0.3), tt, 0.12 * g)
        tt += bt / 2; k += 1
HOOK = [[72, 0, 76, 0, 79, 76, 0, 74], [74, 0, 71, 0, 74, 0, 72, 0], [72, 0, 76, 0, 81, 79, 76, 0], [77, 76, 74, 0, 72, 0, 0, 0]]
CGAF = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]]
groove(0, F(312), CGAF, 104, 1.0, HOOK)                    # kebun pagi: cheerful
sneaky(F(313), F(776), 108, 0.9)                           # Sultan mocks / sprays
groove(F(776), F(1346), [[45, 48, 52], [41, 45, 48], [43, 47, 50], [48, 52, 55]], 96, 0.7, None, snare=False)  # explanation
groove(F(1346), F(1559), CGAF, 100, 0.8, HOOK, snare=False)  # sun / stop
place(music, pad([midi(45), midi(48), midi(51)], F(1972 - 1559), 0.4, 1.0, 900), F(1559), 0.45)   # gosong: low drone
sneaky(F(1760), F(1972), 96, 0.55)
groove(F(1972), F(2374), CGAF, 104, 0.85, HOOK)            # panen + tips
place(music, pad([midi(57), midi(60), midi(64)], DUR - F(2374), 0.3, 1.2, 1200), F(2374), 0.35)
music[-int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR))

# ---------------- sfx ----------------

sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))
    return s.astype(np.float32)
def crash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for k in range(14):
        tk = rng.uniform(0, d * 0.6); i = int(tk * SR); g = thunk(rng.uniform(60, 160), 0.35) * rng.uniform(0.3, 0.9)
        s[i:i + len(g)] += g[: n - i]
    s += lp_fast(noise(d), 2500) * np.exp(-t * 3) * 0.25
    return s
def cuckoo():
    out = []
    for f, d in [(740, 0.16), (587, 0.24)]:
        n = int(d * SR); t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 6)); out.append(np.zeros(int(0.06 * SR)))
    return np.concatenate(out).astype(np.float32)
def scrape(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d)
    s = hp_fast(lp_fast(s, 5000), 1500)
    ring = np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2
    return (s * 0.6 + ring).astype(np.float32)
def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    rate = f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))
    ph = np.cumsum(rate) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    s = lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d)
    return hp_fast(s, 200) * 2.5
def snap():
    d = 0.5; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 800) * np.exp(-t * 18) * 1.4 + np.pad(thunk(120, 0.4), (0, n - int(0.4 * SR))) * 0.6).astype(np.float32)
def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01)) + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5
    return s.astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def snore(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    buzz = (np.mod(np.cumsum(60 + 25 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(buzz * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)
def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)
def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)


def glitch(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    s = np.sign(np.sin(2 * np.pi * (300 + 900 * rng.random()) * t)) * ((t * 40 % 1) < 0.5) * 0.5 + noise(d) * 0.3
    return hp_fast(s.astype(np.float32), 400) * np.minimum(1, (d - t) / 0.05).clip(0)
def powerdown(d=1.4):
    n = int(d * SR); t = np.arange(n) / SR; f = 420 * np.exp(-t * 2.2) + 30
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.2) * 0.8 + lp_fast(noise(d), 300) * np.exp(-t * 2) * 0.4).astype(np.float32)
def hum(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 500) * 0.6 + 0.15 * np.sin(2 * np.pi * 100 * t)).astype(np.float32) * np.minimum(1, t / 0.5)
def boom(d=2.4):
    n = int(d * SR); t = np.arange(n) / SR; f = 70 * np.exp(-t * 1.5) + 28
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.4) * 1.2 + lp_fast(noise(d), 700) * np.exp(-t * 3)).astype(np.float32)
def crackle(d):
    n = int(d * SR); s = np.zeros(n, np.float32)
    for k in range(int(d * 18)): i = rng.integers(0, n - 200); s[i:i + 60] += rng.standard_normal(60).astype(np.float32) * np.exp(-np.arange(60) / 12)
    return hp_fast(s, 1500) + hp_fast(lp_fast(noise(d), 5000), 2000) * 0.05
def clunk(): return lp_fast(thunk(60, 0.35), 900) * 1.2
def blip(f1=880, f2=440, d=0.28):
    n = int(d * SR); t = np.arange(n) / SR; h = n // 2
    s = np.where(t < d / 2, np.sin(2 * np.pi * f1 * t), np.sin(2 * np.pi * f2 * t)) * 0.5
    return (s * np.minimum(1, (d - t) / 0.02).clip(0)).astype(np.float32)
def buzz(d=0.45):
    n = int(d * SR); t = np.arange(n) / SR
    return lp_fast((np.sign(np.sin(2 * np.pi * 110 * t)) * 0.5).astype(np.float32), 2500) * np.minimum(1, (d - t) / 0.03).clip(0)
def pop():
    n = int(0.12 * SR); t = np.arange(n) / SR; f = 500 + 900 * np.exp(-t * 40)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.8).astype(np.float32)
def boing(d=0.6):
    n = int(d * SR); t = np.arange(n) / SR; f = 220 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * 0.7).astype(np.float32)
def shutter():
    a = hp_fast(noise(0.05), 2000) * np.exp(-np.arange(int(0.05 * SR)) / SR * 80)
    b = np.zeros(int(0.12 * SR), np.float32); b[int(0.07 * SR):int(0.07 * SR) + len(a)] = a[: len(b) - int(0.07 * SR)]
    out = np.zeros(int(0.12 * SR), np.float32); out[:len(a)] += a; return out + b * 0.8
def wahwah():
    out = []
    for f, d in [(311, 0.35), (294, 0.35), (277, 0.35), (262, 0.9)]:
        n = int(d * SR); t = np.arange(n) / SR; ff = f * (1 + 0.01 * np.sin(2 * np.pi * 6 * t))
        s = sum(np.sin(2 * np.pi * np.cumsum(ff) / SR * (k + 1)) / (k + 1) ** 1.2 for k in range(7))
        wah = 0.5 + 0.5 * np.sin(np.pi * np.minimum(1, t / (d * 0.8)))
        out.append(lp_fast((s * wah * np.minimum(1, (d - t) / 0.05).clip(0)).astype(np.float32), 1600) * 0.3)
    return np.concatenate(out)
def step(): return lp_fast(thunk(80, 0.15), 900) * 0.6
def key():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return hp_fast((noise(0.05) * np.exp(-t * 120)).astype(np.float32), 1800) + (np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 200) * 0.3).astype(np.float32)
def tick():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return (hp_fast(noise(0.05), 3000) * np.exp(-t * 150) + np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 90) * 0.3).astype(np.float32)
def squeak(d=0.35, f0=900):
    n = int(d * SR); t = np.arange(n) / SR; f = f0 + 300 * np.sin(np.pi * t / d)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * 0.25 + hp_fast(noise(d), 2000) * 0.1 * np.sin(np.pi * t / d)).astype(np.float32)
def pour(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 3500), 600) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.3).clip(0) * 0.6).astype(np.float32)
def click():
    n = int(0.08 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1400 * t) * np.exp(-t * 90) + hp_fast(noise(0.08), 2500) * np.exp(-t * 120)).astype(np.float32) * 1.2
def slurp(d=0.7):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 2500), 500) * (0.5 + 0.5 * np.sin(2 * np.pi * 12 * t)) * np.sin(np.pi * t / d) * 0.5).astype(np.float32)
def chirp():
    n = int(0.2 * SR); t = np.arange(n) / SR; f = 2800 + 1400 * t / 0.2
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.2) * 0.3).astype(np.float32)

def cricket(d):
    n = int(d * SR); t = np.arange(n) / SR
    chirps = ((t * 3.1) % 1 < 0.12).astype(np.float32) * ((t * 40) % 1 < 0.5)
    return (np.sin(2 * np.pi * 4400 * t) * chirps * 0.25).astype(np.float32)
def bubble(d):
    n = int(d * SR); s = np.zeros(n, np.float32)
    for k in range(int(d * 9)):
        i = int(rng.integers(0, max(1, n - 4000))); m = 2400; tt = np.arange(m) / SR; f = rng.uniform(250, 600) * (1 + 3 * tt)
        s[i:i + m] += (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 40)).astype(np.float32) * 0.5
    return lp_fast(s, 1800)
place(sfx, leaves(DUR), 0, 0.14)                           # outdoor breeze
for k in range(8): place(sfx, chirp(), 0.4 + k * 9.7, 0.18)    # birds
for f0 in list(range(0, 112, 40)): place(sfx, hp_fast(noise(0.75), 2500) * env(int(0.75 * SR), 0.03, 0.2), F(f0 - 12 if f0 else 0), 0.22)  # hand sprayer psst
for f0 in range(565, 775, 30): place(sfx, hp_fast(noise(0.8), 1800) * env(int(0.8 * SR), 0.02, 0.2), F(f0), 0.28)   # knapsack spray
for f0 in (58, 118, 209, 240, 357, 441, 499, 567, 637, 698, 811, 908, 1010, 1101, 1178, 1350, 1448, 1490, 1561, 1673, 1805, 1890, 1922, 2019, 2088, 2113, 2188, 2249, 2291, 2452, 2495): place(sfx, pop(), F(f0), 0.45)
for f0 in (171, 313, 565, 1099, 1441, 1760, 1890, 2088, 2374, 2441): place(sfx, whoosh(0.45), F(f0) - 0.1, 0.38)
for f0 in (776, 1559, 1972): place(sfx, whoosh(0.7), F(f0) - 0.15, 0.5)    # flash cuts
for k in range(int((292 - 171) / 30 / 0.5)): place(sfx, step(), F(171) + k * 0.5, 0.4)   # Sultan walks in
place(sfx, thunk(90, 0.3), F(314), 0.45); place(sfx, thunk(80, 0.3), F(499), 0.45)
place(sfx, ting(), F(441), 0.4)
place(sfx, buzz(0.4), F(637), 0.4)
for k in range(5): place(sfx, bubble(0.2), F(790) + k * 0.6, 0.25)            # drops
place(sfx, crackle(F(1050 - 905)), F(905), 0.22)                              # nerve zaps
place(sfx, boing(0.5), F(1050), 0.4)
for k in range(8): place(sfx, tick(), F(1240) + k * 0.25, 0.3)
place(sfx, ting(), F(1300), 0.45)
place(sfx, ting(), F(1490), 0.35)
place(sfx, sting(), F(1601), 0.6); place(sfx, crackle(F(1700 - 1601)), F(1601), 0.18)
place(sfx, thunk(55, 0.4), F(1838), 0.45)
place(sfx, buzz(0.5), F(1922), 0.4)
place(sfx, ting(), F(2019), 0.45)
place(sfx, buzz(0.4), F(2113), 0.35); place(sfx, buzz(0.4), F(2291), 0.35)
place(sfx, wahwah(), F(2380), 0.7)                          # garuk kepala
place(sfx, ting(), F(2495), 0.4)

def save(name, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
pk = lambda x: x / max(1e-6, np.abs(x).max()) * 0.9
assert not np.isnan(music).any() and not np.isnan(sfx).any()
save("music.wav", pk(music)); save("sfx.wav", pk(sfx))
print("ok: music.wav + sfx.wav", N / SR, "s")
