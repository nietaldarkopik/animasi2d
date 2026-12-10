// "Bekal Dua Porsi" — story untuk engine cartoon-audio-short (three.js toon + ink, 1080x1920, 30 fps).
// Semua waktu dari timeline.json (build.py: suara ClipWize per baris). Karakter = sprite anime HD yang digambar ke kartu.
import { clamp, lerp, M as E } from './motion.js';
const tl = await (await fetch('timeline.json')).json();
export const FPS = 30, TOTAL = Math.round(tl.duration * FPS), DECK = 0;
const smooth = E.smooth;
const YX = 200;

// ---------- lights (preset per beat; interior = hemi lebih rendah, shadowExt kecil) ----------
const BASE = { sunDisc: '#000000', sunSize: 0, stars: 0, lamps: 0, gain: '#ffffff', lift: '#000000', vig: 0.22, shadowExt: 10, cloud: '#ffffff' };
const LIGHTS = {
  kelas_pagi: { az: 200, el: 30, sky: '#eef4ff', ground: '#9a8a6a', hemi: 1.05, sun: '#fff0d6', sunI: 2.6, fog: '#dce9f6', fogNear: 60, fogFar: 600,
    skyTop: '#3f86e8', skyHor: '#cfe6fa', sat: 1.08, gain: '#fffaf2', vig: 0.22, shadowExt: 8 },
  kelas_sore: { az: 196, el: 13, sky: '#ffe2c4', ground: '#8a6a4a', hemi: 0.85, sun: '#ffb877', sunI: 2.8, fog: '#f2c9a0', fogNear: 60, fogFar: 600,
    skyTop: '#7a86c8', skyHor: '#ffc896', sat: 1.06, gain: '#fff0e0', lift: '#060200', vig: 0.3, shadowExt: 8, cloud: '#ffd8bc' },
  yard_pagi: { az: 140, el: 34, sky: '#e8f2ff', ground: '#7a8a4a', hemi: 1.15, sun: '#fff1d6', sunI: 2.6, fog: '#d4e8f8', fogNear: 60, fogFar: 700,
    skyTop: '#2f7fe6', skyHor: '#cfe8fb', sunDisc: '#fff6dc', sunSize: 0.004, sat: 1.12, gain: '#fffaf2', vig: 0.18, shadowExt: 12 },
  // senja (#77): matahari rendah di arah gerbang (-z), langit oranye-ungu, lens flare
  senja: { az: 270, el: 7, sky: '#f2c4b4', ground: '#8a6050', hemi: 1.3, sun: '#ffaa62', sunI: 2.6, fog: '#f4b48a', fogNear: 60, fogFar: 650,
    skyTop: '#5a5aa8', skyHor: '#ffb070', sunDisc: '#fff0c8', sunSize: 0.006, sat: 1.14, gain: '#fff4e8', lift: '#0c0502', vig: 0.26, shadowExt: 12, cloud: '#ffc6a0', flare: 1 },
};
LIGHTS.kelas_siang = { ...LIGHTS.kelas_pagi, az: 205, el: 42, sunI: 2.8, gain: '#fffcf4' };
LIGHTS.yard_siang = { ...LIGHTS.yard_pagi, az: 160, el: 55, sunI: 2.9, sunSize: 0.01 };
const TINT = { kelas_pagi: '#fffaf2', kelas_siang: '#fffcf6', kelas_sore: '#ffe6cf', yard_pagi: '#fffaf0', yard_siang: '#fffcf4', senja: '#ffd9b8' };

// ---------- spots: posisi tokoh (x,z) + cdir (arah dari tokoh ke kamera) ----------
const SPOT = {
  kelasA: { set: 'kelas', cdir: [1, 0, 0.12], pos: { Uki: [-3.3, 0.36], Riska: [-3.6, -0.36] } },
  kelasB: { set: 'kelas', cdir: [0.1, 0, 1], pos: { Uki: [-0.38, -3.2], Seni: [0.36, -3.45] } },
  kelasC: { set: 'kelas', cdir: [-1, 0, 0.1], pos: { Uki: [4.5, -0.38], Arum: [4.75, 0.38] } },
  bench: { set: 'halaman', cdir: [1, 0, -0.15], pos: { Uki: [YX + 7.7, 4.6], Riska: [YX + 7.95, 3.9] } },
  veranda: { set: 'halaman', cdir: [0.75, 0, -0.66], pos: { Uki: [YX - 3.91, 7.4], Riska: [YX - 4.16, 6.66] } },
  gate: { set: 'halaman', cdir: [0.08, 0, 1], low: 1, pos: { Uki: [YX - 0.36, -5.7], Riska: [YX + 0.36, -6.2] } },
  gate1: { set: 'halaman', cdir: [0.12, 0, 1], low: 1, pos: { Uki: [YX + 0.1, -5.7] } },
};
const SCENE = { // per nama scene: spot, cahaya, isi prop bekal
  'Hook': { spot: 'kelasA', light: 'kelas_pagi', props: {} },
  'Istirahat': { spot: 'kelasA', light: 'kelas_siang', props: { deskK: 'bekal_uki' } },
  'Selasa': { spot: 'bench', light: 'yard_pagi', props: {} },
  'Rabu': { spot: 'veranda', light: 'yard_siang', props: {} },
  'Lima Bulan': { spot: 'kelasC', light: 'kelas_siang', props: { deskK: 'bekal_uki' } },
  'Bangku Kosong': { spot: 'kelasB', light: 'kelas_sore', props: { deskK: 'bekal_dua' } },
  'Gerbang': { spot: 'gate', light: 'senja', props: { gate: 'bekal_riska' } },
  'Penutup': { spot: 'gate1', light: 'senja', props: { gate: 'bekal_riska_buka' } },
};
const PROP_POS = { deskK: [-4.6, 0.78, 0.0], gate: [YX + 1.45, 0.5, -6.55] };
const PROP_OF = { bekal_uki: 'deskK', bekal_dua: 'deskK', bekal_riska: 'gate', bekal_riska_buka: 'gate' };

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

// ---------- kamera ----------
const norm = (v) => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
const rotY = (v, a) => [v[0] * Math.cos(a) - v[2] * Math.sin(a), 0, v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const rightOf = (cd) => [-cd[2], 0, cd[0]]; // kanan layar saat kamera menghadap -cdir: cross(-cd, up)
const posOf = (S, who) => { const p = SPOT[S.spot].pos[who]; return [p[0], 0, p[1]]; };
const castOf = (S) => tl.scenes[S.si].cast.map((c) => c.who);
const camCache = new Map();
export const camAt = (f) => {
  const S = shotAt(f), sp = SPOT[S.spot], cd = norm(sp.cdir), R = rightOf(cd);
  const p = clamp((f - S.a) / Math.max(12, S.b - S.a)), q = smooth(p);
  const [kind, arg] = S.shot.split(':'); const cast = castOf(S); const P = cast.map((w) => posOf(S, w));
  const cen = P.reduce((a, b) => [a[0] + b[0] / P.length, 0, a[2] + b[2] / P.length], [0, 0, 0]);
  const drift = Math.sin(f * 0.021) * 0.015; // hidup: kamera tak pernah diam
  let target, dist, hgt, fov, ang = 0, focusD;
  if (kind === 'wide') { target = [cen[0], 1.02, cen[2]]; dist = lerp(4.9, 4.55, q); hgt = 0.42; fov = 40; }
  else if (kind === 'two') { target = [cen[0], 1.22, cen[2]]; dist = lerp(3.45, 3.25, q); hgt = 0.14; fov = 38; }
  else if (kind === 'mcu' || kind === 'cu') {
    const me = posOf(S, arg), other = P.find((x, i) => cast[i] !== arg);
    const side = other ? Math.sign((other[0] - me[0]) * R[0] + (other[2] - me[2]) * R[2]) || 1 : 0;
    if (kind === 'mcu') { target = [me[0], 1.31, me[2]]; dist = lerp(1.95, 1.82, q); hgt = 0.1; fov = 35; ang = side * 0.28; }
    else { target = [me[0], 1.43, me[2]]; dist = lerp(1.08, 1.0, q); hgt = 0.02; fov = 32; ang = side * 0.18; }
  } else if (kind === 'empty') { // meja Riska yang kosong, dilihat dari lorong
    const d = PROP_POS.deskK; return { pos: [-2.75 + drift, 1.62, 0.95 - q * 0.12], look: [d[0] + 0.1, d[1] + 0.1, d[2]], fov: 38, roll: 0 };
  } else if (kind === 'insert') {
    const d = PROP_POS[PROP_OF[arg]]; const off = norm(sp.set === 'kelas' ? [1, 0, 0] : cd);
    return { pos: [d[0] + off[0] * 0.26, d[1] + lerp(0.74, 0.66, q), d[2] + off[2] * 0.26 + drift], look: [d[0], d[1], d[2]], fov: 40, roll: 0 };
  }
  if (sp.low && (kind === 'wide' || kind === 'two')) { hgt -= kind === 'wide' ? 0.62 : 0.3; target = [target[0], target[1] + 0.22, target[2]]; }
  const dir = rotY(cd, ang);
  return { pos: [target[0] + dir[0] * dist + R[0] * drift, target[1] + hgt, target[2] + dir[2] * dist + R[2] * drift], look: target, fov, roll: 0 };
};
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), kind = S.shot.split(':')[0];
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  return { focus: d, cinf: { wide: 0, two: 5, mcu: 9, cu: 12, empty: 8, insert: 9 }[kind] ?? 0, near: 1 };
};
export const worldAt = (f) => { const S = shotAt(f); return { set: SPOT[S.spot].set, props: S.props }; };

// ---------- karakter: sprite anime HD -> kartu ----------
const loadImg = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.decode().then(() => res(i), () => res(i)); i.onerror = () => rej(new Error('gagal memuat ' + u)); i.src = u; });
const CH = {};
const names = [...new Set(tl.scenes.flatMap((s) => s.cast.map((c) => c.who)))];
for (const who of names) {
  const k = who.toLowerCase(), cfg = await (await fetch(`chars/${k}/cfg.json`)).json(), I = {};
  await Promise.all([...cfg._used.pose.map((p) => loadImg(`chars/${k}/body_${p}.png`).then((i) => (I['b_' + p] = i))),
    ...cfg._used.expr.map((e) => loadImg(`chars/${k}/head_${e}.png`).then((i) => (I['h_' + e] = i))),
    ...cfg.mouth.shapes.map((m) => loadImg(`chars/${k}/mouth_${m}.png`).then((i) => (I['m_' + m] = i))),
    loadImg(`chars/${k}/lid.png`).then((i) => (I.lid = i))]);
  CH[who] = { cfg, I };
}
const KS = 711 / 1300; // design px per sprite px: tinggi tokoh 1.6 m (kartu 1000 design = 2.25 m)
const tearPath = (g, ex, ey) => { // koordinat kepala (sprite px)
  g.fillStyle = 'rgba(238,250,255,0.6)'; g.beginPath(); g.ellipse(ex, ey + 12, 13, 3.5, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(223,244,255,0.55)'; g.beginPath(); g.moveTo(ex - 2.5, ey + 15); g.bezierCurveTo(ex - 5, ey + 30, ex - 2, ey + 44, ex, ey + 52); g.bezierCurveTo(ex + 2, ey + 44, ex + 4, ey + 30, ex + 2.5, ey + 15); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ex - 1, ey + 18); g.lineTo(ex - 1, ey + 36); g.stroke(); };
function drawChar(g, ch, st) {
  const c = ch.cfg, I = ch.I, b = c.body, k = KS;
  const pose = I['b_' + st.pose] ? st.pose : 'diam', ex = I['h_' + st.expr] ? st.expr : 'netral';
  g.save(); g.translate(300, 975); g.scale(k, k); g.translate(-b.center_x, -b.feet_y); // koordinat sprite badan
  g.drawImage(I['b_' + pose], 0, 0, b.canvas[0], b.canvas[1]);
  const dx = b.head_dx[pose] ?? -34; g.translate(c.head.paste_on_body[0] + dx + 200, 285 + st.headY); g.rotate(st.headRot); g.translate(-200, -285); // kepala berputar di leher
  const [hw, hh] = c.head.canvas, [lw, lh] = c.blink.canvas || c.head.canvas; // kepala perempuan 400x500 (termasuk leher+kerah)
  g.drawImage(I['h_' + ex], 0, 0, hw, hh);
  if (st.blink && c.blink.blink_ok.includes(ex)) g.drawImage(I.lid, 0, 0, lw, lh);
  if (st.tears) { for (const [x, y] of c.blink.eyes_on_head) tearPath(g, x, y);
    c.blink.eyes_on_head.forEach(([x, y], i) => { const ph = (st.t * 0.7 + i * 0.47) % 1; g.globalAlpha = Math.sin(Math.PI * ph) * 0.9; g.fillStyle = '#e6f7ff';
      g.beginPath(); const yy = y + 22 + ph * 48; g.moveTo(x, yy - 7); g.bezierCurveTo(x + 4, yy, x + 5, yy + 4, x, yy + 6); g.bezierCurveTo(x - 5, yy + 4, x - 4, yy, x, yy - 7); g.fill(); g.globalAlpha = 1; }); }
  if (st.mouth !== 'tutup' && I['m_' + st.mouth]) { const m = c.mouth.paste_on_head_topleft; g.drawImage(I['m_' + st.mouth], m[0], m[1], c.mouth.canvas[0], c.mouth.canvas[1]); }
  g.restore();
}
// kedipan deterministik per tokoh
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const BLINK = {}; names.forEach((w, i) => { const r = rng(i * 7919 + w.length * 131); const arr = []; let t = 1 + r() * 2; while (t < tl.duration + 5) { arr.push(t); t += 2.2 + r() * 3.6; } BLINK[w] = arr; });
const keyAt = (keys, t) => { let k = keys[0]; for (const z of keys) { if (z.t <= t) k = z; else break; } return k; };
const lineAt = (sc, t) => { let l = null; for (const z of sc.lines) if (z.t0 - 0.05 <= t && t <= z.t1 + 0.25) l = z; return l; };
const mouthAt = (l, t) => { if (!l || l.vo || t < l.t0 || t > l.t1 + 0.05) return 'tutup'; let s = 'tutup'; for (const v of l.visemes) { if (v[0] <= t) s = v[1]; else break; } return s; };
const envAt = (l, t) => (l && !l.vo ? l.env[Math.floor((t - l.env_t0) * 50)] ?? 0 : 0);
const q2 = (x, n) => Math.round(x * n) / n;
export const actorsAt = (f) => {
  const S = shotAt(f), sc = tl.scenes[S.si], t = f / FPS, l = lineAt(sc, t), tint = TINT[S.light];
  if (S.shot.startsWith('insert') || S.shot.startsWith('empty')) return [];
  return sc.cast.map((c, i) => {
    const k = keyAt(sc.keys[c.who], t), sp = l && !l.vo && l.who === c.who, talk = sp ? envAt(l, t) : 0;
    const blink = BLINK[c.who].some((b) => t >= b && t < b + 0.14);
    const st = { pose: k.pose, expr: k.expr, tears: !!k.tears, mouth: sp ? mouthAt(l, t) : 'tutup', blink, t: q2(t, 15),
      headY: q2(-6 * talk, 2), headRot: q2(0.012 * Math.sin(t * 3.1 + i) * (talk > 0 ? 1 : 0.3) + (k.tears ? 0.03 : 0), 400) };
    const P = posOf(S, c.who), dt = t - k.t;
    let s = 1 + 0.004 * Math.sin(t * 1.9 + i * 2), y = 0;
    if (dt >= 0 && dt < 0.3 && k.t > sc.t0 + 0.3) { const qq = Math.sin(Math.PI * dt / 0.3); s *= 1 + 0.02 * qq; if (k.expr === 'kaget') y = 0.07 * qq; if (k.expr === 'senang' && !k.tears) y = 0.025 * qq; }
    const key = `${c.who}|${st.pose}|${st.expr}|${st.mouth}|${st.blink}|${st.tears ? st.t : 0}|${st.headY}|${st.headRot}`;
    return { key, draw: (p, g) => drawChar(g, CH[c.who], st), x: P[0], y, z: P[2], s, flip: c.face === 'left', tint, roll: 0.004 * Math.sin(t * 0.9 + i) };
  });
};
export const fxAt = () => [];

// ---------- overlay: caption karaoke, kartu hari, kartu penutup, fade ----------
const COL = { Uki: '#5ab4ff', Riska: '#6fdca6', Seni: '#ff9cbc', Arum: '#bf9cff' };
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
  if (ec) ov.push({ draw: 'endcard', args: { a: q2(smooth((t - ec.t0) / 0.9), 30), t: q2(smooth((t - ec.t0 - 0.4) / 0.9), 30), text: ec.text } });
  const nxt = tl.scenes[S.si + 1];
  const fin = sc.transition === 'fade' && S.si > 0 ? 1 - smooth((t - sc.t0) / 0.5) : 0, fout = !nxt || nxt.transition === 'fade' ? smooth((t - (sc.t1 - 0.5)) / 0.5) : 0;
  const fa = q2(Math.max(fin, fout), 40); if (fa > 0.01) ov.push({ draw: 'fade', args: { a: fa } });
  return ov;
};
