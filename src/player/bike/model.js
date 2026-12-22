// Kawasaki W175 (all black) — procedural model. Bike-local coords: +X right, +Y up, -Z forward,
// origin on the ground midway between the axles. Everything is merged into a handful of meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RAKE = 26 * Math.PI / 180;
export const DIM = { zF: -0.66, zR: 0.66, rF: 0.30, rR: 0.31, rake: RAKE, pivot: V(0, 0.84, -0.62 + 0.54 * Math.tan(RAKE)) };

// ---------------------------------------------------------------- palette (one material, many finishes)
const PAL = {
  gloss:   ['#08080a', 0.22, 0.10],
  frame:   ['#0e0e10', 0.42, 0.35],
  rubber:  ['#0b0b0b', 0.88, 0.00],
  chrome:  ['#f4f4f2', 0.07, 1.00],
  alu:     ['#b4b6b8', 0.34, 0.95],
  eng:     ['#151517', 0.50, 0.55],
  steel:   ['#c8cacc', 0.24, 1.00],
  amber:   ['#ff8a12', 0.25, 0.00],
  plate:   ['#e9e6dc', 0.55, 0.00],
  disc:    ['#8e9196', 0.30, 1.00],
  glass:   ['#020203', 0.05, 0.60],
  mirror:  ['#dfe6ee', 0.02, 1.00],
  vinyl:   ['#0d0d0e', 0.58, 0.00],
  tyre:    ['#0c0c0c', 0.82, 0.00],
  chain:   ['#55524a', 0.45, 0.90],
  satin:   ['#1c1c1e', 0.36, 0.75],
};
const PAL_KEYS = Object.keys(PAL);
const cellUV = (name) => { const i = PAL_KEYS.indexOf(name); if (i < 0) throw new Error('palette: ' + name); return [(i % 4 + 0.5) / 4, 1 - (Math.floor(i / 4) + 0.5) / 4]; };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function makePaletteTextures() {
  const a = canvas(4, 4), b = canvas(4, 4), ga = a.getContext('2d'), gb = b.getContext('2d');
  PAL_KEYS.forEach((k, i) => {
    const [col, rough, metal] = PAL[k];
    ga.fillStyle = col; ga.fillRect(i % 4, Math.floor(i / 4), 1, 1);
    gb.fillStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`; gb.fillRect(i % 4, Math.floor(i / 4), 1, 1);
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
  return { map: mk(a, true), orm: mk(b, false) };
}

// Height texture read through uv1: left half = seat ribs (vary in v), right half = tyre tread.
function makeBumpTexture() {
  const S = 256, c = canvas(S, S), g = c.getContext('2d');
  // seat ribs: soft pillow with a narrow groove each period
  for (let y = 0; y < S; y++) {
    const t = y / S, d = Math.min(t, 1 - t);                 // distance to groove at v = 0
    const h = Math.min(1, d / 0.16); const hv = Math.round(255 * (0.25 + 0.75 * Math.sqrt(h)));
    g.fillStyle = `rgb(${hv},${hv},${hv})`; g.fillRect(0, y, S / 2, 1);
  }
  // tyre: plain sidewall, grooved crown
  g.fillStyle = '#c8c8c8'; g.fillRect(S / 2, 0, S / 2, S);
  g.strokeStyle = '#8c8c8c'; g.lineCap = 'butt';
  const x0 = S / 2;
  g.lineWidth = 5; g.beginPath(); g.moveTo(x0 + 64, 0); g.lineTo(x0 + 64, S); g.stroke();              // centre groove
  g.lineWidth = 9;
  for (let k = -1; k < 3; k++) {                                                                      // chevrons (2 per tile)
    const y = k * S / 2;
    g.beginPath(); g.moveTo(x0 + 26, y + 62); g.lineTo(x0 + 54, y + 10); g.stroke();
    g.beginPath(); g.moveTo(x0 + 102, y + 62 + S / 4); g.lineTo(x0 + 74, y + 10 + S / 4); g.stroke();
  }
  g.lineWidth = 3; for (const x of [14, 114]) { g.beginPath(); g.moveTo(x0 + x, 0); g.lineTo(x0 + x, S); g.stroke(); } // sidewall rings
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.channel = 1; t.anisotropy = 4;
  return t;
}

function makeLensTexture() {
  const S = 256, c = canvas(S, S), g = c.getContext('2d');
  const r = g.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  r.addColorStop(0, '#ffffff'); r.addColorStop(0.16, '#fff6dc'); r.addColorStop(0.2, '#b9b6ac'); r.addColorStop(0.55, '#dcd9cf'); r.addColorStop(0.9, '#a9a79f'); r.addColorStop(1, '#6f6e6a');
  g.fillStyle = r; g.fillRect(0, 0, S, S);
  g.globalAlpha = 0.22;                                       // vertical fluting of the glass
  for (let x = 0; x < S; x += 10) { g.fillStyle = '#fff'; g.fillRect(x, 0, 3, S); g.fillStyle = '#333'; g.fillRect(x + 5, 0, 2, S); }
  g.globalAlpha = 0.18; g.strokeStyle = '#222'; g.lineWidth = 2;
  for (const y of [S * 0.36, S * 0.64]) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeGlowTexture() {
  const S = 64, c = canvas(S, S), g = c.getContext('2d');
  const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.45)'); r.addColorStop(0.6, 'rgba(255,255,255,0.1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Soft warm "studio street" reflection used only when the scene has no environment map.
function makeFallbackEnv() {
  const W = 256, H = 128, c = canvas(W, H), g = c.getContext('2d');
  const l = g.createLinearGradient(0, 0, 0, H);
  l.addColorStop(0, '#c9b8a0'); l.addColorStop(0.3, '#f3e2c4'); l.addColorStop(0.47, '#fff3d8'); l.addColorStop(0.52, '#6b5a48'); l.addColorStop(1, '#2a221b');
  g.fillStyle = l; g.fillRect(0, 0, W, H);
  for (const [x, y, r, a] of [[60, 34, 30, 0.9], [190, 26, 22, 0.6], [128, 12, 40, 0.5]]) {
    const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(255,250,235,${a})`); s.addColorStop(1, 'rgba(255,250,235,0)');
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.fillStyle = 'rgba(40,30,24,0.55)'; for (let x = 0; x < W; x += 37) g.fillRect(x, 50, 14, 16);   // dark building blocks on the horizon
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ---------------------------------------------------------------- geometry helpers
// Skin a stack of closed rings. Winding is fixed up automatically so normals face away from the ring centres.
function skin(rings, { capStart = false, capEnd = false, uv1 = null } = {}) {
  const nT = rings.length - 1, nA = rings[0].length, W = nA + 1;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= nT; i++) for (let j = 0; j <= nA; j++) { const p = rings[i][j % nA]; pos.push(p.x, p.y, p.z); uvs.push(i / nT, j / nA); }
  for (let i = 0; i < nT; i++) for (let j = 0; j < nA; j++) { const a = i * W + j, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const centre = (ring) => { const c = V(0, 0, 0); for (const p of ring) c.add(p); return c.multiplyScalar(1 / ring.length); };
  // orientation test
  let sum = 0; const A = V(), B = V(), C = V(), n = V(), m = V();
  for (let i = 0; i < nT; i++) {
    const c = centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5);
    for (let j = 0; j < nA; j++) {
      A.copy(rings[i][j]); B.copy(rings[i + 1][j]); C.copy(rings[i][(j + 1) % nA]);
      n.subVectors(B, A).cross(m.subVectors(C, A));
      sum += n.dot(m.copy(A).add(B).add(C).multiplyScalar(1 / 3).sub(c));
    }
  }
  const sideCount = (nT + 1) * W;
  const cap = (ring, start) => {
    const base = pos.length / 3, c = centre(ring);
    for (const p of ring) { pos.push(p.x, p.y, p.z); uvs.push(start ? 0 : 1, 0.5); }
    pos.push(c.x, c.y, c.z); uvs.push(start ? 0 : 1, 0.5);
    for (let j = 0; j < nA; j++) { const a = base + j, b = base + (j + 1) % nA, cc = base + nA; if (start) idx.push(cc, a, b); else idx.push(cc, b, a); }
  };
  if (capStart) cap(rings[0], true);
  if (capEnd) cap(rings[nT], false);
  if (sum < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = g.attributes.normal;                              // weld the seam normals
  for (let i = 0; i <= nT; i++) {
    const a = i * W, b = a + nA;
    n.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b));
    if (n.lengthSq() > 1e-12) { n.normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); }
  }
  if (uv1) {
    const u = new Float32Array((pos.length / 3) * 2);
    for (let k = 0; k < pos.length / 3; k++) { const o = k < sideCount ? uv1(uvs[k * 2], uvs[k * 2 + 1]) : [0.25, 0.5]; u[k * 2] = o[0]; u[k * 2 + 1] = o[1]; }
    g.setAttribute('uv1', new THREE.BufferAttribute(u, 2));
  }
  return g;
}

const loft = (nT, nA, fn, opt) => {
  const rings = [];
  for (let i = 0; i <= nT; i++) { const r = []; for (let j = 0; j < nA; j++) r.push(fn(i / nT, j / nA, V())); rings.push(r); }
  return skin(rings, opt);
};

// Surface of revolution about +Y. profile: [[r, y], ...]; repeat a point for a hard edge.
function lathe(profile, seg = 20, opt) {
  const rings = profile.map(([r, y]) => { const ring = []; for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; ring.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); } return ring; });
  return skin(rings, opt);
}
const toX = (g) => g.rotateZ(-Math.PI / 2);                       // +Y -> +X
const toXs = (g, sx) => g.rotateZ(-sx * Math.PI / 2);             // +Y -> +X (sx = 1) or -X (sx = -1), winding kept
const toFront = (g) => g.rotateX(-Math.PI / 2);                   // +Y -> -Z
const toBack = (g) => g.rotateX(Math.PI / 2);                     // +Y -> +Z
const CYC = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0));   // X->Z, Y->X, Z->Y
const mv = (g, x, y, z) => g.translate(x, y, z);
const mirrorX = (pts) => pts.map(([x, y, z]) => [-x, y, z]);

// Aim a geometry authored along +Y (from y = 0) from point a towards point b.
function aim(g, a, b) {
  const from = V(...a), dir = V(...b).sub(from).normalize();
  const q = new THREE.Quaternion();
  // rotate about X first when the direction lies in the YZ plane so local X stays sideways
  if (Math.abs(dir.x) < 1e-6) q.setFromAxisAngle(V(1, 0, 0), Math.atan2(dir.z, dir.y));
  else q.setFromUnitVectors(V(0, 1, 0), dir);
  g.applyQuaternion(q); g.translate(from.x, from.y, from.z); return g;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// Lathe laid along a->b. profile [[s, r]] with s in metres from a.
const rod = (a, b, profile, seg = 12, opt) => aim(lathe(profile.map(([s, r]) => [r, s]), seg, opt), a, b);

// Tube along a path. r: number or fn(t). raw: use the points as given (no spline).
function tube(pts, r, rs = 6, ts = 0, { raw = false, caps = true } = {}) {
  let P;
  if (raw || pts.length === 2) { P = pts.map((p) => V(...p)); }
  else { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal'); P = c.getPoints(ts || (pts.length - 1) * 5); }
  const n = P.length, rings = [];
  const T = V(), N = V(), B = V(), prevT = V();
  for (let i = 0; i < n; i++) {
    T.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    if (i === 0) { N.set(1, 0, 0); if (Math.abs(T.x) > 0.9) N.set(0, 1, 0); }
    N.addScaledVector(T, -N.dot(T)).normalize();
    B.crossVectors(T, N);
    const rr = typeof r === 'function' ? r(i / (n - 1)) : r, ring = [];
    for (let j = 0; j < rs; j++) { const a = j / rs * Math.PI * 2; ring.push(P[i].clone().addScaledVector(N, Math.cos(a) * rr).addScaledVector(B, Math.sin(a) * rr)); }
    rings.push(ring); prevT.copy(T);
  }
  return skin(rings, { capStart: caps, capEnd: caps });
}

// Rounded prism: superellipse cross-section a (X) by b (Z), extruded len along Y, centred.
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
function sbox(a, b, len, { exp = 4, nA = 16, edge = 0.18, simple = false } = {}) {
  const e = Math.min(a, b, len) * edge, half = Math.min(a, b) / 2;
  const lv = simple ? [[-len / 2, 1], [len / 2, 1]]
    : [[-len / 2, 1 - e / half], [-len / 2 + e * 0.3, 1 - e * 0.3 / half], [-len / 2 + e, 1], [len / 2 - e, 1], [len / 2 - e * 0.3, 1 - e * 0.3 / half], [len / 2, 1 - e / half]];
  const rings = lv.map(([y, s]) => { const ring = []; for (let j = 0; j < nA; j++) { const t = (j + 0.5) / nA * Math.PI * 2; ring.push(V(a / 2 * s * spow(Math.cos(t), 2 / exp), y, b / 2 * s * spow(Math.sin(t), 2 / exp))); } return ring; });
  return skin(rings, { capStart: true, capEnd: true });
}
const sboxAt = (a, b, len, x, y, z, opt) => mv(sbox(a, b, len, opt), x, y, z);
// Same prism but extruded along X with the profile in the side view: a along Z, b along Y.
const slab = (zLen, yLen, xLen, x, y, z, opt) => mv(sbox(zLen, yLen, xLen, opt).applyMatrix4(CYC), x, y, z);

// Smooth 1-D interpolation through evenly spaced keys.
function spl(keys) {
  return (t) => {
    const f = Math.min(Math.max(t, 0), 1) * (keys.length - 1), i = Math.min(Math.floor(f), keys.length - 2), u = f - i;
    const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(keys.length - 1, i + 2)];
    return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  };
}

// Mudguard: C-section shell swept around a wheel centre. Angle 0 = straight up, positive = towards +Z.
function mudguard(cy, cz, R, hw, droop, th, a0, a1, nT = 26) {
  const nA = 18, half = nA / 2;
  return loft(nT, nA, (t, a, out) => {
    const j = Math.round(a * nA);
    const outer = j < half, k = outer ? j / (half - 1) : (j - half) / (half - 1);
    const f = outer ? -1 + 2 * k : 1 - 2 * k;                           // across the width
    const ang = a0 + (a1 - a0) * t;
    const endTaper = Math.min(1, Math.min(t, 1 - t) / 0.06);
    const w = hw * (0.82 + 0.18 * Math.sqrt(endTaper));
    const rr = R + (outer ? th : 0) - droop * (1 - Math.cos(f * 1.25)) / (1 - Math.cos(1.25));
    return out.set(f * w, cy + Math.cos(ang) * rr, cz + Math.sin(ang) * rr);
  }, { capStart: true, capEnd: true });
}

// ---------------------------------------------------------------- part bins
function makeBin() {
  const list = [];
  const add = (g, cell) => {
    if (!g.index) { const n = g.attributes.position.count, ix = new Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(ix); }
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    if (cell) { const [u, v] = cellUV(cell), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = u; a[i * 2 + 1] = v; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
    else if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.attributes.uv1) { const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = 0.25; a[i * 2 + 1] = 0.5; } g.setAttribute('uv1', new THREE.BufferAttribute(a, 2)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'uv1'].includes(k)) g.deleteAttribute(k);
    list.push(g); return g;
  };
  const merge = (matrix) => { const g = mergeGeometries(list, false); for (const x of list) x.dispose(); if (matrix) g.applyMatrix4(matrix); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
  return { add, merge, list };
}

// ---------------------------------------------------------------- wheels (built around the origin, axle along X)
function buildWheel(bin, R, tyreHW, rimHW, rear) {
  const add = (g, cell) => bin.add(toX(g), cell);
  // tyre
  const hh = (R - 0.222) / 2, Rc = R - hh, prof = [], NP = 16;
  for (let i = 0; i <= NP; i++) { const ph = (-150 + 300 * i / NP) * Math.PI / 180; prof.push([Rc + hh * spow(Math.cos(ph), 0.85), tyreHW * spow(Math.sin(ph), 0.8)]); }
  add(lathe(prof, 44, { uv1: (t, a) => [0.52 + 0.46 * t, a * 28] }), 'tyre');
  // rim (closed section)
  const w = rimHW, rim = [[0.229, -w], [0.229, -w + 0.004], [0.215, -w + 0.007], [0.208, -w * 0.5], [0.206, 0], [0.208, w * 0.5], [0.215, w - 0.007], [0.229, w - 0.004], [0.229, w], [0.213, w], [0.2035, w * 0.55], [0.1995, 0], [0.2035, -w * 0.55], [0.213, -w], [0.229, -w]];
  add(lathe(rim, 44), 'chrome');
  // hub
  let fl, fr, fy;
  if (!rear) {
    add(lathe([[0, -0.072], [0.016, -0.072], [0.024, -0.066], [0.024, -0.05], [0.024, -0.05], [0.05, -0.048], [0.05, -0.04], [0.05, -0.04], [0.031, -0.034], [0.029, 0.034], [0.05, 0.04], [0.05, 0.04], [0.05, 0.048], [0.024, 0.05], [0.024, 0.05], [0.024, 0.066], [0.016, 0.072], [0, 0.072]], 18), 'eng');
    add(lathe([[0.03, 0.057], [0.07, 0.057], [0.07, 0.057], [0.07, 0.065], [0.03, 0.065]], 18), 'frame');                                   // disc carrier
    add(lathe([[0.066, 0.059], [0.128, 0.059], [0.128, 0.059], [0.128, 0.0635], [0.128, 0.0635], [0.066, 0.0635], [0.066, 0.0635], [0.066, 0.059]], 36), 'disc');
    fl = -0.044; fr = 0.044; fy = 0.048;
  } else {
    add(lathe([[0, -0.088], [0.016, -0.088], [0.03, -0.082], [0.03, -0.06], [0.03, -0.06], [0.076, -0.058], [0.082, -0.05], [0.082, -0.05], [0.074, -0.046], [0.074, -0.03], [0.082, -0.028], [0.082, -0.01], [0.074, -0.008], [0.074, 0.008], [0.082, 0.01], [0.082, 0.028], [0.082, 0.028], [0.07, 0.044], [0.03, 0.05], [0.03, 0.05], [0.03, 0.082], [0.016, 0.088], [0, 0.088]], 22), 'eng');
    add(lathe([[0.04, -0.07], [0.092, -0.07], [0.092, -0.07], [0.092, -0.066], [0.092, -0.066], [0.04, -0.066]], 30), 'chain');               // sprocket
    fl = -0.054; fr = 0.03; fy = 0.08;
  }
  // 36 cross-laced spokes
  const q = new THREE.Quaternion(), up = V(0, 1, 0), a = V(), b = V(), d = V();
  for (let i = 0; i < 36; i++) {
    const th = i / 36 * Math.PI * 2, side = i % 2 ? 1 : -1, lace = (Math.floor(i / 2) % 2 ? 1 : -1) * (rear ? 0.95 : 0.7);
    a.set(Math.cos(th + lace) * fy, side < 0 ? fl : fr, Math.sin(th + lace) * fy);
    b.set(Math.cos(th) * 0.202, side * 0.007, Math.sin(th) * 0.202);
    d.subVectors(b, a); const len = d.length();
    const g = new THREE.CylinderGeometry(0.0026, 0.0026, len, 4, 1, true);
    q.setFromUnitVectors(up, d.normalize()); g.applyQuaternion(q); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(g, 'steel');
  }
}

// ---------------------------------------------------------------- the bike
export function buildBikeModel() {
  const body = makeBin(), bodyPaint = makeBin(), front = makeBin(), frontPaint = makeBin(), wheelF = makeBin(), wheelR = makeBin();
  const { zF, zR, rF, rR } = DIM;
  const cr = Math.cos(RAKE), sr = Math.sin(RAKE);
  const fork = (x, s) => [x, rF + s * cr, zF + s * sr];           // point on a fork leg, s metres up from the axle

  buildWheel(wheelF, rF, 0.043, 0.031, false);
  buildWheel(wheelR, rR, 0.053, 0.04, true);

  // ============ FRONT (steered) ============
  for (const sx of [-1, 1]) {
    const x = sx * 0.095;
    front.add(rod(fork(x, -0.035), fork(x, 0.26), [[0, 0], [0, 0.02], [0.004, 0.027], [0.06, 0.027], [0.075, 0.023], [0.25, 0.022], [0.262, 0.026], [0.275, 0.026], [0.275, 0]], 14), 'alu');   // slider
    const gaiter = []; for (let i = 0; i <= 18; i++) gaiter.push([0.24 + i * 0.0145, i % 2 ? 0.031 : 0.0235]);
    front.add(rod(fork(x, 0), fork(x, 1), gaiter, 12), 'rubber');
    front.add(rod(fork(x, 0), fork(x, 1), [[0.49, 0.017], [0.715, 0.017], [0.715, 0.017], [0.72, 0.021], [0.727, 0.021], [0.727, 0.021], [0.731, 0.014], [0.731, 0]], 12), 'chrome');       // stanchion + cap
    // headlight ear + clamps
    front.add(rod(fork(x, 0), fork(x, 1), [[0.535, 0.0215], [0.535, 0.024], [0.55, 0.024], [0.55, 0.0215], [0.55, 0.0215]], 12), 'frame');
    front.add(rod(fork(x, 0), fork(x, 1), [[0.655, 0.0215], [0.655, 0.024], [0.67, 0.024], [0.67, 0.0215], [0.67, 0.0215]], 12), 'frame');
    front.add(sboxAt(0.008, 0.115, 0.075, sx * 0.108, 0.85, -0.452, { exp: 5, nA: 8, simple: true }), 'frame');
    // indicator
    front.add(tube([[sx * 0.108, 0.85, -0.47], [sx * 0.165, 0.85, -0.475]], 0.007, 6), 'rubber');
    front.add(mv(toFront(lathe([[0, 0], [0.018, 0.005], [0.027, 0.022], [0.028, 0.04]], 12)), sx * 0.185, 0.85, -0.44), 'frame');
    front.add(mv(toFront(lathe([[0.028, 0.04], [0.026, 0.052], [0.017, 0.063], [0, 0.067]], 12)), sx * 0.185, 0.85, -0.44), 'amber');
    // mudguard stays
    front.add(tube([fork(x, 0.03), [sx * 0.062, rF + 0.338 * Math.cos(-0.7), zF + 0.338 * Math.sin(-0.7)]], 0.0042, 5), 'chrome');
    front.add(tube([fork(x, 0.03), [sx * 0.062, rF + 0.338 * Math.cos(1.05), zF + 0.338 * Math.sin(1.05)]], 0.0042, 5), 'chrome');
    front.add(sboxAt(0.012, 0.03, 0.05, sx * 0.07, rF + 0.325, zF + 0.085, { nA: 8, simple: true }), 'frame');
    // grips, switchgear, levers, mirrors
    const g0 = [sx * 0.262, 1.04, -0.2695], g1 = [sx * 0.378, 1.04, -0.2445];
    front.add(rod(g0, g1, [[0, 0], [0, 0.022], [0.006, 0.022], [0.006, 0.0178], [0.03, 0.0185], [0.085, 0.0185], [0.108, 0.0178], [0.108, 0.021], [0.118, 0.021], [0.118, 0]], 12), 'rubber');
    front.add(sboxAt(0.036, 0.042, 0.04, sx * 0.238, 1.04, -0.276, { nA: 12 }), 'frame');
    front.add(tube([[sx * 0.232, 1.036, -0.292], [sx * 0.25, 1.032, -0.336], [sx * 0.3, 1.03, -0.334], [sx * 0.39, 1.028, -0.312]], (t) => 0.0052 - 0.001 * t, 5, 12), 'alu');
    front.add(mv(new THREE.SphereGeometry(0.0075, 8, 6), sx * 0.39, 1.028, -0.312), 'alu');
    front.add(tube([[sx * 0.2, 1.045, -0.288], [sx * 0.212, 1.1, -0.284], [sx * 0.258, 1.165, -0.272], [sx * 0.29, 1.195, -0.268]], 0.005, 6, 12), 'chrome');
    front.add(mv(toBack(lathe([[0, 0], [0.03, 0.003], [0.05, 0.012], [0.059, 0.025], [0.06, 0.031], [0.06, 0.031], [0.056, 0.033]], 20)), sx * 0.305, 1.225, -0.29), 'gloss');
    front.add(mv(toBack(lathe([[0.056, 0.031], [0.03, 0.0335], [0, 0.0345]], 20)), sx * 0.305, 1.225, -0.29), 'mirror');
    // bar risers
    front.add(sboxAt(0.03, 0.036, 0.06, sx * 0.042, 0.955, -0.338, { nA: 10 }), 'satin');
  }
  // yokes
  const yoke = (s, th, cell) => {
    const g = sbox(0.25, 0.092, th, { exp: 5, nA: 20 }); g.rotateX(RAKE);
    const p = fork(0, s); front.add(mv(g, 0, p[1] - sr * 0.02, p[2] + cr * 0.02), cell);
  };
  yoke(0.505, 0.03, 'frame'); yoke(0.70, 0.022, 'satin');
  // steering stem nut
  front.add(rod([0, DIM.pivot.y + cr * 0.098, DIM.pivot.z + sr * 0.098], [0, DIM.pivot.y + cr * 0.2, DIM.pivot.z + sr * 0.2], [[0, 0.016], [0.012, 0.016], [0.012, 0.016], [0.016, 0.01], [0.016, 0]], 6), 'chrome');
  // handlebar
  const barR = [[0.04, 0.985, -0.338], [0.1, 1.0, -0.333], [0.17, 1.034, -0.308], [0.26, 1.04, -0.27], [0.375, 1.04, -0.245]];
  front.add(tube([...mirrorX(barR).reverse(), ...barR], 0.0115, 8, 36), 'frame');
  front.add(sboxAt(0.034, 0.05, 0.036, 0.208, 1.058, -0.3, { nA: 10 }), 'eng');                                   // master cylinder
  front.add(tube([[0.072, 0.385, -0.555], [0.118, 0.56, -0.47], [0.128, 0.84, -0.4], [0.16, 0.98, -0.37], [0.205, 1.045, -0.315]], 0.0042, 5, 16), 'rubber');   // brake hose
  // axle + caliper
  front.add(toX(lathe([[0, -0.128], [0.012, -0.128], [0.012, -0.118], [0.008, -0.118], [0.008, 0.118], [0.012, 0.118], [0.012, 0.128], [0, 0.128]], 6)).translate(0, rF, zF), 'chrome');
  { const g = sbox(0.034, 0.05, 0.075, { nA: 12 }); g.rotateX(RAKE); front.add(mv(g, 0.063, rF + 0.085 * cr - 0.062 * sr, zF + 0.085 * sr + 0.062 * cr), 'eng'); }
  // headlight: bowl, chrome rim (lens is a separate emissive mesh)
  const HL = [0, 0.85, -0.432];
  frontPaint.add(mv(toFront(lathe([[0, 0], [0.034, 0.004], [0.062, 0.02], [0.08, 0.05], [0.089, 0.092], [0.091, 0.134]], 28)), ...HL));
  front.add(mv(toFront(lathe([[0.091, 0.128], [0.097, 0.131], [0.0995, 0.14], [0.098, 0.149], [0.093, 0.154], [0.087, 0.154], [0.087, 0.148]], 32)), ...HL), 'chrome');
  // single round clock
  { const a = [0, 0.925, -0.445], b = [0, 0.925 + 0.8, -0.445 + 0.6];
    front.add(rod(a, b, [[0, 0], [0, 0.03], [0.012, 0.043], [0.05, 0.045]], 18), 'gloss');
    front.add(rod(a, b, [[0.05, 0.045], [0.053, 0.048], [0.058, 0.047], [0.06, 0.042], [0.06, 0.042]], 18), 'chrome');
    front.add(rod(a, b, [[0.058, 0.042], [0.061, 0]], 18), 'glass'); }
  // front mudguard
  frontPaint.add(mudguard(rF, zF, 0.336, 0.06, 0.036, 0.004, -0.95, 1.4));

  // ============ BODY ============
  // tank
  const zT0 = -0.315, zT1 = 0.2;
  const tTop = spl([0.885, 0.93, 0.95, 0.955, 0.948, 0.932, 0.91, 0.882, 0.855]);
  const tBot = spl([0.76, 0.735, 0.72, 0.715, 0.712, 0.715, 0.722, 0.74, 0.765]);
  const tHw = spl([0.085, 0.128, 0.146, 0.15, 0.144, 0.13, 0.112, 0.094, 0.078]);
  bodyPaint.add(loft(34, 28, (t, a, out) => {
    const capS = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, t / 0.14), 2))), capE = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, (1 - t) / 0.1), 2)));
    const k = Math.max(0.02, capS * capE), top = tTop(t), bot = tBot(t), mid = (top + bot) / 2 + 0.012, th = a * Math.PI * 2;
    const s = Math.sin(th), c = Math.cos(th);
    const hw = tHw(t) * k, hh = (s > 0 ? top - mid : mid - bot) * (0.25 + 0.75 * k);
    return out.set(hw * spow(c, s > 0 ? 0.82 : 0.6), mid + hh * spow(s, s > 0 ? 0.9 : 0.55), zT0 + (zT1 - zT0) * t);
  }));
  body.add(mv(lathe([[0.03, -0.004], [0.037, 0], [0.039, 0.006], [0.033, 0.012], [0.012, 0.0145], [0, 0.0145]], 20), 0, 0.95, -0.165), 'chrome');   // filler cap
  // seat (ribbed vinyl through the bump channel)
  const zS0 = 0.165, zS1 = 0.79;
  const sTop = spl([0.80, 0.788, 0.783, 0.786, 0.8]), sHw = spl([0.1, 0.128, 0.136, 0.132, 0.118]);
  body.add(loft(30, 24, (t, a, out) => {
    const capS = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, t / 0.06), 2))), capE = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, (1 - t) / 0.07), 2)));
    const k = Math.max(0.05, capS * capE), th = a * Math.PI * 2, s = Math.sin(th), c = Math.cos(th), top = sTop(t), bot = 0.695, mid = 0.74;
    return out.set(sHw(t) * (0.55 + 0.45 * k) * spow(c, 0.5), mid + (s > 0 ? top - mid : mid - bot) * (0.3 + 0.7 * k) * spow(s, s > 0 ? 0.6 : 0.35), zS0 + (zS1 - zS0) * t);
  }, { uv1: (t) => [0.25, 1.5 + Math.min(Math.max(t, 0.09), 0.9) * 21] }), 'vinyl');
  body.add(tube([[-0.128, 0.708, 0.26], [-0.139, 0.706, 0.48], [-0.134, 0.71, 0.71], [-0.1, 0.712, 0.785], [0, 0.713, 0.803], [0.1, 0.712, 0.785], [0.134, 0.71, 0.71], [0.139, 0.706, 0.48], [0.128, 0.708, 0.26]], 0.0045, 5, 40), 'chrome');   // seat trim
  // side covers + filler box between them
  for (const sx of [-1, 1]) bodyPaint.add(slab(0.27, 0.175, 0.03, sx * 0.128, 0.6, 0.225, { exp: 2.7, nA: 24, edge: 0.3 }));
  body.add(sboxAt(0.21, 0.27, 0.2, 0, 0.6, 0.235, { nA: 12 }), 'frame');
  // rear mudguard, tail light housing, plate
  bodyPaint.add(mudguard(rR, zR, 0.352, 0.07, 0.04, 0.004, -1.0, 1.36, 30));
  const TL = [0, 0.628, 0.905];
  body.add(mv(toBack(lathe([[0, 0], [0.03, 0.002], [0.044, 0.012], [0.047, 0.05]], 20)), ...TL), 'gloss');
  body.add(mv(toBack(lathe([[0.047, 0.05], [0.0515, 0.053], [0.051, 0.06], [0.046, 0.0625], [0.046, 0.058]], 20)), ...TL), 'chrome');
  body.add(sboxAt(0.05, 0.06, 0.04, 0, 0.592, 0.915, { nA: 10 }), 'gloss');
  { const p = sbox(0.205, 0.006, 0.125, { exp: 8, nA: 12, simple: true }); p.rotateX(-0.3); body.add(mv(p, 0, 0.452, 1.022), 'plate');
    const bk = sbox(0.22, 0.01, 0.14, { exp: 8, nA: 12, simple: true }); bk.rotateX(-0.3); body.add(mv(bk, 0, 0.453, 1.014), 'frame');
    body.add(tube([[0, 0.5, 0.955], [0, 0.5, 1.005]], 0.012, 6), 'frame'); }
  for (const sx of [-1, 1]) {
    body.add(tube([[sx * 0.115, 0.675, 0.84], [sx * 0.165, 0.665, 0.86]], 0.007, 6), 'rubber');
    body.add(mv(toBack(lathe([[0, 0], [0.018, 0.005], [0.027, 0.022], [0.028, 0.04]], 12)), sx * 0.185, 0.665, 0.83), 'frame');
    body.add(mv(toBack(lathe([[0.028, 0.04], [0.026, 0.052], [0.017, 0.063], [0, 0.067]], 12)), sx * 0.185, 0.665, 0.83), 'amber');
  }
  // ---- frame
  const P = DIM.pivot;
  body.add(rod([0, P.y - cr * 0.09, P.z - sr * 0.09], [0, P.y + cr * 0.1, P.z + sr * 0.1], [[0, 0], [0, 0.027], [0.165, 0.027], [0.165, 0]], 12), 'frame');   // head tube
  body.add(tube([[0, 0.79, -0.345], [0, 0.52, -0.295], [0, 0.27, -0.245]], 0.019, 8, 8), 'frame');
  body.add(tube([[0, 0.87, -0.32], [0, 0.8, -0.1], [0, 0.735, 0.12], [0, 0.7, 0.22]], 0.021, 8, 10), 'frame');
  for (const sx of [-1, 1]) {
    body.add(tube([[sx * 0.015, 0.285, -0.25], [sx * 0.07, 0.215, -0.17], [sx * 0.085, 0.2, 0.04], [sx * 0.096, 0.25, 0.165], [sx * 0.106, 0.4, 0.185], [sx * 0.112, 0.6, 0.17], [sx * 0.116, 0.7, 0.2]], 0.015, 7, 26), 'frame');
    body.add(tube([[sx * 0.116, 0.7, 0.16], [sx * 0.122, 0.708, 0.5], [sx * 0.122, 0.716, 0.75]], 0.013, 6, 8), 'frame');
    body.add(tube([[sx * 0.124, 0.708, 0.5], [sx * 0.114, 0.52, 0.29], [sx * 0.106, 0.4, 0.185]], 0.013, 6, 6), 'frame');
    // swingarm
    { const a = [sx * 0.1, 0.36, 0.17], b = [sx * 0.112, rR, zR + 0.04]; body.add(aim(mv(sbox(0.026, 0.05, dist(a, b), { nA: 12, edge: 0.3 }), 0, dist(a, b) / 2, 0), a, b), 'frame'); }
    body.add(sboxAt(0.012, 0.05, 0.04, sx * 0.127, rR, zR + 0.02, { nA: 8, simple: true }), 'steel');                         // chain adjuster
    // shocks
    const s0 = [sx * 0.14, 0.335, 0.618], s1 = [sx * 0.14, 0.7, 0.452], L = dist(s0, s1);
    body.add(rod(s0, s1, [[0, 0], [0, 0.014], [0.03, 0.014], [0.03, 0.029], [0.04, 0.029], [0.04, 0.017], [L * 0.5, 0.017], [L * 0.5, 0.008], [L * 0.86, 0.008], [L * 0.86, 0.03], [L * 0.93, 0.03], [L * 0.93, 0.014], [L, 0.014], [L, 0]], 12), 'frame');
    body.add(rod(s0, s1, [[L * 0.5, 0.0085], [L * 0.86, 0.0085]], 8), 'chrome');
    { const pts = [], turns = 9.5, n = Math.round(turns * 11), y0 = 0.045, y1 = L * 0.855;
      for (let i = 0; i <= n; i++) { const t = i / n, ang = t * turns * Math.PI * 2; pts.push([Math.cos(ang) * 0.0235, y0 + (y1 - y0) * t, Math.sin(ang) * 0.0235]); }
      body.add(aim(tube(pts, 0.0047, 5, 0, { raw: true }), s0, s1), 'chrome'); }
    // rider pegs
    body.add(tube([[sx * 0.085, 0.21, 0.06], [sx * 0.15, 0.3, 0.06], [sx * 0.2, 0.31, 0.06]], 0.011, 6, 6), 'frame');
    body.add(toXs(lathe([[0, 0], [0.019, 0], [0.019, 0.006], [0.016, 0.01], [0.0175, 0.02], [0.016, 0.03], [0.0175, 0.04], [0.016, 0.05], [0.0175, 0.06], [0.016, 0.07], [0.019, 0.076], [0.019, 0.082], [0, 0.082]], 10), sx).translate(sx * 0.198, 0.31, 0.06), 'rubber');
    // pillion pegs
    body.add(tube([[sx * 0.116, 0.54, 0.3], [sx * 0.14, 0.44, 0.4], [sx * 0.15, 0.415, 0.425]], 0.01, 6, 6), 'frame');
    body.add(toXs(lathe([[0, 0], [0.014, 0], [0.015, 0.06], [0, 0.06]], 8), sx).translate(sx * 0.15, 0.415, 0.425), 'rubber');
  }
  body.add(toX(lathe([[0, -0.115], [0.02, -0.115], [0.02, 0.115], [0, 0.115]], 10)).translate(0, 0.36, 0.17), 'frame');            // swingarm pivot
  body.add(toX(lathe([[0, -0.145], [0.013, -0.145], [0.013, -0.133], [0.008, -0.133], [0.008, 0.133], [0.013, 0.133], [0.013, 0.145], [0, 0.145]], 6)).translate(0, rR, zR), 'chrome');   // rear axle
  body.add(tube([[-0.135, 0.722, 0.5], [-0.146, 0.742, 0.7], [-0.115, 0.754, 0.815], [0, 0.76, 0.855], [0.115, 0.754, 0.815], [0.146, 0.742, 0.7], [0.135, 0.722, 0.5]], 0.0095, 7, 30), 'chrome');   // grab rail
  // ---- engine
  body.add(slab(0.4, 0.23, 0.2, 0, 0.365, 0.02, { exp: 3.2, nA: 24, edge: 0.2 }), 'eng');
  body.add(toX(lathe([[0.12, 0.09], [0.12, 0.102], [0.111, 0.118], [0.085, 0.128], [0.03, 0.132], [0, 0.132]], 28)).translate(0, 0.365, 0.035), 'alu');          // clutch cover (right)
  body.add(toX(lathe([[0.034, 0.128], [0.036, 0.136], [0.03, 0.14], [0, 0.141]], 14)).translate(0, 0.365, 0.035), 'chrome');
  body.add(toX(lathe([[0, -0.13], [0.045, -0.129], [0.086, -0.121], [0.1, -0.106], [0.102, -0.09]], 26)).translate(0, 0.37, -0.035), 'alu');                   // generator cover (left)
  body.add(toX(lathe([[0, -0.118], [0.05, -0.116], [0.064, -0.106], [0.066, -0.088]], 18)).translate(0, 0.355, 0.115), 'eng');                                 // sprocket cover
  // cylinder + head, leaning forward 10 degrees
  const CT = -10 * Math.PI / 180, cb = [0, 0.47, -0.04];
  const onCyl = (g, s) => { g.rotateX(CT); return mv(g, cb[0], cb[1] + Math.cos(CT) * s, cb[2] + Math.sin(CT) * s); };
  body.add(onCyl(sbox(0.108, 0.108, 0.15, { nA: 12, simple: true }), 0.075), 'eng');
  for (let i = 0; i < 8; i++) body.add(onCyl(sbox(0.16, 0.156, 0.0055, { exp: 5, nA: 16, simple: true }), 0.016 + i * 0.0172), 'eng');
  body.add(onCyl(sbox(0.12, 0.135, 0.08, { nA: 12, simple: true }), 0.19), 'eng');
  for (let i = 0; i < 4; i++) body.add(onCyl(sbox(0.164, 0.172, 0.0055, { exp: 5, nA: 16, simple: true }), 0.158 + i * 0.0172), 'eng');
  body.add(onCyl(sbox(0.118, 0.135, 0.034, { exp: 3, nA: 16, edge: 0.35 }), 0.24), 'alu');                                         // rocker cover
  for (const sx of [-1, 1]) body.add(onCyl(toXs(lathe([[0.022, 0.058], [0.024, 0.066], [0.018, 0.07], [0, 0.071]], 12), sx), 0.2), 'chrome');   // cam caps
  // carb + intake
  body.add(tube([[0, 0.635, 0.0], [0, 0.63, 0.15]], 0.027, 8), 'rubber');
  body.add(sboxAt(0.055, 0.05, 0.085, 0, 0.645, 0.07, { nA: 10 }), 'alu');
  // exhaust: header + peashooter
  body.add(rod([0.02, 0.652, -0.125], [0.03, 0.645, -0.165], [[0, 0.03], [0.012, 0.03], [0.012, 0.03], [0.02, 0.021]], 12), 'chrome');
  body.add(tube([[0.02, 0.652, -0.13], [0.04, 0.634, -0.222], [0.078, 0.53, -0.264], [0.118, 0.34, -0.238], [0.15, 0.238, -0.135], [0.166, 0.22, 0.03], [0.171, 0.23, 0.19]], 0.0175, 10, 30, { caps: false }), 'chrome');
  { const a = [0.1705, 0.2285, 0.165], b = [0.192, 0.3, 1.0], L = dist(a, b);
    body.add(rod(a, b, [[0, 0.02], [0.012, 0.0225], [0.03, 0.0225], [0.03, 0.021], [0.13, 0.034], [0.3, 0.0445], [0.5, 0.05], [0.7, 0.0525], [L - 0.07, 0.052], [L - 0.035, 0.046], [L - 0.012, 0.037], [L, 0.031], [L, 0.031], [L - 0.004, 0.017], [L - 0.004, 0.017], [L - 0.03, 0.015], [L - 0.03, 0]], 18), 'chrome');
    body.add(tube([[0.168, 0.43, 0.43], [0.178, 0.33, 0.5]], 0.008, 5), 'frame'); }                                              // silencer hanger
  // controls, stand, chain
  body.add(tube([[-0.12, 0.335, 0.02], [-0.155, 0.31, -0.06], [-0.165, 0.318, -0.125]], 0.007, 5, 6), 'steel');
  body.add(toX(lathe([[0, -0.045], [0.011, -0.045], [0.011, 0], [0, 0]], 8)).translate(-0.165, 0.318, -0.125), 'rubber');
  body.add(tube([[0.135, 0.33, 0.07], [0.19, 0.3, -0.02], [0.21, 0.312, -0.11]], 0.007, 5, 6), 'steel');
  body.add(sboxAt(0.04, 0.03, 0.008, 0.215, 0.316, -0.115, { nA: 8, simple: true }), 'steel');
  body.add(tube([[0.128, 0.365, 0.13], [0.158, 0.46, 0.165], [0.164, 0.585, 0.2]], 0.0075, 6, 6), 'chrome');                    // kickstart
  body.add(toX(lathe([[0, 0], [0.012, 0], [0.012, 0.07], [0, 0.07]], 8)).translate(0.164, 0.585, 0.2), 'rubber');
  body.add(tube([[-0.095, 0.215, 0.0], [-0.14, 0.185, 0.17], [-0.168, 0.195, 0.34]], 0.009, 6, 6), 'frame');                    // side stand
  { const top0 = [-0.086, 0.39, 0.12], top1 = [-0.086, rR + 0.09, zR], bot0 = [-0.086, 0.325, 0.12], bot1 = [-0.086, rR - 0.09, zR];
    for (const [a, b] of [[top0, top1], [bot0, bot1]]) body.add(aim(mv(sbox(0.009, 0.015, dist(a, b), { nA: 8, simple: true }), 0, dist(a, b) / 2, 0), a, b), 'chain');
    const a = [-0.092, 0.425, 0.2], b = [-0.092, 0.43, 0.62]; body.add(aim(mv(sbox(0.034, 0.03, dist(a, b), { nA: 10, edge: 0.3 }), 0, dist(a, b) / 2, 0), a, b), 'frame'); }

  // ---------------------------------------------------------------- lenses (own emissive materials)
  const lensGeo = mv(toFront(lathe([[0.088, 0.149], [0.072, 0.157], [0.042, 0.1635], [0, 0.166]], 28)), ...HL);
  { const p = lensGeo.attributes.position, uv = lensGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.18, 0.5 + (p.getY(i) - HL[1]) / 0.18); }
  const tailGeo = mv(toBack(lathe([[0.046, 0.058], [0.043, 0.07], [0.028, 0.08], [0, 0.084]], 20)), ...TL);

  // steering frame: origin on the steering axis, local Y along it
  const steerRest = new THREE.Matrix4().makeRotationX(RAKE).setPosition(DIM.pivot);
  const inv = steerRest.clone().invert();
  lensGeo.applyMatrix4(inv);

  return {
    geo: {
      body: body.merge(), bodyPaint: bodyPaint.merge(), front: front.merge(inv), frontPaint: frontPaint.merge(inv),
      wheelF: wheelF.merge(), wheelR: wheelR.merge(), lens: lensGeo, tail: tailGeo,
    },
    steerRest, steerInv: inv,
    headlightPos: V(HL[0], HL[1], HL[2] - 0.17), tailPos: V(TL[0], TL[1], TL[2] + 0.1),
    anchors: {
      seat: V(0, 0.785, 0.38),
      gripL: V(-0.32, 1.04, -0.257), gripR: V(0.32, 1.04, -0.257),
      pegL: V(-0.24, 0.328, 0.06), pegR: V(0.24, 0.328, 0.06),
    },
  };
}

export function makeBikeMaterials() {
  const pal = makePaletteTextures();
  const palette = new THREE.MeshStandardMaterial({ map: pal.map, roughnessMap: pal.orm, metalnessMap: pal.orm, roughness: 1, metalness: 1, bumpMap: makeBumpTexture(), bumpScale: 2.2 });
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x060607, roughness: 0.55, metalness: 0, specularIntensity: 0.6, clearcoat: 0.55, clearcoatRoughness: 0.07 });
  const lensTex = makeLensTexture();
  const lens = new THREE.MeshStandardMaterial({ map: lensTex, emissiveMap: lensTex, emissive: 0xfff1d2, emissiveIntensity: 0.22, roughness: 0.12, metalness: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x7a0c08, emissive: 0xff2410, emissiveIntensity: 0.3, roughness: 0.2, metalness: 0 });
  return { palette, paint, lens, tail, glowTex: makeGlowTexture(), fallbackEnv: makeFallbackEnv() };
}
