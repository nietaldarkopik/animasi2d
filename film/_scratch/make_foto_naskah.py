import json, re
U, R, S, A = 'Uki', 'Riska', 'Seni', 'Arum'

def L(who, text, shot, emo=None, **kw):
    d = {'who': who, 'text': text, 'shot': shot}
    if emo: d['emotion'] = emo
    d.update(kw)
    return d

def cast4(face_left=(S, A)):
    xs = {U: 0.30, R: 0.45, S: 0.60, A: 0.75}
    return [dict(who=w, x=x, **({'face': 'left'} if w in face_left else {})) for w, x in xs.items()]

scenes = [
 dict(name='Hook', location='Halaman sekolah', time='pagi', mood='intro', cut=True, cast=cast4(), dialog=[
  L(U, 'Ris. Tangan lo woy!', 'insert:lensa', 'marah'),
  L(S, 'Udah tiga kali ini.', 'two:Seni,Uki', 'sinis', react={U: 'marah'}),
  L(R, 'Bentar. Timernya belum jalan.', 'mcu:Riska', 'malu', pose='diam'),
  L(U, 'Lo ngerusak foto kelas mulu. Cari perhatian ya?', 'cu:Uki', 'marah', pose='tunjuk', react={R: 'sedih'}),
  L(R, 'Nggak kok.', 'cu:Riska', 'sedih', rate='-10%', pause=0.5),
 ]),
 dict(name='Kelulusan', location='Halaman sekolah', time='siang', mood='gentle', cut=True, card='Hari kelulusan', cast=cast4(), dialog=[
  L(U, 'Ini foto terakhir. Please. Sekali ini aja.', 'mcu:Uki', 'sedih'),
  L(R, 'Lo baris aja. Gue yang atur kameranya.', 'mcu:Riska', 'netral', pose='diam'),
  L(A, 'Lo yang atur terus Ris.', 'mcu:Arum', 'bingung', pose='dagu'),
  L(R, 'Ntar gue nyusul.', 'insert:lensa', 'netral'),
  L(U, 'Nyusul apanya. Lo nutup lensanya lagi!', 'cu:Uki', 'marah', pose='tunjuk', pause=0.3),
  L(S, 'Udah. Biarin aja dia.', 'two:Seni,Uki', 'sinis', react={U: 'sedih'}),
 ]),
 dict(name='Album', location='Ruang kelas', time='sore', mood='sparse', fade_in=True,
      cast=[dict(who=A, x=0.42), dict(who=S, x=0.60, face='left')], dialog=[
  L(A, 'Tasnya Riska ketinggalan. Ini ada albumnya.', 'mcu:Arum', 'netral', rate='-8%'),
  L(S, 'Jangan dibuka. Itu privasi.', 'mcu:Seni', 'malu'),
  L(A, 'Ada tulisan nama kita.', 'insert:album', 'bingung', pause=0.4),
  L(S, 'Itu gue. Lagi ngorok.', 'insert:album_seni', 'kaget', rate='-8%'),
  L(A, 'Ini Uki. Lagi ketawa. Ini gue. Lagi makan bekal.', 'insert:album_arum', 'sedih', rate='-10%'),
  L(S, 'Tanggalnya dari kelas sepuluh.', 'cu:Seni', 'sedih', rate='-12%', pause=0.5),
  L(A, 'Cari Riska.', 'mcu:Arum', 'sedih', rate='-12%'),
  L(S, 'Nggak ada. Satu pun nggak ada.', 'insert:album_kosong', 'sedih', rate='-14%', pause=0.8),
  L(A, 'Tunggu. Ini. Di kaca jendela.', 'insert:foto_bayangan', 'kaget', rate='-10%'),
  L(S, 'Itu bayangan Riska. Lagi megang kamera.', 'cu:Seni', 'sedih', rate='-14%', pause=1.0),
 ]),
 dict(name='Pengakuan', location='Halaman sekolah', time='senja', mood='swell', cut=True,
      cast=[dict(who=R, x=0.50), dict(who=U, x=0.28), dict(who=S, x=0.68, face='left'), dict(who=A, x=0.80, face='left')], dialog=[
  L(U, 'Ris. Albumnya kebuka.', 'two:Uki,Riska', 'sedih', rate='-8%'),
  L(R, 'Oh. Ketauan.', 'mcu:Riska', 'malu', rate='-10%', pause=0.4),
  L(A, 'Lo nggak ada di satu pun.', 'mcu:Arum', 'sedih', rate='-10%'),
  L(R, 'Gue pikir nggak bakal ada yang nyadar.', 'cu:Riska', 'sedih', rate='-18%', tears=True, pause=1.0),
  L(U, 'Gue nyadar. Gue kira lo cari perhatian.', 'cu:Uki', 'sedih', rate='-12%'),
  L(S, 'Berarti kita yang salah.', 'two:Seni,Riska', 'sedih', rate='-10%', pause=0.6),
  L(U, 'Sini. Lo di tengah.', 'two:Uki,Riska', 'senang', rate='-6%', pose='jempol'),
 ]),
 dict(name='Foto', location='Halaman sekolah', time='senja', mood='resolve', cut=True,
      cast=[dict(who=U, x=0.28), dict(who=R, x=0.50), dict(who=S, x=0.68, face='left'), dict(who=A, x=0.80, face='left')], dialog=[
  L(S, 'Timernya sepuluh detik. Lo nggak sempet kabur.', 'wide', 'sinis'),
  L(R, 'Gue harus ngapain?', 'mcu:Riska', 'bingung'),
  L(U, 'Senyum. Muka lo kayak mau ditilang.', 'mcu:Uki', 'sinis', pause=0.3),
  {'beat': 2.4, 'shot': 'wide', 'set': {R: {'expr': 'senang'}, U: {'expr': 'senang'}, S: {'expr': 'senang'}, A: {'expr': 'senang'}}},
  L(S, 'Itu jempol siapa di depan lensa?', 'insert:foto_hasil', 'kaget'),
  L(U, 'Jempol gue.', 'cu:Uki', 'malu'),
  L(R, 'Ki.', 'cu:Riska', 'senang', tears=True, rate='-8%'),
  L(A, 'Karma.', 'mcu:Arum', 'sinis', pose='silang'),
  L(S, 'Ulang. Lima belas detik.', 'wide', 'senang', pause=0.4),
  {'beat': 5.0, 'shot': 'wide',
   'endcard': 'Siapa yang selalu mengabadikan\nmomenmu, tapi jarang\nada di dalam fotomu?'},
 ]),
]

doc = {'title': 'Dia Selalu Ngerusak Foto Kelas', 'format': 'vertical',
       'hook': 'Riska selalu ngerusak foto kelas. Sampai Arum nemu album yang nggak pernah dia tunjukin.',
       'scenes': scenes}
json.dump(doc, open('C:/wamp64/www/animasi2d/naskah/foto-kelas.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)

words = 0
bad = []
for s in scenes:
    for l in s['dialog']:
        t = l.get('text')
        if t:
            words += len(t.split())
            if re.search(r', (Pak|Bu|Mas|Bos|Ris|Ki|Sen|Rum|Uki|Riska|Seni|Arum|ya)[.?!]', t): bad.append(t)
print('words', words, 'est s @1.9w/s', round(words / 1.9), '+beats ~', 2.4 + 5 + 8)
print('bad punct', bad)
