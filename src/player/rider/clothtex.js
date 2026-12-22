// Canvas-painted garment atlases (top + bottom), one pair per outfit.
import * as THREE from 'three';
import { clamp, lerp, rng, makeCanvas, noiseCanvas, grainCanvas, overlay, rgb, hex } from './util.js';
import { TOP, BOT } from './body.js';

let N1, N2, GR;
const noises = () => { if (!N1) { N1 = noiseCanvas(256, 12, 41, 1.7); N2 = noiseCanvas(256, 48, 43, 1.8); GR = grainCanvas(256, 47, 60, 196); } };
const pat = (w, h, fn) => { const c = makeCanvas(w, h), x = c.getContext('2d'); fn(x); return c; };
const PATS = {};
function pattern(x, kind) {
  if (!PATS[kind]) PATS[kind] = ({
    denim: () => pat(6, 6, (c) => { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.2; for (let i = -6; i < 12; i += 3) { c.beginPath(); c.moveTo(i, 6); c.lineTo(i + 6, 0); c.stroke(); } }),
    twill: () => pat(4, 4, (c) => { c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 0.8; for (let i = -4; i < 8; i += 2) { c.beginPath(); c.moveTo(i, 4); c.lineTo(i + 4, 0); c.stroke(); } }),
    canvas: () => pat(4, 4, (c) => { c.fillStyle = 'rgba(255,255,255,0.42)'; c.fillRect(0, 0, 2, 2); c.fillRect(2, 2, 2, 2); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(2, 0, 2, 2); }),
    knit: () => pat(5, 4, (c) => { c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0, 1.4, 4); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(2.4, 0, 1.4, 4); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 3, 5, 1); }),
    chunky: () => pat(14, 6, (c) => { const g = c.createLinearGradient(0, 0, 14, 0); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.3, 'rgba(255,255,255,0.35)'); g.addColorStop(0.6, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(0,0,0,0.75)'); c.fillStyle = g; c.fillRect(0, 0, 14, 6); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 5, 14, 1); }),
    quilt: () => pat(44, 44, (c) => { const g = c.createRadialGradient(22, 22, 2, 22, 22, 30); g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0.1)'); c.fillStyle = g; c.fillRect(0, 0, 44, 44); c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 22); c.lineTo(22, 0); c.lineTo(44, 22); c.lineTo(22, 44); c.closePath(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.stroke(); }),
  }[kind])();
  return x.createPattern(PATS[kind], 'repeat');
}
function fabric(x, r, color, kind, R) {
  noises(); const [x0, y0, w, h] = r;
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip();
  x.fillStyle = hex(color); x.fillRect(x0, y0, w, h);
  const P = (k, a) => { x.globalAlpha = a; x.fillStyle = pattern(x, k); x.fillRect(x0, y0, w, h); x.globalAlpha = 1; };
  if (kind === 'denim') { P('denim', 0.2); for (let i = 0; i < w * 0.5; i++) { x.fillStyle = rgb(255, 255, 255, 0.03 + R() * 0.07); x.fillRect(x0 + R() * w, y0 + R() * h, 1, 20 + R() * 120); } }
  else if (kind === 'twill') P('twill', 0.12);
  else if (kind === 'canvas') P('canvas', 0.14);
  else if (kind === 'knit') P('knit', 0.3);
  else if (kind === 'chunky') P('chunky', 0.5);
  else if (kind === 'quilt') P('quilt', 0.75);
  else if (kind === 'leather') { for (let i = 0; i < w * h / 2600; i++) { const px = x0 + R() * w, py = y0 + R() * h, a = R() * 6.28, l = 8 + R() * 30; x.strokeStyle = R() < 0.5 ? rgb(255, 255, 255, 0.05 + R() * 0.07) : rgb(0, 0, 0, 0.2); x.lineWidth = 0.8 + R() * 1.5; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + R() * 6, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } }
  else if (kind === 'camo') { const cols = [0x6f7a3e, 0x4d5a2c, 0x7a5a34, 0x3a3f26]; for (let i = 0; i < w * h / 900; i++) { const px = x0 + R() * w, py = y0 + R() * h; x.fillStyle = hex(cols[Math.floor(R() * 4)], 0.95); x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, rr = 7 + R() * 16; k ? x.lineTo(px + Math.cos(a) * rr * 1.3, py + Math.sin(a) * rr) : x.moveTo(px + rr * 1.3, py); } x.fill(); } P('canvas', 0.12); }
  x.restore();
  const sl = kind === 'suede' ? 0.26 : kind === 'leather' ? 0.18 : 0.07;
  overlay(x, N1, 'soft-light', sl, 1.6, x0, y0, w, h); overlay(x, N2, 'soft-light', 0.1, 0.6, x0, y0, w, h);
  overlay(x, GR, 'soft-light', kind === 'suede' ? 0.5 : kind === 'leather' ? 0.08 : kind === 'jersey' ? 0.06 : 0.22, 1, x0, y0, w, h);
}
// detail helpers
const line = (x, pts, color, lw, dash) => { x.save(); x.strokeStyle = color; x.lineWidth = lw; x.lineJoin = 'round'; if (dash) x.setLineDash(dash); x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); x.restore(); };
function seam(x, pts, st, twin = 0) { // dark groove + stitching
  line(x, pts, 'rgba(0,0,0,0.3)', 2.2); line(x, pts.map((p) => [p[0] + 1.5, p[1] + 1.5]), 'rgba(255,255,255,0.12)', 1.2);
  if (st) { const off = (d) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; }); line(x, off(3.5), st, 1.3, [3.5, 2.5]); if (twin) line(x, off(3.5 + twin), st, 1.3, [3.5, 2.5]); }
}
const rect = (x0, y0, w, h) => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0]];
function shade(x, cx, cy, rx, ry, dark, a) { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const c = dark ? '0,0,0' : '255,255,255'; g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
function button(x, px, py, r, color, metal) { shade(x, px + 1, py + 2, r * 1.7, r * 1.7, true, 0.45); x.fillStyle = hex(color); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.strokeStyle = metal ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.35)'; x.lineWidth = 1; x.stroke(); shade(x, px - r * 0.3, py - r * 0.3, r * 0.7, r * 0.7, false, metal ? 0.9 : 0.45); if (!metal) { x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(px - 1.5, py - 0.5, 1, 1); x.fillRect(px + 0.5, py - 0.5, 1, 1); } }
function folds(x, R, x0, y0, w, h, n, horiz, a = 0.16) { x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.filter = 'blur(7px)'; for (let i = 0; i < n; i++) { const px = x0 + R() * w, py = y0 + R() * h, l = 30 + R() * 90; x.strokeStyle = R() < 0.55 ? rgb(0, 0, 0, a * (0.6 + R())) : rgb(255, 255, 255, a * 0.8 * (0.5 + R())); x.lineWidth = 3 + R() * 7; x.beginPath(); if (horiz) { x.moveTo(px - l / 2, py); x.quadraticCurveTo(px, py + (R() - 0.5) * 22, px + l / 2, py + (R() - 0.5) * 16); } else { x.moveTo(px, py - l / 2); x.quadraticCurveTo(px + (R() - 0.5) * 22, py, px + (R() - 0.5) * 16, py + l / 2); } x.stroke(); } x.restore(); }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// =============== TOP ===============
export function paintTop(s) {
  const S = 1024, c = makeCanvas(S), x = c.getContext('2d'), R = rng(s.seed || 5), t = s.top, inn = s.inner;
  const tx = (u) => u * S, ty = (y) => S * (1 - (TOP.TORSO[1] + (TOP.TORSO[3] - TOP.TORSO[1]) * (y - TOP.TY0) / (TOP.TY1 - TOP.TY0)));
  const M = S * 0.58 / 0.72;                                   // px per metre (vertical) on the torso
  const st = hex(t.stitch ?? 0xd8c8a0, 0.75), col = t.color, hem = t.hem ?? 1.02;
  const TR = [0, 0, S, S * 0.58 + 2];
  fabric(x, TR, col, t.fabric, R);
  // drape + ambient shading
  folds(x, R, 0, ty(1.3), S, ty(hem) - ty(1.3), 26, false, 0.1); folds(x, R, 0, ty(1.14), S, ty(hem) - ty(1.14), 22, true, t.tucked ? 0.16 : 0.08);
  for (const u of [0.25, 0.75]) { shade(x, tx(u), ty(1.38), 60, 90, true, 0.3); }                        // armpits
  { const g = x.createLinearGradient(0, ty(1.5), 0, ty(1.42)); g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, ty(1.52), S, ty(1.42) - ty(1.52)); }
  seam(x, [[tx(0.25), ty(1.36)], [tx(0.25), ty(hem)]], null); seam(x, [[tx(0.75), ty(1.36)], [tx(0.75), ty(hem)]], null);
  const yoke = (y0, dip) => { const pts = []; for (let u = 0; u <= 1.001; u += 0.02) { const bk = Math.abs(u - 0.5) * 2; pts.push([tx(u), ty(y0 + dip * Math.sin(bk * Math.PI))]); } return pts; };
  const k = t.kind, cx = tx(0.5);
  const pocket = (u, yTop, w, h, o = {}) => { const px = tx(u) - w / 2, py = ty(yTop); shade(x, tx(u), py + h / 2, w * 0.8, h * 0.8, true, 0.14);
    const pts = o.point ? [[px, py], [px + w, py], [px + w, py + h * 0.86], [px + w / 2, py + h], [px, py + h * 0.86], [px, py]] : rect(px, py, w, h); seam(x, pts, st, o.twin ? 3 : 0);
    if (o.flap) { const fh = o.flap * h; x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(px - 2, py + fh, w + 4, 5); const fp = o.flapPoint ? [[px - 2, py - 3], [px + w + 2, py - 3], [px + w + 2, py + fh * 0.75], [px + w / 2, py + fh * 1.15], [px - 2, py + fh * 0.75], [px - 2, py - 3]] : rect(px - 2, py - 3, w + 4, fh + 3); seam(x, fp, st); if (o.btn !== undefined) button(x, tx(u), py + fh * (o.flapPoint ? 0.72 : 0.55), 4.5, o.btn, o.metal); }
    else if (o.btn !== undefined) button(x, tx(u), py + 12, 4.5, o.btn, o.metal); };
  const placket = (w, btn, y0, y1, n, metal, r = 4.6) => { seam(x, [[cx - w / 2, ty(1.52)], [cx - w / 2, ty(hem)]], st); seam(x, [[cx + w / 2, ty(hem)], [cx + w / 2, ty(1.52)]], st); for (let i = 0; i < n; i++) button(x, cx, ty(lerp(y0, y1, i / (n - 1))), r, btn, metal); };
  const edge = (w, btnSide, btn, n, y0, y1, metal) => { for (const sgn of [-1, 1]) { const ex = (y) => cx + sgn * (4 + S * 0.004); seam(x, [[cx + sgn * w, ty(1.5)], [cx + sgn * w, ty(hem)]], st); } if (n) for (let i = 0; i < n; i++) button(x, cx + btnSide * w * 0.5, ty(lerp(y0, y1, i / (n - 1))), 4.6, btn, metal); };
  if (k === 'shirt') {
    seam(x, yoke(1.43, -0.012), st); placket(30, t.buttons ?? 0xcfc6b4, 1.43, hem + 0.05, 5, t.metalBtn);
    pocket(0.5 - 0.105, 1.345, 100, 118, { point: true, twin: true });
    for (let i = 0; i < 40; i++) { x.fillStyle = rgb(255, 255, 255, 0.03 + R() * 0.04); x.fillRect(R() * S, ty(1.5) + R() * (ty(hem) - ty(1.5)), 2 + R() * 3, 30 + R() * 80); }
  } else if (k === 'overshirt') {
    seam(x, yoke(1.44, -0.01), st); edge(26, -1, 0x1c1c1c, 5, 1.4, hem + 0.06);
    for (const sgn of [-1, 1]) pocket(0.5 + sgn * 0.13, 1.34, 104, 116, { flap: 0.3, btn: 0x1c1c1c });
    for (const sgn of [-1, 1]) seam(x, [[tx(0.5 + sgn * 0.17), ty(1.08)], [tx(0.5 + sgn * 0.21), ty(hem + 0.01)]], st);
  } else if (k === 'vest') {
    edge(22, -1, 0x2a2a22, 4, 1.38, hem + 0.06, true);
    for (const sgn of [-1, 1]) { pocket(0.5 + sgn * 0.13, 1.2, 118, 120, { flap: 0.28, btn: 0x2a2a22, metal: true }); pocket(0.5 + sgn * 0.115, 1.36, 84, 70, { flap: 0.35, btn: 0x2a2a22, metal: true }); }
    for (const u of [0.25, 0.75]) { x.save(); x.strokeStyle = hex(col, 1, 0.55); x.lineWidth = 16; x.beginPath(); x.ellipse(tx(u), ty(1.5), 92, ty(1.27) - ty(1.5), 0, 0, Math.PI); x.stroke(); x.restore(); }
    x.fillStyle = hex(col, 1, 0.6); x.fillRect(0, ty(hem + 0.022), S, 20);
  } else if (k === 'cardigan') {
    edge(30, -1, 0x4a3524, 4, 1.2, hem + 0.07);
    for (const sgn of [-1, 1]) { const px = tx(0.5 + sgn * 0.13); x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(px - 52, ty(hem + 0.17), 104, 6); x.fillStyle = hex(col, 0.5, 0.75); x.fillRect(px - 52, ty(hem + 0.17) + 6, 104, 16); }
    x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, ty(hem + 0.055), S, 4); 
  } else if (k === 'rider') {
    const zip = (pts) => { line(x, pts, 'rgba(0,0,0,0.6)', 7); line(x, pts, 'rgba(200,200,205,0.9)', 2.4, [2, 2]); };
    seam(x, yoke(1.42, -0.015), 'rgba(0,0,0,0.5)');
    zip([[cx + 20, ty(hem + 0.02)], [cx + 26, ty(1.24)], [cx + 96, ty(1.47)]]); zip([[tx(0.5 - 0.15), ty(1.33)], [tx(0.5 - 0.09), ty(1.2)]]);
    for (const sgn of [-1, 1]) { zip([[tx(0.5 + sgn * 0.17), ty(1.18)], [tx(0.5 + sgn * 0.2), ty(1.07)]]); line(x, [[cx + sgn * 30, ty(1.24)], [cx + sgn * 118, ty(1.34)], [cx + sgn * 104, ty(1.49)]], 'rgba(255,255,255,0.13)', 3); line(x, [[cx + sgn * 30, ty(1.24)], [cx + sgn * 118, ty(1.34)], [cx + sgn * 104, ty(1.49)]], 'rgba(0,0,0,0.5)', 1.5); button(x, cx + sgn * 104, ty(1.345), 5, 0xc8c8cc, true); }
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, ty(hem + 0.05), S, 3); x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(0, ty(hem + 0.05) + 3, S, 2);
    x.fillStyle = '#c9c9cd'; x.fillRect(cx - 46, ty(hem + 0.045), 26, 30); x.fillStyle = '#18181a'; x.fillRect(cx - 41, ty(hem + 0.045) + 5, 16, 20);
    for (let i = 0; i < 30; i++) shade(x, R() * S, ty(1.5) + R() * (ty(hem) - ty(1.5)), 20 + R() * 50, 6 + R() * 14, false, 0.07);
  } else if (k === 'trucker') {
    const cop = 0xb87a45; seam(x, yoke(1.4, -0.006), hex(cop, 0.85), 3); placket(34, cop, 1.44, hem + 0.03, 6, true, 5.2);
    for (const sgn of [-1, 1]) { pocket(0.5 + sgn * 0.115, 1.375, 96, 92, { flap: 0.34, flapPoint: true, btn: cop, metal: true, point: true }); seam(x, [[tx(0.5 + sgn * 0.09), ty(1.25)], [cx + sgn * 34, ty(hem + 0.05)]], hex(cop, 0.85), 3); seam(x, [[tx(0.5 + sgn * 0.14), ty(1.25)], [tx(0.5 + sgn * 0.12), ty(hem + 0.05)]], hex(cop, 0.85), 3); }
    seam(x, [[0, ty(hem + 0.045)], [S, ty(hem + 0.045)]], hex(cop, 0.85), 3);
    for (const u of [0.0, 1.0]) seam(x, [[tx(u) + (u ? -70 : 70), ty(1.4)], [tx(u) + (u ? -44 : 44), ty(hem + 0.05)]], hex(cop, 0.85), 3);
  } else if (k === 'anorak') {
    seam(x, [[cx - 34, ty(1.52)], [cx - 30, ty(1.3)], [cx, ty(1.275)], [cx + 30, ty(1.3)], [cx + 34, ty(1.52)]], st);
    x.fillStyle = hex(col, 1, 0.72); x.beginPath(); x.moveTo(cx - 9, ty(1.52)); x.lineTo(cx, ty(1.3)); x.lineTo(cx + 9, ty(1.52)); x.fill();
    for (let i = 0; i < 6; i++) { const y0 = ty(1.5 - i * 0.034), y1 = ty(1.5 - (i + 1) * 0.034); for (const sgn of [-1, 1]) { line(x, [[cx - sgn * 20, y0], [cx + sgn * 20, y1]], 'rgba(60,40,20,0.5)', 5); line(x, [[cx - sgn * 20, y0], [cx + sgn * 20, y1]], '#efe6cf', 3); button(x, cx + sgn * 21, y0, 3.6, 0x8a8a84, true); } }
    for (const sgn of [-1, 1]) line(x, [[cx + sgn * 16, ty(1.3)], [cx + sgn * (30 + R() * 10), ty(1.19)], [cx + sgn * 26, ty(1.13)]], '#efe6cf', 3.4);
    pocket(0.5, 1.2, 300, 150, { flap: 0.3, btn: 0xeeeae0, metal: true }); x.fillStyle = '#1c1c1c'; x.fillRect(cx - 22, ty(1.2) + 62, 44, 20); x.fillStyle = '#c8a030'; x.fillRect(cx - 18, ty(1.2) + 68, 36, 3);
    seam(x, [[0, ty(hem + 0.035)], [S, ty(hem + 0.035)]], st); folds(x, R, 0, ty(hem + 0.035), S, 34, 60, false, 0.2);
    for (const sgn of [-1, 1]) line(x, [[cx + sgn * 14, ty(hem + 0.03)], [cx + sgn * 20, ty(hem - 0.0) - 4]], '#efe6cf', 3.4);
  } else if (k === 'bomber') {
    x.save(); x.beginPath(); x.rect(0, ty(hem + 0.055), S, 60); x.clip(); fabric(x, [0, ty(hem + 0.055), S, 60], t.rib ?? 0x6a4a2c, 'chunky', R); x.restore();
    x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, ty(hem + 0.055) - 2, S, 4);
    for (const sgn of [-1, 1]) { line(x, [[cx + sgn * 9, ty(1.52)], [cx + sgn * 9, ty(hem)]], 'rgba(40,28,16,0.75)', 6); line(x, [[cx + sgn * 9, ty(1.52)], [cx + sgn * 9, ty(hem)]], 'rgba(196,170,110,0.9)', 2, [2, 2]); const p = [[tx(0.5 + sgn * 0.12), ty(1.2)], [tx(0.5 + sgn * 0.16), ty(1.08)]]; line(x, p, 'rgba(0,0,0,0.4)', 7); seam(x, p, st); }
    seam(x, yoke(1.44, -0.01), null);
    for (let i = 0; i < 26; i++) shade(x, R() * S, ty(1.5) + R() * (ty(hem) - ty(1.5)), 30 + R() * 60, 20 + R() * 50, R() < 0.5, 0.09);
  }
  if (!t.tucked && k !== 'bomber' && k !== 'rider') seam(x, [[0, ty(hem + 0.014)], [S, ty(hem + 0.014)]], st);
  // ---- sleeves ----
  const SR = [0, S * 0.6, S * 0.6, S * 0.4], sFab = t.sleeves === 'none' && inn ? [inn.color, inn.fabric] : [col, t.fabric];
  const sy = (y) => S * (1 - 0.4 * (0.1 + 0.9 * (y - TOP.SY0) / (TOP.SY1 - TOP.SY0)));
  fabric(x, SR, sFab[0], sFab[1], R);
  folds(x, R, 0, sy(1.24), SR[2], sy(1.07) - sy(1.24), 16, true, 0.09); folds(x, R, 0, sy(1.46), SR[2], sy(0.9) - sy(1.46), 14, false, 0.1);
  seam(x, [[2, sy(1.5)], [2, S]], null); seam(x, [[0, sy(1.455)], [SR[2], sy(1.455)]], t.sleeves === 'none' ? null : st);
  { const cy = S - S * 0.4 * 0.085, ck = t.sleeves === 'rolled' ? 'roll' : t.sleeves === 'none' ? 'rib' : (t.cuff || 'plain');
    if (ck === 'roll') { x.save(); x.beginPath(); x.rect(0, cy, SR[2], S - cy); x.clip(); fabric(x, [0, cy, SR[2], S - cy], t.reverse ?? col, t.fabric, R); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(0, cy, SR[2], S - cy); x.restore(); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, cy - 2, SR[2], 4); line(x, [[0, cy + 14], [SR[2], cy + 14]], st, 1.3, [3.5, 2.5]); }
    else if (ck === 'rib') { fabric(x, [0, cy, SR[2], S - cy], t.sleeves === 'none' ? inn.color : (t.rib ?? col), 'chunky', R); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, cy - 2, SR[2], 4); }
    else { seam(x, [[0, cy - 26], [SR[2], cy - 26]], st); if (k === 'rider') { line(x, [[SR[2] * 0.3, cy - 80], [SR[2] * 0.3, S]], 'rgba(0,0,0,0.6)', 7); line(x, [[SR[2] * 0.3, cy - 80], [SR[2] * 0.3, S]], 'rgba(200,200,205,0.9)', 2.4, [2, 2]); } else button(x, SR[2] * 0.3, cy - 12, 4.2, t.buttons ?? 0x1c1c1c, t.metalBtn); } }
  // ---- collar / extra / inner ----
  const CR = [S * 0.62, S * 0.6, S * 0.38, S * 0.1], ER = [S * 0.62, S * 0.71, S * 0.38, S * 0.08], IR = [S * 0.62, S * 0.8, S * 0.38, S * 0.2];
  fabric(x, CR, t.collarColor ?? (t.collar === 'rib' ? (t.rib ?? col) : col), t.collar === 'rib' ? 'chunky' : t.fabric, R);
  if (t.collar === 'point') { line(x, [[CR[0], CR[1] + 7], [CR[0] + CR[2], CR[1] + 7]], st, 1.3, [3.5, 2.5]); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(CR[0], CR[1] + CR[3] * 0.56, CR[2], CR[3] * 0.44); }
  if (s.bandana) { fabric(x, ER, s.bandana, 'canvas', R); for (let i = 0; i < 90; i++) { x.fillStyle = R() < 0.6 ? 'rgba(250,240,225,0.9)' : 'rgba(20,20,30,0.8)'; x.beginPath(); x.arc(ER[0] + R() * ER[2], ER[1] + R() * ER[3], 1.5 + R() * 2.5, 0, 7); x.fill(); } }
  else fabric(x, ER, col, t.fabric, R);
  if (inn) {
    fabric(x, IR, inn.color, inn.fabric, R);
    const iy = (y) => S * (1 - 0.2 * (y - TOP.TY0) / (TOP.TY1 - TOP.TY0)), icx = IR[0] + IR[2] / 2;
    { const g = x.createLinearGradient(0, iy(1.53), 0, iy(1.36)); g.addColorStop(0, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(IR[0], iy(1.56), IR[2], iy(1.36) - iy(1.56)); }
    for (const sgn of [-1, 1]) { const g = x.createLinearGradient(icx + sgn * IR[2] * 0.01, 0, icx + sgn * IR[2] * 0.14, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.42)'); x.fillStyle = g; x.fillRect(sgn > 0 ? icx : IR[0], IR[1], IR[2] / 2, IR[3]); }
    folds(x, R, IR[0] + IR[2] * 0.3, IR[1], IR[2] * 0.4, IR[3], 10, true, 0.1);
    if (inn.kind === 'shirt') { for (const sgn of [-1, 1]) line(x, [[icx + sgn * 6, iy(1.52)], [icx + sgn * 6, S]], 'rgba(0,0,0,0.3)', 1.2); for (let i = 0; i < 6; i++) button(x, icx, iy(1.44 - i * 0.085), 2.2, inn.buttons ?? 0xf0ece0, inn.metalBtn); }
    const strip = inn.kind === 'tee' ? 0.03 : inn.kind === 'shirt' ? 0.05 : 0.06;
    fabric(x, [IR[0], S - S * strip, IR[2], S * strip], inn.color, inn.kind === 'shirt' ? inn.fabric : inn.kind === 'tee' ? 'knit' : 'chunky', R);
    if (inn.kind === 'tee') { x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(IR[0], S - S * strip, IR[2], 2); }
  }
  return tex(c);
}

// =============== BOTTOM ===============
export function paintBottom(s) {
  const S = 1024, c = makeCanvas(S), x = c.getContext('2d'), R = rng((s.seed || 5) + 100), b = s.bottom, col = b.color;
  const st = hex(b.stitch ?? 0xcbb98a, 0.7);
  // pelvis
  const PR = [0, 0, S, S * 0.2], py = (y) => S * (1 - (0.8 + 0.2 * (y - BOT.PY0) / (BOT.PY1 - BOT.PY0))), cx = S / 2;
  fabric(x, PR, col, b.fabric, R);
  // legs
  const LR = [0, S * 0.2, S * 0.5, S * 0.8], ly = (y) => S * (1 - 0.8 * (0.06 + 0.94 * (y - BOT.LY0) / (BOT.LY1 - BOT.LY0))), lx = (u) => u * S * 0.5;
  fabric(x, LR, col, b.fabric, R);
  folds(x, R, 0, ly(0.6), LR[2], ly(0.4) - ly(0.6), 16, true, 0.09); folds(x, R, 0, ly(0.9), LR[2], ly(0.12) - ly(0.9), 26, false, 0.12); folds(x, R, 0, ly(0.3), LR[2], ly(0.08) - ly(0.3), 12, true, 0.09);
  folds(x, R, lx(0.45), ly(0.93), lx(0.45), ly(0.8) - ly(0.93), 8, true, 0.14);
  seam(x, [[lx(0.25), ly(1.0)], [lx(0.25), ly(0.04)]], b.fabric === 'denim' ? st : null); seam(x, [[lx(0.75), ly(0.9)], [lx(0.75), ly(0.04)]], null);
  shade(x, lx(0.75), ly(0.74), 50, 120, true, 0.3);                                               // inner thigh
  if (b.fabric === 'denim') { for (const u of [0.5]) { shade(x, lx(u), ly(0.72), 70, 150, false, 0.16); shade(x, lx(u), ly(0.5), 55, 60, false, 0.2); } for (let i = 0; i < 5; i++) line(x, [[lx(0.4), ly(0.9 - i * 0.02)], [lx(0.62), ly(0.885 - i * 0.03)]], 'rgba(255,255,255,0.1)', 3); }
  { // waistband, pockets (t: 0 back, .25 outer, .5 front, .75 inner/fly)
    seam(x, [[0, ly(1.0)], [LR[2], ly(1.0)]], st);
    const p = []; for (let i = 0; i <= 8; i++) p.push([lx(0.5 - 0.2 * (i / 8) ** 1.5), ly(1.0 - 0.13 * (i / 8) ** 0.7)]); seam(x, p, st, 3);
    const bx = lx(0.03), bw = lx(0.17); seam(x, [[bx, ly(0.955)], [bx + bw, ly(0.955)], [bx + bw, ly(0.85)], [bx + bw / 2, ly(0.83)], [bx, ly(0.85)], [bx, ly(0.955)]], st, b.fabric === 'denim' ? 3 : 0);
    seam(x, [[lx(0.75) - 2, ly(1.04)], [lx(0.75) - 2, ly(0.84)]], null); line(x, [[lx(0.75) - 20, ly(1.0)], [lx(0.75) - 20, ly(0.88)], [lx(0.75) - 6, ly(0.85)]], st, 1.3, [3.5, 2.5]);
    for (const u of [0.1, 0.36, 0.62]) { x.fillStyle = hex(col, 1, 0.86); x.fillRect(lx(u) - 5, ly(1.04), 10, ly(0.995) - ly(1.04)); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.strokeRect(lx(u) - 5, ly(1.04), 10, ly(0.995) - ly(1.04)); }
  }
  if (b.cargo) { const w = lx(0.24), h = ly(0.57) - ly(0.75), px = lx(0.25) - w / 2, pyy = ly(0.75); shade(x, lx(0.25), pyy + h / 2, w * 0.75, h * 0.7, true, 0.16); seam(x, rect(px, pyy, w, h), st); seam(x, [[px + w * 0.33, pyy], [px + w * 0.33, pyy + h]], null); seam(x, [[px + w * 0.67, pyy], [px + w * 0.67, pyy + h]], null); x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(px - 2, pyy + h * 0.3, w + 4, 6); seam(x, rect(px - 3, pyy - 4, w + 6, h * 0.3 + 4), st); if (b.cargoBtn !== false) for (const f of [0.2, 0.8]) button(x, px + w * f, pyy + h * 0.2, 4, b.buttons ?? 0x3a3a2c); }
  if (b.knee) seam(x, [[lx(0.3), ly(0.62)], [lx(0.7), ly(0.62)], [lx(0.7), ly(0.36)], [lx(0.3), ly(0.36)], [lx(0.3), ly(0.62)]], st, 3);
  const hem = b.hem ?? 0.105; line(x, [[0, ly(hem + 0.018)], [LR[2], ly(hem + 0.018)]], st, 1.3, [3.5, 2.5]);
  if (b.cuff) { const y0 = S - S * 0.8 * 0.055; fabric(x, [0, y0, LR[2], S - y0], b.reverse ?? col, b.fabric, R); x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(0, y0, LR[2], S - y0); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, y0 - 2, LR[2], 4); x.fillStyle = '#f2efe6'; x.fillRect(lx(0.25) - 7, y0, 14, S - y0); x.fillStyle = '#b03a2e'; x.fillRect(lx(0.25) - 1, y0, 2, S - y0); }
  // boots : u = heel -> toe, v = sole centre -> top centre
  const sh = s.shoes || 'lug', BR = [S * 0.5, S * 0.2, S * 0.5, S * 0.4], bcol = s.shoeColor ?? 0x5a3220, bx = (u) => BR[0] + u * BR[2], by = (v) => BR[1] + (1 - v) * BR[3];
  fabric(x, BR, bcol, 'leather', R);
  shade(x, bx(0.78), by(0.75), 90, 60, false, 0.2); shade(x, bx(0.3), by(0.6), 120, 50, false, 0.1);
  const soleV = 0.25; x.fillStyle = sh === 'loafer' ? '#2a1a12' : '#17140f'; x.fillRect(BR[0], by(soleV), BR[2], by(0) - by(soleV));
  if (sh !== 'loafer') { for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(bx(i / 26) + 2, by(soleV * 0.62), 7, by(0) - by(soleV * 0.62)); } x.fillStyle = sh === 'lug' ? '#b08a56' : '#8a6a44'; x.fillRect(BR[0], by(soleV) - 5, BR[2], 5); line(x, [[BR[0], by(soleV) - 2.5], [BR[0] + BR[2], by(soleV) - 2.5]], 'rgba(250,240,210,0.9)', 1.2, [3, 3]); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(bx(0.3), by(soleV * 0.5), BR[2] * 0.14, 6); }
  else { x.fillStyle = '#3a2418'; x.fillRect(BR[0], by(soleV) - 3, BR[2], 3); }
  if (sh === 'lug') { const moc = []; for (let i = 0; i <= 10; i++) { const a = i / 10; moc.push([bx(0.62 + 0.3 * Math.sin(a * Math.PI / 2) ), by(0.98 - 0.42 * a)]); } seam(x, moc, 'rgba(240,225,190,0.8)', 3);
    for (let i = 0; i < 6; i++) { const u = 0.26 + i * 0.062; line(x, [[bx(u), by(0.8)], [bx(u + 0.03), by(1)]], '#d8b24a', 4); line(x, [[bx(u + 0.03), by(0.8)], [bx(u), by(1)]], '#caa23c', 4); button(x, bx(u), by(0.8), 4, 0xc9a23c, true); }
    seam(x, [[bx(0.2), by(0.3)], [bx(0.24), by(0.7)], [bx(0.3), by(0.86)]], 'rgba(240,225,190,0.6)'); }
  else if (sh === 'engineer') { x.fillStyle = '#0c0c0d'; x.fillRect(bx(0.3), by(1), BR[2] * 0.09, by(soleV) - by(1) - 6); line(x, [[bx(0.3), by(1)], [bx(0.3), by(soleV) - 6]], 'rgba(255,255,255,0.15)', 1.5); x.fillStyle = '#c9c9cd'; x.fillRect(bx(0.305), by(0.66), BR[2] * 0.08, 26); x.fillStyle = '#101010'; x.fillRect(bx(0.32), by(0.66) + 6, BR[2] * 0.05, 14); shade(x, bx(0.82), by(0.8), 80, 50, false, 0.3); }
  else { seam(x, [[bx(0.5), by(1)], [bx(0.56), by(0.6)], [bx(0.9), by(0.5)]], 'rgba(230,200,160,0.5)'); x.fillStyle = hex(bcol, 1, 0.7); x.fillRect(bx(0.4), by(1), BR[2] * 0.1, by(0.55) - by(1)); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(BR[0], by(1), BR[2] * 0.36, by(0.9) - by(1)); }
  // shaft
  const SR = [S * 0.5, S * 0.6, S * 0.5, S * 0.2]; fabric(x, SR, bcol, 'leather', R);
  if (sh === 'lug') { const fx = SR[0] + SR[2] / 2; for (let i = 0; i < 5; i++) { const y0 = SR[1] + SR[3] * (0.12 + i * 0.18); line(x, [[fx - 22, y0], [fx + 22, y0 + 22]], '#d8b24a', 4); line(x, [[fx + 22, y0], [fx - 22, y0 + 22]], '#caa23c', 4); button(x, fx - 24, y0, 4, 0xc9a23c, true); button(x, fx + 24, y0, 4, 0xc9a23c, true); } x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(SR[0], SR[1], SR[2], 8); }
  else if (sh === 'engineer') { x.fillStyle = '#0c0c0d'; x.fillRect(SR[0], SR[1] + 10, SR[2], 14); x.fillStyle = '#c9c9cd'; x.fillRect(SR[0] + SR[2] * 0.2, SR[1] + 7, 22, 20); shade(x, SR[0] + SR[2] * 0.5, SR[1] + SR[3] * 0.6, 60, 60, false, 0.22); }
  // belt
  const BL = [S * 0.5, S * 0.81, S * 0.5, S * 0.07], bc = s.beltColor ?? 0x5c3a24; fabric(x, BL, bc, 'leather', R);
  line(x, [[BL[0], BL[1] + 5], [BL[0] + BL[2], BL[1] + 5]], 'rgba(230,210,170,0.5)', 1.2, [3, 3]); line(x, [[BL[0], BL[1] + BL[3] - 5], [BL[0] + BL[2], BL[1] + BL[3] - 5]], 'rgba(230,210,170,0.5)', 1.2, [3, 3]);
  { const fx = BL[0] + BL[2] / 2, h = BL[3]; x.strokeStyle = '#d8d8dc'; x.lineWidth = 3.5; x.strokeRect(fx - 11, BL[1] + 5, 22, h - 10); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 1; x.strokeRect(fx - 13, BL[1] + 3, 26, h - 6); x.fillStyle = '#e6e6ea'; x.fillRect(fx - 9, BL[1] + h / 2 - 1.5, 16, 3); for (let i = 1; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0.6)'; x.beginPath(); x.arc(fx + 16 + i * 12, BL[1] + h / 2, 1.6, 0, 7); x.fill(); } }
  // sock
  fabric(x, [S * 0.5, S * 0.9, S * 0.5, S * 0.1], s.sockColor ?? 0xe8e2d2, 'knit', R);
  return tex(c);
}
