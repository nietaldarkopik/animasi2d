"""Proses _mentah Google Flow -> kit karakter (25 file + character.json) otomatis.

Pakai (dari folder karakter):  py -3.12 proses_karakter.py <nama> [--ref uki]
Butuh di karakter/<nama>/_mentah/: <nama>_acuan.png, _lembar_kepala, _badan_A/B/C, _lembar_mulut, _lembar_kelopak (.png).
Hasil: <nama>_kepala_*.png, _badan_*.png, _mulut_*.png, _kelopak.png, character.json, _proses/{laporan.json,prev_*.jpg}.
Semua posisi dideteksi otomatis; angka di laporan.json WAJIB dicek lewat preview (vision) sebelum dipakai.
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'arum', '_proses'))
from kunci import key  # noqa: E402

LAN = Image.Resampling.LANCZOS
FEET, HAIR_TOP, CHAR_H = 1375, 75, 1300
NAMES = ['netral', 'senang', 'kaget', 'sinis', 'sedih', 'marah', 'bingung', 'mengantuk', 'sombong', 'malu']
POSES = {'A': ['diam', 'tunjuk', 'angkat'], 'B': ['lambai', 'pinggang', 'pelipis'], 'C': ['dagu', 'jempol', 'silang']}


def runs(mask, minlen=6, gap=6):
    idx = np.where(mask)[0]
    if len(idx) == 0:
        return []
    res = []; s = p = idx[0]
    for i in idx[1:]:
        if i - p > gap:
            if p - s >= minlen: res.append((int(s), int(p) + 1))
            s = i
        p = i
    if p - s >= minlen: res.append((int(s), int(p) + 1))
    return res


def split_valley(mask, n, x0=0, x1=None):
    """Cadangan bila sel saling menyentuh (mis. rambut kuncir panjang): potong di lembah kolom tertipis dekat batas W/n."""
    x1 = mask.shape[1] if x1 is None else x1; w = x1 - x0
    dens = mask[:, x0:x1].sum(0).astype(float); k = np.ones(15) / 15; dens = np.convolve(dens, k, 'same')
    cuts = [0]
    for i in range(1, n):
        c = int(w * i / n); r = int(w / n * 0.25); lo, hi = max(cuts[-1] + 1, c - r), min(w - 1, c + r)
        cuts.append(int(lo + np.argmin(dens[lo:hi])))
    cuts.append(w)
    return [(x0 + cuts[i], x0 + cuts[i + 1]) for i in range(n)]


def split_n(spans, n):
    """Gabung/pecah span supaya tepat n kelompok (gabung yang jaraknya terkecil)."""
    spans = list(spans)
    while len(spans) > n:
        gaps = [spans[i + 1][0] - spans[i][1] for i in range(len(spans) - 1)]
        i = int(np.argmin(gaps)); spans[i:i + 2] = [(spans[i][0], spans[i + 1][1])]
    if len(spans) < n:
        raise SystemExit(f'hanya {len(spans)} sel terdeteksi, perlu {n}')
    return spans


def bbox(al):
    ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    return int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1


def neck_row(op, lo_frac=0.55, hi_frac=0.97, wide_end=0.8):
    """Baris leher/dagu: lebar siluet terkecil setelah bagian terlebar kepala (dalam kisaran lo..hi dari tinggi)."""
    h = op.shape[0]; wid = op.sum(1).astype(float)
    wid = np.convolve(wid, np.ones(5) / 5, mode='same')
    wmax_row = int(np.argmax(wid[:max(5, int(h * wide_end))]))
    a, b = max(wmax_row + 10, int(h * lo_frac)), int(h * hi_frac)
    if b <= a: return int(h * 0.8)
    return int(a + np.argmin(wid[a:b]))


def main(nama, ref='uki', hijab=False, groups='ABC'):
    base = os.path.join(HERE, nama); M = os.path.join(base, '_mentah') + os.sep; P = os.path.join(base, '_proses') + os.sep
    os.makedirs(P, exist_ok=True); os.chdir(base)
    need = ['acuan', 'lembar_kepala'] + [f'badan_{g}' for g in groups] + ['lembar_mulut', 'lembar_kelopak']
    miss = [n for n in need if not os.path.exists(M + f'{nama}_{n}.png')]
    if miss: raise SystemExit(f'_mentah kurang: {miss}')
    rep = {'nama': nama, 'peringatan': []}
    # ---------- skala dari acuan: figur depan = kelompok kolom pertama ----------
    A = np.asarray(key(M + f'{nama}_acuan.png'))
    al = A[..., 3] > 128; al[:, int(al.shape[1] * 0.93):] = False; al[int(al.shape[0] * 0.97):, :] = False  # buang watermark pojok
    cols = split_n(runs(al.any(0)), 3)[0]
    fig = al[:, cols[0]:cols[1]]; ax0, ay0, ax1, ay1 = bbox(fig)
    acu_h = ay1 - ay0; S = CHAR_H / acu_h
    nr = neck_row(fig[ay0:ay1, :], 0.10, 0.30, wide_end=0.17); head_h_acu = nr
    if hijab:   # kerudung: 'kepala' = dari puncak kerudung sampai ujung drape di dada (krem hangat, beda dari baju putih netral)
        sub = np.asarray(key(M + f'{nama}_acuan.png'))[:, cols[0]:cols[1], :3].astype(int)
        cream = (sub[..., 0] - sub[..., 2] > 12) & (sub[..., 0] - sub[..., 2] < 42) & (sub.mean(2) > 205) & fig
        cream[int(ay0 + 0.40 * acu_h):] = False
        head_h_acu = int(np.where(cream.any(1))[0].max() - ay0)
    rep['acuan'] = dict(top=ay0, feet=ay1, tinggi=acu_h, dagu_dari_atas=nr)
    # ---------- KEPALA ----------
    H = key(M + f'{nama}_lembar_kepala.png'); ha = np.asarray(H)[..., 3] > 128
    rows = split_n(runs(ha.any(1), minlen=40, gap=20), 2)
    cells = []
    for (y0, y1) in rows:
        sp = runs(ha[y0:y1].any(0), minlen=40, gap=10)
        if len(sp) < 5:
            rep['peringatan'].append(f'kepala baris y={y0}: sel menyentuh ({len(sp)} terdeteksi), dipisah di lembah rambut; cek prev_kepala.jpg')
            sp = split_valley(ha[y0:y1], 5)
        for (x0, x1) in split_n(sp, 5): cells.append((x0, y0, x1, y1))
    heads = []; chins = []; n_skin = 0
    for (x0, y0, x1, y1) in cells:
        cell = np.asarray(H.crop((x0 - 4, y0 - 4, x1 + 4, y1 + 4))).copy(); a = cell[..., 3] > 128
        bx0, by0, bx1, by1 = bbox(a); arr = cell[by0:by1, bx0:bx1].copy()
        heads.append(arr)
        if hijab:
            r_, g_, b_ = [arr[..., i].astype(int) for i in range(3)]
            skin = (r_ - b_ > 45) & (r_ + g_ + b_ > 450) & (arr[..., 3] > 200); rc = skin.sum(1)
            ok = np.where(rc > 0.20 * arr.shape[1])[0]; ok = ok[ok < 0.8 * arr.shape[0]]
            chins.append(int(ok.max()) if len(ok) else int(0.6 * arr.shape[0]))
        else:
            c_sil = neck_row(arr[..., 3] > 128, 0.62, 0.95)
            # rambut panjang/kuncir: siluet tersempit jatuh di ujung rambut, jadi ukur dagu dari lebar kulit
            r_, g_, b_ = [arr[..., i].astype(int) for i in range(3)]
            skin = (r_ - b_ > 25) & (r_ + g_ + b_ > 450) & (arr[..., 3] > 200); sw = np.convolve(skin.sum(1).astype(float), np.ones(5) / 5, 'same')
            if sw.max() > 0:
                rm = int(np.argmax(sw)); low = np.where(sw[rm:] < 0.55 * sw.max())[0]
                c_skin = int(rm + low[0]) + 8 if len(low) else c_sil
                if c_skin < 0.75 * c_sil: n_skin += 1
                chins.append(c_skin if c_skin < 0.75 * c_sil else c_sil)
            else: chins.append(c_sil)
    uncut = (not hijab) and n_skin > len(cells) // 2  # rambut panjang: kepala dipakai UTUH (leher+kerah ikut), tidak dipotong di dagu
    if uncut: rep['peringatan'].append('kepala dipakai utuh (rambut panjang): leher dan kerah dari sheet ikut, tidak dipotong di dagu')
    chin = int(np.median(chins)); rep['dagu_sel'] = [int(c) for c in chins]; rep['dagu_dipakai'] = chin
    SH = np.median([h.shape[0] for h in heads])  # tinggi sel kepala (rambut -> bawah leher)
    if hijab: FH = S * head_h_acu / float(np.median([h.shape[0] for h in heads]))
    else: FH = S * head_h_acu / chin
    CHIN_CANVAS = HAIR_TOP + chin * FH
    rep['skala'] = dict(badan=round(S, 4), kepala=round(FH, 4))
    cxs = [int(np.median([ (np.where(h[..., 3] > 128)[1].min() + np.where(h[..., 3] > 128)[1].max()) / 2 for h in heads]))]
    info_h = {}
    for k, arr in enumerate(heads):
        h, w = arr.shape[:2]; rgb = arr[..., :3].astype(np.float32); lum = rgb.mean(2); op = arr[..., 3] > 128
        dark = (lum < 95) & op
        cx = float(np.median([(np.where(hh[..., 3] > 128)[1].min() + np.where(hh[..., 3] > 128)[1].max()) / 2 for hh in heads]))
        cx = (np.where(arr[..., 3] > 128)[1].min() + np.where(arr[..., 3] > 128)[1].max()) / 2.0 if k not in (0,) else cx
        cx = float(np.clip(cx, w * 0.4, w * 0.6))
        half = 0.236 * w; yy = np.mgrid[:h, :w][0]; yj = np.zeros(w)
        for x in range(w):
            dxx = min(abs(x - cx), half); est = int(round(chin - 0.0148 * (278 / max(chin, 1)) * dxx * dxx))
            lo, hi = max(0, est - 10), min(h, est + 11); col = np.where(dark[lo:hi, x])[0]
            yj[x] = lo + col.max() if (len(col) and abs(x - cx) <= half) else est
        yj = np.convolve(np.pad(yj, 3, mode='edge'), np.ones(7) / 7, mode='valid')
        keep = (yy <= yj[None, :] + 2.5) if not (hijab or uncut) else np.ones((h, w), bool)
        if not (hijab or uncut):  # potong hanya di area leher; rambut panjang/kuncir di luar lebar wajah dibiarkan menjuntai
            hair = (lum < 110) & ((rgb[..., 0] - rgb[..., 2]) < 40)  # rambut netral gelap; bukan kerah merah/putih
            keep |= (np.abs(np.arange(w) - cx) > half * 0.95)[None, :] & hair
        al_ = Image.fromarray((arr[..., 3] * keep).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
        arr[..., 3] = np.where(keep, arr[..., 3], 0).astype(np.uint8)
        hd = Image.fromarray(arr, 'RGBA').resize((max(1, round(w * FH)), max(1, round(h * FH))), LAN)
        can = Image.new('RGBA', (400, 500), (0, 0, 0, 0)); can.alpha_composite(hd, (round(200 - cx * FH), HAIR_TOP))
        can.save(f'{nama}_kepala_{NAMES[k]}.png'); info_h[NAMES[k]] = dict(cx=round(cx, 1), w=w, h=h)
    # mata & mulut dari kepala netral (dalam piksel bbox sel)
    n0 = heads[0]; h0, w0 = n0.shape[:2]; cx0 = info_h['netral']['cx']
    rgb0 = n0[..., :3].astype(np.float32); lum0 = rgb0.mean(2); op0 = n0[..., 3] > 128
    white = (lum0 > 232) & op0 & (np.abs(rgb0[..., 0] - rgb0[..., 2]) < (14 if hijab else 40))
    if hijab:
        sk0 = (rgb0[..., 0] - rgb0[..., 2] > 45) & (rgb0.sum(2) > 450) & op0; sx = np.where(sk0.sum(0) > 20)[0]
        fx0, fx1 = int(sx.min()), int(sx.max()); white[:, :fx0 + int(0.08 * (fx1 - fx0))] = False; white[:, fx1 - int(0.08 * (fx1 - fx0)):] = False
    band = np.zeros_like(white); band[int(chin * 0.50):int(chin * 0.82), int(w0 * 0.15):int(w0 * 0.85)] = True
    wm = white & band
    def label(mask):
        lab = np.zeros(mask.shape, int); n_ = 0; hh_, ww_ = mask.shape
        for y0_, x0_ in zip(*np.where(mask)):
            if lab[y0_, x0_]: continue
            n_ += 1; st = [(y0_, x0_)]; lab[y0_, x0_] = n_
            while st:
                y_, x_ = st.pop()
                for dy_, dx_ in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    yy_, xx_ = y_ + dy_, x_ + dx_
                    if 0 <= yy_ < hh_ and 0 <= xx_ < ww_ and mask[yy_, xx_] and not lab[yy_, xx_]:
                        lab[yy_, xx_] = n_; st.append((yy_, xx_))
        return lab, n_
    lab, nl = label(wm); sizes = [int((lab == i).sum()) for i in range(1, nl + 1)]
    comps = sorted([(sz, i + 1) for i, sz in enumerate(sizes) if sz > 60], reverse=True)[:2]
    if len(comps) == 2:
        ctr = sorted([(float(np.where(lab == i)[1].mean()), float(np.where(lab == i)[0].mean())) for _, i in comps])
        eyes = ctr
    else:
        eyes = [(cx0 - 0.17 * w0, chin * 0.66), (cx0 + 0.17 * w0, chin * 0.66)]; rep['peringatan'].append('mata tidak terdeteksi: pakai perkiraan, cek preview')
    ey = float(np.mean([e[1] for e in eyes])); mouth_n = (cx0, ey + 0.61 * (chin - ey))
    rep['mata_sel'] = [[round(e[0], 1), round(e[1], 1)] for e in eyes]; rep['mulut_sel'] = [round(mouth_n[0], 1), round(mouth_n[1], 1)]

    def to_canvas(x, y): return (200 + (x - cx0) * FH, HAIR_TOP + y * FH)
    nz = np.asarray(Image.open(f'{nama}_kepala_netral.png').convert('RGBA'))
    mx, my = to_canvas(*mouth_n); ex = [to_canvas(*e) for e in eyes]
    sy = int(my - 22); sx = int(mx - 12)
    n = nz[sy - 14:sy + 6, sx:sx + 24].reshape(-1, 4); n = n[n[:, 3] > 200][:, :3]
    skin_h = np.median(n, 0) if len(n) else np.array([240, 200, 170.]); rep['kulit'] = [int(v) for v in skin_h]
    # ---------- MULUT ----------
    Mo = key(M + f'{nama}_lembar_mulut.png'); ma = np.asarray(Mo)[..., 3] > 128
    (my0, my1), = split_n(runs(ma.any(1), minlen=40, gap=20), 1)
    mcols = split_n(runs(ma[my0:my1].any(0), minlen=40, gap=10), 5); K_M = 0.295 * FH
    for name, (x0, x1) in zip('aiueo', mcols):
        c = np.asarray(Mo.crop((x0, my0, x1, my1))).astype(np.float32); hh, ww = c.shape[:2]
        pa = np.concatenate([c[int(hh * .35):int(hh * .65), int(ww * .1):int(ww * .2), :3].reshape(-1, 3), c[int(hh * .35):int(hh * .65), int(ww * .8):int(ww * .9), :3].reshape(-1, 3)])
        skin_c = np.median(pa, 0); diff = np.abs(c[..., :3] - skin_c).sum(2)
        inner = np.zeros(diff.shape, bool); inner[int(hh * .2):int(hh * .8), int(ww * .1):int(ww * .9)] = True
        mask = (diff > 70) & inner & (c[..., 3] > 128); ys, xs = np.where(mask)
        if len(xs) == 0: raise SystemExit(f'mulut {name}: tidak terdeteksi')
        cx_, cy_ = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
        m = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(17))
        Y, X = np.mgrid[:hh, :ww]; ell = (((X - cx_) / 62) ** 2 + ((Y - cy_) / 28) ** 2 <= 1)
        basem = np.maximum(np.asarray(m) > 0, ell).astype(np.uint8) * 255
        a_ = Image.fromarray(basem).filter(ImageFilter.GaussianBlur(6))
        rgb = (c[..., :3] * (skin_h / skin_c)).clip(0, 255); rgb = np.where(mask[..., None], c[..., :3], rgb).astype(np.uint8)
        pad = np.pad(np.dstack([rgb, np.asarray(a_)]), ((60, 60), (100, 100), (0, 0)))
        p = Image.fromarray(pad, 'RGBA').crop((int(cx_ + 25), int(cy_ + 20), int(cx_ + 175), int(cy_ + 100)))
        p = p.resize((round(p.size[0] * K_M), round(p.size[1] * K_M)), LAN)
        can = Image.new('RGBA', (120, 80), (0, 0, 0, 0)); can.alpha_composite(p, (60 - p.size[0] // 2, 40 - p.size[1] // 2)); can.save(f'{nama}_mulut_{name}.png')
    # ---------- KELOPAK ----------
    L = key(M + f'{nama}_lembar_kelopak.png'); la = np.asarray(L)[..., 3] > 128
    (ly0, ly1), = split_n(runs(la.any(1), minlen=20, gap=20), 1); lcs = split_n(runs(la[ly0:ly1].any(0), minlen=20, gap=20), 2)
    K_L = FH * (np.mean([c[1] - c[0] for c in lcs]) / (2 * 0.0))  if False else None
    eye_dx = abs(eyes[1][0] - eyes[0][0]); lid_w = np.mean([c[1] - c[0] for c in lcs])
    kel = Image.new('RGBA', (400, 500), (0, 0, 0, 0))
    # skala: jarak antar kelopak di lembar ~ jarak mata di sel (diukur dari pusat ke pusat)
    pitch_sheet = (lcs[1][0] + lcs[1][1]) / 2 - (lcs[0][0] + lcs[0][1]) / 2
    K_L = (eye_dx * FH) / pitch_sheet if pitch_sheet > 0 else 0.18
    for (x0, x1), (exx, eyy) in zip(lcs, ex):
        p = L.crop((x0 - 2, ly0 - 2, x1 + 2, ly1 + 2)); a = np.asarray(p).astype(np.float32)
        sk = a[(a[..., 3] > 200) & (a[..., 0] > 150)][:, :3]
        if len(sk):
            skin_l = np.median(sk, 0); near = (np.abs(a[..., :3] - skin_l).sum(2) < 60)[..., None]
            a[..., :3] = np.where(near, (a[..., :3] * (skin_h / skin_l)).clip(0, 255), a[..., :3])
        p = Image.fromarray(a.astype(np.uint8), 'RGBA'); p = p.resize((round(p.size[0] * K_L), round(p.size[1] * K_L)), LAN)
        kel.alpha_composite(p, (round(exx - p.size[0] / 2), round(eyy - p.size[1] / 2)))
    kel.save(f'{nama}_kelopak.png'); rep['skala']['kelopak'] = round(float(K_L), 4)
    # ---------- BADAN ----------
    head_dx = {}; info = {}
    for g in groups:
        B = np.asarray(key(M + f'{nama}_badan_{g}.png')).copy(); B[int(B.shape[0] * 0.985):, :, 3] = 0
        ba = B[..., 3] > 128; ba[:, int(ba.shape[1] * 0.93):] = False; B[..., 3] = np.where(ba, B[..., 3], 0)
        bsp = runs(ba.any(0), minlen=20, gap=40)
        if 0 < len(bsp) < 3:
            rep['peringatan'].append(f'badan_{g}: pose menyentuh ({len(bsp)} terdeteksi), dipisah di lembah; cek prev_badan.jpg')
            bsp = split_valley(ba, 3, bsp[0][0], bsp[-1][1])
        bcols = split_n(bsp, 3)
        for pose, (x0, x1) in zip(POSES[g], bcols):
            sub = B[:, max(0, x0 - 6):x1 + 6]; sa = sub[..., 3] > 128
            bx0, by0, bx1, by1 = bbox(sa); crop = Image.fromarray(sub[by0:by1, bx0:bx1], 'RGBA')
            row = sa[by1 - 45]; xs = np.where(row)[0]; cxs = (xs.min() + xs.max()) / 2 - bx0
            cc = int(bx0 + cxs); lo_, hi_ = max(0, cc - 35), cc + 35
            win = sa[:, lo_:hi_].any(1); neck = int(np.where(win)[0][0] - by0)
            nrr = np.where(sa[by0 + neck + 6, lo_:hi_])[0]
            if len(nrr) == 0: nrr = np.where(sa[by0 + neck + 12, lo_:hi_])[0]
            ncx = ((nrr.min() + nrr.max()) / 2 if len(nrr) else 35) + lo_ - bx0
            im = crop.resize((round(crop.size[0] * S), round(crop.size[1] * S)), LAN)
            can = Image.new('RGBA', (800, 1400), (0, 0, 0, 0)); ox = round(400 - cxs * S)
            if ox < 0 or ox + im.size[0] > 800: rep['peringatan'].append(f'{pose}: lebar {im.size[0]} melebihi kanvas, dipotong')
            can.alpha_composite(im, (max(ox, 0), FEET - im.size[1])); can.save(f'{nama}_badan_{pose}.png')
            nx = ox + ncx * S; ny = FEET - im.size[1] + neck * S
            head_dx[pose] = int(round(nx - 400)); info[pose] = dict(tinggi_px=int(im.size[1]), leher_y=round(ny, 1), dx=head_dx[pose])
    rep['badan'] = info
    ys_top = [v['leher_y'] for v in info.values()]
    if max(ys_top) - min(ys_top) > 40: rep['peringatan'].append('leher_y antar pose beda >40 px: ada pose miring/jongkok, cek preview')
    # ---------- character.json ----------
    cj = json.load(open(os.path.join(HERE, ref, 'character.json'), encoding='utf-8')); cj['name'] = nama
    cj['source'] = 'Google Flow, diproses dari _mentah oleh karakter/proses_karakter.py'
    cj['body']['hair_top_y_when_headed'] = HAIR_TOP; cj['body']['char_height_px'] = CHAR_H; cj['body']['head_dx'] = head_dx
    cj['head']['chin_y'] = int(round(CHIN_CANVAS))
    cj['mouth']['center_on_head'] = [int(round(mx)), int(round(my))]; cj['mouth']['paste_on_head_topleft'] = [int(round(mx)) - 60, int(round(my)) - 40]
    cj['blink']['eyes_on_head'] = [[int(round(e[0])), int(round(e[1]))] for e in ex]
    for kx in ['pose_families', 'pose_reference_catalog']: cj.pop(kx, None)
    json.dump(cj, open('character.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    # ---------- preview ----------
    BG = (110, 150, 170, 255)

    def comp(pose, expr='netral', mouth=None, blink=False):
        b = Image.open(f'{nama}_badan_{pose}.png').convert('RGBA'); h = Image.open(f'{nama}_kepala_{expr}.png').convert('RGBA')
        can = Image.new('RGBA', (800, 1400), BG); can.alpha_composite(b)
        hc = Image.new('RGBA', (400, 500), (0, 0, 0, 0)); hc.alpha_composite(h)
        if mouth: hc.alpha_composite(Image.open(f'{nama}_mulut_{mouth}.png').convert('RGBA'), tuple(cj['mouth']['paste_on_head_topleft']))
        if blink: hc.alpha_composite(Image.open(f'{nama}_kelopak.png').convert('RGBA'))
        can.alpha_composite(hc, (200 + head_dx[pose], 0)); return can
    ps = list(head_dx); sheet = Image.new('RGB', (800 * 5, 1400 * 2), BG[:3])
    for i, p in enumerate(ps): sheet.paste(comp(p).convert('RGB'), ((i % 5) * 800, (i // 5) * 1400))
    sheet.resize((1500, 1050)).save(P + 'prev_badan.jpg', quality=90)
    hs = Image.new('RGB', (2000, 1000), BG[:3])
    for i, e in enumerate(NAMES):
        c = Image.new('RGBA', (400, 500), BG); c.alpha_composite(Image.open(f'{nama}_kepala_{e}.png').convert('RGBA')); hs.paste(c.convert('RGB'), ((i % 5) * 400, (i // 5) * 500))
    hs.resize((1500, 750)).save(P + 'prev_kepala.jpg', quality=90)
    fs = Image.new('RGB', (7 * 300, 300), BG[:3])
    for i, (m, bl) in enumerate([(None, False), ('a', False), ('i', False), ('u', False), ('e', False), ('o', False), (None, True)]):
        c = comp('diam', 'netral', m, bl).crop((200, 0, 600, 400)); fs.paste(c.crop((50, 50, 350, 350)).convert('RGB'), (i * 300, 0))
    fs.save(P + 'prev_mulut.jpg', quality=90)
    json.dump(rep, open(P + 'laporan.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(json.dumps(rep, indent=1, ensure_ascii=False))


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    main(a[0], a[a.index('--ref') + 1] if '--ref' in a else 'uki', '--hijab' in a, a[a.index('--groups') + 1] if '--groups' in a else 'ABC')
