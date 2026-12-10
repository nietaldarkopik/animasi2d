"""Naskah JSON -> timeline.json + voice.wav (+ audio.wav = voice saja; music.py menimpanya dengan campuran musik).

Pakai:  py -3.12 film/build.py naskah/<slug>.json
TTS = edge-tts (jaringan, cache per baris di film/cache). Tidak ada ASR/whisper; timing dari panjang audio tiap baris.

Item dialog:
  {"who","text","emotion","pose","react":{Nama: ekspr | {"expr","tears"}},"tears","vo","rate","pitch","pause","shot"}
  {"beat": detik, "shot", "set": {Nama: {"expr","pose","tears"}}, "endcard": "teks"}
Scene: {"name","location","time","cast":[{"who","x","face"}],"mood","card","fade_in","cut"}
Shot: wide | two | mcu:Nama | cu:Nama | empty:<x 0..1> | insert:<nama>
"""
import asyncio, hashlib, json, subprocess, sys, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
FILM = ROOT / "film"
SR = 44100
FPS_ENV = 50
GAP = float(__import__("os").environ.get("GAP", "0.32"))  # tektok: GAP=0.06
LEAD = 0.2  # potongan kamera sedikit sebelum suara mulai

VOICES = {
    "uki":   dict(voice="id-ID-ArdiNeural",  rate="+6%",  pitch="+4Hz"),
    "jack":  dict(voice="id-ID-ArdiNeural",  rate="-4%",  pitch="-10Hz"),
    "arum":  dict(voice="id-ID-GadisNeural", rate="+0%",  pitch="-2Hz"),
    "seni":  dict(voice="id-ID-GadisNeural", rate="+10%", pitch="+10Hz"),
    "riska": dict(voice="id-ID-GadisNeural", rate="-6%",  pitch="-8Hz"),
    "ujang": dict(voice="id-ID-ArdiNeural",  rate="+2%",  pitch="-6Hz"),
    "devi":  dict(voice="id-ID-GadisNeural", rate="+0%",  pitch="+2Hz"),
    "pitri": dict(voice="id-ID-GadisNeural", rate="-4%",  pitch="+6Hz"),
    "ayah":  dict(voice="id-ID-ArdiNeural",  rate="-8%",  pitch="-14Hz"),  # orang tua Uki: hanya suara (vo)
    "ibu":   dict(voice="id-ID-GadisNeural", rate="-8%",  pitch="-14Hz"),
    "penguji": dict(voice="id-ID-ArdiNeural", rate="-2%", pitch="-4Hz"),
    "pak danu": dict(voice="id-ID-ArdiNeural", rate="-4%", pitch="-8Hz"),
}
EXPR_ALIAS = {"serius": "netral", "tertawa": "senang", "teriak": "marah"}
VALID_EXPR = {"netral", "senang", "kaget", "sinis", "sedih", "marah", "bingung", "mengantuk", "sombong", "malu"}
SEAT_POSE = {"kursi": ["kursi_tegak", "kursi_condong", "kursi_silang"], "sila": ["sila_tegak", "sila_condong", "sila_santai"], "jongkok": ["jongkok"]}
SEAT_VIEW = {"depan", "34", "samping"}   # sudut badan duduk per tokoh dalam satu scene (ganti sudut = pindah scene, sama seperti face)
VALID_POSE = {"diam", "tunjuk", "angkat", "lambai", "pinggang", "pelipis", "dagu", "jempol", "silang"} | {p for v in SEAT_POSE.values() for p in v}


def expr(e):
    e = EXPR_ALIAS.get(e, e or "netral")
    return e if e in VALID_EXPR else "netral"


def add_pct(a, b):
    """'+6%' + '-12%' -> '-6%' (rate/pitch tokoh + koreksi per baris)"""
    unit = "%" if a.endswith("%") else "Hz"
    v = int(a.replace(unit, "")) + int(b.replace(unit, ""))
    return f"{v:+d}{unit}"


async def tts(text, p, out):
    import edge_tts
    await edge_tts.Communicate(text, p["voice"], rate=p["rate"], pitch=p["pitch"]).save(str(out))


def load_wav(mp3):
    wav = mp3 if mp3.suffix == ".wav" else mp3.with_suffix(".wav")
    if not wav.exists():
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", str(wav)], check=True)
    with wave.open(str(wav)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def trim(a, thr=0.012, keep=0.06):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    return a[max(0, idx[0] - int(keep * SR)):min(len(a), idx[-1] + int(keep * SR))]


def envelope(a):
    hop = SR // FPS_ENV
    n = len(a) // hop
    e = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    return e / (e.max() or 1)


def visemes(env, text):
    """Mulut buka mengikuti volume; bentuk a/i/u/e/o dibagi dari urutan vokal teks. Bukan lip-sync fonem."""
    vow = [c for c in text.lower() if c in "aiueo"] or ["a"]
    open_ = env > 0.16
    runs, i = [], 0
    while i < len(open_):
        if open_[i]:
            j = i
            while j < len(open_) and open_[j]:
                j += 1
            runs.append([i, j]); i = j
        else:
            i += 1
    merged = []
    for r in runs:
        if merged and (r[0] - merged[-1][1]) < 3:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    merged = [r for r in merged if r[1] - r[0] >= 2]
    out, n = [], len(merged)
    for k, (s, e) in enumerate(merged):
        v = vow[round(k * (len(vow) - 1) / max(1, n - 1))] if n > 1 else vow[0]
        out += [[round(s / FPS_ENV, 3), v], [round(e / FPS_ENV, 3), "tutup"]]
    return out


def word_times(env, text, t0):
    """Waktu tiap kata untuk caption karaoke tanpa ASR: kata dibagi ke waktu bersuara (env > 0.08) sebanding jumlah suku katanya."""
    import re as _re
    words = text.split()
    voiced = np.where(env > 0.08)[0]
    if len(words) == 0 or len(voiced) == 0:
        return []
    w = np.array([max(1, len(_re.findall(r"[aiueo]+", x.lower()))) for x in words], float)
    cum = np.concatenate([[0], np.cumsum(w)]) / w.sum() * (len(voiced) - 1)
    return [[x, round(t0 + voiced[int(cum[i])] / FPS_ENV, 3)] for i, x in enumerate(words)]


def main(path):
    sc = json.load(open(path, encoding="utf-8"))
    slug = Path(path).stem
    out = FILM / "out" / slug
    cache = FILM / "cache"
    out.mkdir(parents=True, exist_ok=True); cache.mkdir(exist_ok=True)
    new_style = any(("cut" in s or "fade_in" in s) for s in sc["scenes"])

    todo = []
    count = {}
    for s in sc["scenes"]:
        for d in s["dialog"]:
            if "beat" in d:
                continue
            # audio per baris dari TTS eksternal (ClipWize/ElevenLabs, dipotong split_tts.py) diutamakan
            n = count.get(d["who"], 0); count[d["who"]] = n + 1
            ext = out / "tts" / f"{d['who'].lower()}_{n:02d}.wav"
            if ext.exists():
                d["_mp3"] = ext
                continue
            base = VOICES.get(d["who"].lower())
            if not base:
                raise SystemExit(f"Suara untuk '{d['who']}' belum didefinisikan di VOICES")
            p = dict(base)
            if d.get("rate"): p["rate"] = add_pct(p["rate"], d["rate"])
            if d.get("pitch"): p["pitch"] = add_pct(p["pitch"], d["pitch"])
            h = hashlib.sha1(f"{p}|{d['text']}".encode()).hexdigest()[:16]
            d["_mp3"] = cache / f"{h}.mp3"
            if not d["_mp3"].exists():
                todo.append((d["text"], p, d["_mp3"]))

    async def run():
        sem = asyncio.Semaphore(3)

        async def one(x):
            async with sem:
                for att in range(3):
                    try:
                        return await tts(*x)
                    except Exception:
                        if att == 2: raise
                        await asyncio.sleep(2)
        await asyncio.gather(*(one(x) for x in todo))
    if todo:
        print(f"TTS: {len(todo)} baris baru"); asyncio.run(run())

    t, chunks, scenes = 0.0, [], []
    for si, s in enumerate(sc["scenes"]):
        nxt = sc["scenes"][si + 1] if si + 1 < len(sc["scenes"]) else None
        if new_style:
            pad_in = 0.7 if s.get("fade_in") else 0.15
            pad_out = 0.6 if (nxt is None or nxt.get("fade_in")) else 0.1
        else:
            pad_in, pad_out = 0.9, 0.9
        s0 = t
        t += pad_in
        names = [c["who"] for c in s["cast"]]
        BASE = {c["who"]: (SEAT_POSE[c["stance"]][0] if c.get("stance") in SEAT_POSE else "diam") for c in s["cast"]}   # pose dasar per tokoh (duduk/jongkok/berdiri)
        state = {n: dict(expr="netral", pose=BASE[n], tears=False) for n in names}
        keys = {n: [dict(t=round(s0, 3), **state[n])] for n in names}

        def key(n, tt, **ch):
            if n not in state: return
            state[n] = {**state[n], **{k: v for k, v in ch.items() if v is not None}}
            keys[n].append(dict(t=round(tt, 3), **state[n]))

        lines, shots, endcards = [], [], []
        cur_shot = None
        items = s["dialog"]
        for i, d in enumerate(items):
            slot = t
            if "beat" in d:
                for n, ch in (d.get("set") or {}).items():
                    key(n, slot, expr=expr(ch["expr"]) if ch.get("expr") else None, pose=ch.get("pose"), tears=ch.get("tears"))
                shot = d.get("shot") or cur_shot or "wide"
                if shot != cur_shot or not shots: shots.append(dict(t=round(slot, 3), shot=shot)); cur_shot = shot
                if d.get("endcard"): endcards.append(dict(t0=round(slot, 3), t1=round(slot + d["beat"], 3), text=d["endcard"]))
                t += d["beat"]
                continue
            a = trim(load_wav(d["_mp3"]))
            env = envelope(a); dur = len(a) / SR
            chunks.append((t, a))
            vo = bool(d.get("vo"))
            w = d["who"]
            shot = d.get("shot") or (f"mcu:{w}" if (not vo and w in state) else (cur_shot or "wide"))
            if shot != cur_shot or not shots:
                shots.append(dict(t=round(max(s0, slot - LEAD) if shots else s0, 3), shot=shot)); cur_shot = shot
            L = dict(who=w, text=d["text"], vo=vo, t0=round(t, 3), t1=round(t + dur, 3), words=word_times(env, d["text"], t),
                     visemes=[] if vo else [[round(t + x[0], 3), x[1]] for x in visemes(env, d["text"])],
                     env=[] if vo else [round(float(x), 3) for x in env], env_t0=round(t, 3))
            if d.get("callout"): L["callout"] = d["callout"]  # label langkah di overlay (story.js)
            lines.append(L)
            pose = d.get("pose") if d.get("pose") in VALID_POSE else None
            if w in state and (d.get("emotion") or pose or "tears" in d or not vo):
                key(w, t - 0.12, expr=expr(d["emotion"]) if d.get("emotion") else None, pose=pose or (BASE[w] if not vo else None), tears=d.get("tears"))
            for k, e in (d.get("react") or {}).items():
                e = e if isinstance(e, dict) else {"expr": e}
                key(k, t + 0.3, expr=expr(e.get("expr")) if e.get("expr") else None, tears=e.get("tears"), pose=e.get("pose"))
            t += dur + GAP + float(d.get("pause", 0))
            # tangan turun bila baris berikut bukan tokoh ini
            nd = items[i + 1] if i + 1 < len(items) else None
            if pose and (nd is None or nd.get("who") != w or nd.get("vo")):
                key(w, min(L["t1"] + 0.5, t - 0.05), pose=BASE[w])
        t += pad_out - (GAP if not new_style else 0)
        for k in keys: keys[k].sort(key=lambda z: z["t"])
        scenes.append(dict(name=s["name"], location=s["location"], time=s.get("time", "siang"), t0=round(s0, 3), t1=round(t, 3),
                           cast=[dict(who=c["who"], x=c["x"], face=c.get("face", "right"), stance=c.get("stance"), view=c.get("view", "depan")) for c in s["cast"]],
                           lines=lines, keys=keys, shots=shots if new_style else [], endcards=endcards,
                           card=s.get("card"), mood=s.get("mood", "gentle"),
                           transition="fade" if (not new_style or s.get("fade_in") or si == 0) else "cut"))

    total = t
    audio = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for st, a in chunks:
        i = int(st * SR); audio[i:i + len(a)] += a
    peak = np.abs(audio).max()
    if peak > 0.9: audio = audio / peak * 0.9
    pcm = (audio * 32767).astype(np.int16).tobytes()
    for name in ("voice.wav", "audio.wav"):
        with wave.open(str(out / name), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
    json.dump(dict(title=sc["title"], format=sc.get("format", "landscape"), duration=round(total, 3), scenes=scenes),
              open(out / "timeline.json", "w", encoding="utf-8"), ensure_ascii=False)
    print(f"OK {slug}: {total:.1f} detik ({total/60:.2f} menit), {sum(len(s['lines']) for s in scenes)} baris -> {out}")
    for s in scenes:
        print(f"  [{s['t0']:6.1f}-{s['t1']:6.1f}] {s['name']} ({s['location']}, {s['mood']}, {s['transition']})")


if __name__ == "__main__":
    main(sys.argv[1])
