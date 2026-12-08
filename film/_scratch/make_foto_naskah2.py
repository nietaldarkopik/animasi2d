import json, re
U, R, S, A = 'Uki', 'Riska', 'Seni', 'Arum'

def L(who, text, shot, emo=None, **kw):
    d = {'who': who, 'text': text, 'shot': shot}
    if emo: d['emotion'] = emo
    d.update(kw)
    return d

def cast4():
    xs = {U: 0.30, R: 0.45, S: 0.60, A: 0.75}
    return [dict(who=w, x=x, **({'face': 'left'} if w in (S, A) else {})) for w, x in xs.items()]

scenes = [
 dict(name='Hook', location='Halaman sekolah', time='pagi', mood='intro', cut=True, cast=cast4(), dialog=[
  L(U, 'Ris. Tangan lo woy!', 'insert:lensa', 'marah'),
  L(S, 'Tiga kali ini.', 'two:Seni,Uki', 'sinis'),
  L(R, 'Bentar. Timernya belum jalan.', 'mcu:Riska', 'malu'),
  L(U, 'Cari perhatian ya?', 'cu:Uki', 'marah', pose='tunjuk', react={R: 'sedih'}),
  L(R, 'Nggak kok.', 'cu:Riska', 'sedih'),
  L(S, 'Terus ngapain?', 'mcu:Seni', 'sinis'),
  L(R, 'Ngatur kamera.', 'mcu:Riska', 'netral'),
 ]),
 dict(name='Kelulusan', location='Halaman sekolah', time='siang', mood='gentle', cut=True, card='Hari kelulusan', cast=cast4(), dialog=[
  L(U, 'Foto terakhir. Please.', 'mcu:Uki', 'sedih'),
  L(R, 'Lo baris aja. Gue atur kameranya.', 'mcu:Riska', 'netral'),
  L(A, 'Lo yang atur terus.', 'mcu:Arum', 'bingung', pose='dagu'),
  L(R, 'Ntar gue nyusul.', 'insert:lensa', 'netral'),
  L(U, 'Nyusul apanya. Lensanya lo tutup lagi!', 'cu:Uki', 'marah', pose='tunjuk'),
  L(S, 'Udah. Tinggalin aja.', 'two:Seni,Uki', 'sinis', react={U: 'sedih'}),
 ]),
 dict(name='Album', location='Ruang kelas', time='sore', mood='sparse', cut=True,
      cast=[dict(who=A, x=0.42), dict(who=S, x=0.60, face='left')], dialog=[
  L(A, 'Tasnya Riska ketinggalan. Ada albumnya.', 'mcu:Arum', 'netral'),
  L(S, 'Jangan dibuka.', 'mcu:Seni', 'malu'),
  L(A, 'Ada nama kita.', 'insert:album', 'bingung'),
  L(S, 'Itu gue. Lagi ngorok.', 'insert:album_seni', 'kaget'),
  L(A, 'Ini Uki. Ini gue. Tanggalnya kelas sepuluh.', 'insert:album_arum', 'sedih'),
  L(S, 'Riska mana?', 'cu:Seni', 'bingung'),
  L(A, 'Nggak ada. Satu pun.', 'insert:album_kosong', 'sedih'),
  L(S, 'Tunggu. Itu bayangan siapa di kaca?', 'insert:foto_bayangan', 'kaget'),
  L(A, 'Riska. Lagi megang kamera.', 'cu:Arum', 'sedih', rate='-8%'),
 ]),
 dict(name='Pengakuan', location='Halaman sekolah', time='senja', mood='swell', cut=True,
      cast=[dict(who=U, x=0.28), dict(who=R, x=0.50), dict(who=S, x=0.68, face='left'), dict(who=A, x=0.80, face='left')], dialog=[
  L(U, 'Ris. Albumnya kebuka.', 'two:Uki,Riska', 'sedih'),
  L(R, 'Oh. Ketauan.', 'mcu:Riska', 'malu'),
  L(A, 'Lo nggak ada di satu pun.', 'mcu:Arum', 'sedih'),
  L(R, 'Gue pikir nggak ada yang nyadar.', 'cu:Riska', 'sedih', rate='-10%', tears=True),
  L(U, 'Gue nyadar. Gue kira lo cari perhatian.', 'cu:Uki', 'sedih'),
  L(S, 'Berarti kita yang salah.', 'two:Seni,Riska', 'sedih'),
  L(U, 'Sini. Lo di tengah.', 'two:Uki,Riska', 'senang', pose='jempol'),
 ]),
 dict(name='Foto', location='Halaman sekolah', time='senja', mood='resolve', cut=True,
      cast=[dict(who=S, x=0.20), dict(who=U, x=0.38), dict(who=R, x=0.54), dict(who=A, x=0.72, face='left')], dialog=[
  L(S, 'Sepuluh detik. Lo nggak sempet kabur.', 'wide', 'sinis'),
  L(R, 'Gue harus ngapain?', 'mcu:Riska', 'bingung'),
  L(U, 'Senyum. Muka lo kayak mau ditilang.', 'mcu:Uki', 'sinis'),
  {'beat': 1.4, 'shot': 'wide', 'set': {R: {'expr': 'senang'}, U: {'expr': 'senang'}, S: {'expr': 'senang'}, A: {'expr': 'senang'}}},
  L(S, 'Itu jempol siapa?', 'insert:foto_hasil', 'kaget'),
  L(U, 'Jempol gue.', 'cu:Uki', 'malu'),
  L(R, 'Ki!', 'cu:Riska', 'senang', tears=True),
  L(A, 'Karma.', 'mcu:Arum', 'sinis', pose='silang'),
  L(S, 'Ulang. Lima belas detik.', 'wide', 'senang'),
  {'beat': 4.0, 'shot': 'wide',
   'endcard': 'Siapa yang selalu mengabadikan\nmomenmu, tapi jarang\nada di dalam fotomu?'},
 ]),
]

doc = {'title': 'Dia Selalu Ngerusak Foto Kelas', 'format': 'vertical',
       'hook': 'Riska selalu ngerusak foto kelas. Sampai Arum nemu album yang nggak pernah dia tunjukin.',
       'scenes': scenes}
json.dump(doc, open('C:/wamp64/www/animasi2d/naskah/foto-kelas.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)

words = lines = 0
bad = []
for s in scenes:
    for l in s['dialog']:
        t = l.get('text')
        if t:
            lines += 1
            words += len(t.split())
            if re.search(r', (Pak|Bu|Mas|Bos|Ris|Ki|Sen|Rum|Uki|Riska|Seni|Arum|ya)[.?!]', t): bad.append(t)
            if 'pause' in l: bad.append('PAUSE ' + t)
print('lines', lines, 'words', words, 'est s @2.1w/s', round(words / 2.1), '+ beats/endcard ~5.4')
print('issues', bad)
