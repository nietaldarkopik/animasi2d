// "Dia Selalu Ngerusak Foto Kelas" — story untuk engine cartoon-audio-short (three.js toon + ink, 1080x1920, 30 fps).
// Semua waktu dari timeline.json (build.py: suara ClipWize per tokoh, dipotong per baris). Karakter = sprite anime HD di kartu.
import { clamp, lerp, M as E } from './motion.js';
const tl = await (await fetch('timeline.json')).json();
export const FPS = 30, TOTAL = Math.round(tl.duration * FPS), DECK = 0;
const smooth = E.smooth;
const YX = 200, STX = 800;

// ---------- lights ----------
const BASE = { sunDisc: '#000000', sunSize: 0, stars: 0, lamps: 0, gain: '#ffffff', lift: '#000000', vig: 0.22, shadowExt: 10, cloud: '#ffffff' };
const LIGHTS = {
  kelas_sore: { az: 196, el: 13, sky: '#ffe2c4', ground: '#8a6a4a', hemi: 0.85, sun: '#ffb877', sunI: 2.8, fog: '#f2c9a0', fogNear: 60, fogFar: 600,
    skyTop: '#7a86c8', skyHor: '#ffc896', sat: 1.06, gain: '#fff0e0', lift: '#060200', vig: 0.3, shadowExt: 8, cloud: '#ffd8bc' },
  yard_pagi: { az: 140, el: 34, sky: '#e8f2ff', ground: '#7a8a4a', hemi: 1.15, sun: '#fff1d6', sunI: 2.6, fog: '#d4e8f8', fogNear: 60, fogFar: 700,
    skyTop: '#2f7fe6', skyHor: '#cfe8fb', sunDisc: '#fff6dc', sunSize: 0.004, sat: 1.12, gain: '#fffaf2', vig: 0.18, shadowExt: 12 },
  senja: { az: 270, el: 7, sky: '#f2c4b4', ground: '#8a6050', hemi: 1.3, sun: '#ffaa62', sunI: 2.6, fog: '#f4b48a', fogNear: 60, fogFar: 650,
    skyTop: '#5a5aa8', skyHor: '#ffb070', sunDisc: '#fff0c8', sunSize: 0.006, sat: 1.14, gain: '#fff4e8', lift: '#0c0502', vig: 0.26, shadowExt: 12, cloud: '#ffc6a0', flare: 1 },
};
LIGHTS.yard_siang = { ...LIGHTS.yard_pagi, az: 160, el: 55, sunI: 2.9, sunSize: 0.01 };
const TINT = { kelas_sore: '#ffe6cf', yard_pagi: '#fffaf0', yard_siang: '#fffcf4', senja: '#ffd9b8' };

// ---------- spots: posisi tokoh (x,z) + cdir (arah dari tokoh ke kamera) ----------
const DAY = { Uki: [YX - 0.95, -5.55], Riska: [YX - 0.32, -5.95], Seni: [YX + 0.32, -5.6], Arum: [YX + 0.95, -5.9] };
const SPOT = {
  gateD: { set: 'halaman', cdir: [0.08, 0, 1], pos: DAY },
  gateS: { set: 'halaman', cdir: [0.08, 0, 1], low: 1, pos: DAY },
  gateF: { set: 'halaman', cdir: [0.08, 0, 1], low: 1, pos: { Seni: [YX - 1.0, -5.6], Uki: [YX - 0.45, -5.95], Riska: [YX + 0.1, -5.6], Arum: [YX + 0.65, -5.95] } },
  kelasA: { set: 'kelas', cdir: [1, 0, 0.12], pos: { Arum: [-3.3, 0.36], Seni: [-3.6, -0.36] } },
  kelasT: { set: 'kelas', cdir: [1, 0, 0.12], pos: { Uki: [-3.5, 0.42], Ujang: [-3.5, 0.42], Devi: [-3.3, -0.4] } },
};
const SCENE = {
  Kursi: { spot: 'kelasT', light: 'kelas_sore' },
  Sila: { spot: 'kelasT', light: 'kelas_sore' },
  Jongkok: { spot: 'kelasT', light: 'kelas_sore' },
  Hook: { spot: 'gateD', light: 'yard_pagi', cam: true },
  Kelulusan: { spot: 'gateD', light: 'yard_siang', cam: true },
  Album: { spot: 'kelasA', light: 'kelas_sore' },
  Pengakuan: { spot: 'gateS', light: 'senja', cam: true },
  Foto: { spot: 'gateF', light: 'senja', center: 'Riska' },
};
const PHOTO = new Set(['album', 'album_seni', 'album_arum', 'album_kosong', 'foto_bayangan', 'foto_hasil']);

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
export const lightFor = (S) => ({ ...BASE, ...LIGHTS[S.light], ...(S.shot.startsWith('insert') ? { flare: 0 } : {}) });

// ---------- kamera ----------
const norm = (v) => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
const rotY = (v, a) => [v[0] * Math.cos(a) - v[2] * Math.sin(a), 0, v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const rightOf = (cd) => [-cd[2], 0, cd[0]];
const posOf = (S, who) => { const p = SPOT[S.spot].pos[who]; return [p[0], 0, p[1]]; };
const castOf = (S) => tl.scenes[S.si].cast.map((c) => c.who);
const HT = Math.tan((20 * Math.PI) / 180) * 0.5625;
export const camAt = (f) => {
  const S = shotAt(f), sp = SPOT[S.spot], cd = norm(sp.cdir), R = rightOf(cd);
  const p = clamp((f - S.a) / Math.max(12, S.b - S.a)), q = smooth(p);
  let [kind, arg] = S.shot.split(':'); const cast = castOf(S); const P = cast.map((w) => posOf(S, w));
  const drift = Math.sin(f * 0.021) * 0.015;
  if (kind === 'insert' && arg === 'lensa') { kind = 'two'; arg = undefined; }
  let target, dist, hgt, fov, ang = 0;
  if (kind === 'wide') { const xs = P.map((v) => v[0] * R[0] + v[2] * R[2]); const half = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.42;
    const cen = P.reduce((a, b) => [a[0] + b[0] / P.length, 0, a[2] + b[2] / P.length], [0, 0, 0]);
    if (S.center) { const c = posOf(S, S.center); cen[0] = lerp(cen[0], c[0], 0.85); cen[2] = lerp(cen[2], c[2], 0.85); }
    target = [cen[0], 1.05, cen[2]]; dist = Math.max(4.9, half / HT) * lerp(1.06, 1.0, q); hgt = 0.45; fov = 40;
    if (sp.low) { hgt -= 0.62; target = [target[0], target[1] + 0.22, target[2]]; } }
  else if (kind === 'two') { const who = arg ? arg.split(',') : cast; const Q = who.map((w) => posOf(S, w));
    const cen = Q.reduce((a, b) => [a[0] + b[0] / Q.length, 0, a[2] + b[2] / Q.length], [0, 0, 0]);
    target = [cen[0], 1.24, cen[2]]; dist = lerp(3.35, 3.1, q); hgt = 0.14; fov = 38;
    if (!arg) { dist = lerp(4.1, 3.7, q); fov = 40; }
    if (sp.low) { hgt -= 0.3; target = [target[0], target[1] + 0.22, target[2]]; } }
  else if (kind === 'mcu' || kind === 'cu') {
    const me = posOf(S, arg); let other = null, bd = 1e9; P.forEach((x, i) => { if (cast[i] === arg) return; const d = Math.hypot(x[0] - me[0], x[2] - me[2]); if (d < bd) { bd = d; other = x; } });
    const side = other ? Math.sign((other[0] - me[0]) * R[0] + (other[2] - me[2]) * R[2]) || 1 : 0;
    const st_ = (tl.scenes[S.si].cast.find((c) => c.who === arg) || {}).stance, low_ = { kursi: 0.34, sila: 0.52, jongkok: 0.58 }[st_] || 0;   // tokoh duduk: bidik lebih rendah
    if (kind === 'mcu') { target = [me[0], 1.31 - low_, me[2]]; dist = lerp(1.95, 1.8, q); hgt = 0.1 - low_ * 0.3; fov = 35; ang = side * 0.26; }
    else { target = [me[0], 1.43 - low_, me[2]]; dist = lerp(1.1, 1.0, q); hgt = 0.02 - low_ * 0.1; fov = 32; ang = side * 0.16; }
  } else if (kind === 'insert') { // sisipan foto/album: dari atas meja studio
    const c = [STX, 0.004, 0], look = [c[0] + drift * 0.15, c[1], c[2] + 0.015];
    const pos = [c[0] + drift * 0.25, c[1] + lerp(0.72, 0.66, q), c[2] + lerp(0.24, 0.21, q)];
    return { pos, look, fov: 42, roll: 0 };
  }
  const dir = rotY(cd, ang);
  return { pos: [target[0] + dir[0] * dist + R[0] * drift, target[1] + hgt, target[2] + dir[2] * dist + R[2] * drift], look: target, fov, roll: 0 };
};
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), kind = S.shot.split(':')[0];
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  return { focus: d, cinf: { wide: 0, two: 5, mcu: 9, cu: 12, insert: 7 }[kind] ?? 0, near: 1 };
};

// ---------- karakter: sprite anime HD -> kartu ----------
const loadImg = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.decode().then(() => res(i), () => res(i)); i.onerror = () => rej(new Error('gagal memuat ' + u)); i.src = u; });
const CH = {};
const names = [...new Set(tl.scenes.flatMap((s) => s.cast.map((c) => c.who)))];
for (const who of names) {
  const k = who.toLowerCase(), cfg = await (await fetch(`chars/${k}/cfg.json`)).json(), I = {};
  await Promise.all([...cfg._used.pose.map((p) => loadImg(`chars/${k}/body_${p}.png`).then((i) => (I['b_' + p] = i))),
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
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function drawChair(g, P, ox, oy, gy) { // kursi sekolah kayu+besi, digambar di kartu (koordinat kanvas kit) di belakang badan
  const ys = oy + P.seat_y, INK = '#2c2220', WOOD = '#c4925c', WOOD2 = '#a8764a', MET = '#7b8594';
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = INK;
  const leg = (x, y0, y1) => { g.strokeStyle = INK; g.lineWidth = 20; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.strokeStyle = MET; g.lineWidth = 11; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); };
  if (P.view === 'depan') {
    const cx = ox + (P.x0 + P.x1) / 2, hw = 190;
    rr(g, cx - hw + 20, ys - 330, 2 * hw - 40, 150, 16); g.fillStyle = WOOD2; g.fill(); g.stroke();   // sandaran (sebagian tertutup badan)
    leg(cx - hw + 30, ys + 20, gy); leg(cx + hw - 30, ys + 20, gy);
    rr(g, cx - hw, ys - 6, 2 * hw, 40, 14); g.fillStyle = WOOD; g.fill(); g.stroke();
  } else {   // profil: sprite menghadap kiri, punggung kursi di kanan
    const bx = ox + P.back_x + 10, fx = bx - 420;
    leg(bx + 6, ys + 20, gy); leg(fx + 30, ys + 20, gy);
    g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(fx + 30, gy - 110); g.lineTo(bx + 6, gy - 110); g.stroke(); g.strokeStyle = MET; g.lineWidth = 6; g.stroke();
    g.lineWidth = 7; g.strokeStyle = INK;
    g.save(); g.translate(bx, ys); g.rotate(0.07); rr(g, -10, -340, 34, 330, 12); g.fillStyle = WOOD2; g.fill(); g.stroke(); g.restore();   // sandaran miring
    rr(g, fx, ys - 6, bx - fx + 22, 40, 14); g.fillStyle = WOOD; g.fill(); g.stroke();
  }
  g.restore();
}
function drawSeated(g, ch, st) {
  const c = ch.cfg, I = ch.I, S = c.seat, b = c.body, view = st.view || 'depan';
  const pose = SEATP.has(st.pose) && st.pose.startsWith(st.stance === 'jongkok' ? 'jongkok' : st.stance) ? st.pose : BASEP[st.stance];
  const P = S.poses[`${pose}_${view}`] || S.poses[`${BASEP[st.stance]}_${view}`]; const key = S.poses[`${pose}_${view}`] ? `${pose}_${view}` : `${BASEP[st.stance]}_${view}`;
  g.save(); g.translate(300, 975); g.scale(KS, KS); g.translate(-b.center_x, -b.feet_y);
  const ox = b.center_x - (P.x0 + P.x1) / 2, oy = b.feet_y - P.h;
  if (st.stance === 'kursi') drawChair(g, P, ox, oy, b.feet_y);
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
    if (st.mouth !== 'tutup' && VIS[st.mouth] && HS[VIS[st.mouth]]) nm = VIS[st.mouth]; else if (st.blink && HS.m_kedip && nm === 'netral') nm = 'm_kedip';
    const H = HS[nm]; g.translate(-H.anchor[0], -H.anchor[1]); g.drawImage(I['hs_' + view + '_' + nm], 0, 0, H.w, H.h);
  }
  g.restore();
}
function drawChar(g, ch, st) {
  if (st.stance && ch.cfg.seat) return drawSeated(g, ch, st);
  const c = ch.cfg, I = ch.I, b = c.body, k = KS;
  const pose = I['b_' + st.pose] ? st.pose : 'diam', ex = I['h_' + st.expr] ? st.expr : 'netral';
  g.save(); g.translate(300, 975); g.scale(k, k); g.translate(-b.center_x, -b.feet_y);
  g.drawImage(I['b_' + pose], 0, 0, b.canvas[0], b.canvas[1]);
  const dx = b.head_dx[pose] ?? -34; g.translate(c.head.paste_on_body[0] + dx + 200, 285 + st.headY); g.rotate(st.headRot); g.translate(-200, -285);
  const [hw, hh] = c.head.canvas, [lw, lh] = c.blink.canvas || c.head.canvas;
  const mth = ex === 'sedih' ? ({ a: 'o', e: 'u', i: 'u' }[st.mouth] || st.mouth) : st.mouth; // wajah sedih: mulut kecil/bulat, bukan senyum lebar
  const talking = mth !== 'tutup' && I['m_' + mth];
  g.drawImage(talking && I['n_' + ex] ? I['n_' + ex] : I['h_' + ex], 0, 0, hw, hh);
  if (st.blink && c.blink.blink_ok.includes(ex)) g.drawImage(I.lid, 0, 0, lw, lh);
  if (mth !== 'tutup' && I['m_' + mth]) { const m = c.mouth.paste_on_head_topleft; g.drawImage(I['m_' + mth], m[0], m[1], c.mouth.canvas[0], c.mouth.canvas[1]); }
  g.restore();
}
// kamera DSLR kecil yang tergantung di leher Riska (kartu tambahan di depan badan)
function drawCam(g) {
  g.save(); g.translate(300, 520); g.scale(0.5, 0.5); g.translate(-300, -552); g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = '#7a1f2a'; g.lineWidth = 12; g.beginPath(); g.moveTo(258, 410); g.lineTo(250, 520); g.moveTo(346, 410); g.lineTo(352, 520); g.stroke();
  g.fillStyle = '#2c3140'; g.strokeStyle = '#14121c'; g.lineWidth = 7; g.beginPath(); g.roundRect(228, 512, 144, 92, 14); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(262, 494, 50, 26, 8); g.fill(); g.stroke();
  g.fillStyle = '#3b4155'; g.beginPath(); g.roundRect(236, 520, 44, 18, 6); g.fill();
  g.fillStyle = '#14121c'; g.beginPath(); g.arc(300, 560, 38, 0, 7); g.fill();
  g.fillStyle = '#3d5878'; g.beginPath(); g.arc(300, 560, 28, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(291, 550, 9, 6, -0.6, 0, 7); g.fill();
  g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(352, 530, 5, 0, 7); g.fill();
  g.restore();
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
  if (isStudio(S)) return [];
  const out = sc.cast.map((c, i) => {
    const k = keyAt(sc.keys[c.who], t), sp = l && !l.vo && l.who === c.who, talk = sp ? envAt(l, t) : 0;
    const blink = BLINK[c.who].some((b) => t >= b && t < b + 0.14);
    const st = { pose: k.pose, stance: c.stance || null, view: c.view || 'depan', expr: k.expr, mouth: sp ? mouthAt(l, t) : 'tutup', blink,
      headY: q2(-6 * talk, 2), headRot: q2(0.012 * Math.sin(t * 3.1 + i) * (talk > 0 ? 1 : 0.3), 400) };
    const P = posOf(S, c.who), dt = t - k.t;
    let s = 1 + 0.004 * Math.sin(t * 1.9 + i * 2), y = 0;
    if (dt >= 0 && dt < 0.3 && k.t > sc.t0 + 0.3) { const qq = Math.sin(Math.PI * dt / 0.3); s *= 1 + 0.02 * qq; if (k.expr === 'kaget') y = 0.07 * qq; if (k.expr === 'senang') y = 0.025 * qq; }
    const key = `${c.who}|${st.stance}|${st.view}|${st.pose}|${st.expr}|${st.mouth}|${st.blink}|${st.headY}|${st.headRot}`;
    return { who: c.who, key, draw: (p, g) => drawChar(g, CH[c.who], st), x: P[0], y, z: P[2], s, flip: (c.stance && c.view && c.view !== 'depan') ? c.face === 'right' : c.face === 'left', tint, roll: 0.004 * Math.sin(t * 0.9 + i) };
  });
  if (S.cam) { const u = out.find((a) => a.who === 'Riska'); if (u) { const C = camAt(f), d = norm([C.pos[0] - u.x, 0, C.pos[2] - u.z]);
    out.push({ key: 'cam', draw: (p, g) => drawCam(g), x: u.x + d[0] * 0.06, y: u.y, z: u.z + d[2] * 0.06, s: u.s, flip: u.flip, tint, roll: u.roll, blob: false, shadow: false, order: 3 }); } }
  return out;
};
export const fxAt = () => [];

// ---------- sisipan foto / album (kanvas 768x1280 di meja studio) ----------
const INKP = '#2a2430', HAND = '"Segoe Print", "Comic Sans MS", "Segoe UI"';
const ease3 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const pop = (x) => { x = Math.min(1, Math.max(0, x)); return x < 1 ? 1 + 1.6 * Math.pow(x - 1, 3) + 0.6 * Math.pow(x - 1, 2) : 1; }; // overshoot ringan
const headAt = (g, who, expr, cx, by, w) => { const ch = CH[who], im = ch.I['h_' + expr] || ch.I.h_netral; const [hw, hh] = ch.cfg.head.canvas; const s = w / hw; g.drawImage(im, cx - w / 2, by - hh * s, w, hh * s); };
// polaroid: (cx, cy) pusat, w lebar bingkai; scene(g, ph) menggambar isi foto di kotak ph = {x,y,w,h} (klip)
function polaroid(g, cx, cy, w, rot, k, cap, scene, tape = true) {
  if (k <= 0.01) return; const h = w * 1.18, ph = { x: -w / 2 + w * 0.06, y: -h / 2 + w * 0.06, w: w * 0.88, h: w * 0.88 };
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(k, k);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(-w / 2 + 10, -h / 2 + 14, w, h, 8); g.fill();
  g.fillStyle = '#fffdf6'; g.strokeStyle = '#cfc6b2'; g.lineWidth = 3; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 8); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.rect(ph.x, ph.y, ph.w, ph.h); g.clip(); scene(g, ph); g.restore();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.strokeRect(ph.x, ph.y, ph.w, ph.h);
  if (cap) { g.fillStyle = INKP; g.font = `700 ${Math.round(w * 0.075)}px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cap, 0, h / 2 - w * 0.095); g.textAlign = 'left'; }
  if (tape) { g.save(); g.translate(0, -h / 2 + 6); g.rotate(-0.05); g.fillStyle = 'rgba(255,226,120,.82)'; g.fillRect(-w * 0.14, -16, w * 0.28, 34); g.restore(); }
  g.restore();
}
const bgGrad = (g, ph, c1, c2) => { const gr = g.createLinearGradient(0, ph.y, 0, ph.y + ph.h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(ph.x, ph.y, ph.w, ph.h); };
const headScene = (who, expr, c1, c2, scale = 1.15, extra) => (g, ph) => { bgGrad(g, ph, c1, c2); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(ph.x, ph.y + ph.h * 0.72, ph.w, ph.h * 0.28);
  headAt(g, who, expr, ph.x + ph.w / 2, ph.y + ph.h + ph.w * 0.12, ph.w * scale); if (extra) extra(g, ph); };
const pageBg = (g) => { g.fillStyle = '#262230'; g.fillRect(0, 0, 768, 1280); g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 40; y < 1280; y += 40) g.fillRect(0, y, 768, 2); };
const zzz = (g, ph) => { g.fillStyle = '#3a3a78'; g.font = `900 ${Math.round(ph.w * 0.16)}px "Segoe UI"`; g.fillText('Z', ph.x + ph.w * 0.7, ph.y + ph.h * 0.28); g.font = `900 ${Math.round(ph.w * 0.11)}px "Segoe UI"`; g.fillText('z', ph.x + ph.w * 0.82, ph.y + ph.h * 0.16); };
const ART = {
  album: (g, t) => { pageBg(g); const T = [0.05, 0.3, 0.55, 0.8];
    polaroid(g, 215, 380, 310, -0.07, pop((t - T[0]) / 0.3), 'Uki · Agu', headScene('Uki', 'senang', '#8fd0ff', '#d6f0ff'));
    polaroid(g, 545, 420, 310, 0.06, pop((t - T[1]) / 0.3), 'Seni · Sep', headScene('Seni', 'mengantuk', '#ffd0a0', '#fff0dc', 1.15, zzz));
    polaroid(g, 225, 800, 310, 0.05, pop((t - T[2]) / 0.3), 'Arum · Okt', headScene('Arum', 'senang', '#c8f0b8', '#eefbe4'));
    polaroid(g, 550, 830, 310, -0.06, pop((t - T[3]) / 0.3), 'Uki · Nov', headScene('Uki', 'senang', '#ffc4d8', '#ffe8f0')); },
  album_seni: (g, t) => { pageBg(g); polaroid(g, 384, 560, 600, -0.04, pop(t / 0.35), 'Seni · lagi ngorok', headScene('Seni', 'mengantuk', '#ffd0a0', '#fff0dc', 1.15, zzz)); },
  album_arum: (g, t) => { pageBg(g);
    polaroid(g, 250, 450, 390, -0.07, pop(t / 0.3), 'Uki, ketawa', headScene('Uki', 'senang', '#8fd0ff', '#d6f0ff'));
    polaroid(g, 520, 880, 390, 0.06, pop((t - 0.5) / 0.3), 'Arum + bekal', headScene('Arum', 'senang', '#c8f0b8', '#eefbe4'));
    g.save(); g.translate(384, 140); g.rotate(-0.03); g.fillStyle = '#fff4c4'; g.fillRect(-250, -34, 500, 68); g.fillStyle = INKP; g.font = `800 40px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Agu · Kelas 10', 0, 2); g.restore(); },
  album_kosong: (g, t) => { pageBg(g); const heads = [['Uki', 'senang', '#8fd0ff'], ['Seni', 'mengantuk', '#ffd0a0'], ['Arum', 'senang', '#c8f0b8'], ['Seni', 'mengantuk', '#ffc4d8'], ['Uki', 'senang', '#d8c8ff'], ['Arum', 'senang', '#ffe29a']];
    heads.forEach(([w, e, c], i) => { const col = i % 2, row = Math.floor(i / 2); polaroid(g, 220 + col * 330, 280 + row * 320, 250, (i % 2 ? 1 : -1) * 0.05, pop((t - i * 0.07) / 0.2), '', headScene(w, e, c, '#ffffff'), i % 3 === 0); });
    const k = pop((t - 0.5) / 0.3); if (k > 0.01) { g.save(); g.translate(384, 1085); g.scale(k, k); g.setLineDash([16, 12]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 6; g.beginPath(); g.roundRect(-170, -85, 340, 170, 12); g.stroke(); g.setLineDash([]);
      g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '900 100px "Segoe UI"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 6); g.restore(); } },
  foto_bayangan: (g, t) => { pageBg(g);
    polaroid(g, 384, 600, 620, 0.02, pop(t / 0.35), 'Kelas 10 · Mei', (g2, ph) => { bgGrad(g2, ph, '#bfe2ff', '#f6fbff');
      g2.fillStyle = '#c9a070'; g2.fillRect(ph.x, ph.y + ph.h * 0.74, ph.w, ph.h * 0.26); // meja
      g2.strokeStyle = '#8a5a30'; g2.lineWidth = 12; g2.strokeRect(ph.x + ph.w * 0.08, ph.y + ph.h * 0.05, ph.w * 0.84, ph.h * 0.6);
      g2.beginPath(); g2.moveTo(ph.x + ph.w * 0.5, ph.y + ph.h * 0.05); g2.lineTo(ph.x + ph.w * 0.5, ph.y + ph.h * 0.65); g2.stroke();
      const cx = ph.x + ph.w * 0.72, cy = ph.y + ph.h * 0.36; g2.fillStyle = 'rgba(40,48,90,.5)'; // bayangan di kaca: kepala + bahu + kamera di depan wajah
      g2.beginPath(); g2.arc(cx, cy, ph.w * 0.07, 0, 7); g2.fill(); g2.beginPath(); g2.ellipse(cx, cy + ph.w * 0.2, ph.w * 0.12, ph.w * 0.1, 0, Math.PI, 0); g2.fill();
      g2.fillStyle = 'rgba(30,36,70,.7)'; g2.fillRect(cx - ph.w * 0.06, cy - ph.w * 0.04, ph.w * 0.12, ph.w * 0.08); g2.beginPath(); g2.arc(cx, cy, ph.w * 0.025, 0, 7); g2.fill();
      headAt(g2, 'Seni', 'mengantuk', ph.x + ph.w * 0.28, ph.y + ph.h + ph.w * 0.1, ph.w * 0.6);
      const m = ease3((t - 0.9) / 0.5); if (m > 0) { g2.strokeStyle = '#ff3b3b'; g2.lineWidth = 9; g2.lineCap = 'round'; g2.beginPath(); g2.ellipse(cx, cy + ph.w * 0.04, ph.w * 0.17, ph.w * 0.22, -0.2, -1.2, -1.2 + Math.PI * 2 * m); g2.stroke(); } }); },
  foto_hasil: (g, t) => { pageBg(g);
    polaroid(g, 384, 610, 640, -0.025, pop(t / 0.35), 'berempat · satu jempol', (g2, ph) => { bgGrad(g2, ph, '#8fd0ff', '#fde6c8');
      g2.fillStyle = 'rgba(120,170,90,.9)'; g2.fillRect(ph.x, ph.y + ph.h * 0.8, ph.w, ph.h * 0.2);
      const by = ph.y + ph.h + ph.w * 0.05, mid = ph.x + ph.w / 2, w = ph.w * 0.5;
      headAt(g2, 'Seni', 'senang', mid - ph.w * 0.12, by, w); headAt(g2, 'Arum', 'senang', mid + ph.w * 0.36, by, w);
      headAt(g2, 'Uki', 'malu', mid + ph.w * 0.04, by + ph.w * 0.02, w * 1.02); headAt(g2, 'Riska', 'senang', mid + ph.w * 0.2, by - ph.w * 0.03, w * 1.1);
      // jempol Uki menutupi sudut lensa (kiri bawah): kuku + lipatan ruas supaya terbaca sebagai jempol
      g2.save(); g2.translate(ph.x + ph.w * 0.09, ph.y + ph.h * 1.02); g2.rotate(-0.28); g2.fillStyle = '#ffc9a6'; g2.strokeStyle = '#34202c'; g2.lineWidth = 10; g2.lineJoin = 'round';
      g2.beginPath(); g2.roundRect(-ph.w * 0.19, -ph.h * 0.62, ph.w * 0.38, ph.h * 0.9, ph.w * 0.17); g2.fill(); g2.stroke();
      g2.fillStyle = '#ffeee2'; g2.beginPath(); g2.roundRect(-ph.w * 0.11, -ph.h * 0.58, ph.w * 0.22, ph.h * 0.2, ph.w * 0.09); g2.fill(); g2.stroke();
      g2.strokeStyle = '#d98f64'; g2.lineWidth = 6; g2.beginPath(); g2.moveTo(-ph.w * 0.1, -ph.h * 0.2); g2.quadraticCurveTo(0, -ph.h * 0.17, ph.w * 0.1, -ph.h * 0.2); g2.moveTo(-ph.w * 0.1, -ph.h * 0.1); g2.quadraticCurveTo(0, -ph.h * 0.07, ph.w * 0.1, -ph.h * 0.1); g2.stroke(); g2.restore(); }); },
};

export const worldAt = (f) => {
  const S = shotAt(f), [kind, arg] = S.shot.split(':');
  if (!isStudio(S)) return { set: SPOT[S.spot].set, props: {} };
  const t = Math.min(Math.round(f - S.a), 60) / FPS;
  return { set: 'studio', props: {}, photo: { key: arg + ':' + Math.round(t * 30), draw: (g) => ART[arg](g, t) } };
};

// ---------- overlay: caption karaoke, kartu hari, POV lensa, hitung mundur foto, kartu penutup, fade ----------
const COL = { Uki: '#5ab4ff', Riska: '#6fdca6', Seni: '#ff9cbc', Arum: '#bf9cff' };
const chunks = (words) => { const out = []; let cur = [];
  words.forEach((w, i) => { cur.push(i); const len = cur.map((j) => words[j][0].length + 1).reduce((a, b) => a + b, 0); if (cur.length >= 6 || len > 30 || /[.?!]$/.test(w[0])) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur); return out; };
const fotoSc = tl.scenes.find((s) => s.name === 'Foto');
const CD = (() => { if (!fotoSc) return null; const i = fotoSc.lines.findIndex((l) => l.text && l.text.startsWith('Senyum')); return i >= 0 && fotoSc.lines[i + 1] ? { a: fotoSc.lines[i].t1, b: fotoSc.lines[i + 1].t0 } : null; })();
export const overlayAt = (f) => {
  const S = shotAt(f), sc = tl.scenes[S.si], t = f / FPS, ov = [];
  const lt = (f - S.a) / FPS;
  if (S.shot === 'insert:lensa') ov.push({ draw: 'lensa', args: { k: q2(0.5 + 0.14 * smooth(lt / 0.5), 60), t: q2(t, 30) } });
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
  if (CD && t >= CD.a && t < CD.b) { const u = (t - CD.a) / (CD.b - CD.a), n = 3 - Math.min(2, Math.floor(u * 3)); ov.push({ draw: 'count', args: { n, k: q2(1 - ((u * 3) % 1), 20) } }); }
  if (CD && t >= CD.b - 0.1 && t < CD.b + 0.3) { const x = (t - (CD.b - 0.1)) / 0.4; ov.push({ draw: 'flashw', args: { a: q2(x < 0.25 ? x / 0.25 : 1 - (x - 0.25) / 0.75, 30) * 0.95 } }); }
  if (ec) ov.push({ draw: 'endcard', args: { a: q2(smooth((t - ec.t0) / 0.5), 30), t: q2(smooth((t - ec.t0 - 0.3) / 0.6), 30), text: ec.text } });
  const nxt = tl.scenes[S.si + 1];
  const fout = !nxt ? smooth((t - (sc.t1 - 0.4)) / 0.4) : 0;
  const fa = q2(fout, 40); if (fa > 0.01) ov.push({ draw: 'fade', args: { a: fa } });
  return ov;
};
