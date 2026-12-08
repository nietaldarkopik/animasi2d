FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };
FACE.sad = { eye: ["small", "small"], brow: [-5, 3], mouth: "frown" };
FACE.cry = { eye: ["squeeze", "squeeze"], brow: [-6, 3], mouth: "wave" };
FACE.worried = { eye: ["dot", "dot"], brow: [-5, 2], mouth: "wave" };
FACE.blank = { eye: ["dot", "dot"], brow: [0, 0], mouth: "dash" };
FACE.strain = { eye: ["squeeze", "squeeze"], brow: [4, -3], mouth: "grin" };
FACE.talk = { eye: ["lid", "lid"], brow: [-1, -1], mouth: "o" };
FACE.wise = { eye: ["happy", "happy"], brow: [-2, -2], mouth: "smile" };

// ---------------- "Nenek vs Dunia Tanpa AI" cast (original designs) ----------------
export const OUTFITS = {
  // Raka: SMP boy, plain blue kaos, dark shorts, bare arms
  raka: { tunic: "#3f7fc4", skin: "#c98d62", hair: "#1e1714", shorts: "#3d4049", bareArms: true, noBelt: true },
  // Nenek: cream kebaya, brown batik kain, grey hair bun (konde), glasses, age lines
  nenek: { tunic: "#e6d3ad", dress: "#7a4a2e", batik: "#d8b070", skin: "#cf9a72", hair: "#d9d6cf", bun: true, glasses: true, old: true, noBelt: true, brooch: true },
  // young Nenek (sepia memories): SMP girl 1970s, white blouse, navy skirt, braids
  nenekMuda: { tunic: "#f3f0e6", dress: "#2f3e6a", skin: "#d9a47c", hair: "#1e1714", braid: true, ribbon: "#c23a3a", noBelt: true },
  // Ayah: light-blue kemeja, dark trousers, moustache
  ayah: { tunic: "#9cc3e6", pants: "#363b47", skin: "#c48a5e", hair: "#1e1714", moustache: "#2a1e18", belt: "#3a2a20", buttons: true },
  // Ibu: hijab + long dress
  ibu: { tunic: "#c9587a", dress: "#a8465f", skin: "#d9a47c", hijab: "#e8b64a", noBelt: true },
  murid: { tunic: "#f3f0e6", shorts: "#2f3e6a", skin: "#c98d62", hair: "#1e1714", bareArms: false, noBelt: true },
  murid2: { tunic: "#f3f0e6", dress: "#2f3e6a", skin: "#d9a47c", hair: "#2a1a14", noBelt: true },
  // ---- Seblak Bu Eha cast ----
  buEha: { tunic: "#c8563a", dress: "#5a3346", skin: "#cf9a72", hijab: "#7a2e3a", apron: "#f3e7c9", old: true, noBelt: true },
  tina: { tunic: "#4fa89a", pants: "#3b4466", skin: "#d9a47c", hair: "#1e1714", pony: true, noBelt: true },
  pakHaji: { tunic: "#f4f1e8", dress: "#2f5a7a", sarung: "#7fa8c8", skin: "#c48a5e", kopiah: "#f7f5ee", beard: "#d9d6cf", old: true, buttons: true, noBelt: true },
  pembeli1: { tunic: "#f3f0e6", dress: "#8a8f99", skin: "#d9a47c", hijab: "#f3f0e6", noBelt: true },
  pembeli2: { tunic: "#e0873a", shorts: "#3d4049", skin: "#b97f55", hair: "#1e1714", bareArms: true, noBelt: true },
  pembeli3: { tunic: "#6a7fc8", dress: "#3a3f5a", skin: "#d9a47c", hijab: "#3f62a8", noBelt: true },
  // ---- Asep vs Pak Sultan (kebun) ----
  asep: { tunic: "#5f8f4a", shorts: "#6b5a44", skin: "#b97f55", hair: "#1e1714", caping: "#dcb768", towel: "#f2efe4", bareArms: true, noBelt: true },
  sultan: { tunic: "#c8962a", motif: "#6a3a12", pants: "#2e2a36", skin: "#e2b088", hair: "#1e1714", moustache: "#241712", shades: true, stout: true, buttons: true, noBelt: true },
};

/** front-facing character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, light, step, hold, screen */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, light = rad(-120), step = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = O.pants ? O.pants : O.shorts || O.dress ? mix(skin, INK, 0.18) : mix(O.tunic, INK, 0.62);
  const armCol = O.bareArms ? mix(skin, INK, 0.08) : mix(O.tunic, INK, 0.28);
  p.rot = null;
  // ---- legs ----
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), (O.pants ? 7.2 : 5.8) * u, legCol);
    const shoe = O.pants ? "#2a2220" : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, shoe);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "hold": return { pts: [s, [X(10), s[1] + 0.42 * HH], [tcx + side * 0.42 * T.a, s[1] + 0.2 * HH]], front: true };
      case "chest": return { pts: [s, [X(8), s[1] + 0.4 * HH], [tcx + side * 0.18 * T.a, s[1] + 0.05 * HH]], front: true };
      case "lid": return { pts: [s, [X(8), s[1] + 0.25 * HH], [tcx + side * 0.05 * T.a, s[1] - 0.02 * HH]], front: true };
      case "pour": return { pts: [s, [X(26), s[1] + 0.1 * HH], [X(40), s[1] - 0.05 * HH]], front: false };
      case "sip": return { pts: [s, [X(12), s[1] + 0.32 * HH], [cx + side * 0.2 * H.a, hc + 0.78 * H.b]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      case "spray": return { pts: [s, [X(24), s[1] + 0.2 * HH], [X(36), s[1] + 0.12 * HH]], front: false };
      case "shrug": return { pts: [s, [X(22), s[1] + 0.12 * HH], [X(34), s[1] - 0.12 * HH]], front: false };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u); if (opts.glove) p.dot(hx, hy, 4 * u, opts.glove);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // braids behind the shoulders
  if (O.braid) for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const t = i / 6, x = cx + s * (0.86 * H.a + (i % 2 ? 2 : -2) * u), y = hc + 0.35 * H.b + t * (chin + 0.62 * HH - hc - 0.35 * H.b); p.ell(x, y, 7 * u, 9 * u, O.hair, 1.6 * u); }
    const by = chin + 0.66 * HH, bx = cx + s * 0.86 * H.a;
    p.poly([[bx, by], [bx - 9 * u, by - 6 * u], [bx - 9 * u, by + 6 * u]], O.ribbon, 1.4 * u); p.poly([[bx, by], [bx + 9 * u, by - 6 * u], [bx + 9 * u, by + 6 * u]], O.ribbon, 1.4 * u);
  }
  if (O.pony) { const px = cx + 0.78 * H.a, py = hc - 0.25 * H.b; p.ell(px + 6 * u, py + 26 * u, 13 * u, 30 * u, O.hair, ow * 0.8); }
  if (opts.tank) { const tk = rrect(tcx - 1.22 * T.a, chin - 0.16 * HH, tcx + 1.22 * T.a, torsoBot - 0.12 * HH, 18 * u);
    p.gradFill(tk, opts.tank, mul(opts.tank, SH_CLOTH), light); p.inkRing(tk, ow * 0.8, thick);
    p.poly(rrect(tcx - 0.4 * T.a, chin - 0.26 * HH, tcx + 0.4 * T.a, chin - 0.12 * HH, 4 * u), mul(opts.tank, [0.65, 0.65, 0.65]), 1.8 * u);
    p.stroke([[tcx + 0.95 * T.a, chin - 0.05 * HH], [tcx + 1.4 * T.a, chin - 0.3 * HH]], 3 * u, "#2a2a30"); p.dot(tcx + 1.4 * T.a, chin - 0.3 * HH, 5 * u, "#d42f2f"); }
  for (const a of arms) if (!a.front) drawArm(a);
  // ---- lower garment ----
  const dress = !!O.dress;
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light);
    if (O.sarung) p.clip(dp, () => { for (let k = -8; k <= 8; k++) p.stroke([[cx + k * 14 * u, chin], [cx + k * 14 * u, sole]], 3 * u, O.sarung + "aa"); for (let y = torsoBot; y < sole; y += 16 * u) p.stroke([[cx - 70 * u, y], [cx + 70 * u, y]], 3 * u, O.sarung + "aa"); });
    if (O.batik) p.clip(dp, () => { // simple kawung-ish dots + parang stripes
      for (let y = torsoBot - 0.1 * HH; y < sole; y += 15 * u) for (let x = cx - 60 * u; x < cx + 60 * u; x += 15 * u) {
        const ox = ((y / (15 * u)) | 0) % 2 ? 7.5 * u : 0; p.ell(x + ox, y, 4.2 * u, 2.6 * u, O.batik, 0, 0, 360, 45); p.ell(x + ox, y, 2.6 * u, 4.2 * u, O.batik, 0, 0, 360, 45); p.dot(x + ox, y, 1.2 * u, mul(O.dress, [0.6, 0.6, 0.6]));
      }
    });
    p.inkRing(dp, ow, thick);
  } else {
    const len = O.shorts ? 0.42 : O.pants ? 0.16 : 0.3, col = O.shorts || O.pants || O.tunic;
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + len * HH], [tcx - 1.0 * T.a, torsoBot + len * HH]];
    p.gradFill(sk, col, mul(col, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.shorts) p.stroke([[tcx, torsoBot + 0.05 * HH], [tcx, torsoBot + len * HH]], 1.6 * u, mul(col, [0.6, 0.6, 0.6]));
  }
  // ---- torso ----
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (!O.noBelt) p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.belt || "#5a3b2a", 0.05 * HH, 1.2 * u);
    if (O.buttons) { p.stroke([[tcx, chin + 0.1 * HH], [tcx, torsoBot - 0.27 * HH]], 1.4 * u, mul(O.tunic, [0.7, 0.7, 0.75])); for (let i = 0; i < 4; i++) p.dot(tcx + 3 * u, chin + 0.16 * HH + i * 0.13 * HH, 1.6 * u, "#f4f4f4"); }
    if (O.brooch) { // kebaya front opening + three brooches
      p.stroke([[tcx - 0.25 * T.a, chin + 0.02 * HH], [tcx, chin + 0.42 * HH], [tcx - 0.05 * T.a, torsoBot]], 1.6 * u, mul(O.tunic, [0.7, 0.66, 0.6]));
      for (let i = 0; i < 3; i++) p.ell(tcx - 0.01 * T.a, chin + 0.3 * HH + i * 0.12 * HH, 3 * u, 3 * u, "#d9a845", 1.2 * u);
    }
    if (O.motif) for (let y = chin - 0.1 * HH; y < torsoBot; y += 16 * u) for (let x = tcx - 1.2 * T.a; x < tcx + 1.2 * T.a; x += 16 * u) {
      const ox = ((y / (16 * u)) | 0) % 2 ? 8 * u : 0; p.ell(x + ox, y, 5 * u, 2.6 * u, O.motif, 0, 0, 360, 45); p.ell(x + ox, y, 2.6 * u, 5 * u, O.motif, 0, 0, 360, 45); p.dot(x + ox, y, 1.3 * u, "#f3d27a"); }
    if (O.buttons && O.motif) { p.stroke([[tcx, chin + 0.1 * HH], [tcx, torsoBot]], 2 * u, mul(O.tunic, [0.6, 0.6, 0.6])); }
    if (!O.hijab) p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
  });
  p.inkRing(tp, ow, thick);
  if (opts.tank) for (const sd of [-1, 1]) p.band([[tcx + sd * 0.5 * T.a, chin + 0.02 * HH], [tcx + sd * 0.62 * T.a, torsoBot - 0.2 * HH]], "#2a2a30", 5 * u, 1.2 * u);
  if (O.towel) { // small towel slung around the neck, ends hanging on the chest
    p.band(curve([tcx - 0.62 * T.a, chin + 0.04 * HH], [tcx, chin + 0.2 * HH], [tcx + 0.62 * T.a, chin + 0.04 * HH]), O.towel, 9 * u, 1.6 * u, "round");
    for (const sd of [-1, 1]) { const tw = rrect(tcx + sd * 0.42 * T.a - 7 * u, chin + 0.06 * HH, tcx + sd * 0.42 * T.a + 7 * u, chin + 0.5 * HH, 3 * u); p.poly(tw, O.towel, 1.6 * u); p.stroke([[tcx + sd * 0.42 * T.a - 6 * u, chin + 0.44 * HH], [tcx + sd * 0.42 * T.a + 6 * u, chin + 0.44 * HH]], 1.4 * u, "#c9c2b0"); } }
  if (O.apron) { const ap = [[tcx - 0.5 * T.a, chin + 0.2 * HH], [tcx + 0.5 * T.a, chin + 0.2 * HH], [tcx + 0.66 * T.a, torsoBot + 0.42 * HH], [tcx - 0.66 * T.a, torsoBot + 0.42 * HH]];
    p.gradFill(ap, O.apron, mul(O.apron, SH_CLOTH), light); p.poly(ap, null, ow * 0.7);
    p.poly(rrect(tcx - 0.3 * T.a, torsoBot - 0.05 * HH, tcx + 0.3 * T.a, torsoBot + 0.17 * HH, 3 * u), mul(O.apron, [0.9, 0.86, 0.8]), 1.6 * u); }
  if (O.hijab) { // drape over the shoulders
    const dr = ellPts(cx, chin - 0.3 * HH, 0.55 * W, 0.56 * HH, 0, 180, 0, 40);
    p.gradFill(dr, O.hijab, mul(O.hijab, SH_CLOTH), light); p.inkRing(dr, ow * 0.85, thick);
  }
  for (const a of arms) if (a.front) drawArm(a);
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (O.hijab) {
    const hood = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.13, b: H.b * 1.12 });
    p.shadedFill(hood, O.hijab, mul(O.hijab, SH_CLOTH), light, H.a); p.inkRing(hood, ow, thick);
    const fo = ellPts(cx + 4 * u * facing, hc + 6 * u, 0.8 * H.a, 0.8 * H.b, 0, 360, 0, 48);
    p.shadedFill(fo, skin, mul(skin, SH_SKIN), light, H.a); p.inkRing(fo, ow * 0.7, thick);
  } else {
    const hp = blobPts(cx, hc, H);
    if (O.bun) p.ell(cx - 4 * u, hc - H.b * 0.92, 0.42 * H.a, 0.3 * H.b, O.hair, ow * 0.8);
    if (O.hair) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  }
  if (O.beard) { const bd = blobPts(cx + 6 * u * facing, hc + 0.95 * H.b, { a: 0.42 * H.a, b: 0.42 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3); p.inkRing(bd, ow * 0.8, thick); }
  faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, O.beard || O.moustache, !!O.stout);
  if (O.kopiah) { const yb = hc - 0.55 * H.b, kp = ellPts(cx, yb, 0.84 * H.a, 0.52 * H.b, 180, 360, 0, 40); kp.push([cx + 0.84 * H.a, yb + 5 * u], [cx - 0.84 * H.a, yb + 5 * u]);
    p.shadedFill(kp, O.kopiah, mul(O.kopiah, [0.82, 0.82, 0.86]), light, H.a); p.clip(kp, () => { for (let i = -4; i <= 4; i++) p.stroke([[cx + i * 9 * u, yb - 0.45 * H.b], [cx + i * 10 * u, yb + 4 * u]], 1 * u, "#c9c6bc"); }); p.inkRing(kp, ow * 0.85, thick); }
  if (O.caping && !opts.nohat) { const yb = hc - 0.5 * H.b, ya = hc - 1.62 * H.b, hw = 1.62 * H.a;
    const cp = [...ellPts(cx, yb, hw, 0.1 * H.b, 0, 180, 0, 30), [cx, ya]];
    p.gradFill(cp, O.caping, mul(O.caping, [0.72, 0.66, 0.6]), light, 0.3);
    p.clip(cp, () => { for (let i = -7; i <= 7; i++) p.stroke([[cx, ya], [cx + i * 0.16 * hw, yb + 0.1 * H.b]], 1.2 * u, mul(O.caping, [0.72, 0.64, 0.55]));
      for (let k = 1; k <= 3; k++) { const t = k / 4; p.stroke(ellPts(cx, ya + (yb - ya) * t, hw * t, 0.1 * H.b * t, 0, 180, 0, 20), 1.3 * u, mul(O.caping, [0.68, 0.6, 0.5])); } });
    p.inkRing(cp, ow, thick); p.dot(cx, ya + 2 * u, 3 * u, mul(O.caping, [0.6, 0.5, 0.4])); }
  if (O.shades) { const fx = cx + 7 * u * facing;
    for (const sd of [-1, 1]) p.poly(rrect(fx + sd * 13 * u - 11 * u, hc - 11 * u, fx + sd * 13 * u + 11 * u, hc + 7 * u, 6 * u), "#1a1620", 2.2 * u);
    p.stroke([[fx - 3 * u, hc - 6 * u], [fx + 3 * u, hc - 6 * u]], 2.4 * u); for (const sd of [-1, 1]) p.stroke([[fx + sd * 7 * u, hc - 8 * u], [fx + sd * 10 * u, hc - 4 * u]], 1.6 * u, "#ffffff88"); }
  if (opts.tears) { const k = opts.tears; for (const sd of [-1, 1]) { const ex = cx + 7 * u * facing + sd * 14 * u, ey = hc + 2 * u; p.stroke([[ex, ey], [ex + sd * 4 * u, ey + 14 * u], [ex + sd * 2 * u, ey + 28 * u + 6 * u * Math.sin(k)]], 5 * u, "#7fc8ff"); p.dot(ex + sd * 2 * u, ey + 32 * u + 10 * u * ((k * 0.7) % 1), 3.5 * u, "#7fc8ff"); } }
  if (opts.sweat) for (const i of [0, 2]) { const sx = cx + (i - 1) * 1.02 * H.a, sy = hc - 0.35 * H.b + ((opts.sweat * 0.5 + i * 0.33) % 1) * 30 * u; p.ell(sx, sy, 5 * u, 7.5 * u, "#bfe6ff", 1.6 * u); }
  if (O.old) {
    const lc = mul(skin, [0.62, 0.55, 0.55]), fx = cx + 7 * u * facing;
    for (const s of [-1, 1]) {
      p.stroke([[fx + s * 15 * u, hc + 14 * u], [fx + s * 19 * u, hc + 24 * u]], 1.6 * u, lc);
      p.stroke([[fx + s * 25 * u, hc - 4 * u], [fx + s * 30 * u, hc - 7 * u]], 1.4 * u, lc);
    }
    p.stroke([[fx - 12 * u, hc - 0.55 * H.b], [fx + 12 * u, hc - 0.55 * H.b]], 1.3 * u, lc);
    p.stroke([[fx - 9 * u, hc - 0.47 * H.b], [fx + 9 * u, hc - 0.47 * H.b]], 1.3 * u, lc);
  }
  if (O.glasses) {
    const fx = cx + 7 * u * facing;
    for (const s of [-1, 1]) p.ell(fx + s * 13 * u, hc - 3 * u, 10.5 * u, 9 * u, null, 2.4 * u);
    p.stroke([[fx - 2.5 * u, hc - 4 * u], [fx + 2.5 * u, hc - 4 * u]], 2 * u);
  }
  p.rot = null;
  // ---- held props (drawn last, over the body) ----
  const hold = opts.hold, hand = (i) => arms[i].pts[2];

  const glove = (x, y) => { p.dot(x, y, 5.5 * u); if (opts.glove) p.dot(x, y, 4 * u, opts.glove); };
  if (hold === "spray") { // hand pump spray bottle, nozzle toward +x (screen right), liquid colour opts.liquid
    const [hx, hy] = hand(1), lq = opts.liquid || "#8a5a24";
    const bt = rrect(hx - 11 * u, hy + 4 * u, hx + 11 * u, hy + 44 * u, 6 * u);
    p.poly(bt, "#e6f2f4", 2.2 * u); p.clip(bt, () => { p.poly([[hx - 14 * u, hy + 16 * u], [hx + 14 * u, hy + 14 * u], [hx + 14 * u, hy + 46 * u], [hx - 14 * u, hy + 46 * u]], lq, 0); p.stroke([[hx - 6 * u, hy + 10 * u], [hx - 6 * u, hy + 38 * u]], 2.4 * u, "#ffffff99"); });
    p.inkRing(bt, 2.2 * u, 0);
    p.poly(rrect(hx - 6 * u, hy - 12 * u, hx + 8 * u, hy + 5 * u, 3 * u), "#2f8a4a", 2 * u);
    p.poly([[hx + 6 * u, hy - 10 * u], [hx + 20 * u, hy - 8 * u], [hx + 20 * u, hy - 3 * u], [hx + 6 * u, hy - 2 * u]], "#2f8a4a", 1.8 * u);
    p.stroke([[hx + 2 * u, hy - 2 * u], [hx + 6 * u, hy + 10 * u]], 2.4 * u, "#2f8a4a");
    glove(hx, hy);
    const k = opts.spray || 0; if (k > 0) { const g = p.g; g.save(); const ph = opts.sprayPh || 0, dy = opts.sprayDy ?? 0.15;
      for (let i = 0; i < 90; i++) { const t = ((i * 0.381 + ph) % 1), a = (i * 2.399) % 1 - 0.5, d = (6 + 115 * t) * u;
        g.globalAlpha = Math.min(1, k * 1.6) * (0.95 - 0.55 * t);
        p.ell(hx + 22 * u + d, hy - 6 * u + d * (dy * t + a * 0.6), (2.2 + 5.5 * t) * u, (2.2 + 5.5 * t) * u, i % 3 ? "#ffffff" : "#e2c48e", 0); }
      g.restore(); } }
  if (hold === "lance") { // knapsack sprayer wand (tank via opts.tank), toxic mist opts.spray
    const [hx, hy] = hand(1), ex = hx + 46 * u, ey = hy + 40 * u;
    p.stroke(curve([tcx + 0.9 * T.a, torsoBot - 0.1 * HH], [hx - 10 * u, hy + 50 * u], [hx, hy + 4 * u]), 3 * u, "#2a2a30");
    p.band([[hx - 6 * u, hy - 6 * u], [ex, ey]], "#c9ced6", 4 * u, 1.4 * u, "round");
    p.poly([[ex - 3 * u, ey - 5 * u], [ex + 8 * u, ey - 2 * u], [ex + 6 * u, ey + 7 * u], [ex - 4 * u, ey + 4 * u]], "#3a3a40", 1.4 * u);
    glove(hx, hy);
    const k = opts.spray || 0; if (k > 0) { const g = p.g; g.save(); const ph = opts.sprayPh || 0;
      for (let i = 0; i < 40; i++) { const t = ((i * 0.381 + ph) % 1), a = (i * 2.399) % 1 - 0.5, d = (8 + 80 * t) * u;
        g.globalAlpha = Math.min(1, k * 1.5) * (0.6 - 0.4 * t);
        p.ell(ex + 6 * u + d * 0.7, ey + 4 * u + d * (0.5 + a * 0.8), (6 + 16 * t) * u, (5 + 13 * t) * u, i % 3 ? "#b9e05a" : "#e2f4a0", 0); }
      g.restore(); } }
  if (hold === "sawi") { const [hx, hy] = hand(1);
    for (let i = 0; i < 7; i++) { const a = -60 + i * 20; p.stroke([[hx, hy - 4 * u], [hx + Math.sin(a * Math.PI / 180) * 26 * u, hy - 30 * u]], 3.2 * u, "#e8f2d0"); }
    for (let i = 0; i < 7; i++) { const a = -66 + i * 22, r = 34 * u; p.ell(hx + Math.sin(a * Math.PI / 180) * r, hy - 34 * u - Math.cos(a * Math.PI / 180) * r * 0.9, 16 * u, 26 * u, i % 2 ? "#5fb043" : "#4a9a36", 2 * u, 0, 360, a); }
    p.ell(hx, hy - 30 * u, 13 * u, 22 * u, "#7cc95a", 2 * u); glove(hx, hy); }
  if (hold === "pest") { // expensive imported pesticide bottle held up: dark bottle, red label with a skull
    const [hx, hy] = hand(1), x = hx, y = hy - 30 * u;
    const bt = rrect(x - 16 * u, y - 26 * u, x + 16 * u, y + 30 * u, 6 * u);
    p.poly(rrect(x - 6 * u, y - 36 * u, x + 6 * u, y - 24 * u, 2 * u), "#e8c43a", 1.8 * u);
    p.gradFill(bt, "#2c3e7a", "#1a2450", light); p.inkRing(bt, 2.4 * u, 0);
    p.poly(rrect(x - 13 * u, y - 10 * u, x + 13 * u, y + 20 * u, 3 * u), "#d42f2f", 1.4 * u);
    p.ell(x, y + 1 * u, 6.5 * u, 6 * u, "#ffffff", 0); p.poly(rrect(x - 4 * u, y + 5 * u, x + 4 * u, y + 10 * u, 1 * u), "#ffffff", 0);
    p.dot(x - 2.5 * u, y + 1 * u, 1.8 * u); p.dot(x + 2.5 * u, y + 1 * u, 1.8 * u);
    p.stroke([[x - 9 * u, y + 12 * u], [x + 9 * u, y + 18 * u]], 2.2 * u, "#ffffff"); p.stroke([[x + 9 * u, y + 12 * u], [x - 9 * u, y + 18 * u]], 2.2 * u, "#ffffff");
    p.stroke([[x - 10 * u, y - 20 * u], [x - 10 * u, y + 24 * u]], 2.4 * u, "#ffffff55");
    glove(hx, hy); }
  if (hold === "tea" || hold === "cup") { const [hx, hy] = hand(1); cupAt(p, hx, hy - 6 * u, u, opts.steam ?? (hold === "tea")); p.dot(hx + 10 * u, hy, 5 * u); }
  if (hold === "phone") { const [hx, hy] = hand(1); phoneAt(p, hx, hy - 14 * u, u, opts.screen || "#111418"); p.dot(hx, hy, 5.5 * u); }
  if (hold === "phone2") { const [ax, ay] = hand(0), [bx, by] = hand(1); const mx = (ax + bx) / 2, my = (ay + by) / 2; phoneAt(p, mx, my - 16 * u, u * 1.2, opts.screen || "#111418"); p.dot(ax, ay, 5.5 * u); p.dot(bx, by, 5.5 * u); }
  if (hold === "jar") { const [ax, ay] = hand(0), [bx, by] = hand(1); const mx = (ax + bx) / 2, my = Math.max(ay, by); jarAt(p, mx, my + 6 * u, u, opts.lid ?? 0); p.dot(ax, ay + 4 * u, 5.5 * u); if (R !== "lid") p.dot(bx, by + 4 * u, 5.5 * u); }
  if (hold === "ladle") { const [hx, hy] = hand(1); p.stroke([[hx, hy], [hx + 30 * u, hy + 46 * u]], 3 * u, "#9aa2ad"); p.ell(hx + 34 * u, hy + 52 * u, 11 * u, 6 * u, "#aeb6bf", 2 * u); p.dot(hx, hy, 5.5 * u); }
  if (hold === "bowl" || hold === "bowlEat") { const [ax, ay] = hand(0); const bx = hold === "bowl" ? (ax + hand(1)[0]) / 2 : ax + 10 * u, by = hold === "bowl" ? Math.max(ay, hand(1)[1]) : ay;
    const bw = 30 * u; p.poly([[bx - bw, by - 8 * u], [bx + bw, by - 8 * u], [bx + bw * 0.62, by + 18 * u], [bx - bw * 0.62, by + 18 * u]], "#f4f1e8", 2.4 * u);
    p.ell(bx, by - 8 * u, bw, 7 * u, opts.soup || "#d8452a", 2 * u); for (let i = 0; i < 5; i++) p.ell(bx - 18 * u + i * 9 * u, by - 9 * u + (i % 2) * 2 * u, 5 * u, 2.5 * u, "#f3d9a8", 0.8 * u);
    p.stroke([[bx - bw * 0.8, by + 2 * u], [bx + bw * 0.8, by + 2 * u]], 2 * u, "#c84a3a");
    if (opts.steam) for (const sd of [-1, 0, 1]) { const pts = []; for (let i = 0; i < 9; i++) pts.push([bx + sd * 12 * u + Math.sin(i * 0.9 + sd + (opts.steam || 0)) * 3 * u, by - 14 * u - i * 4 * u]); p.stroke(pts, 2 * u, "#ffffffbb"); }
    p.dot(ax, ay, 5.5 * u); if (hold === "bowl") p.dot(hand(1)[0], hand(1)[1], 5.5 * u);
    if (hold === "bowlEat") { const [hx, hy] = hand(1); p.stroke([[hx, hy], [hx - 4 * u, hy + 22 * u]], 2.6 * u, "#c9ced6"); p.ell(hx - 4 * u, hy + 4 * u, 5 * u, 3.5 * u, "#c9ced6", 1.2 * u); p.dot(hx, hy + 8 * u, 5.5 * u); } }
  if (hold === "kerupuk") { const [hx, hy] = hand(1); const kk = opts.kenyal || 0, kx = hx + 4 * u, ky = hy - 22 * u;
    if (kk < 0.5) { p.poly(rrect(kx - 16 * u, ky - 12 * u, kx + 16 * u, ky + 12 * u, 4 * u), "#f2b8c8", 2.2 * u); p.stroke([[kx - 10 * u, ky - 4 * u], [kx + 10 * u, ky + 2 * u]], 1.4 * u, "#d88aa0"); }
    else { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; pts.push([kx + Math.cos(a) * (22 + 4 * Math.sin(a * 5)) * u, ky + 4 * u + Math.sin(a) * (14 + 3 * Math.cos(a * 4)) * u]); } p.poly(pts, "#f6dcc0", 2.2 * u); p.stroke([[kx - 12 * u, ky + 2 * u], [kx, ky + 8 * u], [kx + 12 * u, ky + 2 * u]], 1.4 * u, "#d9b48a"); }
    p.dot(hx, hy, 5.5 * u); }
  if (hold === "spoon") { const [hx, hy] = hand(1); p.stroke([[hx, hy], [hx - 3 * u, hy + 24 * u]], 2.6 * u, "#c9ced6"); p.ell(hx - 2 * u, hy + 2 * u, 6 * u, 4 * u, "#c9ced6", 1.2 * u); if (opts.rice) p.ell(hx - 2 * u, hy, 5 * u, 3 * u, "#ffffff", 0.8 * u); p.dot(hx, hy + 9 * u, 5.5 * u); }
  if (hold === "glass") { const [hx, hy] = hand(1); const x = hx, y = hy - 8 * u; p.poly([[x - 12 * u, y - 18 * u], [x + 12 * u, y - 18 * u], [x + 10 * u, y + 14 * u], [x - 10 * u, y + 14 * u]], "#e6f6fa", 2.2 * u); p.poly([[x - 11 * u, y - 6 * u], [x + 11 * u, y - 6 * u], [x + 10 * u, y + 13 * u], [x - 10 * u, y + 13 * u]], "#9fd4ff", 0); p.stroke([[x - 7 * u, y - 14 * u], [x - 6 * u, y + 8 * u]], 2 * u, "#ffffffaa"); p.dot(hx + 9 * u, hy, 5.5 * u); }
  if (hold === "kettle") { const [hx, hy] = hand(1); kettleAt(p, hx, hy, u, opts.tip || 0); p.dot(hx, hy, 5.5 * u); }
  if (hold === "book") { const [ax, ay] = hand(0), [bx, by] = hand(1); const mx = (ax + bx) / 2, my = (ay + by) / 2; p.poly(rrect(mx - 34 * u, my - 24 * u, mx + 34 * u, my + 18 * u, 3 * u), "#f4efe0", 2.4 * u); p.stroke([[mx, my - 24 * u], [mx, my + 18 * u]], 1.6 * u); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.stroke([[mx + s * 6 * u, my - 14 * u + i * 8 * u], [mx + s * 28 * u, my - 14 * u + i * 8 * u]], 1.1 * u, "#8a90a8"); p.dot(mx - 34 * u, my + 16 * u, 5.5 * u); p.dot(mx + 34 * u, my + 16 * u, 5.5 * u); }
};

const cupAt = (p, x, y, u, steam) => {
  p.ell(x, y + 12 * u, 20 * u, 5 * u, "#f2efe6", 2 * u);
  p.poly([[x - 13 * u, y - 10 * u], [x + 13 * u, y - 10 * u], [x + 10 * u, y + 10 * u], [x - 10 * u, y + 10 * u]], "#f7f3ea", 2.2 * u);
  p.ell(x, y - 10 * u, 13 * u, 3.5 * u, "#9a5a2a", 1.6 * u);
  p.arc(x + 14 * u, y - 1 * u, 5 * u, 6 * u, -80, 80, 2.2 * u);
  p.stroke([[x - 8 * u, y - 2 * u], [x - 6 * u, y + 6 * u]], 1.6 * u, "#c84a3a");
  if (steam) for (const s of [-1, 1]) { const pts = []; for (let i = 0; i < 10; i++) pts.push([x + s * 5 * u + Math.sin(i * 0.9 + s) * 3 * u, y - 14 * u - i * 3 * u]); p.stroke(pts, 1.8 * u, "#ffffffcc"); }
};
const phoneAt = (p, x, y, u, screen) => {
  p.poly(rrect(x - 9 * u, y - 16 * u, x + 9 * u, y + 16 * u, 3 * u), "#2a2c33", 2 * u);
  p.poly(rrect(x - 7 * u, y - 13.5 * u, x + 7 * u, y + 13.5 * u, 1.5 * u), screen, 0);
};
const jarAt = (p, x, y, u, lid) => {
  const pts = rrect(x - 17 * u, y - 18 * u, x + 17 * u, y + 20 * u, 6 * u);
  p.poly(pts, "#cfe6ee", 2.4 * u);
  p.clip(pts, () => { p.poly([[x - 20 * u, y - 4 * u], [x + 20 * u, y - 8 * u], [x + 20 * u, y + 22 * u], [x - 20 * u, y + 22 * u]], "#c2301f", 0); for (let i = 0; i < 6; i++) p.dot(x - 12 * u + i * 5 * u, y + 2 * u + (i % 3) * 5 * u, 1.6 * u, "#f0a050"); p.stroke([[x - 11 * u, y - 14 * u], [x - 11 * u, y + 14 * u]], 3 * u, "#ffffff88"); });
  p.inkRing(pts, 2.4 * u, 0);
  const ly = y - 22 * u - lid * 12 * u, lr = lid * 12;
  const lp = rotPts(rrect(x - 18 * u, ly - 5 * u, x + 18 * u, ly + 5 * u, 2.5 * u), rad(lr), x, ly);
  p.poly(lp, "#d9a845", 2.2 * u);
  for (let i = -3; i <= 3; i++) p.stroke(rotPts([[x + i * 4.5 * u, ly - 4 * u], [x + i * 4.5 * u, ly + 4 * u]], rad(lr), x, ly), 1 * u, "#9a7426");
};
const kettleAt = (p, x, y, u, tip) => {
  const g = p.g; g.save(); g.translate(x, y); g.rotate(-tip * 0.6); g.translate(-x, -y);
  const by = y + 26 * u;
  p.poly([[x + 6 * u, by - 10 * u], [x + 40 * u, by - 20 * u], [x + 44 * u, by - 26 * u], [x + 12 * u, by + 2 * u]], "#9aa2ad", 2 * u);
  p.ell(x - 10 * u, by, 24 * u, 18 * u, "#aeb6bf", 2.4 * u);
  p.ell(x - 10 * u, by - 18 * u, 8 * u, 3 * u, "#7f8790", 1.6 * u);
  p.arc(x - 10 * u, by - 14 * u, 18 * u, 16 * u, 200, 340, 2.6 * u);
  g.restore();
};

/** ZZZ */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
/** text bubble / label card: lines of bold text in a rounded box. centred at design (300, 500) */
export const fxText = (p, lines, o = {}) => {
  const g = p.g, { fs = 64, bg = "#fffdf4", fg = INK, pad = 26, w = 0, alpha = 1, hi = null } = o;
  g.save(); g.globalAlpha = alpha; g.font = `900 ${fs}px "Segoe UI", Arial`; g.textAlign = "center"; g.textBaseline = "middle";
  const tw = w || Math.max(...lines.map((l) => g.measureText(l).width)) + pad * 2, th = lines.length * fs * 1.15 + pad * 1.4;
  const x0 = 300 - tw / 2, y0 = 500 - th / 2;
  if (bg) p.poly(rrect(x0, y0, x0 + tw, y0 + th, 22), bg, 7);
  lines.forEach((l, i) => { const y = y0 + pad * 0.7 + fs * 1.15 * (i + 0.5); if (!bg || o.stroke) { g.lineJoin = "round"; g.lineWidth = o.sw || fs * 0.16; g.strokeStyle = o.stroke || INK; g.strokeText(l, 300, y); } g.fillStyle = hi && hi[i] ? hi[i] : fg; g.fillText(l, 300, y); });
  g.restore();
};
/** spray mist cone, nozzle at left (x 40, y 430), fans out to the right and down. k 0..1 strength, ph 0..1 loop */
export const fxMist = (p, k, ph = 0, cols = ["#ffffff", "#e2c48e"], spread = 1, am = 1) => {
  const g = p.g; g.save();
  const cx = 0.64, cy = 0.77; // aim: down-right
  for (let i = 0; i < 130; i++) { const t = ((i * 0.381 + ph) % 1), a = (i * 2.399) % 1 - 0.5, d = 6 + 380 * t, w = a * 0.75 * d * spread;
    g.globalAlpha = Math.min(1, k * am * (0.75 - 0.5 * t));
    const r = (3 + 13 * t) * spread; p.ell(40 + d * cx - w * cy, 430 + d * cy + w * cx, r, r * 0.9, cols[i % 3 ? 0 : 1], 0); }
  g.globalAlpha = k * 0.12; p.poly([[40, 430], [40 + 380 * cx + 110 * cy, 430 + 380 * cy - 110 * cx], [40 + 380 * cx - 110 * cy, 430 + 380 * cy + 110 * cx]], "#ffffff", 0);
  g.restore();
};
/** caterpillar swarm crawling on leaves (lower part of card). t = frame */
export const fxSwarm = (p, t, n = 8, seed = 1) => {
  for (let i = 0; i < n; i++) { const dir = (i + seed) % 2 ? 1 : -1, x0 = 70 + ((i * 137 + seed * 53) % 460), y = 740 + ((i * 71 + seed * 31) % 210);
    const x = x0 + dir * ((t * 0.9 + i * 13) % 40);
    for (let k = 4; k >= 0; k--) { const px = x - dir * k * 15, py = y - Math.abs(Math.sin(t * 0.35 + k * 0.9 + i)) * 6;
      p.ell(px, py, k ? 12 : 14, k ? 12 : 14, k % 2 ? "#8fd14f" : "#6cbf38", 3.2); }
    const hx = x, hy = y - Math.abs(Math.sin(t * 0.35 + i)) * 6; p.dot(hx + dir * 5, hy - 3, 2.6, "#241726"); p.stroke([[hx + dir * 4, hy - 13], [hx + dir * 9, hy - 24]], 2.2); }
};
/** steam puffs (t 0..1 loop) */
export const fxSteam = (p, t) => {
  const g = p.g; g.save();
  for (let i = 0; i < 5; i++) { const k = (t + i / 5) % 1; g.globalAlpha = Math.min(1, k * 4) * (1 - k) * 0.85; p.ell(300 + Math.sin(k * 7 + i) * 50, 800 - k * 600, 40 + k * 70, 34 + k * 60, "#ffffff", 0); }
  g.restore();
};
/** outward arrows (expansion) around centre, t = 0..1 grow */
export const fxArrows = (p, t, col = "#e8402a", n = 6, r0 = 120) => {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = r0 + t * 70, x = 300 + Math.cos(a) * r, y = 500 + Math.sin(a) * r * 0.45, x2 = 300 + Math.cos(a) * (r + 90), y2 = 500 + Math.sin(a) * (r + 90) * 0.45;
    p.band([[x, y], [x2, y2]], col, 16, 4, "round");
    const ang = Math.atan2(y2 - y, x2 - x); p.poly([[x2 + Math.cos(ang) * 34, y2 + Math.sin(ang) * 34], [x2 + Math.cos(ang + 2.3) * 26, y2 + Math.sin(ang + 2.3) * 26], [x2 + Math.cos(ang - 2.3) * 26, y2 + Math.sin(ang - 2.3) * 26]], col, 4);
  }
};
export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };
