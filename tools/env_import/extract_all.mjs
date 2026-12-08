import http from 'http';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const ROOT = path.resolve('c:/wamp64/www/animasi2d');
const OUT_DIR = path.join(ROOT, 'master-assets/environments');
const OUT_2D = path.join(OUT_DIR, 'backgrounds-2d');
const OUT_3D = path.join(OUT_DIR, 'models-3d');
const GLTF_EXPORTER_PATH = path.join(ROOT, 'frontend/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
const PLAYWRIGHT_PATH = 'c:/Users/Exist Code/Documents/AsepRokok/node_modules/playwright/index.mjs';

const { chromium } = await import(pathToFileURL(PLAYWRIGHT_PATH).href);

fs.mkdirSync(OUT_2D, { recursive: true });
fs.mkdirSync(OUT_3D, { recursive: true });

const CATEGORIES = [
  { slug: 'bg_school', name: 'Lokasi: Sekolah', kind: 'background', z_order: 0, sort: 1 },
  { slug: 'bg_home', name: 'Lokasi: Rumah', kind: 'background', z_order: 0, sort: 2 },
  { slug: 'bg_outdoor', name: 'Lokasi: Luar ruangan', kind: 'background', z_order: 0, sort: 3 },
  { slug: 'bg_village', name: 'Lokasi: Desa & Kebun', kind: 'background', z_order: 0, sort: 4 },
  { slug: 'bg_warung', name: 'Lokasi: Warung & Kuliner', kind: 'background', z_order: 0, sort: 5 },
  { slug: 'bg_city', name: 'Lokasi: Kota & Malam', kind: 'background', z_order: 0, sort: 6 },
  { slug: 'bg_history', name: 'Lokasi: Sejarah & Fantasi', kind: 'background', z_order: 0, sort: 7 },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

function patchMainJs(code, w, h, projectKey) {
  let out = code;
  // Override canvas/render dimensions
  out = out.replace(/^const W = \d+, H = \d+;/m, `const W = ${w}, H = ${h};`);
  // Remove actors / fx from 3D stage and suppress 2D overlays & heavy DoF blur
  out = out.replace(
    /drawActors\(\[\.\.\.actorsAt\([^)]*\),\s*\.\.\.fxAt\([^)]*\)\],\s*camera\);/,
    'drawActors([], camera);'
  );
  out = out.replace(/dofU\.cinf\.value\s*=\s*D\.cinf\s*;/g, 'dofU.cinf.value = 0;');
  out = out.replace(/if\s*\(ov\.length\)/g, 'if (false && ov.length)');
  // Expose internals for GLB export & lighting control
  out += `
window.__EXPORT_CTX__ = {
  THREE,
  scene,
  world: typeof world !== 'undefined' ? world : scene,
  camera,
  renderer,
  shotAt: typeof shotAt !== 'undefined' ? shotAt : null,
  lightFor: typeof lightFor !== 'undefined' ? lightFor : null,
  applyLight: typeof applyLight !== 'undefined' ? applyLight : null,
  worldAt: typeof worldAt !== 'undefined' ? worldAt : null,
  worldState: typeof worldState !== 'undefined' ? worldState : null,
  sky: typeof sky !== 'undefined' ? sky : null,
  projectKey: ${JSON.stringify(projectKey)},
};
`;
  return out;
}

function startStaticServer(webDir, { w = 1280, h = 720, projectKey = '', customRoutes = {} } = {}) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (customRoutes[reqPath]) {
        const r = customRoutes[reqPath];
        res.writeHead(200, { 'Content-Type': r.type || 'text/html; charset=utf-8' });
        res.end(r.body);
        return;
      }
      if (reqPath === '/__gltf_exporter.js') {
        let code = fs.readFileSync(GLTF_EXPORTER_PATH, 'utf8');
        code = code.replace(/from 'three';/g, "from './lib/three.module.js';");
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
        res.end(code);
        return;
      }
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const full = path.join(webDir, rel);
      if (!full.startsWith(path.resolve(webDir)) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full).toLowerCase();
      if (rel === 'main.js') {
        const patched = patchMainJs(fs.readFileSync(full, 'utf8'), w, h, projectKey);
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
        res.end(patched);
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      resolve({ srv, port: srv.address().port });
    });
  });
}

async function launchBrowser() {
  return chromium.launch({
    args: [
      '--use-angle=d3d11',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
    ],
  });
}

// Helper injected into Playwright page to extract a clean GLB of a specific world zone
const PAGE_GLB_EXPORTER = `
window.exportZoneGlb = async function exportZoneGlb(opts) {
  const ctx = window.__EXPORT_CTX__;
  const THREE = ctx.THREE;
  const { GLTFExporter } = await import('/__gltf_exporter.js');
  if (opts.frame !== undefined && window.renderFrame) {
    window.renderFrame(opts.frame);
  }

  const center = new THREE.Vector3(...(opts.center || [0, 0, 0]));
  const maxRadius = opts.maxRadius || 36;
  const maxPlaneSize = opts.maxPlaneSize || 42;
  const minY = opts.minY ?? -50;
  const maxY = opts.maxY ?? 50;

  const exportGroup = new THREE.Group();
  exportGroup.name = opts.name || 'Environment';
  const matCache = new Map();

  function toStdMat(srcMat) {
    if (!srcMat) return new THREE.MeshStandardMaterial({ color: '#cccccc', roughness: 0.85, metalness: 0.02 });
    if (Array.isArray(srcMat)) return srcMat.map(toStdMat);
    if (matCache.has(srcMat)) return matCache.get(srcMat);
    // Skip additive glow billboards or shader materials without color/map
    if (srcMat.blending === THREE.AdditiveBlending) return null;
    let color = srcMat.color ? srcMat.color.clone() : new THREE.Color('#ffffff');
    let map = srcMat.map || null;
    let transparent = !!srcMat.transparent;
    let opacity = srcMat.opacity ?? 1;
    if (srcMat.isShaderMaterial) {
      if (srcMat.uniforms?.deep?.value) {
        color = srcMat.uniforms.deep.value.clone();
        transparent = true;
        opacity = 0.82;
      } else {
        color = new THREE.Color('#5b8fa8');
      }
    }
    const std = new THREE.MeshStandardMaterial({
      color,
      map,
      transparent,
      opacity,
      alphaTest: srcMat.alphaTest || 0,
      side: srcMat.side ?? THREE.FrontSide,
      roughness: 0.85,
      metalness: 0.03,
    });
    matCache.set(srcMat, std);
    return std;
  }

  function isExcludedByFilter(obj) {
    if (obj === ctx.sky || obj.userData?.sky) return true;
    if (obj.userData?.ndSkip && (!obj.material || obj.material.blending === THREE.AdditiveBlending)) return true;
    return false;
  }

  ctx.scene.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  const box = new THREE.Box3();
  const sz = new THREE.Vector3();

  // Traverse world (or studio/scene) meshes
  const roots = opts.includeStudio ? [ctx.scene] : [ctx.world];
  for (const root of roots) {
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.visible) return;
      if (isExcludedByFilter(obj)) return;
      // Check ancestor visibility
      let p = obj.parent;
      while (p) { if (!p.visible) return; p = p.parent; }
      if (opts.onlyStudio && obj.matrixWorld.elements[13] > -100) return;
      if (!opts.onlyStudio && opts.skipYBelow !== undefined && obj.matrixWorld.elements[13] < opts.skipYBelow) return;

      box.setFromObject(obj);
      box.getCenter(wp);
      box.getSize(sz);

      if (wp.y < minY || wp.y > maxY) return;

      const dx = wp.x - center.x;
      const dz = wp.z - center.z;
      const horizDist = Math.hypot(dx, dz);

      // Large ground planes: keep only if close in Y and clamp to clean 36x36 patch
      const isHugeGround = (sz.x > maxPlaneSize || sz.z > maxPlaneSize) && sz.y < 1.0;
      if (!isHugeGround && horizDist > maxRadius) return;
      if (isHugeGround && Math.abs(wp.y - center.y) > 8) return;

      const stdMat = toStdMat(obj.material);
      if (!stdMat || (Array.isArray(stdMat) && stdMat.some(m => !m))) return;

      let geo = obj.geometry;
      if (isHugeGround) {
        geo = new THREE.PlaneGeometry(36, 36);
        const clone = new THREE.Mesh(geo, stdMat);
        clone.position.set(0, wp.y - center.y, 0);
        clone.rotation.x = -Math.PI / 2;
        exportGroup.add(clone);
        return;
      }

      const clone = new THREE.Mesh(geo, stdMat);
      clone.applyMatrix4(obj.matrixWorld);
      clone.position.sub(center);
      exportGroup.add(clone);
    });
  }

  // Ground bottom of bounding box to y = 0 and center X/Z
  exportGroup.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(exportGroup);
  if (!finalBox.isEmpty()) {
    const fc = finalBox.getCenter(new THREE.Vector3());
    for (const ch of exportGroup.children) {
      ch.position.x -= fc.x;
      ch.position.z -= fc.z;
      ch.position.y -= finalBox.min.y;
    }
  }

  const exporter = new GLTFExporter();
  const ab = await exporter.parseAsync(exportGroup, { binary: true });
  const bytes = new Uint8Array(ab);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
};
`;

// ============================================================================
// 1. WANASEWU: Copy 27 existing 16:9 plates + render 27 9:16 + 11 Canvas2D + 7 GLBs
// ============================================================================
const WANASEWU_META = [
  { id: 'posko_malam_a', name: 'Posko KKN Malam (Jendela)', cat: 'bg_home', tags: ['posko', 'malam', 'horor', 'kayu', 'wanasewu'] },
  { id: 'posko_malam_b', name: 'Posko KKN Malam (Meja Lampu)', cat: 'bg_home', tags: ['posko', 'malam', 'meja', 'lampu', 'wanasewu'] },
  { id: 'posko_malam_c', name: 'Posko KKN Malam (Pintu)', cat: 'bg_home', tags: ['posko', 'malam', 'pintu', 'wanasewu'] },
  { id: 'hutan_malam_a', name: 'Hutan Beringin Malam A', cat: 'bg_outdoor', tags: ['hutan', 'beringin', 'malam', 'kabut', 'wanasewu'] },
  { id: 'hutan_malam_b', name: 'Hutan Beringin Malam B', cat: 'bg_outdoor', tags: ['hutan', 'pohon', 'malam', 'wanasewu'] },
  { id: 'hutan_lebat_a', name: 'Hutan Lebat Wana Sewu A', cat: 'bg_outdoor', tags: ['hutan', 'lebat', 'rimba', 'wanasewu'] },
  { id: 'hutan_lebat_b', name: 'Hutan Lebat Wana Sewu B', cat: 'bg_outdoor', tags: ['hutan', 'lebat', 'pohon', 'wanasewu'] },
  { id: 'hutan_lebat_c', name: 'Hutan Lebat Wana Sewu C', cat: 'bg_outdoor', tags: ['hutan', 'jalan setapak', 'wanasewu'] },
  { id: 'posko_pagi_a', name: 'Posko KKN Pagi (Jendela)', cat: 'bg_home', tags: ['posko', 'pagi', 'kayu', 'wanasewu'] },
  { id: 'posko_pagi_b', name: 'Posko KKN Pagi (Meja Lampu)', cat: 'bg_home', tags: ['posko', 'pagi', 'meja', 'wanasewu'] },
  { id: 'posko_pagi_c', name: 'Posko KKN Pagi (Pintu)', cat: 'bg_home', tags: ['posko', 'pagi', 'pintu', 'wanasewu'] },
  { id: 'jendela_a', name: 'Jendela Posko Malam', cat: 'bg_home', tags: ['jendela', 'malam', 'horor', 'wanasewu'] },
  { id: 'pintu_a', name: 'Pintu Posko Tertutup Pagi', cat: 'bg_home', tags: ['pintu', 'posko', 'pagi', 'wanasewu'] },
  { id: 'pintu_b', name: 'Pintu Posko Terbuka Pagi', cat: 'bg_home', tags: ['pintu', 'kabut', 'pagi', 'wanasewu'] },
  { id: 'pintu_c', name: 'Ambang Pintu Posko Kabut', cat: 'bg_home', tags: ['pintu', 'kabut', 'pagi', 'wanasewu'] },
  { id: 'jalan_a', name: 'Jalan Desa Malam A', cat: 'bg_village', tags: ['jalan', 'desa', 'malam', 'wanasewu'] },
  { id: 'jalan_b', name: 'Jalan Desa Malam B', cat: 'bg_village', tags: ['jalan', 'desa', 'malam', 'wanasewu'] },
  { id: 'warung_a', name: 'Warung Desa Subuh A', cat: 'bg_warung', tags: ['warung', 'desa', 'subuh', 'wanasewu'] },
  { id: 'warung_b', name: 'Warung Desa Subuh B', cat: 'bg_warung', tags: ['warung', 'meja', 'subuh', 'wanasewu'] },
  { id: 'warung_kosong_a', name: 'Warung Desa Kosong A', cat: 'bg_warung', tags: ['warung', 'kosong', 'terbengkalai', 'wanasewu'] },
  { id: 'warung_kosong_b', name: 'Warung Desa Kosong B', cat: 'bg_warung', tags: ['warung', 'kosong', 'berdebu', 'wanasewu'] },
  { id: 'rumah_karsi_a', name: 'Rumah Mbah Karsi (Dinding Foto)', cat: 'bg_home', tags: ['rumah', 'antik', 'foto', 'malam', 'wanasewu'] },
  { id: 'rumah_karsi_b', name: 'Rumah Mbah Karsi (Kursi Goyang)', cat: 'bg_home', tags: ['rumah', 'kursi goyang', 'malam', 'wanasewu'] },
  { id: 'rumah_karsi_c', name: 'Rumah Mbah Karsi (Meja Sajen)', cat: 'bg_home', tags: ['rumah', 'antik', 'lampu', 'wanasewu'] },
  { id: 'loteng_a', name: 'Loteng Tua Berdebu A', cat: 'bg_home', tags: ['loteng', 'kayu', 'peti', 'wanasewu'] },
  { id: 'loteng_b', name: 'Loteng Tua Berdebu B', cat: 'bg_home', tags: ['loteng', 'peti', 'malam', 'wanasewu'] },
  { id: 'loteng_c', name: 'Loteng Tua Berdebu C', cat: 'bg_home', tags: ['loteng', 'kardus', 'malam', 'wanasewu'] },
];

const WANASEWU_2D_PAINTED = [
  { id: 'hutan', name: 'Hutan Berkabut (2D Lukis)', cat: 'bg_outdoor', tags: ['hutan', 'kabut', '2d', 'lukis', 'wanasewu'] },
  { id: 'hutan_gelap', name: 'Hutan Gelap Berkabut (2D Lukis)', cat: 'bg_outdoor', tags: ['hutan', 'gelap', 'malam', '2d', 'wanasewu'] },
  { id: 'jalan', name: 'Jalan Rumah Hutan (2D Lukis)', cat: 'bg_village', tags: ['jalan', 'rumah', 'hutan', '2d', 'wanasewu'] },
  { id: 'posko_malam', name: 'Posko Malam (2D Lukis)', cat: 'bg_home', tags: ['posko', 'malam', 'kayu', '2d', 'wanasewu'] },
  { id: 'posko_pagi', name: 'Posko Pagi (2D Lukis)', cat: 'bg_home', tags: ['posko', 'pagi', 'kayu', '2d', 'wanasewu'] },
  { id: 'pintu', name: 'Pintu Posko Kabut (2D Lukis)', cat: 'bg_home', tags: ['pintu', 'kabut', '2d', 'wanasewu'] },
  { id: 'jendela', name: 'Jendela Malam Beringin (2D Lukis)', cat: 'bg_home', tags: ['jendela', 'malam', '2d', 'wanasewu'] },
  { id: 'rumah_karsi', name: 'Rumah Tua Foto (2D Lukis)', cat: 'bg_home', tags: ['rumah', 'antik', '2d', 'wanasewu'] },
  { id: 'warung', name: 'Warung Kayu Desa (2D Lukis)', cat: 'bg_warung', tags: ['warung', 'desa', '2d', 'wanasewu'] },
  { id: 'warung_kosong', name: 'Warung Kosong Sarang Laba (2D Lukis)', cat: 'bg_warung', tags: ['warung', 'kosong', '2d', 'wanasewu'] },
  { id: 'loteng', name: 'Loteng Kayu (2D Lukis)', cat: 'bg_home', tags: ['loteng', 'kayu', '2d', 'wanasewu'] },
];

const THREEJS_PROJECTS = [
  {
    key: 'asep',
    webDir: 'c:/Users/Exist Code/Documents/AsepRokok/web',
    shots2d: [
      { key: 'asep_kebun_pagi', frame: 146, name: 'Kebun Sayur & Rumah Bilik Pagi', cat: 'bg_village', tags: ['kebun', 'sawah', 'rumah bilik', 'pagi', 'desa'] },
      { key: 'asep_kebun_pagar', frame: 350, name: 'Pagar Bambu Kebun Pedesaan', cat: 'bg_village', tags: ['kebun', 'pagar bambu', 'pagi', 'desa'] },
      { key: 'asep_kebun_siang', frame: 1565, name: 'Kebun Sayur Siang Terik', cat: 'bg_village', tags: ['kebun', 'siang', 'panas', 'desa'] },
    ],
    glbs: [
      { key: 'asep_kebun_desa', name: 'Kebun Sayur & Rumah Bilik (AsepRokok)', frame: 146, center: [0, 0, -2], maxRadius: 24 },
    ],
  },
  {
    key: 'nenek',
    webDir: 'c:/Users/Exist Code/Documents/NenekTanpaAI/web',
    shots2d: [
      { key: 'nenek_kota_malam', frame: 10, name: 'Kota Malam & Jalan Raya', cat: 'bg_city', tags: ['kota', 'malam', 'gedung', 'jalan', 'lampu'] },
      { key: 'nenek_rumah_keluarga', frame: 445, name: 'Ruang Keluarga & Meja Belajar', cat: 'bg_home', tags: ['rumah', 'ruang tamu', 'meja', 'pagi'] },
      { key: 'nenek_kelas_sepia', frame: 1260, name: 'Ruang Kelas Klasik (Sepia)', cat: 'bg_school', tags: ['kelas', 'sekolah', 'papan tulis', 'klasik'] },
      { key: 'nenek_sudut_radio', frame: 1840, name: 'Sudut Rumah Klasik & Radio', cat: 'bg_home', tags: ['rumah', 'klasik', 'radio', 'sepia'] },
      { key: 'nenek_server_room', frame: 310, name: 'Ruang Server Data Center', cat: 'bg_city', tags: ['server', 'komputer', 'teknologi', 'malam'] },
      { key: 'nenek_luar_angkasa', frame: 210, name: 'Luar Angkasa & Bumi', cat: 'bg_history', tags: ['angkasa', 'bumi', 'planet', 'sci-fi'] },
      { key: 'nenek_satelit_orbit', frame: 275, name: 'Satelit di Orbit Bumi', cat: 'bg_history', tags: ['satelit', 'angkasa', 'orbit', 'teknologi'] },
    ],
    glbs: [
      { key: 'nenek_kota_malam', name: 'Kota Malam & Gedung (NenekTanpaAI)', frame: 10, center: [0, 0, -18], maxRadius: 34, minY: -5, maxY: 60 },
      { key: 'nenek_rumah_interior', name: 'Interior Rumah & Dapur (NenekTanpaAI)', frame: 445, center: [0, -200, -2], maxRadius: 20, minY: -205, maxY: -185 },
      { key: 'nenek_kelas_klasik', name: 'Ruang Kelas Klasik (NenekTanpaAI)', frame: 1260, center: [300, -200, -1], maxRadius: 15, minY: -205, maxY: -190 },
      { key: 'nenek_server_room', name: 'Ruang Server Data Center (NenekTanpaAI)', frame: 310, center: [600, -200, -10], maxRadius: 22, minY: -205, maxY: -190 },
    ],
  },
  {
    key: 'seblak',
    webDir: 'c:/Users/Exist Code/Documents/SeblakBuEha/web',
    shots2d: [
      { key: 'seblak_warung_sore', frame: 125, name: 'Warung Seblak & Jalan Desa Sore', cat: 'bg_warung', tags: ['warung', 'seblak', 'kuliner', 'jalan', 'sore'] },
      { key: 'seblak_dapur_malam', frame: 790, name: 'Dapur Rumah Malam', cat: 'bg_home', tags: ['dapur', 'rumah', 'malam', 'masak'] },
    ],
    glbs: [
      { key: 'seblak_warung_jalan', name: 'Warung Seblak & Jalan Desa (SeblakBuEha)', frame: 125, center: [0, 0, 0], maxRadius: 26, minY: -5, maxY: 30 },
      { key: 'seblak_dapur_malam', name: 'Dapur Rumah Malam (SeblakBuEha)', frame: 790, center: [0, -200, -2], maxRadius: 20, minY: -205, maxY: -185 },
    ],
  },
  {
    key: 'smk_romawi',
    webDir: 'c:/Users/Exist Code/Documents/SMKInformatika/web',
    shots2d: [
      { key: 'romawi_jembatan_kota', frame: 60, name: 'Jembatan & Gerbang Kota Romawi', cat: 'bg_history', tags: ['romawi', 'jembatan', 'sejarah', 'sungai', 'klasik'] },
      { key: 'romawi_kuil_senja', frame: 165, name: 'Kuil & Lembah Romawi Senja', cat: 'bg_history', tags: ['romawi', 'kuil', 'senja', 'sejarah', 'gunung'] },
      { key: 'romawi_bawah_jembatan', frame: 520, name: 'Sungai & Pilar Kayu Jembatan', cat: 'bg_outdoor', tags: ['sungai', 'jembatan', 'kayu', 'air'] },
    ],
    glbs: [
      { key: 'romawi_jembatan_kuil', name: 'Jembatan & Gerbang Romawi (SMKInformatika)', frame: 60, center: [-5, 0, 0], maxRadius: 44, minY: -5, maxY: 45 },
    ],
  },
  {
    key: 'tb_ayambatu',
    webDir: 'c:/Users/Exist Code/Documents/TernyataBegini/ayam-batu/web',
    shots2d: [
      { key: 'tb_kandang_ayam', frame: 270, name: 'Halaman & Kandang Ayam Panggung', cat: 'bg_village', tags: ['kandang', 'ayam', 'desa', 'halaman', 'rumah'] },
      { key: 'tb_halaman_pagi', frame: 1450, name: 'Halaman Rumah & Jalan Kerikil Pagi', cat: 'bg_village', tags: ['halaman', 'rumah', 'pagi', 'desa'] },
    ],
    glbs: [
      { key: 'tb_kandang_ayam', name: 'Halaman & Kandang Ayam (TernyataBegini)', frame: 270, center: [1, 0, -2], maxRadius: 22, minY: -5, maxY: 30 },
    ],
  },
  {
    key: 'tb_melon',
    webDir: 'c:/Users/Exist Code/Documents/TernyataBegini/melon/web',
    shots2d: [
      { key: 'tb_kebun_melon', frame: 260, name: 'Kebun Melon & Saung Pedesaan', cat: 'bg_village', tags: ['kebun', 'melon', 'saung', 'desa', 'pertanian'] },
      { key: 'tb_kebun_panen', frame: 1260, name: 'Kebun Melon Panen & Truk', cat: 'bg_village', tags: ['kebun', 'melon', 'panen', 'truk', 'sore'] },
    ],
    glbs: [
      { key: 'tb_kebun_melon', name: 'Kebun Melon & Saung (TernyataBegini)', frame: 260, center: [0, 0, -6], maxRadius: 26, minY: -5, maxY: 30 },
    ],
  },
  {
    key: 'tb_pipanaik',
    webDir: 'c:/Users/Exist Code/Documents/TernyataBegini/pipa-naik/web',
    shots2d: [
      { key: 'tb_kampung_pesisir', frame: 160, name: 'Gang Kampung Pesisir & Rumah', cat: 'bg_village', tags: ['kampung', 'gang', 'rumah', 'sumur', 'kota'] },
      { key: 'tb_kampung_hujan', frame: 1150, name: 'Gang Kampung Hujan & Banjir', cat: 'bg_village', tags: ['kampung', 'hujan', 'banjir', 'mendung'] },
      { key: 'tb_diorama_tanah', frame: 2100, name: 'Diorama Lapisan Tanah & Akuifer', cat: 'bg_school', tags: ['diorama', 'geologi', 'tanah', 'sains', 'edukasi'] },
    ],
    glbs: [
      { key: 'tb_kampung_sumur', name: 'Gang Kampung & Sumur Bor (TernyataBegini)', frame: 160, center: [0, 0, -4], maxRadius: 28, minY: -5, maxY: 35 },
      { key: 'tb_diorama_tanah', name: 'Diorama Lapisan Tanah (TernyataBegini)', frame: 2100, includeStudio: true, onlyStudio: true, center: [0, -303, 0], maxRadius: 12, minY: -310, maxY: -285 },
    ],
  },
];

const manifest = { categories: CATEGORIES, assets2d: [], models3d: [] };

const browser = await launchBrowser();

try {
  // ---- A. Copy WanaSewu 27 existing 16:9 plates ----
  console.log('=== [1/4] Copying 27 WanaSewu 16:9 plates ===');
  for (const m of WANASEWU_META) {
    const src = path.join('c:/Users/Exist Code/Documents/WanaSewu/engine2/plates', `${m.id}.jpg`);
    const fileName = `ws_${m.id}_16x9.jpg`;
    fs.copyFileSync(src, path.join(OUT_2D, fileName));
    manifest.assets2d.push({
      key: `env_ws_${m.id}_16x9`,
      name: m.name,
      category: m.cat,
      tags: [...m.tags, '16:9', 'landscape'],
      file: `backgrounds-2d/${fileName}`,
      mime: 'image/jpeg',
      width: 1920,
      height: 1080,
      aspect: '16:9',
      source_project: 'WanaSewu',
    });
  }

  // ---- B. Render WanaSewu 27 9:16 plates + 7 GLBs from WanaSewu/plates/web ----
  console.log('=== [2/4] Rendering 27 WanaSewu 9:16 plates & exporting 7 GLBs ===');
  {
    const { srv, port } = await startStaticServer('c:/Users/Exist Code/Documents/WanaSewu/plates/web', {
      w: 720,
      h: 1280,
      projectKey: 'wanasewu',
    });
    const pg = await browser.newPage({ viewport: { width: 720, height: 1280 } });
    pg.on('pageerror', (e) => console.error('WS ERR:', e.message));
    await pg.goto(`http://127.0.0.1:${port}/index.html`);
    await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 120000 });
    await pg.evaluate(PAGE_GLB_EXPORTER);

    for (let i = 0; i < WANASEWU_META.length; i++) {
      const m = WANASEWU_META[i];
      const b64 = await pg.evaluate((f) => {
        window.renderFrame(f);
        return document.getElementById('c').toDataURL('image/jpeg', 0.92).split(',')[1];
      }, i);
      const fileName = `ws_${m.id}_9x16.jpg`;
      fs.writeFileSync(path.join(OUT_2D, fileName), Buffer.from(b64, 'base64'));
      manifest.assets2d.push({
        key: `env_ws_${m.id}_9x16`,
        name: `${m.name} (9:16)`,
        category: m.cat,
        tags: [...m.tags, '9:16', 'portrait'],
        file: `backgrounds-2d/${fileName}`,
        mime: 'image/jpeg',
        width: 720,
        height: 1280,
        aspect: '9:16',
        source_project: 'WanaSewu',
      });
    }

    const wsGlbs = [
      { key: 'ws_gerbang_sawah', name: 'Desa Wana Sewu: Gerbang & Sawah (WanaSewu)', frame: 15, center: [0, 0, -14], maxRadius: 24, minY: -5, maxY: 30 },
      { key: 'ws_beringin_desa', name: 'Desa Wana Sewu: Beringin & Balai (WanaSewu)', frame: 3, center: [0, 0, -54], maxRadius: 26, minY: -5, maxY: 35 },
      { key: 'ws_posko', name: 'Posko KKN Interior (WanaSewu)', frame: 0, center: [9, 0, -37], maxRadius: 8, minY: -5, maxY: 15 },
      { key: 'ws_warung', name: 'Warung Desa Wana Sewu (WanaSewu)', frame: 17, center: [-6.5, 0, -35], maxRadius: 8, minY: -5, maxY: 15 },
      { key: 'ws_hutan', name: 'Hutan Lebat Wana Sewu (WanaSewu)', frame: 5, center: [60, 0, -125], maxRadius: 24, minY: -5, maxY: 35 },
      { key: 'ws_rumah_karsi', name: 'Rumah Mbah Karsi Interior (WanaSewu)', frame: 21, center: [-90, 0, 90], maxRadius: 8, minY: -5, maxY: 15 },
      { key: 'ws_loteng', name: 'Loteng Tua Interior (WanaSewu)', frame: 24, center: [-90, 0, 130], maxRadius: 8, minY: -5, maxY: 15 },
    ];
    for (const g of wsGlbs) {
      const b64 = await pg.evaluate((opts) => window.exportZoneGlb(opts), g);
      const fileName = `${g.key}.glb`;
      fs.writeFileSync(path.join(OUT_3D, fileName), Buffer.from(b64, 'base64'));
      manifest.models3d.push({
        key: `env_glb_${g.key}`,
        name: g.name,
        file: `models-3d/${fileName}`,
        source_project: 'WanaSewu',
      });
      console.log('  GLB:', fileName);
    }
    await pg.close();
    srv.close();
  }

  // ---- C. Render WanaSewu Canvas2D painted backgrounds (engine2/scenes.js) ----
  console.log('=== [3/4] Rendering 11 WanaSewu Canvas2D painted scenes (16:9 & 9:16) ===');
  {
    const paintHtml = `<!doctype html><html><body><canvas id="out"></canvas><script type="module">
      import * as S from './scenes.js';
      window.renderPainted = (id, tw, th) => {
        const src = S.bg(id);
        const cv = document.getElementById('out');
        cv.width = tw; cv.height = th;
        const g = cv.getContext('2d');
        const scale = Math.max(tw / src.width, th / src.height);
        const dw = src.width * scale, dh = src.height * scale;
        g.drawImage(src, (tw - dw) / 2, (th - dh) / 2, dw, dh);
        return cv.toDataURL('image/jpeg', 0.92).split(',')[1];
      };
      window.paintedReady = true;
    </script></body></html>`;
    const { srv, port } = await startStaticServer('c:/Users/Exist Code/Documents/WanaSewu/engine2', {
      customRoutes: { '/__paint.html': { body: paintHtml } },
    });
    const pg = await browser.newPage();
    pg.on('pageerror', (e) => console.error('PAINT ERR:', e.message));
    await pg.goto(`http://127.0.0.1:${port}/__paint.html`);
    await pg.waitForFunction(() => window.paintedReady, null, { timeout: 30000 });

    for (const s of WANASEWU_2D_PAINTED) {
      for (const [aspect, tw, th, suffix] of [['16:9', 1280, 720, '16x9'], ['9:16', 720, 1280, '9x16']]) {
        const b64 = await pg.evaluate(([id, w, h]) => window.renderPainted(id, w, h), [s.id, tw, th]);
        const fileName = `ws2d_${s.id}_${suffix}.jpg`;
        fs.writeFileSync(path.join(OUT_2D, fileName), Buffer.from(b64, 'base64'));
        manifest.assets2d.push({
          key: `env_ws2d_${s.id}_${suffix}`,
          name: aspect === '9:16' ? `${s.name} (9:16)` : s.name,
          category: s.cat,
          tags: [...s.tags, aspect, aspect === '9:16' ? 'portrait' : 'landscape'],
          file: `backgrounds-2d/${fileName}`,
          mime: 'image/jpeg',
          width: tw,
          height: th,
          aspect,
          source_project: 'WanaSewu (Canvas2D)',
        });
      }
    }
    await pg.close();
    srv.close();
  }

  // ---- D. Render Three.js projects (16:9 + 9:16 + GLBs) ----
  console.log('=== [4/4] Extracting Three.js 2D plates (16:9 & 9:16) & 3D GLBs ===');
  for (const proj of THREEJS_PROJECTS) {
    console.log(` -> Project: ${proj.key}`);
    for (const [aspect, w, h, suffix, doGlb] of [
      ['16:9', 1280, 720, '16x9', true],
      ['9:16', 720, 1280, '9x16', false],
    ]) {
      const { srv, port } = await startStaticServer(proj.webDir, { w, h, projectKey: proj.key });
      const pg = await browser.newPage({ viewport: { width: w, height: h } });
      pg.on('pageerror', (e) => console.error(`${proj.key} ERR:`, e.message));
      await pg.goto(`http://127.0.0.1:${port}/index.html`);
      await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 120000 });

      for (const sh of proj.shots2d) {
        const b64 = await pg.evaluate((f) => {
          window.renderFrame(f);
          return document.getElementById('c').toDataURL('image/jpeg', 0.92).split(',')[1];
        }, sh.frame);
        const fileName = `${sh.key}_${suffix}.jpg`;
        fs.writeFileSync(path.join(OUT_2D, fileName), Buffer.from(b64, 'base64'));
        manifest.assets2d.push({
          key: `env_${sh.key}_${suffix}`,
          name: aspect === '9:16' ? `${sh.name} (9:16)` : sh.name,
          category: sh.cat,
          tags: [...sh.tags, aspect, aspect === '9:16' ? 'portrait' : 'landscape'],
          file: `backgrounds-2d/${fileName}`,
          mime: 'image/jpeg',
          width: w,
          height: h,
          aspect,
          source_project: proj.key,
        });
        console.log(`    2D (${aspect}): ${fileName}`);
      }

      if (doGlb && proj.glbs.length > 0) {
        await pg.evaluate(PAGE_GLB_EXPORTER);
        for (const g of proj.glbs) {
          const b64 = await pg.evaluate((opts) => window.exportZoneGlb(opts), g);
          const fileName = `${g.key}.glb`;
          fs.writeFileSync(path.join(OUT_3D, fileName), Buffer.from(b64, 'base64'));
          manifest.models3d.push({
            key: `env_glb_${g.key}`,
            name: g.name,
            file: `models-3d/${fileName}`,
            source_project: proj.key,
          });
          console.log(`    3D GLB: ${fileName}`);
        }
      }

      await pg.close();
      srv.close();
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`\nDONE! 2D backgrounds: ${manifest.assets2d.length}, 3D GLBs: ${manifest.models3d.length}`);
} finally {
  await browser.close();
}
