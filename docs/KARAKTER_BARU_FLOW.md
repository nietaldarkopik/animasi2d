# Karakter Baru dengan Google Flow — Dokumentasi

Pipeline membuat karakter animasi2d baru (gaya anime cel-shade, kunci hijau) dari prompt Google Flow sampai kit siap render, ditambah rencana pose duduk/jongkok dan format video webcam. Semua skrip ada di `karakter/`, dijalankan dengan `py -3.12` (numpy + PIL).

Skill terkait: `karakter-kit-flow` (proses `_mentah` jadi kit) dan `animasi2d-film-gpu` (film, lihat `references/webcam-hybrid.md`).

---

## 1. Alur ringkas

```
buat_prompt_flow.py  ->  Flow (generate manual)  ->  karakter/<nama>/_mentah/
        ->  proses_karakter.py  ->  kit 25 file + character.json
        ->  upscale_chars.sh (GPU)  ->  daftar suara di film/build.py  ->  render uji
```

| Langkah | Perintah / tindakan | Hasil |
|---|---|---|
| 1. Buat prompt | `py -3.12 karakter/buat_prompt_flow.py <nama> "<deskripsi Inggris>"` | `karakter/PROMPT_FLOW_<nama>.txt` |
| 2. Generate di Flow | Salin tiap blok `##### GENERATE n`, lampirkan file yang disebut | PNG di `karakter/<nama>/_mentah/` |
| 3. Proses | `py -3.12 karakter/proses_karakter.py <nama>` (atau bilang "proses karakter <nama>") | 25 aset + `character.json` + preview |
| 4. Cek | Lihat `_proses/prev_*.jpg` dan `laporan.json` | daftar masalah |
| 5. Suara | tambah baris di `VOICES` pada `film/build.py` | edge-tts fallback |
| 6. HD | `bash film/upscale_chars.sh <nama>` (GPU, ±7 menit) | `karakter/<nama>/hd/x4`, `hd/x2` |
| 7. Uji | render 1 frame bersama karakter lain | cek tinggi, warna, mulut |

Jalankan perintah dari folder `C:\wamp64\www\animasi2d`; di dalam folder `karakter` buang awalan `karakter/` (kesalahan umum: `karakter\karakter\...`).

---

## 2. Prompt builder (`buat_prompt_flow.py`)

### Paket A — kit berdiri (karakter baru)
| # | Isi | Lampiran | Simpan sebagai |
|---|---|---|---|
| 0 | Lembar desain 3 tampak (depan, 3/4, belakang). Buat 4 variasi, pilih satu | `karakter/uki/_mentah/uki_acuan.png` (hanya patokan proporsi dan garis) | `<nama>_lembar.png` |
| 1 | Acuan satu figur, tampak depan | lembar desain | `<nama>_acuan.png` |
| 2 | Kepala 5×2, 10 ekspresi | acuan | `<nama>_lembar_kepala.png` |
| 3-5 | Badan tanpa kepala, 9 pose (3 sheet × 3 pose) | acuan | `<nama>_badan_A/B/C.png` |
| 6 | Mulut a/i/u/e/o | acuan | `<nama>_lembar_mulut.png` |
| 7 | Kelopak (kedip) | acuan | `<nama>_lembar_kelopak.png` |
| 8-9 | Opsional: kepala dan badan 3/4 | acuan | `<nama>_lembar_kepala34.png`, `<nama>_badan_34.png` |

Urutan wajib: 0 → 1 → (2 sampai 9 boleh dikirim berturut-turut tanpa menunggu). Satu lembar desain dipilih lalu tidak diganti.

### Kunci konsistensi
- Deskripsi karakter disalin identik ke semua generate (generator yang menjamin).
- Acuan dilampirkan tiap kali; maksimal 3 pose per gambar.
- Blok proporsi: ~8 kepala, kepala kecil, kaki ±55% tinggi, bahu sempit, "NOT chibi / NOT stubby". Tanpa blok ini Flow membuat karakter buntet (~5,5 kepala).
- Mata "medium-sized" (bukan "large expressive") agar tidak imut/besar kepala.
- Sheet badan: "strict FRONT view" dan "kepala, kerudung, rambut sama sekali tidak ada, berakhir di leher polos di atas kerah".

### Paket B — pose duduk/jongkok (karakter lama dan baru)
```
py -3.12 karakter/buat_prompt_flow.py <nama> "<deskripsi atau ->" --duduk [--acuan file.png]
```
Menghasilkan `PROMPT_FLOW_<nama>_duduk.txt` (modul `prompt_duduk.py`). Kit berdiri tidak diubah; proporsi dan mata mengikuti acuan ("IDENTICAL to the attached reference"), jadi Uki tetap 6,5 kepala.

| # | Isi | Sudut | Simpan sebagai |
|---|---|---|---|
| 10-12 | Duduk di kursi, 3 pose/sheet: tegak, condong ke depan, bersandar tangan silang | depan, 3/4, samping | `<nama>_duduk_kursi_depan/34/samping.png` |
| 13-15 | Duduk bersila, 3 pose/sheet: tegak tangan di lutut, condong ke depan, santai satu tangan bertumpu ke belakang | depan, 3/4, samping | `<nama>_duduk_sila_depan/34/samping.png` |
| 16 | Jongkok (anatomi eksplisit, lihat tabel masalah) | depan, 3/4, samping (satu sheet) | `<nama>_jongkok.png` |
| 17 | Kepala 5 ekspresi (lewati jika #8 sudah ada) | 3/4 | `<nama>_lembar_kepala34.png` |
| 18 | Kepala 5 ekspresi | samping | `<nama>_lembar_kepala_samping.png` |
| 19-20 | **Kepala penuh** 5 keadaan: mulut tutup, 'ah', 'ee', 'oo', kedip (bukan close-up mulut) | 3/4, samping | `<nama>_lembar_mulut_34/samping.png` |
| 21 | Prop kursi sekolah (sekali, tanpa karakter) | depan, 3/4, samping | `kursi_sekolah.png` |

Badan digambar tanpa kursi dan tanpa lantai (kursi = prop terpisah). 3/4 dan samping menghadap kanan; kiri = flip.

**Kenapa mulut 3/4 dan samping berupa kepala penuh:** pada tampak depan mulut bisa ditempel kecil di atas kepala. Pada tampak samping/3-4, bibir, dagu, dan siluet wajah berubah saat mulut terbuka, jadi tempelan menghasilkan garis ganda. Engine mengganti seluruh kepala per keadaan mulut. Versi awal prompt (close-up mulut) menghasilkan potongan wajah bawah dan tidak dipakai.

### Karakter lama (Uki, Arum, Riska, Seni): tidak dibangun ulang
- File prompt sudah dibuat: `PROMPT_FLOW_{uki,arum,riska,seni,ujang,devi}_duduk.txt`.
- Acuan yang dilampirkan: `uki_acuan.png`, `arum_acuan.png`, `riska_acuan_kit.png`, `seni_acuan_kit.png` (dirakit dari badan diam + kepala netral di atas hijau, karena Riska dan Seni tidak punya acuan sendiri), `ujang_acuan.png`, `devi_acuan.png`.
- Uki sudah punya referensi duduk 3/4 di `karakter/uki/poses/sitting/references/` (8 gambar, belum terpasang di engine).

### Karakter yang sudah dibuat promptnya
Paket A: Bima, Dewi, Rangga, Citra, Pak Danu, Ujang, Devi (`PROMPT_FLOW_<nama>.txt`). Deskripsi harus cocok dengan ide ceritanya; ubah lewat perintah di atas.

---

## 3. Pemroses (`proses_karakter.py`)

```
py -3.12 proses_karakter.py <nama> [--ref uki] [--hijab] [--groups ABC]
```

Syarat file di `_mentah/`: `<nama>_acuan`, `_lembar_kepala`, `_badan_A`, `_badan_B`, `_badan_C`, `_lembar_mulut`, `_lembar_kelopak` (.png).

Yang dilakukan otomatis:
1. Kunci hijau, deteksi sel grid (kepala 5×2, badan 3, mulut 5, kelopak 2).
2. Skala badan dari tinggi figur di acuan (tinggi 1300 px, kaki y=1375, kanvas 800×1400); skala kepala dari rasio kepala/tinggi.
3. Potong leher mengikuti garis rahang asli (garis tepi dipertahankan) dan simpan kepala 400×400.
4. Deteksi mata (komponen putih mata) dan posisi mulut; mulut 120×80 dengan warna kulit disamakan; kelopak 400×400.
5. Badan: leher, `head_dx` per pose, preview.
6. Tulis `character.json` (salinan skema Uki) dan `_proses/laporan.json`.

Opsi:
- `--hijab`: kepala tidak dipotong di rahang (kerudung utuh sampai drape di dada), skala dari tinggi drape, mata hanya dicari di dalam bingkai wajah.
- `--groups AB`: proses sebagian (mis. sheet C belum ada). Pose yang belum ada tidak boleh dipakai di naskah.

Keluaran: `<nama>_kepala_*.png` (10), `_badan_*.png` (9), `_mulut_*.png` (5), `_kelopak.png`, `character.json`, `_proses/laporan.json`, `prev_badan.jpg`, `prev_kepala.jpg`, `prev_mulut.jpg`.

### Klon karakter berbadan sama (`clone_karakter.py`)
Bila karakter baru memakai badan, mulut, dan kelopak yang sama dengan karakter lama (hanya kepala berbeda, seperti Riska/Arum/Seni), salin dulu kitnya lalu buat kepalanya saja.

```
py -3.12 karakter/clone_karakter.py <sumber> <baru> [--hd] [--bagian badan,mulut,kelopak,kepala] [--timpa]
```

| Opsi | Arti |
|---|---|
| `--bagian` | Bagian yang disalin. Default `badan,mulut,kelopak`. Tambah `kepala` hanya untuk placeholder sementara |
| `--hd` | Ikut menyalin `hd/x2` dan `hd/x4` (tidak perlu upscale ulang) |
| `--timpa` | Timpa file yang sudah ada. Tanpa opsi ini file yang ada dilewati |

- Nama baru hanya huruf kecil, angka, dan `_`.
- Berkas diberi nama `<baru>_...`; `character.json` disalin dengan `name`, `source`, dan pola `file` diganti. Berkas `... - Copy` diabaikan.
- Posisi kepala (`chin_y`), mulut, dan mata/kelopak diwarisi dari sumber. Kepala di kit ini sudah termasuk leher dan kerah, jadi kepala baru harus pas dengan badan sumber.
- Alur: klon -> buat prompt dan sheet kepala di Flow (Paket A langkah 2 saja) -> proses kepala -> periksa preview. Bila posisi meleset, hitung ulang dengan `proses_karakter.py` memakai `--ref <sumber>`.
- Tidak mengubah apa pun di folder sumber.

### Cara memeriksa hasil
- Buka ketiga preview (berrasio benar, 1500×1050 untuk badan). Preview lama yang diperkecil ke 1500×525 membuat figur tampak gepeng.
- Baca `laporan.json`: `peringatan`, `dagu_sel`, `mata_sel`, `leher_y` per pose (beda >40 px antar pose = ada pose miring).
- Periksa: kepala menempel di leher tanpa celah, potongan dagu bersih, mulut di tempat mulut asli dan tanpa mulut ganda, kelopak menutup mata.


### Pemroses pose duduk (`proses_duduk.py`)
```
py -3.12 karakter/proses_duduk.py <nama>
```
Membaca sheet `_duduk_*`, `_jongkok`, `_lembar_kepala34`, `_lembar_kepala_samping`, `_lembar_mulut_34/samping` dari `_mentah` (yang tidak ada dilewati dan dicatat di laporan). Hasil ke `karakter/<nama>/duduk/` (kit berdiri tidak disentuh):
- `<nama>_<kursi|sila>_<tegak|condong|silang|santai>_<depan|34|samping>.png`, `<nama>_jongkok_<sudut>.png`: badan RGBA terpotong rapat.
- `<nama>_kepala_<34|samping>_<netral|senang|kaget|sinis|sedih>.png` dan `..._m_<tutup|a|i|o|kedip>.png`: kepala penuh per sudut dan keadaan mulut.
- `duduk.json`: ukuran, jangkar leher/kerah, tanah_y, jangkar kepala, skala, `arah_hadap`.
- `prev_duduk.jpg`, `prev_kepala_sudut.jpg`: preview rakitan kepala+badan.

Cara kerja:
- Pisah sel dengan lembah kolom (bukan runs, karena figur sering bersentuhan), buang pecahan tetangga di tepi sel.
- **Skala badan per sheet** dikunci ke tinggi leher-ke-tanah: rasio dari tinggi berdiri tanpa kepala (kursi 0,73, bersila 0,45, jongkok 0,52). Skala berdiri tidak boleh dipakai untuk pose duduk: figur jongkok di sheet Flow digambar jauh lebih besar daripada yang berdiri, sehingga kepala tampak mengecil. Ukuran kepala sudut dikunci ke tinggi kepala depan.
- **Arah hadap per sel** dideteksi dari sebaran massa tubuh bawah dan jangkauan kaki/lutut relatif terhadap leher (kepala dari posisi kulit wajah dibanding pusat siluet). Semua hasil dinormalkan **menghadap kiri**: yang menghadap kanan dicermin otomatis (jangkar leher ikut dicermin). Sel ambigu mengikuti mayoritas sheet, lalu default kiri, dan ditulis di `peringatan`.
- Kepala dipasang dengan offset kerah yang diukur dari kit depan.
- `duduk.json` mencatat per berkas: `hadap_asli`, `sumber_hadap` (deteksi/manual/mayoritas sheet/default), `dicermin`, `skala`, `sheet`.
- Preview `prev_duduk.jpg` diberi label kuning per sel: pose, arah hadap, MIRROR bila dicermin, dan skala.

**Pengaturan manual** (`karakter/<nama>/duduk/atur.json`, dibuat otomatis, jalankan ulang `proses_duduk.py` setelah mengubah):
```
{"hadap":   {"devi_jongkok_34.png": "kanan"},   # arah hadap ASLI gambar; kanan = dicermin ke kiri
 "skala_x": {"jongkok": 1.15}}                  # pengali skala badan satu sheet (nama sheet, mis. duduk_sila_34)
```
Semua gambar Flow menghadap kiri atau kanan tanpa aturan tetap (dalam satu sheet pun bisa campur, mis. pose "santai" bersila menghadap kanan), jadi cek label di preview.

---

## 4. Masalah umum dan perbaikan

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Karakter buntet/pendek dibanding Uki | Prompt "6.5 heads" membuat Flow menggambar ~5,5 kepala | Pakai prompt terbaru (blok proporsi 8 kepala) dan lampiran Uki di generate 0; tambahkan "taller and slimmer, legs longer, head smaller" |
| Badan miring 3/4 padahal harus depan | Acuan berupa lembar 3-view | Lampirkan crop figur depan saja; prompt memuat "strict FRONT view" |
| Sheet badan ada kepala/kerudung | Flow mengabaikan "NO HEAD" | Generate ulang dengan kalimat "head AND any hijab are completely absent" |
| Takik/sisa kulit di dagu (bingung, sombong) | Wajah miring atau dagu terangkat | Terima jika tertutup leher saat render; kalau tidak, setel dagu per sel di `chins` |
| Kepala 3/4 atau samping terpotong (belakang kerudung/rambut hilang) | Kepala berkerudung profil lebar; lima sel 16:9 terlalu sempit | Prompt sekarang meminta kepala lengkap, maksimal 70% lebar sel, margin hijau 15%, tidak menempel; jika masih terpotong tambahkan kalimat di akhir prompt dan perkecil jumlah sel (3 per gambar) |
| Sheet duduk/jongkok masih ada kepalanya | Acuan yang dilampirkan berkepala; Flow menyalin kepala dari lampiran | Sheet badan 10-14 kini melampirkan `<nama>_acuan_badan.png` (badan tanpa kepala dari kit, latar hijau) dan prompt diawali 'HEADLESS BODY SHEET'. Sheet kepala 15-18 tetap memakai acuan berkepala |
| Jongkok tampak setengah duduk/melayang | Kata 'deep squat' terlalu longgar; rok panjang menutup kaki | Prompt kini menyebut anatomi: pinggul hampir menyentuh tumit, di bawah lutut, lutut setinggi dada, telapak rata, tinggi ±55%; kain rok menumpuk di tanah. Jika masih gagal, ganti ke jongkok dengan celana atau pakai referensi foto pose sebagai lampiran kedua |
| Bersila: kaki menggantung seperti duduk di kursi | Template badan duduk memuat 'sits on an INVISIBLE seat' untuk semua pose, termasuk bersila dan jongkok | Sekarang tiap jenis punya blok sendiri: kursi (kursi tak terlihat), bersila (langsung di tanah, kaki tidak menggantung, betis menyilang, lutut melebar), jongkok (tanpa kursi) |
| Kepala tetap muncul di sheet badan walau 'NO HEAD' | Model mengabaikan larangan | Prompt kini menyuruh mengganti area kepala dengan hijau polos tanpa garis (hilang saat dikunci hijau). Jika masih muncul: kirim hasilnya kembali ke Flow dengan edit 'Replace the head and hijab with flat solid green (0,255,0), nothing else changes' atau potong kepala di pemroses |
| Flow menolak prompt jongkok ('mungkin melanggar kebijakan') | Kata anatomi tubuh (buttocks, thighs, hips, stomach, chest) dan 'decapitated' memicu filter | Prompt dibersihkan: pakai 'seat', 'upper legs', 'torso', 'knees', 'that area stays empty'. Hindari kata anatomi/kekerasan di semua prompt; jelaskan pose lewat posisi lutut, kaki, dan tinggi badan |
| Kepala terlalu kecil pada pose jongkok/duduk | Badan di-skala dengan skala berdiri, padahal Flow menggambar figur duduk dan jongkok lebih besar di sheet | Skala per sheet dari tinggi leher-ke-tanah (lihat `proses_duduk.py`); koreksi manual dengan `skala_x` di `atur.json` |
| "hanya N sel terdeteksi, perlu 5/3" | Sel di sheet saling menyentuh (rambut kuncir panjang, lengan yang mengembang), jadi tidak ada kolom kosong di antaranya | `proses_karakter.py` memakai pemisahan cadangan di lembah kolom dan menulis peringatan ke `laporan.json`. Wajib cek `prev_kepala.jpg`/`prev_badan.jpg`: rambut yang saling tumpang tindih terpotong lurus dan bisa membawa pecahan tetangga. Perbaikan bersih: generate ulang sheet dengan jarak antar sel lebih lebar atau rambut lebih pendek |
| Dua berkas sheet identik (mis. `kursi_34` = `kursi_samping`) | Gambar yang sama tersimpan dua kali | Skrip mendeteksi dengan MD5 dan melewatkan duplikat; simpan ulang gambar yang benar |
| Mulut ganda tipis | Kepala punya mulut tutup bawaan | Cek saat render uji; mulut tutup bisa dihapus dari kepala |
| Mata tidak terdeteksi | Kacamata atau gaya mata khusus | Ukur manual (lihat `karakter/ujang/_proses/ukur.py`) lalu isi `eyes`/`mouth_n` |
| `can't open file ...\karakter\karakter\...` | Menjalankan perintah dari dalam folder `karakter` | Buang awalan `karakter/` atau pakai path lengkap |
| PNG dari Flow berukuran 1376×768 dengan bintang kecil di pojok | Watermark | Skrip memotong 7% kanan dan 1,5-3% bawah |

---

## 5. Status dan batasan

Sudah jalan: prompt Paket A dan B, pemroses otomatis, preview, kit Ujang (lengkap, HD) dan Devi (lengkap, HD, berkerudung).

Belum ada (jangan ditulis di naskah):
- Pose duduk, bersila, jongkok, serta kepala sudut sudah terpasang di `film/duduk3d` (lihat bagian 5b); hanya Devi yang punya kit duduk.
- Pemroses sheet duduk (`proses_duduk.py`) dan upscale HD (`upscale_duduk.sh`) sudah dijalankan untuk Devi (41 berkas), tetapi hasilnya belum dipasang di engine.
- Karakter belum bergerak sendiri (napas, goyang, masuk/keluar, peras-regang); hanya kedip, lip-sync, ganti ekspresi/pose, dan potongan kamera.
- Render uji bersama Uki di engine belum dilakukan untuk Ujang dan Devi.

Aturan tetap:
- Semua render di GPU (Chrome WebGL, h264_qsv, Real-ESRGAN ncnn-vulkan). Upscale tidak boleh bersamaan dengan render atau TTS.
- Tidak ada ASR/whisper di CPU (PC bisa hard-reset). Waktu bicara dari naskah dan silencedetect.
- Jangan menimpa kit karakter lama; skrip hanya menulis `<nama>_*.png` dan `character.json` di folder `<nama>`.
- Wajib baca `references/youtube-monetization-rules.md` sebelum publish: tiap episode harus punya ide berbeda, dan suara TTS adalah tanda "AI" yang perlu dipertimbangkan.

---


## 5b. Integrasi engine pose duduk (film/duduk3d)

Terpasang dan teruji (render uji `naskah/uji-pose-duduk.json`, 24 detik, Devi + Uki + Ujang).

**Naskah** (`cast`): `{"who":"Devi","x":0.7,"face":"left","stance":"kursi","view":"34"}`
- `stance`: `kursi` | `sila` | `jongkok` (tanpa stance = berdiri seperti biasa).
- `view`: `depan` | `34` | `samping`. Mengganti sudut = pindah scene (sama seperti `face`).
- `pose` per baris: `kursi_tegak`, `kursi_condong`, `kursi_silang`, `sila_tegak`, `sila_condong`, `sila_santai`, `jongkok`. Tanpa `pose` = pose dasar stance (`kursi_tegak`/`sila_tegak`/`jongkok`); pose berdiri (`tunjuk`, dst.) pada tokoh duduk otomatis jatuh ke pose dasar.

**Perubahan kode**
- `film/build.py`: `SEAT_POSE`, `VALID_POSE` diperluas, pose dasar per tokoh (`BASE`), `stance`/`view` ikut ke `timeline.json`.
- `film/duduk3d/prep_chars.py`: menyalin `seat_<pose>_<sudut>.png`, `hs_<sudut>_<nama>.png`, menulis `cfg.seat`.
- `film/duduk3d/web/story.js`: `drawSeated`, `drawChair` (kursi sekolah prosedural), aturan flip, spot `kelasT`, scene uji.

**Aturan tampilan**
- Sprite duduk menghadap kiri; flip kartu jika `face:"right"` (3/4 dan samping) atau `face:"left"` (depan).
- Di spot kelas (`cdir [1,0,0.12]`) z lebih besar = kiri layar: tokoh yang menghadap kanan taruh di z lebih besar.
- Kepala sudut: 5 ekspresi saja (netral senang kaget sinis sedih) dan varian mulut netral; kedip memakai `m_kedip`.

**Batas saat ini**: hanya Devi yang punya kit duduk (Uki, Ujang, dan lainnya butuh generate Flow + `proses_duduk.py` + upscale). Kursi digambar di kode, bukan prop Flow. Prop kursi dari prompt generate 21 tidak dipakai.

## 6. Format video webcam + karakter

Ringkasan (rincian di skill `animasi2d-film-gpu`, `references/webcam-hybrid.md`):
- Format: tutorial tanya-jawab (utama), reaction, podcast, juri/skor, debat, karakter sok tahu, masuk ke dunia karakter (green screen).
- Karakter di belakang pembicara butuh matte: green screen (paling bersih), mask statis, AI matting di GPU saja (bukan CPU), atau tanpa tumpang tindih.
- Render layer karakter di GPU (PNG RGBA/webm alpha), komposit ffmpeg `overlay` (h264_qsv).
- Prototipe 20 detik yang disarankan: webcam + Ujang dan Devi dengan gerak idle dan satu momen mengintip dari belakang bahu.

---

## 7. Daftar file

| File | Fungsi |
|---|---|
| `karakter/buat_prompt_flow.py` | Generator prompt Flow (Paket A, flag `--duduk` untuk Paket B) |
| `karakter/prompt_duduk.py` | Isi prompt pose duduk/jongkok |
| `karakter/proses_karakter.py` | Pemroses `_mentah` → kit berdiri |
| `karakter/proses_duduk.py` | Pemroses sheet duduk/jongkok/kepala sudut → `<nama>/duduk/` |
| `karakter/clone_karakter.py` | Klon badan/mulut/kelopak (+HD) dari karakter lama ke karakter baru |
| `karakter/arum/_proses/kunci.py` | Fungsi kunci hijau yang dipakai pemroses |
| `karakter/ujang/_proses/ukur.py`, `proses.py`, `preview.py` | Skrip manual awal Ujang (acuan jika deteksi otomatis gagal) |
| `karakter/PROMPT_FLOW_<nama>.txt`, `..._duduk.txt` | Prompt siap salin per karakter |
| `film/upscale_chars.sh` | Upscale HD kit berdiri (Real-ESRGAN, GPU) |
| `film/upscale_duduk.sh` | Upscale HD berkas `<nama>/duduk` (x2 badan, x4 kepala) -> `duduk/hd/` |
| `film/build.py` | Tabel `VOICES`, `VALID_POSE`, `VALID_EXPR` |
| `docs/KARAKTER_BARU_FLOW.md` | Dokumen ini |
