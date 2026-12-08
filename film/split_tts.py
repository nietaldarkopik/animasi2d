"""Potong satu file TTS per tokoh (semua baris tokoh, dipisah paragraf) menjadi satu WAV per baris.
Titik potong = jeda hening, dipilih dengan DP agar panjang tiap potongan sebanding dengan jumlah suku kata barisnya.
Suara tidak diubah (tanpa time-stretch); hanya dipotong di hening dan diresample ke 44.1 kHz.

Pakai: py -3.12 film/split_tts.py <slug>   (membaca film/out/<slug>/tts/<tokoh>.txt + <tokoh>.wav)
"""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 44100
ROOT = Path(__file__).resolve().parent.parent


def syl(t):
    return max(1, len(re.findall(r"[aiueo]+", t.lower())))


def load(path):
    tmp = path.with_name(path.stem + "_44k.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", str(tmp)], check=True)
    with wave.open(str(tmp)) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    tmp.unlink()
    return a


def regions(a, thr_db=-38, min_gap=0.18):
    hop = SR // 100
    rms = np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, "same"))[::hop]
    db = 20 * np.log10(rms + 1e-9)
    on = db > max(thr_db, db.max() - 42)
    regs, i = [], 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j]: j += 1
            regs.append([i / 100, j / 100]); i = j
        else:
            i += 1
    merged = []
    for r in regs:
        if merged and r[0] - merged[-1][1] < min_gap: merged[-1][1] = r[1]
        else: merged.append(r)
    return [r for r in merged if r[1] - r[0] > 0.06]


def split(regs, lines):
    n, R = len(lines), len(regs)
    if R < n: raise SystemExit(f"hanya {R} segmen suara untuk {n} baris")
    w = np.array([syl(t) for t in lines], float)
    speech = regs[-1][1] - regs[0][0]
    exp = w / w.sum() * speech
    INF = 1e18
    # cost[k][j]: baris 0..k-1 memakai region 0..j-1
    cost = np.full((n + 1, R + 1), INF); back = np.zeros((n + 1, R + 1), int)
    cost[0][0] = 0
    for k in range(1, n + 1):
        for j in range(k, R - (n - k) + 1):
            for i in range(k - 1, j):
                if cost[k - 1][i] >= INF: continue
                dur = regs[j - 1][1] - regs[i][0]
                c = (dur - exp[k - 1]) ** 2 / max(exp[k - 1], 0.3)
                gap = (regs[j][0] - regs[j - 1][1]) if j < R else 1.0
                c -= 2.5 * min(gap, 1.5)  # utamakan potong di jeda panjang
                if cost[k - 1][i] + c < cost[k][j]:
                    cost[k][j] = cost[k - 1][i] + c; back[k][j] = i
    out, j = [], R
    for k in range(n, 0, -1):
        i = back[k][j]; out.append((regs[i][0], regs[j - 1][1])); j = i
    return out[::-1], exp


def main(slug):
    d = ROOT / "film" / "out" / slug / "tts"
    report = {}
    for txt in sorted(d.glob("*.txt")):
        who = txt.stem
        lines = [x.strip() for x in txt.read_text(encoding="utf-8").split("\n\n") if x.strip()]
        a = load(d / f"{who}.wav")
        regs = regions(a)
        cuts, exp = split(regs, lines)
        for idx, ((s, e), t) in enumerate(zip(cuts, lines)):
            s0, e0 = max(0, int((s - 0.05) * SR)), min(len(a), int((e + 0.08) * SR))
            seg = a[s0:e0].copy()
            f = int(0.01 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
            with wave.open(str(d / f"{who}_{idx:02d}.wav"), "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((seg * 32767).astype(np.int16).tobytes())
            report.setdefault(who, []).append(dict(i=idx, dur=round(e - s, 2), exp=round(float(exp[idx]), 2), text=t))
        print(f"{who}: {len(regs)} segmen suara -> {len(lines)} baris")
        for r in report[who]:
            flag = "  <-- cek" if abs(r["dur"] - r["exp"]) > max(1.2, 0.45 * r["exp"]) else ""
            print(f"   {r['i']:02d} {r['dur']:5.2f}s (perkiraan {r['exp']:5.2f}) {r['text'][:60]}{flag}")
    json.dump(report, open(d / "split.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1])
