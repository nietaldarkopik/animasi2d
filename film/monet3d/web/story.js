// "Belum Monetisasi, Sudah Takut Kehilangan" — Uki + Pitri duduk bersila di lantai teras kelas (HALAMAN, depan gedung), sore -> senja.
// Engine cartoon-audio-short (three.js toon + ink, 1080x1920, 30 fps). Waktu dari timeline.json (build.py, suara ClipWize per tokoh).
import { clamp, lerp, M as E } from './motion.js';
const tl = await (await fetch('timeline.json')).json();
export const FPS = 30, TOTAL = Math.round(tl.duration * FPS), DECK = 0;
const smooth = E.smooth;
const YX = 200, STX = 800;

// ---------- lights (matahari di -z = di belakang kamera teras: wajah kena cahaya hangat) ----------
const BASE = { sunDisc: '#000000', sunSize: 0, stars: 0, lamps: 0, gain: '#ffffff', lift: '#000000', vig: 0.22, shadowExt: 10, cloud: '#ffffff' };
const LIGHTS = {
  senja: { az: 270, el: 7, sky: '#f2c4b4', ground: '#8a6050', hemi: 1.3, sun: '#ffaa62', sunI: 2.6, fog: '#f4b48a', fogNear: 60, fogFar: 650,
    skyTop: '#5a5aa8', skyHor: '#ffb070', sunDisc: '#fff0c8', sunSize: 0.006, sat: 1.14, gain: '#fff4e8', lift: '#0c0502', vig: 0.28, shadowExt: 12, cloud: '#ffc6a0', flare: 1 },
};
LIGHTS.teras_sore = { ...LIGHTS.senja, az: 262, el: 16, hemi: 1.2, sun: '#ffc48a', sunI: 2.7, sky: '#f6d6c0', skyTop: '#6a78c0', skyHor: '#ffc896', fog: '#f2c8a4', cloud: '#ffdcc0', vig: 0.26, sat: 1.1 };
const TINT = { teras_sore: '#ffeedd', senja: '#ffd9b8' };

// ---------- spot: lantai teras (plinth gedung, y = 0.5), antara tiang x 0.02 dan 2.69, dinding kelas di belakang ----------
// cdir [0,0,-1]: kamera di -z (halaman), menghadap gedung (+z). Di layar, +x = KIRI (cek still pertama) -> Uki (hadap kanan) di x besar.
// eye = tinggi mata tokoh bersila di dunia (lantai teras 0.5 + badan sila + kepala), dipakai untuk bidikan mcu/cu.
const SPOT = {
  teras: { set: 'halaman', cdir: [0, 0, -1], y0: 0.5, eye: 1.16, pos: { Uki: [YX + 1.75, 9.35], Pitri: [YX + 1.05, 9.35] } },
};
const SCENE = {
  Takut: { spot: 'teras', light: 'teras_sore' },
  Curhat: { spot: 'teras', light: 'teras_sore' },
  Jawaban: { spot: 'teras', light: 'senja' },
  Lanjut: { spot: 'teras', light: 'senja' },
};
const PHOTO = new Set(['hp_feed', 'hp_channel', 'hp_kunci']);

// ---------- shots dari timeline ----------
const fr = (t) => Math.round(t * FPS);
export const SHOTS = [];
tl.scenes.forEach((s, si) => {
  const cfg = SCENE[s.name]; if (!cfg) throw new Error('scene tanpa setting: ' + s.name);
  const sh = s.shots.length ? s.shots : [{ t: s.t0, shot: 'wide' }];
  sh.forEach((x, i) => { const a = i === 0 ? fr(s.t0) : fr(x.t), b = (i + 1 < sh.length ? fr(sh[i + 1].t) : fr(s.t1)) - 1;
    if (b >= a) SHOTS.push({ id: `${si}_${i}_${x.shot}`, a, b, si, shot: x.shot, ...cfg }); });
});
SHOTS[SHOTS.length - 1].b = TOTAL - 1;
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const isStudio = (S) => { const [k, a] = S.shot.split(':'); return k === 'insert' && PHOTO.has(a); };
const isSky = (S) => S.shot === 'insert:langit';
export const lightFor = (S) => ({ ...BASE, ...LIGHTS[S.light], ...(isSky(S) ? { flare: 1 } : { flare: 0 }) });

// ---------- kamera ----------
const norm = (v) => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
const rotY = (v, a) => [v[0] * Math.cos(a) - v[2] * Math.sin(a), 0, v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const rightOf = (cd) => [-cd[2], 0, cd[0]];
const posOf = (S, who) => { const p = SPOT[S.spot].pos[who]; return [p[0], 0, p[1]]; };
const castOf = (S) => tl.scenes[S.si].cast.map((c) => c.who);
const LOW = { kursi: 0.34, sila: 0.52, jongkok: 0.58 };
const HT = Math.tan((20 * Math.PI) / 180) * 0.5625;
export const camAt = (f) => {
  const S = shotAt(f), sp = SPOT[S.spot], cd = norm(sp.cdir), R = rightOf(cd), y0 = sp.y0 || 0;
  const p = clamp((f - S.a) / Math.max(12, S.b - S.a)), q = smooth(p);
  let [kind, arg] = S.shot.split(':'); const cast = castOf(S); const P = cast.map((w) => posOf(S, w));
  const drift = Math.sin(f * 0.021) * 0.015;
  const stance = (w) => (tl.scenes[S.si].cast.find((c) => c.who === w) || {}).stance;
  const lowAll = Math.min(...cast.map((w) => LOW[stance(w)] || 0));
  let target, dist, hgt, fov, ang = 0;
  if (kind === 'insert' && arg === 'langit') { // dari teras menatap langit senja di atas halaman (arah matahari terbenam)
    const c = [YX + 1.35, y0 + 1.15, 9.0], pos = [c[0] + drift * 0.6, c[1] + lerp(0, 0.05, q), c[2] - lerp(0, 0.25, q)];
    return { pos, look: [c[0] + 10, c[1] + lerp(9.5, 11, q), c[2] - 60], fov: 50, roll: 0 };   // +x: tiang bendera (x 0) keluar frame
  }
  if (kind === 'insert') { // sisipan layar HP (kanvas di meja studio, kamera dari atas)
    const c = [STX, 0.004, 0], look = [c[0] + drift * 0.15, c[1], c[2] + 0.015];
    return { pos: [c[0] + drift * 0.25, c[1] + lerp(0.72, 0.66, q), c[2] + lerp(0.24, 0.21, q)], look, fov: 42, roll: 0 };
  }
  if (kind === 'wide') { const xs = P.map((v) => v[0] * R[0] + v[2] * R[2]); const half = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.42;
    const cen = P.reduce((a, b) => [a[0] + b[0] / P.length, 0, a[2] + b[2] / P.length], [0, 0, 0]);
    target = [cen[0], 1.05 - lowAll * 0.5 + y0, cen[2]]; dist = Math.max(4.9, half / HT) * lerp(1.0, 1.12, q); hgt = 0.35; fov = 40; }
  else if (kind === 'two') { const who = arg ? arg.split(',') : cast; const Q = who.map((w) => posOf(S, w));
    const cen = Q.reduce((a, b) => [a[0] + b[0] / Q.length, 0, a[2] + b[2] / Q.length], [0, 0, 0]);
    target = [cen[0], 1.24 - lowAll + y0, cen[2]]; dist = lerp(3.85, 3.55, q); hgt = 0.12; fov = 38; }
  else if (kind === 'mcu' || kind === 'cu') {
    const me = posOf(S, arg); let other = null, bd = 1e9; P.forEach((x, i) => { if (cast[i] === arg) return; const d = Math.hypot(x[0] - me[0], x[2] - me[2]); if (d < bd) { bd = d; other = x; } });
    const side = other ? Math.sign((other[0] - me[0]) * R[0] + (other[2] - me[2]) * R[2]) || 1 : 0;
    const low_ = LOW[stance(arg)] || 0;
    const eye = sp.eye ?? (1.5 - low_ + y0);
    if (kind === 'mcu') { target = [me[0], eye - 0.17, me[2]]; dist = lerp(1.6, 1.48, q); hgt = 0.06; fov = 35; ang = side * 0.26; }
    else { target = [me[0], eye - 0.05, me[2]]; dist = lerp(1.05, 0.96, q); hgt = 0.02; fov = 32; ang = side * 0.16; }
  }
  const dir = rotY(cd, ang);
  return { pos: [target[0] + dir[0] * dist + R[0] * drift, target[1] + hgt, target[2] + dir[2] * dist + R[2] * drift], look: target, fov, roll: 0 };
};
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), kind = S.shot.split(':')[0];
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  return { focus: isSky(S) ? 200 : d, cinf: isSky(S) ? 0 : ({ wide: 0, two: 5, mcu: 9, cu: 12, insert: 7 }[kind] ?? 0), near: 1 };
};

// ---------- karakter: sprite anime HD -> kartu ----------
const loadImg = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.decode().then(() => res(i), () => res(i)); i.onerror = () => rej(new Error('gagal memuat ' + u)); i.src = u; });
const CH = {};
const names = [...new Set(tl.scenes.flatMap((s) => s.cast.map((c) => c.who)))];
for (const who of names) {
  const k = who.toLowerCase(), cfg = await (await fetch(`chars/${k}/cfg.json`)).json(), I = {};
  await Promise.all([...cfg._used.pose.map((p) => loadImg(`chars/${k}/body_${p}.png`).then((i) => (I['b_' + p] = i), () => null)),
    ...cfg._used.expr.map((e) => loadImg(`chars/${k}/head_${e}.png`).then((i) => (I['h_' + e] = i))),
    ...cfg._used.expr.map((e) => loadImg(`chars/${k}/head_${e}_nm.png`).then((i) => (I['n_' + e] = i), () => null)),
    ...cfg.mouth.shapes.map((m) => loadImg(`chars/${k}/mouth_${m}.png`).then((i) => (I['m_' + m] = i))),
    loadImg(`chars/${k}/lid.png`).then((i) => (I.lid = i)),
    ...(cfg.seat ? [...Object.keys(cfg.seat.poses).map((n) => loadImg(`chars/${k}/seat_${n}.png`).then((i) => (I['s_' + n] = i))),
      ...Object.entries(cfg.seat.heads).flatMap(([v, hs]) => Object.keys(hs).map((n) => loadImg(`chars/${k}/hs_${v}_${n}.png`).then((i) => (I['hs_' + v + '_' + n] = i))))] : [])]);
  CH[who] = { cfg, I };
}
const KS = 711 / 1300;
const SEATP = new Set(['kursi_tegak', 'kursi_condong', 'kursi_silang', 'sila_tegak', 'sila_condong', 'sila_santai', 'jongkok']);
const BASEP = { kursi: 'kursi_tegak', sila: 'sila_tegak', jongkok: 'jongkok' };
const VIS = { a: 'm_a', e: 'm_i', i: 'm_i', o: 'm_o', u: 'm_o' };
// Uki: lembar kepala 3/4 berkacamata kawat, lembar mulut 3/4 = kacamata tebal seperti kit berdiri -> sampai sheet diganti, 3/4 pakai lembar mulut saja
const MOUTH_ONLY = { uki: ['34'] };
const SADV = { a: 'm_o', e: 'm_o', i: 'm_o', o: 'm_o', u: 'm_o' };   // wajah sedih bicara: mulut bulat kecil, bukan senyum lebar
function drawSeated(g, ch, st) {
  const c = ch.cfg, I = ch.I, S = c.seat, b = c.body, view = st.view || 'depan';
  const pose = SEATP.has(st.pose) && st.pose.startsWith(st.stance === 'jongkok' ? 'jongkok' : st.stance) ? st.pose : BASEP[st.stance];
  const key = S.poses[`${pose}_${view}`] ? `${pose}_${view}` : `${BASEP[st.stance]}_${view}`, P = S.poses[key];
  g.save(); g.translate(300, 975); g.scale(KS, KS); g.translate(-b.center_x, -b.feet_y);
  const ox = b.center_x - (P.x0 + P.x1) / 2, oy = b.feet_y - P.h;
  g.drawImage(I['s_' + key], ox, oy, P.w, P.h);
  g.translate(ox + P.neck[0], oy + P.neck[1] + st.headY); g.rotate(st.headRot);
  if (view === 'depan') {
    const fa = S.front_anchor, [hw, hh] = c.head.canvas, [lw, lh] = c.blink.canvas || c.head.canvas; g.translate(-fa[0], -fa[1]);
    const ex = I['h_' + st.expr] ? st.expr : 'netral', mth = ex === 'sedih' ? ({ a: 'o', e: 'u', i: 'u' }[st.mouth] || st.mouth) : st.mouth, talking = mth !== 'tutup' && I['m_' + mth];
    g.drawImage(talking && I['n_' + ex] ? I['n_' + ex] : I['h_' + ex], 0, 0, hw, hh);
    if (st.blink && c.blink.blink_ok.includes(ex)) g.drawImage(I.lid, 0, 0, lw, lh);
    if (talking) { const m = c.mouth.paste_on_head_topleft; g.drawImage(I['m_' + mth], m[0], m[1], c.mouth.canvas[0], c.mouth.canvas[1]); }
  } else {
    const HS = S.heads[view]; let nm = ['senang', 'kaget', 'sinis', 'sedih'].includes(st.expr) && HS[st.expr] ? st.expr : 'netral';
    if (MOUTH_ONLY[ch.cfg.name]?.includes(view)) {   // sheet ekspresi sudut ini beda kacamata: pakai hanya sheet mulut (satu desain)
      const vm2 = (st.expr === 'sedih' ? SADV : VIS)[st.mouth]; nm = st.mouth !== 'tutup' && vm2 && HS[vm2] ? vm2 : (st.blink && HS.m_kedip ? 'm_kedip' : 'm_tutup');
      const H2 = HS[nm]; g.translate(-H2.anchor[0], -H2.anchor[1]); g.drawImage(I['hs_' + view + '_' + nm], 0, 0, H2.w, H2.h); g.restore(); return; }
    const vm = (st.expr === 'sedih' ? SADV : VIS)[st.mouth];
    if (st.mouth !== 'tutup' && vm && HS[vm]) nm = vm; else if (st.blink && HS.m_kedip && nm === 'netral') nm = 'm_kedip';
    const H = HS[nm]; g.translate(-H.anchor[0], -H.anchor[1]); g.drawImage(I['hs_' + view + '_' + nm], 0, 0, H.w, H.h);
  }
  g.restore();
}
function drawChar(g, ch, st) {
  if (st.stance && ch.cfg.seat) return drawSeated(g, ch, st);
  const c = ch.cfg, I = ch.I, b = c.body;
  const pose = I['b_' + st.pose] ? st.pose : 'diam', ex = I['h_' + st.expr] ? st.expr : 'netral';
  g.save(); g.translate(300, 975); g.scale(KS, KS); g.translate(-b.center_x, -b.feet_y);
  g.drawImage(I['b_' + pose], 0, 0, b.canvas[0], b.canvas[1]);
  const dx = b.head_dx[pose] ?? -34; g.translate(c.head.paste_on_body[0] + dx + 200, 285 + st.headY); g.rotate(st.headRot); g.translate(-200, -285);
  const [hw, hh] = c.head.canvas; g.drawImage(I['h_' + ex], 0, 0, hw, hh); g.restore();
}
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const BLINK = {}; names.forEach((w, i) => { const r = rng(i * 7919 + w.length * 131); const arr = []; let t = 1 + r() * 2; while (t < tl.duration + 5) { arr.push(t); t += 2.2 + r() * 3.6; } BLINK[w] = arr; });
const keyAt = (keys, t) => { let k = keys[0]; for (const z of keys) { if (z.t <= t) k = z; else break; } return k; };
const lineAt = (sc, t) => { let l = null; for (const z of sc.lines) if (z.t0 - 0.05 <= t && t <= z.t1 + 0.25) l = z; return l; };
const mouthAt = (l, t) => { if (!l || l.vo || t < l.t0 || t > l.t1 + 0.05) return 'tutup'; let s = 'tutup'; for (const v of l.visemes) { if (v[0] <= t) s = v[1]; else break; } return s; };
const envAt = (l, t) => (l && !l.vo ? l.env[Math.floor((t - l.env_t0) * 50)] ?? 0 : 0);
const q2 = (x, n) => Math.round(x * n) / n;
export const actorsAt = (f) => {
  const S = shotAt(f), sc = tl.scenes[S.si], t = f / FPS, l = lineAt(sc, t), tint = TINT[S.light], y0 = SPOT[S.spot].y0 || 0;
  if (isStudio(S)) return [];
  return sc.cast.map((c, i) => {
    const k = keyAt(sc.keys[c.who], t), sp = l && !l.vo && l.who === c.who, talk = sp ? envAt(l, t) : 0;
    const blink = BLINK[c.who].some((b) => t >= b && t < b + 0.14);
    const st = { pose: k.pose, stance: c.stance || null, view: c.view || 'depan', expr: k.expr, mouth: sp ? mouthAt(l, t) : 'tutup', blink,
      headY: q2(-6 * talk, 2), headRot: q2(0.012 * Math.sin(t * 3.1 + i) * (talk > 0 ? 1 : 0.3), 400) };
    const P = posOf(S, c.who), dt = t - k.t;
    let s = 1 + 0.004 * Math.sin(t * 1.9 + i * 2), y = 0;
    if (dt >= 0 && dt < 0.3 && k.t > sc.t0 + 0.3) { const qq = Math.sin(Math.PI * dt / 0.3); s *= 1 + 0.02 * qq; if (k.expr === 'senang') y = 0.02 * qq; }
    const key = `${c.who}|${st.stance}|${st.view}|${st.pose}|${st.expr}|${st.mouth}|${st.blink}|${st.headY}|${st.headRot}`;
    return { who: c.who, key, draw: (p, g) => drawChar(g, CH[c.who], st), x: P[0], y: y0 + y, ground: y0, z: P[2], s,
      flip: (c.stance && c.view && c.view !== 'depan') ? c.face === 'right' : c.face === 'left', tint, roll: 0.003 * Math.sin(t * 0.9 + i) };
  });
};
export const fxAt = () => [];

// ---------- sisipan layar HP (kanvas 768x1280; area terlihat x 55..715, y 75..1205; caption menutup y > ~1050) ----------
const INK = '#2a2430', UI = '"Segoe UI", Arial';
const ease3 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const PX = 150, PY = 110, PW = 468, PH = 1000, SR = 20;            // bodi HP; layar = inset 18 px
const SX = PX + 18, SY = PY + 18, SW = PW - 36, SH = PH - 36;
const wrapText = (g, txt, maxW) => { const out = []; let cur = '';
  for (const w of txt.split(' ')) { const tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; }
  if (cur) out.push(cur); return out; };
function backdrop(g, warm) { // latar buram: langit sore + lantai teras, bokeh
  const gr = g.createLinearGradient(0, 0, 0, 1280); gr.addColorStop(0, warm ? '#f7b98a' : '#f2c6a0'); gr.addColorStop(0.55, '#c98e6c'); gr.addColorStop(1, '#6e5246');
  g.fillStyle = gr; g.fillRect(0, 0, 768, 1280); const r = rng(warm ? 9 : 4);
  for (let i = 0; i < 18; i++) { const x = r() * 768, y = r() * 700, rad = 30 + r() * 70; const b = g.createRadialGradient(x, y, 0, x, y, rad);
    b.addColorStop(0, 'rgba(255,236,200,.45)'); b.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = b; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); } }
function phoneBody(g) {
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.roundRect(PX + 14, PY + 18, PW, PH, 58); g.fill();
  g.fillStyle = '#1d1f26'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(PX, PY, PW, PH, 58); g.fill(); g.stroke();
  g.fillStyle = '#3a3d48'; g.fillRect(PX + PW - 2, PY + 210, 8, 90); g.fillRect(PX + PW - 2, PY + 330, 8, 60); }
function hands(g) { // dua tangan memegang HP di sudut bawah (lengan kemeja putih), jempol di tepi bodi
  const skin = '#ffd9bd', sh = '#e7a585';
  for (const s of [-1, 1]) { const cx = s < 0 ? PX : PX + PW;
    g.save(); g.translate(cx, PY + PH - 150); g.scale(s, 1); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 5;
    g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(-170, 330); g.lineTo(-95, 150); g.lineTo(10, 175); g.lineTo(-30, 330); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.moveTo(-96, 160); g.quadraticCurveTo(-70, 40, 4, 10); g.quadraticCurveTo(26, 90, 10, 178); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-6, 40); g.quadraticCurveTo(10, -40, 34, -52); g.quadraticCurveTo(52, -50, 44, -30); g.quadraticCurveTo(30, 10, 16, 70); g.closePath(); g.fill(); g.stroke();   // jempol
    g.strokeStyle = sh; g.lineWidth = 3; g.beginPath(); g.moveTo(-58, 70); g.quadraticCurveTo(-36, 92, -26, 130); g.stroke();
    g.restore(); } }
function screenClip(g, draw) { g.save(); g.beginPath(); g.roundRect(SX, SY, SW, SH, 42); g.clip(); draw(); g.restore(); }
function statusBar(g, dark) { g.fillStyle = dark ? '#e8e8ee' : '#222'; g.font = `600 22px ${UI}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('17.24', SX + 34, SY + 30);
  g.textAlign = 'right'; g.fillText('▮▮▮  82%', SX + SW - 34, SY + 30); g.textAlign = 'left'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(SX + SW / 2 - 50, SY + 14, 100, 30, 15); g.fill(); }
const FEED = [ // judul fiktif (tanpa nama/angka channel asli)
  ['#c0392b', 'Channel gue kena demonetisasi. Sekarang gimana?', 'Kreator Kecil · 2 jam lalu'],
  ['#8e44ad', 'Tiga tahun upload, penghasilan tiba-tiba nol', 'Cerita Kreator · 5 jam lalu'],
  ['#2c7a7b', 'Kebijakan baru: apa itu konten tidak autentik?', 'Ruang Belajar · 1 hari lalu'],
  ['#b9770e', 'Masih layak mulai channel sekarang?', 'Ngobrol Santai · 2 hari lalu'],
  ['#34495e', 'Video kami tidak dimonetisasi lagi', 'Dapur Animasi · 3 hari lalu'],
];
function feedScreen(g, t) {
  g.fillStyle = '#0f0f12'; g.fillRect(SX, SY, SW, SH);
  const off = Math.min(1, ease3((t - 0.8) / 5.5)) * 520; let y = SY + 128 - off;
  FEED.forEach(([col, title, meta], i) => {
    const th = 220; g.fillStyle = col; g.beginPath(); g.roundRect(SX + 24, y, SW - 48, th, 16); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `900 64px ${UI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['$ ✕', '0', '?', '…', '!'][i], SX + SW / 2, y + th / 2);
    g.fillStyle = 'rgba(0,0,0,.75)'; g.beginPath(); g.roundRect(SX + SW - 110, y + th - 46, 70, 32, 8); g.fill(); g.fillStyle = '#fff'; g.font = `700 20px ${UI}`; g.fillText(['8:12', '11:40', '6:05', '9:31', '4:48'][i], SX + SW - 75, y + th - 30);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f2f2f2'; g.font = `700 27px ${UI}`;
    const ls = wrapText(g, title, SW - 60).slice(0, 2); ls.forEach((ln, j) => g.fillText(ln, SX + 30, y + th + 42 + j * 34));
    g.fillStyle = '#9a9aa6'; g.font = `500 21px ${UI}`; g.fillText(meta, SX + 30, y + th + 46 + ls.length * 34);
    y += th + 70 + ls.length * 34 + 20; });
  g.fillStyle = '#0f0f12'; g.fillRect(SX, SY, SW, 110); statusBar(g, true);
  g.fillStyle = '#f2f2f2'; g.font = `800 32px ${UI}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Beranda', SX + 30, SY + 82);
  g.strokeStyle = '#f2f2f2'; g.lineWidth = 4; g.beginPath(); g.arc(SX + SW - 56, SY + 80, 13, 0, 7); g.stroke(); g.beginPath(); g.moveTo(SX + SW - 46, SY + 90); g.lineTo(SX + SW - 36, SY + 100); g.stroke();
}
function channelScreen(g, t) {
  g.fillStyle = '#0f0f12'; g.fillRect(SX, SY, SW, SH);
  const bn = g.createLinearGradient(SX, SY, SX + SW, SY + 220); bn.addColorStop(0, '#4f86c6'); bn.addColorStop(1, '#f2a65a'); g.fillStyle = bn; g.fillRect(SX, SY, SW, 230);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `800 34px ${UI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('bikin aja dulu.', SX + SW / 2, SY + 150);
  statusBar(g, true);
  const ax = SX + 92, ay = SY + 300; g.fillStyle = '#bfe0ff'; g.beginPath(); g.arc(ax, ay, 64, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(ax, ay, 62, 0, 7); g.clip(); const ch = CH.Uki, im = ch.I.h_senang || ch.I.h_netral, [hw, hh] = ch.cfg.head.canvas, w = 170; g.drawImage(im, ax - w / 2, ay - 70, w, hh * w / hw); g.restore();
  g.strokeStyle = '#0f0f12'; g.lineWidth = 6; g.beginPath(); g.arc(ax, ay, 64, 0, 7); g.stroke();
  g.textAlign = 'left'; g.fillStyle = '#f4f4f4'; g.font = `800 32px ${UI}`; g.fillText('Uki Bikin Video', SX + 176, SY + 280);
  g.fillStyle = '#a4a4b0'; g.font = `500 22px ${UI}`; g.fillText('@ukibikin', SX + 176, SY + 316);
  // angka subscriber dihitung naik pelan (kecil) supaya mata penonton berhenti di situ
  const subs = Math.round(lerp(96, 128, ease3(t / 1.4)));
  g.fillStyle = '#f4f4f4'; g.font = `700 26px ${UI}`; g.fillText(`${subs} subscriber · 41 video`, SX + 34, SY + 410);
  g.fillStyle = '#272730'; g.beginPath(); g.roundRect(SX + 30, SY + 446, SW - 60, 160, 18); g.fill();
  g.fillStyle = '#f2c14e'; g.font = `800 23px ${UI}`; g.fillText('Monetisasi: belum', SX + 52, SY + 482); const mw = g.measureText('Monetisasi: belum ').width; g.fillStyle = '#d8d8e0'; g.font = `600 20px ${UI}`; g.fillText('memenuhi syarat', SX + 52 + mw, SY + 482);
  const bar = (y, lab, v, max) => { g.fillStyle = '#c8c8d2'; g.font = `600 21px ${UI}`; g.fillText(lab, SX + 52, y); g.fillStyle = '#44444f'; g.beginPath(); g.roundRect(SX + 52, y + 14, SW - 104, 14, 7); g.fill();
    g.fillStyle = '#ff5a5a'; g.beginPath(); g.roundRect(SX + 52, y + 14, (SW - 104) * Math.max(0.02, (v / max) * ease3(t / 1.2)), 14, 7); g.fill(); };
  bar(SY + 526, 'Subscriber  128 / 1.000', 128, 1000); bar(SY + 578, 'Jam tayang  412 / 4.000', 412, 4000);
  for (let i = 0; i < 4; i++) { const x = SX + 30 + (i % 2) * ((SW - 72) / 2 + 12), y = SY + 640 + Math.floor(i / 2) * 170;
    g.fillStyle = ['#5d8fd6', '#d67a5d', '#6fb07a', '#b58ad6'][i]; g.beginPath(); g.roundRect(x, y, (SW - 72) / 2, 120, 12); g.fill();
    g.fillStyle = '#a4a4b0'; g.font = `500 18px ${UI}`; g.fillText(`${[23, 41, 17, 9][i]} x ditonton`, x, y + 145); }
}
function lockScreen(g, t) { // layar dikunci: konten channel meredup -> hitam dengan pantulan langit
  const d = ease3((t - 0.5) / 0.35); channelScreen(g, 2);
  g.fillStyle = `rgba(0,0,0,${d})`; g.fillRect(SX, SY, SW, SH);
  if (t > 0.5 && t < 1.6) { const a = Math.min(1, (t - 0.5) / 0.2) * (1 - ease3((t - 1.2) / 0.4)); g.globalAlpha = a; g.strokeStyle = '#fff'; g.lineWidth = 7; const cx = SX + SW / 2, cy = SY + SH * 0.42;
    g.beginPath(); g.roundRect(cx - 34, cy - 4, 68, 56, 10); g.stroke(); g.beginPath(); g.arc(cx, cy - 4, 24, Math.PI, 0); g.stroke(); g.globalAlpha = 1; }
  if (d > 0.5) { const gl = g.createLinearGradient(SX, SY, SX + SW, SY + SH); gl.addColorStop(0, 'rgba(255,190,140,0)'); gl.addColorStop(0.35, `rgba(255,190,140,${0.22 * d})`); gl.addColorStop(0.5, 'rgba(255,190,140,0)');
    g.fillStyle = gl; g.fillRect(SX, SY, SW, SH); }
}
const ART = {
  hp_feed: (g, t) => { backdrop(g, false); phoneBody(g); screenClip(g, () => feedScreen(g, t)); hands(g); },
  hp_channel: (g, t) => { backdrop(g, true); phoneBody(g); screenClip(g, () => channelScreen(g, t)); hands(g); },
  hp_kunci: (g, t) => { backdrop(g, true); phoneBody(g); screenClip(g, () => lockScreen(g, t)); hands(g); },
};

export const worldAt = (f) => {
  const S = shotAt(f), [, arg] = S.shot.split(':');
  if (!isStudio(S)) return { set: SPOT[S.spot].set, props: {} };
  const t = Math.min(Math.round(f - S.a), 300) / FPS;
  return { set: 'studio', props: {}, photo: { key: arg + ':' + Math.round(t * 30), draw: (g) => ART[arg](g, t) } };
};

// ---------- overlay: caption karaoke, kartu penutup, fade ----------
const COL = { Uki: '#5ab4ff', Pitri: '#ff9cc4' };
const chunks = (words) => { const out = []; let cur = [];
  words.forEach((w, i) => { cur.push(i); const len = cur.map((j) => words[j][0].length + 1).reduce((a, b) => a + b, 0); if (cur.length >= 6 || len > 30 || /[.?!]$/.test(w[0])) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur); return out; };
export const overlayAt = (f) => {
  const S = shotAt(f), sc = tl.scenes[S.si], t = f / FPS, ov = [];
  if (sc.card && t - sc.t0 < 2.2) { const a = Math.min(smooth((t - sc.t0) / 0.25), 1 - smooth((t - sc.t0 - 1.8) / 0.4));
    if (a > 0.02) ov.push({ lines: [sc.card], x: 0.5, y: 0.13, s: 0.75 + 0.25 * a, opts: { bg: '#fff4e0', fg: '#3a2a1a', fs: 64 } }); }
  const ec = (sc.endcards || []).find((e) => t >= e.t0);
  const l = lineAt(sc, t);
  if (!ec && l && t >= l.t0 - 0.02 && t <= l.t1 + 0.2 && l.words?.length) {
    const ws = l.words; let cur = -1; ws.forEach((w, i) => { if (w[1] <= t) cur = i; });
    const ch = chunks(ws); let ci = 0; ch.forEach((c, i) => { if (cur >= c[0]) ci = i; });
    const idx = ch[ci], cw = idx.map((i) => ws[i][0].replace(/"/g, ''));
    ov.push({ draw: 'caption', args: { words: cw, cur: t > l.t1 + 0.05 ? cw.length : idx.indexOf(cur), col: l.vo ? '#cfc8ee' : COL[l.who] || '#ffd166', vo: !!l.vo, y: 0.885 } });
  }
  if (ec) ov.push({ draw: 'endcard', args: { a: q2(smooth((t - ec.t0) / 0.5), 30), t: q2(smooth((t - ec.t0 - 0.3) / 0.6), 30), text: ec.text } });
  const nxt = tl.scenes[S.si + 1];
  const fout = !nxt ? smooth((t - (sc.t1 - 0.4)) / 0.4) : 0;
  const fa = q2(fout, 40); if (fa > 0.01) ov.push({ draw: 'fade', args: { a: fa } });
  return ov;
};
