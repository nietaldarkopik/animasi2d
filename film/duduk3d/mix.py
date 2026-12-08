#!/usr/bin/env python3
"""Final level lock: voice + music + SFX -> mix_raw.wav (mono, 48 kHz).

    python3 mix.py voice.mp3 music.wav sfx.wav [--out mix_raw.wav] [--ratio 0.5] [--sfx-peak 0.7]

Rules (they keep the narration clearly on top):
  * the voice is never changed (no EQ, compression or ducking);
  * music RMS = ratio x voice RMS (0.5 = -6 dB), measured only over the moments the voice is speaking (gated RMS);
  * SFX RMS follows the same ratio (measured over the SFX's own active samples), then are limited so their
    peaks never exceed sfx-peak x the voice peak;
  * one linear gain + a peak limiter on the whole mix, so the ratios stay intact. finish.sh then does the loudness.
Prints the measured levels so you can confirm music = -6.0 dB vs voice and SFX at or below that.
"""
import argparse, subprocess, wave
import numpy as np

SR = 48000
ap = argparse.ArgumentParser()
ap.add_argument("voice"); ap.add_argument("music"); ap.add_argument("sfx")
ap.add_argument("--out", default="mix_raw.wav")
ap.add_argument("--ratio", type=float, default=0.5)
ap.add_argument("--sfx-peak", type=float, default=0.7)
a = ap.parse_args()

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

def gated_rms(x, thr_db=-40, win=int(0.05 * SR)):
    """RMS over the 50 ms windows louder than thr_db below the loudest window."""
    n = len(x) // win
    if n == 0: return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
    w = x[: n * win].reshape(n, win)
    r = np.sqrt((w ** 2).mean(1))
    keep = r > r.max() * 10 ** (thr_db / 20)
    return float(np.sqrt((w[keep] ** 2).mean()) + 1e-12)

db = lambda v: 20 * np.log10(max(v, 1e-12))

voice, music, sfx = load(a.voice), load(a.music), load(a.sfx)
N = len(voice)                       # the picture is timed to the voice, so the voice sets the length
fit = lambda x: np.pad(x, (0, max(0, N - len(x))))[:N]
music, sfx = fit(music), fit(sfx)

v_rms, v_peak = gated_rms(voice), np.abs(voice).max()
music *= (a.ratio * v_rms) / gated_rms(music)
has_sfx = np.abs(sfx).max() > 1e-6  # track SFX hening: lewati (gated RMS-nya kosong)
if has_sfx: sfx *= (a.ratio * v_rms) / gated_rms(sfx)

cap = a.sfx_peak * v_peak           # SFX hits must not poke out over the narration
sp = np.abs(sfx).max()
if has_sfx and sp > cap: sfx *= cap / sp

mix = voice + music + sfx
# one linear gain so the loudest sample sits at 0.89 (-1 dBFS), same gain for every part
g = 0.89 / max(np.abs(mix).max(), 1e-9)
mix *= g
fade = int(0.04 * SR); mix[-fade:] *= np.linspace(1, 0, fade)

pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(a.out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

print(f"voice  gated RMS {db(v_rms * g):6.1f} dBFS  peak {db(v_peak * g):6.1f}")
print(f"music  gated RMS {db(gated_rms(music) * g):6.1f} dBFS  ({db(gated_rms(music) / v_rms):+.1f} dB vs voice)")
if has_sfx: print(f"sfx    gated RMS {db(gated_rms(sfx) * g):6.1f} dBFS  ({db(gated_rms(sfx) / v_rms):+.1f} dB vs voice)  peak {np.abs(sfx).max() / v_peak:.2f}x voice peak")
print(f"wrote {a.out}  {N / SR:.2f}s  gain {db(g):+.1f} dB")
