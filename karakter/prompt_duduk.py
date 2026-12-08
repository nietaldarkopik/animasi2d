"""Paket prompt Flow: pose DUDUK (kursi/bersila) dan JONGKOK untuk karakter yang sudah punya kit berdiri.
Dipakai oleh buat_prompt_flow.py lewat flag --duduk. Tidak mengubah kit lama; hanya menambah pose.
"""

HEADLESS = ("HEADLESS BODY SHEET (the most important rule): draw NO head, NO face, NO hair, NO hijab, NO scarf on any figure. Each figure ends at the neck base. Where the head would be, leave plain flat green (0,255,0) with no outline, so that area stays empty. The attached image is headless on purpose; do the same. ")
SEAT_BASE = ("Body only, NO HEAD (head, hair, hijab and any headwear completely absent), stop at the bare neck base just above the collar. "
             "Same body size, same slender proportions and same outfit as the reference, hands with 5 fingers. "
             "Three cells side by side, 3 columns x 1 row, identical scale, each cell fully inside its area. ")
SEAT = (SEAT_BASE + "Pose is SEATED but draw NO chair, stool, floor, ground shadow or any prop: the character sits on an INVISIBLE chair, feet on one horizontal ground line. ")
SEAT_GROUND = (SEAT_BASE + "The character sits DIRECTLY ON THE GROUND (no chair, no seat: the character rests directly on the ground with nothing under the body and the legs are NOT hanging in the air). "
               "Draw NO ground, floor, mat, shadow or any prop; the green background is the ground. ")
SEAT_SQUAT = (SEAT_BASE + "The character is crouching on the ground with NO chair and NO seat; draw no ground, floor or shadow. ")
VIEW = {"depan": "strict FRONT view, torso and shoulders squared to the camera",
        "34": "THREE-QUARTER view, body turned toward the viewer's right (about 45 degrees)",
        "samping": "strict SIDE PROFILE view facing the viewer's right (90 degrees), one shoulder toward the camera"}
SIT3 = ("(1) sitting upright, both hands resting on the knees; (2) leaning forward with both forearms on the knees; "
        "(3) leaning back relaxed with arms crossed")

HEADFIT = ("FRAMING (very important): every head is COMPLETE, including the back of the head and the full back of the hijab/hair and the whole neck stub, "
           "nothing cropped. Each head fills at most 70% of the width of its own cell, with at least 15% empty green margin on the left and right and a clear "
           "green gap between neighbouring heads; no head touches another head or the image edge.")


def build_duduk(nama, desc, acuan, STYLE, PROP, BG, REF, acuan_badan=None):
    acuan_badan = acuan_badan or f"{nama}_acuan_badan.png"
    who = (f"Character: {desc}." if desc and desc != "-" else
           "Character: the character in the attached reference image, exactly.")
    ch = f"{who} Match the attached reference image exactly: same colors, outfit, proportions and outline weight."
    # proporsi & mata MENGIKUTI acuan karakter (Uki 6.5 kepala, dll), bukan blok 8 kepala milik karakter baru
    STYLE = STYLE.replace("medium-sized refined anime eyes with highlights when visible (not oversized, not cute)", "anime eyes exactly as in the reference")
    PROP = ("PROPORTIONS (very important): IDENTICAL to the attached reference: same head size, same leg length, same total height, same body width. "
            "Do not make the character shorter, chubbier, bigger-headed or more chibi than the reference. Never chibi, never stubby.")
    common = f"{STYLE} {PROP} {BG} {REF} {ch}"
    A = f"LAMPIRKAN: {acuan}"
    AB = f"LAMPIRKAN: {acuan_badan} (badan TANPA kepala; wajib, bukan acuan berkepala)"
    G = []; n = 10
    for key, title in (("depan", "DUDUK KURSI - DEPAN"), ("34", "DUDUK KURSI - 3/4"), ("samping", "DUDUK KURSI - SAMPING")):
        G.append((n, title, f"{nama}_duduk_kursi_{key}.png", AB,
                  f"{HEADLESS}{common} ONE image. {SEAT} ALL THREE in {VIEW[key]}, seated on an invisible chair: upper legs horizontal at seat height "
                  f"(seat height about 50% of the standing height), lower legs vertical, feet flat. Poses left to right: {SIT3}."))
        n += 1
    SILA = ("SITTING CROSS-LEGGED ON THE GROUND (duduk bersila). EXACT ANATOMY: sitting flat on the ground, both shins crossed in front of the body, "
            "both knees pointing outward to the sides and resting low near the ground, feet tucked under the opposite knees, back straight, the whole body about 60% "
            "of the standing height. NOT sitting on a chair, NOT legs hanging down, NO feet pointing at the ground like on a chair, NOT kneeling, NOT legs stretched out. Seen from the side, the upper legs are almost flat on the ground and the crossed shins form a low triangle in front of the body, knees only a hand above the ground; seen from the front, both knees are spread wide apart and the two feet meet in the middle in front of the body. A long skirt or wide trousers: the fabric drapes over the crossed legs "
            "and pools on the ground so the crossed legs stay readable. Poses left to right: (1) upright, both hands resting on the knees; "
            "(2) leaning forward with both forearms on the knees; (3) relaxed, one hand resting on the knee and the other hand supporting the body on the ground behind.")
    for key, title in (("depan", "DUDUK BERSILA - DEPAN"), ("34", "DUDUK BERSILA - 3/4"), ("samping", "DUDUK BERSILA - SAMPING")):
        G.append((n, title, f"{nama}_duduk_sila_{key}.png", AB,
                  f"{HEADLESS}{common} ONE image. {SEAT_GROUND} ALL THREE in {VIEW[key]}. {SILA}"))
        n += 1
    G.append((n, "JONGKOK (depan, 3/4, samping)", f"{nama}_jongkok.png", AB,
              f"{HEADLESS}{common} ONE image. {SEAT_SQUAT} JONGKOK = the Indonesian squatting pose, as when crouching down to look at something on the ground. "
              f"The character crouches low with the knees bent fully and raised high in front of the torso, both feet flat on the ground close together, "
              f"the whole figure only about 55% of the standing height, the body low and compact, both forearms resting on the knees. "
              f"It must NOT look like sitting on a chair, NOT a half-crouch, NOT hovering above the ground, NOT a lunge. "
              f"A long skirt or wide trousers: the fabric drapes over the knees and pools on the ground around the feet so the pose stays readable. "
              f"Left to right: (1) {VIEW['depan']}, knees spread slightly outward; (2) {VIEW['34']}; (3) {VIEW['samping']}, knees pointing forward."))
    n += 1
    G.append((n, "KEPALA 3/4 (lewati jika generate 8 sudah ada)", f"{nama}_lembar_kepala34.png", A,
              f"{common} ONE image: 5 columns x 1 row, HEAD-ONLY (head, ears, hair, accessories, hijab if any, short neck stub), THREE-QUARTER view turned toward "
              f"the viewer's right, identical head size and position, eyes open. {HEADFIT} Left to right: neutral; happy; surprised; smug; confused."))
    n += 1
    G.append((n, "KEPALA SAMPING", f"{nama}_lembar_kepala_samping.png", A,
              f"{common} ONE image: 5 columns x 1 row, HEAD-ONLY (head, ears, hair, accessories, hijab if any, short neck stub), strict SIDE PROFILE facing the "
              f"viewer's right, identical head size and position, one eye visible. {HEADFIT} Left to right: neutral; happy; surprised; smug; confused."))
    n += 1
    for key, title in (("34", "KEPALA PENUH 3/4 - KEADAAN MULUT + KEDIP"), ("samping", "KEPALA PENUH SAMPING - KEADAAN MULUT + KEDIP")):
        G.append((n, title, f"{nama}_lembar_mulut_{key}.png", A,
                  f"{common} ONE image: 5 columns x 1 row, each cell a COMPLETE HEAD (full head with hair or hijab, ears, whole face, chin and a short neck stub), in {VIEW[key]}, "
                  f"identical head size, position and angle in all five cells, NOT a close-up and NOT cropped to the mouth. {HEADFIT} The five heads are IDENTICAL except for the mouth and eyes. "
                  f"Neutral expression, eyes open in cells 1-4. Left to right: (1) mouth closed, eyes open; (2) mouth wide open as saying 'ah'; (3) mouth open flat and wide as saying 'ee'; "
                  f"(4) mouth small and round as saying 'oo'; (5) mouth closed with both eyes closed (blink)."))
        n += 1
    G.append((n, "PROP KURSI SEKOLAH (sekali untuk semua karakter, tanpa karakter)", "kursi_sekolah.png", "tanpa lampiran",
              f"{STYLE} {BG} ONE simple wooden-and-metal school chair with a backrest, no character. Three tall cells side by side, identical size and "
              f"ground line: (1) front view, (2) three-quarter view turned toward the viewer's right, (3) side profile facing the viewer's right. "
              f"Seat height about 45% of a standing teenager's height."))
    out = [f"PROMPT GOOGLE FLOW - PAKET POSE DUDUK/JONGKOK - karakter {nama}. Salin SELURUH teks di bawah tiap judul.",
           f"Simpan di karakter\\{nama}\\_mentah\\ dengan nama yang disebut. Lampiran: {acuan} (acuan depan berdiri).",
           "Kit berdiri yang sudah ada TIDAK diubah: paket ini hanya menambah pose. Tiap generate melampirkan acuan yang sama supaya wajah, baju, dan proporsi tetap.",
           "Lampiran: sheet BADAN (10-14) memakai <nama>_acuan_badan.png (badan tanpa kepala, dirakit dari kit) supaya Flow tidak menggambar kepala; sheet KEPALA (15-18) memakai acuan berkepala.",
           "Aturan: tanpa kursi/lantai di sheet badan (kursi = prop terpisah); kepala dan kerudung hanya di sheet kepala; max 3 sel per gambar di sheet badan. Sheet mulut 3/4 dan samping = KEPALA PENUH per keadaan mulut (bukan close-up mulut: bibir/dagu/siluet berubah saat bicara, tempelan tidak bisa).",
           "Cek tiap hasil: latar hijau murni, tubuh tanpa kepala, tiga sel satu skala, kaki satu garis tanah, baju sama dengan acuan.", ""]
    for n_, title, fn, att, prompt in G:
        out += [f"##### GENERATE {n_} - {title} | {att} | simpan: {fn} | keep filename in first line prompt", f"{fn} - {prompt}", ""]
    out += ["##### JIKA HASIL SALAH (tambahkan 1 kalimat)",
            "- Ada kursi/lantai: Do not draw any chair, floor or props; the seat is invisible.",
            "- Pose jongkok seperti duduk/melayang: Crouch low: knees up high in front of the torso, feet flat on the ground, the body compact and close to the ground.",
            "- Ada kepala/kerudung: The head AND any hijab, scarf or hair are completely absent; the figure ends at a bare neck stub.",
            "- Pose tidak duduk: The upper legs must be horizontal and the lower legs vertical, knees bent at 90 degrees.",
            "- Proporsi pendek: Make the character taller and slimmer, legs longer, head smaller.",
            "- View salah: The view must be exactly as specified for each cell, not front.",
            "- Kepala terpotong (belakang kerudung/rambut hilang): Show the COMPLETE head including the back of the head and hijab in every cell; shrink each head to 60% of the cell width and leave wide green margins."]
    return "\n".join(out)
