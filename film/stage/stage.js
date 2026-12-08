// Panggung film: PixiJS (WebGL/GPU). Seluruh keadaan = fungsi murni dari waktu t -> deterministik per frame.
// Mendukung landscape (16:9) dan vertical (9:16, Shorts). Dunia selalu latar 16:9 setinggi layar.
import * as PIXI from '/film/node_modules/pixi.js/dist/pixi.mjs'

const P = new URLSearchParams(location.search)
const W = +(P.get('w') || 1920), H = +(P.get('h') || 1080)
const TL_URL = P.get('timeline')
const VERT = H > W
const WW = Math.round((H * 16) / 9) // lebar dunia
const K = H / 1080 // skala dunia
const UK = Math.min(W, H) / 1080 // skala UI

const BG = {
  'halaman sekolah': ['bg_school/bg_school_yard', 520], 'ruang kelas': ['bg_school/bg_school_class', 500],
  'lab komputer': ['bg_school/bg_school_lab', 520], 'kantin': ['bg_school/bg_school_canteen', 500],
  'perpustakaan': ['bg_school/bg_school_library', 520], 'lapangan': ['bg_school/bg_school_field', 430],
  'ruang tamu': ['bg_home/bg_home_living', 520], 'kamar tidur': ['bg_home/bg_home_bedroom', 530],
  'dapur': ['bg_home/bg_home_kitchen', 520], 'taman': ['bg_outdoor/bg_park', 520], 'jalan': ['bg_outdoor/bg_street', 440],
}
const TINT = { pagi: 0xffffff, siang: 0xfff6e2, sore: 0xffdcb4, senja: 0xffc6a0, malam: 0x6f7fb8 }
const FIG_FRAC = 0.58
const FOOT_DEPTH = 0.35
const DEPTH_OVERRIDE = { 'ruang kelas': 0.62, 'kantin': 0.62 } // kaki di depan meja latar
const SHOT_Z = { wide: 1.0, two: 1.06, mcu: 1.75, cu: 2.55, empty: 1.45 }

const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

const app = new PIXI.Application()
await app.init({ width: W, height: H, antialias: true, background: 0x000000, preference: 'webgl', resolution: 1, autoStart: false, powerPreference: 'high-performance' })
document.body.appendChild(app.canvas)
const gl = app.renderer.gl
const dbg = gl.getExtension('WEBGL_debug_renderer_info')
window.__gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown'

const tl = await (await fetch(TL_URL)).json()
const rawTex = (url) => PIXI.Assets.load({ src: url, data: { autoGenerateMipmaps: true, scaleMode: 'linear' } })
// HD dulu; bila gagal (belum selesai/korup) pakai file asli dengan skala 1
async function texHD(hdUrl, url, k) {
  if (hdUrl) try { return { t: await rawTex(hdUrl), k } } catch (e) { console.warn('HD gagal, pakai asli: ' + hdUrl) }
  return { t: await rawTex(url), k: 1 }
}
async function svgTexture(url) {
  const img = new Image(); img.src = url; await img.decode()
  const c = document.createElement('canvas'); c.width = WW; c.height = H
  c.getContext('2d').drawImage(img, 0, 0, WW, H)
  return PIXI.Texture.from(c)
}

// ---------- karakter ----------
const chars = {}
async function loadChar(name) {
  const key = name.toLowerCase()
  if (chars[key]) return chars[key]
  const base = `/karakter/${key}/`
  const cfg = await (await fetch(base + 'character.json')).json()
  // aset HD hasil Real-ESRGAN (karakter/<k>/hd/x4 kepala/mulut/kelopak, hd/x2 badan) bila ada; koordinat tetap memakai ukuran asli
  const ok = async (u) => (await fetch(u, { method: 'HEAD' })).ok
  const hd4 = (await ok(`${base}hd/x4/${key}_kepala_netral.png`)) && (await ok(`${base}hd/x4/${key}_mulut_a.png`))
  const hd2 = await ok(`${base}hd/x2/${key}_badan_diam.png`)
  const h4 = hd4 ? `${base}hd/x4/` : base, h2 = hd2 ? `${base}hd/x2/` : base
  const T = {}, KS = {}, jobs = []
  const put = (name, file, hd, k) => jobs.push(texHD(hd ? hd + file : null, base + file, k).then((r) => { T[name] = r.t; KS[name] = r.k }))
  for (const p of cfg.body.poses) put('b_' + p, `${key}_badan_${p}.png`, hd2 && h2, 0.5)
  for (const e of cfg.head.expressions) put('h_' + e, `${key}_kepala_${e}.png`, hd4 && h4, 0.25)
  for (const m of cfg.mouth.shapes) put('m_' + m, `${key}_mulut_${m}.png`, hd4 && h4, 0.25)
  put('blink', `${key}_kelopak.png`, hd4 && h4, 0.25)
  await Promise.all(jobs)
  console.log(`karakter ${key}: kepala ${hd4 ? 'HD x4' : 'asli'}, badan ${hd2 ? 'HD x2' : 'asli'}`)
  return (chars[key] = { cfg, T, KS })

}

function tearShape(g, ex, ey) {
  g.ellipse(ex, ey + 12, 13, 3.5).fill({ color: 0xeefaff, alpha: 0.6 }) // genangan tipis di kelopak bawah
  g.moveTo(ex - 2.5, ey + 15).bezierCurveTo(ex - 5, ey + 30, ex - 2, ey + 44, ex, ey + 52)
    .bezierCurveTo(ex + 2, ey + 44, ex + 4, ey + 30, ex + 2.5, ey + 15).closePath()
    .fill({ color: 0xdff4ff, alpha: 0.55 })
  g.moveTo(ex - 1, ey + 18).lineTo(ex - 1, ey + 36).stroke({ width: 1.5, color: 0xffffff, alpha: 0.8 }) // kilau
}

class Actor {
  constructor(def, ch, floorY, idx, depth) {
    this.def = def; this.ch = ch; this.cfg = ch.cfg
    this.root = new PIXI.Container()
    this.shadow = new PIXI.Graphics().ellipse(0, 0, 230, 34).fill({ color: 0x000000, alpha: 0.22 })
    this.root.addChild(this.shadow)
    this.fig = new PIXI.Container()
    this.body = new PIXI.Sprite(ch.T.b_diam); this.head = new PIXI.Container()
    this.headSpr = new PIXI.Sprite(ch.T.h_netral); this.mouth = new PIXI.Sprite(ch.T.m_a); this.lid = new PIXI.Sprite(ch.T.blink)
    this.mouth.visible = false; this.lid.visible = false
    this.lid.scale.set(ch.KS.blink)
    this.tears = new PIXI.Graphics(); this.drops = []
    for (const [ex, ey] of this.cfg.blink.eyes_on_head) {
      tearShape(this.tears, ex, ey)
      const d = new PIXI.Graphics().moveTo(0, -7).bezierCurveTo(4, 0, 5, 4, 0, 6).bezierCurveTo(-5, 4, -4, 0, 0, -7).fill({ color: 0xe6f7ff, alpha: 0.85 }).circle(-1.2, 2, 1.2).fill(0xffffff)
      d.ex = ex; d.ey = ey; this.drops.push(d)
    }
    this.tears.visible = false
    this.head.addChild(this.headSpr, this.lid, this.tears, ...this.drops, this.mouth)
    this.fig.addChild(this.body, this.head)
    this.root.addChild(this.fig)
    const b = this.cfg.body
    this.fig.pivot.set(b.center_x, b.feet_y)
    this.s = (FIG_FRAC * H) / b.char_height_px
    this.figH = FIG_FRAC * H
    const x = VERT ? 0.5 + (def.x - 0.5) * 0.8 : def.x
    this.fx = x * WW
    this.footY = Math.round(floorY + depth * (H - floorY))
    this.root.position.set(this.fx, this.footY)
    this.shadow.scale.set(this.s)
    this.flip = def.face === 'left' ? -1 : 1
    const r = rng(idx * 7919 + def.who.length * 131)
    this.blinks = []; let t = 1 + r() * 2
    for (let i = 0; i < 200; i++) { this.blinks.push(t); t += 2.2 + r() * 3.6 }
    this.phase = r() * 6.28
  }
  /** pusat wajah di koordinat dunia */
  face() {
    const dx = this.cfg.body.head_dx.diam ?? -34
    const hx = this.cfg.head.paste_on_body[0] + dx + 200, hy = 215
    return { x: this.fx + (hx - this.cfg.body.center_x) * this.s * this.flip, y: this.footY + (hy - this.cfg.body.feet_y) * this.s }
  }
  update(sc, t, talk, mouthShape) {
    const keys = sc.keys[this.def.who]
    let k = keys[0]
    for (const z of keys) { if (z.t <= t) k = z; else break }
    const pose = this.cfg.body.poses.includes(k.pose) ? k.pose : 'diam'
    const ex = this.cfg.head.expressions.includes(k.expr) ? k.expr : 'netral'
    this.body.texture = this.ch.T['b_' + pose]; this.body.scale.set(this.ch.KS['b_' + pose])
    this.headSpr.texture = this.ch.T['h_' + ex]; this.headSpr.scale.set(this.ch.KS['h_' + ex])
    const dx = this.cfg.body.head_dx[pose] ?? -34
    this.head.pivot.set(200, 285) // putar di leher
    this.head.position.set(this.cfg.head.paste_on_body[0] + dx + 200, 285)
    if (mouthShape && mouthShape !== 'tutup' && this.ch.T['m_' + mouthShape]) {
      this.mouth.texture = this.ch.T['m_' + mouthShape]; this.mouth.scale.set(this.ch.KS['m_' + mouthShape]); this.mouth.visible = true
      const m = this.cfg.mouth.paste_on_head_topleft; this.mouth.position.set(m[0], m[1])
    } else this.mouth.visible = false
    let blink = false
    if (this.cfg.blink.blink_ok.includes(ex)) for (const b of this.blinks) { if (t >= b && t < b + 0.14) { blink = true; break } if (b > t) break }
    this.lid.visible = blink
    // air mata: genangan + aliran + tetes yang jatuh
    this.tears.visible = !!k.tears
    this.drops.forEach((d, i) => {
      d.visible = !!k.tears
      if (!k.tears) return
      const ph = (t * 0.7 + i * 0.47 + this.phase) % 1
      d.position.set(d.ex, d.ey + 22 + ph * 48); d.alpha = Math.sin(Math.PI * ph) * 0.9
    })
    const breathe = Math.sin(t * 1.9 + this.phase)
    talk = talk || 0
    this.fig.scale.set(this.s * this.flip * (1 + 0.004 * breathe), this.s * (1 + 0.007 * breathe))
    this.fig.rotation = 0.006 * Math.sin(t * 0.9 + this.phase)
    this.head.y += -6 * talk
    this.head.rotation = 0.012 * Math.sin(t * 3.1 + this.phase) * (talk > 0 ? 1 : 0.3) + (k.tears ? 0.03 : 0) // kepala sedikit tertunduk saat menangis
    const dt = t - k.t
    this.fig.position.set(0, 0)
    if (dt >= 0 && dt < 0.3 && k.t > sc.t0 + 0.3) {
      const q = Math.sin(Math.PI * (dt / 0.3))
      this.fig.scale.set(this.fig.scale.x * (1 + 0.02 * q), this.fig.scale.y * (1 - 0.012 * q))
      if (ex === 'kaget') this.fig.y -= 34 * q
      if (ex === 'marah') this.fig.x += Math.sin(dt * 90) * 6 * (1 - dt / 0.3)
      if (ex === 'senang' && !k.tears) this.fig.y -= 10 * q
    }
  }
}

// ---------- shot sisipan (insert): bekal digambar vektor pada resolusi layar ----------
const INK = 0x2a2730
function rr(g, x, y, w, h, r, fill, lw = 6 * UK, line = INK) { g.roundRect(x, y, w, h, r).fill(fill).stroke({ width: lw, color: line, join: 'round' }) }
function rice(g, x, y, w, h, s, seed) {
  rr(g, x, y, w, h, 26 * s, 0xfbf8ef, 3 * UK, 0xd8d2c4)
  const r = rng(seed)
  for (let i = 0; i < 70; i++) g.ellipse(x + 14 * s + r() * (w - 28 * s), y + 14 * s + r() * (h - 28 * s), 7 * s, 3.5 * s).fill({ color: 0xe9e3d2 })
  for (let i = 0; i < 14; i++) g.circle(x + 20 * s + r() * (w - 40 * s), y + 20 * s + r() * (h - 40 * s), 2.6 * s).fill(0x2c2a2a)
}
function egg(g, cx, cy, s) {
  g.circle(cx - 30 * s, cy, 52 * s).circle(cx + 26 * s, cy - 14 * s, 50 * s).circle(cx + 8 * s, cy + 30 * s, 46 * s).fill(0xffffff).stroke({ width: 4 * UK, color: INK })
  g.circle(cx, cy + 2 * s, 34 * s).fill(0xffc21a).stroke({ width: 4 * UK, color: 0xd88c00 })
  g.ellipse(cx - 10 * s, cy - 10 * s, 11 * s, 7 * s).fill({ color: 0xffffff, alpha: 0.8 })
}
function sausage(g, cx, cy, s, rot) {
  const c = new PIXI.Graphics()
  rr(c, -50 * s, -20 * s, 100 * s, 40 * s, 20 * s, 0xe8573f, 4 * UK)
  for (let i = -1; i <= 1; i++) c.moveTo(i * 24 * s - 6 * s, -14 * s).lineTo(i * 24 * s + 6 * s, 14 * s).stroke({ width: 3 * UK, color: 0xa8321f })
  c.position.set(cx, cy); c.rotation = rot; g.addChild(c)
}
function broccoli(g, cx, cy, s) {
  g.rect(cx - 9 * s, cy, 18 * s, 34 * s).fill(0x9acb5e).stroke({ width: 3 * UK, color: INK })
  for (const [dx, dy, r] of [[-22, -6, 24], [20, -8, 24], [0, -26, 26]]) g.circle(cx + dx * s, cy + dy * s, r * s).fill(0x3f9a43).stroke({ width: 3 * UK, color: INK })
}
function tomato(g, cx, cy, s) {
  g.circle(cx, cy, 28 * s).fill(0xe33b2e).stroke({ width: 4 * UK, color: INK })
  g.star(cx, cy - 22 * s, 5, 12 * s, 5 * s).fill(0x3f9a43)
  g.ellipse(cx - 9 * s, cy - 8 * s, 7 * s, 4 * s).fill({ color: 0xffffff, alpha: 0.7 })
}
function onigiri(g, cx, cy, s, rot) {
  const c = new PIXI.Graphics()
  c.moveTo(0, -78 * s).quadraticCurveTo(14 * s, -76 * s, 70 * s, 34 * s).quadraticCurveTo(70 * s, 56 * s, 46 * s, 58 * s).lineTo(-46 * s, 58 * s)
    .quadraticCurveTo(-72 * s, 56 * s, -66 * s, 30 * s).quadraticCurveTo(-14 * s, -76 * s, 0, -78 * s).closePath().fill(0xfdfbf4).stroke({ width: 5 * UK, color: INK })
  c.rect(-30 * s, 10 * s, 60 * s, 48 * s).fill(0x1f3a2c).stroke({ width: 3 * UK, color: INK })
  c.position.set(cx, cy); c.rotation = rot; g.addChild(c)
}
function tamago(g, x, y, s) {
  for (let i = 0; i < 3; i++) {
    rr(g, x + i * 74 * s, y, 66 * s, 70 * s, 12 * s, 0xf6cf4f, 4 * UK)
    g.moveTo(x + i * 74 * s + 10 * s, y + 24 * s).quadraticCurveTo(x + i * 74 * s + 33 * s, y + 34 * s, x + i * 74 * s + 56 * s, y + 24 * s).stroke({ width: 3 * UK, color: 0xd9a42a })
    g.ellipse(x + i * 74 * s + 40 * s, y + 52 * s, 16 * s, 9 * s).fill({ color: 0x8a5a1c, alpha: 0.65 }) // gosong
  }
}
function lunchOpen(g, cx, cy, s, color, kind) {
  const w = 680 * s, h = 470 * s, x = cx - w / 2, y = cy - h / 2
  g.ellipse(cx + 14 * s, cy + h * 0.5, w * 0.56, h * 0.12).fill({ color: 0x000000, alpha: 0.28 })
  rr(g, x, y, w, h, 50 * s, color)
  rr(g, x + 24 * s, y + 24 * s, w - 48 * s, h - 48 * s, 32 * s, 0xfffdf8, 4 * UK)
  g.moveTo(x + w * 0.5, y + 30 * s).lineTo(x + w * 0.5, y + h - 30 * s).stroke({ width: 5 * UK, color: 0xd9d2c3 })
  if (kind === 'uki') {
    rice(g, x + 40 * s, y + 40 * s, w * 0.5 - 56 * s, h - 80 * s, s, 11)
    g.circle(x + w * 0.25, y + h * 0.5, 22 * s).fill(0xc2273a).stroke({ width: 3 * UK, color: INK })
    egg(g, x + w * 0.72, y + h * 0.33, s * 0.95)
    sausage(g, x + w * 0.66, y + h * 0.72, s, -0.3); sausage(g, x + w * 0.83, y + h * 0.68, s, 0.4)
    broccoli(g, x + w * 0.88, y + h * 0.36, s * 0.8)
  } else {
    rice(g, x + 40 * s, y + 40 * s, w * 0.5 - 56 * s, h - 80 * s, s, 23)
    onigiri(g, x + w * 0.19, y + h * 0.52, s * 0.95, -0.12); onigiri(g, x + w * 0.36, y + h * 0.55, s * 0.82, 0.18)
    tamago(g, x + w * 0.54, y + h * 0.2, s)
    tomato(g, x + w * 0.62, y + h * 0.74, s); tomato(g, x + w * 0.82, y + h * 0.72, s * 0.85)
  }
}
function lunchClosed(g, cx, cy, s, color, band) {
  const w = 500 * s, h = 360 * s, x = cx - w / 2, y = cy - h / 2
  g.ellipse(cx + 12 * s, cy + h * 0.52, w * 0.56, h * 0.13).fill({ color: 0x000000, alpha: 0.28 })
  rr(g, x, y + 30 * s, w, h - 30 * s, 40 * s, color)
  rr(g, x - 8 * s, y, w + 16 * s, 110 * s, 40 * s, color)
  g.roundRect(x + 20 * s, y + 14 * s, w * 0.5, 22 * s, 11 * s).fill({ color: 0xffffff, alpha: 0.35 })
  rr(g, cx - 34 * s, y - 6 * s, 68 * s, h + 10 * s, 10 * s, band, 4 * UK)
}
function wrapped(g, cx, cy, s) {
  const w = 600 * s, h = 400 * s, x = cx - w / 2, y = cy - h / 2 + 40 * s
  g.ellipse(cx + 12 * s, y + h + 6 * s, w * 0.56, h * 0.13).fill({ color: 0x000000, alpha: 0.28 })
  rr(g, x, y, w, h, 60 * s, 0xf49ab8)
  const r = rng(5)
  for (let i = 0; i < 26; i++) g.circle(x + 40 * s + r() * (w - 80 * s), y + 40 * s + r() * (h - 80 * s), 12 * s).fill({ color: 0xffffff, alpha: 0.85 })
  for (const sx of [-1, 1]) {
    g.moveTo(cx, y + 20 * s).quadraticCurveTo(cx + sx * 140 * s, y - 120 * s, cx + sx * 190 * s, y - 40 * s).quadraticCurveTo(cx + sx * 120 * s, y + 10 * s, cx, y + 40 * s)
      .closePath().fill(0xf27ea6).stroke({ width: 6 * UK, color: INK, join: 'round' })
  }
  g.circle(cx, y + 24 * s, 42 * s).fill(0xe8689a).stroke({ width: 6 * UK, color: INK })
  g.moveTo(x + 60 * s, y + h * 0.55).quadraticCurveTo(cx, y + h * 0.4, x + w - 60 * s, y + h * 0.58).stroke({ width: 4 * UK, color: 0xd35f88 })
}
function note(c, cx, cy, s, text) {
  const g = new PIXI.Graphics(); rr(g, -150 * s, -80 * s, 300 * s, 160 * s, 8 * s, 0xfff6d6, 4 * UK)
  const tx = new PIXI.Text({ text, style: { fontFamily: 'Segoe Print, Comic Sans MS, cursive', fontSize: 34 * s, fill: 0x3a3040, align: 'center', lineHeight: 50 * s } })
  tx.anchor.set(0.5); g.addChild(tx); g.position.set(cx, cy); g.rotation = -0.1; c.addChild(g)
}
function buildInsert(name, bgTex) {
  const c = new PIXI.Container()
  const bg = new PIXI.Sprite(bgTex); const sc = Math.max(W / WW, H / H); bg.scale.set(sc * 1.3); bg.anchor.set(0.5); bg.position.set(W / 2, H * 0.3)
  bg.filters = [new PIXI.BlurFilter({ strength: 22 * UK, quality: 4 })]
  c.addChild(bg)
  const top = VERT ? H * 0.36 : H * 0.42
  const table = new PIXI.Graphics().rect(0, top, W, H - top).fill(0xb47b4c)
  for (let i = 1; i < 6; i++) table.moveTo(0, top + i * (H - top) / 6 + (i % 2) * 8).lineTo(W, top + i * (H - top) / 6).stroke({ width: 3 * UK, color: 0x93603a, alpha: 0.6 })
  table.rect(0, top, W, 10 * UK).fill(0x8b5a34)
  c.addChild(table)
  const g = new PIXI.Graphics(); c.addChild(g)
  const s = (VERT ? W / 1080 : H / 1080) * (VERT ? 1.25 : 1.1)
  const cx = W / 2, cy = VERT ? H * 0.5 : H * 0.6
  if (name === 'bekal_uki') lunchOpen(g, cx, cy, s, 0x4f9fe0, 'uki')
  else if (name === 'bekal_dua') { const q = VERT ? 0.62 : 0.8; lunchClosed(g, cx - 270 * s * q, cy, s * q, 0x4f9fe0, 0xffd34d); lunchClosed(g, cx + 270 * s * q, cy + 24 * s, s * q, 0x6cc48a, 0xffd34d) }
  else if (name === 'bekal_riska') wrapped(g, cx, cy, s)
  else if (name === 'bekal_riska_buka') { lunchOpen(g, cx, cy, s, 0xf49ab8, 'riska'); note(c, cx + 170 * s, cy - 330 * s, s, 'Buat Uki.\nMaaf kalau keasinan :)') }
  // cahaya hangat dari atas
  const glow = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0xfff1d0, alpha: 0.08 }); c.addChild(glow)
  return c
}

// ---------- panggung ----------
const world = new PIXI.Container()
const bgLayer = new PIXI.Container(), actLayer = new PIXI.Container()
bgLayer.filters = [new PIXI.BlurFilter({ strength: 2.2 * K, quality: 3, repeatEdgePixels: true })]
world.addChild(bgLayer, actLayer)
const insertLayer = new PIXI.Container()
const ui = new PIXI.Container()
app.stage.addChild(world, insertLayer, ui)

const tint = new PIXI.Sprite(PIXI.Texture.WHITE); tint.width = W; tint.height = H; tint.blendMode = 'multiply'
function gradSprite(draw) { const c = document.createElement('canvas'); c.width = 256; c.height = 456; draw(c.getContext('2d'), 256, 456); const s = new PIXI.Sprite(PIXI.Texture.from(c)); s.width = W; s.height = H; return s }
const vig = gradSprite((x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, h * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,8,25,0.42)'); x.fillStyle = g; x.fillRect(0, 0, w, h) })
const sunset = gradSprite((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,150,90,0.32)'); g.addColorStop(0.5, 'rgba(255,120,80,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h) })
sunset.blendMode = 'screen'
const fade = new PIXI.Graphics().rect(0, 0, W, H).fill(0x000000); fade.alpha = 0

const SUB_Y = VERT ? 0.71 : 0.95 // pusat-bawah subtitle (vertikal: di atas UI Shorts)
const subBox = new PIXI.Graphics()
const subName = new PIXI.Text({ text: '', style: { fontFamily: 'Segoe UI, Arial', fontSize: (VERT ? 40 : 40) * UK, fontWeight: '700', fill: 0xffd166 } })
const subText = new PIXI.Text({ text: '', style: { fontFamily: 'Segoe UI, Arial', fontSize: (VERT ? 54 : 44) * UK, fontWeight: '700', fill: 0xffffff, wordWrap: true, wordWrapWidth: W * (VERT ? 0.84 : 0.74), align: 'center', lineHeight: (VERT ? 70 : 58) * UK, stroke: { color: 0x0b0d1a, width: 6 * UK } } })
const cardBox = new PIXI.Graphics()
const cardText = new PIXI.Text({ text: '', style: { fontFamily: 'Segoe UI, Arial', fontSize: 50 * UK, fontWeight: '800', fill: 0xffffff, letterSpacing: 2 * UK } })
const endDim = new PIXI.Graphics().rect(0, 0, W, H).fill(0x07060f)
const endText = new PIXI.Text({ text: '', style: { fontFamily: 'Segoe UI, Arial', fontSize: 66 * UK, fontWeight: '700', fill: 0xffffff, align: 'center', lineHeight: 92 * UK, wordWrap: true, wordWrapWidth: W * 0.86 } })
endText.anchor.set(0.5); endText.position.set(W / 2, H * 0.45)
ui.addChild(tint, sunset, vig, cardBox, cardText, subBox, subName, subText, endDim, endText, fade)
const NAME_COLOR = { uki: 0x7cc4ff, arum: 0xc9a2ff, seni: 0xff9fb5, riska: 0xa8f0c8, jack: 0xffc27a }

const scenes = []
for (const s of tl.scenes) {
  const loc = s.location.toLowerCase()
  const hit = Object.entries(BG).find(([k]) => loc.includes(k)) || ['', ['bg_school/bg_school_yard', 520]]
  const tex = await svgTexture(`/backend/database/library/svg/${hit[1][0]}.svg`)
  const floorY = Math.round((hit[1][1] / 720) * H)
  const actors = []
  let i = 0
  for (const c of s.cast) actors.push(new Actor(c, await loadChar(c.who), floorY, i++, DEPTH_OVERRIDE[hit[0]] ?? FOOT_DEPTH))
  const inserts = {}
  for (const sh of s.shots || []) if (sh.shot.startsWith('insert:')) inserts[sh.shot.slice(7)] ??= buildInsert(sh.shot.slice(7), tex)
  scenes.push({ ...s, tex, floorY, actors: [...actors].sort((a, b) => a.footY - b.footY), byName: Object.fromEntries(actors.map((a) => [a.def.who, a])), inserts })
}

let cur = null
function setScene(sc) {
  if (cur === sc) return
  cur = sc
  bgLayer.removeChildren(); actLayer.removeChildren()
  const bg = new PIXI.Sprite(sc.tex); bgLayer.addChild(bg)
  for (const a of sc.actors) actLayer.addChild(a.root)
  tint.tint = TINT[sc.time] ?? 0xffffff
  sunset.visible = sc.time === 'senja'; sunset.alpha = 1
}

const curLine = (sc, t) => { let l = null; for (const z of sc.lines) if (z.t0 - 0.05 <= t && t <= z.t1 + 0.25) l = z; return l }
function mouthAt(l, t) { if (!l || l.vo || t < l.t0 || t > l.t1 + 0.05) return 'tutup'; let s = 'tutup'; for (const v of l.visemes) { if (v[0] <= t) s = v[1]; else break } return s }
const envAt = (l, t) => (l && !l.vo ? l.env[Math.floor((t - l.env_t0) * 50)] ?? 0 : 0)

function showSubs(l) {
  subBox.clear()
  if (!l) { subName.visible = subText.visible = false; return }
  subName.visible = subText.visible = true
  subName.text = l.vo ? `${l.who} (dalam hati)` : l.who
  subName.style.fill = l.vo ? 0xd9d9e6 : (NAME_COLOR[l.who.toLowerCase()] ?? 0xffffff)
  subText.text = l.text
  subText.style.fontStyle = l.vo ? 'italic' : 'normal'
  const wi = Math.max(subText.width, subName.width) + 70 * UK, hi = subText.height + subName.height + 36 * UK
  const x = (W - wi) / 2, y = H * SUB_Y - hi
  subBox.roundRect(x, y, wi, hi, 24 * UK).fill({ color: 0x0b0d1a, alpha: l.vo ? 0.45 : 0.62 })
  subName.position.set(W / 2 - subName.width / 2, y + 12 * UK)
  subText.position.set(W / 2 - subText.width / 2, y + 18 * UK + subName.height)
}

// ---------- kamera ----------
function legacyCam(sc, t) {
  const pts = [{ t: sc.t0, x: WW / 2 }]
  for (const l of sc.lines) { const a = sc.byName[l.who]; if (a) pts.push({ t: l.t0, x: WW / 2 + (a.fx - WW / 2) * 0.22 }) }
  let k = 0
  for (let i = 1; i < pts.length; i++) if (t >= pts[i].t) k = i
  let x = pts[k].x
  const nx = pts[k + 1]
  if (nx && t > nx.t - 0.5) x = pts[k].x + (nx.x - pts[k].x) * smooth((t - (nx.t - 0.5)) / 0.5)
  const p = (t - sc.t0) / (sc.t1 - sc.t0)
  return { cx: x, cy: H * 0.62, z: 1 + 0.045 * smooth(p), ay: 0.62, insert: null }
}
function shotCam(sc, t) {
  let i = 0
  for (let j = 0; j < sc.shots.length; j++) if (sc.shots[j].t <= t) i = j
  const sh = sc.shots[i], end = sc.shots[i + 1]?.t ?? sc.t1
  const p = clamp((t - sh.t) / Math.max(0.5, end - sh.t), 0, 1)
  const [kind, arg] = sh.shot.split(':')
  if (kind === 'insert') return { insert: arg, p }
  const xs = sc.actors.map((a) => a.fx)
  let cx = xs.reduce((a, b) => a + b, 0) / xs.length, cy = H / 2, z = SHOT_Z[kind] ?? 1
  const figTop = (a) => a.footY - a.figH
  if (kind === 'wide') { cy = H / 2 }
  else if (kind === 'two') { const a = sc.actors; cx = (a[0].fx + (a[1] ?? a[0]).fx) / 2; cy = figTop(a[0]) + a[0].figH * 0.52 }
  else if (kind === 'mcu' || kind === 'cu') {
    const a = sc.byName[arg]
    if (a) {
      const f = a.face()
      const lead = (W / z) * (kind === 'mcu' ? 0.08 : 0.04) * a.flip // ruang pandang ke arah wajah menghadap
      cx = f.x + lead
      cy = kind === 'cu' ? f.y + a.figH * 0.07 : f.y + a.figH * 0.2
    }
  } else if (kind === 'empty') { cx = (VERT ? 0.5 + (parseFloat(arg) - 0.5) * 0.8 : parseFloat(arg)) * WW; cy = sc.floorY - H * 0.04 }
  z *= 1 + (kind === 'cu' ? 0.05 : 0.035) * smooth(p) // dorong pelan dalam shot
  return { cx, cy, z, ay: 0.5, insert: null }
}

window.__ready = true
window.__duration = tl.duration
window.renderAt = (t) => {
  const si = Math.max(0, tl.scenes.findIndex((s) => t >= s.t0 && t < s.t1))
  const sc = t >= tl.duration ? scenes[scenes.length - 1] : scenes[si]
  setScene(sc)
  const l = curLine(sc, t)
  for (const a of sc.actors) {
    const sp = l && !l.vo && l.who === a.def.who
    a.update(sc, t, sp ? envAt(l, t) : 0, sp ? mouthAt(l, t) : 'tutup')
  }
  const cam = sc.shots && sc.shots.length ? shotCam(sc, t) : legacyCam(sc, t)
  insertLayer.removeChildren()
  if (cam.insert) {
    const c = sc.inserts[cam.insert]
    c.pivot.set(W / 2, H / 2); c.position.set(W / 2, H / 2); c.scale.set(1 + 0.05 * smooth(cam.p))
    insertLayer.addChild(c); world.visible = false
  } else {
    world.visible = true
    const vw = W / cam.z, vh = H / cam.z
    world.pivot.set(clamp(cam.cx, vw / 2, WW - vw / 2), clamp(cam.cy, vh * cam.ay, H - vh * (1 - cam.ay)))
    world.position.set(W / 2, H * cam.ay)
    world.scale.set(cam.z)
  }
  // transisi
  const nxt = scenes[scenes.indexOf(sc) + 1]
  const fin = sc.transition === 'fade' ? 1 - smooth((t - sc.t0) / 0.5) : 0
  const fout = !nxt || nxt.transition === 'fade' ? smooth((t - (sc.t1 - 0.5)) / 0.5) : 0
  fade.alpha = Math.max(fin, fout)
  // kartu judul kecil (hari)
  cardBox.clear(); cardText.visible = false
  if (sc.card && t - sc.t0 < 2.2) {
    const a = Math.min(smooth((t - sc.t0) / 0.25), 1 - smooth((t - sc.t0 - 1.8) / 0.4))
    cardText.text = sc.card; cardText.visible = true; cardText.alpha = a
    const wi = cardText.width + 60 * UK, hi = cardText.height + 24 * UK, y = H * (VERT ? 0.13 : 0.08)
    cardBox.roundRect(W / 2 - wi / 2, y, wi, hi, hi / 2).fill({ color: 0x0b0d1a, alpha: 0.6 * a })
    cardText.position.set(W / 2 - cardText.width / 2, y + 12 * UK)
  }
  // kartu penutup
  const ec = (sc.endcards || []).find((e) => t >= e.t0)
  if (ec) {
    const a = smooth((t - ec.t0) / 0.9)
    endDim.visible = endText.visible = true; endDim.alpha = 0.72 * a; endText.alpha = smooth((t - ec.t0 - 0.4) / 0.9); endText.text = ec.text
  } else endDim.visible = endText.visible = false
  showSubs(!ec && l && t >= l.t0 - 0.02 && t <= l.t1 + 0.2 ? l : null)
  app.renderer.render(app.stage)
  return true
}
window.grab = (q = 0.93) => app.canvas.toDataURL('image/jpeg', q).slice(23)
