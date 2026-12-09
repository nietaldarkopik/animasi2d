"""Proses sheet pose duduk/jongkok + kepala sudut 3/4 & samping dari _mentah -> karakter/<nama>/duduk/.

Pakai (dari folder karakter):  py -3.12 proses_duduk.py <nama> [--tanpa-hijab]   (tanpa kerudung: kepala sudut dijangkar di garis kerah)
Keluaran di <nama>/duduk/ (kit berdiri TIDAK disentuh):
  <nama>_<jenis>_<pose>_<sudut>.png   badan RGBA terpotong rapat (jenis: kursi|sila|jongkok)
  <nama>_kepala_<sudut>_<ekspresi>.png, <nama>_kepala_<sudut>_m_<tutup|a|i|o|kedip>.png   (sudut: 34|samping)
  duduk.json  jangkar leher/ground/tinggi per berkas + arah hadap + skala; prev_duduk.jpg  preview rakitan
Semua gambar Flow menghadap KIRI layar (walau prompt minta kanan); kanan = flip di engine.
Skala badan = skala berdiri dari character.json (sheet duduk dibuat dari acuan yang sama; neck/sweater width cocok +-10%).
"""
import sys, os, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'arum', '_proses'))
sys.path.insert(0, HERE)
from kunci import key  # noqa: E402
import proses_karakter as pk  # noqa: E402

LAN = Image.Resampling.LANCZOS
BODY_SHEETS = [  # (file, jenis, [pose per sel], [sudut per sel])
    ('duduk_kursi_depan', 'kursi', ['tegak', 'condong', 'silang'], ['depan'] * 3),
    ('duduk_kursi_34', 'kursi', ['tegak', 'condong', 'silang'], ['34'] * 3),
    ('duduk_kursi_samping', 'kursi', ['tegak', 'condong', 'silang'], ['samping'] * 3),
    ('duduk_sila_depan', 'sila', ['tegak', 'condong', 'santai'], ['depan'] * 3),
    ('duduk_sila_34', 'sila', ['tegak', 'condong', 'santai'], ['34'] * 3),
    ('duduk_sila_samping', 'sila', ['tegak', 'condong', 'santai'], ['samping'] * 3),
    ('jongkok', 'jongkok', ['jongkok'] * 3, ['depan', '34', 'samping']),
]
HEAD_SHEETS = [('lembar_kepala34', '34', ['netral', 'senang', 'kaget', 'sinis', 'sedih']),
               ('lembar_kepala_samping', 'samping', ['netral', 'senang', 'kaget', 'sinis', 'sedih']),
               ('lembar_mulut_34', '34', ['m_tutup', 'm_a', 'm_i', 'm_o', 'm_kedip']),
               ('lembar_mulut_samping', 'samping', ['m_tutup', 'm_a', 'm_i', 'm_o', 'm_kedip'])]


def split_valley(al, n, win=0.35):
    W = al.shape[1]; cnt = al.sum(0).astype(float); cuts = [0]
    for k in range(1, n):
        c = int(k * W / n); r = int(win * W / n)
        seg = cnt[c - r:c + r]; m = seg.min(); idx = np.where(seg <= m + 2)[0]
        cuts.append(int(c - r + idx[len(idx) // 2]))
    cuts.append(W)
    return [(cuts[i], cuts[i + 1]) for i in range(n)]


def label_cc(mask):
    lab = np.zeros(mask.shape, np.int32); n_ = 0; hh, ww = mask.shape
    for y0, x0 in zip(*np.where(mask)):
        if lab[y0, x0]: continue
        n_ += 1; st = [(y0, x0)]; lab[y0, x0] = n_
        while st:
            y, x = st.pop()
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < hh and 0 <= xx < ww and mask[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n_; st.append((yy, xx))
    return lab, n_


def sheet_figs(path, n):
    img = key(path); a = np.asarray(img).copy(); al = a[..., 3] > 128
    H_, W_ = al.shape
    al[int(H_ * .88):, int(W_ * .90):] = False      # watermark pojok kanan bawah saja
    al[int(H_ * .985):, :] = False
    a[..., 3] = np.where(al, a[..., 3], 0)
    rr = [s for s in pk.runs(al.any(1)) if s[1] - s[0] > 0.15 * H_]   # sheet 2 baris (mulut Uki): ambil baris atas
    if len(rr) >= 2:
        al[rr[0][1]:, :] = False; a[rr[0][1]:, :, 3] = 0
    out = []
    for (x0, x1) in split_valley(al, n):
        seg = al[:, x0:x1].copy()
        if not seg.any(): raise SystemExit(f'sel kosong di {path}')
        lab, k = label_cc(seg)
        sizes = np.bincount(lab.ravel())[1:]; main = int(np.argmax(sizes)) + 1
        keep = np.zeros_like(seg)
        for i in range(1, k + 1):
            comp = lab == i
            touches = comp[:, 0].any() or comp[:, -1].any()
            if i == main or not (touches and sizes[i - 1] < 6000): keep |= comp
        bx0, by0, bx1, by1 = pk.bbox(keep)
        crop = a[by0:by1, x0 + bx0:x0 + bx1].copy()
        crop[..., 3] = np.where(keep[by0:by1, bx0:bx1], crop[..., 3], 0)
        out.append(dict(img=crop))
    return out


def skin_mask(arr):
    r, g, b = [arr[..., i].astype(int) for i in range(3)]
    return (r - b > 45) & (r + g + b > 450) & (arr[..., 3] > 200)


def collar_of(arr, nx, top, half=4):
    """Garis kerah: akhir run kulit pertama di kolom leher (lewati garis tepi di puncak, toleransi 2 baris bayangan)."""
    r, g, b = [arr[..., i].astype(int) for i in range(3)]
    loose = (r - b > 28) & (r + g + b > 300) & (arr[..., 3] > 200)   # termasuk kulit leher yang gelap karena bayangan
    sk = loose[:, max(0, nx - half):nx + half + 1].any(1); ys = np.where(sk[top:])[0] + top
    if len(ys) == 0: return top
    y = int(ys[0]); miss = 0
    while y + 1 < len(sk) and (sk[y + 1] or miss < 7):
        y += 1; miss = 0 if sk[y] else miss + 1
    return y - miss + 1


def front_head(base, nama):
    """Kepala depan netral; bila berkas kit-px opak (latar putih, mis. Uki sejak 7 Des) pakai alpha dari hd/x4."""
    im = Image.open(os.path.join(base, f'{nama}_kepala_netral.png')).convert('RGBA')
    hdp = os.path.join(base, 'hd', 'x4', f'{nama}_kepala_netral.png')
    if (np.asarray(im)[..., 3] > 20).mean() > 0.95 and os.path.exists(hdp):
        im = Image.open(hdp).convert('RGBA').resize(im.size, LAN)
    return im


def collar_head(arr, nx, half=4):
    """Garis kerah kepala sudut: akhir kulit leher di kolom leher; celah garis mulut/dagu (<=7% tinggi) dilompati."""
    r, g, b = [arr[..., i].astype(int) for i in range(3)]
    loose = (r - b > 28) & (r + g + b > 300) & (arr[..., 3] > 200)
    ys = np.where(loose[:, max(0, nx - half):nx + half + 1].any(1))[0]
    if len(ys) == 0: return arr.shape[0] - 1
    gap = max(7, int(0.07 * arr.shape[0])); end = int(ys[0])
    for y in ys[1:]:
        if y - end > gap and end > 0.6 * arr.shape[0]: break   # mulut terbuka (kaget) memutus kolom lebih panjang di wajah
        end = int(y)
    return end + 1


def neck_end(arr):
    """(x, y) ujung bawah kulit leher pada kepala tanpa kerudung: baris kulit terbawah (>=4 px) yang tersambung ke wajah.
    Tahan terhadap kuncir/rambut panjang yang menjuntai di bawah kepala profil."""
    sk = skin_mask(arr); rows = np.where(sk.sum(1) >= 4)[0]
    if len(rows) == 0: return arr.shape[1] // 2, arr.shape[0] - 1
    gap = max(7, int(0.07 * arr.shape[0])); end = int(rows[0])
    for y in rows[1:]:
        if y - end > gap and end > 0.6 * (rows[-1] - rows[0]) + rows[0]: break
        end = int(y)
    xs = np.where(sk[max(0, end - 12):end + 1].any(0))[0]
    return (int(xs.mean()) if len(xs) else arr.shape[1] // 2), end + 1


def tempel_mulut(out, nama, ang, rep):
    """Lembar mulut yang gambarnya cacat (mis. kuncir terpotong datar): kepala m_* dibuat ulang = kepala ekspresi netral (utuh)
    + tambalan area yang berubah (mulut/mata) dari lembar mulut, digeser ke posisi wajah netral (korelasi fase, area wajah)."""
    bn = f'{nama}_kepala_{ang}_netral.png'
    if bn not in rep['berkas']: return
    base = np.asarray(Image.open(os.path.join(out, bn)).convert('RGBA')).astype(np.float32)
    src_dir = os.path.join(out, '_mulut_asli'); os.makedirs(src_dir, exist_ok=True)   # salinan lembar mulut asli (berkas di out/ ditimpa)
    for st in ['m_tutup', 'm_a', 'm_i', 'm_o', 'm_kedip']:
        fnm = f'{nama}_kepala_{ang}_{st}.png'
        if fnm in rep['berkas']: Image.open(os.path.join(out, fnm)).save(os.path.join(src_dir, fnm))
    ref_n = f'{nama}_kepala_{ang}_m_tutup.png'; ref = np.asarray(Image.open(os.path.join(src_dir, ref_n)).convert('RGBA')).astype(np.float32)
    H = max(base.shape[0], ref.shape[0]); W = max(base.shape[1], ref.shape[1])
    def pad(a): z = np.zeros((H, W, 4), np.float32); z[:a.shape[0], :a.shape[1]] = a; return z
    B, R = pad(base), pad(ref)
    def lum(a): return (a[..., :3].mean(2) * (a[..., 3] > 128))[: int(H * 0.62)]   # wajah + rambut atas
    def offs(A, Bb):   # geseran (dy, dx) yang menempatkan Bb di atas A (korelasi fase)
        fa, fb = np.fft.fft2(lum(A)), np.fft.fft2(lum(Bb)); cps = fa * np.conj(fb); cps /= np.abs(cps) + 1e-9
        corr = np.fft.ifft2(cps).real; y, x = np.unravel_index(np.argmax(corr), corr.shape); hh, ww = corr.shape
        return (y - hh if y > hh // 2 else y), (x - ww if x > ww // 2 else x)
    def roll(a, o): return np.roll(np.roll(a, o[0], 0), o[1], 1)
    dy, dx = offs(B, R)
    def shift(a): return roll(a, (dy, dx))
    R2 = shift(R)
    for st in ['m_tutup', 'm_a', 'm_i', 'm_o', 'm_kedip']:
        fnm = f'{nama}_kepala_{ang}_{st}.png'
        if fnm not in rep['berkas']: continue
        S0 = pad(np.asarray(Image.open(os.path.join(src_dir, fnm)).convert('RGBA')).astype(np.float32))
        S = shift(roll(S0, offs(R, S0)))   # sejajarkan dulu ke m_tutup (sel Flow tidak sejajar), lalu ke wajah netral
        if st == 'm_tutup': mask = np.zeros((H, W), np.float32)
        else:
            d = np.abs(S[..., :3] - R2[..., :3]).mean(2) * (S[..., 3] > 128)
            m = (d > 28); m[int(H * 0.62):] = False
            lab, k = label_cc(m)   # pilih komponen: mata (kedip) = di atas garis mata; mulut (a/i/o) = komponen terbawah saja
            if k:
                cy = [np.where(lab == i)[0].mean() for i in range(1, k + 1)]; sz = np.bincount(lab.ravel())[1:]
                Hh = ref.shape[0]   # tinggi kepala lembar mulut (bukan kanvas pad)
                if st == 'm_kedip': keep = [i for i in range(k) if sz[i] >= 40 and 0.25 * Hh <= cy[i] <= 0.42 * Hh]          # mata
                else: band = [i for i in range(k) if 0.40 * Hh <= cy[i] <= 0.58 * Hh]; keep = [max(band, key=lambda i: sz[i])] if band else []   # mulut = komponen terbesar di pita wajah bawah
                m = np.isin(lab, [i + 1 for i in keep])
            m = m.astype(np.float32)
            from PIL import ImageFilter
            mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))
            mask = np.asarray(mi).astype(np.float32) / 255
        o = B.copy(); o[..., :3] = B[..., :3] * (1 - mask[..., None]) + S[..., :3] * mask[..., None]
        im = Image.fromarray(np.clip(o[:base.shape[0], :base.shape[1]], 0, 255).astype(np.uint8), 'RGBA'); im.save(os.path.join(out, fnm))
        v = rep['berkas'][fnm]; v['ukuran'] = list(im.size); v['jangkar_leher'] = list(rep['berkas'][bn]['jangkar_leher']); v['tempel'] = [int(dx), int(dy)]
    rep['peringatan'].append(f'{ang}: kepala mulut dibuat dari kepala netral + tambalan mulut/mata (geser {dx},{dy})')


def main(nama, hijab=True):
    base = os.path.join(HERE, nama); M = os.path.join(base, '_mentah') + os.sep
    out = os.path.join(base, 'duduk'); os.makedirs(out, exist_ok=True)
    cj = json.load(open(os.path.join(base, 'character.json'), encoding='utf-8'))
    # skala berdiri dari acuan (sama dengan proses_karakter)
    A = np.asarray(key(M + f'{nama}_acuan.png')); al = A[..., 3] > 128
    al[:, int(al.shape[1] * .93):] = False; al[int(al.shape[0] * .97):, :] = False
    rs = pk.runs(al.any(0))   # acuan lama (Uki) berisi 1 figur saja: pakai figur terlebar
    cols = pk.split_n(rs, 3)[0] if len(rs) >= 3 else max(rs, key=lambda s: s[1] - s[0])
    fig = al[:, cols[0]:cols[1]]; _, ay0, _, ay1 = pk.bbox(fig)
    S = 1300.0 / (ay1 - ay0)
    chin_front = cj['head']['chin_y']; front_h = None
    # tinggi kepala depan (puncak -> bawah drape) di kanvas: dari berkas kepala netral
    hf = np.asarray(front_head(base, nama))[..., 3] > 20
    ys = np.where(hf.any(1))[0]; front_h = int(ys[-1] - ys[0] + 1)
    # offset kerah: pada kit depan, berapa piksel drape kepala turun di bawah garis kerah badan (dipakai ulang untuk semua sudut)
    bd = np.asarray(Image.open(os.path.join(base, f'{nama}_badan_diam.png')).convert('RGBA'))
    colx = 400 + cj['body']['head_dx']['diam']
    top_ = int(np.where(bd[..., 3] > 128)[0].min()); collar_front = collar_of(bd, colx, top_); drape_bottom_front = int(ys[-1])
    OFF = drape_bottom_front - collar_front
    TC_FRONT = collar_front - int(ys[0]); HIJAB = hijab
    rep = dict(skala_badan=round(S, 4), offset_kerah=OFF, tinggi_kepala_depan=front_h, berkas={}, peringatan=[], arah_hadap='kiri')
    # ---------- PENGATURAN MANUAL (arah hadap + skala) ----------
    atur_path = os.path.join(out, 'atur.json')
    atur = json.load(open(atur_path, encoding='utf-8')) if os.path.exists(atur_path) else {}
    ov_hadap = atur.get('hadap', {}); ov_skala = atur.get('skala_x', {})
    # ---------- BADAN ----------
    import hashlib
    def md5(path): return hashlib.md5(open(path, 'rb').read()).hexdigest()
    seen = {}; FRONT = {}   # FRONT[jenis] = (skala_kanvas, lebar_leher) dari sheet tampak depan
    # lebar bahu referensi pada kit berdiri (kanvas): lebar siluet 25 sheet-px (= 25*S) di bawah garis kerah
    H_STD = 1375 - collar_front; RATIO = {'kursi': 0.73, 'sila': 0.45, 'jongkok': 0.52}
    rep['tinggi_berdiri_tanpa_kepala'] = H_STD

    def prep(c, view):
        """Ukur leher/hadap dalam piksel sheet. Kembalikan dict; c bisa dicermin kemudian."""
        h, w = c.shape[:2]; top = int(np.where(c[..., 3] > 128)[0].min()); r, g, b = [c[..., i].astype(int) for i in range(3)]
        loose = (r - b > 28) & (r + g + b > 300) & (c[..., 3] > 200)
        xs = np.where(loose[top:top + 24].any(0))[0]; nx = int(xs.mean()) if len(xs) else w // 2
        nw = max(int(np.ptp(np.where(loose[y])[0]) + 1) if loose[y].any() else 0 for y in range(top + 10, min(h, top + 30)))
        collar = collar_of(c, nx, top); y2 = min(h - 1, collar + 25); sw = int((c[y2, :, 3] > 128).sum())
        low = c[int(h * .55):, :, 3] > 128; cxl = float(np.where(low)[1].mean()) if low.any() else nx
        xsall = np.where((c[..., 3] > 128).any(0))[0]; ext_l, ext_r = nx - xsall.min(), xsall.max() - nx   # lutut/kaki menjorok ke arah hadap
        vote = (-1 if cxl < nx - 0.03 * w else (1 if cxl > nx + 0.03 * w else 0)) + (-1 if ext_l > 1.25 * ext_r else (1 if ext_r > 1.25 * ext_l else 0))
        face = 'depan' if view == 'depan' else ('kiri' if vote < 0 else ('kanan' if vote > 0 else 'ambigu'))
        return dict(nx=nx, neck_w=nw, shoulder_w=sw, hadap=face)

    for fname, jenis, poses, views in BODY_SHEETS:
        p = M + f'{nama}_{fname}.png'
        if not os.path.exists(p): rep['peringatan'].append(f'{fname}: tidak ada di _mentah (dilewati)'); continue
        hsh = md5(p)
        if hsh in seen:
            rep['peringatan'].append(f'{fname}: berkas IDENTIK dengan {seen[hsh]} (salah simpan?), dilewati; simpan ulang gambar yang benar'); continue
        seen[hsh] = fname
        figs = [fg['img'] for fg in sheet_figs(p, 3)]; info = [prep(c, v) for c, v in zip(figs, views)]
        # skala: tinggi badan tanpa kepala (leher -> tanah) dikunci ke rasio tinggi berdiri per jenis pose (antropometri: kursi 0.73, sila 0.45, jongkok 0.52)
        hts = [int(np.ptp(np.where((c[..., 3] > 128).any(1))[0]) + 1) for c in figs]
        sheet_sc = RATIO[jenis] * H_STD / float(np.median(hts)) * float(ov_skala.get(fname, 1.0))
        # arah hadap: sel yang yakin menentukan suara sheet; sel ambigu mengikuti mayoritas sheet, lalu default 'kiri'
        conf = [x['hadap'] for x in info if x['hadap'] in ('kiri', 'kanan')]
        sheet_dir = max(sorted(set(conf)), key=conf.count) if conf else 'kiri'   # seri -> 'kanan' < 'kiri' urut tetap (deterministik)
        for c, inf, pose, view in zip(figs, info, poses, views):
            fn = f'{nama}_{jenis}_{pose}_{view}.png' if jenis != 'jongkok' else f'{nama}_jongkok_{view}.png'
            if view == 'depan': hd_final, src = 'depan', 'sel depan'
            elif fn in ov_hadap: hd_final, src = ov_hadap[fn], 'manual'
            elif inf['hadap'] in ('kiri', 'kanan'): hd_final, src = inf['hadap'], 'deteksi'
            else: hd_final, src = sheet_dir, ('mayoritas sheet' if conf else 'default kiri'); rep['peringatan'].append(f'{fn}: arah hadap tidak terdeteksi, dipakai {hd_final} ({src}); cek preview/atur.json')
            mirrored = hd_final == 'kanan'
            if mirrored: c = np.ascontiguousarray(c[:, ::-1])
            h, w = c.shape[:2]
            im = Image.fromarray(c, 'RGBA').resize((round(w * sheet_sc), round(h * sheet_sc)), LAN)
            arr = np.asarray(im); sk = skin_mask(arr); top = int(np.where(arr[..., 3] > 128)[0].min())
            band = sk[top:top + 24]; xs = np.where(band.any(0))[0]
            if len(xs) == 0: rep['peringatan'].append(f'{fname}/{pose}: leher tidak terdeteksi'); nx = arr.shape[1] // 2
            else: nx = int(xs.mean())
            collar = collar_of(arr, nx, top)
            im.save(os.path.join(out, fn))
            rep['berkas'][fn] = dict(tipe='badan', jenis=jenis, pose=pose, sudut=view, ukuran=list(im.size), leher=[nx, collar], leher_atas=[nx, top], tanah_y=im.size[1] - 1,
                                     hadap_asli=hd_final, sumber_hadap=src, dicermin=bool(mirrored), hadap='kiri' if view != 'depan' else 'depan', skala=round(float(sheet_sc), 4), sheet=fname)
    # ---------- KEPALA ----------
    for fname, ang, names in HEAD_SHEETS:
        p = M + f'{nama}_{fname}.png'
        if not os.path.exists(p): rep['peringatan'].append(f'{fname}: tidak ada (dilewati)'); continue
        figs = sheet_figs(p, 5)
        hs = [f['img'].shape[0] for f in figs]; FH = front_h / float(np.median(hs))
        if not HIJAB:   # tanpa kerudung: skala = puncak rambut -> garis kerah, disamakan dengan rakitan depan
            def tc(c):
                top_ = int(np.where(c[..., 3] > 128)[0].min()); return neck_end(c)[1] - top_
            FH = TC_FRONT / float(np.median([tc(f['img']) for f in figs]))
        FH *= float(atur.get('skala_kepala', 1.0))
        for fg, nm in zip(figs, names):
            c = fg['img']; ska = skin_mask(c); aa = c[..., 3] > 128
            if ska.sum() > 50:
                face_cx = float(np.where(ska)[1].mean()); body_cx = float(np.where(aa)[1].mean()); hd = 'kiri' if face_cx < body_cx else 'kanan'
            else: hd = 'ambigu'
            fnk = f'{nama}_kepala_{ang}_{nm}.png'
            if fnk in ov_hadap: hd = ov_hadap[fnk]
            elif hd == 'ambigu': hd = 'kiri'; rep['peringatan'].append(f'{fnk}: arah hadap tidak terdeteksi, dipakai kiri')
            mirrored = hd == 'kanan'
            if mirrored: c = np.ascontiguousarray(c[:, ::-1])
            h, w = c.shape[:2]
            im = Image.fromarray(c, 'RGBA').resize((round(w * FH), round(h * FH)), LAN); arr = np.asarray(im)
            sk = skin_mask(arr); rc = sk.sum(1); ok = np.where(rc >= 6)[0]; ok = ok[ok < 0.8 * arr.shape[0]]
            chin = int(ok.max()) if len(ok) else int(0.6 * arr.shape[0])
            band = arr[min(arr.shape[0] - 1, chin + 8):min(arr.shape[0], chin + 40), :, 3] > 128
            xs = np.where(band.any(0))[0]; ax = int(xs.mean()) if len(xs) else arr.shape[1] // 2
            ay = arr.shape[0] - 1 - OFF
            if not HIJAB:   # jangkar = titik akhir kulit leher (garis kerah) kepala sudut, cocok dengan garis kerah badan
                ax, ay = neck_end(arr)
            fn = f'{nama}_kepala_{ang}_{nm}.png'; im.save(os.path.join(out, fn))
            rep['berkas'][fn] = dict(tipe='kepala', sudut=ang, ukuran=list(im.size), dagu_y=chin, jangkar_leher=[ax, ay], skala=round(FH, 4), hadap_asli=hd, dicermin=bool(mirrored), hadap='kiri')
    for ang in atur.get('mulut_tempel', []):
        tempel_mulut(out, nama, ang, rep)
    if not hijab:   # jangkar menyimpang (>4% dari median sheet yang sama) -> pakai median: kepala tidak naik-turun saat ditukar
        for fname, ang, names in HEAD_SHEETS:
            ks = [f'{nama}_kepala_{ang}_{nm}.png' for nm in names if f'{nama}_kepala_{ang}_{nm}.png' in rep['berkas']]
            if len(ks) < 3: continue
            med = float(np.median([rep['berkas'][k]['jangkar_leher'][1] for k in ks]))
            for k in ks:
                v = rep['berkas'][k]
                if abs(v['jangkar_leher'][1] - med) > 0.04 * v["ukuran"][1]:
                    rep['peringatan'].append(f"{k}: jangkar leher y {v['jangkar_leher'][1]} -> median {int(med)}"); v['jangkar_leher'][1] = int(med)
    rep['kepala_depan'] = dict(jangkar_leher=[200, drape_bottom_front - OFF], ukuran=[400, 400])
    json.dump(rep, open(os.path.join(out, 'duduk.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    if not os.path.exists(atur_path):
        json.dump({'_catatan': "hadap: {'<berkas hasil>.png': 'kiri'|'kanan'} = arah hadap ASLI gambar (kanan = dicermin ke kiri). skala_x: {'<nama sheet>': 1.1} = pengali skala badan sheet itu. Jalankan proses_duduk.py lagi setelah mengubah.",
                   'hadap': {}, 'skala_x': {}}, open(atur_path, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    # ---------- PREVIEW ----------
    BG = (110, 150, 170, 255)
    items = [(k, v) for k, v in rep['berkas'].items() if v['tipe'] == 'badan']
    cells = []
    for fn, v in items:
        b = Image.open(os.path.join(out, fn)).convert('RGBA')
        ang = v['sudut']
        if ang == 'depan':
            hd = front_head(base, nama); hax, hay = rep['kepala_depan']['jangkar_leher']
        else:
            hn = f'{nama}_kepala_{ang}_netral.png'
            if hn not in rep['berkas']: continue
            hd = Image.open(os.path.join(out, hn)).convert('RGBA'); hax, hay = rep['berkas'][hn]['jangkar_leher']
        # kanvas: tempel kepala sehingga jangkar kepala = leher badan
        nx, ny = v['leher']; PADT = 420
        can = Image.new('RGBA', (b.size[0] + 400, b.size[1] + PADT), BG)
        ox, oy = 200, PADT
        can.alpha_composite(b, (ox, oy))
        can.alpha_composite(hd, (ox + nx - hax, oy + ny - hay))
        from PIL import ImageDraw
        dr = ImageDraw.Draw(can); lab = f"{fn.replace(nama + '_', '').replace('.png', '')}  hadap:{v.get('hadap_asli', '-')}{' MIRROR' if v.get('dicermin') else ''} ({v.get('sumber_hadap', '')})  x{v.get('skala', '')}"
        dr.rectangle((0, 0, can.size[0], 34), fill=(0, 0, 0, 255)); dr.text((6, 8), lab, fill=(255, 255, 0, 255))
        cells.append(can)
    if cells:
        CW, CH = 560, 760; cols_ = 6; rows_ = (len(cells) + cols_ - 1) // cols_
        sheet = Image.new('RGB', (CW * cols_, CH * rows_), BG[:3])
        for i, c in enumerate(cells):
            s = min(CW / c.size[0], CH / c.size[1]); t = c.resize((int(c.size[0] * s), int(c.size[1] * s)), LAN)
            sheet.paste(t.convert('RGB'), ((i % cols_) * CW, (i // cols_) * CH))
        sheet.resize((sheet.size[0] // 2, sheet.size[1] // 2), LAN).save(os.path.join(out, 'prev_duduk.jpg'), quality=90)
    hs_ = [(k, v) for k, v in rep['berkas'].items() if v['tipe'] == 'kepala']
    if hs_:
        hsheet = Image.new('RGB', (5 * 300, ((len(hs_) + 4) // 5) * 300), BG[:3])
        for i, (k, v) in enumerate(hs_):
            im = Image.open(os.path.join(out, k)).convert('RGBA'); s = min(290 / im.size[0], 290 / im.size[1])
            im = im.resize((int(im.size[0] * s), int(im.size[1] * s)), LAN); c = Image.new('RGBA', (300, 300), BG); c.alpha_composite(im, (5, 5)); hsheet.paste(c.convert('RGB'), ((i % 5) * 300, (i // 5) * 300))
        hsheet.save(os.path.join(out, 'prev_kepala_sudut.jpg'), quality=90)
    print(json.dumps({k: v for k, v in rep.items() if k != 'berkas'}, indent=1, ensure_ascii=False)); print(len(rep['berkas']), 'berkas')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    main(a[0], '--tanpa-hijab' not in a)
