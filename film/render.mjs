// Render film: Chrome (WebGL via GPU) -> frame JPEG -> FFmpeg (QSV di iGPU Intel bila tersedia).
// Pakai: node film/render.mjs naskah-slug [--res 1280x720] [--fps 24] [--from 0] [--to 30] [--scene N] [--cool 0] [--png frame.png --at 12.5]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const a = process.argv.slice(2)
const slug = a[0]
const opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d }
const [W, H] = opt('res', '1280x720').split('x').map(Number)
const FPS = +opt('fps', 24)
const cool = +opt('cool', 0)
const out = path.join(ROOT, 'film', 'out', slug)
const tl = JSON.parse(fs.readFileSync(path.join(out, 'timeline.json'), 'utf8'))
let t0 = +opt('from', 0), t1 = +opt('to', tl.duration)
if (opt('scene')) { const s = tl.scenes[+opt('scene')]; t0 = s.t0; t1 = s.t1 }
const pngAt = opt('at'), pngOut = opt('png')

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]))
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' })
  fs.createReadStream(p).pipe(res)
}).listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))
const port = server.address().port

const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
const browser = await puppeteer.launch({
  executablePath: chrome, headless: true, protocolTimeout: 0,
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `--window-size=${W},${H}`],
})
const page = await browser.newPage()
await page.setViewport({ width: W, height: H })
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.error('[halaman]', m.text().slice(0, 300)) })
page.on('response', (r) => { if (r.status() >= 400) console.error('[404]', r.url()) })
page.on('pageerror', (e) => console.error('[halaman] ERR', String(e).slice(0, 400)))
await page.goto(`http://127.0.0.1:${port}/film/stage/index.html?w=${W}&h=${H}&timeline=/film/out/${slug}/timeline.json`)
await page.waitForFunction('window.__ready === true', { timeout: 180000 })
const gpu = await page.evaluate('window.__gpu')
console.log('GPU renderer:', gpu)
if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) && !a.includes('--allow-cpu')) {
  console.error('ABORT: WebGL jatuh ke CPU (software). Tambah --allow-cpu jika memang mau.'); await browser.close(); server.close(); process.exit(2)
}

const ats = opt('ats')
if (ats) { // QC: banyak frame -> folder
  const dir = opt('pngdir'); fs.mkdirSync(dir, { recursive: true })
  for (const x of ats.split(',')) fs.writeFileSync(path.join(dir, `t${String(x).padStart(6, '0')}.jpg`), Buffer.from(await page.evaluate((t) => { window.renderAt(t); return window.grab(0.9) }, +x), 'base64'))
  console.log('frames ->', dir); await browser.close(); server.close(); process.exit(0)
}
if (pngAt) {
  fs.writeFileSync(pngOut, Buffer.from(await page.evaluate((t) => { window.renderAt(t); return window.grab(0.95) }, +pngAt), 'base64'))
  console.log('frame ->', pngOut); await browser.close(); server.close(); process.exit(0)
}

const target = opt('out', path.join(out, `${slug}${opt('scene') ? '_scene' + opt('scene') : ''}${opt('from') || opt('to') ? '_part' : ''}.mp4`))
// potong audio sesuai rentang
const wav = path.join(out, 'audio.wav')
const enc = opt('enc', 'auto')
function ffArgs(codec) {
  const v = codec === 'qsv' ? ['-c:v', 'h264_qsv', '-global_quality', '20', '-look_ahead', '0', '-pix_fmt', 'nv12'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-threads', '2', '-pix_fmt', 'yuv420p']
  return ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-ss', String(t0), '-t', String(t1 - t0), '-i', wav,
    ...v, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', target]
}
let codec = enc === 'auto' ? 'qsv' : enc
if (codec === 'qsv') { // uji cepat apakah QSV benar-benar jalan di mesin ini
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=640x360:d=0.2', '-c:v', 'h264_qsv', '-f', 'null', '-'])
  if (r.status !== 0) { console.log('QSV tidak tersedia -> libx264 (2 thread)'); codec = 'x264' }
}
console.log('encoder:', codec === 'qsv' ? 'h264_qsv (GPU Intel)' : 'libx264')
const ff = spawn('ffmpeg', ffArgs(codec), { stdio: ['pipe', 'inherit', 'inherit'] })
let ffDead = false; ff.on('exit', (c) => { ffDead = true; if (c) console.error('ffmpeg exit', c) })
ff.stdin.on('error', () => {})

const n = Math.round((t1 - t0) * FPS)
const started = Date.now()
for (let i = 0; i < n; i++) {
  const t = t0 + i / FPS
  const b64 = await page.evaluate((t) => { window.renderAt(t); return window.grab(0.93) }, t)
  if (ffDead) throw new Error('ffmpeg berhenti lebih awal')
  if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r))
  if (cool) await new Promise((r) => setTimeout(r, cool))
  if (i % (FPS * 5) === 0) { const el = (Date.now() - started) / 1000; console.log(`frame ${i}/${n}  ${(i / Math.max(el, 0.01)).toFixed(1)} fps  sisa ~${Math.round(((n - i) / Math.max(i / el, 0.01)))} dtk`) }
}
ff.stdin.end()
await new Promise((r) => ff.once('exit', r))
await browser.close(); server.close()
console.log('selesai ->', target, `(${((Date.now() - started) / 1000).toFixed(0)} dtk)`)
