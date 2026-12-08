"""Buat paket prompt Google Flow untuk karakter baru (gaya anime cel-shade, kunci hijau).

Pakai:  py -3.12 buat_prompt_flow.py <nama> "<deskripsi fisik+pakaian, bahasa Inggris>"
Hasil:  PROMPT_FLOW_<nama>.txt di folder ini (siap salin, tanpa placeholder).
Deskripsi dikunci SATU kali dan disalin identik ke semua generate (kunci konsistensi).
Contoh deskripsi: "tan skin, short curly brown hair, round tortoise glasses, olive green hoodie with a small
 invented star emblem, dark jeans, white sneakers, a red wristband on the left wrist"
"""
import sys, pathlib

STYLE = ("Clean modern Japanese anime character asset, 2D cel-shading with soft flat shadows (maximum 2 tone levels), "
         "thin, clear, uniform dark-brown outlines, medium-sized refined anime eyes with highlights when visible (not oversized, not cute), "
         "clean polished line art, smooth shapes, consistent rendering quality, and a cohesive modern Japanese anime "
         "aesthetic. Maintain exactly the same art style, outline characteristics, shading technique, and rendering "
         "quality across all generated assets. Not photorealistic, not 3D, not painterly.")
PROP = ("PROPORTIONS (very important): tall, slender, realistic teenage anime proportions like a modern slice-of-life anime, about 8 heads tall, "
        "SMALL head relative to the body, long legs making up about 55% of total height, narrow shoulders, slim torso, long slim arms, "
        "small realistic hands and feet. NOT chibi, NOT super-deformed, NOT cute, NOT stubby, no oversized head, no short legs, no wide hips.")
BG = ("Background: solid pure flat green RGB(0,255,0), no shadows, no floor, no gradients, and no green elements on the "
      "character. No text, labels, numbers, or watermark.")
REF = ("Use the attached reference image as the PRIMARY and AUTHORITATIVE source for the character's identity and "
       "appearance. Reproduce the exact character shown in the reference, including apparent gender, age appearance, "
       "face, hairstyle, hair color, eye shape, eye color, skin tone, body proportions, accessories, glasses, clothing, "
       "outfit design, footwear, and all visible details. Do not invent, remove, replace, or redesign anything. "
       "Do not reuse the appearance of characters from previous generations.")
BODY = ("ONE image. Body only, NO HEAD, stop at the neck base and collar: shoulders, torso, both arms, hands, legs, shoes. "
        "Feet on the same horizontal level, same body size and same horizontal center in each cell. Hands clear with "
        "5 fingers. The figure ends at a bare neck stub just above the sweater/shirt collar: the head AND any hijab, scarf, hat or hair are completely absent (hijab belongs only to the head sheet, never draw it on the body). Three tall portrait cells side by side, 3 columns x 1 row. ALL THREE figures in strict FRONT view, torso and shoulders squared to the camera, facing straight ahead, never turned or three-quarter. No sitting, running or dynamic poses.")


def build(nama, desc):
    ch = (f"Character: {desc}. Match the attached reference image exactly: same colors, face shape, outfit and "
          f"outline weight.")
    common = f"{STYLE} {PROP} {BG} {REF} {ch}"
    G = []
    # 0: desain dari teks (tanpa lampiran)
    G.append((0, "LEMBAR DESAIN (buat 4 variasi, pilih 1)", f"{nama}_lembar.png",
              f"{STYLE} {PROP} Background: solid pure flat green RGB(0,255,0), no shadows, no gradients, no text, labels or "
              f"watermark. Character design sheet of ONE original character, not based on any existing anime or real "
              f"person. If a second image is attached, copy ONLY its body proportions (height, leg length, head size) and line style, never its face, hair or clothes: {desc}. Neutral expression, mouth closed, eyes open, arms relaxed beside the body. Three full-body "
              f"views side by side with identical size and feet on the same line: (1) front view facing the camera, "
              f"(2) three-quarter view facing the viewer's right, (3) back view. Same character, same outfit, same "
              f"proportions (about 8 heads tall) in all three."))
    G.append((1, "ACUAN", f"{nama}_acuan.png", None,
              f"LAMPIRKAN: {nama}_lembar.png",
              f"{STYLE} {PROP} {REF} Background: solid pure flat green RGB(0,255,0) edge to edge, no shadows, no floor, no "
              f"gradients. {ch} OUTPUT: ONE full-body image of the character standing upright, arms relaxed naturally "
              f"beside the body, neutral expression, mouth closed, eyes open, facing the camera (front view), entire body "
              f"visible head to feet, centered and large with empty green space around. No text, labels or watermark."))
    A = f"LAMPIRKAN: {nama}_acuan.png"
    G.append((2, "KEPALA", f"{nama}_lembar_kepala.png", None, A,
              f"{common} ONE image: grid of 5 columns x 2 rows with 10 HEAD-ONLY items (head, ears, hair, accessories, "
              f"face, short neck stub) in square cells, identical head size and position, strict front view, eyes open, mouth "
              f"closed or small natural mouth. Order left to right, top to bottom: neutral; happy (gentle smile); "
              f"surprised (wide eyes, small round mouth); smug (smirk, one brow raised); sad; angry; confused (tilted "
              f"brow, wavy mouth); sleepy (heavy half-closed lids); proud (chin up); embarrassed (blush, eyes looking "
              f"aside). Smug and sleepy must look clearly different."))
    poses = [("BADAN A", "badan_A", "(1) standing with arms relaxed; (2) right arm pointing up and sideways with index finger extended; (3) both hands raised up"),
             ("BADAN B", "badan_B", "(1) right hand waving at head height; (2) both hands on hips; (3) right hand touching the temple, with the hand shown beside the top of the neck and shoulder"),
             ("BADAN C", "badan_C", "(1) right hand at chin level and left arm across the stomach; (2) right thumbs-up; (3) arms crossed over the chest")]
    for i, (t, f, p) in enumerate(poses):
        G.append((3 + i, t, f"{nama}_{f}.png", None, A, f"{common} {BODY} Poses left to right: {p}."))
    G.append((6, "MULUT", f"{nama}_lembar_mulut.png", None, A,
              f"{common} ONE image: 1 row x 5 cells with MOUTH-ONLY close-ups, no face, no head. Vowel shapes left to "
              f"right: A (wide open), I (flat and wide with teeth showing), U (small round pucker), E (medium open), "
              f"O (round open). Same size and same center in all cells. Simple anime style: dark opening, small teeth "
              f"hint, tongue only in A. Same lip and skin colors as {nama}."))
    G.append((7, "KELOPAK", f"{nama}_lembar_kelopak.png", None, A,
              f"{common} ONE image: only {nama}'s two closed eyelids (skin-colored lids with a curved lash line), as if "
              f"laid over open eyes, same eye spacing and size as in the reference head, side by side. NO glasses, NO "
              f"head, NO other face parts."))
    # opsional (butuh kerja mesin: 3/4 belum terpasang di build.py)
    G.append((8, "OPSIONAL - KEPALA 3/4", f"{nama}_lembar_kepala34.png", None, A,
              f"{common} ONE image: grid of 5 columns x 1 row with 5 HEAD-ONLY items, three-quarter view turned toward the "
              f"viewer's right (character looks at someone off-screen right), identical head size and position, eyes "
              f"open. Every head COMPLETE with the back of the head/hijab and neck stub, at most 70% of its cell width, 15% green margin each side, no head touching another or the image edge. Left to right: neutral; happy; surprised; smug; confused."))
    G.append((9, "OPSIONAL - BADAN 3/4", f"{nama}_badan_34.png", None, A,
              f"{common} {BODY} All three in three-quarter view turned toward the viewer's right. Poses left to right: "
              f"(1) standing with arms relaxed; (2) right arm pointing forward with index finger extended; (3) right "
              f"hand waving at head height."))
    out = [f"PROMPT GOOGLE FLOW - karakter {nama}. Salin SELURUH teks di bawah tiap judul, tidak ada yang perlu diganti.",
           f"Unduh resolusi tertinggi, simpan di C:\\Videos\\BututDesign\\karakter\\{nama}\\_mentah\\ dengan nama yang disebut.",
           "Urutan wajib: 0 -> 1 -> 2..7. Generate 0 dibuat 4 variasi, pilih satu, lalu JANGAN ganti lagi.",
           "Konsistensi: tiap generate 1-9 wajib melampirkan acuan (file nama_acuan.png), deskripsi karakter identik, maksimal 3 pose per gambar.",
           "Cek setiap hasil sebelum lanjut: latar hijau murni, tidak ada teks/kotak, jari 5, pakaian & warna sama dengan acuan.", ""]
    for g in G:
        n, title, fn = g[0], g[1], g[2]
        attach = g[4] if len(g) > 5 else "LAMPIRKAN: karakter/uki/_mentah/uki_acuan.png (hanya acuan proporsi + garis)"
        prompt = g[5] if len(g) > 5 else g[3]
        if len(g) == 5:
            attach, prompt = "LAMPIRKAN: karakter/uki/_mentah/uki_acuan.png (hanya acuan proporsi + garis)", g[4]
        out.append(f"##### GENERATE {n} - {title} | {attach} | simpan: {fn} | keep filename in first line prompt")
        out.append(f"{fn} - {prompt}")
        out.append("")
    out += ["##### JIKA HASIL SALAH (tambahkan 1 kalimat ke prompt lalu generate ulang)",
            "- Desain melenceng: Match the attached reference exactly.",
            "- Ada teks/kotak/bayangan: Remove all text, boxes, panels and shadows; only flat green background.",
            "- Latar bukan hijau murni: Background must be exactly RGB(0,255,0).",
            "- Jari salah: generate ulang; jangan minta lebih dari 3 pose per gambar.",
            "- Warna baju beda dari acuan: The outfit colors must be identical to the reference image."]
    return "\n".join(out)


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) < 2:
        sys.exit(__doc__)
    nama, desc = a[0].lower(), a[1]
    here = pathlib.Path(__file__).parent
    if "--duduk" in a:   # paket pose duduk/jongkok, kit berdiri lama tidak diubah
        sys.path.insert(0, str(here))
        from prompt_duduk import build_duduk
        acu = a[a.index("--acuan") + 1] if "--acuan" in a else f"{nama}_acuan.png"
        p = here / f"PROMPT_FLOW_{nama}_duduk.txt"
        p.write_text(build_duduk(nama, desc, acu, STYLE, PROP, BG, REF), encoding="utf-8")
    else:
        p = here / f"PROMPT_FLOW_{nama}.txt"
        p.write_text(build(nama, desc), encoding="utf-8")
    print(p)
