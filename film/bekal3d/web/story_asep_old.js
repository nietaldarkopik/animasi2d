// "Kebun Disemprot Air Tembakau?" — voice.wav 85.03 s, 30 fps, 2551 frames
import { clamp, lerp, lerp3, ramp, M as E, idle, blinkAt, walk, q } from './motion.js';
export const FPS = 30, TOTAL = 2551, DECK = 0;
const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

// ---------- lights ----------
const BASE = { sunDisc: '#000000', sunSize: 0, stars: 0, lamps: 0, gain: '#ffffff', lift: '#000000', vig: 0.22, shadowExt: 10 };
const LIGHTS = {
  pagi: { az: 125, el: 38, sky: '#eaf4ff', ground: '#7a8a4a', hemi: 1.15, sun: '#fff1d6', sunI: 2.6, fog: '#d4e8f4', fogNear: 45, fogFar: 320,
    skyTop: '#4f8fe0', skyHor: '#d4e8f4', sunDisc: '#fff6dc', sunSize: 0.004, sat: 1.1, gain: '#fffaf2', lift: '#020302', vig: 0.2, shadowExt: 10 },
};
LIGHTS.explain = { ...LIGHTS.pagi, hemi: 0.85, sunI: 1.6, sat: 0.78, vig: 0.5, gain: '#f2f0f8' };
LIGHTS.siang = { ...LIGHTS.pagi, sunSize: 0.012, sunDisc: '#fff8e0', sunI: 2.9, gain: '#fffcf0' };
LIGHTS.panas = { ...LIGHTS.pagi, az: 200, el: 55, sun: '#ffd28a', sunI: 3.0, sky: '#ffe8c8', fog: '#f0d8b0', skyHor: '#f6dcaa', skyTop: '#6f9ad8', sat: 1.02, gain: '#fff0dc', lift: '#080400', vig: 0.3 };
export const lightFor = (S, f) => ({ ...BASE, ...LIGHTS[S.light] });
const TINT = { pagi: '#fffaf0', explain: '#dcd8e6', siang: '#fffaf0', panas: '#fff0e0' };

// ---------- positions ----------
const ASEP = [-1.85, 0, 0.5], SULTAN = [1.9, 0, 0.9];
const A2 = [-0.45, 0, 0.85], S2 = [0.45, 0, 1.2];           // two-shot at the fence
const SS = [1.85, 0, 0.7], SG = [1.85, 0, 1.5];                  // Sultan spraying / scorched plot
const head = (P, dy = 0) => [P[0], P[1] + 1.5 + dy, P[2]];

// ---------- shots ----------
const K = (f, pos, look, fov, roll = 0, ease) => ({ f, pos, look, fov, roll, ease });
export const SHOTS = [
  { id: 'hook', a: 0, b: 170, light: 'pagi',
    cam: [K(0, [-0.86, 1.12, 3.1], [-1.46, 1.08, 0.5], 44), K(100, [-0.9, 1.13, 2.9], [-1.48, 1.1, 0.5], 42.5),
      K(146, [-0.55, 2.0, 5.6], [-1.6, 1.05, 0.0], 44, 0, 'easeOut'), K(170, [-0.57, 1.98, 5.4], [-1.6, 1.05, 0.0], 43.5)],
    foc: ASEP, cinf: (f) => lerp(8, 0, smooth(ramp(f, 104, 140))) },
  { id: 'datang', a: 171, b: 312, light: 'pagi',
    cam: [K(171, [-0.57, 1.98, 5.4], [-1.6, 1.05, 0.0], 43.5), K(205, [1.0, 1.8, 5.4], [2.8, 1.2, 1.7], 42, 0, 'easeOut'), K(292, [0.75, 1.62, 4.7], [0.55, 1.25, 1.2], 41), K(300, [0.74, 1.62, 4.68], [0.54, 1.25, 1.2], 40.8), K(312, [0.72, 1.6, 4.6], [0.5, 1.25, 1.2], 40.5)],
    cinf: 0 },
  { id: 'ejek', a: 313, b: 564, light: 'pagi',
    cam: [K(313, [0.05, 1.5, 5.3], [0.0, 1.28, 1.0], 40), K(564, [0.02, 1.48, 4.8], [0.0, 1.3, 1.0], 38.5)],
    kicks: [{ f: 314, a: 0.03 }, { f: 499, a: 0.04 }], focP: [0, 1.5, 1.0], cinf: 6 },
  { id: 'semprot', a: 565, b: 775, light: 'pagi',
    cam: [K(565, [1.2, 1.45, 3.9], [2.08, 1.05, 0.7], 42), K(690, [1.28, 1.42, 3.5], [2.1, 1.05, 0.7], 40), K(775, [1.32, 1.4, 3.3], [2.1, 1.08, 0.7], 39, 2)],
    kicks: [{ f: 637, a: 0.04 }], foc: SS, cinf: 7 },
  { id: 'nikotin', a: 776, b: 1098, light: 'explain', flashIn: 1,
    cam: [K(776, [-2.25, 0.85, 1.6], [-2.45, 0.42, 0.3], 40), K(1098, [-2.28, 0.8, 1.35], [-2.45, 0.42, 0.3], 37)], focP: [-2.45, 0.42, 0.3], cinf: 14 },
  { id: 'riset', a: 1099, b: 1345, light: 'pagi',
    cam: [K(1099, [-1.5, 1.55, 2.55], [-1.85, 1.42, 0.5], 39), K(1170, [-1.52, 1.54, 2.35], [-1.85, 1.43, 0.5], 37.5), K(1345, [-1.55, 1.52, 2.2], [-1.85, 1.43, 0.5], 36)],
    foc: ASEP, cinf: (f) => lerp(8, 14, smooth(ramp(f, 1165, 1180))) },
  { id: 'surya', a: 1346, b: 1440, light: 'siang',
    cam: [K(1346, [-3.05, 0.62, -1.4], [-3.4, 0.35, 0.4], 46), K(1440, [-3.05, 0.5, -1.4], [-5.0, 2.25, 1.5], 50)], cinf: 0 },
  { id: 'stop', a: 1441, b: 1558, light: 'pagi',
    cam: [K(1441, [-1.35, 1.45, 3.1], [-1.85, 1.3, 0.5], 40), K(1558, [-1.42, 1.45, 2.6], [-1.85, 1.35, 0.5], 37)], kicks: [{ f: 1448, a: 0.03 }], foc: ASEP, cinf: 7 },
  { id: 'gosong', a: 1559, b: 1759, light: 'panas', flashIn: 1,
    cam: [K(1559, [2.4, 2.6, 6.4], [2.45, 0.7, 0.0], 44), K(1650, [2.3, 2.3, 5.6], [2.25, 0.85, 0.4], 42), K(1759, [2.2, 2.1, 5.1], [2.05, 1.0, 0.8], 40, -2)],
    kicks: [{ f: 1601, a: 0.04 }], cinf: 0 },
  { id: 'pemangsa', a: 1760, b: 1889, light: 'explain',
    cam: [K(1760, [2.3, 0.85, 1.7], [2.45, 0.4, 0.4], 40), K(1889, [2.32, 0.8, 1.5], [2.45, 0.4, 0.4], 38)], focP: [2.45, 0.4, 0.4], cinf: 14 },
  { id: 'balik', a: 1890, b: 1971, light: 'panas',
    cam: [K(1890, [2.25, 0.95, 2.2], [2.45, 0.42, 0.6], 42), K(1971, [2.3, 0.85, 1.75], [2.45, 0.4, 0.6], 38, 3)], kicks: [{ f: 1922, a: 0.04 }], focP: [2.45, 0.4, 0.75], cinf: 6 },
  { id: 'panen', a: 1972, b: 2087, light: 'pagi', flashIn: 1,
    cam: [K(1972, [-1.3, 0.75, 3.2], [-1.68, 1.4, 0.5], 45), K(2087, [-1.33, 0.8, 2.95], [-1.68, 1.45, 0.5], 43)], foc: ASEP, cinf: 5 },
  { id: 'eits', a: 2088, b: 2373, light: 'pagi',
    cam: [K(2088, [-1.55, 1.55, 2.6], [-1.85, 1.42, 0.5], 39), K(2373, [-1.6, 1.52, 2.25], [-1.85, 1.43, 0.5], 36)], kicks: [{ f: 2088, a: 0.03 }],
    foc: ASEP, cinf: (f) => (f >= 2111 && f < 2249) || f >= 2289 ? 14 : 8 },
  { id: 'garuk', a: 2374, b: 2440, light: 'panas',
    cam: [K(2374, [1.55, 1.5, 3.6], [1.9, 1.35, 1.4], 39), K(2440, [1.6, 1.48, 3.25], [1.9, 1.38, 1.4], 37, -2)], foc: SG, cinf: 7 },
  { id: 'tim', a: 2441, b: TOTAL, light: 'pagi',
    cam: [K(2441, [0.0, 1.75, 5.4], [0.0, 1.15, 0.9], 42), K(TOTAL, [0.0, 1.7, 4.9], [0.0, 1.2, 0.9], 40)], focP: [0, 1.5, 1.0], cinf: 3 },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const camKeys = (K_, f) => {
  if (f <= K_[0].f) return { ...K_[0] };
  if (f >= K_[K_.length - 1].f) return { ...K_[K_.length - 1] };
  for (let i = 0; i < K_.length - 1; i++) if (f >= K_[i].f && f <= K_[i + 1].f) {
    const a = K_[i], b = K_[i + 1], t = (b.ease ? E[b.ease] : smooth)((f - a.f) / (b.f - a.f));
    return { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
};
export const camAt = (f) => {
  const S = shotAt(f), c = camKeys(S.cam, f);
  for (const k of S.kicks || []) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); const dd = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]); c.look = [c.look[0], c.look[1] + s * 0.06 * dd, c.look[2]]; c.roll = (c.roll || 0) + s * 20; } }
  c.flash = 0; if (S.flashIn && f - S.a < 6) c.flash = (1 - (f - S.a) / 6) * 0.85;
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  const foc = S.focP ? S.focP : S.foc ? head(S.foc) : C.look;
  return { focus: dist(C.pos, foc), cinf: typeof S.cinf === 'function' ? S.cinf(f) : (S.cinf ?? 0), near: 1 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  return { gosong: f < 1600 ? 0 : smooth(ramp(f, 1600, 1655)), lush: f < 1975 ? 0 : smooth(ramp(f, 1975, 2030)), bucket: true, pest: f >= 171 };
};

// ---------- actors ----------
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const life = (f, seed) => { const I = idle(f, seed); return { bob: q(I.bob, 3), tilt: q(I.tilt, 1), headTilt: q(I.headTilt, 1), blink: blinkAt(f, seed) }; };
const pump = (f, per = 40, on = 30) => { const t = (f + 12) % per; return t < on ? q(Math.min(1, t / 3, (on - t) / 5), 1) : 0; };
const laugh = (f) => q(Math.sin(f * 0.9) * 3, 0);
const GL = '#3fa86a', TANK = '#e8b43a';
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], tint = TINT[S.light] || '#ffffff';
  const add = (who, o, pos, extra = {}) => out.push(R(T, who, o, pos, { tint, ...extra }));
  const LA = life(f, 5), LS = life(f, 9);
  const asep = (o, pos = ASEP) => add('asep', { seed: 5, glove: GL, blink: LA.blink, bob: LA.bob, headTilt: LA.headTilt, tilt: LA.tilt, ...o }, pos);
  const sultan = (o, pos = SULTAN) => add('sultan', { seed: 9, blink: LS.blink, bob: LS.bob, headTilt: LS.headTilt, tilt: LS.tilt, ...o }, pos);
  switch (S.id) {
    case 'hook': {
      const turn = smooth(ramp(f, 112, 124)), sp = f < 112 ? pump(f) : 0;
      asep({ expr: f < 112 ? 'smile' : f < 132 ? 'grin' : 'wise', R: 'spray', hold: 'spray', facing: q(lerp(0.35, 0, turn), 2), look: q(lerp(0.4, 0, turn), 2), tilt: q(LA.tilt + sp * 1.5, 1) });
      break; }
    case 'datang': {
      asep({ expr: f < 250 ? 'wise' : 'squint', R: 'spray', hold: 'spray', facing: 0.3, look: 0.5 });
      const t = smooth(ramp(f, 171, 292)), W = walk(f, 171, 1.0, 0.7), moving = f < 292;
      const pos = [lerp(3.2, S2[0], t), 0, lerp(1.9, S2[2], t)];
      sultan({ expr: f < 238 ? 'grin' : 'laugh', R: f >= 238 ? 'up' : 'hang', hold: 'pest', facing: -0.4, look: -0.4, step: moving ? q(W.phase, 2) : 0, bob: moving ? q(Math.abs(Math.sin(W.phase * Math.PI * 2)) * 0.03, 3) : LS.bob }, pos);
      break; }
    case 'ejek': {
      const lg = (f >= 314 && f < 400) || f >= 499;
      asep({ expr: f < 360 ? 'squint' : f < 499 ? 'blank' : 'stubborn', R: 'spray', hold: 'spray', facing: 0.35, look: 0.5 }, A2);
      sultan({ expr: lg ? 'laugh' : 'grin', L: f < 420 ? 'point' : 'hip', R: f >= 420 ? 'up' : 'hip', hold: f >= 420 ? 'pest' : null, facing: -0.35, look: -0.5, tilt: lg ? laugh(f) : LS.tilt }, S2);
      break; }
    case 'semprot': {
      const sp = pump(f, 30, 24);
      sultan({ expr: f < 698 ? 'grin' : 'laugh', R: 'hold', hold: 'lance', tank: TANK, L: f >= 698 ? 'thumb' : 'hang', facing: 0.3, look: 0.3, tilt: q(LS.tilt + sp * 1.2, 1) }, SS);
      break; }
    case 'riset': asep({ expr: 'wise', R: f < 1180 ? 'up' : 'hip', L: 'hip', look: 0 }); break;
    case 'surya': break;
    case 'stop': asep({ expr: f < 1490 ? 'stern' : 'wise', R: 'up', L: 'hip', look: 0 }); break;
    case 'gosong': sultan({ expr: f < 1601 ? 'neutral' : f < 1673 ? 'shock' : 'cry', R: f < 1673 ? 'hang' : 'cheek', L: f < 1601 ? 'hip' : 'hang', look: 0.2, sweat: f >= 1601 ? q((f * 0.08) % 2, 1) : 0, tears: f >= 1673 ? q((f * 0.15) % 6.28, 1) : 0 }, SG); break;
    case 'panen': asep({ expr: 'laugh', R: 'up', hold: 'sawi', L: 'hip', look: 0, tilt: laugh(f) * 0.5 }); break;
    case 'eits': {
      const gl = f >= 2249 && f < 2289;
      asep({ expr: f < 2111 ? 'stern' : gl ? 'smile' : 'stern', R: gl ? 'hold' : 'point', L: gl ? 'hold' : 'hip', look: 0, facing: 0 }); break; }
    case 'garuk': sultan({ expr: 'worried', R: 'lift', L: 'hang', look: -0.2, sweat: q((f * 0.08) % 2, 1), headTilt: q(Math.sin(f * 0.5) * 3, 0) }, SG); break;
    case 'tim': {
      asep({ expr: 'wise', R: 'thumb', L: 'hip', facing: 0.2, look: 0.15 }, A2);
      sultan({ expr: 'cry', R: 'cheek', facing: -0.2, look: -0.15, tears: q((f * 0.15) % 6.28, 1) }, S2); break; }
  }
  return out;
};

// ---------- 2D effects in the world ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
const at = (P, s) => [P[0], P[1] - 1.07 * s, P[2]];
// place an fxMist card so its nozzle point (card px 40,430) sits at a hand-held nozzle: actor base P, nozzle offset ox (m, camera-right), height y
const mistAt = (P, ox, s, f) => { const C = camAt(f), yaw = Math.atan2(C.pos[0] - P[0], C.pos[2] - P[2]), rx = Math.cos(yaw), rz = -Math.sin(yaw), o = ox + 0.585 * s;
  return [P[0] + rx * o, P[1] - 1.226 * s, P[2] + rz * o]; };
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'hook' && f < 112) { const k = pump(f), ph = q((f * 0.06) % 1, 2);
    if (k > 0) out.push(FX('mistA' + k + ph, (p) => T.fxMist(p, k, ph), at([-0.95, 1.04, 0.66], 0.75), 0.75)); }
  if (S.id === 'semprot') { const k = pump(f, 30, 24), ph = q((f * 0.06) % 1, 2);
    if (k > 0) out.push(FX('mistS' + k + ph, (p) => T.fxMist(p, k, ph, ['#f6ffc0', '#ffffff'], 1.5, 2.6), mistAt([SS[0], 0.88, SS[2]], 0.343, 0.8, f), 0.8)); }
  if (S.id === 'balik' || S.id === 'garuk') { const t = f;
    out.push(FX('sw1' + (t >> 1), (p) => T.fxSwarm(p, t, 9, 1), [2.45, 0.24, 0.75], 0.58));
    out.push(FX('sw2' + (t >> 1), (p) => T.fxSwarm(p, t, 8, 4), [2.45, 0.24, 0.15], 0.58));
    if (S.id === 'balik') out.push(FX('sw3' + (t >> 1), (p) => T.fxSwarm(p, t, 6, 7), [1.25, 0.24, 1.0], 0.55)); }
  return out;
};

// ---------- 2D overlay labels ----------
const pop = (f, f0, d = 9) => clamp(E.back((f - f0) / d), 0, 1.2);
export const overlayAt = (f) => {
  const S = shotAt(f), o = [];
  const L = (lines, x, y, s, f0, opts = {}, f1 = 1e9) => { if (f < f0 || f > f1) return; const k = pop(f, f0); if (k > 0.02) o.push({ lines, x, y, s: s * k, opts }); };
  const D = (draw, f0, f1 = 1e9) => { if (f < f0 || f > f1) return; o.push({ draw, args: { t: f - f0, k: Math.min(1, pop(f, f0, 12)), f } }); };
  const Wh = { bg: '#ffffff', fs: 64 }, YEL = { bg: '#ffe14a', fs: 72 }, RED = { bg: '#e0301f', fg: '#ffffff', fs: 72 }, GRN = { bg: '#2f9e5a', fg: '#ffffff', fs: 68 }, BRN = { bg: '#8a4a14', fg: '#ffffff', fs: 72 };
  switch (S.id) {
    case 'hook': L(['AIR RENDAMAN', 'TEMBAKAU?!'], 0.5, 0.15, 1.45, 58, { bg: '#ffe14a', fs: 72, hi: [null, '#8a4a14'] }, 112); L(['MANG ASEP'], 0.5, 0.15, 1.5, 118, Wh); break;
    case 'datang': L(['PAK SULTAN'], 0.5, 0.15, 1.5, 209, Wh); L(['PESTISIDA IMPOR'], 0.5, 0.72, 1.3, 240, RED); break;
    case 'ejek': L(['ITU KEBUN', 'APA ASBAK?'], 0.5, 0.15, 1.4, 357, YEL, 438); L(['RACUN SEJUTA!'], 0.5, 0.15, 1.45, 441, RED); L(['ULAT LANGSUNG TEWAS!'], 0.5, 0.72, 1.2, 499, Wh); break;
    case 'semprot': L(['TIAP HARI'], 0.5, 0.15, 1.5, 567, Wh, 635); L(['DOSIS 2X!'], 0.5, 0.15, 1.7, 637, RED); L(['BIAR CEPAT...'], 0.5, 0.72, 1.3, 698, Wh); break;
    case 'nikotin': D('ulat', 778); L(['NIKOTIN'], 0.5, 0.13, 1.5, 811, BRN, 906); L(['RACUN SARAF ULAT'], 0.5, 0.13, 1.35, 908, RED); L(['BERHENTI MAKAN'], 0.5, 0.735, 1.25, 1010, Wh, 1049); L(['MATI'], 0.5, 0.735, 1.6, 1050, Wh); break;
    case 'riset': L(['BUKAN KATA ASEP DOANG'], 0.5, 0.15, 1.2, 1101, Wh, 1170); D('persen', 1175); L(['PENELITIAN DI INDONESIA'], 0.5, 0.13, 1.2, 1178, GRN); break;
    case 'surya': L(['NIKOTIN TERURAI', 'KENA MATAHARI'], 0.5, 0.7, 1.3, 1350, YEL); break;
    case 'stop': L(['STOP NYEMPROT'], 0.5, 0.15, 1.45, 1448, RED); L(['7 HARI SEBELUM PANEN'], 0.5, 0.72, 1.2, 1490, Wh); break;
    case 'gosong': L(['2 MINGGU KEMUDIAN'], 0.5, 0.15, 1.3, 1561, Wh, 1640); L(['GOSONG!'], 0.5, 0.15, 1.8, 1642, RED, 1671); L(['DOSIS KEBANYAKAN', '= DAUN TERBAKAR'], 0.5, 0.15, 1.25, 1673, YEL); break;
    case 'pemangsa': D('predator', 1762); L(['PEMANGSA HAMA'], 0.5, 0.13, 1.35, 1805, GRN); break;
    case 'balik': L(['HAMANYA BALIK'], 0.5, 0.15, 1.45, 1890, RED); L(['LEBIH BANYAK!'], 0.5, 0.72, 1.45, 1922, YEL); break;
    case 'panen': L(['HIJAU & AMAN DIPANEN'], 0.5, 0.15, 1.2, 2019, GRN); break;
    case 'eits': L(['EITS!'], 0.5, 0.15, 1.8, 2088, YEL, 2110); D('puntung', 2111, 2248); L(['JANGAN PUNTUNG BEKAS'], 0.5, 0.13, 1.2, 2113, RED, 2248); L(['LOGAM BERAT'], 0.5, 0.735, 1.4, 2188, Wh, 2248);
      L(['PAKAI SARUNG TANGAN'], 0.5, 0.15, 1.2, 2249, GRN, 2288); D('tomcab', 2289); L(['JANGAN KE TOMAT & CABAI'], 0.5, 0.13, 1.1, 2291, RED); break;
    case 'garuk': break;
    case 'tim': L(['TIM RACUN MAHAL'], 0.5, 0.13, 1.3, 2452, RED); L(['ATAU TIM TEMBAKAU?'], 0.5, 0.245, 1.25, 2495, GRN); break;
  }
  return o;
};
