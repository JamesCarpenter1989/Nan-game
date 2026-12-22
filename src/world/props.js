// Trees, plants, poles, vehicles and street clutter for the Nan street.
import * as THREE from 'three';
import { M4, metricUV, rectUV, shade } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

export function makeProps(W) {
  const { K, M, CUT, SG, PAL, R, rnd, pick, col } = W;
  const P = {};

  /* ---------- foliage ---------- */
  const GREENS = [0x7fa348, 0x6f9440, 0x5c8540, 0x8aa550, 0x557c3c, 0x76963a];
  function blob(x, y, z, r, c, sy = 0.78, detail = 1) {
    const g = new THREE.IcosahedronGeometry(r, detail); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i); const h = Math.sin(px * 12.9898 + py * 78.233 + pz * 37.719) * 43758.5453; const f = 0.93 + 0.14 * (h - Math.floor(h)); p.setXYZ(i, px * f, py * f * sy, pz * f); }
    g.computeVertexNormals(); metricUV(g, 3);
    { const n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) / sy, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
    shade(g, (px, py, pz, ny) => 0.5 + 0.62 * Math.max(0, ny * 0.5 + 0.5) * (0.85 + 0.3 * Math.abs(Math.sin(px * 3.1 + pz * 2.3))));
    K.add(g, M.leaf, M4(x, y, z, R() * 6), c);
    if (detail > 0 && r > 0.9) { // leaf sprays breaking up the silhouette
      const nC = 11, v = new THREE.Vector3();
      for (let i = 0; i < nC; i++) {
        const a = i / nC * 6.283 + rnd(-0.3, 0.3), el = rnd(-0.35, 1.1); v.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
        const sz = r * rnd(1.0, 1.4), q = new THREE.PlaneGeometry(sz, sz); rectUV(q, CUT.spray);
        q.applyMatrix4(M4(0, 0, 0, -a + PI / 2 + rnd(-0.5, 0.5), null, rnd(-0.6, 0.2), R() * 6.28));
        const n = q.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, v.x, Math.max(0.2, v.y), v.z);
        const f = 0.5 + 0.62 * Math.max(0, v.y * 0.5 + 0.5); _tc.set(c).multiplyScalar(f * 1.05);
        K.add(q, M.cut, M4(x + v.x * r * 0.8, y + v.y * r * 0.8 * sy, z + v.z * r * 0.8), _tc);
      }
    }
  }
  const _tc = new THREE.Color();
  // curved leaf strip from a cut-atlas cell, rising at el0 and drooping
  function leafStrip(cell, base, yaw, len, w, el0, droop, c, segs = 4) {
    const pos = [], uv = [], idx = [], r = CUT[cell];
    const dx = Math.cos(yaw), dz = Math.sin(yaw), wx = -dz * w / 2, wz = dx * w / 2;
    let px = 0, py = 0;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, an = el0 - droop * t * t;
      if (i) { px += Math.cos(an) * len / segs; py += Math.sin(an) * len / segs; }
      const cx = base.x + dx * px, cy = base.y + py, cz = base.z + dz * px;
      pos.push(cx - wx, cy, cz - wz, cx + wx, cy, cz + wz);
      uv.push(r[0] + (r[2] - r[0]) * t, r[1], r[0] + (r[2] - r[0]) * t, r[3]);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // push normals upward so both faces light softly
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { n.setXYZ(i, n.getX(i) * 0.4, Math.abs(n.getY(i)) * 0.6 + 0.6, n.getZ(i) * 0.4); }
    K.add(g, M.cut, null, c);
  }
  P.leafStrip = leafStrip;

  P.tree = (x, z, s = 1, o = {}) => {
    const kind = o.kind || 'mango', c = o.c || pick(GREENS), lean = rnd(-0.12, 0.12), th = (kind === 'rain' ? 4.2 : 3.0) * s * rnd(0.85, 1.15);
    const top = V(x + lean * th, th, z + rnd(-0.1, 0.1) * th);
    K.rod(M.bark, V(x, 0, z), top, 0.2 * s, { r2: 0.13 * s, n: 6, c: 0x8a7a68 });
    const n = o.n || (o.far ? 4 : kind === 'rain' ? 7 : 5), spread = (kind === 'rain' ? 2.6 : 1.5) * s;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + rnd(-0.4, 0.4), d = i === 0 ? 0 : spread * rnd(0.6, 1.1), r = rnd(1.3, 2.0) * s * (kind === 'rain' ? 1.15 : 1);
      const bx = top.x + Math.cos(a) * d, bz = top.z + Math.sin(a) * d, by = th + rnd(0.5, 1.9) * s + (i === 0 ? 0.9 * s : 0);
      if (i && i % 2 === 0) K.rod(M.bark, top.clone().setY(th - 0.3), V(bx, by - r * 0.3, bz), 0.09 * s, { r2: 0.05 * s, n: 5, c: 0x8a7a68 });
      blob(bx, by, bz, r, c, kind === 'rain' ? 0.6 : 0.8, o.far ? 0 : 1);
      if (!o.far) for (let k = 0; k < 2; k++) { const a2 = R() * 6.283, e = R() * 1.2 - 0.3; blob(bx + Math.cos(a2) * r * 0.8, by + e * r * 0.5, bz + Math.sin(a2) * r * 0.8, r * rnd(0.4, 0.55), c, 0.8, 0); }
    }
    if (kind === 'frangipani') for (let i = 0; i < 10; i++) K.sph(M.paint, 0.09 * s, top.x + rnd(-2, 2) * s, th + rnd(0.6, 2.4) * s, top.z + rnd(-2, 2) * s, { n: 5, m: 4, c: 0xfff6e8 });
    if (!o.nocol) col(x, z, 0.5 * s, 0.5 * s, 0);
  };
  P.palm = (x, z, h, o = {}) => {
    const lx = rnd(-0.14, 0.14), lz = rnd(-0.14, 0.14), areca = o.areca; let p = V(x, 0, z);
    const r0 = areca ? 0.09 : 0.19;
    for (let i = 0; i < 5; i++) { const t = (i + 1) / 5; const q = V(x + lx * h * t * t, h * t, z + lz * h * t * t); K.rod(M.bark, p, q, r0 * (1 - i * 0.07), { r2: r0 * (1 - (i + 1) * 0.07), n: 6, c: areca ? 0x9aa08a : 0xa8947c }); p = q; }
    const nF = areca ? 9 : 14, L = areca ? 2.2 : 3.6;
    for (let i = 0; i < nF; i++) { const a = i / nF * 6.283 + rnd(-0.2, 0.2), up = (i % 3) * 0.35; leafStrip('frond', p.clone().setY(p.y + 0.1), a, L * rnd(0.85, 1.1), areca ? 0.8 : 1.15, 0.85 - up + rnd(-0.1, 0.1), 1.7 - up * 0.6, pick([0x9ab85a, 0x88a850, 0xa8c064]), 5); }
    if (!areca) for (let i = 0; i < 4; i++) K.sph(M.paint, 0.15, p.x + rnd(-0.28, 0.28), p.y - 0.25, p.z + rnd(-0.28, 0.28), { n: 6, m: 4, c: 0x6a7a34 });
    if (!o.nocol) col(x, z, 0.5, 0.5, 0);
  };
  P.banana = (x, z, s = 1) => {
    K.cyl(M.paint, 0.09 * s, 0.15 * s, 2.0 * s, x, 0, z, { n: 6, c: 0x8a9456, rz: rnd(-0.06, 0.06) });
    const n = 6 + (R() * 3 | 0);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-0.3, 0.3), up = (i % 3) * 0.3; leafStrip('banana', V(x, (1.7 + (i % 2) * 0.25) * s, z), a, rnd(1.9, 2.6) * s, 0.72 * s, 1.15 - up, 1.9 - up, pick([0xa8cc68, 0x98bc58, 0xb8d070]), 4); }
  };
  P.cycad = (x, z, s = 1) => {
    K.cyl(M.bark, 0.2 * s, 0.26 * s, 0.7 * s, x, 0, z, { n: 7, c: 0x7a6a58 });
    for (let i = 0; i < 12; i++) leafStrip('frond', V(x, 0.7 * s, z), i / 12 * 6.283 + rnd(-0.15, 0.15), 1.5 * s, 0.5 * s, 0.75 + (i % 2) * 0.3, 1.2, 0x7fa04a, 3);
  };
  // crossed-quad shrub from an atlas cell
  P._bush = (x, z, w = 1.2, h = 1, cell = 'bush', c = 0xffffff, y = 0) => {
    const a = R() * PI; for (let i = 0; i < 2; i++) K.quad(M.cut, w, h, x, y + h / 2, z, { ry: a + i * PI / 2, uv: CUT[cell], c });
  };
  const POTS = [[0xb5623c, 'terracotta'], [0x8c4a2c, 'brown'], [0x3d5f8a, 'blue'], [0xb9b4a8, 'concrete'], [0x2c2c2c, 'tyre'], [0x8a3a2a, 'red']];
  P._pot = (x, z, s = 1, cell) => {
    const [pc] = pick(POTS), r = 0.22 * s, h = 0.36 * s;
    K.cyl(M.paint, r, r * 0.72, h, x, 0, z, { n: 7, c: pc });
    const k = cell || pick(['fern', 'fern', 'bush', 'flower']);
    P.bush(x, z, rnd(0.7, 1.0) * s, rnd(0.7, 1.15) * s, k, k === 'flower' ? 0xffffff : pick([0xb8d880, 0x9cc468, 0xd0e098]), h * 0.8);
  };
  P.potRow = (ax, az, bx, bz, n, s = 1) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); P.pot(ax + (bx - ax) * t + rnd(-0.1, 0.1), az + (bz - az) * t + rnd(-0.1, 0.1), s * rnd(0.8, 1.25)); } };
  P.grassLine = (ax, az, bx, bz, n, h = 0.5) => { for (let i = 0; i < n; i++) { const t = R(); K.quad(M.cut, rnd(0.6, 1.1), h * rnd(0.7, 1.3), ax + (bx - ax) * t + rnd(-0.15, 0.15), h * 0.45, az + (bz - az) * t + rnd(-0.15, 0.15), { ry: R() * PI, uv: CUT[R() < 0.6 ? 'grass' : 'tufts'], c: pick([0xb0c070, 0xc8c080, 0x98b060]) }); } };

  /* ---------- glow helpers ---------- */
  const _col = new THREE.Color();
  P.pool = (x, z, r, c = 0xffb060, k = 1, y = 0.06) => { const g = new THREE.PlaneGeometry(r * 2, r * 2); g.rotateX(-PI / 2); _col.set(c).multiplyScalar(k); K.add(g, M.glow, M4(x, y, z), _col); };
  P.halo = (x, y, z, r, c = 0xffc080, k = 1) => { _col.set(c).multiplyScalar(k); for (let i = 0; i < 2; i++) K.add(new THREE.PlaneGeometry(r * 2, r * 2), M.glow, M4(x, y, z, i * PI / 2), _col); };
  P.spill = (x, z, ry, w, d, c = 0xffc070, k = 0.7) => { const g = new THREE.PlaneGeometry(w * 1.5, d * 2); g.rotateX(-PI / 2); _col.set(c).multiplyScalar(k); K.add(g, M.glow, M4(x, 0.07, z, ry), _col); };
  const lampGeo = (g, cell) => { const uv = g.attributes.uv, r = PAL[cell]; for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + r[2]) / 2, 0.5); return g; };
  P.lampBox = (cell, w, h, d, x, y, z, o = {}) => { const g = lampGeo(new THREE.BoxGeometry(w, h, d), cell); K.add(g, o.sig ? M.sig : M.lamp, M4(x, y, z, o.ry, o.P, o.rx, o.rz)); };
  P.lampBall = (cell, r, x, y, z, o = {}) => { K.add(lampGeo(new THREE.SphereGeometry(r, 6, 4), cell), o.sig ? M.sig : M.lamp, M4(x, y, z, 0, o.P)); };

  /* ---------- poles and cables ---------- */
  // concrete power pole; ry = heading of the line it carries. returns attach info
  P.pole = (x, z, ry, o = {}) => {
    const h = o.h || 9.6, Pm = M4(x, 0, z, ry);
    K.cyl(M.conc, 0.1, 0.17, h, 0, 0, 0, { n: 4, ry: PI / 4, P: Pm, c: 0xc9c4b8 });
    K.box(M.metal, 1.8, 0.09, 0.09, 0, h - 0.55, 0.12, { P: Pm, c: 0x9a9c98 });
    for (const ox of [-0.8, 0, 0.8]) K.cyl(M.paint, 0.05, 0.07, 0.22, ox, ox ? h - 0.46 : h, ox ? 0.12 : 0, { n: 6, P: Pm, c: 0x6e3a2a });
    K.box(M.metal, 0.07, 0.95, 0.07, 0.2, h - 2.75, 0, { P: Pm, c: 0x8a8c88 });
    for (let i = 0; i < 4; i++) K.cyl(M.paint, 0.045, 0.045, 0.1, 0.3, h - 2.7 + i * 0.28, 0, { n: 5, P: Pm, c: 0xe8e4d8, rz: -PI / 2 });
    K.box(M.paint, 0.28, 0.36, 0.16, -0.2, 4.7, 0.0, { P: Pm, c: 0x8d9094 });
    if (R() < 0.6) K.cyl(M.paint, 0.07, 0.07, 0.55, 0, 5.25, 0.3, { n: 6, P: Pm, rx: PI / 2, c: 0x1c1c1c });
    if (o.tx) { K.box(M.metal, 0.9, 0.08, 0.5, 0, 5.9, 0.45, { P: Pm, c: 0x8a8c88 }); K.cyl(M.paint, 0.36, 0.36, 0.95, 0, 5.98, 0.48, { n: 10, P: Pm, c: 0x7f8a8c }); for (const ox of [-0.18, 0, 0.18]) K.cyl(M.paint, 0.04, 0.05, 0.3, ox, 6.93, 0.48, { n: 5, P: Pm, c: 0x6e3a2a }); }
    if (o.lamp) { // street light arm toward the road (side = +1 → local +x)
      const s = o.lamp, a = V(0, h - 1.6, 0).applyMatrix4(Pm), b = V(s * 2.0, h - 1.0, 0).applyMatrix4(Pm);
      K.rod(M.metal, a, b, 0.035, { n: 5, c: 0x9a9c98 });
      K.box(M.paint, 0.75, 0.12, 0.3, s * 2.25, h - 1.07, 0, { P: Pm, c: 0x8d9094 });
      P.lampBox('sodium', 0.6, 0.05, 0.22, s * 2.25, h - 1.09, 0, { P: Pm });
      const g = V(s * 3.2, 0, 0).applyMatrix4(Pm), lp = V(s * 2.25, h - 1.1, 0).applyMatrix4(Pm);
      P.pool(g.x, g.z, 8.5, 0xffa860, 0.55); P.halo(lp.x, lp.y, lp.z, 0.9, 0xffb070, 0.9);
      W.spots.push({ x: g.x, y: 6.5, z: g.z, c: 0xffb06a, i: 26, d: 26 });
    }
    col(x, z, 0.4, 0.4, 0);
    return { x, z, ry, h };
  };
  P.stringLine = (poles, o = {}) => {
    for (let i = 0; i < poles.length - 1; i++) {
      const a = poles[i], b = poles[i + 1];
      const pt = (p, ox, y, oz = 0) => V(ox, y, oz).applyMatrix4(M4(p.x, 0, p.z, p.ry));
      for (const ox of [-0.8, 0.8]) K.cable(M.wire, pt(a, ox, a.h - 0.26, 0.12), pt(b, ox, b.h - 0.26, 0.12), 0.35, 0.013, 5);
      K.cable(M.wire, pt(a, 0, a.h + 0.2), pt(b, 0, b.h + 0.2), 0.35, 0.013, 5);
      for (let k = 0; k < 4; k++) K.cable(M.wire, pt(a, 0.36, a.h - 2.65 + k * 0.28), pt(b, 0.36, b.h - 2.65 + k * 0.28), 0.5 + k * 0.05, 0.016, 5);
      const nT = o.tele == null ? 4 : o.tele;
      for (let k = 0; k < nT; k++) K.cable(M.wire, pt(a, -0.12 + k * 0.07, 5.5 - k * 0.2), pt(b, -0.12 + k * 0.07, 5.5 - k * 0.2), 0.75 + k * 0.22 + rnd(0, 0.25), k === 0 ? 0.045 : 0.026, 6);
      if (nT && R() < 0.5) { const t = pt(a, -0.25, 5.1, 0.5); const g = new THREE.TorusGeometry(0.3, 0.03, 4, 12); K.add(g, M.wire, M4(t.x, t.y, t.z, a.ry + PI / 2)); }
    }
  };
  // drop wire from a pole to a point on a building
  P.drop = (p, x, y, z) => K.cable(M.wire, V(p.x, p.h - 2.4, p.z), V(x, y, z), 0.5, 0.014, 5);

  /* ---------- street furniture ---------- */
  P.trafficLight = (x, z, ry, state = 0) => {
    const Pm = M4(x, 0, z, ry);
    K.cyl(M.paint, 0.09, 0.12, 4.3, 0, 0, 0, { n: 8, P: Pm, c: 0x5a3a28 }); K.box(M.paint, 0.4, 0.5, 0.4, 0, 0, 0, { P: Pm, c: 0x4a2e20 });
    K.box(M.paint, 0.38, 1.05, 0.3, 0, 3.25, 0.22, { P: Pm, c: 0x1c1c1c });
    ['red', 'amber', 'green'].forEach((n, i) => { if (i === state) { P.lampBall(n, 0.1, 0, 4.05 - i * 0.3, 0.36, { P: Pm, sig: true }); const hp = V(0, 4.05 - i * 0.3, 0.42).applyMatrix4(Pm); P.halo(hp.x, hp.y, hp.z, 0.45, [0xff3b2f, 0xffb020, 0x3bff6a][i], 0.8); } else K.sph(M.paint, 0.1, 0, 4.05 - i * 0.3, 0.36, { P: Pm, n: 8, m: 5, c: [0x4a1410, 0x4a3408, 0x103a18][i] }); K.box(M.paint, 0.3, 0.03, 0.2, 0, 4.17 - i * 0.3, 0.44, { P: Pm, c: 0x1c1c1c }); });
    W.B.hip(M4(0, 4.35, 0.1, 0, Pm), 0.85, 0.75, 0.38, 0.1, M.tile, 0x9a5a40);
    K.cone(M.gold, 0.06, 0.32, 0, 4.72, 0.1, { P: Pm, n: 6 });
    col(x, z, 0.4, 0.4, 0);
  };
  P.streetSign = (id, x, z, ry) => { const Pm = M4(x, 0, z, ry); K.cyl(M.metal, 0.035, 0.035, 2.9, 0, 0, 0, { n: 6, P: Pm, c: 0xa0a4a6 }); for (const s of [1, -1]) K.quad(M.sign, 1.5, 0.44, 0, 2.66, s * 0.025, { P: Pm, ry: s < 0 ? PI : 0, uv: SG[id] }); col(x, z, 0.25, 0.25, 0); };
  P.flagpole = (x, z, c, c2) => { K.cyl(M.paint, 0.035, 0.05, 9.2, x, 0, z, { n: 6, c: 0xf2f0ea }); K.sph(M.gold, 0.08, x, 9.25, z, { n: 6, m: 4 }); const g = new THREE.PlaneGeometry(1.3, 0.85, 4, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4 + x) * 0.08); g.computeVertexNormals(); K.add(g, M.fabric, M4(x + 0.68, 8.6, z, 0.2), c); if (c2) K.quad(M.fabric, 1.3, 0.28, x + 0.68, 8.6, z + 0.004, { ry: 0.2, c: c2 }); col(x, z, 0.25, 0.25, 0); };
  P.spiritHouse = (x, z, ry = 0) => {
    const Pm = M4(x, 0, z, ry);
    K.box(M.plaster, 0.7, 0.14, 0.7, 0, 0, 0, { P: Pm, c: 0xe8e2d4 }); K.cyl(M.plaster, 0.09, 0.12, 1.15, 0, 0.14, 0, { n: 8, P: Pm, c: 0xf2ece0 });
    K.box(M.plaster, 0.8, 0.07, 0.8, 0, 1.29, 0, { P: Pm, c: 0xf2ece0 }); K.box(M.paint, 0.42, 0.36, 0.42, 0, 1.36, -0.05, { P: Pm, c: 0xf4e9d0 }); K.box(M.paint, 0.16, 0.24, 0.02, 0, 1.38, 0.17, { P: Pm, c: 0x6e1f1a });
    W.B.gable(M4(0, 1.72, -0.05, 0, Pm), 0.5, 0.6, 0.34, 0.08, M.paint, 0xc8482a, null); W.B.gable(M4(0, 1.92, -0.05, 0, Pm), 0.36, 0.44, 0.3, 0.05, M.paint, 0xd8582a, null);
    K.cone(M.gold, 0.035, 0.3, 0, 2.2, -0.05, { P: Pm, n: 5 });
    for (const ox of [-0.25, 0.25]) K.sph(M.paint, 0.06, ox, 1.42, 0.3, { P: Pm, n: 5, m: 4, c: 0xf2c21b });
    K.box(M.paint, 0.3, 0.02, 0.1, 0, 1.37, 0.3, { P: Pm, c: 0xd8382a });
    col(x, z, 0.7, 0.7, ry);
  };
  P.waterTank = (x, z, hTower = 3.2) => {
    for (const [ox, oz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) K.box(M.metal, 0.06, hTower, 0.06, x + ox, 0, z + oz, { c: 0x7a6a5a });
    K.box(M.metal, 1.3, 0.06, 1.3, x, hTower, z, { c: 0x7a6a5a }); K.box(M.metal, 1.2, 0.04, 0.04, x, hTower * 0.5, z - 0.55, { rz: 0.5, c: 0x7a6a5a });
    K.cyl(M.metal, 0.55, 0.55, 1.5, x, hTower + 0.06, z, { n: 12, c: 0xc8ccd0 }); K.cone(M.metal, 0.56, 0.22, x, hTower + 1.56, z, { n: 12, c: 0xc8ccd0 });
    col(x, z, 1.3, 1.3, 0);
  };
  P._jar = (x, z, s = 1) => K.sph(M.paint, 0.36 * s, x, 0.38 * s, z, { n: 9, m: 6, sc: [1, 1.15, 1], c: pick([0x7a4a2c, 0x8c5a34, 0x5a3a24]) });
  P._barrel = (x, z, c = 0x2a5fa8) => { K.cyl(M.paint, 0.29, 0.29, 0.9, x, 0, z, { n: 9, c }); };
  P._bin = (x, z, ry = 0, c = 0x2f7a3a) => { K.box(M.paint, 0.55, 0.95, 0.6, x, 0.06, z, { ry, c, r: 0.05 }); K.box(M.paint, 0.6, 0.06, 0.66, x, 1.01, z, { ry, c: 0x24602c }); };
  P._gasBottles = (x, z, n = 2) => { for (let i = 0; i < n; i++) { const c = pick([0x3d6fc7, 0xf2c14e, 0x8a4a2a, 0xd8d4c8]); K.cyl(M.paint, 0.15, 0.15, 0.62, x + i * 0.36, 0, z, { n: 8, c }); K.sph(M.paint, 0.15, x + i * 0.36, 0.62, z, { n: 8, m: 4, half: true, c }); K.cyl(M.metal, 0.07, 0.07, 0.12, x + i * 0.36, 0.76, z, { n: 6, open: true, c: 0x888888 }); } };
  P._chair = (x, z, ry, c = 0xc8322a) => { const Pm = M4(x, 0, z, ry); K.box(M.paint, 0.36, 0.04, 0.36, 0, 0.42, 0, { P: Pm, c }); K.box(M.paint, 0.36, 0.42, 0.03, 0, 0.44, -0.17, { P: Pm, c, rx: -0.12 }); for (const [ox, oz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) K.box(M.paint, 0.035, 0.42, 0.035, ox, 0, oz, { P: Pm, c }); };
  P._stool = (x, z, c = 0xc8322a) => { K.cyl(M.paint, 0.15, 0.17, 0.44, x, 0, z, { n: 7, c }); };
  P._table = (x, z, ry, w = 1.2, d = 0.7, c = 0xb8bcc0) => { const Pm = M4(x, 0, z, ry); K.box(M.metal, w, 0.035, d, 0, 0.72, 0, { P: Pm, c }); for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(M.metal, 0.035, 0.72, 0.035, ox * (w / 2 - 0.05), 0, oz * (d / 2 - 0.05), { P: Pm, c: 0x8a8c8e }); K.cyl(M.paint, 0.05, 0.05, 0.14, 0.1, 0.755, 0, { n: 6, P: Pm, c: 0xd8d0c0 }); K.box(M.paint, 0.16, 0.12, 0.1, -0.2, 0.755, 0.05, { P: Pm, c: pick([0xc8322a, 0x2a62b8, 0x3a8a4a]) }); };
  P.umbrella = (x, z, c = 0xf2ece0, r = 1.4) => { K.cyl(M.paint, 0.025, 0.025, 2.3, x, 0, z, { n: 5, c: 0x4a4a4a }); K.cyl(M.paint, 0.2, 0.2, 0.1, x, 0, z, { n: 8, c: 0x8a8a86 }); const g = new THREE.ConeGeometry(r, 0.5, 8, 1, true); K.add(g, M.fabric, M4(x, 2.25, z, R()), c); };
  P.laundry = (ax, az, bx, bz, y = 1.9) => {
    K.cyl(M.metal, 0.025, 0.025, y + 0.1, ax, 0, az, { n: 5, c: 0x8a8c8e }); K.cyl(M.metal, 0.025, 0.025, y + 0.1, bx, 0, bz, { n: 5, c: 0x8a8c8e });
    K.cable(M.wire, V(ax, y, az), V(bx, y, bz), 0.08, 0.008, 3);
    const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), n = Math.floor(L / 0.55);
    for (let i = 1; i < n; i++) { if (R() < 0.25) continue; const t = i / n, h = rnd(0.45, 0.85); K.quad(M.fabric, 0.42, h, ax + (bx - ax) * t, y - h / 2 - 0.05, az + (bz - az) * t, { ry, c: pick([0xf2f0ea, 0xd8503a, 0x3a6ab0, 0xe8c14e, 0x2c2c34, 0x6fa86a, 0xe890a0, 0xf2f0ea]) }); }
  };
  P._crates = (x, z, n = 3) => { for (let i = 0; i < n; i++) K.box(M.paint, 0.5, 0.3, 0.36, x + rnd(-0.05, 0.05), i * 0.3, z + rnd(-0.05, 0.05), { ry: rnd(-0.2, 0.2), c: pick([0xc8322a, 0x2a62b8, 0xe8b82a, 0x3a8a4a]) }); };
  P._tyres = (x, z, n = 4) => { for (let i = 0; i < n; i++) { const g = new THREE.TorusGeometry(0.26, 0.11, 5, 10); g.rotateX(PI / 2); K.add(g, M.paint, M4(x + rnd(-0.04, 0.04), 0.11 + i * 0.21, z + rnd(-0.04, 0.04)), 0x1a1a1a); } };
  P._bollard = (x, z, c = 0xf2c21b) => { K.cyl(M.paint, 0.07, 0.07, 0.85, x, 0, z, { n: 6, c }); K.cyl(M.paint, 0.075, 0.075, 0.12, x, 0.6, z, { n: 6, c: 0x1c1c1c }); };
  P._cone = (x, z) => { K.box(M.paint, 0.34, 0.03, 0.34, x, 0, z, { c: 0x1c1c1c }); K.cone(M.paint, 0.13, 0.6, x, 0.03, z, { n: 7, c: 0xf06a1e }); };

  /* ---------- vehicles ---------- */
  function wheel(Pm, x, y, z, r, w) { const g = new THREE.CylinderGeometry(r, r, w, 9); g.rotateZ(PI / 2); K.add(g, M.paint, M4(x, y, z, 0, Pm), 0x151515); const h = new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 6); h.rotateZ(PI / 2); K.add(h, M.metal, M4(x, y, z, 0, Pm), 0xb0b4b8); }
  const SCOOT = [0xb02020, 0x1c1c20, 0xe8e6e0, 0x2452a0, 0x7a1830, 0x2f6f5a, 0xd8a020, 0x8a8e94, 0xb02020, 0x1c1c20];
  // parked step-through scooter on its side stand, front toward local +z
  P.scooter = (x, z, ry, c) => {
    c = c || pick(SCOOT); const Pm = M4(x, 0, z, ry, null, 0, 0.12), DK = 0x1a1a1c;
    wheel(Pm, 0, 0.26, 0.62, 0.26, 0.08); wheel(Pm, 0, 0.26, -0.6, 0.26, 0.1);
    K.box(M.paint, 0.12, 0.05, 0.46, 0, 0.53, 0.62, { P: Pm, c });                       // front mudguard
    K.box(M.paint, 0.05, 0.62, 0.05, 0, 0.3, 0.52, { P: Pm, c: DK, rx: -0.42 });            // fork
    K.box(M.paint, 0.34, 0.5, 0.05, 0, 0.36, 0.3, { P: Pm, c, rx: -0.3 });                // leg shield
    K.box(M.paint, 0.26, 0.16, 0.24, 0, 0.9, 0.3, { P: Pm, c });                          // head cowl
    K.box(M.paint, 0.58, 0.035, 0.035, 0, 1.04, 0.24, { P: Pm, c: DK }); P.lampBox('white', 0.13, 0.09, 0.02, 0, 0.95, 0.425, { P: Pm });
    K.box(M.paint, 0.28, 0.05, 0.44, 0, 0.3, 0.02, { P: Pm, c: DK });                     // footboard
    K.box(M.paint, 0.28, 0.27, 0.66, 0, 0.36, -0.72, { P: Pm, c, rx: 0.14 });             // body under the seat
    K.box(M.paint, 0.25, 0.08, 0.7, 0, 0.71, -0.68, { P: Pm, c: 0x2a221c, rx: 0.06 });    // seat
    K.box(M.paint, 0.16, 0.1, 0.24, 0, 0.62, -1.02, { P: Pm, c }); K.box(M.paint, 0.1, 0.05, 0.02, 0, 0.66, -1.15, { P: Pm, c: 0xb81c1c });
    K.box(M.paint, 0.11, 0.05, 0.4, 0, 0.5, -0.66, { P: Pm, c: DK, rx: 0.1 });
    K.cyl(M.metal, 0.045, 0.04, 0.5, 0.15, 0.26, -0.9, { P: Pm, n: 6, rx: PI / 2 - 0.12, c: 0x9a9c9e });
    K.box(M.paint, 0.17, 0.1, 0.01, 0, 0.44, -1.12, { P: Pm, c: 0xf0f0ea });
    if (R() < 0.45) K.box(M.paint, 0.28, 0.18, 0.2, 0, 0.7, 0.52, { P: Pm, c: 0x3a3028 });
    if (R() < 0.3) K.sph(M.paint, 0.13, 0.19, 1.0, 0.2, { P: Pm, n: 7, m: 5, c: pick([0xe8e6e0, 0x1e1e22, 0xb02020, 0xd8a020]) });
    col(x, z, 0.55, 1.8, ry);
  };
  const CARC = [0xf2f2f0, 0xc8ccd0, 0x3a3e44, 0x8a7a66, 0xa02222, 0x24508f, 0x1c1c1e];
  // pickup / hatchback, front toward local +z: lower body + narrower glazed cabin + roof
  const prof = (pts, w, bv = 0) => { const sh = new THREE.Shape(); pts.forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, bv ? { depth: w - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 2 } : { depth: w, bevelEnabled: false }); g.translate(0, 0, -(w - bv * 2) / 2); g.rotateY(-PI / 2); return g; };
  const glint = (Pm, w, l, x, y, z, rx = 0, k = 0.32, c = 0xffc890) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-PI / 2); _col.set(c).multiplyScalar(k); K.add(g, M.glow, M4(x, y, z, 0, Pm, rx), _col); };
  // real sizes: pickup 5.3 x 1.8 x 1.78 m (Hilux-class double cab), sedan 4.5 x 1.75 x 1.45 m
  P.car = (x, z, ry, kind = 'pickup', c) => {
    c = c || pick(CARC); const Pm = M4(x, 0, z, ry), pk = kind === 'pickup';
    const w = pk ? 1.8 : 1.75, L = pk ? 2.65 : 2.25, belt = pk ? 1.08 : 0.97, top = pk ? 1.78 : 1.45, wr = pk ? 0.37 : 0.32;
    const body = pk ? [[-2.62, 0.42], [-2.65, 1.08], [1.32, 1.08], [2.3, 1.02], [2.6, 0.9], [2.65, 0.62], [2.6, 0.42]] : [[-2.2, 0.36], [-2.25, 0.8], [-2.12, 0.97], [1.2, 0.97], [1.95, 0.88], [2.22, 0.74], [2.25, 0.56], [2.2, 0.36]];
    const cab = pk ? [[-0.98, belt], [-0.9, top], [0.6, top], [1.3, belt]] : [[-1.78, belt], [-1.08, top], [0.28, top], [1.14, belt]];
    K.add(prof(body, w, 0.07), M.carpaint, Pm, c); K.add(prof(cab, w - 0.16, 0.06), M.glass, Pm);
    const r0 = cab[1][0], r1 = cab[2][0];
    K.box(M.carpaint, w - 0.16, 0.06, r1 - r0 + 0.14, 0, top - 0.03, (r0 + r1) / 2, { P: Pm, c, r: 0.05 });
    for (const s of [-1, 1]) {
      for (const pz of pk ? [-0.92, -0.12, 0.58] : [-1.1, -0.38, 0.26]) K.box(M.carpaint, 0.03, top - belt, 0.09, s * (w / 2 - 0.075), belt, pz, { P: Pm, c });
      K.box(M.carpaint, 0.03, 0.1, r1 - r0, s * (w / 2 - 0.075), belt - 0.02, (r0 + r1) / 2, { P: Pm, c });
      wheel(Pm, s * (w / 2 - 0.11), wr, L - 0.92, wr, 0.24); wheel(Pm, s * (w / 2 - 0.11), wr, -L + 0.98, wr, 0.24);
      P.lampBox('white', 0.32, 0.13, 0.05, s * (w / 2 - 0.28), pk ? 0.9 : 0.72, L - 0.045, { P: Pm });
      K.box(M.paint, 0.16, pk ? 0.36 : 0.16, 0.04, s * (w / 2 - 0.13), pk ? 0.86 : 0.8, -L - 0.005, { P: Pm, c: 0xa01818 });
      K.box(M.paint, 0.1, 0.07, 0.16, s * (w / 2 + 0.06), belt + 0.08, pk ? 1.0 : 0.82, { P: Pm, c: 0x1c1c1c });
      glint(Pm, 0.1, pk ? 3.4 : 2.8, s * (w / 2 - 0.2), belt + 0.012, pk ? -0.6 : 0, 0, 0.22);
    }
    if (pk) { K.box(M.paint, w - 0.26, 0.02, 1.5, 0, 1.085, -1.82, { P: Pm, c: 0x1a1a1c }); K.box(M.carpaint, w - 0.5, 0.4, 0.03, 0, 0.58, -L - 0.01, { P: Pm, c }); }
    K.box(M.paint, w - 0.5, 0.2, 0.04, 0, 0.58, L - 0.015, { P: Pm, c: 0x1a1a1c });
    K.box(M.paint, w - 0.02, 0.2, 0.16, 0, 0.26, L - 0.04, { P: Pm, c: 0x2a2a2c, r: 0.05 }); K.box(M.paint, w - 0.02, 0.2, 0.16, 0, 0.26, -L + 0.04, { P: Pm, c: 0x2a2a2c, r: 0.05 });
    K.box(M.paint, 0.36, 0.11, 0.01, 0, 0.42, L + 0.045, { P: Pm, c: 0xf0f0ea }); K.box(M.paint, 0.36, 0.11, 0.01, 0, 0.5, -L - 0.045, { P: Pm, c: 0xf0f0ea });
    // night glints: lamp light sliding over roof, bonnet and windscreen
    glint(Pm, w * 0.5, (r1 - r0) * 0.8, 0, top + 0.035, (r0 + r1) / 2, 0, 0.3); glint(Pm, w * 0.55, 0.9, 0, (pk ? 1.07 : 0.95) + 0.03, L - 0.95, 0.06, 0.26);
    const wa = Math.atan2(top - belt, cab[3][0] - r1); glint(Pm, w * 0.5, 0.5, 0, (top + belt) / 2 + 0.05, (cab[3][0] + r1) / 2 + 0.03, wa, 0.4, 0xffe0b0);
    col(x, z, w, L * 2, ry);
  };
  // noodle / drinks push cart with a little roof
  P.cart = (x, z, ry, c = 0x2a62b8) => {
    const Pm = M4(x, 0, z, ry);
    K.box(M.metal, 1.5, 0.55, 0.75, 0, 0.45, 0, { P: Pm, c: 0xc8ccd0 }); K.box(M.paint, 1.52, 0.2, 0.77, 0, 0.45, 0, { P: Pm, c });
    for (const ox of [-0.7, 0.7]) for (const oz of [-0.33, 0.33]) K.box(M.metal, 0.03, 1.0, 0.03, ox, 1.0, oz, { P: Pm, c: 0xb0b4b8 });
    K.box(M.fabric, 1.7, 0.04, 1.0, 0, 2.0, 0, { P: Pm, c: pick([0xd8503a, 0x2a62b8, 0xe8c14e]) });
    K.box(M.glass, 0.7, 0.4, 0.02, 0.35, 1.0, 0.36, { P: Pm }); K.cyl(M.metal, 0.2, 0.18, 0.28, -0.4, 1.0, 0, { n: 8, P: Pm, c: 0xd0d4d8 });
    for (const ox of [-0.5, 0.5]) { const g = new THREE.TorusGeometry(0.26, 0.03, 4, 12); g.rotateY(PI / 2); K.add(g, M.paint, M4(ox * 1.5, 0.29, 0, 0, Pm), 0x1c1c1c); }
    col(x, z, 1.6, 0.9, ry);
  };
  for (const n of ['jar', 'barrel', 'bin', 'gasBottles', 'chair', 'stool', 'table', 'crates', 'tyres', 'bollard', 'cone', 'pot', 'bush']) P[n] = (...a) => K.nc(() => P['_' + n](...a));
  return P;
}
