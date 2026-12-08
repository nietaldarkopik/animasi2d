import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, lightFor, actorsAt, worldAt, fxAt, overlayAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;


// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const ctex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// painters
const asphalt = () => cv(512, 512, (g, w, h) => { const r = P.rng(5); g.fillStyle = '#4a4b52'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = 60 + r() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 6},.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
  g.fillStyle = '#e8e4d0'; g.fillRect(w / 2 - 7, 0, 14, h * 0.55);
  g.fillStyle = 'rgba(30,30,36,.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 50, 6 + r() * 14, r() * 3, 0, 7); g.fill(); } });
const tiles = (base = '#b9b2a2', s = 64) => cv(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,50,40,.45)'; g.lineWidth = 3;
  for (let x = 0; x <= w; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += s) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
const wallPaint = (col, seed = 1) => cv(256, 256, (g, w, h) => { const r = P.rng(seed); g.fillStyle = col; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '40,30,30'},${0.012 + r() * 0.025})`; g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 16, 2 + r() * 7, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(40,30,20,.18)'; g.fillRect(0, h - 18, w, 18); });
const winTex = (kind) => cv(128, 128, (g, w, h) => { // lit window pane with frame cross
  const col = { warm: ['#ffe2a0', '#ffc062'], tv: ['#a8e4ff', '#4aa8e8'], off: ['#1c2133', '#141826'], day: ['#bcd8ea', '#7fa8c4'] }[kind];
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (kind === 'day') { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(50, 0); g.lineTo(10, h); g.lineTo(-20, h); g.fill(); }
  g.fillStyle = '#3a2a22'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h * 0.4, w, 7); });
const glowTex = (col) => P.tex(P.radial(col, 0.9));
const M = {
  grass: texM(P.grass(6), 30, 30), dirt: texM(P.dirt(7), 4, 4), road: toon({ map: P.tex(asphalt(), 1, 6) }),
  walk: texM(tiles('#b5ae9c'), 1, 1), roof: texM(P.roof(9), 2, 2), roofB: texM(P.roof(19), 2, 2, '#c98a6a'), stone: texM(P.stone(4, 30, 10, 58), 1, 1),
  trunk: toon({ color: '#6a4a32' }), leaf: toon({ color: '#4f8a3c' }), leaf2: toon({ color: '#3f7432' }), pole: toon({ color: '#6f747c' }), dark: toon({ color: '#2a2c33' }),
  wood: toon({ color: '#8a5d3a' }), woodD: toon({ color: '#5a3a24' }), white: toon({ color: '#eeeae0' }), metal: toon({ color: '#9aa2ad' }), door: toon({ color: '#6a4228' }),
  floorT: texM(tiles('#d8cdb6', 128), 1, 1), black: new THREE.MeshBasicMaterial({ color: '#0b0d12' }),
};
const WIN = { warm: new THREE.MeshBasicMaterial({ map: ctex(winTex('warm')) }), tv: new THREE.MeshBasicMaterial({ map: ctex(winTex('tv')) }), off: new THREE.MeshBasicMaterial({ map: ctex(winTex('off')) }), day: new THREE.MeshBasicMaterial({ map: ctex(winTex('day')) }) };
const wallM = {}; const wall = (col) => wallM[col] || (wallM[col] = texM(wallPaint(col, col.length * 7), 1, 1));


// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};
// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 }, stars: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize, stars; varying vec3 vP;
    float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      vec3 q = floor(vP*260.); float st = step(.9965, h3(q)) * smoothstep(.02,.25,vP.y) * (.5+.5*h3(q+3.)); c += vec3(st*stars);
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);
// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);
// practical lamps (street lamps / room lamps): intensity from L.lamps
const lampLights = [];
for (let i = 0; i < 4; i++) { const pl = new THREE.PointLight('#ffcf8a', 0, 16, 1.4); scene.add(pl); lampLights.push(pl); }
// ---------- world ----------
const DECK = 0;
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, glint: { value: new THREE.Color() } }; // stub for applyLight
const world = new THREE.Group(); scene.add(world);
const glows = []; // camera-facing additive glow planes {mesh, base}
const glow = (x, y, z, s, col, parent = world) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.position.set(x, y, z); m.scale.setScalar(s); m.userData.ndSkip = true; m.renderOrder = 6; parent.add(m); glows.push(m); return m; };

// === SEKOLAH (Bekal Dua Porsi). KELAS = ruang kelas di origin. HALAMAN = halaman + gedung + gerbang di x = YX. ===
// Style #77 Painted anime sky: langit bergradasi terang, awan cumulus lukis (billboard), lens flare matahari saat senja.
const YX = 200;
const KELAS = new THREE.Group(); world.add(KELAS);
const HALAMAN = new THREE.Group(); HALAMAN.position.set(YX, 0, 0); world.add(HALAMAN);
const roofOn = (g, w, d, y, rise, mat, gmat) => { // pelana, bubungan sepanjang x
  for (const s of [-1, 1]) { const sl = add(tbox(w + 0.8, 0.16, Math.hypot(d / 2, rise) + 0.5, 2), mat, 0, y + rise / 2, s * d / 4, g); sl.rotation.x = -s * Math.atan2(rise, d / 2); }
  const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, rise); sh.closePath();
  for (const s of [-1, 1]) { const gb = add(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), gmat, s < 0 ? -w / 2 : w / 2 - 0.12, y, 0, g); gb.rotation.y = Math.PI / 2; }
};
const hipRoof = (g, w, d, y, rise, mat) => { const m = add(new THREE.ConeGeometry(Math.SQRT1_2, rise, 4, 1), mat, 0, y + rise / 2, 0, g); m.rotation.y = Math.PI / 4; m.scale.set(w, 1, d); return m; };
const treeAt = (parent, x, z, s = 1, leafM = M.leaf, leafM2 = M.leaf2) => { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  add(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.6 * s, 8), M.trunk, 0, 1.3 * s, 0, g);
  for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry((1.0 + (i % 3) * 0.18) * s, 12, 9), i % 2 ? leafM : leafM2, Math.cos(i * 1.9) * 0.95 * s, (2.9 + (i % 3) * 0.45) * s, Math.sin(i * 1.9) * 0.95 * s, g);
  return g; };
const textCanvas = (w, h, bg, lines, fg, font, lh) => cv(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font;
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh)); });
M.floorK = texM(tiles('#ddd3bf', 64), 1, 1); M.court = texM(tiles('#c9c2b2', 128), 1, 1); M.road = toon({ map: P.tex(asphalt(), 1, 4) });
M.cream = wall('#f3e9d2'); M.green = wall('#7fb08e'); M.plaster = wall('#f6f2e8'); M.plinth = toon({ color: '#8f9296' });
M.winG = toon({ color: '#3f8a5a' }); M.roofR = texM(P.roof(13), 3, 3, '#d86a3c'); M.deskTop = toon({ color: '#c8935a' }); M.deskSide = toon({ color: '#a8743f' });
M.steel = toon({ color: '#6c7480' }); M.board = toon({ color: '#2f5a46' }); M.cork = toon({ color: '#c9a06a' }); M.iron = toon({ color: '#3b3f48' });

// ---------- KELAS: lantai, dinding berjendela (x = -6), papan tulis (z = -4.5), pojok baca (x = +6) ----------
{ const g = add(new THREE.PlaneGeometry(500, 500), M.grass, 0, -0.07, 0, KELAS, { cast: false }); g.rotation.x = -Math.PI / 2; }
add(tbox(12, 0.1, 9, 1.2), M.floorK, 0, -0.05, 0, KELAS, { cast: false });
const KH = 3.4, KZ = 4.5, KXW = 6;
const kw = (w, h, d, x, y, z, m = M.cream) => add(tbox(w, h, d, 2), m, x, y, z, KELAS);
// dinding jendela: bawah, atas, pilar di antara 4 bukaan jendela
kw(0.2, 0.9, 9, -KXW, 0.45, 0); kw(0.2, KH - 2.6, 9, -KXW, 2.6 + (KH - 2.6) / 2, 0);
for (const z of [-4.15, -2.0, 0, 2.0, 4.15]) kw(0.2, 1.7, z === -4.15 || z === 4.15 ? 0.7 : 0.6, -KXW, 1.75, z);
for (const zc of [-3.0, -1.0, 1.0, 3.0]) { // kusen hijau + palang
  add(tbox(0.12, 0.08, 1.4, 1), M.winG, -KXW + 0.02, 0.92, zc, KELAS); add(tbox(0.12, 0.08, 1.4, 1), M.winG, -KXW + 0.02, 2.58, zc, KELAS);
  add(tbox(0.1, 1.66, 0.06, 1), M.winG, -KXW + 0.02, 1.75, zc, KELAS); add(tbox(0.1, 0.05, 1.4, 1), M.winG, -KXW + 0.02, 1.95, zc, KELAS); }
kw(12, KH, 0.2, 0, KH / 2, -KZ); kw(12, KH, 0.2, 0, KH / 2, KZ); kw(0.2, KH, 9, KXW, KH / 2, 0);
add(tbox(12, 0.12, 9, 2), M.cream, 0, KH + 0.06, 0, KELAS); // plafon
for (const [w, d, x, z] of [[12, 0.04, 0, -KZ + 0.12], [12, 0.04, 0, KZ - 0.12], [0.04, 9, KXW - 0.12, 0]]) add(tbox(w, 1.0, d, 1), M.green, x, 0.5, z, KELAS, { cast: false }); // lis hijau bawah
for (const x of [-3, 0, 3]) { add(tbox(1.2, 0.06, 0.18, 1), M.white, x, KH - 0.05, -1.5, KELAS, { cast: false }); add(tbox(1.2, 0.06, 0.18, 1), M.white, x, KH - 0.05, 1.5, KELAS, { cast: false }); }
// papan tulis + tulisan kapur
const boardC = cv(1024, 440, (g, w, h) => { g.fillStyle = '#2f5a46'; g.fillRect(0, 0, w, h); const r = P.rng(4); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.04})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 80, 6 + r() * 20, r(), 0, 7); g.fill(); }
  g.fillStyle = 'rgba(240,244,236,.92)'; g.font = '700 54px "Segoe Print", "Comic Sans MS"'; g.textAlign = 'left'; g.fillText('Senin, 7 Oktober', 40, 80); g.font = '600 46px "Segoe Print", "Comic Sans MS"';
  g.fillText('Bahasa Indonesia: menulis surat', 40, 170); g.fillText('PIKET: Uki, Riska', 40, 250); g.textAlign = 'right'; g.fillText('Jangan lupa sarapan!', w - 40, h - 50); });
add(tbox(3.2, 1.4, 0.08, 1), M.woodD, 0, 1.75, -KZ + 0.14, KELAS); add(new THREE.PlaneGeometry(3.04, 1.28), toon({ map: ctex(boardC) }), 0, 1.75, -KZ + 0.19, KELAS, { cast: false });
add(tbox(1.6, 0.76, 0.75, 1), M.wood, 3.4, 0.38, -3.4, KELAS); // meja guru
{ const fl = cv(300, 200, (g, w, h) => { g.fillStyle = '#d63a34'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#fbfbf6'; g.fillRect(0, h / 2, w, h / 2); }); add(new THREE.PlaneGeometry(0.6, 0.4), toon({ map: ctex(fl) }), -2.6, 2.75, -KZ + 0.12, KELAS, { cast: false }); }
{ const ck = cv(256, 256, (g, w, h) => { g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#3a3a44'; g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.moveTo(128, 128); g.lineTo(178, 150); g.stroke(); });
  add(new THREE.CircleGeometry(0.22, 24), toon({ map: ctex(ck) }), 2.4, 2.75, -KZ + 0.12, KELAS, { cast: false }); }
// meja + kursi murid: 3 kolom x 3 baris (pojok baca x > 2.5 dibiarkan kosong)
const DESKS = [];
const desk = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); KELAS.add(g);
  add(tbox(1.1, 0.05, 0.58, 1), M.deskTop, 0, 0.745, 0, g); add(tbox(1.06, 0.36, 0.03, 1), M.deskSide, 0, 0.55, -0.27, g);
  for (const [a, b] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) add(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), M.steel, a, 0.36, b, g);
  add(tbox(0.42, 0.04, 0.4, 1), M.deskSide, 0, 0.45, 0.62, g); add(tbox(0.42, 0.34, 0.03, 1), M.deskSide, 0, 0.72, 0.83, g);
  for (const [a, b] of [[-0.18, 0.45], [0.18, 0.45], [-0.18, 0.8], [0.18, 0.8]]) add(new THREE.CylinderGeometry(0.016, 0.016, 0.45, 6), M.steel, a, 0.22, b, g);
  DESKS.push(g); return g; };
for (const x of [-4.6, -1.8, 1.0]) for (const z of [-2.4, 0.0, 2.4]) if (!(x === -1.8 && z === 0.0)) desk(x, z); // meja (-1.8, 0) dibuang: menghalangi kamera spot A
const DESK_K = [-4.6, 0.775, 0.0]; // meja Riska (dekat jendela)
// pojok baca: rak buku + mading + tanaman di dinding x = +6
{ const g = new THREE.Group(); g.position.set(KXW - 0.35, 0, 0.0); KELAS.add(g);
  add(tbox(0.42, 1.9, 2.2, 1), M.woodD, 0, 0.95, 0, g);
  const r = P.rng(8), cols = ['#d9534f', '#4a8fd8', '#f0ad4e', '#5cb85c', '#8e6cc9', '#e8e2d0', '#3a5f8a'];
  for (const y of [0.25, 0.7, 1.15, 1.6]) { add(tbox(0.44, 0.04, 2.2, 1), M.wood, 0, y - 0.04, 0, g); let z = -1.0;
    while (z < 0.98) { const t = 0.04 + r() * 0.05, h = 0.26 + r() * 0.12; add(box(0.3, h, t), toon({ color: cols[(r() * cols.length) | 0] }), -0.05, y + h / 2, z + t / 2, g, { cast: false }); z += t + 0.006; } }
  const mad = cv(512, 340, (gg, w, h) => { gg.fillStyle = '#c9a06a'; gg.fillRect(0, 0, w, h); const rr = P.rng(3); const pc = ['#fff6c8', '#ffd6e0', '#d6f0ff', '#e2ffd6'];
    for (let i = 0; i < 7; i++) { gg.save(); gg.translate(40 + rr() * (w - 120), 30 + rr() * (h - 110)); gg.rotate((rr() - 0.5) * 0.3); gg.fillStyle = pc[i % 4]; gg.fillRect(0, 0, 90 + rr() * 40, 70 + rr() * 30); gg.fillStyle = '#d9534f'; gg.beginPath(); gg.arc(45, 6, 6, 0, 7); gg.fill(); gg.restore(); }
    gg.fillStyle = '#3a2a1a'; gg.font = '800 38px "Segoe UI"'; gg.fillText('MADING KELAS', 120, h - 26); });
  add(new THREE.PlaneGeometry(1.5, 1.0), toon({ map: ctex(mad) }), 0.22, 2.35, 1.95, g, { cast: false }).rotation.y = -Math.PI / 2;
  add(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 10), toon({ color: '#b5653a' }), -0.3, 0.15, -1.55, g);
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.17, 8, 6), M.leaf, -0.3 + Math.cos(i) * 0.12, 0.45 + (i % 2) * 0.15, -1.55 + Math.sin(i) * 0.12, g); }
// luar jendela: pagar tanaman, pohon, gedung seberang (terlihat lewat bukaan jendela)
for (let z = -12; z <= 12; z += 1.1) add(new THREE.SphereGeometry(0.75, 9, 7), z % 2 ? M.leaf : M.leaf2, -9.5, 0.45, z, KELAS);
[[-14, -6], [-17, 3], [-13, 9], [-22, -1], [-25, 10], [-20, -12]].forEach(([x, z], i) => treeAt(KELAS, x, z, 1.1 + (i % 3) * 0.25));
{ const g = new THREE.Group(); g.position.set(-34, 0, 0); KELAS.add(g); add(tbox(6, 3.6, 30, 3), M.plaster, 0, 1.8, 0, g); hipRoof(g, 7.2, 31.5, 3.6, 2.2, M.roofR);
  for (let z = -13; z <= 13; z += 3.2) add(new THREE.PlaneGeometry(1.4, 1.3), WIN.day, 3.02, 2.0, z, g, { cast: false }).rotation.y = Math.PI / 2; }

// ---------- HALAMAN: gedung sekolah (z = +12), halaman berpaving, tiang bendera, pohon + bangku, gerbang (z = -9) ----------
{ const g = add(new THREE.PlaneGeometry(700, 700), M.grass, 0, -0.03, 0, HALAMAN, { cast: false }); g.rotation.x = -Math.PI / 2; }
add(tbox(30, 0.06, 20, 2), M.court, 0, 0.0, 1.5, HALAMAN, { cast: false });
{ const g = new THREE.Group(); g.position.set(0, 0, 12.5); HALAMAN.add(g);
  add(tbox(34, 0.5, 8, 2), M.plinth, 0, 0.25, 0, g); add(tbox(34, 3.5, 6, 3), M.plaster, 0, 2.25, 0.6, g); hipRoof(g, 36, 10.5, 4.0, 2.6, M.roofR);
  add(tbox(34.4, 0.22, 3.2, 2), M.white, 0, 3.9, -3.3, g);
  for (let x = -16; x <= 16.01; x += 2.67) add(new THREE.CylinderGeometry(0.15, 0.17, 3.4, 12), M.white, x, 2.2, -4.7, g);
  for (let x = -14.6; x <= 14.7; x += 2.67) { add(new THREE.PlaneGeometry(1.5, 1.3), WIN.day, x, 2.2, -2.38, g, { cast: false }).rotation.y = Math.PI;
    add(tbox(1.62, 0.08, 0.06, 1), M.winG, x, 2.88, -2.36, g); add(tbox(1.62, 0.08, 0.06, 1), M.winG, x, 1.52, -2.36, g); }
  for (const x of [-9.3, 1.4, 12.0]) add(box(1.1, 2.3, 0.06), M.door, x, 1.65, -2.35, g, { cast: false }); }
{ const nb = textCanvas(1024, 300, '#2f7a4a', ['SMA HARAPAN BANGSA', 'Jl. Melati No. 12'], '#ffffff', '900 92px "Segoe UI"', 120);
  const g = new THREE.Group(); g.position.set(-8.5, 0, 5.2); g.rotation.y = 0.35; HALAMAN.add(g);
  for (const x of [-1.6, 1.6]) add(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8), M.steel, x, 1.6, 0, g);
  add(tbox(3.6, 1.05, 0.08, 1), toon({ color: '#2f7a4a' }), 0, 2.75, 0, g); add(new THREE.PlaneGeometry(3.5, 0.98), toon({ map: ctex(nb) }), 0, 2.75, -0.045, g, { cast: false }).rotation.y = Math.PI; }
// tiang bendera + bendera berkibar
add(new THREE.CylinderGeometry(0.06, 0.08, 9, 10), M.white, 0, 4.5, 3.0, HALAMAN); add(tbox(1.4, 0.3, 1.4, 1), M.plinth, 0, 0.15, 3.0, HALAMAN);
const flagGeo = new THREE.PlaneGeometry(1.5, 1.0, 24, 12); flagGeo.translate(0.75, 0, 0);
const flagC = cv(300, 200, (g, w, h) => { g.fillStyle = '#d63a34'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#fbfbf6'; g.fillRect(0, h / 2, w, h / 2); });
const FLAG = add(flagGeo, toon({ map: ctex(flagC), side: THREE.DoubleSide }), 0.07, 8.35, 3.0, HALAMAN); const flagBase = flagGeo.attributes.position.array.slice();
// pohon peneduh + bangku (spot Selasa), pohon pinggir
treeAt(HALAMAN, 9.5, 5.2, 1.5); add(tbox(1.8, 0.07, 0.5, 1), M.wood, 8.0, 0.46, 5.3, HALAMAN); for (const x of [7.25, 8.75]) add(tbox(0.08, 0.44, 0.45, 1), M.woodD, x, 0.22, 5.3, HALAMAN);
[[-14, 3], [14, -2], [-15, -5], [16, 7], [-12, 9]].forEach(([x, z], i) => treeAt(HALAMAN, x, z, 1.1 + (i % 2) * 0.3));
for (const [x, z] of [[-5, 8.2], [5, 8.2], [-2, 8.2], [2, 8.2]]) { add(new THREE.CylinderGeometry(0.3, 0.24, 0.4, 10), toon({ color: '#b5653a' }), x, 0.2, z, HALAMAN); add(new THREE.SphereGeometry(0.42, 9, 7), M.leaf, x, 0.65, z, HALAMAN); }
// gerbang: pilar, gerbang besi terbuka, pagar tembok + jeruji, bangku beton dekat gerbang (spot Gerbang)
const GZ = -9;
for (const s of [-1, 1]) { add(tbox(0.9, 2.4, 0.9, 1), M.plaster, s * 2.1, 1.2, GZ, HALAMAN); add(tbox(1.1, 0.18, 1.1, 1), M.plinth, s * 2.1, 2.49, GZ, HALAMAN);
  add(new THREE.SphereGeometry(0.22, 10, 8), M.white, s * 2.1, 2.72, GZ, HALAMAN);
  const gate = new THREE.Group(); gate.position.set(s * 1.62, 0, GZ); gate.rotation.y = s * 1.25; HALAMAN.add(gate);
  for (let i = 0; i <= 10; i++) add(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 6), M.iron, -s * (0.08 + i * 0.15), 1.05, 0, gate);
  for (const y of [0.25, 1.0, 1.9]) add(tbox(1.62, 0.05, 0.04, 1), M.iron, -s * 0.81, y, 0, gate);
  add(tbox(10.5, 1.0, 0.3, 2), M.plaster, s * 7.9, 0.5, GZ, HALAMAN); add(tbox(10.6, 0.08, 0.36, 1), M.plinth, s * 7.9, 1.04, GZ, HALAMAN);
  for (let x = 2.8; x <= 13; x += 0.22) add(new THREE.CylinderGeometry(0.014, 0.014, 0.75, 5), M.iron, s * x, 1.45, GZ, HALAMAN); }
add(tbox(1.2, 0.08, 0.45, 1), toon({ color: '#b9b4a8' }), 1.45, 0.45, -6.55, HALAMAN); for (const x of [1.0, 1.9]) add(tbox(0.12, 0.42, 0.4, 1), M.plinth, x, 0.21, -6.55, HALAMAN);
const GATE_BENCH = [YX + 1.45, 0.495, -6.55];
// luar gerbang: jalan, rumah seberang, sawah, bukit (arah matahari terbenam = -z)
{ const r = add(new THREE.PlaneGeometry(300, 6), M.road, 0, 0.01, -13, HALAMAN, { cast: false }); r.rotation.x = -Math.PI / 2; uvScale(r.geometry, 1, 1); }
const houseCols = ['#f2d9b6', '#dfe9f2', '#f6e3e3', '#e7f0dc'];
for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(-27 + i * 9 + (i % 2) * 1.2, 0, -32 - (i % 3) * 2); g.scale.setScalar(0.8); HALAMAN.add(g);
  add(tbox(5, 3, 5, 2), wall(houseCols[i % 4]), 0, 1.5, 0, g); roofOn(g, 5, 5, 3, 1.6, i % 2 ? M.roof : M.roofR, wall(houseCols[i % 4]));
  add(new THREE.PlaneGeometry(1.1, 1.0), WIN.day, 1.2, 1.7, 2.52, g, { cast: false }); add(box(0.9, 1.9, 0.06), M.door, -1.0, 0.95, 2.52, g, { cast: false }); }
[[-30, -40], [-12, -44], [9, -43], [24, -39], [36, -45]].forEach(([x, z], i) => treeAt(HALAMAN, x, z, 1.4 + (i % 2) * 0.4));
for (const [x, z, r, c] of [[-80, -220, 50, '#6c9a5c'], [20, -260, 70, '#5f8f55'], [110, -230, 56, '#6c9a5c'], [-160, -280, 80, '#5a8a52']]) add(new THREE.SphereGeometry(r, 20, 10), toon({ color: c }), x, -r * 0.6, z, HALAMAN, { cast: false });
for (const [x, z, r, sy, c] of [[-260, -620, 160, 0.32, '#9a8fb8'], [-40, -680, 210, 0.28, '#a596bf'], [220, -640, 170, 0.3, '#9a8fb8']]) { const m = add(new THREE.SphereGeometry(r, 24, 12), toon({ color: c }), x, 0, z, HALAMAN, { cast: false }); m.scale.y = sy; } // perbukitan jauh rendah

// === LAB KOMPUTER (Satu Lab, Satu Kabel) di x = LX. Jendela di x = -5 (cahaya pagi), dinding belakang z = -4, sisi kamera (+z) terbuka. ===
const LX = 400;
const LAB = new THREE.Group(); LAB.position.set(LX, 0, 0); world.add(LAB);
{ const g = add(new THREE.PlaneGeometry(500, 500), M.grass, 0, -0.07, 0, LAB, { cast: false }); g.rotation.x = -Math.PI / 2; }
const LZ0 = -4, LZ1 = 8, LXW = 5, LHH = 3.3, LD = LZ1 - LZ0, LZC = (LZ0 + LZ1) / 2;
M.labWall = wall('#eef2f5'); M.labBlue = toon({ color: '#6f9cc4' }); M.lam = toon({ color: '#dcd8cf' }); M.labDark = toon({ color: '#33363d' });
add(tbox(10, 0.1, LD, 1.2), texM(tiles('#d6dbe0', 64), 1, 1), 0, -0.05, LZC, LAB, { cast: false });
const lw = (w, h, d, x, y, z, m = M.labWall) => add(tbox(w, h, d, 2), m, x, y, z, LAB);
lw(0.2, 0.9, LD, -LXW, 0.45, LZC); lw(0.2, LHH - 2.6, LD, -LXW, 2.6 + (LHH - 2.6) / 2, LZC);
const LWZ = [-2.6, -0.6, 1.4, 3.4];
{ let zc = LZ0; for (const z of [...LWZ, null]) { const e = z === null ? LZ1 : z - 0.7; if (e > zc + 0.01) lw(0.2, 1.7, e - zc, -LXW, 1.75, (zc + e) / 2); zc = z === null ? LZ1 : z + 0.7; } }
for (const zc of LWZ) { add(tbox(0.12, 0.08, 1.4, 1), M.winG, -LXW + 0.02, 0.92, zc, LAB); add(tbox(0.12, 0.08, 1.4, 1), M.winG, -LXW + 0.02, 2.58, zc, LAB);
  add(tbox(0.1, 1.66, 0.06, 1), M.winG, -LXW + 0.02, 1.75, zc, LAB); add(tbox(0.1, 0.05, 1.4, 1), M.winG, -LXW + 0.02, 1.95, zc, LAB); }
lw(10, LHH, 0.2, 0, LHH / 2, LZ0); lw(0.2, LHH, LD, LXW, LHH / 2, LZC);
add(tbox(10, 0.12, LD, 2), M.labWall, 0, LHH + 0.06, LZC, LAB);
add(tbox(10, 0.9, 0.04, 1), M.labBlue, 0, 0.45, LZ0 + 0.12, LAB, { cast: false }); add(tbox(0.04, 0.9, LD, 1), M.labBlue, LXW - 0.12, 0.45, LZC, LAB, { cast: false });
for (const x of [-2.5, 0, 2.5]) for (const z of [-2.2, 0.8, 3.8]) add(tbox(1.2, 0.06, 0.22, 1), M.white, x, LHH - 0.05, z, LAB, { cast: false });
// dinding belakang: papan nama, papan tulis, poster T568B, poster aturan lab, jam
const WIRE = [['#f6f3ea', '#f08a24'], ['#f08a24'], ['#f6f3ea', '#2fa84f'], ['#2f6fd6'], ['#f6f3ea', '#2f6fd6'], ['#2fa84f'], ['#f6f3ea', '#7a4a26'], ['#7a4a26']];
const WNAME = ['Putih oranye', 'Oranye', 'Putih ijo', 'Biru', 'Putih biru', 'Ijo', 'Putih coklat', 'Coklat'];
{ const sg = textCanvas(1024, 190, '#2a5d8a', ['LAB KOMPUTER'], '#ffffff', '900 118px "Segoe UI"', 0);
  add(new THREE.PlaneGeometry(2.3, 0.43), toon({ map: ctex(sg) }), 0, 2.92, LZ0 + 0.12, LAB, { cast: false }); }
{ const wb = cv(1024, 420, (g, w, h) => { g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa3ad'; g.lineWidth = 14; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#2a4a9a'; g.font = '700 58px "Segoe Print", "Comic Sans MS"'; g.textAlign = 'left'; g.fillText('Praktik: kabel UTP straight', 50, 100);
    g.fillStyle = '#c0302a'; g.font = '700 52px "Segoe Print", "Comic Sans MS"'; g.fillText('B  ketemu  B', 50, 200); g.fillStyle = '#2a4a9a'; g.font = '600 44px "Segoe Print", "Comic Sans MS"';
    g.fillText('kupas - urai - susun - potong - crimp - tes', 50, 300); g.fillText('maks. 100 m', 50, 375); });
  add(tbox(2.7, 1.12, 0.05, 1), M.steel, 0.2, 2.0, LZ0 + 0.13, LAB); add(new THREE.PlaneGeometry(2.6, 1.06), toon({ map: ctex(wb) }), 0.2, 2.0, LZ0 + 0.165, LAB, { cast: false }); }
{ const po = cv(512, 680, (g, w, h) => { g.fillStyle = '#fff8e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a5d8a'; g.fillRect(0, 0, w, 110); g.fillStyle = '#fff'; g.font = '900 70px "Segoe UI"'; g.textAlign = 'center'; g.fillText('T568B', w / 2, 80);
    WIRE.forEach((c, i) => { const x = 46 + i * 54; g.fillStyle = c[0]; g.fillRect(x, 150, 40, 420); if (c[1]) { g.fillStyle = c[1]; for (let y = 150; y < 570; y += 44) g.fillRect(x, y, 40, 20); } g.strokeStyle = '#2a2730'; g.lineWidth = 3; g.strokeRect(x, 150, 40, 420);
      g.fillStyle = '#2a2730'; g.font = '800 34px "Segoe UI"'; g.fillText(String(i + 1), x + 20, 620); }); });
  add(new THREE.PlaneGeometry(0.9, 1.2), toon({ map: ctex(po) }), -2.75, 1.95, LZ0 + 0.12, LAB, { cast: false }); }
{ const ru = cv(512, 600, (g, w, h) => { g.fillStyle = '#fff0f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0302a'; g.fillRect(0, 0, w, 120); g.fillStyle = '#fff'; g.font = '900 54px "Segoe UI"'; g.textAlign = 'center'; g.fillText('ATURAN LAB', w / 2, 82);
    g.fillStyle = '#3a2a2a'; g.font = '700 40px "Segoe UI"'; ['Dilarang makan', 'Dilarang main game', 'Kabel jangan', 'digigit'].forEach((l, i) => g.fillText(l, w / 2, 220 + i * 90)); });
  add(new THREE.PlaneGeometry(0.8, 0.94), toon({ map: ctex(ru) }), 3.0, 2.0, LZ0 + 0.12, LAB, { cast: false }); }
{ const ck = cv(256, 256, (g) => { g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#3a3a44'; g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(150, 56); g.moveTo(128, 128); g.lineTo(80, 150); g.stroke(); });
  add(new THREE.CircleGeometry(0.2, 24), toon({ map: ctex(ck) }), 1.85, 2.9, LZ0 + 0.12, LAB, { cast: false }); }
// meja komputer sepanjang dinding belakang + 4 monitor (monitor ke-2 = layar ping)
const MON_X = [-3.4, -1.15, 1.15, 3.4], MON_Y = 1.11, MON_Z = LZ0 + 0.52;
add(tbox(9.2, 0.05, 0.8, 1), M.lam, 0, 0.75, LZ0 + 0.5, LAB); add(tbox(9.2, 0.6, 0.03, 1), M.labDark, 0, 0.45, LZ0 + 0.14, LAB, { cast: false });
for (const x of [-4.5, -2.3, 0, 2.3, 4.5]) for (const z of [LZ0 + 0.16, LZ0 + 0.84]) add(new THREE.CylinderGeometry(0.02, 0.02, 0.74, 6), M.steel, x, 0.37, z, LAB);
const wallpaper = cv(512, 366, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a8ee0'); gr.addColorStop(1, '#1d4f9a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(w * 0.75, h * 0.3, 120, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) g.fillRect(20, 20 + i * 62, 40, 40);
  g.fillStyle = 'rgba(10,20,40,.7)'; g.fillRect(0, h - 30, w, 30); });
const MON_C = document.createElement('canvas'); MON_C.width = 1024; MON_C.height = 732; const MON_T = ctex(MON_C);
for (const [i, x] of MON_X.entries()) { add(tbox(0.12, 0.03, 0.12, 1), M.labDark, x, 0.79, MON_Z, LAB); add(tbox(0.04, 0.16, 0.03, 1), M.labDark, x, 0.88, MON_Z - 0.02, LAB);
  add(tbox(0.5, 0.38, 0.04, 1), M.labDark, x, MON_Y, MON_Z, LAB);
  add(new THREE.PlaneGeometry(0.46, 0.33), new THREE.MeshBasicMaterial({ map: i === 2 ? MON_T : ctex(wallpaper) }), x, MON_Y, MON_Z + 0.021, LAB, { cast: false });
  add(tbox(0.42, 0.02, 0.14, 1), M.white, x, 0.785, MON_Z + 0.24, LAB, { cast: false }); add(tbox(0.2, 0.42, 0.45, 1), M.labDark, x + 0.62, 0.21, LZ0 + 0.5, LAB); }
// switch 8 port di meja belakang, panel depan dinamis (LED)
const SW_C = document.createElement('canvas'); SW_C.width = 512; SW_C.height = 80; const SW_T = ctex(SW_C);
const SW_POS = [2.3, 0.8, LZ0 + 0.62];
add(tbox(0.34, 0.05, 0.18, 1), M.labDark, SW_POS[0], SW_POS[1], SW_POS[2], LAB);
add(new THREE.PlaneGeometry(0.32, 0.045), new THREE.MeshBasicMaterial({ map: SW_T }), SW_POS[0], SW_POS[1], SW_POS[2] + 0.091, LAB, { cast: false });
{ const cab = new THREE.CatmullRomCurve3([new THREE.Vector3(SW_POS[0] - 0.13, SW_POS[1], SW_POS[2] + 0.1), new THREE.Vector3(SW_POS[0] - 0.2, 0.79, SW_POS[2] + 0.2), new THREE.Vector3(1.6, 0.78, LZ0 + 0.75), new THREE.Vector3(1.15 + 0.62, 0.43, LZ0 + 0.75)]);
  add(new THREE.TubeGeometry(cab, 40, 0.008, 6), toon({ color: '#3d7fd9' }), 0, 0, 0, LAB); }
// dinding kanan: lemari rak + gulungan kabel di rak
add(tbox(0.6, 1.9, 0.9, 1), M.labDark, LXW - 0.4, 0.95, -2.6, LAB);
for (let i = 0; i < 6; i++) glow(LXW - 0.69, 1.5 - i * 0.12, -2.4, 0.06, i % 2 ? '120,255,140' : '255,190,80', LAB);
add(tbox(0.4, 0.04, 2.2, 1), M.wood, LXW - 0.3, 1.2, 0.4, LAB);
[['#3d7fd9', -0.3], ['#e04a3a', 0.25], ['#f2c230', 0.8]].forEach(([c, z]) => { const s = add(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 18), toon({ color: c }), LXW - 0.3, 1.39, z, LAB); s.rotation.z = Math.PI / 2; });
// luar jendela
for (let z = -12; z <= 14; z += 1.1) add(new THREE.SphereGeometry(0.75, 9, 7), z % 2 ? M.leaf : M.leaf2, -8.5, 0.45, z, LAB);
[[-13, -5], [-16, 3], [-12, 9], [-21, -1], [-24, 11], [-19, -11]].forEach(([x, z], i) => treeAt(LAB, x, z, 1.1 + (i % 3) * 0.25));
{ const g = new THREE.Group(); g.position.set(-33, 0, 1); LAB.add(g); add(tbox(6, 3.6, 30, 3), M.plaster, 0, 1.8, 0, g); hipRoof(g, 7.2, 31.5, 3.6, 2.2, M.roofR);
  for (let z = -13; z <= 13; z += 3.2) add(new THREE.PlaneGeometry(1.4, 1.3), WIN.day, 3.02, 2.0, z, g, { cast: false }).rotation.y = Math.PI / 2; }
// meja praktik di depan para tokoh (z = +1.1): gulungan kabel, tang crimp, tester, plus alas potong dinamis (prop sisipan)
const BENCH = [0, 0.765, 1.12];
add(tbox(2.6, 0.05, 0.72, 1), M.lam, 0, 0.74, BENCH[2], LAB);
for (const [a, b] of [[-1.24, -0.32], [1.24, -0.32], [-1.24, 0.32], [1.24, 0.32]]) add(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), M.steel, a, 0.36, BENCH[2] + b, LAB);
{ const s = add(new THREE.CylinderGeometry(0.17, 0.17, 0.13, 20), toon({ color: '#3d7fd9' }), -1.12, 0.83, BENCH[2] - 0.05, LAB); for (const dy of [-0.075, 0.075]) add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), toon({ color: '#c9ced6' }), -1.12, 0.83 + dy, BENCH[2] - 0.05, LAB); s.userData.k = 1; }
{ const g = new THREE.Group(); g.position.set(0.72, 0.78, BENCH[2] + 0.02); g.rotation.y = 0.5; LAB.add(g); add(tbox(0.09, 0.03, 0.06, 1), M.steel, 0, 0, 0, g);
  for (const s of [-1, 1]) { const h = add(tbox(0.2, 0.025, 0.03, 1), toon({ color: '#d63a34' }), 0.13, 0, s * 0.03, g); h.rotation.y = s * 0.18; } }
add(tbox(0.13, 0.04, 0.2, 1), toon({ color: '#3a6fb0' }), 1.05, 0.785, BENCH[2] - 0.08, LAB); add(tbox(0.08, 0.035, 0.1, 1), toon({ color: '#3a6fb0' }), 1.12, 0.783, BENCH[2] + 0.16, LAB);
const INS_C = document.createElement('canvas'); INS_C.width = 768; INS_C.height = 1280; const INS_T = ctex(INS_C);
const INS = add(new THREE.PlaneGeometry(0.36, 0.6), toon({ map: INS_T }), BENCH[0] - 0.22, BENCH[1] + 0.004, BENCH[2], LAB, { cast: false }); INS.rotation.x = -Math.PI / 2;

// ---------- seni sisipan (kanvas 768x1280, atas = sisi jauh) ----------
const IK = '#22202a', CMP = 60; // 1 cm = 60 px
const clamp01 = (x) => Math.min(1, Math.max(0, x)), ez = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const matBg = (g) => { g.fillStyle = '#2d7a68'; g.fillRect(0, 0, 768, 1280);
  for (let x = 0; x <= 768; x += CMP / 2) { g.strokeStyle = x % (CMP * 5) === 0 ? 'rgba(255,255,255,.32)' : 'rgba(255,255,255,.12)'; g.lineWidth = x % (CMP * 5) === 0 ? 3 : 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1280); g.stroke(); }
  for (let y = 0; y <= 1280; y += CMP / 2) { g.strokeStyle = y % (CMP * 5) === 0 ? 'rgba(255,255,255,.32)' : 'rgba(255,255,255,.12)'; g.lineWidth = y % (CMP * 5) === 0 ? 3 : 1.5; g.beginPath(); g.moveTo(0, y); g.lineTo(768, y); g.stroke(); } };
const wireV = (g, x, yTop, yBot, i, w = 30, alpha = 1, hi = false) => { const c = WIRE[i]; g.save(); g.globalAlpha = alpha;
  if (hi) { g.fillStyle = 'rgba(255,230,90,.9)'; g.beginPath(); g.roundRect(x - w / 2 - 10, yTop - 12, w + 20, yBot - yTop + 12, 16); g.fill(); }
  g.beginPath(); g.roundRect(x - w / 2, yTop, w, yBot - yTop, [w / 2, w / 2, 0, 0]); g.fillStyle = c[0]; g.fill(); g.save(); g.clip();
  if (c[1]) { g.fillStyle = c[1]; for (let y = yTop - 40; y < yBot; y += 46) { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y - 26); g.lineTo(x + w, y - 4); g.lineTo(x - w, y + 22); g.fill(); } }
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - w / 2 + 4, yTop, 5, yBot - yTop); g.restore();
  g.lineWidth = 3.5; g.strokeStyle = IK; g.beginPath(); g.roundRect(x - w / 2, yTop, w, yBot - yTop, [w / 2, w / 2, 0, 0]); g.stroke(); g.restore(); };
const jacketV = (g, cx, yTop, w = 170, yBot = 1300, jag = false) => { g.beginPath(); g.moveTo(cx - w / 2, yBot);
  if (jag) { g.lineTo(cx - w / 2, yTop + 18); for (let i = 0; i <= 10; i++) g.lineTo(cx - w / 2 + i * w / 10, yTop + (i % 2 ? -14 : 22) + Math.sin(i * 2.3) * 8); }
  else { g.lineTo(cx - w / 2, yTop); g.lineTo(cx + w / 2, yTop); }
  g.lineTo(cx + w / 2, yBot); g.closePath(); g.fillStyle = '#3d7fd9'; g.fill(); g.lineWidth = 5; g.strokeStyle = IK; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(cx - w / 2 + 14, yTop + 26, 16, yBot - yTop); g.save(); g.translate(cx + 30, yTop + 160); g.rotate(Math.PI / 2); g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '800 30px "Segoe UI"'; g.fillText('UTP CAT 5e  •  UTP CAT 5e', 0, 0); g.restore(); };
const bracket = (g, x, y0, y1, label, side = 1) => { g.strokeStyle = '#ffe14a'; g.fillStyle = '#ffe14a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + side * 26, y0); g.moveTo(x, y1); g.lineTo(x + side * 26, y1); g.moveTo(x + side * 13, y0); g.lineTo(x + side * 13, y1); g.stroke();
  g.font = '900 52px "Segoe UI"'; g.textAlign = side > 0 ? 'left' : 'right'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = IK; g.strokeText(label, x + side * 44, (y0 + y1) / 2); g.fillText(label, x + side * 44, (y0 + y1) / 2); g.textAlign = 'left'; };
const pairStrand = (g, x0, y0, ang, len, ca, cb, ph) => { const N = 18; for (const [k, c] of [[0, ca], [1, cb]]) { g.beginPath();
    for (let s = 0; s <= N; s++) { const u = s / N, along = u * len, off = Math.sin(u * 14 + ph + k * Math.PI) * 13 * (1 - u * 0.4); g.lineTo(x0 + Math.sin(ang) * along + Math.cos(ang) * off, y0 - Math.cos(ang) * along + Math.sin(ang) * off); }
    g.lineWidth = 22; g.strokeStyle = IK; g.lineCap = 'round'; g.stroke(); g.lineWidth = 15; g.strokeStyle = c; g.stroke(); } };
const plugBody = (g, front, back, x0 = 214, x1 = 554, layer = 0) => { // RJ45 bening, ujung depan di atas
  if (layer === 0) { g.fillStyle = 'rgba(225,240,255,.42)'; g.beginPath(); g.roundRect(x0, front, x1 - x0, back - front, 26); g.fill(); return; }
  g.lineWidth = 7; g.strokeStyle = 'rgba(40,60,80,.95)'; g.beginPath(); g.roundRect(x0, front, x1 - x0, back - front, 26); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x0 + 18, front + 14, 14, back - front - 30);
  for (let i = 0; i < 8; i++) { const x = x0 + 30 + i * (x1 - x0 - 60) / 7; g.fillStyle = '#e8b830'; g.strokeStyle = '#7a5a10'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 9, front + 16, 18, 74, 4); g.fill(); g.stroke(); } };
const label = (g, s, x, y, fs = 46, col = '#ffffff', al = 'center') => { g.font = `900 ${fs}px "Segoe UI"`; g.textAlign = al; g.textBaseline = 'middle'; g.lineWidth = fs * 0.22; g.strokeStyle = IK; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.textAlign = 'left'; };
const stripper = (g, x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#f2c230'; g.strokeStyle = IK; g.lineWidth = 6; g.beginPath(); g.roundRect(-46, -150, 92, 300, 40); g.fill(); g.stroke();
  g.fillStyle = '#33363d'; g.beginPath(); g.arc(0, -86, 30, 0, 7); g.fill(); g.fillStyle = '#c9ced6'; g.beginPath(); g.moveTo(-8, -110); g.lineTo(8, -110); g.lineTo(0, -70); g.fill(); g.fillStyle = '#33363d'; g.fillRect(-30, 40, 60, 80); g.restore(); };
const wireX = (i, sp = 36, cx = 384) => cx + (i - 3.5) * sp;
const ART = {
  mat: (g) => { matBg(g); jacketV(g, 384, 820); for (let i = 0; i < 4; i++) pairStrand(g, 384 - 45 + i * 30, 830, -0.3 + i * 0.2, 260, WIRE[i * 2][0], WIRE[i * 2 + 1][0], 0); },
  kupas: (g, t) => { matBg(g); const top = 520, cut = top - 2 * CMP, p = ez((t - 0.5) / 1.3);
    for (let i = 0; i < 4; i++) pairStrand(g, 384 - 45 + i * 30, top, (-1.5 + i) * 0.04, 2 * CMP + 10, WIRE[i * 2][0], WIRE[i * 2 + 1][0], 0);
    jacketV(g, 384, top); g.save(); g.globalAlpha = 1 - ez((t - 1.4) / 0.6); g.translate(0, -p * 300); g.beginPath(); g.rect(384 - 85, cut, 170, top - cut); g.fillStyle = '#3d7fd9'; g.fill(); g.lineWidth = 5; g.strokeStyle = IK; g.stroke(); g.restore();
    g.setLineDash([16, 12]); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(280, top); g.lineTo(488, top); g.stroke(); g.setLineDash([]);
    bracket(g, 500, cut, top, '2 cm'); stripper(g, 170, 980 - p * 330, -0.25 + p * 0.1); },
  gigit: (g, t) => { matBg(g); const top = 560, r = P.rng(9);
    for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.16 + Math.sin(i * 3.1) * 0.12; g.save(); g.translate(384 + (i - 3.5) * 14, top + 10); g.rotate(a); wireV(g, 0, -150 - r() * 70, 0, i, 22); g.restore(); }
    jacketV(g, 384, top, 170, 1300, true);
    g.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y] of [[330, 600], [440, 610], [398, 640]]) { g.beginPath(); g.ellipse(x, y, 10, 6, 0.4, 0, 7); g.fill(); }
    g.strokeStyle = IK; g.lineWidth = 5; for (const x of [320, 352, 384, 416, 448]) { g.beginPath(); g.arc(x, top + 70, 13, Math.PI, 0); g.stroke(); }
    stripper(g, 600, 900, 0.2); label(g, 'gigi', 210, top + 70, 48, '#ff8a8a'); g.strokeStyle = '#ff8a8a'; g.lineWidth = 6; g.beginPath(); g.moveTo(250, top + 70); g.lineTo(300, top + 70); g.stroke(); },
  pasang: (g, t) => { matBg(g); const top = 900; const nm = ['oranye', 'ijo', 'biru', 'coklat'];
    for (let i = 0; i < 4; i++) { const a = (-1.5 + i) * 0.22, ph = t * 2.2 + i; pairStrand(g, 384 - 45 + i * 30, top, a, 540, WIRE[i * 2][0], WIRE[i * 2 + 1][0], ph);
      const ex = 384 - 45 + i * 30 + Math.sin(a) * 590, ey = top - Math.cos(a) * 590; label(g, nm[i], ex, ey - 24 - (i === 1 || i === 2 ? 0 : 0), 40); }
    jacketV(g, 384, top); },
  warna: (g, t, o = {}) => { matBg(g); const top = 1000, hi = o.hi ?? -1;
    for (let i = 0; i < 8; i++) { const said = i <= hi, cur = i === hi, bump = cur ? 18 * Math.max(0, 1 - (o.dt || 0) / 0.25) : 0;
      wireV(g, wireX(i, 74), 330 - bump, top, i, 46, said ? 1 : 0.35, cur);
      g.globalAlpha = said ? 1 : 0.45; g.fillStyle = cur ? '#ffe14a' : '#ffffff'; g.strokeStyle = IK; g.lineWidth = 4; g.beginPath(); g.arc(wireX(i, 74), 262 - bump, 28, 0, 7); g.fill(); g.stroke();
      g.fillStyle = IK; g.font = '900 34px "Segoe UI"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), wireX(i, 74), 264 - bump); g.globalAlpha = 1; }
    jacketV(g, 384, top, 300); if (hi >= 0) label(g, WNAME[hi].toUpperCase(), 384, 140, 72, '#ffe14a'); },
  potong: (g, t) => { matBg(g); const top = 900, cut = top - 1.5 * CMP, p = ez((t - 1.7) / 0.7);
    for (let i = 0; i < 8; i++) wireV(g, wireX(i), cut, top, i, 32);
    g.save(); g.globalAlpha = 1 - p; g.translate(0, -p * 160); for (let i = 0; i < 8; i++) wireV(g, wireX(i), 430 + Math.abs(i - 3.5) * 8, cut + 4, i, 32); g.restore();
    jacketV(g, 384, top, 300); g.setLineDash([18, 12]); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(200, cut); g.lineTo(568, cut); g.stroke(); g.setLineDash([]);
    bracket(g, 532, cut, top, ''); label(g, '1,5 cm', 590, cut - 52, 46, '#ffe14a');
    g.save(); g.translate(150 + p * 40, cut); g.strokeStyle = IK; g.lineWidth = 6; g.fillStyle = '#e04a3a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(-70, s * 34, 26, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#c9ced6'; const op = 0.35 * (1 - p); for (const s of [-1, 1]) { g.save(); g.rotate(s * op); g.beginPath(); g.moveTo(-50, s * 10); g.lineTo(60, 0); g.lineTo(-40, -s * 6); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore(); },
  rj45: (g, t) => { matBg(g); const q = 0.55 * ez(t / 2.6) + 0.45 * ez((t - 4.9) / 1.1), jt = 1180 - q * 510, front = 330, back = 700;
    plugBody(g, front, back, 214, 554, 0);
    for (let i = 0; i < 8; i++) wireV(g, 214 + 30 + i * 280 / 7, jt - 340, jt, i, 30);
    jacketV(g, 384, jt, 300); plugBody(g, front, back, 214, 554, 1);
    g.save(); g.setLineDash([12, 10]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); g.roundRect(300, 470, 168, 230, 20); g.stroke(); g.restore();
    label(g, 'klip di belakang', 384, 760, 34, 'rgba(255,255,255,.9)');
    label(g, 'PIN 1', 150, 470, 42, '#ffe14a'); g.strokeStyle = '#ffe14a'; g.lineWidth = 7; g.beginPath(); g.moveTo(170, 440); g.lineTo(236, 392); g.stroke();
    label(g, '8', 606, 400, 42); if (q > 0.98) label(g, 'MENTOK ✓', 384, 880, 56, '#7dff8a');
    else { const ay = jt + 120 + Math.sin(t * 9) * 10; g.fillStyle = '#ffe14a'; g.strokeStyle = IK; g.lineWidth = 5; g.beginPath(); g.moveTo(384, ay - 60); g.lineTo(440, ay); g.lineTo(410, ay); g.lineTo(410, ay + 70); g.lineTo(358, ay + 70); g.lineTo(358, ay); g.lineTo(328, ay); g.closePath(); g.fill(); g.stroke(); } },
  crimp: (g, t) => { matBg(g); const c = ez((t - 0.3) / 0.14), gap = 300 - c * 150;
    plugBody(g, 400, 740, 254, 514, 0); for (let i = 0; i < 8; i++) wireV(g, 254 + 26 + i * 208 / 7, 416, 860, i, 24); jacketV(g, 384, 710, 230); plugBody(g, 400, 740, 254, 514, 1);
    for (const s of [-1, 1]) { g.save(); g.translate(384 + s * gap, 570); g.fillStyle = '#4a4e57'; g.strokeStyle = IK; g.lineWidth = 7; g.beginPath(); g.roundRect(s < 0 ? -170 : 0, -150, 170, 300, 24); g.fill(); g.stroke();
      g.fillStyle = '#d63a34'; g.beginPath(); g.roundRect(s < 0 ? -150 : 40, 150, 110, 520, 40); g.fill(); g.stroke(); g.restore(); }
    if (t > 0.42) { const k = Math.min(1, (t - 0.42) / 0.12) * (1 + 0.15 * Math.max(0, 1 - (t - 0.42) / 0.3)); g.save(); g.translate(384, 900); g.scale(k * 0.7, k * 0.7); g.rotate(-0.12);
      g.fillStyle = '#ffe14a'; g.strokeStyle = IK; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 120 : 190; g.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.75); } g.closePath(); g.fill(); g.stroke();
      label(g, 'KRESS!', 0, 4, 96, '#e0201a'); g.restore(); } },
  tester: (g, t, o = {}) => { matBg(g); const step = o.step || 0.32, idx = Math.floor(t / step) % 9;
    g.strokeStyle = IK; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(384, 740); g.bezierCurveTo(640, 790, 130, 860, 384, 905); g.stroke(); g.strokeStyle = '#3d7fd9'; g.lineWidth = 24; g.stroke();
    for (const [y0, y1, sc] of [[320, 760, 1], [900, 1130, 0.8]]) { g.fillStyle = '#3a6fb0'; g.strokeStyle = IK; g.lineWidth = 7; g.beginPath(); g.roundRect(384 - 260 * sc, y0, 520 * sc, y1 - y0, 40); g.fill(); g.stroke();
      g.fillStyle = '#1d2a3a'; g.beginPath(); g.roundRect(384 - 230 * sc, y0 + 40, 460 * sc, 150 * sc, 18); g.fill();
      for (let i = 0; i < 9; i++) { const x = 384 - 200 * sc + i * 50 * sc, y = y0 + 40 + 75 * sc; const dead = o.fail && (i === 6 || i === 7); const on = idx === i && !dead;
        if (on) { g.fillStyle = 'rgba(120,255,140,.45)'; g.beginPath(); g.arc(x, y, 30 * sc, 0, 7); g.fill(); }
        g.fillStyle = on ? '#8dff9a' : '#2c3a32'; g.strokeStyle = '#0c1210'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 16 * sc, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#e8eef4'; g.font = `800 ${Math.round(30 * sc)}px "Segoe UI"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i < 8 ? String(i + 1) : 'G', x, y + 52 * sc);
        if (dead && t > 1.3) { g.strokeStyle = '#ff4a3a'; g.lineWidth = 7; g.beginPath(); g.arc(x, y, 26 * sc, 0, 7); g.stroke(); } }
      g.fillStyle = '#2a2c33'; g.beginPath(); g.roundRect(384 - 60 * sc, y0 === 320 ? y1 - 50 : y0 - 6, 120 * sc, 56, 10); g.fill(); g.textAlign = 'left'; }
    label(g, 'LAN TESTER', 384, 640, 46, '#e8eef4');
    if (o.fail && t > 1.3) label(g, '7  8  MATI', 384, 230, 64, '#ff6a5a');
    if (!o.fail && t > 1.0) label(g, 'URUT ✓', 384, 230, 70, '#7dff8a'); },
  zoom: (g, t) => { matBg(g); const front = 340, back = 1250, x0 = 150, x1 = 618; g.fillStyle = 'rgba(225,240,255,.42)'; g.beginPath(); g.roundRect(x0, front, x1 - x0, back - front, 40); g.fill();
    for (let i = 0; i < 8; i++) { const x = x0 + 50 + i * (x1 - x0 - 100) / 7, short = i >= 6; wireV(g, x, short ? front + 230 : front + 12, 1300, i, 52); }
    g.lineWidth = 9; g.strokeStyle = 'rgba(40,60,80,.95)'; g.beginPath(); g.roundRect(x0, front, x1 - x0, back - front, 40); g.stroke();
    for (let i = 0; i < 8; i++) { const x = x0 + 50 + i * (x1 - x0 - 100) / 7; g.fillStyle = '#e8b830'; g.strokeStyle = '#7a5a10'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 14, front + 20, 28, 120, 6); g.fill(); g.stroke(); }
    const p = ez((t - 0.3) / 0.6); g.strokeStyle = '#ff3a2a'; g.lineWidth = 12; g.beginPath(); g.ellipse(x0 + 50 + 6.5 * (x1 - x0 - 100) / 7, front + 150, 90, 140, 0, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke();
    if (p > 0.9) label(g, 'NGGAK MENTOK', 384, 860, 62, '#ff6a5a'); },
};
ART.tester1 = (g, t) => ART.tester(g, t, { fail: true });
ART.tester2 = (g, t) => ART.tester(g, t, { step: 0.13 });
const monArt = (g, o) => { const w = 1024, h = 732; if (!o || o.ping < 0) { g.drawImage(wallpaper, 0, 0, w, h); return; }
  g.fillStyle = '#0c0c10'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2d36'; g.fillRect(0, 0, w, 64); g.fillStyle = '#e8eef4'; g.font = '700 36px "Segoe UI"'; g.fillText('Command Prompt', 26, 44);
  g.font = '700 50px Consolas, "Courier New", monospace'; g.fillStyle = '#e8e8e8'; const cmd = 'ping 192.168.1.1', n = Math.min(cmd.length, Math.floor(o.ping / 0.05));
  g.fillText('C:\\> ' + cmd.slice(0, n) + (n < cmd.length && Math.floor(o.ping * 4) % 2 ? '_' : ''), 30, 150);
  const r = Math.max(0, Math.floor((o.ping - 1.1) / 0.45));
  for (let i = 0; i < Math.min(4, r); i++) { g.fillStyle = '#7dff8a'; g.fillText('Reply from 192.168.1.1', 30, 250 + i * 110); g.fillStyle = '#b8c0cc'; g.font = '600 40px Consolas, monospace'; g.fillText('  bytes=32 time=1ms TTL=64', 30, 298 + i * 110); g.font = '700 50px Consolas, "Courier New", monospace'; } };
const swArt = (g, o) => { const w = 512, h = 80; g.fillStyle = '#2a2c33'; g.fillRect(0, 0, w, h); g.fillStyle = '#9aa3ad'; g.font = '800 15px "Segoe UI"'; g.fillText('8-PORT SWITCH', 10, 20); g.fillStyle = '#7dff8a'; g.beginPath(); g.arc(150, 14, 5, 0, 7); g.fill();
  for (let i = 0; i < 8; i++) { const x = 190 + i * 39; g.fillStyle = '#0c0c10'; g.fillRect(x, 30, 32, 40); g.fillStyle = '#c9a030'; g.fillRect(x + 6, 32, 20, 4);
    const on = i === 0 && o.sw > 0, blink = on && (o.sw < 0.4 || Math.floor(o.sw * 9) % 3 !== 0); g.fillStyle = blink ? '#7dff8a' : '#24302a'; g.beginPath(); g.arc(x + 16, 22, 5, 0, 7); g.fill();
    if (i === 0 && o.sw > 0) { g.fillStyle = '#3d7fd9'; g.fillRect(x + 3, 38, 26, 32); } } };
const labState = { k: '' };
function labUpdate(S) {
  const o = S.lab || {}; const k = JSON.stringify(o); if (k === labState.k) return; labState.k = k;
  const g = INS_C.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; (ART[o.ins] || ART.mat)(g, o.t || 0, o); INS_T.needsUpdate = true;
  const mg = MON_C.getContext('2d'); mg.textAlign = 'left'; mg.textBaseline = 'alphabetic'; monArt(mg, o); MON_T.needsUpdate = true;
  const sg = SW_C.getContext('2d'); sg.textAlign = 'left'; sg.textBaseline = 'alphabetic'; swArt(sg, o); SW_T.needsUpdate = true;
}

// === RUMAH UKI (Laptop Pertama Uki): RUANG TAMU di x = RX, TERAS di x = TX. Sisi kamera (+z) terbuka. ===
const RX = 1000, TX = 1200;
const RUANG = new THREE.Group(); RUANG.position.set(RX, 0, 0); world.add(RUANG);
const TERAS = new THREE.Group(); TERAS.position.set(TX, 0, 0); world.add(TERAS);
M.rWall = wall('#e6d6b4'); M.rWall2 = wall('#cdb48c'); M.rFloor = texM(tiles('#bfa782', 96), 1, 1); M.sofa = toon({ color: '#9a4a3a' }); M.sofaD = toon({ color: '#74342a' });
M.curtain = toon({ color: '#3d5f7a' }); M.rug = toon({ color: '#7a3b34' }); M.shade = new THREE.MeshBasicMaterial({ color: '#ffdca2' }); M.porch = texM(tiles('#cfc2aa', 80), 1, 1); M.facade = wall('#efe3c6', 5);
for (const G of [RUANG, TERAS]) { const g = add(new THREE.PlaneGeometry(500, 500), M.grass, 0, -0.07, 0, G, { cast: false }); g.rotation.x = -Math.PI / 2; }
{ // ----- RUANG TAMU: lebar 8 (x -4..4), belakang z = -3.2, sisi +z terbuka -----
  const R = RUANG, RH = 3.1, rw = (w, h, d, x, y, z, m = M.rWall) => add(tbox(w, h, d, 2), m, x, y, z, R);
  add(tbox(8, 0.1, 9.4, 1.2), M.rFloor, 0, -0.05, 1.5, R, { cast: false });
  rw(8, RH, 0.2, 0, RH / 2, -3.2); rw(0.2, RH, 9.4, 4, RH / 2, 1.5, M.rWall2);
  rw(0.2, 0.9, 9.4, -4, 0.45, 1.5); rw(0.2, RH - 2.4, 9.4, -4, 2.4 + (RH - 2.4) / 2, 1.5); rw(0.2, 1.5, 1.0, -4, 1.65, -2.7); rw(0.2, 1.5, 6.4, -4, 1.65, 3.0);
  add(tbox(8, 0.12, 9.4, 2), M.rWall, 0, RH + 0.06, 1.5, R);
  add(tbox(8, 0.8, 0.04, 1), M.rWall2, 0, 0.4, -3.08, R, { cast: false });
  { const w = add(new THREE.PlaneGeometry(2, 1.5), WIN.off, -3.93, 1.65, -1.2, R, { cast: false }); w.rotation.y = Math.PI / 2; }
  for (const z of [-2.35, -0.05]) add(tbox(0.12, 1.6, 0.4, 1), M.curtain, -3.85, 1.65, z, R);
  add(tbox(0.1, 0.06, 2.1, 1), M.woodD, -3.9, 2.45, -1.2, R); add(tbox(0.1, 0.06, 2.1, 1), M.woodD, -3.9, 0.9, -1.2, R);
  add(tbox(0.12, 2.1, 0.95, 1), M.door, 3.9, 1.05, -0.2, R); add(new THREE.SphereGeometry(0.05, 8, 6), M.metal, 3.82, 1.05, 0.18, R);
  { const ck = cv(256, 256, (g) => { g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#4a3a2c'; g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 56); g.moveTo(128, 128); g.lineTo(168, 150); g.stroke(); });
    add(new THREE.CircleGeometry(0.26, 24), toon({ map: ctex(ck) }), 1.5, 2.25, -3.06, R, { cast: false }); }
  { const fam = cv(480, 340, (g, w, h) => { g.fillStyle = '#e8d8b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfe0f0'; g.fillRect(0, 0, w, h * 0.55); g.fillStyle = '#9ec47a'; g.fillRect(0, h * 0.55, w, h * 0.45); g.lineWidth = 8; g.strokeStyle = '#2a2730';
      const fig = (x, hh, col, r) => { g.fillStyle = col; g.beginPath(); g.roundRect(x - r * 1.5, h - hh, r * 3, hh, r); g.fill(); g.stroke(); g.fillStyle = '#f2c9a4'; g.beginPath(); g.arc(x, h - hh - r * 0.5, r, 0, 7); g.fill(); g.stroke(); };
      fig(150, 170, '#3d5f8a', 40); fig(330, 160, '#b8566a', 38); fig(240, 110, '#e0b83a', 28); });
    add(tbox(1.5, 1.1, 0.06, 1), M.woodD, -0.6, 1.9, -3.07, R); add(new THREE.PlaneGeometry(1.34, 0.95), toon({ map: ctex(fam) }), -0.6, 1.9, -3.03, R, { cast: false }); }
  add(tbox(2.0, 1.7, 0.5, 1), M.wood, -2.2, 0.85, -2.85, R); add(tbox(1.8, 0.7, 0.04, 1), toon({ color: '#9ec8d8' }), -2.2, 1.1, -2.58, R, { cast: false });
  add(tbox(2.8, 0.45, 1.0, 1), M.sofa, 1.9, 0.23, -2.5, R); add(tbox(2.8, 0.75, 0.28, 1), M.sofaD, 1.9, 0.62, -2.98, R); for (const x of [0.62, 3.18]) add(tbox(0.26, 0.6, 1.0, 1), M.sofaD, x, 0.3, -2.5, R);
  { const rug = add(new THREE.CircleGeometry(1.7, 32), M.rug, 0.2, 0.01, 1.4, R, { cast: false }); rug.rotation.x = -Math.PI / 2; }
  add(tbox(1.4, 0.06, 0.8, 1), M.woodD, 0.2, 0.42, 1.4, R); for (const [x, z] of [[-0.4, 1.1], [0.8, 1.1], [-0.4, 1.7], [0.8, 1.7]]) add(tbox(0.06, 0.4, 0.06, 1), M.woodD, x, 0.2, z, R);
  const BOXC = toon({ color: '#f1efe8' }), LOGO = toon({ color: '#2a2c33' });
  const lbox = new THREE.Group(); lbox.position.set(0.2, 0.45, 1.4); R.add(lbox);
  add(tbox(0.46, 0.09, 0.32, 1), BOXC, 0, 0.045, 0, lbox); add(tbox(0.2, 0.012, 0.08, 1), LOGO, 0, 0.096, 0, lbox); add(tbox(0.04, 0.095, 0.325, 1), toon({ color: '#c33a3a' }), 0.12, 0.047, 0, lbox);
  const lopen = new THREE.Group(); lopen.position.set(0.2, 0.45, 1.4); R.add(lopen);
  add(tbox(0.4, 0.02, 0.28, 1), toon({ color: '#aeb4bd' }), 0, 0.01, 0.05, lopen);
  const scr = new THREE.Group(); scr.position.set(0, 0.02, -0.09); scr.rotation.x = -0.28; lopen.add(scr);
  add(tbox(0.4, 0.27, 0.015, 1), toon({ color: '#aeb4bd' }), 0, 0.135, 0, scr);
  { const sc = cv(256, 170, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#6ab8ff'); gr.addColorStop(1, '#3a62d8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(80, 60, 90, 30, 0.3, 0, 7); g.fill(); });
    const sm = add(new THREE.PlaneGeometry(0.37, 0.245), new THREE.MeshBasicMaterial({ map: ctex(sc) }), 0, 0.135, 0.009, scr, { cast: false }); sm.userData.ndSkip = false; }
  lbox.visible = lopen.visible = false;
  add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), M.metal, -3.2, 0.75, -2.5, R); add(new THREE.CylinderGeometry(0.13, 0.2, 0.34, 12, 1, true), M.shade, -3.2, 1.68, -2.5, R); add(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12), M.metal, -3.2, 0.02, -2.5, R);
  glow(-3.2, 1.65, -2.3, 2.2, '255,205,130', R); glow(1.5, 1.2, -2.9, 3.4, '255,190,110', R);
  RUANG.userData = { lbox, lopen, lampPos: new THREE.Vector3(RX - 3.2, 1.45, -2.2), lampPos2: new THREE.Vector3(RX + 0.2, 2.6, 1.8) };
}
{ // ----- TERAS: fasad z = -3, lantai teras (z -3..3, 0.14 tinggi), pagar z = 4.3, bekas parkir motor di x = +1.5 -----
  const T_ = TERAS, tw = (w, h, d, x, y, z, m = M.facade) => add(tbox(w, h, d, 2), m, x, y, z, T_);
  add(tbox(10, 0.14, 6.4, 1.2), M.porch, 0, -0.07, 0.2, T_, { cast: false });
  const pv = add(new THREE.PlaneGeometry(40, 30), M.court, 0, -0.06, 18, T_, { cast: false }); pv.rotation.x = -Math.PI / 2; uvScale(pv.geometry, 14, 11);
  tw(10, 3.2, 0.25, 0, 1.6, -3.1); add(tbox(10, 0.9, 0.06, 1), M.rWall2, 0, 0.45, -2.95, T_, { cast: false });
  add(tbox(10.6, 0.22, 3.4, 2), M.roofR, 0, 3.32, -1.4, T_); for (const x of [-4.6, 4.6]) add(tbox(0.2, 3.3, 0.2, 1), M.white, x, 1.65, 0.1, T_);
  add(tbox(1.05, 2.2, 0.1, 1), M.door, -1.4, 1.1, -2.93, T_); add(new THREE.SphereGeometry(0.05, 8, 6), M.metal, -1.05, 1.05, -2.86, T_);
  { const w = add(new THREE.PlaneGeometry(1.5, 1.2), WIN.warm, 1.7, 1.75, -2.94, T_, { cast: false }); add(tbox(1.7, 0.1, 0.1, 1), M.winG, 1.7, 1.12, -2.92, T_); add(tbox(1.7, 0.1, 0.1, 1), M.winG, 1.7, 2.38, -2.92, T_); }
  { const sg = cv(256, 128, (g, w, h) => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a4a32'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#4a3a2c'; g.font = '900 78px "Segoe UI"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('No. 17', w / 2, h / 2 + 4); });
    add(new THREE.PlaneGeometry(0.62, 0.31), toon({ map: ctex(sg) }), -2.7, 2.2, -2.93, T_, { cast: false }); }
  { const st = cv(512, 192, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,248,230,.5)'; g.fillRect(8, 8, w - 16, h - 16); const r = P.rng(12);
      g.fillStyle = 'rgba(30,26,24,.75)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(70 + i * 46 + r() * 10, 60 + r() * 70, 8 + r() * 14, 5 + r() * 9, r() * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(40,36,34,.7)'; g.lineWidth = 16; g.beginPath(); g.moveTo(40, 52); g.lineTo(w - 40, 52); g.moveTo(40, h - 52); g.lineTo(w - 40, h - 52); g.stroke(); });
    const sp = add(new THREE.PlaneGeometry(2.2, 0.83), toon({ map: ctex(st), transparent: true, depthWrite: false }), 1.5, 0.012, 1.6, T_, { cast: false }); sp.rotation.x = -Math.PI / 2; sp.userData.ndSkip = true; sp.renderOrder = 1; }
  add(tbox(0.06, 0.2, 0.06, 1), M.metal, 2.9, 1.6, -2.88, T_); add(tbox(0.2, 0.05, 0.05, 1), M.metal, 2.8, 1.7, -2.88, T_);
  add(tbox(10, 0.5, 0.2, 1), M.stone, 0, 0.25, 4.4, T_); for (const x of [-4.8, 4.8]) add(tbox(0.3, 1.1, 0.3, 1), M.stone, x, 0.55, 4.4, T_);
  add(tbox(1.6, 0.14, 0.14, 1), M.metal, 0, 0.7, 4.4, T_);
  for (const x of [-3.8, -3.1]) { add(new THREE.CylinderGeometry(0.24, 0.18, 0.4, 10), toon({ color: '#b5603a' }), x, 0.2, 0.2, T_); add(new THREE.SphereGeometry(0.3, 10, 8), M.leaf, x, 0.55, 0.2, T_); }
  add(tbox(0.5, 0.05, 0.5, 1), M.wood, -3.4, 0.45, 1.8, T_); for (const x of [-3.62, -3.18]) add(tbox(0.04, 0.43, 0.04, 1), M.woodD, x, 0.22, 1.8, T_); add(tbox(0.5, 0.05, 0.5, 1), M.wood, -2.6, 0.4, 1.8, T_);
  treeAt(T_, 5.5, 8, 1.3); treeAt(T_, -6.5, 9, 1.1, M.leaf2, M.leaf);
}
// === STUDIO (sisipan album/foto): meja kayu datar di x = STX; kanvas 768x1280 digambar story.js (worldAt().photo) ===
const STX = 800;
const STUDIO = new THREE.Group(); STUDIO.position.set(STX, 0, 0); world.add(STUDIO);
{ const d = add(new THREE.PlaneGeometry(4, 4), toon({ color: '#b98a58' }), 0, -0.002, 0, STUDIO, { cast: false }); d.rotation.x = -Math.PI / 2;
  for (let i = -7; i <= 7; i++) { const st = add(new THREE.PlaneGeometry(4, 0.01), toon({ color: '#8f6338' }), 0, 0.0, i * 0.27, STUDIO, { cast: false }); st.rotation.x = -Math.PI / 2; } }
const PHO_C = document.createElement('canvas'); PHO_C.width = 768; PHO_C.height = 1280; const PHO_T = ctex(PHO_C);
const PHO = add(new THREE.PlaneGeometry(0.36, 0.6), toon({ map: PHO_T }), 0, 0.004, 0, STUDIO, { cast: false }); PHO.rotation.x = -Math.PI / 2;
const phoState = { k: '' };
function photoUpdate(S) { const p = S.photo; if (!p || p.key === phoState.k) return; phoState.k = p.key;
  const g = PHO_C.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.globalAlpha = 1; g.clearRect(0, 0, 768, 1280); p.draw(g); PHO_T.needsUpdate = true; }

// ---------- bekal (prop datar bertekstur kanvas, untuk shot sisipan) ----------
const INK = '#2a2730';
const rrect = (g, x, y, w, h, r, fill, lw = 5, line = INK) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = line; g.stroke(); } };
const riceArt = (g, x, y, w, h, seed) => { rrect(g, x, y, w, h, 26, '#fbf8ef', 3, '#d8d2c4'); const r = P.rng(seed);
  for (let i = 0; i < 90; i++) { g.fillStyle = '#e9e3d2'; g.beginPath(); g.ellipse(x + 14 + r() * (w - 28), y + 14 + r() * (h - 28), 7, 3.5, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 16; i++) { g.fillStyle = '#2c2a2a'; g.beginPath(); g.arc(x + 20 + r() * (w - 40), y + 20 + r() * (h - 40), 2.6, 0, 7); g.fill(); } };
const eggArt = (g, cx, cy) => { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(cx - 30, cy, 52, 0, 7); g.arc(cx + 26, cy - 14, 50, 0, 7); g.arc(cx + 8, cy + 30, 46, 0, 7); g.fill();
  g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(cx, cy + 2, 34, 0, 7); g.fill(); g.strokeStyle = '#d88c00'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(cx - 10, cy - 10, 11, 7, 0, 0, 7); g.fill(); };
const sausageArt = (g, cx, cy, rot) => { g.save(); g.translate(cx, cy); g.rotate(rot); rrect(g, -50, -20, 100, 40, 20, '#e8573f', 4); g.strokeStyle = '#a8321f'; g.lineWidth = 3;
  for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 24 - 6, -14); g.lineTo(i * 24 + 6, 14); g.stroke(); } g.restore(); };
const brocArt = (g, cx, cy) => { g.fillStyle = '#9acb5e'; g.fillRect(cx - 9, cy, 18, 34); for (const [dx, dy, r] of [[-22, -6, 24], [20, -8, 24], [0, -26, 26]]) { g.fillStyle = '#3f9a43'; g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } };
const tomatoArt = (g, cx, cy) => { g.fillStyle = '#e33b2e'; g.beginPath(); g.arc(cx, cy, 28, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = '#3f9a43'; g.beginPath(); g.arc(cx, cy - 22, 9, 0, 7); g.fill(); };
const onigiriArt = (g, cx, cy, s, rot) => { g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.beginPath(); g.moveTo(0, -78); g.quadraticCurveTo(14, -76, 70, 34); g.quadraticCurveTo(70, 56, 46, 58); g.lineTo(-46, 58);
  g.quadraticCurveTo(-72, 56, -66, 30); g.quadraticCurveTo(-14, -76, 0, -78); g.closePath(); g.fillStyle = '#fdfbf4'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#1f3a2c'; g.fillRect(-30, 10, 60, 48); g.restore(); };
const tamagoArt = (g, x, y) => { for (let i = 0; i < 3; i++) { rrect(g, x + i * 74, y, 66, 70, 12, '#f6cf4f', 4); g.fillStyle = 'rgba(138,90,28,.65)'; g.beginPath(); g.ellipse(x + i * 74 + 40, y + 52, 16, 9, 0, 0, 7); g.fill(); } };
const boxOpen = (g, cx, cy, col, kind) => { const w = 680, h = 470, x = cx - w / 2, y = cy - h / 2;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx + 14, cy + h * 0.5, w * 0.56, h * 0.12, 0, 0, 7); g.fill();
  rrect(g, x, y, w, h, 50, col, 6); rrect(g, x + 24, y + 24, w - 48, h - 48, 32, '#fffdf8', 4);
  g.strokeStyle = '#d9d2c3'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + w / 2, y + 30); g.lineTo(x + w / 2, y + h - 30); g.stroke();
  if (kind === 'uki') { riceArt(g, x + 40, y + 40, w / 2 - 56, h - 80, 11); g.fillStyle = '#c2273a'; g.beginPath(); g.arc(x + w * 0.25, y + h * 0.5, 22, 0, 7); g.fill();
    eggArt(g, x + w * 0.72, y + h * 0.33); sausageArt(g, x + w * 0.66, y + h * 0.72, -0.3); sausageArt(g, x + w * 0.83, y + h * 0.68, 0.4); brocArt(g, x + w * 0.88, y + h * 0.36); }
  else { riceArt(g, x + 40, y + 40, w / 2 - 56, h - 80, 23); onigiriArt(g, x + w * 0.19, y + h * 0.52, 0.95, -0.12); onigiriArt(g, x + w * 0.36, y + h * 0.55, 0.82, 0.18);
    tamagoArt(g, x + w * 0.54, y + h * 0.2); tomatoArt(g, x + w * 0.62, y + h * 0.74); tomatoArt(g, x + w * 0.82, y + h * 0.72); } };
const boxClosed = (g, cx, cy, s, col) => { g.save(); g.translate(cx, cy); g.scale(s, s); const w = 500, h = 360;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(12, h * 0.52, w * 0.56, h * 0.13, 0, 0, 7); g.fill();
  rrect(g, -w / 2, -h / 2 + 30, w, h - 30, 40, col, 6); rrect(g, -w / 2 - 8, -h / 2, w + 16, 110, 40, col, 6);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(-w / 2 + 20, -h / 2 + 14, w * 0.5, 22, 11); g.fill(); rrect(g, -34, -h / 2 - 6, 68, h + 10, 10, '#ffd34d', 4); g.restore(); };
const wrappedArt = (g, cx, cy) => { const w = 600, h = 400, x = cx - w / 2, y = cy - h / 2 + 40;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx + 12, y + h + 6, w * 0.56, h * 0.13, 0, 0, 7); g.fill(); rrect(g, x, y, w, h, 60, '#f49ab8', 6);
  const r = P.rng(5); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(x + 40 + r() * (w - 80), y + 40 + r() * (h - 80), 12, 0, 7); g.fill(); }
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx, y + 20); g.quadraticCurveTo(cx + sx * 140, y - 120, cx + sx * 190, y - 40); g.quadraticCurveTo(cx + sx * 120, y + 10, cx, y + 40); g.closePath();
    g.fillStyle = '#f27ea6'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
  g.fillStyle = '#e8689a'; g.beginPath(); g.arc(cx, y + 24, 42, 0, 7); g.fill(); g.stroke(); };
const noteArt = (g, cx, cy, text) => { g.save(); g.translate(cx, cy); g.rotate(-0.1); rrect(g, -250, -90, 500, 180, 8, '#fff6d6', 4); g.fillStyle = '#3a3040'; g.font = '600 36px "Segoe Print", "Comic Sans MS"'; g.textAlign = 'center'; g.textBaseline = 'middle';
  text.split('\n').forEach((l, i, a) => g.fillText(l, 0, (i - (a.length - 1) / 2) * 54)); g.restore(); };
const PROP_ART = {
  bekal_uki: (g) => boxOpen(g, 512, 380, '#4f9fe0', 'uki'),
  bekal_dua: (g) => { boxClosed(g, 345, 380, 0.5, '#4f9fe0'); boxClosed(g, 680, 400, 0.5, '#6cc48a'); },
  bekal_riska: (g) => wrappedArt(g, 512, 360),
  bekal_riska_buka: (g) => { boxOpen(g, 512, 420, '#f49ab8', 'riska'); noteArt(g, 610, 112, 'Buat Uki.\nMaaf kalau keasinan :)'); },
};
const PROP_TEX = {}; for (const [k, fn] of Object.entries(PROP_ART)) PROP_TEX[k] = ctex(cv(1024, 768, (g) => fn(g)));
const propMesh = (pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, fog: true }));
  m.rotation.x = -Math.PI / 2; m.position.set(...pos); m.userData.nd = cardNd(PROP_TEX.bekal_uki); m.renderOrder = 3; scene.add(m); m.visible = false; return m; };
const PROP = { deskK: propMesh([DESK_K[0], DESK_K[1] + 0.004, DESK_K[2]]), gate: propMesh([GATE_BENCH[0], GATE_BENCH[1] + 0.004, GATE_BENCH[2]]) };
// meja K menghadap jendela: putar prop agar tulisan catatan terbaca dari arah kamera sisipan
PROP.deskK.rotation.z = Math.PI / 2;

// ---------- awan cumulus lukis + lens flare (mengikuti kamera, seperti langit) ----------
const cloudC = (seed) => cv(1024, 512, (g, w, h) => { const r = P.rng(seed); const blobs = [];
  for (let i = 0; i < 22; i++) { const x = w * (0.18 + r() * 0.64), base = h * 0.78, y = base - r() * h * 0.42 * Math.sin(Math.PI * (x / w)), rad = 50 + r() * 95; blobs.push([x, Math.min(y, base - rad * 0.4), rad]); }
  for (const [x, y, rad] of blobs) { const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.45, rad * 0.1, x, y, rad); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#f4f6ff'); gr.addColorStop(1, 'rgba(196,204,236,0.0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, h * 0.35, 0, h); sh.addColorStop(0, 'rgba(150,160,210,0)'); sh.addColorStop(1, 'rgba(150,160,210,0.55)'); g.fillStyle = sh; g.fillRect(0, 0, w, h); });
const CLOUDS = new THREE.Group(); scene.add(CLOUDS); const cloudMeshes = [];
[[-150, 9, 1.3, 1], [-115, 14, 1.0, 2], [-80, 7, 1.5, 3], [-40, 12, 1.1, 4], [-5, 8, 1.6, 5], [30, 15, 1.0, 6], [65, 9, 1.4, 7], [100, 13, 1.2, 8], [140, 6, 1.5, 9], [175, 11, 1.1, 10], [210, 16, 1.0, 11], [245, 8, 1.4, 12], [280, 12, 1.2, 13], [320, 7, 1.6, 14]]
  .forEach(([az, el, s, seed]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(360 * s, 180 * s), new THREE.MeshBasicMaterial({ map: ctex(cloudC(seed)), transparent: true, depthWrite: false, fog: false }));
    const a = rx(az), e = rx(el); m.position.set(Math.cos(e) * Math.cos(a) * 900, Math.sin(e) * 900, Math.cos(e) * Math.sin(a) * 900); m.userData.ndSkip = true; m.renderOrder = -1; CLOUDS.add(m); cloudMeshes.push(m); });
const FLARE = new THREE.Group(); scene.add(FLARE);
const flareGlow = (s, col, a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: a }));
  m.scale.setScalar(s); m.userData.ndSkip = true; m.renderOrder = 7; FLARE.add(m); return m; };
const FL = [flareGlow(260, '255,190,120', 0.55), flareGlow(90, '255,240,210', 0.9), flareGlow(40, '255,210,170', 0.35), flareGlow(26, '200,220,255', 0.3)];

function worldExtra(S, f, L) {
  RUANG.visible = S.set === 'ruang'; TERAS.visible = S.set === 'teras';
  if (RUANG.visible) { const u = RUANG.userData, lp = S.props?.laptop; u.lbox.visible = lp === 'box'; u.lopen.visible = lp === 'open';
    lampLights[0].position.copy(u.lampPos); lampLights[0].intensity = 7.5; lampLights[0].color.set('#ffc98a'); lampLights[0].distance = 14;
    lampLights[1].position.copy(u.lampPos2); lampLights[1].intensity = lp === 'open' ? 3.2 : 0; lampLights[1].color.set('#8fc4ff'); lampLights[1].distance = 7; }
  KELAS.visible = S.set === 'kelas'; HALAMAN.visible = S.set === 'halaman'; LAB.visible = S.set === 'lab'; if (S.set === 'lab') labUpdate(S); STUDIO.visible = S.set === 'studio'; if (S.set === 'studio') photoUpdate(S);
  for (const [k, m] of Object.entries(PROP)) { const art = S.props?.[k]; m.visible = !!art; if (art) { m.material.map = PROP_TEX[art]; m.userData.nd.uniforms.map.value = PROP_TEX[art]; m.material.needsUpdate = true; } }
  // bendera berkibar
  const pa = flagGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = flagBase[i * 3], y = flagBase[i * 3 + 1]; pa.setZ(i, Math.sin(x * 4.2 - f * 0.16 + y * 0.8) * 0.13 * (x / 1.5)); } pa.needsUpdate = true; flagGeo.computeVertexNormals();
  // awan & flare ikut kamera
  CLOUDS.position.copy(camera.position); const tint = new THREE.Color(L.cloud || '#ffffff');
  for (const m of cloudMeshes) { m.quaternion.copy(camera.quaternion); m.material.color.copy(tint); }
  FLARE.visible = !!L.flare;
  if (L.flare) { const az = rx(L.az), el = rx(L.el); const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const sunP = camera.position.clone().addScaledVector(d, 800); FL[0].position.copy(sunP); FL[1].position.copy(sunP);
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); const toC = camera.position.clone().addScaledVector(fwd, 800).sub(sunP);
    FL[2].position.copy(sunP).addScaledVector(toC, 0.55); FL[3].position.copy(sunP).addScaledVector(toC, 0.9);
    for (const m of FL) m.quaternion.copy(camera.quaternion); }
}

// ---------- cards ----------
const CW = 2400, CH = 4000, CM = 2.25; // kartu resolusi tinggi: close-up karakter anime tetap tajam // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    g.imageSmoothingQuality = 'high'; const p = new T.Pen(g); fn(p, g); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());
// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0; skyU.stars.value = L.stars || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}
function worldState(S, f, L) {
  lampLights.forEach((pl) => { pl.intensity = 0; });
  worldExtra(S, f, L);
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mat.blending = a.add ? THREE.AdditiveBlending : THREE.NormalBlending; c.mat.depthWrite = !a.add;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) { const gy = a.ground ?? DECK; if (a.y < gy + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, gy + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); } }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

// ---------- 2D explainer diagrams (screen space, 1080x1920) ----------
const INKC = '#241726';
const panelBox = (g, x0, y0, x1, y1, bg = '#fff8ec') => { g.fillStyle = bg; g.strokeStyle = INKC; g.lineWidth = 10; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 40); g.fill(); g.stroke(); };
const popIn = (g, k, cx, cy) => { g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); };
const chiliAt = (g, x, y, s, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = '#e0201a'; g.strokeStyle = INKC; g.lineWidth = 6; g.beginPath(); g.moveTo(-10, -40); g.bezierCurveTo(28, -36, 26, 20, -6, 52); g.bezierCurveTo(4, 14, -22, -10, -10, -40); g.fill(); g.stroke();
  g.fillStyle = '#3f9a3a'; g.beginPath(); g.ellipse(-8, -44, 14, 8, 0.2, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(4, -18, 4, 12, 0.3, 0, 7); g.fill(); g.restore(); };
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const rmp = (f, a, b) => Math.min(1, Math.max(0, (f - a) / (b - a)));
const eyeX = (g, x, y, r) => { g.strokeStyle = INKC; g.lineWidth = r * 0.45; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); };
const spiral = (g, x, y, r, ph) => { g.strokeStyle = INKC; g.lineWidth = r * 0.28; g.beginPath(); for (let a = 0; a < 12; a += 0.3) { const rr = r * a / 12; const px = x + Math.cos(a + ph) * rr, py = y + Math.sin(a + ph) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); };
/** caterpillar, head toward +x. o: t (frame), dead, dizzy, chew, grey */
const ulatAt = (g, x, y, s, rot, o = {}) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, o.dead ? -s : s);
  const t = o.t || 0, n = 7, by = (i) => o.dead ? 0 : -Math.abs(Math.sin(t * 0.25 + i * 0.9)) * 10;
  const c1 = o.grey ? '#a8a890' : '#8fd14f', c2 = o.grey ? '#8f8f78' : '#6cbf38';
  g.strokeStyle = INKC; g.lineCap = 'round';
  for (let i = n - 1; i >= 0; i--) { const px = -i * 30, py = by(i); g.lineWidth = 6; g.beginPath(); g.moveTo(px - 6, py + 20); g.lineTo(px - 10, py + 36); g.moveTo(px + 6, py + 20); g.lineTo(px + 8, py + 36); g.stroke(); }
  for (let i = n - 1; i >= 0; i--) { const px = -i * 30, py = by(i), r = i === 0 ? 32 : 26 - i * 0.6;
    g.fillStyle = i % 2 ? c1 : c2; g.lineWidth = 7; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.stroke();
    if (i > 0) { g.fillStyle = o.grey ? '#c8c8b0' : '#f2d24a'; g.beginPath(); g.arc(px - 2, py - 10, 5, 0, 7); g.fill(); } }
  const hy = by(0);
  g.lineWidth = 6; g.beginPath(); g.moveTo(4, hy - 28); g.lineTo(-4, hy - 58); g.moveTo(18, hy - 26); g.lineTo(24, hy - 56); g.stroke();
  g.fillStyle = INKC; g.beginPath(); g.arc(-4, hy - 60, 6, 0, 7); g.arc(24, hy - 58, 6, 0, 7); g.fill();
  if (o.dead) { eyeX(g, 2, hy - 6, 8); eyeX(g, 20, hy - 6, 8); }
  else if (o.dizzy) { spiral(g, 2, hy - 6, 10, t * 0.5); spiral(g, 20, hy - 6, 10, t * 0.5 + 2); }
  else { for (const ex of [2, 20]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, hy - 6, 10, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); g.fillStyle = INKC; g.beginPath(); g.arc(ex + 3, hy - 5, 5, 0, 7); g.fill(); } }
  g.lineWidth = 5; g.beginPath(); if (o.chew && (t >> 2) % 2) g.arc(24, hy + 12, 7, 0, 7); else { g.moveTo(16, hy + 14); g.lineTo(30, hy + 12); } g.stroke();
  g.restore();
};
const leafShape = (g) => { g.beginPath(); g.moveTo(-400, 0); g.bezierCurveTo(-200, -240, 200, -240, 400, 0); g.bezierCurveTo(200, 240, -200, 240, -400, 0); g.closePath(); };
const slash = (g, x, y, r) => { g.strokeStyle = '#e0201a'; g.lineWidth = r * 0.16; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x + r * 0.7, y + r * 0.7); g.stroke(); };
const txt = (g, s_, x, y, fs, col = INKC, al = 'center') => { g.font = `900 ${fs}px "Segoe UI", Arial`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s_, x, y); };
const DRAW = {
  // nicotine hits the caterpillar: chew -> drops -> nerve zaps (dizzy) -> stops eating -> dies & falls
  ulat: (g, { t = 0, k = 1, f = 0 }) => {
    g.save(); popIn(g, k, 540, 880); panelBox(g, 90, 440, 990, 1320, '#eef8e4');
    g.save(); g.beginPath(); g.roundRect(95, 445, 890, 870, 36); g.clip();
    const bite = Math.min(1, rmp(f, 776, 1010));
    g.save(); g.translate(540, 900); g.rotate(-0.18);
    leafShape(g); g.fillStyle = '#5fb043'; g.fill(); g.lineWidth = 10; g.strokeStyle = INKC; g.stroke();
    g.strokeStyle = '#3f8a2c'; g.lineWidth = 8; g.beginPath(); g.moveTo(-380, 0); g.lineTo(380, 0); for (let i = -3; i <= 3; i++) { g.moveTo(i * 90, 0); g.lineTo(i * 90 + 70, -120); g.moveTo(i * 90, 0); g.lineTo(i * 90 + 70, 120); } g.stroke();
    g.fillStyle = '#eef8e4'; for (let i = 0; i < 1 + bite * 5; i++) { g.beginPath(); g.arc(150 - i * 46, -178 + Math.abs(i - 2) * 6, 34, 0, 7); g.fill(); }
    g.restore();
    const dead = f >= 1050, dizzy = f >= 905 && !dead, fall = ease(rmp(f, 1050, 1068));
    const shake = dizzy ? Math.sin(t * 2.2) * 8 : 0;
    ulatAt(g, 560 + shake, 760 + fall * 420, 1.25, -0.18 + fall * 0.4, { t, chew: f < 1005, dizzy, dead });
    if (f >= 790 && f < 960) for (let i = 0; i < 6; i++) { const ph = ((t * 0.035) + i / 6) % 1; const x = 380 + i * 70, y = 470 + ph * 330;
      g.fillStyle = '#9a5a1e'; g.strokeStyle = INKC; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 26); g.bezierCurveTo(x + 18, y, x + 14, y + 16, x, y + 16); g.bezierCurveTo(x - 14, y + 16, x - 18, y, x, y - 26); g.fill(); g.stroke(); }
    if (dizzy) for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.15, r = 150 + 15 * Math.sin(t * 0.7 + i); const x = 500 + Math.cos(a) * r, y = 740 + Math.sin(a) * r * 0.75;
      g.strokeStyle = '#ffd21a'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y - 22); g.lineTo(x - 4, y - 34); g.lineTo(x + 16, y - 60); g.stroke(); g.strokeStyle = INKC; g.lineWidth = 3; g.stroke(); }
    g.restore(); g.restore();
  },
  // 10 caterpillars, 8 die; big counter
  persen: (g, { t = 0, k = 1, f = 0 }) => {
    g.save(); popIn(g, k, 540, 880); panelBox(g, 90, 440, 990, 1320);
    const r = rmp(f, 1238, 1300), N = Math.round(80 * r), nd = Math.round(8 * r);
    txt(g, `${N}%`, 540, 610, 190, N >= 80 ? '#c0302a' : INKC);
    txt(g, 'ULAT MATI', 540, 745, 64);
    for (let i = 0; i < 10; i++) { const row = i < 5 ? 0 : 1, col = i % 5, dead = i < nd;
      ulatAt(g, 220 + col * 160, 900 + row * 190 + (dead ? 20 : 0), 0.62, 0, { t: t + i * 7, dead, grey: dead }); }
    txt(g, 'Uji lab ekstrak limbah tembakau', 540, 1238, 38, '#5a4a5a');
    txt(g, 'Universitas Brawijaya, 2019', 540, 1284, 38, '#5a4a5a');
    g.restore();
  },
  // natural predators die too
  predator: (g, { t = 0, k = 1, f = 0 }) => {
    g.save(); popIn(g, k, 540, 880); panelBox(g, 90, 440, 990, 1320, '#fbf3e4');
    const dead = f >= 1838, dk = ease(rmp(f, 1838, 1850));
    // ladybug
    g.save(); g.translate(320, 860 + Math.sin(t * 0.3) * (dead ? 0 : 8)); g.rotate(dk * Math.PI);
    g.strokeStyle = INKC; g.lineWidth = 8; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sd * 60, -20 + i * 40); g.lineTo(sd * 120, -10 + i * 50); g.stroke(); }
    g.fillStyle = '#241726'; g.beginPath(); g.arc(0, -110, 52, 0, 7); g.fill();
    g.fillStyle = dead ? '#a87a6a' : '#e0301f'; g.beginPath(); g.arc(0, 0, 115, 0, 7); g.fill(); g.lineWidth = 10; g.stroke();
    g.beginPath(); g.moveTo(0, -115); g.lineTo(0, 115); g.stroke(); g.fillStyle = '#241726'; for (const [x, y] of [[-55, -30], [55, -30], [-45, 50], [45, 50], [-25, 0], [25, 0]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); }
    g.restore();
    if (dead) { eyeX(g, 300, 980, 10); eyeX(g, 340, 980, 10); } else { g.fillStyle = '#fff'; for (const x of [300, 340]) { g.beginPath(); g.arc(x, 740 + Math.sin(t * 0.3) * 8, 11, 0, 7); g.fill(); } }
    // spider
    g.save(); g.translate(760, 860 + Math.cos(t * 0.3) * (dead ? 0 : 8)); g.rotate(-dk * Math.PI);
    g.strokeStyle = INKC; g.lineWidth = 9; for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6, w = dead ? 0 : Math.sin(t * 0.5 + i) * 0.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(sd * 95 * Math.cos(a + w), -40 + 95 * Math.sin(a + w)); g.lineTo(sd * 150 * Math.cos(a + w), 40 + 110 * Math.sin(a + w)); g.stroke(); }
    g.fillStyle = dead ? '#6a6070' : '#3a2c3a'; g.beginPath(); g.ellipse(0, 40, 70, 80, 0, 0, 7); g.fill(); g.lineWidth = 8; g.stroke();
    g.beginPath(); g.arc(0, -50, 46, 0, 7); g.fill(); g.stroke();
    g.restore();
    if (dead) { eyeX(g, 742, 950, 9); eyeX(g, 778, 950, 9); } else { g.fillStyle = '#fff'; for (const x of [742, 778]) { g.beginPath(); g.arc(x, 800 + Math.cos(t * 0.3) * 8, 10, 0, 7); g.fill(); } }
    txt(g, 'KEPIK', 320, 1170, 62); txt(g, 'LABA-LABA', 760, 1170, 62);
    if (dead) txt(g, 'IKUT MATI', 540, 1260, 70, '#c0302a');
    g.restore();
  },
  // don't use cigarette butts: heavy metals
  puntung: (g, { t = 0, k = 1, f = 0 }) => {
    g.save(); popIn(g, k, 540, 880); panelBox(g, 90, 440, 990, 1320);
    g.save(); g.translate(540, 800); g.rotate(-0.35);
    g.fillStyle = '#f4f1e8'; g.strokeStyle = INKC; g.lineWidth = 10; g.beginPath(); g.roundRect(-40, -60, 250, 120, 14); g.fill(); g.stroke();
    g.fillStyle = '#7a7470'; g.beginPath(); g.roundRect(170, -60, 50, 120, 14); g.fill(); g.stroke();
    g.fillStyle = '#e09a3a'; g.beginPath(); g.roundRect(-250, -60, 220, 120, 14); g.fill(); g.stroke();
    g.fillStyle = '#c47a28'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(-230 + (i % 7) * 30, -30 + (i / 7 | 0) * 50, 6, 0, 7); g.fill(); }
    g.restore();
    slash(g, 540, 800, 300);
    if (f >= 2188) ['Pb', 'As', 'Cd'].forEach((m, i) => { const kk = Math.min(1, Math.max(0, (f - 2188 - i * 5) / 8)); if (kk <= 0) return;
      const x = 280 + i * 240, y = 1190; g.save(); g.translate(x, y); g.scale(kk, kk); g.fillStyle = '#5a5a6a'; g.strokeStyle = INKC; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); g.stroke(); txt(g, m, 0, 4, 64, '#ffffff'); g.restore(); });
    g.restore();
  },
  // don't spray tomato / chili (tobacco mosaic virus)
  tomcab: (g, { t = 0, k = 1, f = 0 }) => {
    g.save(); popIn(g, k, 540, 880); panelBox(g, 90, 440, 990, 1320);
    g.save(); g.translate(330, 860); g.fillStyle = '#e0301f'; g.strokeStyle = INKC; g.lineWidth = 10; g.beginPath(); g.ellipse(0, 0, 150, 130, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#3f9a3a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 22 : 70; g.lineTo(Math.cos(a) * r, -118 + Math.sin(a) * r * 0.5); } g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-60, -40, 26, 40, 0.5, 0, 7); g.fill(); g.restore();
    chiliAt(g, 760, 860, 3.6, 0.5);
    slash(g, 330, 860, 200); slash(g, 760, 860, 200);
    txt(g, 'TOMAT', 330, 1170, 64); txt(g, 'CABAI', 760, 1170, 64);
    txt(g, 'Bisa menularkan virus mosaik', 540, 1262, 40, '#5a4a5a');
    g.restore();
  },
};


// ---------- caption karaoke (gaya skill 4.8a, diperkecil, di bawah), fade, kartu penutup ----------
Object.assign(DRAW, {
  caption: (g, a) => { // a: {words:[...], cur, col, vo, y}
    const FS = 44, PADX = 22, PADY = 12, GAP = 12, LH = FS + 2 * PADY + 10, MAXW = 0.86 * W;
    g.font = `${a.vo ? 'italic ' : ''}800 ${FS}px "Segoe UI", Arial`; g.textBaseline = 'middle';
    const sp = g.measureText(' ').width, ws = a.words.map((w) => g.measureText(w).width);
    const lines = [[]]; let lw = 0;
    a.words.forEach((w, i) => { const add = (lines[lines.length - 1].length ? sp : 0) + ws[i]; if (lw + add > MAXW - 2 * PADX && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(i); lw += (lines[lines.length - 1].length > 1 ? sp : 0) + ws[i]; });
    const y0 = a.y * H - (lines.length - 1) * LH;
    lines.forEach((ln, li) => { const tw = ln.reduce((t, i, k) => t + ws[i] + (k ? sp : 0), 0); const x0 = W / 2 - tw / 2, cy = y0 + li * LH;
      g.fillStyle = 'rgba(12,13,24,0.66)'; g.beginPath(); g.roundRect(x0 - PADX, cy - FS / 2 - PADY, tw + 2 * PADX, FS + 2 * PADY, 18); g.fill();
      let x = x0; for (const i of ln) { if (i === a.cur) { g.fillStyle = a.col; g.beginPath(); g.roundRect(x - 8, cy - FS / 2 - 4, ws[i] + 16, FS + 8, 12); g.fill(); g.fillStyle = '#14121c'; }
        else g.fillStyle = i < a.cur ? '#ffffff' : 'rgba(255,255,255,0.45)';
        g.fillText(a.words[i], x, cy + 2); x += ws[i] + sp; } });
  },
  fade: (g, a) => { g.fillStyle = `rgba(0,0,0,${a.a})`; g.fillRect(0, 0, W, H); },
  endcard: (g, a) => { g.fillStyle = `rgba(8,6,16,${0.72 * a.a})`; g.fillRect(0, 0, W, H); g.globalAlpha = a.t; g.fillStyle = '#fff'; g.font = '800 64px "Segoe UI", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    a.text.split('\n').forEach((l, i, arr) => g.fillText(l, W / 2, H * 0.44 + (i - (arr.length - 1) / 2) * 92)); g.globalAlpha = 1; g.textAlign = 'left'; },
});


Object.assign(DRAW, {
  callout: (g, a) => { // a: {lines, k (0..1 pop), y}
    const FS = 54, PX = 30, PY = 16, LH = FS + 18; g.font = `900 ${FS}px "Segoe UI", Arial`; g.textBaseline = 'middle'; g.textAlign = 'center';
    const tw = Math.max(...a.lines.map((l, i) => { g.font = `${i ? 800 : 900} ${i ? FS - 10 : FS}px "Segoe UI", Arial`; return g.measureText(l).width; }));
    const bw = Math.min(tw + 2 * PX, 0.9 * W), bh = a.lines.length * LH + 2 * PY - 18, cx = W / 2, cy = a.y * H;
    const sc = Math.min(1, (0.9 * W) / (tw + 2 * PX)) * (0.6 + 0.4 * a.k + 0.08 * Math.sin(Math.PI * a.k));
    g.save(); g.globalAlpha = Math.min(1, a.k * 1.6); g.translate(cx, cy); g.scale(sc, sc); g.rotate(-0.02);
    g.fillStyle = 'rgba(20,16,30,.35)'; g.beginPath(); g.roundRect(-bw / 2 / sc * sc + 8, -bh / 2 + 10, bw, bh, 26); g.fill();
    g.fillStyle = '#ffd84a'; g.strokeStyle = '#1d1a2a'; g.lineWidth = 7; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 26); g.fill(); g.stroke();
    a.lines.forEach((l, i) => { g.font = `${i ? 800 : 900} ${i ? FS - 10 : FS}px "Segoe UI", Arial`; g.fillStyle = '#1d1a2a'; g.fillText(l, 0, -bh / 2 + PY + LH / 2 - 6 + i * LH); });
    g.restore(); g.textAlign = 'left'; },
  chart: (g, a) => { // kartu penutup: urutan T568B (layak disimpan)
    g.fillStyle = `rgba(10,12,24,${0.8 * a.a})`; g.fillRect(0, 0, W, H); if (a.a < 0.05) return;
    const WC = [['#f6f3ea', '#f08a24'], ['#f08a24'], ['#f6f3ea', '#2fa84f'], ['#2f6fd6'], ['#f6f3ea', '#2f6fd6'], ['#2fa84f'], ['#f6f3ea', '#7a4a26'], ['#7a4a26']];
    const NM = ['Putih oranye', 'Oranye', 'Putih ijo', 'Biru', 'Putih biru', 'Ijo', 'Putih coklat', 'Coklat'];
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.globalAlpha = a.a; g.fillStyle = '#ffd84a'; g.font = '900 76px "Segoe UI", Arial'; g.fillText('URUTAN B (T568B)', W / 2, 330);
    for (let i = 0; i < 8; i++) { const k = Math.min(1, Math.max(0, (a.t * 8 - i) / 1.2)); if (k <= 0) continue; const y = 450 + i * 104, x0 = 190;
      g.globalAlpha = a.a * k; g.save(); g.translate((1 - k) * 60, 0);
      g.fillStyle = WC[i][0]; g.beginPath(); g.roundRect(x0, y - 30, 200, 60, 30); g.fill(); g.save(); g.clip(); if (WC[i][1]) { g.fillStyle = WC[i][1]; for (let x = x0 - 40; x < x0 + 220; x += 50) { g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 24, y - 30); g.lineTo(x + 46, y - 30); g.lineTo(x + 22, y + 30); g.fill(); } } g.restore();
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.roundRect(x0, y - 30, 200, 60, 30); g.stroke();
      g.fillStyle = '#ffffff'; g.font = '900 54px "Segoe UI", Arial'; g.textAlign = 'right'; g.fillText(String(i + 1), x0 - 30, y + 2); g.textAlign = 'left'; g.fillText(NM[i], x0 + 236, y + 2); g.restore(); }
    g.globalAlpha = a.a * Math.min(1, Math.max(0, a.t * 2 - 1)); g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = '800 54px "Segoe UI", Arial'; g.fillText('Simpan buat praktik!', W / 2, 1330);
    g.fillStyle = '#ffd84a'; g.font = '800 50px "Segoe UI", Arial'; g.fillText('Lo pernah salah urutan?', W / 2, 1410); g.globalAlpha = 1; g.textAlign = 'left'; },
});
Object.assign(DRAW, {
  // POV kamera: bingkai viewfinder + telapak tangan menutup lensa. a: {k (0..1 tangan naik), t (detik)}
  lensa: (g, a) => {
    const k = a.k, wob = Math.sin(a.t * 9) * 6;
    const cx = 600 + wob, cy = 2050 - 1020 * k, sk = '#f2b88c', sd = '#d98f64', ol = '#34202c';
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const finger = (x, ang, len, w) => { g.save(); g.translate(cx + x, cy - 260); g.rotate(ang); g.beginPath(); g.roundRect(-w / 2, -len, w, len + 120, w / 2); g.fillStyle = sk; g.fill(); g.lineWidth = 9; g.strokeStyle = ol; g.stroke();
      g.strokeStyle = sd; g.lineWidth = 6; g.beginPath(); g.moveTo(-w * 0.22, -len * 0.55); g.lineTo(w * 0.22, -len * 0.55); g.stroke(); g.restore(); };
    finger(-250, -0.2, 430, 150); finger(-90, -0.07, 520, 160); finger(80, 0.05, 490, 160); finger(235, 0.17, 400, 145);
    g.save(); g.translate(cx - 360, cy + 40); g.rotate(-0.95); g.beginPath(); g.roundRect(-70, -330, 140, 450, 70); g.fillStyle = sk; g.fill(); g.lineWidth = 9; g.strokeStyle = ol; g.stroke(); g.restore();
    g.beginPath(); g.ellipse(cx, cy + 60, 340, 360, 0, 0, 7); g.fillStyle = sk; g.fill(); g.lineWidth = 9; g.strokeStyle = ol; g.stroke();
    g.strokeStyle = sd; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 190, cy + 20); g.quadraticCurveTo(cx - 20, cy + 140, cx + 180, cy + 10); g.moveTo(cx - 120, cy - 70); g.quadraticCurveTo(cx - 30, cy + 40, cx + 40, cy + 10); g.stroke();
    g.restore();
    // viewfinder
    g.save(); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 8; g.lineCap = 'square';
    for (const [x, y, dx, dy] of [[70, 150, 1, 1], [W - 70, 150, -1, 1], [70, H - 240, 1, -1], [W - 70, H - 240, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 90); g.lineTo(x, y); g.lineTo(x + dx * 90, y); g.stroke(); }
    g.strokeStyle = 'rgba(120,255,150,.9)'; g.lineWidth = 6; g.strokeRect(W / 2 - 110, 560, 220, 170);
    g.fillStyle = (Math.floor(a.t * 2) % 2) ? '#ff3b3b' : 'rgba(255,59,59,.25)'; g.beginPath(); g.arc(110, 215, 18, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.font = '800 40px "Segoe UI", Arial'; g.textBaseline = 'middle'; g.fillText('REC', 145, 217);
    g.restore(); },
  count: (g, a) => { // hitung mundur foto: {n, k}
    g.save(); g.globalAlpha = Math.min(1, a.k * 2); const cy = H * 0.3, r = 150 * (1.25 - 0.25 * a.k);
    g.fillStyle = 'rgba(20,16,30,.55)'; g.beginPath(); g.arc(W / 2, cy, r, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 190px "Segoe UI", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(a.n), W / 2, cy + 8); g.restore(); },
  flashw: (g, a) => { g.fillStyle = `rgba(255,255,255,${a.a})`; g.fillRect(0, 0, W, H); },
});
const ovC = document.createElement('canvas'); ovC.width = W; ovC.height = H; const ovG = ovC.getContext('2d');
const ovT = new THREE.CanvasTexture(ovC); ovT.colorSpace = THREE.SRGBColorSpace; let ovKey = '';
const ovScene = fs(new THREE.MeshBasicMaterial({ map: ovT, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); W_.fx = C.look[0]; W_.fz = C.look[2]; worldState(W_, f, L);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const g of glows) { g.quaternion.copy(camera.quaternion); if (g.parent !== world && g.parent) { g.parent.updateMatrixWorld(); const q = new THREE.Quaternion(); g.parent.getWorldQuaternion(q); g.quaternion.premultiply(q.invert()); } }
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  // 2D overlay labels
  const ov = location.hash === '#noov' ? [] : overlayAt(f), ok = JSON.stringify(ov); // #noov: frame bersih untuk thumbnail
  if (ok !== ovKey) { ovKey = ok; ovG.setTransform(1, 0, 0, 1, 0, 0); ovG.clearRect(0, 0, W, H);
    for (const o of ov) { if (o.draw) { ovG.setTransform(1, 0, 0, 1, 0, 0); DRAW[o.draw](ovG, o.args || {}); continue; } const fsz = o.opts.fs || 64; ovG.font = `900 ${fsz}px "Segoe UI", Arial`; const tw = Math.max(...o.lines.map((l) => ovG.measureText(l).width)) + 2 * (o.opts.pad || 26) + 10; const sc = Math.min(o.s, (o.maxW || 0.88) * W / tw); const cx = Math.min(Math.max(o.x * W, tw * sc / 2 + 0.04 * W), W - tw * sc / 2 - 0.04 * W); ovG.setTransform(sc, 0, 0, sc, cx - 300 * sc, o.y * H - 500 * sc); T.fxText(new T.Pen(ovG), o.lines, o.opts); }
    ovG.setTransform(1, 0, 0, 1, 0, 0); ovT.needsUpdate = true; }
  if (ov.length) { renderer.autoClear = false; renderer.render(ovScene, fsCam); renderer.autoClear = true; }
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;