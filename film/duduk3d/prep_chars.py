"""Siapkan aset karakter untuk engine 3D: hanya pose/ekspresi yang dipakai timeline, dalam resolusi pas untuk close-up.
Body: hd/x2 (2x asli). Kepala/mulut/kelopak: hd/x4 diperkecil ke 2.2x asli. Ditulis ke web/chars/<k>/ + timeline.json ke web/.
Pakai: py -3.12 prep_chars.py ../out/uki-short-bekal/timeline.json
"""
import json, shutil, sys
import numpy as np
from pathlib import Path
from PIL import Image
from nomouth import nomouth  # kepala tanpa mulut bawaan -> tidak dobel saat a/i/u/e/o ditempel

HERE = Path(__file__).resolve().parent
KAR = HERE.parent.parent / "karakter"
HEAD_K = 2.2
SEAT_BASE = {"kursi": "kursi_tegak", "sila": "sila_tegak", "jongkok": "jongkok"}


def prep_seat(k, src, dst, used):
    """Aset pose duduk/jongkok: badan hd/x2 (+ ukuran/jangkar kit-px dari duduk.json), kepala sudut hd/x4, parameter kursi dari alpha badan."""
    dj = json.load(open(src / "duduk" / "duduk.json", encoding="utf-8")); out = {"poses": {}, "heads": {}, "front_anchor": dj["kepala_depan"]["jangkar_leher"]}
    views = set()
    for pose, view in sorted(used):
        base = f"{k}_{pose}_{view}" if pose != "jongkok" else f"{k}_jongkok_{view}"
        info = dj["berkas"][base + ".png"]; views.add(view)
        shutil.copy(src / "duduk" / "hd" / "x2" / (base + ".png"), dst / f"seat_{pose}_{view}.png")
        a = np.asarray(Image.open(src / "duduk" / (base + ".png")).convert("RGBA"))[..., 3] > 128
        h, w = a.shape; sy = max(0, h - 364)
        band = a[max(0, sy - 150):max(1, sy - 10)]; xs = np.where(band.any(0))[0]
        full = np.where(a.any(0))[0]
        out["poses"][f"{pose}_{view}"] = dict(w=info["ukuran"][0], h=info["ukuran"][1], neck=info["leher"], view=view,
                                            seat_y=int(sy), back_x=int(xs.max()) if len(xs) else int(w * .8), x0=int(full.min()), x1=int(full.max()))
    names = ["netral", "senang", "kaget", "sinis", "sedih", "m_tutup", "m_a", "m_i", "m_o", "m_kedip"]
    for view in sorted(views - {"depan"}):
        out["heads"][view] = {}
        for nm in names:
            fn = f"{k}_kepala_{view}_{nm}.png"
            if fn not in dj["berkas"]: continue
            info = dj["berkas"][fn]
            im = Image.open(src / "duduk" / "hd" / "x4" / fn).convert("RGBA"); wi, hi = im.size
            im.resize((round(wi / 4 * HEAD_K), round(hi / 4 * HEAD_K)), Image.LANCZOS).save(dst / f"hs_{view}_{nm}.png", optimize=True)
            out["heads"][view][nm] = dict(w=info["ukuran"][0], h=info["ukuran"][1], anchor=info["jangkar_leher"])
    return out


def main(tl_path):
    tl = json.load(open(tl_path, encoding="utf-8"))
    used = {}
    for s in tl["scenes"]:
        for who, keys in s["keys"].items():
            u = used.setdefault(who.lower(), {"pose": {"diam"}, "expr": {"netral"}})
            for k in keys:
                u["pose"].add(k["pose"]); u["expr"].add(k["expr"])
    SEAT_NAMES = {"kursi_tegak", "kursi_condong", "kursi_silang", "sila_tegak", "sila_condong", "sila_santai", "jongkok"}
    seat_used = {}   # who -> {(pose, view)}
    for s_ in tl["scenes"]:
        for c in s_["cast"]:
            if c.get("stance"):
                w = c["who"].lower(); v = c.get("view", "depan"); su = seat_used.setdefault(w, set())
                for key_pose in {k["pose"] for k in s_["keys"][c["who"]]}:
                    if key_pose in SEAT_NAMES: su.add((key_pose, v))
                su.add((SEAT_BASE[c["stance"]], v))
    for k, u in used.items():
        src, dst = KAR / k, HERE / "web" / "chars" / k
        dst.mkdir(parents=True, exist_ok=True)
        cfg = json.load(open(src / "character.json", encoding="utf-8"))
        for p in sorted(u["pose"]):
            if p in SEAT_NAMES: continue
            shutil.copy(src / "hd" / "x2" / f"{k}_badan_{p}.png", dst / f"body_{p}.png")
        def hd(name, out):
            im = Image.open(src / "hd" / "x4" / name).convert("RGBA")
            w, h = im.size
            im.resize((round(w / 4 * HEAD_K), round(h / 4 * HEAD_K)), Image.LANCZOS).save(dst / out, optimize=True)
        for e in sorted(u["expr"]):
            hd(f"{k}_kepala_{e}.png", f"head_{e}.png")
            cx, cy = cfg["mouth"]["center_on_head"]
            nm, n = nomouth(Image.open(dst / f"head_{e}.png"), cx, cy, HEAD_K, cfg["head"].get("chin_y"))
            nm.save(dst / f"head_{e}_nm.png", optimize=True)
        for m in cfg["mouth"]["shapes"]: hd(f"{k}_mulut_{m}.png", f"mouth_{m}.png")
        hd(f"{k}_kelopak.png", "lid.png")
        if k in seat_used: cfg["seat"] = prep_seat(k, src, dst, seat_used[k])
        cfg["_used"] = {"pose": sorted(p for p in u["pose"] if p not in SEAT_NAMES), "expr": sorted(u["expr"])}
        cfg["_scale"] = {"body": 2, "head": HEAD_K}
        json.dump(cfg, open(dst / "cfg.json", "w", encoding="utf-8"), ensure_ascii=False)
        print(k, "pose", sorted(u["pose"]), "expr", sorted(u["expr"]))
    shutil.copy(tl_path, HERE / "web" / "timeline.json")


if __name__ == "__main__":
    main(sys.argv[1])
