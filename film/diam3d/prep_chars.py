"""Siapkan aset karakter untuk engine 3D: hanya pose/ekspresi yang dipakai timeline, dalam resolusi pas untuk close-up.
Body: hd/x2 (2x asli). Kepala/mulut/kelopak: hd/x4 diperkecil ke 2.2x asli. Ditulis ke web/chars/<k>/ + timeline.json ke web/.
Pakai: py -3.12 prep_chars.py ../out/uki-short-bekal/timeline.json
"""
import json, shutil, sys
from pathlib import Path
from PIL import Image
from nomouth import nomouth  # kepala tanpa mulut bawaan -> tidak dobel saat a/i/u/e/o ditempel

HERE = Path(__file__).resolve().parent
KAR = HERE.parent.parent / "karakter"
HEAD_K = 2.2


def main(tl_path):
    tl = json.load(open(tl_path, encoding="utf-8"))
    used = {}
    for s in tl["scenes"]:
        for who, keys in s["keys"].items():
            u = used.setdefault(who.lower(), {"pose": {"diam"}, "expr": {"netral"}})
            for k in keys:
                u["pose"].add(k["pose"]); u["expr"].add(k["expr"])
    EXTRA = {'uki': ['senang'], 'seni': ['mengantuk'], 'arum': ['senang', 'netral'], 'riska': ['netral']}  # kepala untuk polaroid album
    for k, ex in EXTRA.items():
        if k in used: used[k]['expr'].update(ex)
    for k, u in used.items():
        src, dst = KAR / k, HERE / "web" / "chars" / k
        dst.mkdir(parents=True, exist_ok=True)
        cfg = json.load(open(src / "character.json", encoding="utf-8"))
        for p in sorted(u["pose"]):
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
        cfg["_used"] = {"pose": sorted(u["pose"]), "expr": sorted(u["expr"])}
        cfg["_scale"] = {"body": 2, "head": HEAD_K}
        json.dump(cfg, open(dst / "cfg.json", "w", encoding="utf-8"), ensure_ascii=False)
        print(k, "pose", sorted(u["pose"]), "expr", sorted(u["expr"]))
    shutil.copy(tl_path, HERE / "web" / "timeline.json")


if __name__ == "__main__":
    main(sys.argv[1])
