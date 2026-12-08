// Screenshot web/cast.html -> JPEG.  usage: node castshot.mjs stills/cast.jpg "?k=gadis,dewasa,ibuTua"
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [,, out, q = ''] = process.argv; const root = path.resolve('web');
const srv = http.createServer((r, s) => { const p = path.join(root, decodeURIComponent(r.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 2400, height: 2100 } });
pg.on('console', m => console.log('PAGE', m.text())); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/cast.html${q}`); await pg.waitForFunction(() => window.done, null, { timeout: 30000 });
await pg.screenshot({ path: out, type: 'jpeg', quality: 85 }); await b.close(); srv.close();
