// Canvas-painted textures for the head: skin colour + bump, eyes, hair strands, beard fibres.
import * as THREE from 'three';
import { clamp, lerp, sstep, rng, makeCanvas, noiseCanvas, grainCanvas, overlay, rgb } from './util.js';
import { EYE, DEG, U, V, invU, invV, frontPoint, eyeLids, mouthY, lipTop, lipBot, hairline, beardDensity } from './headshape.js';

export const SKIN = [222, 179, 157];
const HAIR = [40, 29, 23];

function tex(c, srgb = true, aniso = 4) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }

export function paintFace(S = 2048) {
  const R = rng(11);
  const c = makeCanvas(S), x = c.getContext('2d');
  const B = S / 2, cb = makeCanvas(B), b = cb.getContext('2d'); b.scale(0.5, 0.5);
  const PX = S * 0.0273;                           // ~pixels per cm on the front of the face
  // head (x,y) on the face front -> canvas px
  const fp = (hx, hy) => { const p = frontPoint(hx, hy); return [U(Math.atan2(p[0], p[2])) * S, (1 - V(p[1])) * S]; };
  const tp = (aDeg, y) => [U(aDeg * DEG) * S, (1 - V(y)) * S];   // (theta, y) -> px
  const blob = (ctx, px, py, rx, ry, color, a0) => { ctx.save(); ctx.translate(px, py); ctx.scale(rx, ry); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgb(...color, a0)); g.addColorStop(0.55, rgb(...color, a0 * 0.5)); g.addColorStop(1, rgb(...color, 0)); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); };
  const fblob = (hx, hy, rx, ry, color, a0, ctx = x) => { for (const s of hx === 0 ? [1] : [1, -1]) { const [px, py] = fp(s * hx, hy); blob(ctx, px, py, rx * PX, ry * PX, color, a0); } };
  const path = (ctx, pts, close) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (close) ctx.closePath(); };

  // ---- base skin ----
  x.fillStyle = rgb(...SKIN); x.fillRect(0, 0, S, S);
  b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
  fblob(0, 4.3, 5.5, 2.6, [226, 184, 160], 0.5);                // forehead lighter
  fblob(4.1, -3.3, 2.6, 2.1, [214, 140, 126], 0.42);            // rosy cheeks
  fblob(0, -3.6, 1.5, 1.9, [206, 136, 118], 0.36);               // nose
  fblob(0, -4.5, 1.1, 0.8, [204, 126, 110], 0.3);
  fblob(3.2, -0.9, 1.9, 0.9, [180, 132, 120], 0.33);            // under-eye
  fblob(3.2, 0.62, 2.0, 0.5, [176, 128, 108], 0.42);             // upper lid / brow shadow
  fblob(1.75, -0.2, 0.7, 1.1, [174, 124, 106], 0.4);            // inner eye corner
  fblob(0, -9.0, 1.6, 0.5, [180, 130, 112], 0.3);
  for (const s of [1, -1]) { const [px, py] = tp(s * 88, -1); blob(x, px, py, 2.6 * PX, 3.8 * PX, [214, 140, 122], 0.4); }  // ears' surroundings
  { const g = x.createLinearGradient(0, (1 - V(-12.5)) * S, 0, (1 - V(-21)) * S); g.addColorStop(0, rgb(200, 152, 128, 0)); g.addColorStop(0.3, rgb(196, 146, 122, 0.5)); g.addColorStop(1, rgb(202, 154, 130, 0.4)); x.fillStyle = g; x.fillRect(0, (1 - V(-12.5)) * S, S, S); }
  // under-jaw ambient shadow
  x.save(); x.filter = `blur(${S / 90}px)`; x.strokeStyle = rgb(120, 78, 62, 0.42); x.lineWidth = 1.5 * PX; x.beginPath();
  for (let a = -100; a <= 100; a += 4) { const [px, py] = tp(a, lerp(-14.2, -10.2, sstep(20, 90, Math.abs(a)))); a === -100 ? x.moveTo(px, py) : x.lineTo(px, py); } x.stroke(); x.restore();
  // mottling + pores
  const n1 = noiseCanvas(256, 24, 3, 1.6), n2 = noiseCanvas(256, 64, 5, 1.8), gr = grainCanvas(256, 9, 90, 166);
  overlay(x, n1, 'soft-light', 0.08, S / 256 / 2); overlay(x, n2, 'soft-light', 0.1, S / 256 / 6); overlay(x, gr, 'soft-light', 0.14, 1);
  overlay(b, grainCanvas(256, 4, 96, 160), 'source-over', 0.5, 1.5, 0, 0, S, S); overlay(b, n2, 'soft-light', 0.5, S / 256 / 8, 0, 0, S, S);
  // freckles / tiny marks
  for (let i = 0; i < 260; i++) { const hx = (R() - 0.5) * 11, hy = -5.5 + R() * 5.5 + (R() < 0.3 ? 4 : 0); const [px, py] = fp(hx, hy); blob(x, px, py, 1.5 + R() * 2.5, 1.5 + R() * 2.5, [150, 96, 72], 0.1 + R() * 0.16); }

  // ---- (theta, y) masks: scalp hair + beard shadow, drawn at 512 and scaled up ----
  const M = 512, mc = makeCanvas(M), mx = mc.getContext('2d'), im = mx.createImageData(M, M), d = im.data;
  const thCol = new Float32Array(M); for (let i = 0; i < M; i++) thCol[i] = Math.abs(invU((i + 0.5) / M)) / DEG;
  const nz = rng(21), jit = new Float32Array(M * M); for (let i = 0; i < M * M; i++) jit[i] = nz();
  for (let j = 0; j < M; j++) { const y = invV(1 - (j + 0.5) / M); for (let i = 0; i < M; i++) {
    const a = thCol[i], hl = hairline(a), o = (j * M + i) * 4;
    const fr = a < 80 ? 1 : 0, wob = fr * (0.2 * Math.sin(a * 0.37 + 1.3) + 0.1 * Math.sin(a * 1.1));
    const hm = y > 11.3 ? 1 : sstep(hl - 0.3 - 0.3 * fr + wob, hl + 0.6 + 0.7 * fr + wob, y + (jit[o / 4] - 0.5) * (0.25 + 0.7 * fr));
    const bd = beardDensity(a, y) * 0.3;
    if (hm > bd) { const sb = a < 85 ? sstep(-3, 1.5, y) : 1; d[o] = lerp(120, HAIR[0], sb); d[o + 1] = lerp(86, HAIR[1], sb); d[o + 2] = lerp(64, HAIR[2], sb); d[o + 3] = hm * lerp(0.55, 1, sb) * 255; }
    else { d[o] = 150; d[o + 1] = 112; d[o + 2] = 92; d[o + 3] = bd * 255; }
  } }
  mx.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(mc, 0, 0, S, S);

  // strokes helper (draws on colour + bump)
  const stroke = (px, py, ang, len, lw, color, al, bump = 200) => {
    const ex = px + Math.cos(ang) * len, ey = py + Math.sin(ang) * len;
    x.strokeStyle = rgb(...color, al); x.lineWidth = lw * LW; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
    if (bump) { b.strokeStyle = rgb(bump, bump, bump, 0.8); b.lineWidth = lw * 1.2; b.beginPath(); b.moveTo(px, py); b.lineTo(ex, ey); b.stroke(); }
  };
  const LW = Math.max(0.62, S / 2048); x.lineCap = 'round'; b.lineCap = 'round';
  // hairline roots: fine short hairs feathering into the skin, denser and longer towards the hair
  for (let i = 0; i < 20000; i++) {
    const a = (R() * 2 - 1) * 180, aa = Math.abs(a), fr = aa < 80, k = R(), dy = fr ? -0.75 + 1.9 * Math.pow(k, 0.65) : (k - 0.35) * 1.1;
    const y = hairline(aa) + dy + (fr ? 0.2 * Math.sin(aa * 0.37 + 1.3) + 0.1 * Math.sin(aa * 1.1) : 0); const [px, py] = tp(a, y);
    const up = aa < 60 ? -Math.PI / 2 + Math.sign(a) * 0.3 * R() : aa < 110 ? (a > 0 ? -0.5 : Math.PI + 0.5) : Math.PI / 2;
    const below = fr ? sstep(0.5, -0.7, dy) : 0;
    stroke(px, py, up + (R() - 0.5) * 0.5, PX * (0.12 + R() * 0.26) * (1 - 0.3 * below), (1 + R() * 1.2) * (1 - 0.5 * below), [HAIR[0] + 8 + R() * 26, HAIR[1] + 5 + R() * 18, HAIR[2] + 3 + R() * 12], (0.25 + R() * 0.5) * (1 - 0.6 * below), 0);
  }
  // short warm mid-brown stubble, drawn thin so the skin shows through; ash flecks on the chin
  const bcol = (grey) => { const r = R(); if (r < grey) { const g = 168 + R() * 50; return [g, g - 6, g - 14]; } if (r < 0.36) return [54 + R() * 18, 38 + R() * 12, 28 + R() * 8]; if (r < 0.84) return [88 + R() * 24, 62 + R() * 16, 44 + R() * 12]; return [124 + R() * 24, 92 + R() * 18, 66 + R() * 14]; };
  for (let i = 0; i < 100000; i++) {
    const a = (R() * 2 - 1) * 100, aa = Math.abs(a), y = -16 + R() * 15, dn = beardDensity(aa, y);
    if (R() > dn * 1.0) continue;
    const [px, py] = tp(a, y), sgn = Math.sign(a);
    const mous = y > -7.45 && aa < 19;
    const ang = Math.PI / 2 + (mous ? -sgn * 0.75 * sstep(0, 8, aa) : sgn * 0.55 * sstep(8, 60, aa)) + (R() - 0.5) * 0.7;
    const grey = aa < 26 && y < -9.3 ? 0.3 : y < -9.5 ? 0.1 : mous ? 0.08 : 0.04;
    stroke(px, py, ang, PX * (0.13 + R() * 0.17), 0.9 + R() * 0.8, mous ? bcol(grey).map((v) => v + 7) : bcol(grey), (mous ? 0.5 : 0.4) + R() * 0.4, 170 + R() * 80);
  }
  // ---- eyebrows ----
  const browY = (hx) => hx < 3.9 ? lerp(1.24, 1.5, sstep(1.2, 3.9, hx)) : lerp(1.5, 1.08, sstep(3.9, 5.5, hx) ** 1.3);
  const browT = (hx) => lerp(0.5, 0.15, sstep(2.8, 5.5, hx)) * sstep(1.05, 1.6, hx);
  for (const s of [1, -1]) {
    x.save(); x.filter = `blur(${S / 300}px)`; x.strokeStyle = rgb(80, 56, 42, 0.2); x.lineWidth = 0.3 * PX; x.beginPath();
    for (let hx = 1.7; hx <= 5.3; hx += 0.2) { const [px, py] = fp(s * hx, browY(hx)); hx === 1.7 ? x.moveTo(px, py) : x.lineTo(px, py); } x.stroke(); x.restore();
    for (let i = 0; i < 900; i++) {
      const hx = 1.15 + Math.pow(R(), 0.8) * 4.3, t = browT(hx); if (t < 0.03) continue;
      const off = (R() - 0.5) * t, hy = browY(hx) + off; const [px, py] = fp(s * hx, hy);
      const outw = s > 0 ? 0 : Math.PI, k = s > 0 ? 1 : -1;
      const rise = hx < 1.9 ? -0.45 : hx < 3.8 ? -0.16 - off * 0.8 : 0.3 - off * 1.2;        // inner hairs stand up, tail sweeps down
      stroke(px, py, outw + k * rise + (R() - 0.5) * 0.3, PX * (0.18 + R() * 0.22), 1.1 + R() * 1.1, [42 + R() * 24, 29 + R() * 14, 21 + R() * 10], 0.35 + R() * 0.4, 190);
    }
  }
  // ---- eyes: pocket, lash lines, crease ----
  for (const s of [1, -1]) {
    const up = [], lo = [], cr = [];
    for (let i = 0; i <= 28; i++) { const hx = EYE.x - EYE.a + 2 * EYE.a * (0.004 + 0.992 * i / 28), l = eyeLids(hx); up.push(fp(s * hx, l[1])); lo.push(fp(s * hx, l[0])); if (i > 2 && i < 28) cr.push(fp(s * hx, l[1] + 0.13 + 0.1 * Math.sin(i / 28 * Math.PI) + 0.1 * (i / 28))); }
    path(x, up.concat(lo.slice().reverse()), true); x.fillStyle = rgb(58, 26, 24); x.fill();
    { const [px, py] = fp(s * (EYE.x - EYE.a + 0.2), 0.0); blob(x, px, py, 0.3 * PX, 0.22 * PX, [190, 110, 105], 0.9); }
    x.save(); x.filter = `blur(${S / 420}px)`; path(x, cr); x.strokeStyle = rgb(110, 68, 56, 0.75); x.lineWidth = 0.1 * PX; x.stroke();
    path(x, lo); x.strokeStyle = rgb(150, 96, 88, 0.5); x.lineWidth = 0.1 * PX; x.stroke(); x.restore();
    path(x, up); x.strokeStyle = rgb(26, 16, 13, 0.95); x.lineWidth = 0.14 * PX; x.stroke();
    path(x, lo.slice(10)); x.strokeStyle = rgb(60, 36, 30, 0.6); x.lineWidth = 0.05 * PX; x.stroke();
    path(b, cr); b.strokeStyle = 'rgba(40,40,40,0.7)'; b.lineWidth = 0.08 * PX; b.stroke();
    for (let i = 0; i < 70; i++) { const k = 3 + Math.floor(R() * 25), [px, py] = up[k]; const dir = (k / 28 - 0.4) * 1.3 * s; stroke(px, py, -Math.PI / 2 + dir + (R() - 0.5) * 0.4, PX * (0.07 + R() * 0.08), 1.2, [24, 15, 12], 0.7, 0); }
    // crow's feet + smile lines
    for (let i = 0; i < 3; i++) { const [px, py] = fp(s * 4.75, -0.1 - i * 0.22), [qx, qy] = fp(s * 5.5, -0.2 - i * 0.42); for (const ct of [x, b]) { ct.strokeStyle = ct === x ? rgb(150, 100, 84, 0.22) : 'rgba(60,60,60,0.45)'; ct.lineWidth = 2; ct.beginPath(); ct.moveTo(px, py); ct.lineTo(qx, qy); ct.stroke(); } }
  }
  // ---- nose shading ----
  fblob(0.82, -5.1, 0.22, 0.12, [70, 34, 28], 0.8);                 // nostrils
  fblob(2.05, -4.25, 0.22, 0.5, [150, 92, 76], 0.4);                 // alar crease
  x.save(); x.filter = `blur(${S / 400}px)`;
  for (const s of [1, -1]) { path(x, [fp(s * 2.1, -4.6), fp(s * 2.65, -5.9), fp(s * 3.3, -7.8)]); x.strokeStyle = rgb(140, 88, 72, 0.3); x.lineWidth = 0.14 * PX; x.stroke(); }
  x.restore();
  fblob(0, -3.2, 0.3, 1.5, [230, 190, 168], 0.3);                  // bridge highlight
  // ---- lips ----
  { const top = [], bot = [], mid = [];
    for (let i = 0; i <= 30; i++) { const hx = -2.55 + 5.1 * i / 30, ax = Math.abs(hx); top.push(fp(hx, lipTop(ax))); bot.push(fp(hx, lipBot(ax))); mid.push(fp(hx * 1.04, mouthY(ax * 1.04))); }
    x.save(); x.filter = `blur(${S / 520}px)`;
    path(x, top.concat(mid.slice().reverse()), true); x.fillStyle = rgb(170, 104, 98, 0.9); x.fill();
    path(x, mid.concat(bot.slice().reverse()), true); x.fillStyle = rgb(190, 122, 114, 0.9); x.fill(); x.restore();
    fblob(0, mouthY(0) - 0.36, 1.0, 0.2, [212, 146, 136], 0.5);
    path(x, mid); x.strokeStyle = rgb(84, 40, 40, 0.95); x.lineWidth = 0.07 * PX; x.stroke();
    path(b, mid); b.strokeStyle = 'rgba(20,20,20,0.9)'; b.lineWidth = 0.08 * PX; b.stroke();
    fblob(2.68, mouthY(2.68), 0.2, 0.16, [70, 36, 32], 0.6);
    for (let i = 0; i < 70; i++) { const hx = (R() - 0.5) * 4.2, ax = Math.abs(hx), y0 = lerp(lipBot(ax), lipTop(ax), R()); const [px, py] = fp(hx, y0); for (const ct of [x, b]) { ct.strokeStyle = ct === x ? rgb(130, 70, 70, 0.22) : 'rgba(70,70,70,0.4)'; ct.lineWidth = 1.2; ct.beginPath(); ct.moveTo(px, py); ct.lineTo(px + (R() - 0.5) * 2, py + PX * 0.14); ct.stroke(); } }
  }
  // ---- ear patch (shared by both ears; f = forward cm, u = up cm from the ear centre) ----
  { const ex = 0.09 * S, ey = (1 - 0.9325) * S, sx = 0.14 * S / 4.6, sy = 0.115 * S / 7, EP = (f, u) => [ex + f * sx, ey - u * sy];
    x.save(); x.beginPath(); x.rect(0, 0, 0.2 * S, 0.135 * S); x.clip();
    x.fillStyle = rgb(214, 160, 140); x.fillRect(0, 0, 0.2 * S, 0.135 * S);
    const rim = (rho, a0, a1) => { const pts = []; for (let aD = a0; aD <= a1; aD += 6) { const a = aD * DEG, ca = Math.cos(a), sa = Math.sin(a), Hh = ca >= 0 ? 3.05 : 3.25, Wd = (sa >= 0 ? 1.85 : 1.38) * (1 + 0.2 * ca); pts.push(EP(lerp(0.3, -sa * Wd, rho), lerp(-0.15, ca * Hh, rho))); } return pts; };
    x.filter = `blur(${S / 700}px)`; x.lineCap = 'round';
    path(x, rim(0.72, -62, 196)); x.strokeStyle = rgb(128, 70, 58, 0.75); x.lineWidth = 0.32 * sx; x.stroke();            // scapha groove under the helix
    path(x, rim(0.93, -66, 200)); x.strokeStyle = rgb(236, 186, 166, 0.7); x.lineWidth = 0.3 * sx; x.stroke();             // helix rim catch-light
    path(x, rim(0.52, 20, 170)); x.strokeStyle = rgb(232, 178, 158, 0.75); x.lineWidth = 0.42 * sx; x.stroke();            // antihelix ridge
    path(x, rim(0.36, 30, 150)); x.strokeStyle = rgb(120, 62, 52, 0.6); x.lineWidth = 0.3 * sx; x.stroke();
    x.filter = 'none';
    { const [px, py] = EP(0.35, -0.25); blob(x, px, py, 0.95 * sx, 1.25 * sy, [92, 44, 38], 0.95); }                       // concha
    { const [px, py] = EP(0.1, 1.55); blob(x, px, py, 0.9 * sx, 0.6 * sy, [140, 78, 66], 0.55); }                          // triangular fossa
    { const [px, py] = EP(1.15, -0.2); blob(x, px, py, 0.4 * sx, 0.6 * sy, [236, 184, 164], 0.7); }                        // tragus
    { const [px, py] = EP(-0.2, -2.7); blob(x, px, py, 1.0 * sx, 0.8 * sy, [228, 160, 146], 0.6); }                        // lobe
    x.restore(); overlay(x, n2, 'soft-light', 0.2, 0.5, 0, 0, 0.2 * S, 0.135 * S); }
  return { map: tex(c, true, 8), bump: tex(cb, false, 4) };
}

export function paintEye() {
  const S = 256, c = makeCanvas(S), x = c.getContext('2d'), R = rng(5), m = S / 2;
  let g = x.createRadialGradient(m, m, 20, m, m, m); g.addColorStop(0, '#fbf7f2'); g.addColorStop(0.7, '#f3e9e0'); g.addColorStop(1, '#dcb4a6'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, r0 = 70 + R() * 30; x.strokeStyle = rgb(190, 90, 80, 0.12 + R() * 0.12); x.lineWidth = 1; x.beginPath(); x.moveTo(m + Math.cos(a) * 128, m + Math.sin(a) * 128); x.quadraticCurveTo(m + Math.cos(a + 0.2) * 100, m + Math.sin(a + 0.2) * 100, m + Math.cos(a + 0.1) * r0, m + Math.sin(a + 0.1) * r0); x.stroke(); }
  const ix = m, iy = m, ir = 57;
  g = x.createRadialGradient(ix, iy, 8, ix, iy, ir); g.addColorStop(0, '#96682f'); g.addColorStop(0.45, '#744c22'); g.addColorStop(0.85, '#4a2f17'); g.addColorStop(0.97, '#23170f'); g.addColorStop(1, 'rgba(40,26,18,0)');
  x.fillStyle = g; x.beginPath(); x.arc(ix, iy, ir + 2, 0, 7); x.fill();
  for (let i = 0; i < 150; i++) { const a = R() * 6.28, r1 = 20 + R() * 12, r2 = 44 + R() * 16; x.strokeStyle = R() < 0.5 ? rgb(170, 125, 66, 0.3) : rgb(50, 30, 14, 0.3); x.lineWidth = 1.1; x.beginPath(); x.moveTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1); x.lineTo(ix + Math.cos(a) * r2, iy + Math.sin(a) * r2); x.stroke(); }
  x.fillStyle = '#060404'; x.beginPath(); x.arc(ix, iy, 19, 0, 7); x.fill();
  // upper-lid shadow baked onto the ball, and a soft catch light
  g = x.createLinearGradient(0, m - 78, 0, m + 30); g.addColorStop(0, 'rgba(30,14,10,0.6)'); g.addColorStop(0.4, 'rgba(40,20,14,0.16)'); g.addColorStop(1, 'rgba(40,20,14,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  g = x.createRadialGradient(ix - 20, iy - 16, 0, ix - 20, iy - 16, 11); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  return tex(c);
}

export function paintHair() {
  const S = 512, c = makeCanvas(S), x = c.getContext('2d'), a = makeCanvas(S), ax = a.getContext('2d'), R = rng(31);
  x.fillStyle = rgb(...HAIR); x.fillRect(0, 0, S, S); ax.fillStyle = '#000'; ax.fillRect(0, 0, S, S);
  const cw = S / 4;
  for (let v = 0; v < 4; v++) {
    const dense = v < 2, x0 = v * cw;
    // alpha: body of the lock + frayed strands
    ax.save(); ax.beginPath(); ax.rect(x0, 0, cw, S); ax.clip();
    const lock = (cx, hw, len, al) => { const y0 = S * (1 + 0.02 - R() * 0.04), tx = cx + (R() - 0.5) * hw; ax.fillStyle = rgb(255, 255, 255, al); ax.beginPath(); ax.moveTo(cx + (R() - 0.5) * hw, y0); ax.quadraticCurveTo(cx + hw * 1.05, S * 0.82, cx + hw, S * 0.6); ax.quadraticCurveTo(cx + hw * 0.9, S - len * 0.75 * S, tx, S - len * S); ax.quadraticCurveTo(cx - hw * 0.9, S - len * 0.75 * S, cx - hw, S * 0.6); ax.quadraticCurveTo(cx - hw * 1.05, S * 0.82, cx + (R() - 0.5) * hw, y0); ax.fill(); };
    if (dense) { lock(x0 + cw / 2, cw * 0.44, 0.93, 1); for (let i = 0; i < 6; i++) lock(x0 + cw * (0.15 + 0.7 * R()), cw * 0.1, 0.9 + R() * 0.1, 1); }
    else { for (let i = 0; i < (v === 2 ? 7 : 5); i++) lock(x0 + cw * (0.14 + 0.72 * R()), cw * (0.05 + R() * 0.07), 0.72 + R() * 0.28, 1); }
    for (let i = 0; i < (dense ? 30 : 16); i++) { const sx = x0 + cw * (0.06 + 0.88 * R()); ax.strokeStyle = '#fff'; ax.lineWidth = 1.6 + R() * 1.6; ax.beginPath(); ax.moveTo(sx, S); ax.bezierCurveTo(sx + (R() - 0.5) * 8, S * 0.66, sx + (R() - 0.5) * 12, S * 0.33, sx + (R() - 0.5) * 16, S * (1 - (0.8 + R() * 0.2))); ax.stroke(); }
    ax.restore();
    // colour: fine strand streaks
    x.save(); x.beginPath(); x.rect(x0, 0, cw, S); x.clip();
    for (let i = 0; i < 260; i++) {
      const sx = x0 + R() * cw, r = R();
      const col = r < 0.035 ? [176, 170, 162] : r < 0.4 ? [22 + R() * 10, 16 + R() * 7, 12 + R() * 5] : r < 0.84 ? [52 + R() * 20, 38 + R() * 12, 29 + R() * 9] : [88 + R() * 26, 68 + R() * 18, 52 + R() * 12];
      x.strokeStyle = rgb(...col, 0.35 + R() * 0.5); x.lineWidth = 0.8 + R() * 1.8; x.beginPath(); x.moveTo(sx, S); x.bezierCurveTo(sx + (R() - 0.5) * 8, S * 0.66, sx + (R() - 0.5) * 10, S * 0.33, sx + (R() - 0.5) * 14, 0); x.stroke();
    }
    x.restore();
  }
  const m = tex(c, true, 4), al = tex(a, false, 4);
  return { map: m, alpha: al };
}

export function paintBeardShell() {
  const S = 128, c = makeCanvas(S), x = c.getContext('2d'), a = makeCanvas(S), ax = a.getContext('2d'), R = rng(77);
  x.fillStyle = rgb(92, 64, 46); x.fillRect(0, 0, S, S); ax.fillStyle = '#000'; ax.fillRect(0, 0, S, S);
  for (let i = 0; i < 200; i++) {
    const px = R() * S, py = R() * S, r = 1.25 + R() * 0.7, rr = R();
    const col = rr < 0.07 ? [186, 180, 170] : rr < 0.45 ? [62 + R() * 16, 44 + R() * 10, 32 + R() * 8] : [96 + R() * 28, 68 + R() * 18, 48 + R() * 12];
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      const g = ax.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ax.fillStyle = g; ax.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
      x.fillStyle = rgb(...col); x.beginPath(); x.arc(px + ox, py + oy, r * 1.3, 0, 7); x.fill();
    }
  }
  const m = tex(c, true, 2), al = tex(a, false, 2);
  for (const t of [m, al]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return { map: m, alpha: al };
}
