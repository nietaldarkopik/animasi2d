"""Musik latar orisinal (piano + string pad), disintesis dengan numpy, mengikuti mood tiap scene di timeline.

Pakai:  py -3.12 film/music.py <slug>          -> film/out/<slug>/music.wav dan audio.wav (suara + musik, ducking)
Tanpa sampel/rekaman pihak ketiga: aman hak cipta. CPU ringan (vektor numpy, beberapa detik).
Mood: intro, gentle, flow, sparse, swell, resolve.
"""
import json, sys, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 44100
BPM = 66
BEAT = 60 / BPM
BAR = 4 * BEAT

CH = {  # akor: (bass, [triad])
    "Am": (45, [57, 60, 64]), "F": (41, [57, 60, 65]), "C": (48, [55, 60, 64]), "G": (43, [55, 59, 62]),
    "Em": (40, [55, 59, 64]), "Dm": (38, [57, 62, 65]), "E": (40, [56, 59, 64]), "Fmaj7": (41, [57, 60, 64]),
}
# (akor per bar, melodi per bar: [(ketukan, midi, durasi ketukan)])
SECTIONS = {
    "intro": [("Am", [(2, 76, 2)]), ("F", [(0, 72, 2), (2, 74, 2)]), ("Am", [(0, 76, 4)])],
    "gentle": [("Am", [(0, 76, 1.5), (1.5, 72, .5), (2, 74, 2)]), ("F", [(0, 72, 1.5), (1.5, 69, .5), (2, 72, 2)]),
               ("C", [(0, 67, 1.5), (1.5, 64, .5), (2, 67, 1), (3, 72, 1)]), ("G", [(0, 74, 3), (3, 71, 1)])],
    "flow": [("F", [(0, 69, 1), (1, 72, 1), (2, 77, 2)]), ("G", [(0, 76, 1), (1, 74, 1), (2, 71, 2)]),
             ("Em", [(0, 71, 1), (1, 74, 1), (2, 79, 1.5), (3.5, 76, .5)]), ("Am", [(0, 76, 3), (3, 72, 1)]),
             ("F", [(0, 77, 1.5), (1.5, 76, .5), (2, 72, 2)]), ("G", [(0, 74, 1), (1, 71, 1), (2, 74, 2)]),
             ("C", [(0, 72, 4)]), ("C", [(2, 67, 1), (3, 72, 1)])],
    "sparse": [("Am", [(0, 76, 4)]), ("Dm", [(2, 77, 2)]), ("Am", [(0, 72, 4)]), ("E", [(0, 71, 2), (2, 68, 2)]), ("Am", [(0, 69, 4)])],
    "swell": [("F", [(0, 81, 1.5), (1.5, 79, .5), (2, 77, 1), (3, 76, 1)]), ("G", [(0, 74, 1.5), (1.5, 76, .5), (2, 79, 2)]),
              ("Em", [(0, 79, 1), (1, 83, 1), (2, 79, 1), (3, 76, 1)]), ("Am", [(0, 76, 3), (3, 72, 1)]),
              ("F", [(0, 77, 1), (1, 81, 1), (2, 84, 2)]), ("G", [(0, 83, 1.5), (1.5, 81, .5), (2, 79, 2)]),
              ("C", [(0, 79, 2), (2, 76, 1), (3, 74, 1)]), ("C", [(0, 72, 4)]), ("F", [(0, 77, 4)])],
    "resolve": [("Fmaj7", [(0, 72, 2), (2, 69, 2)]), ("C", [(0, 67, 4)]), ("Fmaj7", [(0, 69, 2), (2, 72, 2)]), ("C", [(0, 72, 8)])],
}
LAYERS = {  # arp: 8 (seperdelapan) / 4 (seperempat) / 0; chords: blok akor; pad: volume string
    "intro":   dict(mel=.50, arp=0, arpv=0, bass=.28, chords=0, pad=0, oct=False),
    "gentle":  dict(mel=.55, arp=8, arpv=.30, bass=.30, chords=0, pad=0, oct=False),
    "flow":    dict(mel=.60, arp=8, arpv=.34, bass=.32, chords=0, pad=.10, oct=False),
    "sparse":  dict(mel=.45, arp=0, arpv=0, bass=.26, chords=0, pad=.12, oct=False),
    "swell":   dict(mel=.68, arp=8, arpv=.30, bass=.42, chords=.36, pad=.34, oct=True),
    "resolve": dict(mel=.48, arp=4, arpv=.26, bass=.28, chords=0, pad=.16, oct=False),
}

f_of = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def piano(buf, midi, t0, dur, vel):
    f = f_of(midi)
    tau = float(np.clip(3.2 * (440 / f) ** 0.45, 0.7, 7.0))
    length = min(dur + 0.6, tau * 2.2) if dur < 6 else dur + 1.5
    n = int(length * SR); i0 = int(t0 * SR)
    if i0 >= len(buf): return
    n = min(n, len(buf) - i0)
    t = np.arange(n) / SR
    out = np.zeros(n)
    B = 0.00035
    for k in range(1, 9):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > SR / 2.2: break
        amp = (1 / k ** 1.1) * np.exp(-(k - 1) * (0.55 - 0.3 * vel))
        tk = tau / (1 + 0.55 * (k - 1))
        env = 0.55 * np.exp(-t / (tk * 0.22)) + 0.45 * np.exp(-t / tk)
        ph = 2 * np.pi * fk * t
        out += amp * env * (np.sin(ph) + 0.6 * np.sin(ph * 1.00045 + k))  # dua senar, sedikit beat
    out *= np.minimum(1, t / 0.004)  # serangan palu
    if dur < 6:
        out *= np.where(t > dur, np.exp(-(t - dur) / 0.18), 1.0)  # damper
    nh = min(n, int(0.02 * SR))
    rs = np.random.default_rng(midi * 31 + int(t0 * 100))
    out[:nh] += rs.standard_normal(nh) * 0.015 * np.exp(-np.arange(nh) / (0.003 * SR))
    buf[i0:i0 + n] += out * vel * 0.22


def pad(buf, midi, t0, dur, vel):
    f = f_of(midi)
    n = int((dur + 1.6) * SR); i0 = int(t0 * SR)
    if i0 >= len(buf): return
    n = min(n, len(buf) - i0)
    t = np.arange(n) / SR
    vib = 1 + 0.0018 * np.sin(2 * np.pi * 5.1 * t + midi)
    out = np.zeros(n)
    for det in (-0.004, 0, 0.0035):
        for k in range(1, 9):
            if k * f > 6000: break
            out += (1 / k) * np.sin(2 * np.pi * k * f * (1 + det) * np.cumsum(vib) / SR + k * det * 100)
    env = np.minimum(1, t / 1.1) * np.where(t > dur, np.exp(-(t - dur) / 0.7), 1.0)
    buf[i0:i0 + n] += out * env * vel * 0.035


def lowpass(x, fc):
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (fr / fc) ** 2), len(x))


def reverb(x, seed, rt=2.6):
    n = int(rt * SR)
    r = np.random.default_rng(seed)
    t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-6.9 * t / rt)
    ir = lowpass(ir, 4200)
    for d, g in ((0.013, .5), (0.021, .4), (0.034, .3), (0.047, .25)):
        ir[int(d * SR)] += g * 3
    ir /= np.sqrt(np.sum(ir ** 2))
    nf = 1 << int(np.ceil(np.log2(len(x) + n)))
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(ir, nf), nf)[:len(x)]


def main(slug):
    out = ROOT / "film" / "out" / slug
    tl = json.load(open(out / "timeline.json", encoding="utf-8"))
    total = tl["duration"]
    N = int((total + 3) * SR)
    pno = np.zeros(N); strings = np.zeros(N)
    segs = []
    for s in tl["scenes"]:
        if segs and segs[-1][0] == s["mood"]: segs[-1][2] = s["t1"]
        else: segs.append([s["mood"], s["t0"], s["t1"]])
    for si, (mood, a, b) in enumerate(segs):
        L, sec = LAYERS.get(mood, LAYERS["gentle"]), SECTIONS.get(mood, SECTIONS["gentle"])
        last_seg = si == len(segs) - 1
        bar_len = BAR * (1.25 if mood in ("resolve", "intro") else 1.0)  # lebih lambat di awal & akhir
        beat = bar_len / 4
        nbars = int(np.ceil((b - a) / bar_len))
        for bi in range(nbars):
            t_bar = a + bi * bar_len
            if t_bar >= b - 0.2: break
            if last_seg and bi >= len(sec) - 1:
                chord, mel = sec[-1]
                hold = max(2.0, total - t_bar)  # akor terakhir ditahan sampai film selesai
            else:
                chord, mel = sec[bi % len(sec)]
                hold = None
            bass, tri = CH[chord]
            seg_end = b if not last_seg else total + 2
            ring = (lambda d: min(d, seg_end - t_bar + 0.3))
            # bass
            piano(pno, bass, t_bar, hold or bar_len * 0.98, L["bass"])
            if L["oct"]: piano(pno, bass - 12, t_bar, bar_len * 0.98, L["bass"] * 0.7)
            # arpeggio
            if L["arp"] and not hold:
                seq = [bass, bass + 7, tri[0], tri[1], tri[2], tri[1], tri[0], bass + 7]
                if L["oct"]: seq = [x + 12 if x < 52 else x for x in seq]
                step = 4 / L["arp"]
                for j in range(L["arp"]):
                    tt = t_bar + j * step * beat
                    if tt < seg_end:
                        piano(pno, seq[(j * (8 // L["arp"])) % 8], tt, step * beat * 1.6, L["arpv"] * (1.0 if j % 2 == 0 else 0.8))
            if hold:
                for k, m in enumerate(tri): piano(pno, m, t_bar + k * 0.12, hold, 0.26)
            # blok akor
            if L["chords"] and not hold:
                for bt in (0, 2):
                    for m in tri: piano(pno, m + 12, t_bar + bt * beat, 2 * beat * 0.95, L["chords"])
            # pad
            if L["pad"]:
                for m in [bass + 12] + tri: pad(strings, m, t_bar, (hold or bar_len) * 1.0, L["pad"])
            # melodi
            for (bt, m, d) in mel:
                tt = t_bar + bt * beat
                if tt < seg_end - 0.1:
                    piano(pno, m, tt, ring(d * beat), L["mel"])
                    if L["oct"]: piano(pno, m - 12, tt, ring(d * beat), L["mel"] * 0.45)
    strings = lowpass(strings, 2200)
    dry = pno + strings
    wetL, wetR = reverb(dry, 1), reverb(dry, 2)
    mL, mR = dry * 0.72 + wetL * 0.42, dry * 0.72 + wetR * 0.42
    fade_n = int(2.8 * SR); end_i = int(total * SR)
    for m in (mL, mR):
        m[end_i - fade_n:end_i] *= np.linspace(1, 0, fade_n) ** 1.5; m[end_i:] = 0
    peak = max(np.abs(mL).max(), np.abs(mR).max())
    mL, mR = mL / peak * 0.42, mR / peak * 0.42
    mL, mR = mL[:end_i], mR[:end_i]

    with wave.open(str(out / "voice.wav")) as w:
        v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    v = np.pad(v, (0, max(0, end_i - len(v))))[:end_i]
    # ducking: musik turun ~7 dB saat ada suara (attack 80 ms, release 450 ms)
    hop = SR // 100
    rms = np.sqrt(np.convolve(v ** 2, np.ones(hop) / hop, "same"))[::hop]
    target = np.clip(rms / 0.05, 0, 1)
    g = np.zeros_like(target); cur = 0
    for i, x in enumerate(target):
        cur += (x - cur) * (0.12 if x > cur else 0.022)
        g[i] = cur
    gain = 1 - 0.56 * np.interp(np.arange(end_i) / hop, np.arange(len(g)), g)
    L_, R_ = v + mL * gain, v + mR * gain
    pk = max(np.abs(L_).max(), np.abs(R_).max())
    if pk > 0.97: L_, R_ = L_ / pk * 0.97, R_ / pk * 0.97

    def save(path, l, r):
        st = np.empty(len(l) * 2, dtype=np.int16); st[0::2] = l * 32767; st[1::2] = r * 32767
        with wave.open(str(path), "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
    save(out / "music.wav", mL, mR)
    save(out / "audio.wav", L_, R_)
    print(f"musik OK: {total:.1f} dtk, segmen: " + ", ".join(f"{m}@{a:.1f}" for m, a, _ in segs))


if __name__ == "__main__":
    main(sys.argv[1])
