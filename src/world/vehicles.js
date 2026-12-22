// Parked vehicles at real dimensions. No logos or text. Front of every vehicle is local +z.
//   pickup    Toyota Hilux Revo double cab class: 5.33 x 1.86 x 1.82 m, wheelbase 3.09 m, 265/65R17
//   saloon    Toyota Vios class:                  4.42 x 1.73 x 1.48 m, wheelbase 2.55 m, 185/60R15
//   songthaew pickup chassis with roofed passenger bed, benches and grab rails
//   scooter   Honda Wave underbone (17 in wire wheels) or Scoopy/Click automatic (14 in cast wheels), 1.92 m
// Everything is merged into the street's shared per-material meshes, so vehicles add no draw calls.
import * as THREE from 'three';
import { M4 } from './kit.js';

const PI = Math.PI;
// Catmull-Rom through sorted [z, value] control points
function cr(pts, z) {
  const n = pts.length; if (z <= pts[0][0]) return pts[0][1]; if (z >= pts[n - 1][0]) return pts[n - 1][1];
  let i = 0; while (pts[i + 1][0] < z) i++;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], d = p2[0] - p1[0], t = (z - p1[0]) / d;
  const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * d, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * d, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
}
// Loft a surface through rings of [x,y,z] points; smooth normals; split into geometries by classify(i, j).
export function loft(rings, o = {}) {
  const P = rings.length, N = rings[0].length, wrap = o.wrap !== false, pos = [], tris = [];
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  const nj = wrap ? N : N - 1;
  for (let i = 0; i < P - 1; i++) for (let j = 0; j < nj; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = (i + 1) * N + (j + 1) % N, d = (i + 1) * N + j, k = o.classify ? o.classify(i, j) : 'a'; tris.push([a, b, c, k], [a, c, d, k]); }
  for (const [ri, on] of [[0, o.caps && o.caps[0]], [P - 1, o.caps && o.caps[1]]]) if (on) {
    const r = rings[ri], cx = r.reduce((s, p) => s + p[0], 0) / N, cy = r.reduce((s, p) => s + p[1], 0) / N, cz = r.reduce((s, p) => s + p[2], 0) / N, ci = pos.length / 3; pos.push(cx, cy, cz);
    for (let j = 0; j < N; j++) { const a = ri * N + j, b = ri * N + (j + 1) % N; tris.push(ri ? [ci, a, b, o.capKey || 'a'] : [ci, b, a, o.capKey || 'a']); }
  }
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), V = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  let cx = 0, cy = 0, cz = 0; for (let i = 0; i < nv; i++) { cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2]; } cx /= nv; cy /= nv; cz /= nv;
  let vol = 0;
  for (const [a, b, c] of tris) {
    const A = V(a), B = V(b), C = V(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { nor[q * 3] += nx; nor[q * 3 + 1] += ny; nor[q * 3 + 2] += nz; }
    vol += (A[0] - cx) * nx + (A[1] - cy) * ny + (A[2] - cz) * nz;
  }
  const flip = vol < 0, out = {};
  for (let i = 0; i < nv; i++) { const l = (flip ? -1 : 1) / (Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1); nor[i * 3] *= l; nor[i * 3 + 1] *= l; nor[i * 3 + 2] *= l; }
  for (const [a, b, c, k] of tris) { const g = out[k] || (out[k] = { p: [], n: [] }), ins = (o.inset && o.inset[k]) || 0; for (const q of flip ? [a, c, b] : [a, b, c]) { g.p.push(pos[q * 3] - nor[q * 3] * ins, pos[q * 3 + 1] - nor[q * 3 + 1] * ins, pos[q * 3 + 2] - nor[q * 3 + 2] * ins); g.n.push(nor[q * 3], nor[q * 3 + 1], nor[q * 3 + 2]); } }
  const res = {};
  for (const k in out) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out[k].p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out[k].n, 3)); res[k] = g; }
  return res;
}
// stack of rounded rectangles {w,d,y,r} lofted upward: bins, pump bodies, housings
export function rrLoft(levels, o = {}) {
  const seg = o.seg || 2, rings = levels.map(({ w, d, y, r, z = 0 }) => {
    const rr = Math.min(r, w * 0.49, d * 0.49), pts = [];
    for (let c = 0; c < 4; c++) { const sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1; for (let s = 0; s <= seg; s++) { const a = c * PI / 2 + s / seg * PI / 2; pts.push([sx * (w / 2 - rr) + Math.cos(a) * rr, y, sz * (d / 2 - rr) + Math.sin(a) * rr + z]); } }
    return pts;
  });
  return loft(rings, { caps: [o.bottom === true, o.top !== false] }).a;
}


/* ---------- small geometry helpers ---------- */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// reverse the winding + normals of a non-indexed geometry
function flipGeo(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { let t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; t = n[i + 3 + k]; n[i + 3 + k] = n[i + 6 + k]; n[i + 6 + k] = t; }
  for (let i = 0; i < n.length; i++) n[i] = -n[i]; return g;
}
// make a (non-indexed) surface face the way out(x,y,z) -> [nx,ny,nz] says
function faceOut(g, out) {
  const p = g.attributes.position.array, n = g.attributes.normal.array; let s = 0;
  for (let i = 0; i < p.length; i += 3) { const o = out(p[i], p[i + 1], p[i + 2]); s += n[i] * o[0] + n[i + 1] * o[1] + n[i + 2] * o[2]; }
  return s < 0 ? flipGeo(g) : g;
}
// Skin closed rings (arrays of Vector3) into a tube-like surface; winding fixed so normals leave the ring centres.
function skin(rings, capStart = false, capEnd = false) {
  const nT = rings.length - 1, nA = rings[0].length, Wd = nA + 1, pos = [], idx = [];
  for (let i = 0; i <= nT; i++) for (let j = 0; j <= nA; j++) { const p = rings[i][j % nA]; pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < nT; i++) for (let j = 0; j < nA; j++) { const a = i * Wd + j, b = a + Wd; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const centre = (ring) => { const c = V3(0, 0, 0); for (const p of ring) c.add(p); return c.multiplyScalar(1 / ring.length); };
  let sum = 0; const n = V3(), m = V3();
  for (let i = 0; i < nT; i++) { const c = centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5);
    for (let j = 0; j < nA; j++) { const A = rings[i][j], B = rings[i + 1][j], C = rings[i][(j + 1) % nA]; n.subVectors(B, A).cross(m.subVectors(C, A)); sum += n.dot(m.copy(A).add(B).add(C).multiplyScalar(1 / 3).sub(c)); } }
  const cap = (ring, start) => { const base = pos.length / 3, c = centre(ring); for (const p of ring) pos.push(p.x, p.y, p.z); pos.push(c.x, c.y, c.z);
    for (let j = 0; j < nA; j++) { const a = base + j, b = base + (j + 1) % nA, cc = base + nA; if (start) idx.push(cc, a, b); else idx.push(cc, b, a); } };
  if (capStart) cap(rings[0], true); if (capEnd) cap(rings[nT], false);
  if (sum < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i <= nT; i++) { const a = i * Wd, b = a + nA; n.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)); if (n.lengthSq() > 1e-12) { n.normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
  return g;
}
// surface of revolution about +Y; profile [[r, y]...] (repeat a point for a hard edge)
const lat = (profile, seg = 16) => skin(profile.map(([r, y]) => { const ring = []; for (let j = 0; j < seg; j++) { const a = j / seg * PI * 2; ring.push(V3(Math.cos(a) * r, y, Math.sin(a) * r)); } return ring; }));
// tube through points [[x,y,z]...]; r number or fn(t)
function tubeG(pts, r, rs = 5, ts = 0, caps = false) {
  let Pp;
  if (pts.length === 2) Pp = pts.map((p) => V3(...p)); else Pp = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'centripetal').getPoints(ts || (pts.length - 1) * 3);
  const n = Pp.length, rings = [], T = V3(), N = V3(), B = V3();
  for (let i = 0; i < n; i++) {
    T.subVectors(Pp[Math.min(n - 1, i + 1)], Pp[Math.max(0, i - 1)]).normalize();
    if (i === 0) { N.set(1, 0, 0); if (Math.abs(T.x) > 0.9) N.set(0, 1, 0); }
    N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
    const rr = typeof r === 'function' ? r(i / (n - 1)) : r, ring = [];
    for (let j = 0; j < rs; j++) { const a = j / rs * PI * 2; ring.push(Pp[i].clone().addScaledVector(N, Math.cos(a) * rr).addScaledVector(B, Math.sin(a) * rr)); }
    rings.push(ring);
  }
  return skin(rings, caps, caps);
}
const spw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
// body shell through stations [z, cy, a, b]: superellipse a (x) by b (y) sections along z
function pod(st, n = 10, e = 0.75, caps = [true, true]) {
  return skin(st.map(([z, cy, a, b]) => { const r = []; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * PI * 2; r.push(V3(spw(Math.cos(t), e) * a, cy + spw(Math.sin(t), e) * b, z)); } return r; }), caps[0], caps[1]);
}
// mudguard: C-section shell swept about (cy, cz). Angle 0 = up, positive = toward +z.
function guard(cy, cz, Rr, hw, droop, a0, a1, nT = 7) {
  const rings = [];
  for (let i = 0; i <= nT; i++) { const t = i / nT, ang = a0 + (a1 - a0) * t, ring = [];
    for (let j = 0; j < 10; j++) { const outer = j < 5, k = (outer ? j : j - 5) / 4, f = outer ? -1 + 2 * k : 1 - 2 * k, rr = Rr + (outer ? 0.006 : 0) - droop * (1 - Math.cos(f * 1.25)) / (1 - Math.cos(1.25));
      ring.push(V3(f * hw, cy + Math.cos(ang) * rr, cz + Math.sin(ang) * rr)); }
    rings.push(ring); }
  return skin(rings, true, true);
}
// extruded polygon facing +z (z from 0 to d)
function ext(pts, d) {
  const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, steps: 1 });
}
const sym = (half) => [...half, ...half.slice().reverse().filter((p) => p[0] > 1e-6).map(([x, y]) => [-x, y])];
// quad strip through pairs [[lower xyz],[upper xyz]]
function strip(pairs) {
  const pos = [], idx = []; for (const [a, b] of pairs) pos.push(...a, ...b);
  for (let i = 0; i < pairs.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function addVehicles(W) {
  const { K, M, P, R, rnd, pick, col, DC } = W;
  const TYRE = 0x151516, TRIM = 0x151517, CHR = 0xe8eaec, ALLOY = 0xc2c6ca, HEAD = 0xf6f8fa, TAIL = 0xb01212, AMB = 0xf08a1a, PLATE = 0xf0f0ea, _col = new THREE.Color();
  const spots = W.ctx.vehicleSpots || (W.ctx.vehicleSpots = []);   // debug / screenshots
  const ell = (mat, sx, sy, sz, x, y, z, Pm, c, o = {}) => K.sph(mat, 1, x, y, z, { P: Pm, n: o.n || 8, m: o.m || 5, sc: [sx, sy, sz], c, rx: o.rx, ry: o.ry, rz: o.rz });
  // additive card that only shows at night (the street registers the glow mesh with ctx.night)
  const glint = (Pm, w, l, x, y, z, rx = 0, k = 0.3, c = 0xffc890, upright = false) => { const g = new THREE.PlaneGeometry(w, l); if (!upright) g.rotateX(-PI / 2); _col.set(c).multiplyScalar(k); K.add(g, M.glow, M4(x, y, z, 0, Pm, rx), _col); };
  // soft dark patch under a vehicle
  const contact = (Pm, w, l, z = 0, k = 1) => { if (!DC || !M.decal) return; const g = new THREE.PlaneGeometry(w, l); g.rotateX(-PI / 2); const r = DC.stain, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * (0.08 + 0.56 * uv.getX(i)), r[1] + (r[3] - r[1]) * (0.2 + 0.6 * uv.getY(i))); for (let i = 0; i < k; i++) K.add(g.clone(), M.decal, M4(0, 0.05 + i * 0.002, z, 0, Pm), 0x000000); };

  /* ---------- wheels ---------- */
  // car wheel: tyre with rounded shoulders (+ all-terrain lugs), alloy with spokes on the outer face. s = which side faces out.
  function carWheel(Pm, s, x, z, r, w, o) {
    const h = w / 2, rr = o.rimR, sw = r - rr, n = o.n || 16, T = M4(x, r, z, 0, Pm, 0, -s * PI / 2), yf = h * 0.84;
    const tyre = lat([[rr, -h * 0.84], [rr + sw * 0.28, -h], [rr + sw * 0.7, -h * 0.98], [r - 0.014, -h * 0.82], [r, -h * 0.56], [r, 0], [r, h * 0.56], [r - 0.014, h * 0.82], [rr + sw * 0.7, h * 0.98], [rr + sw * 0.28, h], [rr, h * 0.84]], n);
    K.add(tyre, M.paint, T, TYRE);
    if (o.lugs) for (let k = 0; k < o.lugs; k++) for (const sd of [1]) { const g = new THREE.BoxGeometry(0.016, h * 0.3, 0.04); g.translate(r - 0.003, sd * h * 0.6, 0); g.rotateY(k / o.lugs * PI * 2); for (const nm of ['uv', 'normal']) void nm; K.add(g, M.paint, T, 0x1b1b1c); }
    K.add(lat([[rr + 0.004, yf], [rr - 0.004, yf + 0.008], [rr - 0.02, yf - 0.004], [rr - 0.03, yf - 0.055]], n), M.rim, T, o.rc || ALLOY);
    K.add(lat([[rr - 0.03, yf - 0.055], [0.05, yf - 0.065], [0, yf - 0.065]], n), M.paint, T, 0x19191b);
    K.add(lat([[0.062, yf - 0.06], [0.058, yf - 0.012], [0.035, yf - 0.002], [0, yf]], 10), M.rim, T, o.rc || ALLOY);
    const L = rr - 0.022 - 0.05, sp = o.spokes || 5, tw = o.twin ? [-0.085, 0.085] : [0];
    for (let k = 0; k < sp; k++) for (const da of tw) { const g = new THREE.BoxGeometry(L, 0.02, o.sw || 0.04); g.translate(0.05 + L / 2, yf - 0.026, 0); g.rotateY(k / sp * PI * 2 + da + (o.twin ? 0 : 0)); K.add(g, M.rim, T, o.rc || ALLOY); }
  }
  // motorbike wheel: tyre, rim section, hub and wire or cast spokes (axle along x)
  function bikeWheel(Pm, z, r, w, o = {}) {
    const h = w / 2, rr = o.rimR, sw = r - rr, T = M4(0, r, z, 0, Pm, 0, -PI / 2), n = 14;
    K.add(lat([[rr, -h * 0.6], [rr + sw * 0.45, -h], [r - 0.008, -h * 0.62], [r, 0], [r - 0.008, h * 0.62], [rr + sw * 0.45, h], [rr, h * 0.6]], 20), M.paint, T, TYRE);
    const rw = h * 0.62;
    K.add(lat([[rr + 0.006, -rw], [rr - 0.016, -rw * 0.7], [rr - 0.016, rw * 0.7], [rr + 0.006, rw]], n), M.rim, T, o.cast ? 0x3a3c40 : CHR);
    K.add(lat([[0, -0.05], [o.cast ? 0.05 : 0.04, -0.04], [o.cast ? 0.05 : 0.04, 0.04], [0, 0.05]], 6), o.cast ? M.paint : M.metal, T, o.cast ? 0x2a2a2d : 0x9a9ea2);
    if (o.cast) { const L = rr - 0.05; for (let k = 0; k < 5; k++) { const g = new THREE.BoxGeometry(L, 0.022, 0.03); g.translate(0.035 + L / 2, 0, 0); g.rotateY(k / 5 * PI * 2); K.add(g, M.paint, T, 0x2e3034); } }
    else { const q = new THREE.Quaternion(), up = V3(0, 1, 0), a = V3(), b = V3(), d = V3(), ns = 12;
      for (let i = 0; i < ns; i++) { const th = i / ns * PI * 2, sd = i % 2 ? 1 : -1, lace = (Math.floor(i / 2) % 2 ? 1 : -1) * 0.75; a.set(Math.cos(th + lace) * 0.04, sd * 0.03, Math.sin(th + lace) * 0.04); b.set(Math.cos(th) * (rr - 0.016), sd * 0.004, Math.sin(th) * (rr - 0.016)); d.subVectors(b, a); const len = d.length();
        const g = new THREE.CylinderGeometry(0.003, 0.003, len, 3, 1, true); q.setFromUnitVectors(up, d.normalize()); g.applyQuaternion(q); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); K.add(g, M.rim, T, CHR); } }
  }

  /* ---------- cars ---------- */
  const SPEC = {
    pickup: {
      L: 5.33, Wd: 1.855, wr: 0.388, ww: 0.265, rimR: 0.228, axF: 1.675, axR: -1.41, Ra: 0.468, z0: -0.985, crown: 0.028,
      top: [[-0.985, 1.28], [0.9, 1.27], [1.38, 1.258], [1.8, 1.238], [2.2, 1.212], [2.5, 1.188], [2.62, 1.165], [2.665, 1.12]],
      hw: [[-0.985, 0.925], [1.6, 0.925], [2.2, 0.92], [2.45, 0.91], [2.6, 0.885], [2.665, 0.82]],
      bot: [[-0.985, 0.41], [2.0, 0.41], [2.25, 0.43], [2.5, 0.44], [2.665, 0.48]],
      cab: { zs: [1.38, 1.27, 1.16, 1.02, 0.86, 0.72, 0.6, 0.24, 0.14, -0.3, -0.68, -0.8, -0.88, -0.94, -0.972],
        roof: [[-0.972, 1.31], [-0.94, 1.6], [-0.88, 1.74], [-0.72, 1.795], [-0.3, 1.815], [0.45, 1.81], [0.68, 1.775], [0.8, 1.71], [1.0, 1.565], [1.2, 1.4], [1.38, 1.262]],
        inset: 0.075, ht: 0.69, glass: [[0.24, 1.16], [-0.68, 0.14]], roofZ: [-0.8, 0.72] },
      mirrorZ: 1.1, handles: [0.3, -0.6], seams: [1.17, 0.19, -0.76], cabin: [1.24, 1.26, 1.73, 1.5, -0.1],
      colors: [0xf2f2f0, 0xc9cdd1, 0x4a4e54, 0x1a1a1c, 0x7a1418, 0x8a6a48, 0xf2f2f0, 0xc9cdd1],
    },
    saloon: {
      L: 4.42, Wd: 1.73, wr: 0.302, ww: 0.19, rimR: 0.2, axF: 1.31, axR: -1.24, Ra: 0.358, z0: -2.21, crown: 0.03,
      top: [[-2.21, 0.9], [-2.12, 0.99], [-1.9, 1.03], [-1.45, 1.025], [-1.2, 0.99], [0.9, 0.935], [1.1, 0.915], [1.6, 0.84], [2.0, 0.745], [2.15, 0.69], [2.21, 0.6]],
      hw: [[-2.21, 0.62], [-2.1, 0.76], [-1.85, 0.835], [-1.2, 0.865], [1.0, 0.865], [1.6, 0.85], [1.95, 0.8], [2.12, 0.7], [2.21, 0.54]],
      bot: [[-2.21, 0.38], [-2.05, 0.26], [-1.7, 0.2], [1.75, 0.2], [2.05, 0.23], [2.21, 0.34]],
      cab: { zs: [1.02, 0.9, 0.75, 0.55, 0.35, 0.18, 0.05, -0.28, -0.36, -0.75, -0.98, -1.1, -1.25, -1.4, -1.52],
        roof: [[-1.52, 1.04], [-1.3, 1.19], [-1.1, 1.33], [-0.9, 1.42], [-0.6, 1.465], [-0.2, 1.475], [0.1, 1.45], [0.3, 1.395], [0.55, 1.27], [0.8, 1.1], [1.02, 0.955]],
        inset: 0.075, ht: 0.57, glass: [[-0.28, 0.75], [-1.08, -0.36]], roofZ: [-0.95, 0.18] },
      mirrorZ: 0.72, handles: [-0.42, -1.02], seams: [0.82, -0.32, -1.1], cabin: [1.0, 0.95, 1.3, 1.25, -0.32],
      colors: [0xf2f2f0, 0xc9cdd1, 0x8a8e94, 0x1a1a1c, 0x7a1418, 0x8a6a48, 0xf2f2f0, 0x4a4e54],
    },
  };
  for (const k in SPEC) { const S = SPEC[k]; S.hL = S.L / 2; S.topF = (z) => cr(S.top, z); S.hwF = (z) => cr(S.hw, z); }
  // half cross-section of the lower body at z, bottom centre -> top centre
  function halfRing(S, z) {
    const yt = cr(S.top, z), hw = cr(S.hw, z); let yb = cr(S.bot, z);
    for (const a of [S.axF, S.axR]) { const dz = z - a; if (Math.abs(dz) < S.Ra) yb = Math.max(yb, S.wr + Math.sqrt(S.Ra * S.Ra - dz * dz)); }
    yb = Math.min(yb, yt - 0.16); const h = yt - yb;
    return [[0, yb], [hw - 0.12, yb], [hw - 0.03, yb + 0.03], [hw, yb + Math.min(0.11, h * 0.2)], [hw + 0.008, yb + h * 0.5], [hw - 0.003, yt - Math.min(0.17, h * 0.4)], [hw - 0.028, yt - 0.04], [hw - 0.075, yt], [hw * 0.5, yt + S.crown * 0.8], [0, yt + S.crown]];
  }
  // half-width of the body side at height y
  function surfX(S, z, y) { const h = halfRing(S, z); for (let i = 2; i < 7; i++) if (y <= h[i + 1][1]) { const t = Math.max(0, (y - h[i][1]) / Math.max(1e-6, h[i + 1][1] - h[i][1])); return h[i][0] + (h[i + 1][0] - h[i][0]) * t; } return h[7][0]; }
  const zList = (S, z0, z1) => { const zs = []; for (let z = z0; z < z1 - 0.05; z += 0.24) zs.push(z); zs.push(z1); for (const e of [0.035, 0.08, 0.14, 0.22]) { zs.push(z1 - e); if (z0 === -S.hL) zs.push(z0 + e); }
    for (const a of [S.axF, S.axR]) for (let k = 0; k <= 8; k++) { const z = a + Math.cos(k / 8 * PI) * S.Ra; if (z > z0 && z < z1) zs.push(z); }
    for (const z of S.seams) zs.push(z);
    zs.sort((a, b) => a - b); return zs.filter((z, i) => i === 0 || z - zs[i - 1] > 0.03 || i === zs.length - 1); };
  const full = (half, z) => { const pts = half.map(([x, y]) => [x, y, z]); for (let i = half.length - 2; i > 0; i--) pts.push([-half[i][0], half[i][1], z]); return pts; };

  function buildCar(kind, Pm, c, o = {}) {
    const S = SPEC[kind], hL = S.hL, pk = kind === 'pickup', C = S.cab, top = S.topF, add = (g, m, col2) => K.add(g, m, Pm, col2);
    // ---- lower body
    const zs = zList(S, S.z0, hL), nc = 18;
    const body = loft(zs.map((z) => full(halfRing(S, z), z)), { caps: [true, true], classify: (i, j) => (j === 0 || j === nc - 1) ? 'under' : 'a' });
    add(body.a, M.carpaint, c); add(body.under, M.paint, 0x0c0c0d);
    K.box(M.paint, S.Wd - 0.5, 0.42, S.L - 0.7, 0, cr(S.bot, 0) - 0.04, 0, { P: Pm, c: 0x0b0b0c });
    // ---- greenhouse: recessed glass, painted roof and pillars, black B-pillar
    const hb = (z) => S.hwF(z) - C.inset;
    const grings = C.zs.map((z) => {
      const base = top(z) - 0.012, yr = Math.max(base + 0.03, cr(C.roof, z)), hg = yr - base, rr = Math.min(0.12, hg * 0.4), k = Math.min(1, hg / 0.42), b = hb(z), ht = b + (C.ht - b) * k;
      const half = [[b, base], [(b + ht) / 2 + 0.014, base + hg * 0.5], [ht, yr - rr], [ht - rr * 0.3, yr - rr * 0.3], [ht - rr, yr], [ht * 0.42, yr + 0.018], [0, yr + 0.024]];
      const pts = half.map(([x, y]) => [x, y, z]); for (let i = half.length - 2; i >= 0; i--) pts.push([-half[i][0], half[i][1], z]); return pts;
    });
    const inAny = (z, list) => list.some(([a, b]) => z > a && z < b);
    const gh = loft(grings, { wrap: false, inset: { glass: 0.014 }, classify: (i, j) => {
      const zm = (C.zs[i] + C.zs[i + 1]) / 2, side = j < 2 || j > 9, corner = j === 2 || j === 3 || j === 8 || j === 9;
      if (side) return inAny(zm, C.glass) ? 'glass' : (zm < C.glass[0][0] && zm > C.glass[1][1]) ? 'trim' : 'paint';
      if (corner) return 'paint'; return zm > C.roofZ[0] && zm < C.roofZ[1] ? 'paint' : 'glass';
    } });
    add(gh.paint, M.carpaint, c); add(gh.glass, M.glass); if (gh.trim) add(gh.trim, M.paint, 0x0a0a0b);
    { const [w, y0, y1, l, z] = S.cabin; K.box(M.paint, w, y1 - y0, l, 0, y0, z, { P: Pm, c: 0x070708, r: 0.1 }); }
    // ---- wheels + arches
    const wx = S.Wd / 2 - S.ww / 2 - 0.006;
    for (const s of [-1, 1]) for (const a of [S.axF, S.axR]) {
      carWheel(Pm, s, s * wx, a, S.wr, S.ww, pk ? { rimR: S.rimR, lugs: 18, spokes: 6, twin: true, sw: 0.03, rc: 0x9da1a6 } : { rimR: S.rimR, spokes: 8, sw: 0.03 });
      // arch lip / flare following the body side
      const st = [], out = pk ? 0.045 : 0.012, wdt = pk ? 0.078 : 0.03;
      for (let k = 0; k <= 10; k++) { const th = k / 10 * PI, cz = Math.cos(th), sy = Math.sin(th), r0 = S.Ra - 0.004, r1 = S.Ra + wdt, zb = (rr) => a + cz * rr, yb = (rr) => S.wr + sy * rr;
        const sx = (rr, d) => s * (surfX(S, Math.min(hL - 0.02, zb(rr)), Math.max(yb(rr), cr(S.bot, zb(rr)) + 0.03)) + d);
        st.push([[sx(r0, -0.07), yb(r0 - 0.012), zb(r0 - 0.012)], [sx(r0, out), yb(r0), zb(r0)], [sx(r1, out * 0.75), yb(r1 - 0.02), zb(r1 - 0.02)], [sx(r1, 0.002), yb(r1), zb(r1)]]); }
      const fl = faceOut(loft(st, { wrap: false }).a, (x, y, z) => [s, 0.3, 0]);
      add(fl, pk ? M.paint : M.carpaint, pk ? TRIM : c);
    }
    return S;
  }
  // details that sit on the body sides: mirrors, handles, door seams
  function sideBits(S, Pm, c, pk) {
    const top = S.topF;
    for (const s of [-1, 1]) {
      const mz = S.mirrorZ, mx = S.hwF(mz) - S.cab.inset;
      K.box(M.paint, 0.11, 0.03, 0.05, s * (mx + 0.05), top(mz) + 0.02, mz, { P: Pm, c: TRIM, r: 0.01 });
      K.box(M.carpaint, pk ? 0.17 : 0.15, pk ? 0.14 : 0.095, 0.07, s * (mx + (pk ? 0.16 : 0.135)), top(mz) + 0.035, mz, { P: Pm, c: pk ? 0x1a1a1c : c, r: 0.03 });
      for (const hz of S.handles) K.box(pk ? M.rim : M.carpaint, 0.022, 0.03, 0.15, s * (surfX(S, hz, top(hz) - 0.13) + 0.004), top(hz) - 0.145, hz, { P: Pm, c: pk ? CHR : c, r: 0.01 });
      for (const dz of S.seams) { const y0 = cr(S.bot, dz) + 0.09, y1 = top(dz) - 0.03; K.box(M.paint, 0.005, y1 - y0, 0.011, s * (surfX(S, dz, (y0 + y1) / 2) + 0.0045), y0, dz, { P: Pm, c: 0x0a0a0b }); }
      // window sill trim
      K.box(M.paint, 0.012, 0.018, S.cab.glass[0][1] - S.cab.glass[1][0] + 0.06, s * (S.hwF(0) - S.cab.inset + 0.004), top(0) - 0.016, (S.cab.glass[0][1] + S.cab.glass[1][0]) / 2, { P: Pm, c: 0x0c0c0d });
    }
  }
  // lamp that wraps from the nose/tail face round the corner onto the side. face: [[x, y0, y1]...] at zF; side: [[z, y0, y1]...]
  function lamp(S, Pm, zF, facePts, sidePts, c, bezel = true, mat = M.rim) {
    for (const s of [-1, 1]) {
      const pairs = facePts.map(([x, a, b]) => [[s * x, a, zF], [s * x, b, zF]]);
      for (const [z, a, b] of sidePts) pairs.push([[s * (surfX(S, z, a) + 0.007), a, z], [s * (surfX(S, z, b) + 0.007), b, z]]);
      K.add(strip(pairs), mat, Pm, c);
      if (bezel) { const e = 0.014, n = pairs.length, big = pairs.map(([a, b], i) => { const onF = a[2] === zF, f = (q, dy) => [onF ? q[0] - (i === 0 ? s * e : 0) : q[0] - s * 0.004, q[1] + dy, onF ? q[2] - Math.sign(zF) * 0.005 : q[2] - (i === n - 1 ? Math.sign(zF) * e : 0)]; return [f(a, -e), f(b, e)]; }); K.add(strip(big), M.rim, Pm, 0x0c0c0d); }
    }
  }

  function hilux(Pm, c, o = {}) {
    const S = buildCar('pickup', Pm, c), hL = S.hL, zf = hL - 0.004, F = M4(0, 0, zf, 0, Pm), Rm = M4(0, 0, -hL, PI, Pm), top = S.topF;
    sideBits(S, Pm, c, true);
    // --- nose: trapezoid grille, slim headlights, bumper, skid plate
    K.add(ext(sym([[0, 0.61], [0.43, 0.61], [0.57, 1.04], [0, 1.04]]), 0.022), M.paint, F, 0x0b0b0c);
    K.add(ext(sym([[0, 0.985], [0.552, 0.985], [0.57, 1.04], [0, 1.04]]), 0.034), M.rim, F, 0x6a6e73);
    for (let i = 0; i < 4; i++) { const y = 0.67 + i * 0.078, w0 = 0.43 + (y - 0.61) / 0.43 * 0.14 - 0.03; K.add(ext(sym([[0, y], [w0, y], [w0 + 0.012, y + 0.032], [0, y + 0.032]]), 0.036), M.metal, F, 0x4a4d52); }
    K.add(ext(sym([[0, 0.61], [0.43, 0.61], [0.57, 1.04], [0.53, 1.04], [0.4, 0.64], [0, 0.64]]), 0.04), M.metal, F, 0x55585d);
    lamp(S, Pm, hL + 0.014, [[0.585, 0.965, 1.035], [0.75, 0.96, 1.048]], [[hL - 0.012, 0.965, 1.056], [hL - 0.06, 0.975, 1.07], [hL - 0.13, 0.99, 1.085], [hL - 0.22, 1.015, 1.1], [hL - 0.32, 1.045, 1.112], [hL - 0.42, 1.08, 1.122]], 0xaeb6be);
    for (const s of [-1, 1]) ell(M.rim, 0.036, 0.028, 0.012, s * 0.67, 1.003, hL + 0.016, Pm, HEAD, { n: 8, m: 4 });
    for (const s of [-1, 1]) { K.add(ext([[-0.1, 0.62], [0.09, 0.62], [0.1, 0.72], [-0.07, 0.73]].map(([x, y]) => [x + s * 0.65, y]), 0.02), M.paint, F, 0x0c0c0d); ell(M.rim, 0.04, 0.035, 0.015, s * 0.65, 0.672, hL + 0.018, Pm, HEAD, { n: 8, m: 4 }); }
    K.add(ext(sym([[0, 0.5], [0.4, 0.5], [0.43, 0.585], [0, 0.585]]), 0.03), M.paint, M4(0, 0, hL - 0.02, 0, Pm), 0x0d0d0e);
    K.box(M.metal, 0.9, 0.05, 0.2, 0, 0.44, hL - 0.11, { P: Pm, c: 0xa4a8ac, r: 0.02, rx: -0.3 });
    K.box(M.paint, 0.36, 0.115, 0.012, 0, 0.515, hL + 0.014, { P: Pm, c: PLATE });
    // --- side steps, mud flaps
    for (const s of [-1, 1]) {
      K.box(M.paint, 0.17, 0.05, S.axF - S.axR - S.Ra * 2 - 0.16, s * (S.Wd / 2 - 0.045), 0.335, (S.axF + S.axR) / 2, { P: Pm, c: 0x18181a, r: 0.022 });
      for (const a of [S.axF, S.axR]) K.box(M.paint, 0.27, 0.26, 0.012, s * (S.Wd / 2 - 0.15), 0.2, a - S.Ra - 0.02, { P: Pm, c: 0x0d0d0e, rx: 0.12 });
    }
    // --- bed: separate tub behind the cab
    const b0 = -hL + 0.065, b1 = -1.03, yt = 1.295, yf = 0.84, bz = [];
    for (let z = b0; z < b1 - 0.05; z += 0.3) bz.push(z); bz.push(b1); for (let k = 0; k <= 8; k++) bz.push(S.axR + Math.cos(k / 8 * PI) * S.Ra); bz.sort((a, b) => a - b);
    const bzs = bz.filter((z, i) => i === 0 || z - bz[i - 1] > 0.022);
    const bedHalf = (z) => { let yb = 0.5; const dz = z - S.axR; if (Math.abs(dz) < S.Ra) yb = Math.max(yb, S.wr + Math.sqrt(S.Ra * S.Ra - dz * dz)); const hw = 0.925 - Math.max(0, -1.9 - z) * 0.012, h = yt - yb;
      return [[0, yb], [hw - 0.1, yb], [hw - 0.02, yb + 0.03], [hw + 0.006, yb + h * 0.4], [hw, yt - 0.06], [hw - 0.018, yt], [hw - 0.07, yt], [hw - 0.085, yt - 0.03], [hw - 0.085, yf], [0, yf]]; };
    S.bedX = (z, y) => { const h = bedHalf(z); for (let i = 2; i < 5; i++) if (y <= h[i + 1][1]) { const t = Math.max(0, (y - h[i][1]) / (h[i + 1][1] - h[i][1])); return h[i][0] + (h[i + 1][0] - h[i][0]) * t; } return h[5][0]; };
    const bed = loft(bzs.map((z) => { const h = bedHalf(z), pts = h.map(([x, y]) => [x, y, z]); for (let i = h.length - 2; i > 0; i--) pts.push([-h[i][0], h[i][1], z]); return pts; }), { classify: (i, j) => (j === 0 || j === 17) ? 'under' : (j >= 7 && j <= 10) ? 'liner' : 'a' });
    K.add(bed.a, M.carpaint, Pm, c); K.add(bed.under, M.paint, Pm, 0x0c0c0d); K.add(bed.liner, M.paint, Pm, 0x1a1a1c);
    K.box(M.carpaint, 1.74, yt - 0.5, 0.045, 0, 0.5, b1 - 0.02, { P: Pm, c, r: 0.015 });
    // tailgate, bumper, lamps
    if (!o.song) {
      K.box(M.carpaint, 1.6, yt - 0.76, 0.05, 0, 0.76, b0 - 0.012, { P: Pm, c, r: 0.02 });
      K.box(M.paint, 0.22, 0.035, 0.03, 0, 1.12, b0 - 0.045, { P: Pm, c: 0x0c0c0d, r: 0.012 });
      K.box(M.paint, 1.5, 0.02, 0.05, 0, yt - 0.006, b0 - 0.012, { P: Pm, c: 0x141415 });
    }
    for (const s of [-1, 1]) { K.box(M.carpaint, 0.115, 0.42, 0.075, s * 0.862, 0.85, b0 - 0.012, { P: Pm, c, r: 0.03 }); K.box(M.rim, 0.085, 0.36, 0.03, s * 0.866, 0.88, b0 - 0.042, { P: Pm, c: TAIL, r: 0.025 }); K.box(M.rim, 0.06, 0.07, 0.034, s * 0.866, 0.9, b0 - 0.043, { P: Pm, c: 0xe8e8e8, r: 0.02 }); K.box(M.rim, 0.03, 0.36, 0.08, s * 0.915, 0.88, b0 + 0.01, { P: Pm, c: TAIL, r: 0.012 }); }
    K.box(M.rim, 1.78, 0.15, 0.2, 0, 0.53, -hL + 0.1, { P: Pm, c: 0xa9adb2, r: 0.05 });
    K.box(M.paint, 1.1, 0.02, 0.19, 0, 0.675, -hL + 0.1, { P: Pm, c: 0x111112, r: 0.008 });
    K.box(M.paint, 0.36, 0.115, 0.012, 0, 0.545, -hL - 0.008, { P: Pm, c: PLATE });
    if (!o.song) { K.box(M.paint, 1.56, 0.012, b1 - b0 - 0.12, 0, yf + 0.004, (b0 + b1) / 2, { P: Pm, c: 0x17171a }); }
    // night: roof / bonnet sheen
    glint(Pm, 0.8, 1.0, 0, 1.88, -0.2, 0, 0.26); glint(Pm, 0.9, 0.8, 0, top(1.7) + 0.07, 1.75, 0.06, 0.22);
    return S;
  }

  function vios(Pm, c) {
    const S = buildCar('saloon', Pm, c), hL = S.hL, F = M4(0, 0, hL - 0.004, 0, Pm), top = S.topF;
    sideBits(S, Pm, c, false);
    // nose: slim swept lamps joined by a thin grille, big lower intake
    lamp(S, Pm, hL + 0.012, [[0.26, 0.565, 0.6], [0.5, 0.555, 0.615]], [[hL - 0.015, 0.565, 0.635], [hL - 0.07, 0.585, 0.672], [hL - 0.15, 0.62, 0.71], [hL - 0.26, 0.665, 0.745], [hL - 0.4, 0.715, 0.775], [hL - 0.5, 0.755, 0.79]], 0xaeb6be);
    K.add(ext(sym([[0, 0.555], [0.27, 0.555], [0.27, 0.59], [0, 0.59]]), 0.018), M.paint, F, 0x0b0b0c);
    K.add(ext(sym([[0, 0.586], [0.27, 0.586], [0.27, 0.598], [0, 0.598]]), 0.024), M.rim, F, CHR);
    K.add(ext(sym([[0, 0.365], [0.3, 0.365], [0.45, 0.52], [0, 0.52]]), 0.02), M.paint, F, 0x0b0b0c);
    for (let i = 0; i < 3; i++) { const y = 0.395 + i * 0.04, w0 = 0.3 + (y - 0.365) / 0.155 * 0.15 - 0.03; K.add(ext(sym([[0, y], [w0, y], [w0, y + 0.012], [0, y + 0.012]]), 0.028), M.paint, F, 0x232427); }
    K.box(M.paint, 0.36, 0.115, 0.012, 0, 0.4, hL + 0.022, { P: Pm, c: PLATE });
    for (const s of [-1, 1]) ell(M.paint, 0.07, 0.035, 0.03, s * 0.43, 0.42, hL - 0.085, Pm, 0x0c0c0d, { ry: s * 0.9, n: 8, m: 4 });
    // tail: wrap-round lamps, boot lid line, plate
    lamp(S, Pm, -hL - 0.012, [[0.3, 0.83, 0.895], [0.52, 0.82, 0.9]], [[-hL + 0.015, 0.82, 0.91], [-hL + 0.07, 0.83, 0.94], [-hL + 0.15, 0.85, 0.965], [-hL + 0.26, 0.885, 0.985], [-hL + 0.34, 0.92, 0.99]], TAIL);
    K.add(ext(sym([[0, 0.84], [0.3, 0.84], [0.3, 0.855], [0, 0.855]]), 0.014), M.rim, M4(0, 0, -hL + 0.002, PI, Pm), CHR);
    K.box(M.paint, 0.36, 0.115, 0.012, 0, 0.66, -hL - 0.008, { P: Pm, c: PLATE });
    K.add(ext(sym([[0, 0.4], [0.5, 0.4], [0.56, 0.47], [0, 0.47]]), 0.016), M.paint, M4(0, 0, -hL + 0.02, PI, Pm), 0x0d0d0e);
    glint(Pm, 0.75, 0.9, 0, 1.54, -0.3, 0, 0.26); glint(Pm, 0.8, 0.7, 0, top(1.5) + 0.07, 1.55, 0.2, 0.22);
    return S;
  }
  const proxy = (Pm, S, extra) => {
    const C = S.cab, z0 = C.zs[C.zs.length - 1], z1 = C.zs[0];
    K.box(M.shadow, S.Wd - 0.06, cr(S.top, 0) - 0.3, S.L - 0.12, 0, 0.3, 0, { P: Pm });
    K.box(M.shadow, C.ht * 2 + 0.16, cr(C.roof, (z0 + z1) / 2 - 0.2) - cr(S.top, 0), (z1 - z0) * 0.7, 0, cr(S.top, 0), (z0 + z1) / 2 - 0.08, { P: Pm });
    for (const a of [S.axF, S.axR]) K.box(M.shadow, S.Wd - 0.04, S.wr * 1.6, S.wr * 1.5, 0, 0, a, { P: Pm });
    if (extra) extra();
    contact(Pm, S.Wd + 0.5, S.L + 0.5, 0, 2);
  };
  const tailGlow = (Pm, S, y, k = 0.5) => { for (const s of [-1, 1]) glint(Pm, 0.5, 0.5, s * (S.Wd / 2 - 0.12), y, -S.hL - 0.03, 0, k, 0xff2a18, true); };
  const counted = (kind, x, z, ry, fn) => { const a = K.add; let n = 0; K.add = (g, ...r) => { n += (g.index ? g.index.count : g.attributes.position.count) / 3; return a(g, ...r); }; try { fn(); } finally { K.add = a; } spots.push({ kind, x, z, ry, tris: n }); };
  P.car = (x, z, ry, kind = 'pickup', c) => {
    kind = kind === 'pickup' ? 'pickup' : 'saloon'; const S0 = SPEC[kind], Pm = M4(x, 0, z, ry); c = c || pick(S0.colors);
    counted(kind, x, z, ry, () => K.nc(() => { if (kind === 'pickup') hilux(Pm, c); else vios(Pm, c); if (R() < 0.3) tailGlow(Pm, S0, kind === 'pickup' ? 1.05 : 0.87); }));
    proxy(Pm, S0); col(x, z, S0.Wd, S0.L, ry);
  };
  // songthaew: pickup front, roofed passenger bed with two benches, grab rails and a rear step
  P.songthaew = (x, z, ry, c = 0x8c1616) => {
    const Pm = M4(x, 0, z, ry), S = SPEC.pickup, hL = S.hL, b0 = -hL + 0.02, b1 = -1.0, w = S.Wd - 0.04, top = 2.36, L = b1 - b0, zc = (b0 + b1) / 2;
    counted('songthaew', x, z, ry, () => K.nc(() => {
      hilux(Pm, c, { song: true });
      // roof: long rounded canopy reaching over the cab, with a luggage rail
      K.add(rrLoft([{ w: w - 0.02, d: L + 1.0, y: top - 0.11, r: 0.14 }, { w: w + 0.03, d: L + 1.06, y: top - 0.06, r: 0.2 }, { w: w - 0.02, d: L + 1.0, y: top + 0.0, r: 0.26 }, { w: w - 0.3, d: L + 0.7, y: top + 0.035, r: 0.3 }]), M.carpaint, M4(0, 0, zc + 0.36, 0, Pm), 0xf2f0ea);
      K.add(tubeG([[-0.6, top + 0.03, b0 + 0.2], [-0.62, top + 0.14, b0 + 0.3], [-0.62, top + 0.14, b1 + 0.3], [-0.6, top + 0.03, b1 + 0.4]], 0.014, 5, 10), M.rim, Pm, CHR); K.add(tubeG([[0.6, top + 0.03, b0 + 0.2], [0.62, top + 0.14, b0 + 0.3], [0.62, top + 0.14, b1 + 0.3], [0.6, top + 0.03, b1 + 0.4]], 0.014, 5, 10), M.rim, Pm, CHR);
      for (const s of [-1, 1]) {
        const px = s * (w / 2 - 0.045);
        for (const pz of [b0 + 0.05, zc, b1 - 0.02]) K.cyl(M.rim, 0.022, 0.022, top - 1.39, px, 1.29, pz, { P: Pm, n: 6, c: CHR });
        for (const y of [1.62, 1.8]) K.add(tubeG([[px, y, b0 + 0.05], [px, y, b1 - 0.02]], 0.014, 5), M.rim, Pm, CHR);
        // coloured side boards with a contrasting stripe, window opening above
        K.box(M.carpaint, 0.028, 0.36, L - 0.06, px + s * 0.012, 1.26, zc, { P: Pm, c, r: 0.012 }); K.box(M.carpaint, 0.032, 0.07, L - 0.06, px + s * 0.012, 1.4, zc, { P: Pm, c: 0xf2c21b, r: 0.012 });
        K.box(M.carpaint, 0.03, 0.2, L - 0.06, px + s * 0.01, top - 0.3, zc, { P: Pm, c: 0xf2f0ea, r: 0.012 });
        // bench: seat pad + backrest
        K.box(M.paint, 0.36, 0.08, L - 0.2, s * (w / 2 - 0.29), 1.2, zc, { P: Pm, c: 0x27467e, r: 0.03 }); K.box(M.paint, 0.06, 0.26, L - 0.2, s * (w / 2 - 0.11), 1.34, zc, { P: Pm, c: 0x27467e, r: 0.025 });
        K.box(M.paint, 0.3, 0.36, 0.04, s * (w / 2 - 0.29), 0.85, b0 + 0.3, { P: Pm, c: 0x1c1c1e }); K.box(M.paint, 0.3, 0.36, 0.04, s * (w / 2 - 0.29), 0.85, b1 - 0.3, { P: Pm, c: 0x1c1c1e });
        // rear grab rails
        K.add(tubeG([[s * 0.36, 0.72, b0 - 0.16], [s * 0.36, 1.5, b0 - 0.14], [s * 0.36, top - 0.12, b0 + 0.02]], 0.017, 6, 8), M.rim, Pm, CHR);
      }
      K.add(tubeG([[-(w / 2 - 0.3), top - 0.2, b0 + 0.1], [-(w / 2 - 0.3), top - 0.2, b1 - 0.1]], 0.014, 5), M.rim, Pm, CHR); K.add(tubeG([[(w / 2 - 0.3), top - 0.2, b0 + 0.1], [(w / 2 - 0.3), top - 0.2, b1 - 0.1]], 0.014, 5), M.rim, Pm, CHR);
      K.box(M.paint, 1.5, 0.012, L - 0.1, 0, 0.845, zc, { P: Pm, c: 0x3a3a3c });
      K.box(M.metal, w - 0.5, 0.035, 0.34, 0, 0.6, b0 - 0.26, { P: Pm, c: 0x8a8e92, r: 0.015 });
      K.box(M.paint, w - 0.2, 0.05, 0.05, 0, top - 0.16, b0 + 0.0, { P: Pm, c: 0xf2c21b, r: 0.015 });
      tailGlow(Pm, S, 1.05, 0.4);
    }));
    proxy(Pm, S, () => K.box(M.shadow, w, 0.1, L + 1.0, 0, top - 0.08, zc + 0.36, { P: Pm })); col(x, z, S.Wd, S.L, ry);
  };

  /* ---------- motorbikes ---------- */
  const SC = [0xb01c1c, 0x1a1a1e, 0xe8e6e0, 0x1f4a96, 0x7a1830, 0x8a8e94, 0xb01c1c, 0x1a1a1e, 0xe8e6e0, 0x2f6f5a, 0xd8a020];
  const SCOOPY = [0xe8e2d2, 0xd24a3a, 0x6aa7c8, 0x1a1a1e, 0xe7b7c2, 0x8a6a48, 0xe8e6e0];
  // leg shield / front apron: a swept, slightly wrapped panel. st: [y, zc, hw, sweep]
  function apron(Pm, st, c, th = 0.03) {
    const rings = st.map(([y, zc, hw, sw]) => { const r = []; for (let k = 0; k <= 6; k++) { const u = -1 + k / 3; r.push([hw * u, y, zc - sw * Math.pow(Math.abs(u), 1.7)]); } for (let k = 6; k >= 0; k--) { const u = -1 + k / 3; r.push([hw * u * 0.94, y, zc - sw * Math.pow(Math.abs(u), 1.7) - th]); } return r; });
    const g = loft(rings, { caps: [true, true], classify: (i, j) => j < 6 ? 'a' : 'b', capKey: 'a' });
    K.add(g.a, M.carpaint, Pm, c); K.add(g.b, M.paint, Pm, 0x131314);
  }
  // handlebar, grips, levers, mirrors
  function bars(Pm, y, z, hw = 0.33) {
    K.add(tubeG([[-hw, y, z - 0.02], [-0.12, y, z], [0.12, y, z], [hw, y, z - 0.02]], 0.011, 6, 6), M.paint, Pm, 0x1a1a1c);
    for (const s of [-1, 1]) {
      K.add(tubeG([[s * (hw - 0.11), y, z - 0.014], [s * (hw + 0.005), y, z - 0.022]], 0.017, 6, 0, true), M.paint, Pm, 0x0c0c0d);
      K.add(tubeG([[s * (hw - 0.13), y + 0.005, z + 0.02], [s * (hw - 0.1), y, z + 0.05], [s * (hw + 0.01), y - 0.004, z + 0.035]], 0.0045, 4, 4), M.metal, Pm, 0x9a9ea2);
      K.box(M.paint, 0.04, 0.035, 0.04, s * (hw - 0.14), y - 0.018, z - 0.005, { P: Pm, c: 0x111112 });
      K.add(tubeG([[s * (hw - 0.15), y + 0.01, z], [s * (hw - 0.135), y + 0.07, z - 0.01], [s * (hw - 0.085), y + 0.125, z - 0.02]], 0.0045, 4, 4), M.paint, Pm, 0x111112);
      const g = lat([[0, 0], [0.025, 0.003], [0.042, 0.011], [0.047, 0.02], [0.044, 0.022]], 8); g.rotateX(-PI / 2); K.add(g, M.paint, M4(s * (hw - 0.065), y + 0.15, z - 0.005, 0, Pm), 0x111112);
      const m = lat([[0.044, 0.0215], [0, 0.0245]], 8); m.rotateX(-PI / 2); K.add(m, M.rim, M4(s * (hw - 0.065), y + 0.15, z - 0.005, 0, Pm), 0xdfe6ee);
    }
  }
  const lampDome = (Pm, x, y, z, rx, ry2, c, back = false) => { const g = lat([[rx, 0], [rx * 0.8, 0.016], [0, 0.03]], 7); g.scale(1, 1, ry2 / rx); g.rotateX(back ? -PI / 2 : PI / 2); K.add(g, M.rim, M4(x, y, z, 0, Pm), c); };

  function wave(Pm, c, o) {
    const r = 0.285, zf = 0.615, zr = -0.615, DK = 0x161618;
    bikeWheel(Pm, zf, r, 0.075, { rimR: 0.222 }); bikeWheel(Pm, zr, r + 0.004, 0.085, { rimR: 0.222 });
    // fork, front mudguard
    for (const s of [-1, 1]) { K.add(tubeG([[s * 0.075, r, zf], [s * 0.07, 0.52, zf - 0.107]], 0.02, 6), M.paint, Pm, 0x202023); K.add(tubeG([[s * 0.07, 0.52, zf - 0.107], [s * 0.06, 0.82, zf - 0.253]], 0.014, 6), M.rim, Pm, CHR); }
    K.add(guard(r, zf, r + 0.032, 0.058, 0.03, -1.25, 0.85), M.carpaint, Pm, c);
    // front cover, leg shield, handlebar cowl with headlight
    K.box(M.carpaint, 0.125, 0.36, 0.05, 0, 0.6, 0.5, { P: Pm, c, r: 0.022, rx: -0.44 });
    apron(Pm, [[0.93, 0.33, 0.06, 0.02], [0.84, 0.352, 0.1, 0.04], [0.72, 0.36, 0.165, 0.09], [0.58, 0.34, 0.2, 0.13], [0.46, 0.3, 0.19, 0.12], [0.36, 0.25, 0.12, 0.06]], c, 0.022);
    K.add(pod([[0.21, 1.0, 0.03, 0.015], [0.25, 1.0, 0.13, 0.04], [0.33, 1.0, 0.14, 0.06], [0.41, 0.99, 0.105, 0.06], [0.45, 0.983, 0.07, 0.045]], 12, 0.85), M.carpaint, Pm, c);
    lampDome(Pm, 0, 0.983, 0.446, 0.066, 0.042, HEAD);
    for (const s of [-1, 1]) lampDome(Pm, s * 0.115, 0.845, 0.345, 0.035, 0.022, AMB);
    K.box(M.paint, 0.12, 0.012, 0.08, 0, 1.068, 0.31, { P: Pm, c: 0x0a0a0b, r: 0.005, rx: 0.3 });
    bars(Pm, 1.0, 0.29, 0.33);
    // underbone body: spine falling from the head, swelling into the side covers and tail
    K.add(pod([[0.31, 0.72, 0.04, 0.06], [0.2, 0.61, 0.048, 0.07], [0.06, 0.53, 0.055, 0.07], [-0.1, 0.515, 0.075, 0.085], [-0.25, 0.55, 0.115, 0.115], [-0.45, 0.62, 0.135, 0.12], [-0.7, 0.68, 0.125, 0.095], [-0.9, 0.735, 0.09, 0.06], [-1.03, 0.77, 0.04, 0.03]], 12, 0.72), M.carpaint, Pm, c);
    K.add(pod([[-0.08, 0.69, 0.06, 0.02], [-0.2, 0.735, 0.1, 0.04], [-0.42, 0.755, 0.13, 0.048], [-0.6, 0.762, 0.135, 0.048], [-0.67, 0.782, 0.13, 0.048], [-0.9, 0.795, 0.11, 0.04], [-0.97, 0.795, 0.05, 0.02]], 10, 0.6), M.paint, Pm, 0x101011);
    // engine: horizontal finned cylinder ahead of the crankcase
    ell(M.metal, 0.1, 0.105, 0.17, 0, 0.33, -0.13, Pm, 0x8e9296, { n: 10, m: 6 });
    for (const s of [-1, 1]) { const g = lat([[0.085, 0], [0.08, 0.02], [0.05, 0.03], [0, 0.032]], 8); g.rotateZ(-s * PI / 2); K.add(g, M.metal, M4(s * 0.095, 0.33, -0.15, 0, Pm), 0xa8acb0); }
    K.cyl(M.metal, 0.05, 0.05, 0.2, 0, 0.345, 0.0, { P: Pm, n: 8, rx: PI / 2 - 0.12, c: 0x6a6e72 });
    for (let i = 0; i < 4; i++) K.cyl(M.metal, 0.072, 0.072, 0.01, 0, 0.345 + i * 0.005, 0.04 + i * 0.04, { P: Pm, n: 6, rx: PI / 2 - 0.12, c: 0x7a7e82 });
    K.box(M.metal, 0.11, 0.11, 0.06, 0, 0.31, 0.215, { P: Pm, c: 0x8e9296, r: 0.02 });
    // exhaust: header under the engine, upswept muffler with heat shield
    K.add(tubeG([[0.02, 0.3, 0.23], [0.07, 0.24, 0.16], [0.12, 0.2, -0.05], [0.15, 0.225, -0.32]], 0.016, 6, 8, false), M.rim, Pm, 0xb9b2a4);
    { const a = [0.155, 0.225, -0.3], b = [0.17, 0.42, -0.99]; K.add(tubeG([a, [0.158, 0.25, -0.42], [0.166, 0.36, -0.82], b], (t) => 0.022 + 0.03 * Math.min(1, t * 4) - 0.012 * Math.max(0, (t - 0.9) * 10), 8, 8), M.rim, Pm, 0xb4b8bc);
      K.add(tubeG([[0.205, 0.3, -0.5], [0.213, 0.37, -0.8]], 0.03, 5), M.paint, M4(0, 0, 0, 0, Pm), 0x161618); }
    // swingarm, shocks, chain case, pegs, stand
    for (const s of [-1, 1]) {
      K.add(tubeG([[s * 0.085, 0.3, -0.2], [s * 0.095, r + 0.004, zr]], 0.02, 5), M.paint, Pm, 0x1e1e20);
      K.add(tubeG([[s * 0.105, r + 0.03, zr + 0.03], [s * 0.115, 0.62, -0.5]], 0.009, 5), M.rim, Pm, CHR);
      K.add(tubeG([[s * 0.108, r + 0.13, zr + 0.055], [s * 0.115, 0.6, -0.505]], 0.022, 6), M.paint, Pm, 0x8c1414);
      K.add(tubeG([[s * 0.1, 0.275, -0.1], [s * 0.26, 0.275, -0.1]], 0.014, 5), M.paint, Pm, 0x0e0e0f);
    }
    K.add(tubeG([[-0.105, 0.34, -0.2], [-0.105, r + 0.03, zr + 0.02]], 0.04, 6), M.paint, Pm, 0x19191b);
    K.add(tubeG([[-0.09, 0.24, -0.12], [-0.2, 0.02, -0.02]], 0.01, 4), M.paint, Pm, 0x1c1c1e);
    // rear guard, lamp, indicators, plate, grab rail
    K.add(guard(r + 0.004, zr, r + 0.04, 0.06, 0.03, -1.7, 0.2), M.paint, Pm, DK);
    lampDome(Pm, 0, 0.755, -1.035, 0.055, 0.035, TAIL, true);
    for (const s of [-1, 1]) lampDome(Pm, s * 0.1, 0.72, -1.0, 0.03, 0.02, AMB, true);
    K.box(M.paint, 0.17, 0.11, 0.008, 0, 0.5, -0.975, { P: Pm, c: PLATE, rx: 0.25 });
    K.add(tubeG([[-0.115, 0.775, -0.66], [-0.14, 0.825, -0.92], [-0.09, 0.835, -1.06], [0.09, 0.835, -1.06], [0.14, 0.825, -0.92], [0.115, 0.775, -0.66]], 0.011, 4, 9), M.rim, Pm, 0xb4b8bc);
    if (o.basket == null ? R() < 0.4 : o.basket) K.add(rrLoft([{ w: 0.26, d: 0.2, y: 0, r: 0.04 }, { w: 0.32, d: 0.25, y: 0.2, r: 0.05 }], { top: false, bottom: true }), M.paint, M4(0, 0.7, 0.55, 0, Pm), 0x2a2622);
  }

  function scoopy(Pm, c, o) {
    const r = 0.25, zf = 0.63, zr = -0.63, DK = 0x161618;
    bikeWheel(Pm, zf, r, 0.09, { rimR: 0.18, cast: true }); bikeWheel(Pm, zr, r, 0.1, { rimR: 0.18, cast: true });
    for (const s of [-1, 1]) K.add(tubeG([[s * 0.07, r, zf], [s * 0.06, 0.62, zf - 0.17]], 0.019, 6), M.paint, Pm, 0x1c1c1e);
    K.add(guard(r, zf, r + 0.032, 0.065, 0.035, -1.2, 0.9), M.carpaint, Pm, c);
    // rounded front apron, steering cover, handlebar cowl with round headlight
    apron(Pm, [[0.92, 0.31, 0.085, 0.03], [0.82, 0.345, 0.15, 0.06], [0.64, 0.355, 0.2, 0.1], [0.47, 0.33, 0.215, 0.12], [0.34, 0.27, 0.205, 0.1], [0.27, 0.2, 0.19, 0.07]], c, 0.045);
    K.add(pod([[0.19, 0.985, 0.03, 0.012], [0.22, 0.985, 0.11, 0.032], [0.28, 0.985, 0.12, 0.045], [0.34, 0.98, 0.09, 0.042], [0.37, 0.975, 0.04, 0.025]], 12, 0.9), M.carpaint, Pm, c);
    K.box(M.carpaint, 0.13, 0.12, 0.12, 0, 0.86, 0.26, { P: Pm, c, r: 0.04, rx: -0.3 });
    lampDome(Pm, 0, 0.79, 0.345, 0.078, 0.078, HEAD); { const t = new THREE.TorusGeometry(0.082, 0.009, 4, 14); K.add(t, M.rim, M4(0, 0.79, 0.35, 0, Pm), CHR); }
    for (const s of [-1, 1]) lampDome(Pm, s * 0.14, 0.7, 0.325, 0.032, 0.026, AMB);
    bars(Pm, 0.99, 0.27, 0.32);
    // flat floorboard between apron and body
    K.box(M.paint, 0.39, 0.045, 0.5, 0, 0.255, -0.03, { P: Pm, c: 0x131314, r: 0.02 });
    for (const s of [-1, 1]) K.box(M.carpaint, 0.03, 0.085, 0.52, s * 0.195, 0.215, -0.03, { P: Pm, c, r: 0.012 });
    // under-seat body and seat
    K.add(pod([[-0.2, 0.44, 0.15, 0.17], [-0.34, 0.49, 0.172, 0.215], [-0.55, 0.52, 0.178, 0.21], [-0.8, 0.56, 0.16, 0.17], [-1.0, 0.62, 0.11, 0.1], [-1.1, 0.66, 0.045, 0.04]], 12, 0.66), M.carpaint, Pm, c);
    K.add(pod([[-0.2, 0.705, 0.07, 0.025], [-0.3, 0.73, 0.13, 0.045], [-0.5, 0.74, 0.155, 0.05], [-0.66, 0.745, 0.155, 0.05], [-0.73, 0.772, 0.15, 0.05], [-0.95, 0.78, 0.12, 0.04], [-1.03, 0.775, 0.05, 0.02]], 10, 0.6), M.paint, Pm, o.tan ? 0x6a4a32 : 0x101011);
    // swing unit (engine + CVT) on the left, air box, muffler on the right, shock
    K.box(M.metal, 0.09, 0.15, 0.56, -0.115, 0.175, -0.47, { P: Pm, c: 0x5c6064, r: 0.05 });
    { const g = lat([[0.085, 0], [0.08, 0.018], [0.04, 0.026], [0, 0.028]], 12); g.rotateZ(PI / 2); K.add(g, M.metal, M4(-0.16, 0.25, -0.3, 0, Pm), 0x8e9296); const g2 = lat([[0.07, 0], [0.066, 0.016], [0.03, 0.022], [0, 0.024]], 12); g2.rotateZ(PI / 2); K.add(g2, M.metal, M4(-0.16, 0.25, zr, 0, Pm), 0x8e9296); }
    K.box(M.paint, 0.075, 0.09, 0.32, -0.13, 0.33, -0.62, { P: Pm, c: 0x141415, r: 0.03 });
    K.add(tubeG([[0.14, 0.2, -0.38], [0.15, 0.23, -0.55], [0.16, 0.3, -0.97]], (t) => 0.03 + 0.022 * Math.min(1, t * 3) - 0.01 * Math.max(0, (t - 0.9) * 10), 8, 8), M.rim, Pm, 0x9a9ea2);
    K.add(tubeG([[0.195, 0.245, -0.55], [0.2, 0.3, -0.88]], 0.032, 5), M.paint, Pm, 0x161618);
    K.add(tubeG([[0.13, r + 0.03, zr + 0.02], [0.14, 0.56, -0.56]], 0.02, 6), M.paint, Pm, 0x8c1414);
    K.add(guard(r, zr, r + 0.045, 0.07, 0.035, -1.6, 0.5), M.paint, Pm, DK);
    lampDome(Pm, 0, 0.67, -1.1, 0.06, 0.045, TAIL, true);
    for (const s of [-1, 1]) lampDome(Pm, s * 0.1, 0.63, -1.07, 0.032, 0.022, AMB, true);
    K.box(M.paint, 0.17, 0.11, 0.008, 0, 0.42, -0.99, { P: Pm, c: PLATE, rx: 0.25 });
    K.add(tubeG([[-0.13, 0.75, -0.72], [-0.15, 0.8, -0.95], [-0.08, 0.81, -1.08], [0.08, 0.81, -1.08], [0.15, 0.8, -0.95], [0.13, 0.75, -0.72]], 0.012, 4, 9), M.rim, Pm, 0xb4b8bc);
    K.add(tubeG([[-0.1, 0.22, -0.2], [-0.2, 0.02, -0.12]], 0.01, 4), M.paint, Pm, 0x1c1c1e);
  }

  P.scooter = (x, z, ry, c, o = {}) => {
    const click = o.click == null ? R() < 0.42 : o.click, Pm = M4(x, 0, z, ry, null, 0, 0.11);
    c = c || pick(click ? SCOOPY : SC);
    K.box(M.shadow, 0.2, 0.5, 1.7, 0, 0.25, -0.2, { P: Pm }); K.box(M.shadow, 0.5, 0.5, 0.12, 0, 0.6, 0.36, { P: Pm });
    counted(click ? 'scoopy' : 'wave', x, z, ry, () => K.nc(() => {
      if (click) scoopy(Pm, c, { tan: R() < 0.35 }); else wave(Pm, c, o);
      if (R() < 0.18) ell(M.carpaint, 0.125, 0.115, 0.135, 0, 0.9, -0.45, Pm, pick([0xe8e6e0, 0x1e1e22, 0xb02020, 0xd8a020]), { n: 8, m: 6 });
    }));
    contact(M4(x, 0, z, ry), 0.75, 2.1, -0.05, 1);
    col(x, z, 0.6, 1.85, ry);
  };
}
