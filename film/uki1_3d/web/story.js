// "Satu Lab, Satu Kabel" — story untuk engine cartoon-audio-short (three.js toon + ink, 1080x1920, 30 fps).
// Semua waktu dari timeline.json (build.py: suara ClipWize per tokoh, dipotong per baris). Karakter = sprite anime HD di kartu.
import { clamp, lerp, M as E } from './motion.js';
const tl = await (await fetch('timeline.json')).json();
export const FPS = 30, TOTAL = Math.round(tl.duration * FPS), DECK = 0;
const smooth = E.smooth;
const LX = 400, YX = 200;

// ---------- lights ----------
const BASE = { sunDisc: '#000000', sunSize: 0, stars: 0, lamps: 0, gain: '#ffffff', lift: '#000000', vig: 0.22, shadowExt: 10, cloud: '#ffffff' };
const LIGHTS = {
  lab_pagi: { az: 200, el: 28, sky: '#eef4ff', ground: '#9a9488', hemi: 1.12, sun: '#fff0d6', sunI: 2.5, fog: '#dce9f6', fogNear: 60, fogFar: 600,
    skyTop: '#3f86e8', skyHor: '#cfe6fa', sat: 1.1, gain: '#fffaf2', vig: 0.2, shadowExt: 8 },
  kelas_sore: { az: 196, el: 13, sky: '#ffe2c4', ground: '#8a6a4a', hemi: 0.85, sun: '#ffb877', sunI: 2.8, fog: '#f2c9a0', fogNear: 60, fogFar: 600,
    skyTop: '#7a86c8', skyHor: '#ffc896', sat: 1.06, gain: '#fff0e0', lift: '#060200', vig: 0.3, shadowExt: 8, cloud: '#ffd8bc' },
  yard_siang: { az: 160, el: 55, sky: '#e8f2ff', ground: '#7a8a4a', hemi: 1.15, sun: '#fff1d6', sunI: 2.9, sunSize: 0.01, fog: '#d4e8f8', fogNear: 60, fogFar: 700,
    skyTop: '#2f7fe6', skyHor: '#cfe8fb', sunDisc: '#fff6dc', sat: 1.12, gain: '#fffaf2', vig: 0.18, shadowExt: 12 },
  senja: { az: 270, el: 7, sky: '#f2c4b4', ground: '#8a6050', hemi: 1.3, sun: '#ffaa62', sunI: 2.6, fog: '#f4b48a', fogNear: 60, fogFar: 650,
    skyTop: '#5a5aa8', skyHor: '#ffb070', sunDisc: '#fff0c8', sunSize: 0.006, sat: 1.14, gain: '#fff4e8', lift: '#0c0502', vig: 0.26, shadowExt: 12, cloud: '#ffc6a0', flare: 1 },
};
const TINT = { lab_pagi: '#fffaf4', kelas_sore: '#ffe6cf', yard_siang: '#fffcf4', senja: '#ffd9b8' };

// ---------- spots ----------
const DAY = { Uki: [YX - 0.95, -5.55] };
const SPOT = {
  lab: { set: 'lab', cdir: [0, 0, 1], pos: { Uki: [LX - 0.28, 0.2] } },
  halaman: { set: 'halaman', cdir: [0.08, 0, 1], pos: DAY },
  indoor: { set: 'kelas', cdir: [1, 0, 0.12], pos: { Uki: [-3.3, 0.36] } },
};

const SCENE = {
  'Rumah Uki Pagi': { spot: 'indoor', light: 'kelas_sore' },
  'Lab Ujian': { spot: 'lab', light: 'lab_pagi' },
  'Halaman Sekolah': { spot: 'halaman', light: 'yard_siang' },
  'Rumah Uki Sore': { spot: 'indoor', light: 'senja' },
};
const BENCH_C = [LX - 0.22, 0.769, 1.12], SW_C = [LX + 2.3 - 0.07, 0.8, -4 + 0.62 + 0.09], MON_C = [LX + 1.15, 1.11, -4 + 0.52 + 0.021];
const BENCH_KINDS = new Set(['kupas', 'gigit', 'pasang', 'warna', 'potong', 'rj45', 'crimp', 'tester1', 'tester2', 'zoom']);

// ---------- shots dari timeline ----------
const fr = (t) => Math.round(t * FPS);
export const SHOTS = [];
tl.scenes.forEach((s, si) => {
  const cfg = SCENE[s.name]; if (!cfg) throw new Error('scene tanpa setting: ' + s.name);
  const sh = s.shots.length ? s.shots : [{ t: s.t0, shot: 'wide' }];
  sh.forEach((x, i) => { const a = i === 0 ? fr(s.t0) : fr(x.t), b = (i + 1 < sh.length ? fr(sh[i + 1].t) : fr(s.t1)) - 1;
    if (b >= a) SHOTS.push({ id: `${si}_${i}_${x.shot}`, a, b, si, shot: x.shot, light: cfg.light, ...cfg }); });
});
SHOTS[SHOTS.length - 1].b = TOTAL - 1;
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
export const lightFor = (S) => ({ ...BASE, ...LIGHTS[S.light] });
const firstShot = (kind) => SHOTS.find((s) => s.shot === kind);

// ---------- kamera ----------
const norm = (v) => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
const rotY = (v, a) => [v[0] * Math.cos(a) - v[2] * Math.sin(a), 0, v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const rightOf = (cd) => [-cd[2], 0, cd[0]];
const posOf = (S, who) => { const p = SPOT[S.spot].pos[who]; return [p[0], 0, p[1]]; };
const castOf = (S) => tl.scenes[S.si].cast.map((c) => c.who);
const HT = Math.tan((20 * Math.PI) / 180) * 0.5625; // tan(hfov/2) pada fov 40
export const camAt = (f) => {
  const S = shotAt(f), sp = SPOT[S.spot], cd = norm(sp.cdir), R = rightOf(cd);
  const p = clamp((f - S.a) / Math.max(12, S.b - S.a)), q = smooth(p), lt = (f - S.a) / FPS;
  const [kind, arg] = S.shot.split(':'); const cast = castOf(S); const P = cast.map((w) => posOf(S, w));
  const drift = Math.sin(f * 0.021) * 0.015;
  let target, dist, hgt, fov, ang = 0;
  if (kind === 'wide') { const xs = P.map((v) => v[0] * R[0] + v[2] * R[2]); const half = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.42;
    const cen = P.reduce((a, b) => [a[0] + b[0] / P.length, 0, a[2] + b[2] / P.length], [0, 0, 0]);
    target = [cen[0], 1.05, cen[2]]; dist = Math.max(4.9, half / HT) * lerp(1.06, 1.0, q); hgt = 0.45; fov = 40; }
  else if (kind === 'two') { const who = arg ? arg.split(',') : cast; const Q = who.map((w) => posOf(S, w));
    const cen = Q.reduce((a, b) => [a[0] + b[0] / Q.length, 0, a[2] + b[2] / Q.length], [0, 0, 0]);
    target = [cen[0], 1.24, cen[2]]; dist = lerp(3.35, 3.1, q); hgt = 0.14; fov = 38; }
  else if (kind === 'mcu' || kind === 'cu') {
    const me = posOf(S, arg); let other = null, bd = 1e9; P.forEach((x, i) => { if (cast[i] === arg) return; const d = Math.hypot(x[0] - me[0], x[2] - me[2]); if (d < bd) { bd = d; other = x; } });
    const side = other ? Math.sign((other[0] - me[0]) * R[0] + (other[2] - me[2]) * R[2]) || 1 : 0;
    if (kind === 'mcu') { target = [me[0], 1.31, me[2]]; dist = lerp(1.95, 1.8, q); hgt = 0.1; fov = 35; ang = side * 0.26; }
    else { target = [me[0], 1.43, me[2]]; dist = lerp(1.1, 1.0, q); hgt = 0.02; fov = 32; ang = side * 0.16; }
  } else if (kind === 'insert') {
    let pos, look, fv = 42;
    if (BENCH_KINDS.has(arg)) { const c = BENCH_C, zoom = 1; look = [c[0] + drift * 0.15, c[1], c[2] + 0.015];
      pos = [c[0] + drift * 0.25, c[1] + lerp(0.72, 0.66, q) * zoom, c[2] + lerp(0.24, 0.21, q) * zoom]; }
    else if (arg === 'switch') { const c = SW_C; look = [c[0] + lerp(-0.02, 0.0, q), c[1] + 0.005, c[2]]; pos = [c[0] + lerp(-0.06, 0.02, q), c[1] + 0.09, c[2] + lerp(0.62, 0.55, q)]; fv = 30; }
    else { const c = MON_C; look = [c[0], c[1] - 0.02, c[2]]; pos = [c[0] + drift, c[1] + 0.02, c[2] + lerp(0.86, 0.8, q)]; fv = 52; }
    if (arg === 'crimp' && lt > 0.42 && lt < 0.7) { const k = Math.sin((lt - 0.42) * 70) * (0.7 - lt) * 0.05; pos = [pos[0] + k, pos[1] + k * 0.5, pos[2]]; }
    if (arg === 'tester1' || arg === 'tester2') fv = 44;
    return { pos, look, fov: fv, roll: 0 };
  }
  const dir = rotY(cd, ang);
  return { pos: [target[0] + dir[0] * dist + R[0] * drift, target[1] + hgt, target[2] + dir[2] * dist + R[2] * drift], look: target, fov, roll: 0 };
};
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), kind = S.shot.split(':')[0];
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  return { focus: d, cinf: { wide: 0, two: 5, mcu: 9, cu: 12, insert: 7 }[kind] ?? 0, near: 1 };
};

// ---------- status dunia lab: alas sisipan, monitor ping, LED switch ----------
const warnaLine = tl.scenes.flatMap((s) => s.lines).find((l) => l.text.startsWith('Putih oranye'));
const WARNA_T = (() => { const out = []; const ws = warnaLine?.words || []; for (let i = 0; i < ws.length; i++) { const w = ws[i][0].toLowerCase();
  out.push(ws[i][1]); if (w.startsWith('putih')) i++; } return out.slice(0, 8); })();
const PING0 = firstShot('insert:ping')?.a ?? 1e9, SW0 = (firstShot('insert:switch')?.a ?? 1e9) + 12;
export const worldAt = (f) => {
  const S = shotAt(f), t = f / FPS, [kind, arg] = S.shot.split(':');
  const lab = { ins: kind === 'insert' && BENCH_KINDS.has(arg) ? arg : 'mat', t: Math.round((f - S.a)) / FPS, ping: f >= PING0 ? (f - PING0) / FPS : -1, sw: f >= SW0 ? (f - SW0) / FPS : 0 };
  if (lab.ins === 'warna') { let hi = -1; WARNA_T.forEach((x, i) => { if (t >= x - 0.05) hi = i; }); lab.hi = hi; lab.dt = hi >= 0 ? Math.round((t - WARNA_T[hi]) * 30) / 30 : 0; }
  if (lab.ins === 'mat') delete lab.t;
  return { set: SPOT[S.spot].set, props: S.props, lab };
};

// ---------- karakter: sprite anime HD -> kartu ----------
const loadImg = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.decode().then(() => res(i), () => res(i)); i.onerror = () => rej(new Error('gagal memuat ' + u)); i.src = u; });
const CH = {};
const names = [...new Set(tl.scenes.flatMap((s) => s.cast.map((c) => c.who)))];
for (const who of names) {
  const k = who.toLowerCase(), cfg = await (await fetch(`chars/${k}/cfg.json`)).json(), I = {};
  await Promise.all([...cfg._used.pose.map((p) => loadImg(`chars/${k}/body_${p}.png`).then((i) => (I['b_' + p] = i))),
    ...cfg._used.expr.map((e) => loadImg(`chars/${k}/head_${e}.png`).then((i) => (I['h_' + e] = i))),
    ...cfg._used.expr.map((e) => loadImg(`chars/${k}/head_${e}_nm.png`).then((i) => (I['n_' + e] = i), () => null)), // tanpa mulut bawaan
    ...cfg.mouth.shapes.map((m) => loadImg(`chars/${k}/mouth_${m}.png`).then((i) => (I['m_' + m] = i))),
    loadImg(`chars/${k}/lid.png`).then((i) => (I.lid = i))]);
  CH[who] = { cfg, I };
}
const KS = 711 / 1300;
function drawChar(g, ch, st) {
  const c = ch.cfg, I = ch.I, b = c.body, k = KS;
  const pose = I['b_' + st.pose] ? st.pose : 'diam', ex = I['h_' + st.expr] ? st.expr : 'netral';
  g.save(); g.translate(300, 975); g.scale(k, k); g.translate(-b.center_x, -b.feet_y);
  g.drawImage(I['b_' + pose], 0, 0, b.canvas[0], b.canvas[1]);
  const dx = b.head_dx[pose] ?? -34; g.translate(c.head.paste_on_body[0] + dx + 200, 285 + st.headY); g.rotate(st.headRot); g.translate(-200, -285);
  const [hw, hh] = c.head.canvas, [lw, lh] = c.blink.canvas || c.head.canvas;
  const talking = st.mouth !== 'tutup' && I['m_' + st.mouth];
  g.drawImage(talking && I['n_' + ex] ? I['n_' + ex] : I['h_' + ex], 0, 0, hw, hh); // saat a/i/u/e/o: kepala tanpa mulut bawaan (tidak dobel)
  if (st.blink && c.blink.blink_ok.includes(ex)) g.drawImage(I.lid, 0, 0, lw, lh);
  if (st.mouth !== 'tutup' && I['m_' + st.mouth]) { const m = c.mouth.paste_on_head_topleft; g.drawImage(I['m_' + st.mouth], m[0], m[1], c.mouth.canvas[0], c.mouth.canvas[1]); }
  g.restore();
}
// gulungan kabel LAN tersampir di bahu Uki (adegan pembuka: "kabel apa lompat tali?")
const COIL = { cy: 505 };
function drawCoil(g) {
  const loop = (cx, cy, rx, ry, rot, a0 = 0, a1 = Math.PI * 2) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, a0, a1); g.lineWidth = 15; g.strokeStyle = '#1f2a44'; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#3d7fd9'; g.stroke(); };
  const y = COIL.cy; g.lineCap = 'round'; // gulungan diselempangkan: atas di bahu kiri layar, bawah di pinggang kanan
  for (let i = 0; i < 5; i++) loop(300 + i * 4, y + i * 3, 44 + i * 3, 90 + i * 2, -0.5 + i * 0.05);
  g.beginPath(); g.moveTo(340, y + 76); g.bezierCurveTo(366, y + 120, 340, y + 160, 356, y + 196); g.lineWidth = 15; g.strokeStyle = '#1f2a44'; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#3d7fd9'; g.stroke();
  g.fillStyle = 'rgba(225,240,255,.85)'; g.strokeStyle = '#1f2a44'; g.lineWidth = 4; g.beginPath(); g.roundRect(342, y + 192, 30, 40, 6); g.fill(); g.stroke();
  g.fillStyle = '#e8b830'; for (let i = 0; i < 4; i++) g.fillRect(346 + i * 6.5, y + 220, 3.5, 9);
}
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const BLINK = {}; names.forEach((w, i) => { const r = rng(i * 7919 + w.length * 131); const arr = []; let t = 1 + r() * 2; while (t < tl.duration + 5) { arr.push(t); t += 2.2 + r() * 3.6; } BLINK[w] = arr; });
const keyAt = (keys, t) => { let k = keys[0]; for (const z of keys) { if (z.t <= t) k = z; else break; } return k; };
const lineAt = (sc, t) => { let l = null; for (const z of sc.lines) if (z.t0 - 0.05 <= t && t <= z.t1 + 0.25) l = z; return l; };
const mouthAt = (l, t) => { if (!l || l.vo || t < l.t0 || t > l.t1 + 0.05) return 'tutup'; let s = 'tutup'; for (const v of l.visemes) { if (v[0] <= t) s = v[1]; else break; } return s; };
const envAt = (l, t) => (l && !l.vo ? l.env[Math.floor((t - l.env_t0) * 50)] ?? 0 : 0);
const q2 = (x, n) => Math.round(x * n) / n;
export const actorsAt = (f) => {
  const S = shotAt(f), sc = tl.scenes[S.si], t = f / FPS, l = lineAt(sc, t), tint = TINT[S.light];
  if (S.shot.startsWith('insert')) return [];
  const out = sc.cast.map((c, i) => {
    const k = keyAt(sc.keys[c.who], t), sp = l && !l.vo && l.who === c.who, talk = sp ? envAt(l, t) : 0;
    const blink = BLINK[c.who].some((b) => t >= b && t < b + 0.14);
    const st = { pose: k.pose, expr: k.expr, mouth: sp ? mouthAt(l, t) : 'tutup', blink,
      headY: q2(-6 * talk, 2), headRot: q2(0.012 * Math.sin(t * 3.1 + i) * (talk > 0 ? 1 : 0.3), 400) };
    const P = posOf(S, c.who), dt = t - k.t;
    let s = 1 + 0.004 * Math.sin(t * 1.9 + i * 2), y = 0;
    if (dt >= 0 && dt < 0.3 && k.t > sc.t0 + 0.3) { const qq = Math.sin(Math.PI * dt / 0.3); s *= 1 + 0.02 * qq; if (k.expr === 'kaget') y = 0.07 * qq; if (k.expr === 'senang') y = 0.025 * qq; }
    const key = `${c.who}|${st.pose}|${st.expr}|${st.mouth}|${st.blink}|${st.headY}|${st.headRot}`;
    return { who: c.who, key, draw: (p, g) => drawChar(g, CH[c.who], st), x: P[0], y, z: P[2], s, flip: c.face === 'left', tint, roll: 0.004 * Math.sin(t * 0.9 + i) };
  });
  if (sc.name === 'Buka') { const u = out.find((a) => a.who === 'Uki'); if (u) { const C = camAt(f), d = norm([C.pos[0] - u.x, 0, C.pos[2] - u.z]);
    out.push({ key: 'coil', draw: (p, g) => drawCoil(g), x: u.x + d[0] * 0.06, y: u.y, z: u.z + d[2] * 0.06, s: u.s, flip: u.flip, tint, roll: u.roll, blob: false, shadow: false, order: 3 }); } }
  return out;
};
export const fxAt = () => [];

// ---------- overlay: caption karaoke, label langkah, kartu hari, kartu penutup (urutan T568B), fade ----------
const COL = { Uki: '#5ab4ff', Riska: '#6fdca6', Seni: '#ff9cbc', Arum: '#bf9cff' };
const chunks = (words) => { const out = []; let cur = [];
  words.forEach((w, i) => { cur.push(i); const len = cur.map((j) => words[j][0].length + 1).reduce((a, b) => a + b, 0); if (cur.length >= 6 || len > 30 || /[.?!]$/.test(w[0])) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur); return out; };
const allLines = tl.scenes.flatMap((s) => s.lines);
export const overlayAt = (f) => {
  const S = shotAt(f), sc = tl.scenes[S.si], t = f / FPS, ov = [];
  if (sc.card && t - sc.t0 < 2.2) { const a = Math.min(smooth((t - sc.t0) / 0.25), 1 - smooth((t - sc.t0 - 1.8) / 0.4));
    if (a > 0.02) ov.push({ lines: [sc.card], x: 0.5, y: 0.13, s: 0.75 + 0.25 * a, opts: { bg: '#fff4e0', fg: '#3a2a1a', fs: 64 } }); }
  const ec = (sc.endcards || []).find((e) => t >= e.t0);
  const co = allLines.find((z) => z.callout && t >= z.t0 - 0.1 && t <= z.t1 + 0.45);
  if (co && !ec) { const k = q2(Math.min(smooth((t - co.t0 + 0.1) / 0.28), 1 - smooth((t - co.t1 - 0.2) / 0.25)), 30); if (k > 0.02) ov.push({ draw: 'callout', args: { lines: co.callout.split('|'), k, y: 0.14 } }); }
  const l = lineAt(sc, t);
  if (!ec && l && t >= l.t0 - 0.02 && t <= l.t1 + 0.2 && l.words?.length) {
    const ws = l.words; let cur = -1; ws.forEach((w, i) => { if (w[1] <= t) cur = i; });
    const ch = chunks(ws); let ci = 0; ch.forEach((c, i) => { if (cur >= c[0]) ci = i; });
    const idx = ch[ci], cw = idx.map((i) => ws[i][0].replace(/"/g, ''));
    ov.push({ draw: 'caption', args: { words: cw, cur: t > l.t1 + 0.05 ? cw.length : idx.indexOf(cur), col: l.vo ? '#cfc8ee' : COL[l.who] || '#ffd166', vo: !!l.vo, y: 0.885 } });
  }
  if (ec) ov.push({ draw: 'chart', args: { a: q2(smooth((t - ec.t0) / 0.5), 30), t: q2((t - ec.t0) / 1.6, 30) } });
  const nxt = tl.scenes[S.si + 1];
  const fout = !nxt ? smooth((t - (sc.t1 - 0.4)) / 0.4) : 0;
  const fa = q2(fout, 40); if (fa > 0.01) ov.push({ draw: 'fade', args: { a: fa } });
  return ov;
};
