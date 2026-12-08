import re, sys
p = 'C:/wamp64/www/animasi2d/film/foto3d/web/main.js'
s = open(p, encoding='utf8').read()

assert 'SMP HARAPAN BANGSA' in s
s = s.replace('SMP HARAPAN BANGSA', 'SMA HARAPAN BANGSA')

STUDIO = r'''// === STUDIO (sisipan album/foto): meja kayu datar di x = STX; kanvas 768x1280 digambar story.js (worldAt().photo) ===
const STX = 800;
const STUDIO = new THREE.Group(); STUDIO.position.set(STX, 0, 0); world.add(STUDIO);
{ const d = add(new THREE.PlaneGeometry(4, 4), toon({ color: '#b98a58' }), 0, -0.002, 0, STUDIO, { cast: false }); d.rotation.x = -Math.PI / 2;
  for (let i = -7; i <= 7; i++) { const st = add(new THREE.PlaneGeometry(4, 0.01), toon({ color: '#8f6338' }), 0, 0.0, i * 0.27, STUDIO, { cast: false }); st.rotation.x = -Math.PI / 2; } }
const PHO_C = document.createElement('canvas'); PHO_C.width = 768; PHO_C.height = 1280; const PHO_T = ctex(PHO_C);
const PHO = add(new THREE.PlaneGeometry(0.36, 0.6), toon({ map: PHO_T }), 0, 0.004, 0, STUDIO, { cast: false }); PHO.rotation.x = -Math.PI / 2;
const phoState = { k: '' };
function photoUpdate(S) { const p = S.photo; if (!p || p.key === phoState.k) return; phoState.k = p.key;
  const g = PHO_C.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.globalAlpha = 1; g.clearRect(0, 0, 768, 1280); p.draw(g); PHO_T.needsUpdate = true; }

'''
mark = '// ---------- bekal (prop datar bertekstur kanvas'
assert mark in s
s = s.replace(mark, STUDIO + mark, 1)

old = "LAB.visible = S.set === 'lab'; if (S.set === 'lab') labUpdate(S);"
assert old in s
s = s.replace(old, old + " STUDIO.visible = S.set === 'studio'; if (S.set === 'studio') photoUpdate(S);", 1)

DRAWS = r'''Object.assign(DRAW, {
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
'''
mark2 = 'const ovC = document.createElement'
assert mark2 in s
s = s.replace(mark2, DRAWS + mark2, 1)
open(p, 'w', encoding='utf8').write(s)
print('ok', len(s))

# prep_chars extras
q = 'C:/wamp64/www/animasi2d/film/foto3d/prep_chars.py'
t = open(q, encoding='utf8').read()
if 'EXTRA' not in t:
    t = t.replace('    for k, u in used.items():', "    EXTRA = {'uki': ['senang'], 'seni': ['mengantuk'], 'arum': ['senang', 'netral'], 'riska': ['netral']}  # kepala untuk polaroid album\n    for k, ex in EXTRA.items():\n        if k in used: used[k]['expr'].update(ex)\n    for k, u in used.items():", 1)
    open(q, 'w', encoding='utf8').write(t)
print('prep ok', 'EXTRA' in t)
