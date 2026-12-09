"""Klon kit karakter yang badannya sama; nanti tinggal buat kepalanya.

Pakai (dari folder karakter):
  py -3.12 clone_karakter.py <sumber> <baru> [--bagian badan,mulut,kelopak,kepala] [--hd] [--timpa]

Default bagian = badan,mulut,kelopak (kepala TIDAK disalin: itu yang nanti dibuat baru).
  --bagian ...  pilih bagian yang disalin (tambah 'kepala' untuk placeholder sementara)
  --hd          ikut salin hd/x2 dan hd/x4 untuk bagian yang dipilih
  --timpa       boleh menimpa file yang sudah ada (default: dilewati)
Hasil: karakter/<baru>/<baru>_badan_*.png dst. + character.json (name diganti,
note klon ditambahkan). Posisi kepala/mulut/kelopak diwarisi dari sumber; jalankan
proses_karakter.py setelah kepala baru ada untuk menghitung ulang bila perlu.
"""
import sys, os, re, json, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
KINDS = {'badan': '_badan_', 'mulut': '_mulut_', 'kelopak': '_kelopak', 'kepala': '_kepala_'}


def main(src, dst, parts, hd, overwrite):
    sd, dd = os.path.join(HERE, src), os.path.join(HERE, dst)
    if not os.path.isdir(sd): sys.exit(f'sumber tidak ada: {sd}')
    if not re.fullmatch(r'[a-z0-9_]+', dst): sys.exit('nama baru: huruf kecil/angka/_ saja')
    for p in parts:
        if p not in KINDS: sys.exit(f'bagian tidak dikenal: {p} (pilihan: {", ".join(KINDS)})')
    os.makedirs(dd, exist_ok=True)
    copied = skipped = 0
    dirs = [('', sd, dd)] + ([(f'hd/{s}', os.path.join(sd, 'hd', s), os.path.join(dd, 'hd', s)) for s in ('x2', 'x4')] if hd else [])
    for _, s_dir, d_dir in dirs:
        if not os.path.isdir(s_dir): continue
        os.makedirs(d_dir, exist_ok=True)
        for f in sorted(os.listdir(s_dir)):
            if not f.startswith(src + '_') or not f.lower().endswith('.png') or ' - Copy' in f: continue
            if not any(KINDS[p] in f for p in parts): continue
            out = os.path.join(d_dir, dst + f[len(src):])
            if os.path.exists(out) and not overwrite: skipped += 1; continue
            shutil.copy2(os.path.join(s_dir, f), out); copied += 1
    cj_path = os.path.join(dd, 'character.json')
    if not os.path.exists(cj_path) or overwrite:
        cj = json.load(open(os.path.join(sd, 'character.json'), encoding='utf-8'))
        cj['name'] = dst
        cj['source'] = f'klon dari {src} ({", ".join(parts)}); kepala dibuat terpisah'
        for k in ('body', 'head', 'mouth', 'blink'):
            if isinstance(cj.get(k), dict) and 'file' in cj[k]: cj[k]['file'] = cj[k]['file'].replace(src + '_', dst + '_')
        json.dump(cj, open(cj_path, 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    print(f'{src} -> {dst}: {copied} file disalin, {skipped} dilewati. Berikutnya: buat kepala {dst}.')


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2 or a[0].startswith('-') or a[1].startswith('-'): sys.exit(__doc__)
    parts = a[a.index('--bagian') + 1].split(',') if '--bagian' in a else ['badan', 'mulut', 'kelopak']
    main(a[0], a[1], parts, '--hd' in a, '--timpa' in a)
