// Parked vehicles with real proportions and lofted, rounded bodies. No logos or text.
//   pickup    5.33 x 1.86 x 1.82 m, wheelbase 3.09 m, 265/65R17 tyres (Hilux Revo / D-Max double cab class)
//   saloon    4.42 x 1.73 x 1.48 m, wheelbase 2.55 m, 185/60R15 tyres (Vios / City class)
//   songthaew pickup chassis with a roofed passenger bed, 2.35 m to the roof
//   scooter   1.92 x 0.71 x 1.09 m, wheelbase 1.23 m, 17 in wheels (Wave class) or 14 in (Click class)
// Everything is merged into the shared per-material meshes, so vehicles add no draw calls.
import * as THREE from 'three';
import { M4, softBox } from './kit.js';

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

export function addVehicles(W) {
  const { K, M, P, R, rnd, pick, col } = W, _col = new THREE.Color();
  const TYRE = 0x161617, TRIM = 0x1b1b1d;
  const glint = (Pm, w, l, x, y, z, rx = 0, k = 0.3, c = 0xffc890) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-PI / 2); _col.set(c).multiplyScalar(k); K.add(g, M.glow, M4(x, y, z, 0, Pm, rx), _col); };
  const ell = (mat, sx, sy, sz, x, y, z, Pm, c, o = {}) => K.sph(mat, 1, x, y, z, { P: Pm, n: o.n || 7, m: o.m || 5, sc: [sx, sy, sz], c, rx: o.rx, ry: o.ry, rz: o.rz });

  // tyre with rounded sidewalls + dished rim, axle along local x
  function wheel(Pm, x, r, z, w, o = {}) {
    const n = o.n || 14, rim = r * (o.rim || 0.66), h = w / 2;
    const tyre = [[rim, -h + 0.012], [r * 0.92, -h], [r, -h * 0.5], [r, h * 0.5], [r * 0.92, h], [rim, h - 0.012]].map(([a, b]) => new THREE.Vector2(a, b));
    const gt = new THREE.LatheGeometry(tyre, n); gt.rotateZ(PI / 2); K.add(gt, M.paint, M4(x, r, z, 0, Pm), TYRE);
    K.nc(() => { for (const s of o.sides || [-1, 1]) {
      const pr = [[rim + 0.004, s * (h - 0.012)], [rim * 0.86, s * (h - 0.05)], [rim * 0.28, s * (h - 0.045)], [0.001, s * (h - 0.02)]].map(([a, b]) => new THREE.Vector2(a, b));
      const gr = new THREE.LatheGeometry(pr, n); gr.rotateZ(PI / 2); K.add(gr, M.rim, M4(x, r, z, 0, Pm), o.rc == null ? 0xb8bcc2 : o.rc);
      if (o.spokes) for (let k = 0; k < o.spokes; k++) K.add(new THREE.BoxGeometry(0.012, rim * 0.6, rim * 0.2), M.paint, M4(x + s * (h - 0.04), r, z, 0, Pm, k / o.spokes * PI * 2).multiply(M4(0, rim * 0.5, 0)), 0x2a2a2c);
    } });
  }

  /* ---------- cars ---------- */
  const SPEC = {
    saloon: {
      L: 4.42, Wd: 1.73, wr: 0.302, ww: 0.19, axF: 1.33, axR: -1.22, sill: 0.2, rs: 0.12,
      top: [[-2.21, 0.8], [-2.1, 0.93], [-1.8, 1.0], [-1.3, 1.0], [-0.9, 0.95], [0.9, 0.95], [1.2, 0.93], [1.7, 0.86], [2.05, 0.74], [2.21, 0.6]],
      hw: [[-2.21, 0.6], [-2.12, 0.76], [-1.9, 0.845], [-1.2, 0.865], [1.3, 0.865], [1.9, 0.83], [2.1, 0.73], [2.21, 0.56]],
      bot: [[-2.21, 0.36], [-2.05, 0.24], [-1.7, 0.2], [1.8, 0.2], [2.08, 0.22], [2.21, 0.33]],
      cab: { zs: [-1.42, -1.25, -1.02, -0.8, -0.62, -0.26, -0.16, 0.1, 0.34, 0.48, 0.64, 0.82, 1.0], roof: [[-1.42, 0.98], [-1.2, 1.14], [-0.95, 1.33], [-0.7, 1.43], [-0.3, 1.475], [0.15, 1.47], [0.4, 1.42], [0.62, 1.3], [0.82, 1.13], [1.0, 0.94]], hb: 0.8, ht: 0.56, side: [[-0.95, -0.26], [-0.16, 0.5]], roofZ: [-0.72, 0.36] },
      mirrorZ: 0.72, handles: [-0.5, 0.26], colors: [0xf2f2f0, 0xc8ccd0, 0x8a7a66, 0x3a3e44, 0x9a1c1c, 0x24508f, 0xd8d8d6],
    },
    pickup: {
      L: 5.33, Wd: 1.855, wr: 0.39, ww: 0.26, axF: 1.72, axR: -1.365, sill: 0.42, rs: 0.065, flare: true,
      top: [[-2.665, 1.2], [-2.6, 1.3], [-0.72, 1.3], [-0.6, 1.26], [1.1, 1.25], [1.5, 1.23], [2.1, 1.19], [2.5, 1.13], [2.665, 1.04]],
      hw: [[-2.665, 0.8], [-2.6, 0.9], [-2.3, 0.925], [1.6, 0.927], [2.3, 0.915], [2.56, 0.87], [2.665, 0.78]],
      bot: [[-2.665, 0.62], [-2.5, 0.5], [-2.2, 0.42], [2.2, 0.42], [2.5, 0.44], [2.665, 0.5]],
      cab: { zs: [-0.7, -0.62, -0.5, -0.3, 0.1, 0.2, 0.55, 0.72, 0.88, 1.04, 1.2], roof: [[-0.7, 1.28], [-0.62, 1.7], [-0.5, 1.79], [-0.2, 1.815], [0.5, 1.81], [0.72, 1.76], [0.9, 1.6], [1.06, 1.42], [1.2, 1.24]], hb: 0.86, ht: 0.66, side: [[-0.5, 0.1], [0.2, 0.76]], roofZ: [-0.62, 0.62] },
      bed: [-2.5, -0.82], mirrorZ: 0.98, handles: [-0.2, 0.5], colors: [0xf2f2f0, 0xc8ccd0, 0x3a3e44, 0x8a7a66, 0xa02222, 0x24508f, 0x1c1c1e, 0xb0703a],
    },
  };
  function buildCar(kind, Pm, c, o = {}) {
    const S = SPEC[kind], hL = S.L / 2, Ra = S.wr + 0.075;
    const zs = []; for (let z = -hL; z < hL - 0.02; z += 0.13) zs.push(z); zs.push(hL);
    for (const a of [S.axF, S.axR]) for (const dz of [-Ra, Ra]) zs.push(a + dz); zs.sort((a, b) => a - b);
    const ring = (z, sc = 1) => {
      const yt = cr(S.top, z), hw = cr(S.hw, z) * sc; let yb = cr(S.bot, z);
      for (const a of [S.axF, S.axR]) { const dz = z - a; if (Math.abs(dz) < Ra) yb = Math.max(yb, S.wr + Math.sqrt(Ra * Ra - dz * dz)); }
      yb = Math.min(yb, yt - 0.14); const h = yt - yb, rs = Math.min(S.rs, h * 0.4);
      const half = [[0, yb], [hw - 0.11, yb], [hw - 0.025, yb + 0.05], [hw + 0.012, yb + h * 0.45], [hw, yt - rs], [hw - rs * 0.3, yt - rs * 0.3], [hw - rs, yt], [hw * 0.45, yt + 0.022], [0, yt + 0.03]];
      const pts = half.map(([x, y]) => [x, y, z]); for (let i = half.length - 2; i > 0; i--) pts.push([-half[i][0], half[i][1], z]);
      return pts;
    };
    const rings = zs.map((z) => ring(z));
    const sk = S.flare ? 0.86 : 0.74, shrink = (r, dz) => { const cy = (r[0][1] + r[8][1]) / 2; return r.map(([x, y, z]) => [x * sk, cy + (y - cy) * sk, z + dz]); };
    rings.unshift(shrink(rings[0], -0.035)); rings.push(shrink(rings[rings.length - 1], 0.035));
    K.add(loft(rings, { caps: [true, true] }).a, M.carpaint, Pm, c);
    K.box(M.paint, S.Wd - 0.34, 0.5, S.L - 0.5, 0, S.sill - 0.03, 0, { P: Pm, c: 0x101011 });
    // greenhouse: glazed sides and screens, painted roof and pillars
    const C = S.cab, beltAt = (z) => cr(S.top, z);
    const grings = C.zs.map((z) => {
      const base = beltAt(z) - 0.03, yr = Math.max(base + 0.04, cr(C.roof, z)), hg = yr - base, rr = Math.min(0.13, hg * 0.42), k = Math.min(1, hg / 0.4), ht = C.hb + (C.ht - C.hb) * k;
      const half = [[C.hb, base], [(C.hb + ht) / 2 + 0.012, base + hg * 0.5], [ht, yr - rr], [ht - rr * 0.3, yr - rr * 0.3], [ht - rr, yr], [ht * 0.42, yr + 0.016], [0, yr + 0.022]];
      const pts = half.map(([x, y]) => [x, y, z]); for (let i = half.length - 2; i >= 0; i--) pts.push([-half[i][0], half[i][1], z]); return pts;
    });
    const inAny = (z, list) => list.some(([a, b]) => z > a && z < b);
    const gh = loft(grings, { wrap: false, inset: { glass: 0.014 }, classify: (i, j) => {
      const zm = (C.zs[i] + C.zs[i + 1]) / 2, side = j < 2 || j > 9, corner = j === 2 || j === 3 || j === 8 || j === 9;
      if (side) return inAny(zm, C.side) ? 'glass' : 'paint'; if (corner) return 'paint'; return zm > C.roofZ[0] && zm < C.roofZ[1] ? 'paint' : 'glass';
    } });
    K.add(gh.paint, M.carpaint, Pm, c); K.add(gh.glass, M.glass, Pm);
    // wheels, arches
    const wx = S.Wd / 2 - S.ww / 2 - 0.012;
    for (const s of [-1, 1]) for (const a of [S.axF, S.axR]) {
      wheel(Pm, s * wx, S.wr, a, S.ww, { rim: kind === 'pickup' ? 0.6 : 0.66, spokes: 5, sides: [s] });
      const t = new THREE.TorusGeometry(Ra + 0.01, S.flare ? 0.04 : 0.018, 5, 12, PI); t.rotateY(PI / 2); K.add(t, S.flare ? M.paint : M.carpaint, M4(s * (cr(S.hw, a) + 0.004), S.wr, a, 0, Pm), S.flare ? TRIM : c);
    }
    K.nc(() => {
    const hwF = cr(S.hw, hL - 0.2), hwR = cr(S.hw, -hL + 0.15), yN = cr(S.top, hL - 0.18), pk = kind === 'pickup';
    for (const s of [-1, 1]) {
      ell(M.rim, pk ? 0.21 : 0.23, pk ? 0.085 : 0.06, 0.07, s * (hwF - (pk ? 0.16 : 0.2)), yN - (pk ? 0.2 : 0.11), hL - (pk ? 0.08 : 0.2), Pm, 0xf2f4f6, { ry: s * -0.45, n: 10, m: 6 });
      ell(M.carpaint, pk ? 0.06 : 0.17, pk ? 0.2 : 0.06, 0.045, s * (hwR - (pk ? 0.05 : 0.14)), cr(S.top, -hL + 0.1) - (pk ? 0.3 : 0.13), -hL + (pk ? 0.03 : 0.06), Pm, 0xa81414, { n: 8, m: 5, ry: s * 0.5 });
      ell(M.carpaint, 0.055, 0.05, 0.1, s * (C.hb + 0.13), beltAt(S.mirrorZ) + 0.07, S.mirrorZ, Pm, pk ? TRIM : c, { n: 8, m: 5 }); K.box(M.paint, 0.1, 0.025, 0.04, s * (C.hb + 0.05), beltAt(S.mirrorZ) + 0.03, S.mirrorZ, { P: Pm, c: TRIM });
      for (const hz of S.handles) K.box(M.metal, 0.02, 0.028, 0.13, s * (cr(S.hw, hz) + 0.008), beltAt(hz) - 0.13, hz, { P: Pm, c: pk ? 0xc8ccd0 : c, r: 0.008 });
      for (const dz of [C.side[0][0] + 0.02, C.side[0][1] + 0.05, C.side[1][1] + 0.12]) K.box(M.paint, 0.004, beltAt(dz) - S.sill - 0.12, 0.012, s * (cr(S.hw, dz) + 0.011), S.sill + 0.08, dz, { P: Pm, c: 0x111112 });
      if (pk) K.box(M.paint, 0.14, 0.045, S.axF - S.axR - Ra * 2 - 0.1, s * (S.Wd / 2 - 0.03), S.sill - 0.06, (S.axF + S.axR) / 2, { P: Pm, c: TRIM, r: 0.02 });
      glint(Pm, 0.1, S.L * 0.55, s * (C.hb - 0.1), beltAt(0) + 0.045, 0, 0, 0.2);
    }
    // nose and tail
    K.box(M.paint, S.Wd * (pk ? 0.56 : 0.42), pk ? 0.34 : 0.11, 0.06, 0, yN - (pk ? 0.44 : 0.19), hL + (pk ? 0.03 : -0.012), { P: Pm, c: TRIM, r: 0.025 }); if (pk) for (let i = 0; i < 3; i++) K.box(M.metal, S.Wd * 0.5, 0.03, 0.02, 0, yN - 0.38 + i * 0.1, hL + 0.065, { P: Pm, c: 0xc8ccd0, r: 0.008 });
    K.box(M.paint, S.Wd * (pk ? 0.94 : 0.62), pk ? 0.2 : 0.14, pk ? 0.16 : 0.05, 0, cr(S.bot, hL) + (pk ? -0.04 : 0.02), hL - (pk ? 0.05 : 0.03), { P: Pm, c: pk ? 0x3a3c40 : TRIM, r: pk ? 0.06 : 0.02 });
    if (pk) for (const s of [-1, 1]) K.box(M.paint, 0.006, 0.9, 0.02, s * (cr(S.hw, -0.76) + 0.012), 0.44, -0.76, { P: Pm, c: 0x0c0c0d });
    K.box(M.paint, 0.36, 0.115, 0.012, 0, cr(S.bot, hL) + (pk ? 0.2 : 0.2), hL + 0.028, { P: Pm, c: 0xf0f0ea }); K.box(M.paint, 0.36, 0.115, 0.012, 0, pk ? 0.72 : 0.62, -hL - 0.03, { P: Pm, c: 0xf0f0ea });
    if (pk) {
      K.box(M.metal, S.Wd - 0.12, 0.15, 0.2, 0, 0.5, -hL - 0.02, { P: Pm, c: 0x9a9ea2, r: 0.04 });
      K.box(M.paint, 0.5, 0.03, 0.02, 0, 1.05, -hL - 0.012, { P: Pm, c: TRIM });
      if (!o.noBed) { const [b0, b1] = S.bed; K.box(M.paint, S.Wd - 0.3, 0.012, b1 - b0, 0, 1.3 + 0.022, (b0 + b1) / 2, { P: Pm, c: 0x141415 }); for (const s of [-1, 1]) K.box(M.paint, 0.06, 0.03, b1 - b0 + 0.1, s * (S.Wd / 2 - 0.075), 1.315, (b0 + b1) / 2, { P: Pm, c: TRIM, r: 0.012 }); }
    }
    // night glints sliding over roof, bonnet, windscreen
    glint(Pm, S.Wd * 0.45, (C.roofZ[1] - C.roofZ[0]) * 0.8, 0, cr(C.roof, 0) + 0.06, (C.roofZ[0] + C.roofZ[1]) / 2, 0, 0.3); glint(Pm, S.Wd * 0.5, 0.8, 0, cr(S.top, S.axF) + 0.07, S.axF, 0.05, 0.24);
    });
    return S;
  }
  const proxy = (Pm, S, cabTop) => { const C = S.cab, z0 = C.zs[0], z1 = C.zs[C.zs.length - 1]; K.box(M.shadow, S.Wd - 0.06, cr(S.top, 0) - S.sill, S.L - 0.1, 0, S.sill, 0, { P: Pm }); K.box(M.shadow, C.ht * 2 + 0.2, (cabTop || cr(C.roof, (z0 + z1) / 2)) - cr(S.top, 0), (z1 - z0) * 0.72, 0, cr(S.top, 0), (z0 + z1) / 2 - 0.05, { P: Pm }); for (const a of [S.axF, S.axR]) K.box(M.shadow, S.Wd - 0.04, S.wr * 1.6, S.wr * 1.5, 0, 0, a, { P: Pm }); };
  P.car = (x, z, ry, kind = 'pickup', c) => {
    kind = kind === 'pickup' ? 'pickup' : 'saloon'; const S = SPEC[kind], Pm = M4(x, 0, z, ry);
    K.nc(() => buildCar(kind, Pm, c || pick(S.colors))); proxy(Pm, S); col(x, z, S.Wd, S.L, ry);
  };
  // songthaew: pickup front, roofed passenger bed with side benches and rails
  P.songthaew = (x, z, ry, c = 0x9a1c1c) => {
    const Pm = M4(x, 0, z, ry); let S; K.nc(() => { S = buildCar('pickup', Pm, c, { noBed: true }); }); proxy(Pm, S); const b0 = -2.62, b1 = -0.7, w = S.Wd - 0.06, top = 2.35;
    K.box(M.paint, w - 0.2, 0.012, b1 - b0, 0, 1.322, (b0 + b1) / 2, { P: Pm, c: 0x2a2a2c });
    K.add(rrLoft([{ w, d: b1 - b0 + 0.5, y: top - 0.1, r: 0.16 }, { w: w + 0.03, d: b1 - b0 + 0.56, y: top - 0.05, r: 0.2 }, { w: w - 0.1, d: b1 - b0 + 0.4, y: top + 0.03, r: 0.26 }]), M.carpaint, M4(0, 0, (b0 + b1) / 2 + 0.15, 0, Pm), 0xf2f0ea);
    for (const s of [-1, 1]) {
      for (const pz of [b0 + 0.06, (b0 + b1) / 2, b1 - 0.04]) K.cyl(M.metal, 0.022, 0.022, top - 1.4, s * (w / 2 - 0.05), 1.32, pz, { P: Pm, n: 6, c: 0xc8ccd0 });
      for (const y of [1.55, 1.75, 1.95]) K.cyl(M.metal, 0.016, 0.016, b1 - b0 - 0.1, s * (w / 2 - 0.05), y, b0 + 0.05, { P: Pm, n: 5, rx: PI / 2, c: 0xc8ccd0 });
      K.box(M.carpaint, 0.03, 0.34, b1 - b0 - 0.05, s * (w / 2 - 0.03), 1.32, (b0 + b1) / 2, { P: Pm, c: 0xf2c21b, r: 0.012 });
      K.box(M.paint, 0.34, 0.07, b1 - b0 - 0.2, s * (w / 2 - 0.26), 1.62, (b0 + b1) / 2, { P: Pm, c: 0x2a4a8a, r: 0.03 });
    }
    K.box(M.metal, w - 0.4, 0.04, 0.3, 0, 0.62, b0 - 0.2, { P: Pm, c: 0x8a8e92, r: 0.015 }); for (const s of [-1, 1]) K.cyl(M.metal, 0.018, 0.018, 1.0, s * 0.3, 1.34, b0 - 0.02, { P: Pm, n: 5, c: 0xc8ccd0 });
    col(x, z, S.Wd, S.L, ry);
  };

  /* ---------- scooters ---------- */
  const SC = [0xb02020, 0x1c1c20, 0xe8e6e0, 0x2452a0, 0x7a1830, 0x2f6f5a, 0xd8a020, 0x8a8e94, 0xb02020, 0x1c1c20, 0xe8e6e0];
  P.scooter = (x, z, ry, c, o = {}) => {
    c = c || pick(SC); const click = o.click == null ? R() < 0.4 : o.click, Pm = M4(x, 0, z, ry, null, 0, 0.11);
    K.box(M.shadow, 0.2, 0.5, 1.7, 0, 0.25, -0.2, { P: Pm }); K.box(M.shadow, 0.5, 0.5, 0.12, 0, 0.6, 0.36, { P: Pm });
    K.nc(() => scooterBody(Pm, c, click, o));
    col(x, z, 0.6, 1.85, ry);
  };
  function scooterBody(Pm, c, click, o) {
    const wr = click ? 0.25 : 0.29, tw = click ? 0.1 : 0.075, zf = 0.63, zr = -0.6, DK = 0x18181a, MT = 0x2a2a2c;
    wheel(Pm, 0, wr, zf, tw, { n: 12, rim: 0.74, rc: 0x9a9ea2, spokes: click ? 5 : 0 }); wheel(Pm, 0, wr, zr, tw + 0.01, { n: 12, rim: 0.74, rc: 0x9a9ea2, spokes: click ? 5 : 0 });
    // front mudguard, forks, steering head
    { const t = new THREE.TorusGeometry(wr + 0.035, 0.045, 5, 8, PI * 0.62); t.scale(1, 1, 1.5); t.rotateY(PI / 2); t.rotateX(-PI * 0.22); K.add(t, M.carpaint, M4(0, wr, zf, 0, Pm), c); }
    for (const s of [-1, 1]) K.rod(M.metal, new THREE.Vector3(s * 0.065, wr, zf), new THREE.Vector3(s * 0.055, 0.8, zf - 0.2), 0.018, { P: Pm, n: 6, c: 0x8a8e92 });
    // leg shield and headlight cowl
    ell(M.carpaint, 0.18, click ? 0.3 : 0.26, 0.05, 0, click ? 0.6 : 0.66, zf - 0.27, Pm, c, { rx: -0.3 });
    ell(M.carpaint, 0.14, 0.095, 0.12, 0, 0.99, zf - 0.26, Pm, c); ell(M.rim, 0.085, 0.065, 0.03, 0, 0.985, zf - 0.128, Pm, 0xf2f4f6);
    for (const s of [-1, 1]) ell(M.paint, 0.03, 0.022, 0.012, s * 0.115, 0.93, zf - 0.17, Pm, 0xe88a1e, { n: 6, m: 4 });
    K.nc(() => {
    // handlebar, grips, mirrors
    K.cyl(M.metal, 0.012, 0.012, 0.6, -0.3, 1.06, zf - 0.3, { P: Pm, n: 6, rz: -PI / 2, c: 0x2a2a2c });
    for (const s of [-1, 1]) { K.cyl(M.paint, 0.017, 0.017, 0.11, s * 0.3 - (s > 0 ? 0 : -0.11), 1.06, zf - 0.3, { P: Pm, n: 6, rz: -PI / 2, c: DK }); K.rod(M.metal, new THREE.Vector3(s * 0.2, 1.06, zf - 0.3), new THREE.Vector3(s * 0.27, 1.25, zf - 0.33), 0.006, { P: Pm, n: 4, c: 0x2a2a2c }); ell(M.paint, 0.055, 0.04, 0.012, s * 0.28, 1.27, zf - 0.33, Pm, DK, { n: 8, m: 4 }); }
    // spine / floorboard, engine, body under the seat, seat, tail
    });
    { // lofted body shell: spine, rising side panels, tapered tail
      const st = click ? [[0.3, 0.3, 0.13, 0.05], [0.0, 0.29, 0.15, 0.05], [-0.2, 0.36, 0.15, 0.11], [-0.42, 0.5, 0.17, 0.17], [-0.75, 0.58, 0.16, 0.14], [-1.0, 0.66, 0.1, 0.07], [-1.1, 0.69, 0.04, 0.03]]
        : [[0.28, 0.5, 0.05, 0.07], [0.05, 0.42, 0.06, 0.09], [-0.2, 0.44, 0.1, 0.12], [-0.45, 0.53, 0.135, 0.14], [-0.75, 0.6, 0.125, 0.11], [-1.0, 0.67, 0.08, 0.06], [-1.1, 0.7, 0.03, 0.03]];
      const rings = st.map(([zz, cy, a, b]) => { const r = []; for (let k = 0; k < 10; k++) { const an = k / 10 * PI * 2, cx = Math.cos(an), sy = Math.sin(an); r.push([Math.sign(cx) * Math.pow(Math.abs(cx), 0.7) * a, cy + Math.sign(sy) * Math.pow(Math.abs(sy), 0.8) * b, zz]); } return r; });
      K.add(loft(rings, { caps: [true, true] }).a, M.carpaint, Pm, c);
    }
    K.nc(() => {
    ell(M.paint, 0.12, 0.12, 0.22, 0, 0.32, click ? -0.38 : -0.12, Pm, MT, { n: 8, m: 5 });
    ell(M.paint, 0.125, 0.045, 0.4, 0, 0.745, -0.5, Pm, 0x1e1a18, { rx: 0.07 });
    ell(M.paint, 0.05, 0.03, 0.025, 0, 0.7, -1.115, Pm, 0xb81c1c, { n: 6, m: 4 });
    { const t = new THREE.TorusGeometry(0.13, 0.011, 4, 8, PI); t.rotateX(-PI / 2); K.add(t, M.metal, M4(0, 0.82, -0.9, 0, Pm), 0x9a9ea2); }
    K.box(M.paint, 0.1, 0.02, 0.3, 0, wr * 2 + 0.03, zr - 0.2, { P: Pm, c: DK, rx: -0.35, r: 0.008 }); K.box(M.paint, 0.17, 0.1, 0.008, 0, 0.42, -1.08, { P: Pm, c: 0xf0f0ea, rx: 0.2 });
    // exhaust, shocks, side stand
    K.cyl(M.metal, 0.05, 0.04, 0.5, 0.16, 0.3, -0.42, { P: Pm, n: 8, rx: -(PI / 2 - 0.14), c: 0x8a8e92 }); ell(M.metal, 0.05, 0.05, 0.05, 0.16, 0.37, -0.91, Pm, 0x8a8e92, { n: 6, m: 4 });
    for (const s of [-1, 1]) K.rod(M.metal, new THREE.Vector3(s * 0.09, wr, zr), new THREE.Vector3(s * 0.1, 0.6, zr - 0.02), 0.016, { P: Pm, n: 5, c: 0xb02020 });
    K.rod(M.metal, new THREE.Vector3(-0.08, 0.26, -0.1), new THREE.Vector3(-0.2, 0.02, -0.06), 0.01, { P: Pm, n: 4, c: 0x2a2a2c });
    if (o.basket == null ? R() < 0.45 : o.basket) { K.add(rrLoft([{ w: 0.26, d: 0.2, y: 0, r: 0.04 }, { w: 0.32, d: 0.26, y: 0.2, r: 0.05 }], { top: false, bottom: true }), M.paint, M4(0, 0.74, zf + 0.04, 0, Pm), 0x2a2622); }
    if (R() < 0.25) ell(M.carpaint, 0.13, 0.12, 0.14, 0.18, 1.0, zf - 0.34, Pm, pick([0xe8e6e0, 0x1e1e22, 0xb02020, 0xd8a020]), { n: 8, m: 6 });
    });
  }
}
