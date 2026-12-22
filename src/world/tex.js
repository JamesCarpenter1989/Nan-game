// Procedural canvas textures + shared materials for the Nan street.
import * as THREE from 'three';
import { mulberry } from './kit.js';

export const TH = '"Sarabun","Noto Sans Thai","Leelawadee UI","Thonburi","Loma","Garuda","Tahoma",sans-serif';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const sm = (t) => t * t * (3 - 2 * t);

// tileable value-noise field 0..1
function field(w, h, cell, R) {
  const gw = Math.max(1, Math.round(w / cell)), gh = Math.max(1, Math.round(h / cell));
  const g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = R();
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = y / h * gh, y0 = Math.floor(fy), ty = sm(fy - y0), y1 = (y0 + 1) % gh;
    for (let x = 0; x < w; x++) {
      const fx = x / w * gw, x0 = Math.floor(fx), tx = sm(fx - x0), x1 = (x0 + 1) % gw;
      const a = g[y0 * gw + x0], b = g[y0 * gw + x1], c = g[y1 * gw + x0], d = g[y1 * gw + x1];
      out[y * w + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
    }
  }
  return out;
}
function fbm(w, h, R, cells) {
  const out = new Float32Array(w * h); let amp = 1, tot = 0;
  for (const c of cells) { const f = field(w, h, c, R); for (let i = 0; i < out.length; i++) out[i] += f[i] * amp; tot += amp; amp *= 0.55; }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
// canvas filled with a noise blend between two colours + per-pixel grain
function noiseCanvas(w, h, R, A, B, cells = [64, 24, 8], grain = 10, contrast = 1.6) {
  const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, f = fbm(w, h, R, cells);
  for (let i = 0; i < w * h; i++) {
    let t = (f[i] - 0.5) * contrast + 0.5; t = t < 0 ? 0 : t > 1 ? 1 : t; const n = (R() - 0.5) * grain;
    d[i * 4] = A[0] + (B[0] - A[0]) * t + n; d[i * 4 + 1] = A[1] + (B[1] - A[1]) * t + n; d[i * 4 + 2] = A[2] + (B[2] - A[2]) * t + n; d[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function normalFrom(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx * l * 0.5 + 0.5) * 255; d[i + 1] = (dy * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function T(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (o.rep !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = o.an || 4; return t;
}
const rgba = (r, g, b, a) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// Wear / grime amount per material, 0 = factory fresh, 1 = heavily weathered. Shared by every area:
// tune here (or pass overrides to makeMaterials) instead of editing the painters.
export const WEAR = {
  plaster: 0.45,    // stains, mould streaks, cracks, peeling on render
  wallBase: 0.5,    // dark splash band at the foot of walls (vertex shading)
  wallDecals: 0.4,  // damp / under-window streak / peel decals on buildings
  concrete: 0.35,   // stains and oil spots on slabs and forecourts (never tyre marks)
  asphalt: 1.0,     // patches, cracks, oil on the road texture
  roadDecals: 1.0,  // patch / crack / pothole decals along the roads
  teak: 0.55,       // grey weathering on boards (grain is kept)
  rust: 0.5,        // rust on corrugated sheet
  oldWall: 1.0,     // boundary walls are meant to be old
};

export function makeMaterials(ctx, wearOpts = {}) {
  const WR = Object.assign({}, WEAR, wearOpts);
  const R = mulberry(7731), rnd = (a, b) => a + (b - a) * R();
  const an = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
  const M = {};
  const std = (name, o, ud = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.85, metalness: 0 }, o)); m.name = name; Object.assign(m.userData, ud); M[name] = m; return m; };

  /* ---- asphalt: u across the road (0..1), v along (12 m); aggregate, patches, oil; roughness map for a worn, slightly wet sheen ---- */
  {
    const c = noiseCanvas(1024, 1024, R, [78, 76, 73], [112, 108, 101], [256, 80, 24, 8, 3], 34, 1.9), g = c.getContext('2d');
    const rc = noiseCanvas(256, 256, R, [150, 150, 150], [245, 245, 245], [64, 20, 6], 20, 2.2), rg = rc.getContext('2d');
    for (let i = 0; i < 5200; i++) { const v = rnd(120, 190); g.fillStyle = rgba(v, v - 3, v - 10, rnd(0.25, 0.7)); const r = rnd(0.8, 2.2); g.fillRect(R() * 1024, R() * 1024, r, r); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = rgba(24, 24, 26, rnd(0.2, 0.55)); g.fillRect(R() * 1024, R() * 1024, 1.6, 1.6); }
    for (const [x0, x1] of [[0, 70], [954, 1024]]) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(x0 ? 1 : 0, 'rgba(176,154,118,.38)'); gr.addColorStop(x0 ? 0 : 1, 'rgba(176,154,118,0)'); g.fillStyle = gr; g.fillRect(x0, 0, 70, 1024); }
    for (const [x, y, w, h, al] of [[600, 240, 190, 300, 0.4], [150, 700, 150, 190, 0.3], [420, 40, 110, 120, 0.34]]) { g.fillStyle = rgba(34, 34, 37, al); g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(14,14,14,.55)'; g.lineWidth = 3; g.strokeRect(x, y, w, h); rg.fillStyle = 'rgba(110,110,110,.8)'; rg.fillRect(x / 4, y / 4, w / 4, h / 4); }
    g.fillStyle = 'rgba(140,134,124,.22)'; g.fillRect(130, 420, 150, 200);
    for (let k = 0; k < 16; k++) { g.strokeStyle = rgba(16, 16, 16, rnd(0.3, 0.6)); g.lineWidth = rnd(1, 3); g.beginPath(); let x = rnd(60, 960), y = rnd(40, 900); g.moveTo(x, y); for (let i = 0; i < 16; i++) { x += rnd(-22, 22); y += rnd(6, 30); if (y > 1000) break; g.lineTo(x, y); if (R() < 0.2) { g.lineTo(x + rnd(-40, 40), y + rnd(4, 30)); g.moveTo(x, y); } } g.stroke(); }
    for (let i = 0; i < 12; i++) { const x = rnd(60, 960), y = rnd(60, 960), r = rnd(10, 34); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(10,10,12,.5)'); gr.addColorStop(1, 'rgba(10,10,12,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); rg.fillStyle = 'rgba(60,60,60,.8)'; rg.beginPath(); rg.arc(x / 4, y / 4, r / 5, 0, 6.3); rg.fill(); }
    const hc = noiseCanvas(256, 256, R, [90, 90, 90], [170, 170, 170], [6, 3], 90, 1.5);
    std('asph', { map: T(c, { an }), roughnessMap: T(rc, { srgb: false }), normalMap: T(normalFrom(hc, 1.2), { srgb: false }), roughness: 0.9 }, { cast: false });
    M.asph.normalMap.repeat.set(6, 8); M.asph.normalScale.set(0.5, 0.5);
  }
  /* ---- road paint (alpha-eroded), tinted per vertex ---- */
  {
    const c = cv(128, 128), g = c.getContext('2d'), f = fbm(128, 128, R, [24, 8, 3]), im = g.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) { const v = 215 + R() * 30; im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v - 6; im.data[i * 4 + 3] = f[i] > 0.27 ? 255 : 0; }
    g.putImageData(im, 0, 0);
    std('mark', { map: T(c), alphaTest: 0.5, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, { cast: false, s: 1.6 });
  }
  /* ---- footpath: u=0 kerb side (drain covers), pavers beyond; 3.3 m square ---- */
  {
    const c = noiseCanvas(512, 512, R, [150, 136, 122], [178, 164, 148], [96, 30, 8], 14), g = c.getContext('2d');
    const cols = [[168, 118, 98], [156, 108, 90], [152, 146, 136], [160, 124, 104], [138, 132, 124]];
    for (let y = 0; y < 512; y += 16) for (let x = 100 + ((y / 16) % 2) * 16; x < 512 + 32; x += 32) {
      const k = cols[(Math.floor(y / 64) + Math.floor(x / 128)) % 2 ? (R() < 0.8 ? 0 : 3) : (R() < 0.8 ? 2 : 4)], v = rnd(-14, 14);
      g.fillStyle = rgba(k[0] + v, k[1] + v, k[2] + v, 0.92); g.fillRect(Math.max(100, x - 32) + 1, y + 1, Math.min(30, x - 99), 14);
    }
    g.fillStyle = '#b9b3a6'; g.fillRect(0, 0, 98, 512);
    for (let y = 0; y < 512; y += 128) { g.fillStyle = 'rgba(30,30,28,.55)'; g.fillRect(0, y, 98, 3); g.fillStyle = 'rgba(20,20,18,.8)'; g.fillRect(26, y + 56, 14, 26); g.fillRect(58, y + 56, 14, 26); g.fillStyle = rgba(120, 112, 98, rnd(0.1, 0.4)); g.fillRect(2, y + 4, 94, 122); }
    g.fillStyle = 'rgba(40,36,30,.6)'; g.fillRect(96, 0, 4, 512);
    const gr = g.createLinearGradient(400, 0, 512, 0); gr.addColorStop(0, 'rgba(70,84,44,0)'); gr.addColorStop(1, 'rgba(60,74,40,.42)'); g.fillStyle = gr; g.fillRect(400, 0, 112, 512);
    for (let i = 0; i < 26; i++) { g.fillStyle = rgba(50, 44, 36, rnd(0.08, 0.22)); g.beginPath(); g.ellipse(R() * 512, R() * 512, rnd(8, 40), rnd(6, 22), R() * 3, 0, 6.3); g.fill(); }
    std('pave', { map: T(c, { an }), roughness: 0.84 }, { cast: false });
  }
  /* ---- concrete (forecourt, slabs, kerbs, poles): 5 m ---- */
  {
    const c = noiseCanvas(512, 512, R, [172, 166, 154], [202, 196, 184], [128, 48, 12, 4], 16), g = c.getContext('2d');
    g.strokeStyle = 'rgba(50,48,44,.55)'; g.lineWidth = 2; for (const p of [1, 257]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); }
    for (let i = 0; i < 30 * WR.concrete; i++) { g.fillStyle = rgba(46, 42, 38, rnd(0.04, 0.12)); g.beginPath(); g.ellipse(R() * 512, R() * 512, rnd(6, 46), rnd(5, 26), R() * 3, 0, 6.3); g.fill(); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = rgba(40, 40, 40, 0.3); g.lineWidth = 1; g.beginPath(); let x = rnd(30, 480), y = rnd(30, 480); g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += rnd(-14, 14); y += rnd(-14, 14); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 0; i++) { const x = rnd(30, 480), y = rnd(30, 480), r = rnd(8, 22); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,18,16,.5)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    std('conc', { map: T(c, { an }), roughness: 0.86 }, { s: 5 });
  }
  /* ---- weathered render (tinted per building): 5 m; water stains, mould streaks, cracks, peeling paint over brick ---- */
  {
    const c = noiseCanvas(1024, 1024, R, [222, 216, 205], [253, 251, 246], [320, 110, 36, 10, 4], 9, 1.6), g = c.getContext('2d');
    const hc = noiseCanvas(512, 512, R, [150, 150, 150], [200, 200, 200], [10, 4, 2], 40, 1.4), hg = hc.getContext('2d');
    // blotchy water stains
    const pw = WR.plaster;
    for (let i = 0; i < 20 + 26 * pw; i++) { const x = R() * 1024, y = R() * 1024, r = rnd(30, 130); const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r); gr.addColorStop(0, rgba(120, 104, 80, rnd(0.03, 0.1) * pw)); gr.addColorStop(0.8, rgba(96, 84, 64, rnd(0.05, 0.13) * pw)); gr.addColorStop(1, 'rgba(96,84,64,0)'); g.fillStyle = gr; for (const ox of [0, -1024, 1024]) for (const oy of [0, -1024, 1024]) g.fillRect(x - r + ox, y - r + oy, r * 2, r * 2); }
    // rain / mould streaks
    for (let i = 0; i < 170 * pw; i++) { const x = R() * 1024, w = rnd(2, 22), y = R() * 1024, l = rnd(60, 520), dark = R() < 0.3 * pw; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, dark ? rgba(40, 44, 34, rnd(0.1, 0.3) * pw) : rgba(84, 72, 54, rnd(0.05, 0.16) * (0.4 + 0.6 * pw))); gr.addColorStop(1, 'rgba(60,54,44,0)'); g.fillStyle = gr; g.fillRect(x, y, w, l); if (y + l > 1024) g.fillRect(x, y - 1024, w, l); }
    // repaint patches and peeled paint showing brick
    for (let i = 0; i < 16; i++) { g.fillStyle = rgba(255, 253, 246, rnd(0.2, 0.5)); g.fillRect(rnd(30, 880), rnd(30, 880), rnd(40, 150), rnd(30, 100)); }
    for (let i = 0; i < Math.round(4 * pw - 0.9); i++) {
      const x = rnd(60, 860), y = rnd(500, 900), rx = rnd(16, 34), ry = rnd(12, 26);
      g.save(); g.beginPath(); for (let k = 0; k <= 14; k++) { const an = k / 14 * 6.283, rr = 1 + rnd(-0.3, 0.3); g.lineTo(x + Math.cos(an) * rx * rr, y + Math.sin(an) * ry * rr); } g.closePath(); g.clip();
      g.fillStyle = '#b8ae9c'; g.fillRect(x - 90, y - 70, 180, 140);
      for (let yy = y - 70; yy < y + 70; yy += 13) for (let xx = x - 96 + ((yy / 13 | 0) % 2) * 14; xx < x + 90; xx += 28) { const v = rnd(-20, 20); g.fillStyle = rgba(206 + v, 156 + v * 0.6, 132 + v * 0.4, 1); g.fillRect(xx + 1, yy + 1, 26, 11); }
      g.restore(); g.strokeStyle = 'rgba(90,80,64,.5)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 14; k++) { const an = k / 14 * 6.283; g.lineTo(x + Math.cos(an) * rx * 1.05, y + Math.sin(an) * ry * 1.05); } g.stroke();
      hg.fillStyle = 'rgba(40,40,40,.9)'; hg.beginPath(); hg.ellipse(x / 2, y / 2, rx / 2, ry / 2, 0, 0, 6.3); hg.fill();
    }
    // hairline cracks with branches
    for (let i = 0; i < 22 * pw; i++) { let x = rnd(40, 980), y = rnd(40, 700); const al = rnd(0.25, 0.55) * (0.5 + 0.5 * pw), lw = rnd(0.8, 1.8); g.strokeStyle = rgba(52, 46, 38, al); g.lineWidth = lw; hg.strokeStyle = 'rgba(0,0,0,.9)'; hg.lineWidth = 1.2; g.beginPath(); hg.beginPath(); g.moveTo(x, y); hg.moveTo(x / 2, y / 2); for (let k = 0; k < 14; k++) { x += rnd(-16, 16); y += rnd(6, 34); g.lineTo(x, y); hg.lineTo(x / 2, y / 2); if (R() < 0.22) { const bx = x + rnd(-60, 60), by = y + rnd(10, 50); g.lineTo(bx, by); g.moveTo(x, y); } } g.stroke(); hg.stroke(); }
    std('plaster', { map: T(c, { an }), normalMap: T(normalFrom(hc, 1.6), { srgb: false }), roughness: 0.92 }, { s: 5 });
    M.plaster.normalScale.set(0.6, 0.6);
  }
  /* ---- old boundary wall: u 6 m, v 0..1 over its height ---- */
  {
    const c = noiseCanvas(512, 256, R, [150, 144, 126], [200, 192, 172], [90, 30, 10, 4], 18, 1.9), g = c.getContext('2d');
    for (let i = 0; i < 9; i++) { const x = rnd(0, 470), y = rnd(60, 200), w = rnd(20, 60), h = rnd(16, 44); g.fillStyle = '#8a4a34'; g.fillRect(x, y, w, h); for (let yy = y; yy < y + h; yy += 7) { g.fillStyle = 'rgba(210,190,160,.5)'; g.fillRect(x, yy, w, 1); for (let xx = x + ((yy / 7 | 0) % 2) * 8; xx < x + w; xx += 16) g.fillRect(xx, yy, 1, 7); } }
    for (let i = 0; i < 80; i++) { const x = R() * 512, w = rnd(2, 12), l = rnd(30, 190); const gr = g.createLinearGradient(0, 10, 0, 10 + l); gr.addColorStop(0, rgba(26, 28, 22, rnd(0.25, 0.6))); gr.addColorStop(1, 'rgba(26,28,22,0)'); g.fillStyle = gr; g.fillRect(x, 10, w, l); }
    let gr = g.createLinearGradient(0, 180, 0, 256); gr.addColorStop(0, 'rgba(58,74,38,0)'); gr.addColorStop(1, 'rgba(48,62,32,.75)'); g.fillStyle = gr; g.fillRect(0, 180, 512, 76);
    g.fillStyle = 'rgba(40,40,34,.55)'; g.fillRect(0, 0, 512, 12); g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 3, 256);
    std('oldwall', { map: T(c, { an }), roughness: 0.95 });
  }
  /* ---- teak boards, horizontal 20 cm planks: 2.4 m ---- */
  {
    const c = cv(1024, 1024), g = c.getContext('2d'), hc = cv(256, 256), hg = hc.getContext('2d'); hg.fillStyle = '#fff'; hg.fillRect(0, 0, 256, 256); g.scale(2, 2);
    const PH = 512 / 12;
    for (let p = 0; p < 12; p++) {
      const y = p * PH, v = rnd(-26, 26), gy = R() < 0.25 ? 26 : 0;
      g.fillStyle = rgba(168 + v - gy, 122 + v * 0.8 - gy * 0.3, 84 + v * 0.6 + gy * 0.3, 1); g.fillRect(0, y, 512, PH);
      for (let i = 0; i < 90; i++) { g.strokeStyle = rgba(70, 40, 22, rnd(0.08, 0.3)); g.lineWidth = rnd(0.3, 1.2); const yy = y + rnd(3, PH - 3); g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= 512; x += 64) g.lineTo(x, yy + rnd(-2, 2)); g.stroke(); }
      for (let i = 0; i < 3; i++) { g.fillStyle = rgba(180, 176, 160, rnd(0.08, 0.22) * WR.teak * 1.6); g.fillRect(R() * 512, y + 2, rnd(30, 120), PH - 6); }
      if (R() < 0.5) { const kx = rnd(30, 480), ky = y + rnd(10, PH - 10); g.fillStyle = 'rgba(50,26,12,.75)'; g.beginPath(); g.ellipse(kx, ky, rnd(4, 8), rnd(2.5, 4), 0, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(60,34,18,.4)'; g.lineWidth = 0.8; for (let q = 1; q < 4; q++) { g.beginPath(); g.ellipse(kx, ky, 8 + q * 5, 4 + q * 2, 0, 0, 6.3); g.stroke(); } }
      const jx = rnd(40, 470); g.fillStyle = 'rgba(20,10,6,.7)'; g.fillRect(jx, y, 2, PH); g.fillStyle = 'rgba(30,20,14,.8)'; g.fillRect(jx - 7, y + PH / 2, 3, 3); g.fillRect(jx + 7, y + PH / 2, 3, 3);
      g.fillStyle = 'rgba(14,8,4,.85)'; g.fillRect(0, y + PH - 3, 512, 3); g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(0, y, 512, 2);
      hg.fillStyle = '#000'; hg.fillRect(0, (y + PH - 3) / 2, 256, 2.5); hg.fillStyle = '#999'; hg.fillRect(0, (y + PH - 7) / 2, 256, 2);
    }
    std('teak', { map: T(c, { an }), normalMap: T(normalFrom(hc, 2.5), { srgb: false }), roughness: 0.78 }, { s: 2.4 });
  }
  /* ---- corrugated sheet: u along the eave (1.2 m), v down the slope (2.4 m) ---- */
  {
    const c = cv(256, 512), g = c.getContext('2d'), hc = cv(128, 8), hg = hc.getContext('2d');
    for (let x = 0; x < 256; x++) { const s = Math.sin(x / 256 * 16 * 6.2832); const v = 196 + s * 34; g.fillStyle = rgba(v, v, v - 3, 1); g.fillRect(x, 0, 1, 512); }
    for (let x = 0; x < 128; x++) { const v = (Math.sin(x / 128 * 16 * 6.2832) * 0.5 + 0.5) * 255; hg.fillStyle = rgba(v, v, v, 1); hg.fillRect(x, 0, 1, 8); }
    const f = fbm(256, 512, R, [80, 30, 10]), im = g.getImageData(0, 0, 256, 512), d = im.data;
    for (let i = 0; i < 256 * 512; i++) { const r = Math.max(0, f[i] - (0.62 - 0.15 * WR.rust)) * 5; const k = Math.min(0.9, r) * (0.4 + 0.6 * WR.rust); d[i * 4] = d[i * 4] * (1 - k) + 150 * k; d[i * 4 + 1] = d[i * 4 + 1] * (1 - k) + 84 * k; d[i * 4 + 2] = d[i * 4 + 2] * (1 - k) + 46 * k; }
    g.putImageData(im, 0, 0);
    g.fillStyle = 'rgba(30,26,22,.5)'; g.fillRect(0, 0, 256, 4);
    for (let i = 0; i < 40; i++) { const x = R() * 256, l = rnd(30, 300); const gr = g.createLinearGradient(0, 4, 0, 4 + l); gr.addColorStop(0, rgba(120, 66, 34, rnd(0.2, 0.55) * (0.3 + 0.7 * WR.rust))); gr.addColorStop(1, 'rgba(120,66,34,0)'); g.fillStyle = gr; g.fillRect(x, 4, rnd(2, 7), l); }
    for (let i = 0; i < 14; i++) { g.fillStyle = rgba(40, 38, 34, rnd(0.05, 0.16)); g.fillRect(0, R() * 512, 256, rnd(10, 60)); }
    std('corr', { map: T(c, { an }), normalMap: T(normalFrom(hc, 3.5), { srgb: false }), roughness: 0.6, metalness: 0.3 }, { s: 1.2 });
    M.corr.userData.uv = [1.2, 2.4];
  }
  /* ---- clay roof tiles: 8 x 8 tiles, 2 m x 2.4 m ---- */
  {
    const c = cv(512, 512), g = c.getContext('2d'), hc = cv(256, 256), hg = hc.getContext('2d');
    for (let r = 0; r < 8; r++) for (let k = -1; k < 8; k++) {
      const x = (k + (r % 2) * 0.5) * 64, y = r * 64, v = rnd(-22, 22), old = R() < 0.18;
      g.fillStyle = old ? rgba(128 + v, 92 + v, 70 + v, 1) : rgba(206 + v, 110 + v * 0.7, 66 + v * 0.5, 1); g.fillRect(x, y, 64, 64);
      const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(0.18, 'rgba(0,0,0,0)'); gr.addColorStop(0.86, 'rgba(255,220,180,.10)'); gr.addColorStop(1, 'rgba(255,230,200,.2)'); g.fillStyle = gr; g.fillRect(x, y, 64, 64);
      g.fillStyle = 'rgba(40,20,12,.5)'; g.fillRect(x, y, 2, 64);
      if (R() < 0.3) { g.fillStyle = rgba(90, 100, 60, rnd(0.15, 0.4)); g.beginPath(); g.ellipse(x + rnd(10, 54), y + rnd(10, 54), rnd(4, 14), rnd(3, 9), 0, 0, 6.3); g.fill(); }
    }
    for (let r = 0; r < 8; r++) { const gr = hg.createLinearGradient(0, r * 32, 0, r * 32 + 32); gr.addColorStop(0, '#333'); gr.addColorStop(0.2, '#999'); gr.addColorStop(1, '#fff'); hg.fillStyle = gr; hg.fillRect(0, r * 32, 256, 32); hg.fillStyle = 'rgba(0,0,0,.5)'; for (let k = 0; k < 9; k++) hg.fillRect((k + (r % 2) * 0.5) * 32 - 1, r * 32, 2, 32); }
    std('tile', { map: T(c, { an }), normalMap: T(normalFrom(hc, 3), { srgb: false }), roughness: 0.8 }, { s: 2, uv: [2, 2.4] });
  }
  /* ---- old brick: 1.6 m ---- */
  {
    const c = noiseCanvas(256, 256, R, [150, 130, 108], [176, 156, 130], [40, 12], 14), g = c.getContext('2d');
    for (let y = 0; y < 256; y += 16) for (let x = -32 + ((y / 16) % 2) * 20; x < 256; x += 40) { const v = rnd(-24, 24), dk = R() < 0.2 ? 40 : 0; g.fillStyle = rgba(176 + v - dk, 96 + v * 0.6 - dk * 0.6, 68 + v * 0.4 - dk * 0.4, 0.95); g.fillRect(x + 1, y + 1, 37, 13); }
    for (let i = 0; i < 30; i++) { g.fillStyle = rgba(30, 34, 24, rnd(0.08, 0.3)); g.beginPath(); g.ellipse(R() * 256, R() * 256, rnd(6, 30), rnd(8, 40), 0, 0, 6.3); g.fill(); }
    std('brick', { map: T(c, { an }), roughness: 0.95 }, { s: 1.6 });
  }
  /* ---- foliage volume + bark + ground ---- */
  {
    const c = noiseCanvas(256, 256, R, [120, 150, 92], [214, 232, 170], [48, 16, 6], 22, 2.1), g = c.getContext('2d');
    for (let i = 0; i < 700; i++) { const l = R() < 0.5; g.fillStyle = l ? rgba(236, 248, 190, rnd(0.2, 0.5)) : rgba(40, 62, 30, rnd(0.2, 0.5)); g.beginPath(); g.ellipse(R() * 256, R() * 256, rnd(2, 6), rnd(1.2, 3), R() * 3, 0, 6.3); g.fill(); }
    std('leaf', { map: T(c), roughness: 0.9 }, { s: 3 });
    const b = noiseCanvas(128, 256, R, [112, 96, 80], [168, 150, 130], [30, 8], 22), bg = b.getContext('2d');
    for (let i = 0; i < 60; i++) { bg.strokeStyle = rgba(50, 38, 28, rnd(0.2, 0.5)); bg.lineWidth = rnd(1, 2.5); const x = R() * 128; bg.beginPath(); bg.moveTo(x, R() * 256); bg.lineTo(x + rnd(-4, 4), R() * 256); bg.stroke(); }
    std('bark', { map: T(b), roughness: 0.95 }, { s: 1.2 });
    const gc = noiseCanvas(512, 512, R, [112, 120, 66], [162, 140, 100], [160, 64, 20, 6], 26, 2), gg = gc.getContext('2d');
    for (let i = 0; i < 1600; i++) { gg.strokeStyle = rgba(rnd(90, 150), rnd(120, 160), rnd(50, 80), rnd(0.2, 0.5)); gg.lineWidth = 1; const x = R() * 512, y = R() * 512; gg.beginPath(); gg.moveTo(x, y); gg.lineTo(x + rnd(-3, 3), y - rnd(2, 6)); gg.stroke(); }
    std('ground', { map: T(gc, { an }), roughness: 1 }, { cast: false, s: 9 });
  }
  /* ---- cut-out atlas: fronds, leaves, bushes, chain link, lace, arches, bunting, railings ---- */
  const CUT = {};
  {
    const S = 1024, c = cv(S, S), g = c.getContext('2d');
    const cell = (n, x, y, w, h) => { CUT[n] = [(x + 2) / S, 1 - (y + h - 2) / S, (x + w - 2) / S, 1 - (y + 2) / S]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); };
    // palm frond (length along +x)
    cell('frond', 0, 0, 512, 128);
    g.strokeStyle = '#5d6a34'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.lineTo(508, 64); g.stroke();
    for (let i = 0; i < 64; i++) { const x = 8 + i * 7.8, l = 58 * Math.sin(Math.min(1, (i + 6) / 22) * 1.57) * (1 - Math.pow(i / 66, 3)); for (const s of [-1, 1]) { g.strokeStyle = rgba(rnd(70, 110), rnd(120, 160), rnd(40, 64), 1); g.lineWidth = rnd(4.5, 6.5); g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 20 + rnd(-3, 3), 64 + s * (l + rnd(-5, 2))); g.stroke(); } }
    g.restore();
    // banana leaf
    cell('banana', 0, 128, 512, 160);
    g.fillStyle = '#7fa648'; g.beginPath(); g.moveTo(6, 80); g.bezierCurveTo(90, -10, 420, 0, 508, 80); g.bezierCurveTo(420, 160, 90, 170, 6, 80); g.fill();
    for (let x = 30; x < 500; x += 9) { g.strokeStyle = rgba(60, 100, 40, rnd(0.2, 0.5)); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 10, 80); g.lineTo(x, 154); g.stroke(); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 14; i++) { const x = rnd(60, 480), s = R() < 0.5 ? 0 : 1; g.beginPath(); g.moveTo(x, s ? 160 : 0); g.lineTo(x + rnd(3, 8), s ? 160 : 0); g.lineTo(x + 8, s ? rnd(90, 120) : rnd(40, 70)); g.fill(); } g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#c8d68a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 80); g.lineTo(500, 80); g.stroke();
    g.restore();
    // bush / shrub cluster
    cell('bush', 0, 288, 256, 256);
    for (let i = 0; i < 520; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 112, x = 128 + Math.cos(a) * r, y = 138 + Math.sin(a) * r * 0.92; const sh = 0.55 + 0.45 * (1 - y / 256) + rnd(-0.1, 0.1); g.fillStyle = rgba(96 * sh, 150 * sh, 62 * sh, 1); g.beginPath(); g.ellipse(x, y, rnd(7, 13), rnd(3.5, 6), R() * 3.1, 0, 6.3); g.fill(); }
    g.restore();
    // potted plant: long arching leaves from the bottom centre
    cell('fern', 256, 288, 256, 256);
    for (let i = 0; i < 46; i++) { const a = -1.57 + rnd(-1.25, 1.25), l = rnd(120, 235), sh = rnd(0.6, 1.05); g.strokeStyle = rgba(84 * sh, 146 * sh, 60 * sh, 1); g.lineWidth = rnd(5, 11); g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 254); const ex = 128 + Math.cos(a) * l, ey = 254 + Math.sin(a) * l; g.quadraticCurveTo(128 + Math.cos(a) * l * 0.5, 254 + Math.sin(a) * l * 0.75, ex, Math.min(250, ey + Math.abs(Math.cos(a)) * l * 0.35)); g.stroke(); }
    g.restore();
    // bougainvillea
    cell('flower', 512, 288, 256, 256);
    for (let i = 0; i < 560; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 114, x = 128 + Math.cos(a) * r, y = 134 + Math.sin(a) * r * 0.95; if (R() < 0.48) { const sh = rnd(0.6, 1); g.fillStyle = rgba(90 * sh, 140 * sh, 60 * sh, 1); } else g.fillStyle = rgba(rnd(200, 245), rnd(40, 90), rnd(120, 170), 1); g.beginPath(); g.ellipse(x, y, rnd(6, 11), rnd(3.5, 6), R() * 3.1, 0, 6.3); g.fill(); }
    g.restore();
    // grass tuft
    cell('grass', 768, 288, 256, 128);
    for (let i = 0; i < 90; i++) { const x = rnd(10, 246), sh = rnd(0.6, 1.1); g.strokeStyle = rgba(120 * sh, 150 * sh, 70 * sh, 1); g.lineWidth = rnd(2.5, 5); g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + rnd(-8, 8), 70, x + rnd(-28, 28), rnd(8, 80)); g.stroke(); }
    g.restore();
    // chain link (tileable inside the cell)
    cell('chain', 0, 544, 256, 256);
    g.strokeStyle = '#aab0b2'; g.lineWidth = 3.2; for (let i = -256; i < 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); }
    g.fillStyle = '#9aa0a2'; g.fillRect(0, 0, 256, 7); g.fillRect(0, 249, 256, 7);
    g.restore();
    // lace eave trim (hangs down from the top edge)
    cell('lace', 256, 544, 256, 64);
    g.fillStyle = '#eadbcc'; g.fillRect(0, 0, 256, 22); for (let x = 16; x < 256; x += 32) { g.beginPath(); g.moveTo(x - 16, 20); g.quadraticCurveTo(x, 78, x + 16, 20); g.fill(); }
    g.globalCompositeOperation = 'destination-out'; for (let x = 16; x < 256; x += 32) { g.beginPath(); g.arc(x, 26, 5.5, 0, 6.3); g.fill(); g.beginPath(); g.arc(x - 16, 10, 3.5, 0, 6.3); g.fill(); g.beginPath(); g.arc(x, 43, 2.6, 0, 6.3); g.fill(); } g.globalCompositeOperation = 'source-over';
    g.restore();
    // white wall panel with arched openings
    cell('arch', 256, 608, 256, 128);
    g.fillStyle = '#f1ece0'; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(90,80,60,.25)'; g.fillRect(0, 108, 256, 20); for (let i = 0; i < 22; i++) { g.fillStyle = rgba(60, 60, 50, rnd(0.05, 0.16)); g.fillRect(R() * 256, 0, rnd(2, 6), rnd(20, 90)); }
    g.globalCompositeOperation = 'destination-out'; for (let x = 32; x < 256; x += 64) { g.beginPath(); g.moveTo(x - 20, 104); g.lineTo(x - 20, 50); g.arc(x, 50, 20, Math.PI, 0); g.lineTo(x + 20, 104); g.fill(); } g.globalCompositeOperation = 'source-over';
    g.restore();
    // bunting (purple / white pennants)
    cell('bunting', 512, 544, 256, 64);
    g.fillStyle = '#ddd'; g.fillRect(0, 0, 256, 4); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3f0ea' : '#7a4fc2'; g.beginPath(); g.moveTo(i * 32 + 2, 3); g.lineTo(i * 32 + 30, 3); g.lineTo(i * 32 + 16, 60); g.fill(); }
    g.restore();
    // steel railing / gate bars
    cell('rail', 512, 608, 256, 256);
    g.fillStyle = '#fff'; for (let x = 8; x < 256; x += 32) { g.fillRect(x, 14, 9, 242); g.beginPath(); g.moveTo(x - 5, 22); g.lineTo(x + 4.5, 0); g.lineTo(x + 14, 22); g.fill(); } g.fillRect(0, 40, 256, 12); g.fillRect(0, 222, 256, 12);
    g.restore();
    // leaf spray (canopy cards; light palette so it takes the same tint as the canopy volume)
    cell('spray', 768, 544, 256, 256);
    for (let i = 0; i < 300; i++) { const a = R() * 6.28, r = Math.pow(R(), 0.7) * 118, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; if (R() < r / 150) continue; const sh = rnd(0.62, 1.05); g.fillStyle = rgba(190 * sh, 222 * sh, 150 * sh, 1); g.save(); g.translate(x, y); g.rotate(R() * 6.28); g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(0, -6.5, 12, 0); g.quadraticCurveTo(0, 6.5, -11, 0); g.fill(); g.restore(); }
    g.restore();
    // hanging snack strips / cloth (shop clutter)
    cell('tufts', 768, 416, 256, 128);
    for (let i = 0; i < 40; i++) { const x = rnd(10, 246), sh = rnd(0.6, 1.1); g.strokeStyle = rgba(150 * sh, 140 * sh, 80 * sh, 1); g.lineWidth = rnd(2, 4); g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + rnd(-6, 6), 80, x + rnd(-20, 20), rnd(20, 90)); g.stroke(); }
    g.restore();
    std('cut', { map: T(c, { rep: false, an }), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }, { cast: false });
  }
  /* ---- facade atlas: 4x4 cells of 256 px, with a night emissive twin ---- */
  const FA = {};
  {
    const S = 1024, c = cv(2048, 2048), g = c.getContext('2d'), ec = cv(S, S), eg = ec.getContext('2d'); eg.fillStyle = '#000'; eg.fillRect(0, 0, S, S); g.scale(2, 2);
    const rc = cv(512, 512), rg = rc.getContext('2d'); rg.scale(0.5, 0.5); rg.fillStyle = 'rgb(0,205,0)'; rg.fillRect(0, 0, S, S); const GL = 'rgb(0,22,165)';
    const names = ['shutter', 'glass', 'glassLit', 'shutterOpen', 'door', 'foldGate', 'roller', 'shopOpen', 'glassFront', 'teakOpen', 'vent', 'louvre', 'ac', 'watWin', 'watDoor', 'meter'];
    names.forEach((n, i) => { const x = (i % 4) * 256, y = (i >> 2) * 256; FA[n] = [(x + 3) / S, 1 - (y + 253) / S, (x + 253) / S, 1 - (y + 3) / S]; });
    const at = (i, G, fn) => { G.save(); G.translate((i % 4) * 256, (i >> 2) * 256); G.beginPath(); G.rect(0, 0, 256, 256); G.clip(); fn(G); G.restore(); };
    const wood = (G, x, y, w, h, base, vert) => { G.fillStyle = base; G.fillRect(x, y, w, h); for (let i = 0; i < 26; i++) { G.fillStyle = rgba(20, 10, 4, rnd(0.05, 0.2)); if (vert) G.fillRect(x + R() * w, y, rnd(1, 3), h); else G.fillRect(x, y + R() * h, w, rnd(1, 3)); } };
    const dirt = (G) => { const gr = G.createLinearGradient(0, 170, 0, 256); gr.addColorStop(0, 'rgba(40,30,20,0)'); gr.addColorStop(1, 'rgba(40,30,20,.3)'); G.fillStyle = gr; G.fillRect(0, 170, 256, 86); };
    // 0 teak louvre shutters (closed)
    at(0, g, (G) => { wood(G, 0, 0, 256, 256, '#5a3a22', true); for (const x of [14, 132]) { wood(G, x, 14, 110, 228, '#6e4a2c', true); for (let y = 24; y < 232; y += 11) { G.fillStyle = 'rgba(20,10,4,.65)'; G.fillRect(x + 10, y, 90, 4); G.fillStyle = 'rgba(255,220,170,.12)'; G.fillRect(x + 10, y + 4, 90, 2); } G.strokeStyle = '#2c1a0e'; G.lineWidth = 4; G.strokeRect(x, 14, 110, 228); } dirt(G); });
    // 1,2 sash window
    const sash = (G, lit) => {
      G.fillStyle = '#e9e3d6'; G.fillRect(0, 0, 256, 256); G.fillStyle = 'rgba(70,60,46,.35)'; G.fillRect(10, 10, 236, 236);
      const gr = G.createLinearGradient(0, 16, 0, 240); gr.addColorStop(0, '#b4c6ce'); gr.addColorStop(0.3, '#6f838d'); gr.addColorStop(0.62, '#2c383f'); gr.addColorStop(1, '#1c2428'); G.fillStyle = gr; G.fillRect(16, 16, 224, 224);
      // interior: back wall glow, a shelf / picture, curtains with folds
      G.fillStyle = lit ? 'rgba(214,170,110,.5)' : 'rgba(70,62,52,.5)'; G.fillRect(80, 60, 100, 180); G.fillStyle = 'rgba(20,16,12,.55)'; G.fillRect(96, 150, 66, 8); G.fillRect(104, 90, 34, 44);
      for (const [x0, w] of [[16, 62], [178, 62]]) { const cg = G.createLinearGradient(x0, 0, x0 + w, 0); for (let k = 0; k <= 6; k++) cg.addColorStop(k / 6, k % 2 ? 'rgba(236,226,204,.92)' : 'rgba(186,172,146,.92)'); G.fillStyle = cg; G.beginPath(); G.moveTo(x0, 16); G.lineTo(x0 + w, 16); G.quadraticCurveTo(x0 + (x0 < 100 ? w * 0.5 : w * 0.5), 150, x0 + (x0 < 100 ? 6 : w - 6), 240); G.lineTo(x0 < 100 ? x0 : x0 + w, 240); G.lineTo(x0 < 100 ? x0 : x0 + w, 16); G.fill(); }
      // sky / street reflection on the panes
      G.fillStyle = 'rgba(255,255,255,.13)'; G.beginPath(); G.moveTo(30, 240); G.lineTo(120, 16); G.lineTo(160, 16); G.lineTo(70, 240); G.fill(); G.fillStyle = 'rgba(255,255,255,.07)'; G.beginPath(); G.moveTo(150, 240); G.lineTo(214, 16); G.lineTo(228, 16); G.lineTo(164, 240); G.fill();
      const rf = G.createLinearGradient(0, 16, 0, 110); rf.addColorStop(0, 'rgba(210,228,236,.34)'); rf.addColorStop(1, 'rgba(210,228,236,0)'); G.fillStyle = rf; G.fillRect(16, 16, 224, 94);
      G.fillStyle = '#efe9dc'; G.fillRect(121, 16, 14, 224); G.fillRect(16, 117, 224, 12); G.fillStyle = 'rgba(0,0,0,.25)'; G.fillRect(135, 16, 2, 224); G.fillRect(16, 129, 224, 2); G.fillRect(16, 16, 224, 4); G.fillRect(16, 16, 4, 224);
      G.fillStyle = 'rgba(60,50,40,.3)'; G.fillRect(0, 242, 256, 14);
    };
    const sashR = () => (G) => { G.fillStyle = GL; G.fillRect(16, 16, 224, 224); G.fillStyle = 'rgb(0,190,0)'; G.fillRect(121, 16, 14, 224); G.fillRect(16, 117, 224, 12); };
    at(1, rg, sashR()); at(2, rg, sashR());
    at(1, eg, (G) => { const gr = G.createRadialGradient(170, 70, 2, 170, 70, 60); gr.addColorStop(0, 'rgb(120,84,40)'); gr.addColorStop(0.3, 'rgb(40,28,14)'); gr.addColorStop(1, 'rgb(0,0,0)'); G.fillStyle = gr; G.fillRect(16, 16, 224, 224); G.fillStyle = 'rgb(46,32,16)'; G.fillRect(166, 70, 6, 150); G.fillStyle = '#000'; G.fillRect(121, 16, 14, 224); G.fillRect(16, 117, 224, 12); });
    at(8, rg, (G) => { G.fillStyle = 'rgb(0,90,150)'; G.fillRect(0, 0, 256, 256); G.fillStyle = GL; G.fillRect(8, 8, 116, 240); G.fillRect(132, 8, 116, 240); });
    at(11, rg, (G) => { G.fillStyle = GL; G.fillRect(18, 18, 220, 220); });
    at(5, rg, (G) => { G.fillStyle = 'rgb(0,120,130)'; G.fillRect(0, 0, 256, 256); }); at(6, rg, (G) => { G.fillStyle = 'rgb(0,130,110)'; G.fillRect(0, 0, 256, 256); });
    at(1, g, (G) => sash(G, false)); at(2, g, (G) => sash(G, true));
    at(2, eg, (G) => { const gr = G.createLinearGradient(0, 16, 0, 240); gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(1, '#e89a4a'); G.fillStyle = gr; G.fillRect(16, 16, 224, 224); G.fillStyle = 'rgba(120,60,20,.45)'; G.fillRect(16, 16, 66, 224); G.fillRect(176, 16, 64, 224); G.fillStyle = '#1a120a'; G.fillRect(122, 16, 12, 224); G.fillRect(16, 118, 224, 10); });
    // 3 shutters open, interior
    at(3, g, (G) => { wood(G, 0, 0, 256, 256, '#5a3a22', true); G.fillStyle = '#17110c'; G.fillRect(62, 14, 132, 228); G.fillStyle = 'rgba(200,170,120,.18)'; G.fillRect(70, 150, 116, 92); for (const x of [6, 196]) { wood(G, x, 14, 54, 228, '#6e4a2c', true); for (let y = 24; y < 232; y += 11) { G.fillStyle = 'rgba(20,10,4,.6)'; G.fillRect(x + 6, y, 42, 4); } } });
    at(3, eg, (G) => { const gr = G.createLinearGradient(0, 14, 0, 242); gr.addColorStop(0, '#ffcf8a'); gr.addColorStop(1, '#b8682a'); G.fillStyle = gr; G.fillRect(62, 14, 132, 228); G.fillStyle = '#20140a'; G.fillRect(62, 120, 132, 6); G.fillRect(125, 14, 6, 228); });
    // 4 panelled door
    at(4, g, (G) => { G.fillStyle = '#e4ddcf'; G.fillRect(0, 0, 256, 256); wood(G, 22, 12, 212, 244, '#6b4429', true); G.strokeStyle = 'rgba(20,10,4,.7)'; G.lineWidth = 3; for (const [x, y, w, h] of [[38, 28, 80, 90], [138, 28, 80, 90], [38, 136, 80, 104], [138, 136, 80, 104]]) G.strokeRect(x, y, w, h); G.fillStyle = '#1a0e06'; G.fillRect(126, 12, 4, 244); G.fillStyle = '#c9a54a'; G.fillRect(112, 130, 8, 16); dirt(G); });
    // 5 steel folding gate
    at(5, g, (G) => { G.fillStyle = '#6f7f88'; G.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 16) { G.fillStyle = (x / 16) % 2 ? '#8796a0' : '#5d6c75'; G.fillRect(x, 0, 14, 256); G.fillStyle = 'rgba(0,0,0,.45)'; G.fillRect(x + 14, 0, 2, 256); } for (let i = 0; i < 40; i++) { G.fillStyle = rgba(120, 70, 36, rnd(0.1, 0.45)); G.fillRect(R() * 256, rnd(120, 256), rnd(2, 6), rnd(10, 70)); } G.fillStyle = '#39424a'; G.fillRect(0, 0, 256, 16); dirt(G); });
    // 6 roller shutter
    at(6, g, (G) => { G.fillStyle = '#9a9c98'; G.fillRect(0, 0, 256, 256); for (let y = 16; y < 256; y += 9) { G.fillStyle = 'rgba(0,0,0,.28)'; G.fillRect(0, y, 256, 2); G.fillStyle = 'rgba(255,255,255,.16)'; G.fillRect(0, y + 2, 256, 2); } G.fillStyle = '#5a5c5a'; G.fillRect(0, 0, 256, 18); for (let i = 0; i < 26; i++) { G.fillStyle = rgba(110, 66, 36, rnd(0.08, 0.35)); G.fillRect(R() * 256, rnd(20, 256), rnd(2, 8), rnd(10, 80)); } dirt(G); });
    // 7 open shop
    const shop = (G, em) => { G.fillStyle = em ? '#c9b48a' : '#241c16'; G.fillRect(0, 0, 256, 256); for (let s = 0; s < 4; s++) { const y = 34 + s * 42; G.fillStyle = em ? '#5a4630' : '#3a2c20'; G.fillRect(8, y + 30, 240, 5); for (let i = 0; i < 17; i++) { const k = ['#e8574a', '#f2c14e', '#7fb069', '#3e9bb5', '#f08a4b', '#f0ece0', '#c84a8a'][(i * 7 + s * 3) % 7]; G.fillStyle = k; G.globalAlpha = em ? 0.95 : 0.8; const h = 14 + ((i * 5 + s) % 4) * 4; G.fillRect(12 + i * 14, y + 30 - h, 11, h); } G.globalAlpha = 1; } G.fillStyle = em ? '#7a5a38' : '#4a3626'; G.fillRect(0, 204, 256, 52); for (let i = 0; i < 9; i++) { G.fillStyle = ['#e8c14e', '#d8503a', '#6fa86a'][i % 3]; G.fillRect(8 + i * 28, 0, 6, 26 + (i % 3) * 8); } if (em) { G.fillStyle = '#fff7e0'; G.fillRect(40, 4, 176, 7); } };
    at(7, g, (G) => shop(G, false)); at(7, eg, (G) => shop(G, true));
    // 8 aluminium glass front
    at(8, g, (G) => { G.fillStyle = '#b9bcbc'; G.fillRect(0, 0, 256, 256); for (let i = 0; i < 2; i++) { const x = 8 + i * 124; const gr = G.createLinearGradient(0, 8, 0, 248); gr.addColorStop(0, '#93a8b2'); gr.addColorStop(0.5, '#445058'); gr.addColorStop(1, '#2a3238'); G.fillStyle = gr; G.fillRect(x, 8, 116, 240); G.fillStyle = 'rgba(255,255,255,.12)'; G.beginPath(); G.moveTo(x + 10, 248); G.lineTo(x + 70, 8); G.lineTo(x + 100, 8); G.lineTo(x + 40, 248); G.fill(); } for (let i = 0; i < 2; i++) { const x = 8 + i * 124; for (let s2 = 0; s2 < 4; s2++) { G.fillStyle = 'rgba(20,24,26,.5)'; G.fillRect(x + 6, 74 + s2 * 40, 104, 4); for (let k = 0; k < 8; k++) { G.fillStyle = ['rgba(232,87,74,.45)', 'rgba(242,193,78,.45)', 'rgba(127,176,105,.45)', 'rgba(62,155,181,.45)'][(k + s2 + i) % 4]; G.fillRect(x + 8 + k * 13, 56 + s2 * 40, 10, 18); } } } G.fillStyle = '#e8c14e'; G.fillRect(30, 120, 44, 60); G.fillStyle = '#d8503a'; G.fillRect(170, 60, 50, 36); G.fillStyle = '#b9bcbc'; G.fillRect(0, 196, 256, 6); G.fillStyle = '#9a9c9c'; G.fillRect(112, 110, 6, 40); G.fillRect(138, 110, 6, 40); });
    at(8, eg, (G) => { for (let i = 0; i < 2; i++) { const x = 8 + i * 124; G.fillStyle = '#dfe9e6'; G.fillRect(x, 8, 116, 240); for (let s = 0; s < 4; s++) { G.fillStyle = '#7d8a86'; G.fillRect(x + 6, 70 + s * 40, 104, 5); for (let k = 0; k < 8; k++) { G.fillStyle = ['#e8574a', '#f2c14e', '#7fb069', '#3e9bb5', '#f08a4b'][(k + s + i) % 5]; G.fillRect(x + 8 + k * 13, 52 + s * 40, 10, 18); } } } G.fillStyle = '#8a6a20'; G.fillRect(30, 120, 44, 60); G.fillStyle = '#000'; G.fillRect(0, 196, 256, 6); G.fillRect(124, 0, 8, 256); });
    // 9 open teak house front
    at(9, g, (G) => { G.fillStyle = '#17110c'; G.fillRect(0, 0, 256, 256); G.fillStyle = 'rgba(190,150,100,.16)'; G.fillRect(30, 150, 196, 106); G.fillStyle = '#3a2a1c'; G.fillRect(60, 170, 70, 50); G.fillRect(160, 150, 50, 80); for (const x of [0, 216]) wood(G, x, 0, 40, 256, '#5a3a22', true); wood(G, 0, 0, 256, 20, '#4a2e1a', false); });
    at(9, eg, (G) => { const gr = G.createRadialGradient(128, 70, 6, 128, 110, 170); gr.addColorStop(0, '#ffe0a8'); gr.addColorStop(0.3, '#d9954a'); gr.addColorStop(1, '#3a1e0c'); G.fillStyle = gr; G.fillRect(40, 20, 176, 236); G.fillStyle = '#20120a'; G.fillRect(60, 170, 70, 50); G.fillRect(160, 150, 50, 80); });
    // 10 breeze blocks
    at(10, g, (G) => { G.fillStyle = '#cfc8ba'; G.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { G.fillStyle = '#2c2a26'; G.beginPath(); G.moveTo(x + 32, y + 8); G.lineTo(x + 56, y + 32); G.lineTo(x + 32, y + 56); G.lineTo(x + 8, y + 32); G.fill(); G.fillStyle = '#cfc8ba'; G.beginPath(); G.arc(x + 32, y + 32, 9, 0, 6.3); G.fill(); G.strokeStyle = 'rgba(60,54,46,.5)'; G.strokeRect(x, y, 64, 64); } dirt(G); });
    // 11 glass louvre
    at(11, g, (G) => { G.fillStyle = '#e4ddcf'; G.fillRect(0, 0, 256, 256); G.fillStyle = '#3c4a52'; G.fillRect(18, 18, 220, 220); for (let y = 22; y < 236; y += 22) { G.fillStyle = 'rgba(200,225,235,.5)'; G.fillRect(18, y, 220, 9); } G.fillStyle = '#e4ddcf'; G.fillRect(122, 18, 12, 220); });
    // 12 AC condenser
    at(12, g, (G) => { G.fillStyle = '#e2e0d8'; G.fillRect(0, 0, 256, 256); G.fillStyle = '#c9c6bc'; G.fillRect(0, 0, 256, 14); G.strokeStyle = '#8a8880'; G.lineWidth = 3; for (let r = 14; r < 96; r += 12) { G.beginPath(); G.arc(104, 134, r, 0, 6.3); G.stroke(); } G.fillStyle = '#55554f'; G.beginPath(); G.arc(104, 134, 12, 0, 6.3); G.fill(); for (let y = 40; y < 230; y += 10) { G.fillStyle = '#9a988f'; G.fillRect(212, y, 34, 4); } for (let i = 0; i < 16; i++) { G.fillStyle = rgba(110, 76, 44, rnd(0.1, 0.3)); G.fillRect(R() * 256, rnd(150, 256), rnd(2, 8), rnd(10, 60)); } });
    // 13 temple window, 14 temple door
    at(13, g, (G) => { G.fillStyle = '#f3efe4'; G.fillRect(0, 0, 256, 256); G.fillStyle = '#c99a2e'; G.beginPath(); G.moveTo(40, 256); G.lineTo(40, 96); G.quadraticCurveTo(128, -40, 216, 96); G.lineTo(216, 256); G.fill(); G.fillStyle = '#6e1f1a'; G.fillRect(60, 104, 136, 152); G.fillStyle = '#c99a2e'; G.fillRect(124, 104, 8, 152); for (let y = 120; y < 250; y += 28) for (const x of [70, 140]) { G.strokeStyle = '#d9b450'; G.lineWidth = 2; G.strokeRect(x, y, 46, 20); } });
    at(14, g, (G) => { G.fillStyle = '#c99a2e'; G.fillRect(0, 0, 256, 256); G.fillStyle = '#7a1f1a'; G.fillRect(18, 18, 220, 238); G.fillStyle = '#d9b450'; G.fillRect(124, 18, 8, 238); for (let y = 30; y < 240; y += 42) for (const x of [30, 142]) { G.strokeStyle = '#e3c060'; G.lineWidth = 3; G.strokeRect(x, y, 84, 32); G.beginPath(); G.arc(x + 42, y + 16, 9, 0, 6.3); G.stroke(); } });
    // 15 meter + breaker boxes on bare wall (keeps the wall tint: light neutral)
    at(15, g, (G) => { G.fillStyle = '#ece6d8'; G.fillRect(0, 0, 256, 256); G.fillStyle = '#d7d2c4'; G.fillRect(30, 30, 90, 130); G.fillStyle = '#2a2a2a'; G.beginPath(); G.arc(75, 80, 30, 0, 6.3); G.fill(); G.fillStyle = '#e8e4d8'; G.beginPath(); G.arc(75, 80, 24, 0, 6.3); G.fill(); G.fillStyle = '#8a8d8f'; G.fillRect(150, 50, 70, 96); G.fillStyle = '#333'; G.fillRect(160, 62, 50, 30); G.strokeStyle = '#222'; G.lineWidth = 5; G.beginPath(); G.moveTo(75, 30); G.lineTo(75, 0); G.moveTo(185, 50); G.lineTo(185, 0); G.moveTo(120, 100); G.lineTo(150, 100); G.stroke(); });
    const map = T(c, { rep: false, an }), em = T(ec, { rep: false }), rm = T(rc, { rep: false, srgb: false });
    std('fac', { map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1, roughnessMap: rm, metalnessMap: rm, envMapIntensity: 1.6 }, { cast: false });
    ctx.night.mat(M.fac, 1.25, 0);
  }
  /* ---- signage atlas (Thai script on canvas / boards) ---- */
  const SG = {};
  {
    const S = 2048, SH = 1024, c = cv(S, SH), g = c.getContext('2d'); let px = 0, py = 0, rowH = 0;
    const sign = (id, w, h, fn) => { if (px + w > S) { px = 0; py += rowH + 4; rowH = 0; } SG[id] = [(px + 2) / S, 1 - (py + h - 2) / SH, (px + w - 2) / S, 1 - (py + 2) / SH]; g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(g, w, h);
      for (let i = 0; i < w / 14; i++) { g.fillStyle = rgba(60, 50, 36, rnd(0.03, 0.12)); g.fillRect(R() * w, 0, rnd(2, 8), rnd(h * 0.3, h)); }
      g.fillStyle = 'rgba(255,250,235,.07)'; g.fillRect(0, 0, w, h); g.restore(); px += w + 4; rowH = Math.max(rowH, h); };
    const banner = (bg, fg, th, en, o = {}) => (G, w, h) => { G.fillStyle = bg; G.fillRect(0, 0, w, h); if (o.border) { G.strokeStyle = o.border; G.lineWidth = 6; G.strokeRect(5, 5, w - 10, h - 10); } G.fillStyle = fg; G.textAlign = 'center'; G.textBaseline = 'middle'; const fs = o.fs || (en ? h * 0.5 : h * 0.6); G.font = `800 ${fs}px ${TH}`; G.fillText(th, w / 2, en ? h * 0.42 : h * 0.52, w - 20); if (en) { G.fillStyle = o.fg2 || fg; G.font = `600 ${h * 0.17}px ${TH}`; G.fillText(en, w / 2, h * 0.82, w - 20); } };
    sign('phu', 512, 128, banner('#27402f', '#f6ecd0', 'ภูพยัคฆ์ คาเฟ่', 'PHU PAYAK · COFFEE & BAKERY', { border: '#c9a54a' }));
    sign('wat', 512, 160, banner('#1f5a3a', '#e8c060', 'วัดหัวข่วง', 'WAT HUA KHUANG · NAN', { border: '#d9a640' }));
    sign('noodle', 640, 110, banner('#2f8f3a', '#ffffff', 'ก๋วยเตี๋ยว · ข้าวซอย', null, { fs: 62 }));
    sign('steak', 384, 128, banner('#3a2a20', '#f2c21b', 'สเต็ก', 'STEAK HOUSE', { fg2: '#fff' }));
    sign('baanfai', 384, 128, banner('#2a2018', '#fff0d0', 'บ้านไฟ', 'C A F É', { border: '#8a5a36' }));
    sign('wood', 512, 110, banner('#f0c832', '#b0201c', 'ร้านไม้ · เฟอร์นิเจอร์', null, { fs: 56 }));
    sign('mart', 512, 110, banner('#1f58a8', '#ffffff', 'ร้านขายของชำ', 'MINI MART', {}));
    sign('oil', 448, 96, banner('#c8261f', '#ffffff', 'เปลี่ยนถ่ายน้ำมันเครื่อง', null, { fs: 46 }));
    sign('food', 448, 96, banner('#f4d23a', '#c0241c', 'อาหารตามสั่ง', null, { fs: 58 }));
    sign('moto', 512, 96, banner('#f2f0e8', '#1c3f94', 'ร้านซ่อมมอเตอร์ไซค์', null, { fs: 52, border: '#c8261f' }));
    sign('laundry', 384, 96, banner('#2d7fb8', '#ffffff', 'ซัก อบ รีด', null, { fs: 60 }));
    sign('barber', 320, 96, banner('#38384a', '#ffe9b0', 'ตัดผมชาย', null, { fs: 56 }));
    sign('coffee', 320, 96, banner('#5a3420', '#ffe9c0', 'กาแฟสด', 'FRESH COFFEE', {}));
    sign('ice', 256, 96, banner('#e8f2fa', '#1c5fb0', 'น้ำแข็ง', null, { fs: 60 }));
    sign('stP', 256, 76, banner('#1f4fa0', '#ffffff', 'ถนนผากอง', 'Thanon Phakong', { border: '#ffffff', fg2: '#dfe8ff' }));
    sign('stM', 256, 76, banner('#1f4fa0', '#ffffff', 'ถนนมหาวงศ์', 'Thanon Mahawong', { border: '#ffffff', fg2: '#dfe8ff' }));
    sign('ikim', 256, 76, (G, w, h) => { G.fillStyle = '#6e4a2c'; G.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { G.fillStyle = rgba(30, 16, 8, rnd(0.1, 0.3)); G.fillRect(0, R() * h, w, 2); } G.fillStyle = '#f4e6c4'; G.textAlign = 'center'; G.textBaseline = 'middle'; G.font = `italic 700 ${h * 0.56}px Georgia,serif`; G.fillText('Ik & Im', w / 2, h * 0.54); });
    sign('wc', 160, 76, banner('#f2f0e8', '#1c3f94', 'ห้องน้ำ', null, { fs: 44 }));
    sign('n2', 96, 76, banner('#f08a1e', '#ffffff', '2', null, { fs: 58 })); sign('n6', 96, 76, banner('#f08a1e', '#ffffff', '6', null, { fs: 58 }));
    // fuel price boards (5 rows) and a pump face
    sign('prices', 256, 480, (G, w, h) => { G.fillStyle = '#16181b'; G.fillRect(0, 0, w, h); const P = [['ดีเซล', '#2a6fd0', '32.94'], ['ดีเซลพรีเมียม', '#1e3f8c', '44.64'], ['แก๊สโซฮอล์ 91', '#2f9a4a', '34.88'], ['แก๊สโซฮอล์ 95', '#e8862a', '35.25'], ['อี 20', '#c8261f', '33.04']]; P.forEach(([n, col, pr], i) => { const y = i * 96; G.fillStyle = '#0c0d0f'; G.fillRect(6, y + 6, w - 12, 84); G.fillStyle = col; G.fillRect(6, y + 6, w - 12, 26); G.fillStyle = '#fff'; G.textAlign = 'left'; G.textBaseline = 'middle'; G.font = `700 19px ${TH}`; G.fillText(n, 14, y + 20); G.fillStyle = '#ffd23a'; G.textAlign = 'right'; G.font = '700 50px "DejaVu Sans Mono",Consolas,monospace'; G.fillText(pr, w - 14, y + 63); }); });
    sign('pump', 128, 256, (G, w, h) => { G.fillStyle = '#f1efe8'; G.fillRect(0, 0, w, h); G.fillStyle = '#d2262a'; G.fillRect(0, 0, w, 34); G.fillStyle = '#f2c21b'; G.fillRect(0, 34, w, 10); G.fillStyle = '#10161b'; G.fillRect(14, 56, 100, 58); G.fillStyle = '#7fe08a'; G.font = '700 17px "DejaVu Sans Mono",monospace'; G.textAlign = 'right'; G.fillText('000.00', 108, 76); G.fillText('00.000', 108, 96); G.fillStyle = '#c9c6bc'; G.fillRect(14, 124, 100, 40); ['#2a6fd0', '#2f9a4a', '#e8862a', '#c8261f'].forEach((k, i) => { G.fillStyle = k; G.fillRect(14 + i * 26, 130, 22, 28); }); G.fillStyle = '#f2c21b'; G.fillRect(0, 176, w, 80); G.fillStyle = '#d2262a'; G.fillRect(0, 238, w, 18); });
    sign('land', 320, 128, banner('#fdf6e0', '#c0241c', 'ขายที่ดิน', 'LAND FOR SALE', { border: '#c0241c', fg2: '#222' }));
    sign('welcome', 448, 96, banner('#7a1f1a', '#f0d070', 'ยินดีต้อนรับ', null, { fs: 54, border: '#d9a640' }));
    const map = T(c, { rep: false, an });
    std('sign', { map, roughness: 0.75, side: THREE.DoubleSide }, { cast: false });
    std('signLit', { map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6, side: THREE.DoubleSide }, { cast: false });
    ctx.night.mat(M.signLit, 0.85, 0);
  }
  /* ---- decals: 4x4 cells (alpha blended, on the road) ---- */
  const DC = {};
  {
    const S = 512, c = cv(S, S), g = c.getContext('2d');
    ['patch', 'crack', 'manhole', 'grate', 'oil', 'tar', 'sand', 'pothole', 'leaves', 'stain', 'arrow', 'skid', 'streak', 'damp', 'peel', 'rust'].forEach((n, i) => { const x = (i % 4) * 128, y = (i >> 2) * 128; DC[n] = [(x + 2) / S, 1 - (y + 126) / S, (x + 126) / S, 1 - (y + 2) / S]; });
    const at = (i, fn) => { g.save(); g.translate((i % 4) * 128, (i >> 2) * 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); fn(); g.restore(); };
    const blob = (x, y, rx, ry, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x, -y); g.fillStyle = gr; g.fillRect(x - 80, y - 80, 160, 160); g.restore(); };
    at(0, () => { g.fillStyle = 'rgba(40,40,42,.5)'; g.fillRect(10, 14, 108, 100); for (let i = 0; i < 300; i++) { g.fillStyle = rgba(90, 90, 88, rnd(0.1, 0.4)); g.fillRect(rnd(10, 118), rnd(14, 114), 1.5, 1.5); } g.strokeStyle = 'rgba(12,12,12,.8)'; g.lineWidth = 2.5; g.strokeRect(10, 14, 108, 100); });
    at(1, () => { for (let k = 0; k < 4; k++) { g.strokeStyle = rgba(14, 14, 14, rnd(0.5, 0.85)); g.lineWidth = rnd(1, 2.4); g.beginPath(); let x = rnd(10, 40), y = rnd(10, 118); g.moveTo(x, y); for (let i = 0; i < 12; i++) { x += rnd(4, 12); y += rnd(-9, 9); if (x > 120) break; g.lineTo(x, Math.max(6, Math.min(122, y))); } g.stroke(); } });
    at(2, () => { g.fillStyle = '#4a4744'; g.beginPath(); g.arc(64, 64, 56, 0, 6.3); g.fill(); g.strokeStyle = '#2a2826'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 53, 0, 6.3); g.stroke(); g.lineWidth = 3; for (let i = -40; i <= 40; i += 16) { g.beginPath(); g.moveTo(64 + i, 30); g.lineTo(64 + i, 98); g.moveTo(30, 64 + i); g.lineTo(98, 64 + i); g.stroke(); } blob(64, 64, 50, 50, 'rgba(110,80,50,.3)'); });
    at(3, () => { g.fillStyle = '#8f8a80'; g.fillRect(4, 24, 120, 80); g.strokeStyle = '#3a3835'; g.lineWidth = 3; g.strokeRect(4, 24, 120, 80); g.fillStyle = '#141414'; for (let x = 14; x < 116; x += 13) g.fillRect(x, 34, 7, 60); });
    at(4, () => { blob(64, 64, 50, 34, 'rgba(14,12,12,.75)'); blob(40, 80, 20, 14, 'rgba(14,12,12,.6)'); blob(88, 44, 14, 10, 'rgba(14,12,12,.6)'); });
    at(5, () => { g.strokeStyle = 'rgba(16,16,18,.85)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, 30); g.bezierCurveTo(50, 10, 60, 90, 120, 70); g.stroke(); g.beginPath(); g.moveTo(40, 120); g.bezierCurveTo(60, 80, 90, 110, 110, 20); g.stroke(); });
    at(6, () => { blob(64, 64, 60, 40, 'rgba(186,164,124,.6)'); for (let i = 0; i < 200; i++) { g.fillStyle = rgba(170, 150, 110, rnd(0.2, 0.6)); g.fillRect(rnd(10, 118), rnd(34, 94), 1.5, 1.5); } });
    at(7, () => { blob(64, 64, 52, 40, 'rgba(24,22,20,.85)'); g.fillStyle = 'rgba(96,88,78,.9)'; g.beginPath(); g.ellipse(64, 66, 26, 18, 0.3, 0, 6.3); g.fill(); for (let i = 0; i < 40; i++) { g.fillStyle = rgba(140, 132, 120, rnd(0.4, 0.9)); g.fillRect(rnd(42, 86), rnd(54, 80), 2.5, 2.5); } });
    at(8, () => { for (let i = 0; i < 90; i++) { g.fillStyle = rgba(rnd(130, 190), rnd(110, 150), rnd(40, 70), rnd(0.6, 0.95)); g.beginPath(); g.ellipse(64 + rnd(-52, 52) * R(), 64 + rnd(-52, 52) * R(), rnd(2, 5), rnd(1, 2.5), R() * 3, 0, 6.3); g.fill(); } });
    at(9, () => { blob(64, 64, 60, 56, 'rgba(40,34,28,.4)'); blob(50, 76, 30, 26, 'rgba(40,34,28,.3)'); });
    at(10, () => { g.fillStyle = 'rgba(238,236,226,.9)'; g.beginPath(); g.moveTo(64, 6); g.lineTo(100, 50); g.lineTo(76, 50); g.lineTo(76, 122); g.lineTo(52, 122); g.lineTo(52, 50); g.lineTo(28, 50); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { g.fillRect(rnd(20, 108), rnd(4, 124), rnd(1, 5), rnd(1, 5)); } g.globalCompositeOperation = 'source-over'; });
    at(11, () => { for (const x of [44, 84]) { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(12,12,12,0)'); gr.addColorStop(0.5, 'rgba(12,12,12,.6)'); gr.addColorStop(1, 'rgba(12,12,12,0)'); g.fillStyle = gr; g.fillRect(x - 6, 0, 12, 128); } });
    at(12, () => { for (let i = 0; i < 16; i++) { const x = rnd(6, 118), w = rnd(3, 12), l = rnd(40, 124); const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, rgba(48, 50, 40, rnd(0.2, 0.42))); gr.addColorStop(1, 'rgba(48,50,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, l); } });
    at(13, () => { const gr = g.createLinearGradient(0, 20, 0, 128); gr.addColorStop(0, 'rgba(44,48,34,0)'); gr.addColorStop(0.6, 'rgba(54,56,42,.2)'); gr.addColorStop(1, 'rgba(44,48,36,.42)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 128); for (let x = 0; x <= 128; x += 8) g.lineTo(x, rnd(18, 70)); g.lineTo(128, 128); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const x0 of [0, 108]) { const e = g.createLinearGradient(x0, 0, x0 + 20, 0); e.addColorStop(x0 ? 0 : 1, 'rgba(0,0,0,0)'); e.addColorStop(x0 ? 1 : 0, 'rgba(0,0,0,1)'); g.fillStyle = e; g.fillRect(x0, 0, 20, 128); } g.globalCompositeOperation = 'source-over'; });
    at(14, () => { g.save(); g.beginPath(); for (let k = 0; k <= 16; k++) { const an = k / 16 * 6.283, rr = rnd(0.6, 1); g.lineTo(64 + Math.cos(an) * 54 * rr, 64 + Math.sin(an) * 40 * rr); } g.closePath(); g.clip(); g.fillStyle = '#a89c88'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 12) for (let x = -14 + ((y / 12) % 2) * 13; x < 128; x += 26) { const v = rnd(-18, 18); g.fillStyle = rgba(178 + v, 108 + v * 0.6, 82 + v * 0.4, 1); g.fillRect(x + 1, y + 1, 24, 10); } g.restore(); });
    at(15, () => { for (let i = 0; i < 9; i++) { const x = rnd(10, 114), w = rnd(3, 9), l = rnd(50, 124); const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, rgba(128, 66, 28, rnd(0.45, 0.8))); gr.addColorStop(1, 'rgba(128,66,28,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, l); } });
    const m = std('decal', { map: T(c, { rep: false, an }), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { cast: false, order: 2 });
    m.vertexColors = true;
  }
  /* ---- plain materials ---- */
  std('paint', { roughness: 0.5, metalness: 0.1 });
  std('ceil', { color: 0xf4f2ec, emissive: 0xdfe8ff, emissiveIntensity: 0, roughness: 0.8 }); ctx.night.mat(M.ceil, 0.5, 0);
  std('metal', { roughness: 0.42, metalness: 0.75 });
  M.shadow = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); M.shadow.name = 'shadow'; // cheap shadow-only proxies
  std('rim', { roughness: 0.3, metalness: 0.85, side: THREE.DoubleSide });
  { const m = new THREE.MeshPhysicalMaterial({ color: 0x2b363c, roughness: 0.05, metalness: 0.85, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8, vertexColors: true }); m.name = 'glass'; M.glass = m;
    const cp = new THREE.MeshPhysicalMaterial({ roughness: 0.42, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.5, vertexColors: true }); cp.name = 'carpaint'; M.carpaint = cp; }
  std('gold', { color: 0xd9a640, roughness: 0.32, metalness: 0.85 });
  std('fabric', { roughness: 0.9, side: THREE.DoubleSide });
  std('wire', { color: 0x141414, roughness: 0.8 }, { cast: false });
  M.mtn = new THREE.MeshLambertMaterial({ color: 0x66807a, flatShading: true }); M.mtn.name = 'mtn';
  // lamps: palette cells warm / cool white / red / amber / green / pink / blue / sodium
  const PAL = {};
  {
    const cols = ['#ffd9a0', '#f2f6ff', '#ff3b2f', '#ffb020', '#3bff6a', '#ff5fa8', '#5fb4ff', '#ffb45a'];
    const c = cv(8, 1), g = c.getContext('2d'); cols.forEach((k, i) => { g.fillStyle = k; g.fillRect(i, 0, 1, 1); });
    ['warm', 'white', 'red', 'amber', 'green', 'pink', 'blue', 'sodium'].forEach((n, i) => { PAL[n] = [(i + 0.3) / 8, 0.3, (i + 0.7) / 8, 0.7]; });
    const t = T(c, { rep: false }); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    std('lamp', { map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.08, roughness: 0.4 }, { cast: false });
    ctx.night.mat(M.lamp, 2.6, 0.08);
    std('sig', { map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.4 }, { cast: false });
  }
  {
    const c = cv(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    M.glow = new THREE.MeshBasicMaterial({ map: T(c, { rep: false }), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, side: THREE.DoubleSide });
    M.glow.name = 'glow'; M.glow.userData.cast = false; M.glow.userData.order = 3;
  }
  return { M, CUT, FA, SG, DC, PAL, WR };
}
