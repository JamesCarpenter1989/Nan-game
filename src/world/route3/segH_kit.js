// Segment H shared helpers: road frames, fence runs, open halls, market stalls, gazebos, lamp posts.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeTex } from './segH_tex.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makeH(W) {
  const { K, M, CUT, FA, B, P, col, rnd, R } = W;
  const { PH, IL } = W.roads;
  const { HM, HL, U } = makeTex(W);
  const H = { HM, HL, U, V, PI };

  /* ---------- frames (local +z faces the road) ---------- */
  // Phakong: z on the centreline, dist from it, side +1 = east, -1 = west. West side: local +x = north; east side: local +x = south.
  const phS = (z) => { let lo = 0, hi = PH.len; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (PH.at(m).z > z) lo = m; else hi = m; } return lo; };
  H.ph = (z, dist, side) => { const sv = phS(z), a = PH.at(sv, PH.re ? PH.re(sv, side * dist) : side * dist);   // surveyed distance -> today's cross-section
    a.face = Math.atan2(-side * a.nx, -side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  // lane: nearest point to (x,z), pushed out to `dist` on the same side
  H.il = (x, z, dist) => { const q = IL.near(x, z), side = Math.sign(q.off) || 1, a = IL.at(q.s, side * (dist == null ? Math.abs(q.off) : dist)); a.face = Math.atan2(-side * a.nx, -side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  H.frame = (x, z, ry) => ({ x, z, face: ry, Pm: M4(x, 0, z, ry) });
  const L = H.L = (a, lx, lz, y = 0) => V(lx, y, lz).applyMatrix4(a.Pm);
  H.slab = (a, mat, w, d, lx, lz, c, y = 0.02) => K.nc(() => K.box(mat, w, 0.03, d, lx, y, lz, { P: a.Pm, c }));
  H.poly = (mat, pts, y, c) => {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * -q.z - q.x * -p.z; } if (ar < 0) pts = pts.slice().reverse();
    const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
    const sc = mat.userData.s || 1, pp = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / sc, pp.getZ(i) / sc); g.translate(0, y, 0); K.nc(() => K.add(g, mat, null, c));
  };
  // atlas quad in a frame
  H.q = (a, cell, w, h, lx, y, lz, o = {}) => K.quad(o.lit ? HL : HM, w, h, lx, y, lz, Object.assign({ P: a.Pm, uv: U[cell] }, o));
  // horizontal (or tilted) atlas sheet: w along local x, d along local z
  H.sheet = (a, cell, w, d, lx, y, lz, o = {}) => K.quad(HM, w, d, lx, y, lz, Object.assign({ P: a.Pm, uv: U[cell], rx: -PI / 2 + (o.tilt || 0) }, o));

  /* ---------- runs ---------- */
  const run = H.run = (p, q, step, fn, solid = true) => {
    const Lr = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(Lr / step)), ry = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fn(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Lr / n, ry); }
    if (solid) col((p.x + q.x) / 2, (p.z + q.z) / 2, 0.3, Lr, ry); return { ry, Lr };
  };
  H.post = (p, h, c, w = 0.3, y = 0) => { K.wall(M.plaster, w, h, w, p.x, y, p.z, { c, g: 0.2 }); K.box(M.plaster, w + 0.08, 0.06, w + 0.08, p.x, y + h, p.z, { c }); };
  // atlas panels along a line (tile = panel length), optional thickness slab behind
  H.strip = (p, q, cell, h, o = {}) => run(p, q, o.tile || 2.4, (x, z, len, ry) => {
    K.quad(o.lit ? HL : HM, len, h, x, (o.y || 0) + h / 2, z, { ry: ry - PI / 2, uv: o.cut ? CUT[cell] : U[cell], c: o.c });
    if (o.cap != null) K.box(M.plaster, 0.2, 0.07, len, x, (o.y || 0) + h, z, { ry, c: o.cap });
  }, o.solid !== false);
  H.rail = (p, q, h, c, cell = 'rail', y0 = 0, solid = true) => run(p, q, cell === 'chain' ? 1.7 : 2.2, (x, z, len, ry) => K.quad(M.cut, len, h, x, y0 + h / 2, z, { ry: ry - PI / 2, uv: CUT[cell], c }), solid);
  H.wall = (p, q, h, c, mat = M.plaster, t = 0.18) => run(p, q, 100, (x, z, len, ry) => K.wall(mat, t, h, len, x, 0, z, { ry, c, g: 0.4 }));
  H.pts = (pts, fn) => { for (let i = 0; i < pts.length - 1; i++) fn({ x: pts[i][0], z: pts[i][1] }, { x: pts[i + 1][0], z: pts[i + 1][1] }, i); };

  /* ---------- structures ---------- */
  // open hall: columns on the perimeter, corrugated gable. o.gf = gable end faces local +z
  H.hall = (a, w, d, h, o = {}) => {
    const nx = o.nx || 4, nz = o.nz || 3, ps = o.ps || 0.28, pc = o.pc == null ? 0xf0eee8 : o.pc, pm = o.steel ? M.metal : M.plaster;
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { if (!o.inner && i && i < nx && k && k < nz) continue; K.box(pm, ps, h, ps, -w / 2 + ps / 2 + i * (w - ps) / nx, 0, -d / 2 + ps / 2 + k * (d - ps) / nz, { P: a.Pm, c: pc }); }
    const rc = o.rc == null ? 0x8a8278 : o.rc, rh = o.rh || 1.6, ov = o.ov == null ? 0.9 : o.ov;
    if (o.gf) B.gable(M4(0, h, 0, PI / 2, a.Pm), d, w, rh, ov, M.corr, rc, o.end === false ? null : M.plaster, o.gc == null ? 0xeceae4 : o.gc, { barge: o.barge });
    else B.gable(M4(0, h, 0, 0, a.Pm), w, d, rh, ov, M.corr, rc, o.end === false ? null : M.plaster, o.gc == null ? 0xeceae4 : o.gc, { barge: o.barge });
    K.box(M.paint, w - 0.1, 0.16, 0.1, 0, h - 0.16, d / 2 - ps / 2, { P: a.Pm, c: pc }); K.box(M.paint, w - 0.1, 0.16, 0.1, 0, h - 0.16, -d / 2 + ps / 2, { P: a.Pm, c: pc });
    if (o.floor !== false) H.slab(a, M.conc, w + 0.6, d + 0.6, 0, 0, o.fc == null ? 0xcdc8bc : o.fc, 0.03);
    if (o.low) for (const s of [-1, 1]) K.wall(M.plaster, 0.14, o.low, d - 0.4, s * (w / 2 - 0.07), 0, 0, { P: a.Pm, c: 0xeceae4, g: 0.3 });
  };
  // market stall shell: steel posts, slightly pitched tin roof, optional fascia band / back wall / side screens
  H.stall = (a, w, d, h, o = {}) => {
    const pc = o.pc == null ? 0x8a8c8e : o.pc, n = Math.max(1, Math.round(w / 3.4));
    K.nc(() => { for (let i = 0; i <= n; i++) for (const sz of [-1, 1]) K.box(M.metal, 0.07, h, 0.07, -w / 2 + 0.05 + i * (w - 0.1) / n, 0, sz * (d / 2 - 0.05), { P: a.Pm, c: pc }); });
    K.add(B.roofUV(new THREE.BoxGeometry(w + 0.5, 0.05, d + (o.ov == null ? 1.0 : o.ov)), M.corr), M.corr, M4(0, h + 0.12, 0.2, 0, a.Pm, o.tilt == null ? 0.07 : o.tilt), o.rc == null ? 0xa39a8c : o.rc);
    if (o.fascia != null) K.box(M.paint, w + 0.3, o.fh || 0.5, 0.06, 0, h - 0.1, d / 2 + 0.3, { P: a.Pm, c: o.fascia });
    if (o.back != null) K.box(M.plaster, w, h, 0.1, 0, 0, -d / 2 + 0.05, { P: a.Pm, c: o.back });
    if (o.side) for (const s of [-1, 1]) K.quad(HM, d - 0.2, h - 0.2, s * (w / 2 - 0.02), (h - 0.2) / 2, 0, { P: a.Pm, ry: s * PI / 2, uv: U[o.side], c: o.sc });
    if (o.floor !== false) H.slab(a, M.conc, w + 0.4, d + 0.4, 0, 0, 0xcfcabd, 0.03);
    if (o.col !== false) { const p = L(a, 0, -d / 4); col(p.x, p.z, w, d / 2, a.face); }
  };
  H.awn = (a, lx, w, y, lz, dep, drop, c) => K.nc(() => B.awning(M4(lx, y, lz, 0, a.Pm), w, dep, drop, M.fabric, c, { brackets: false }));
  // pop-up gazebo tent
  H.gazebo = (p, ry, c, s = 3, h = 2.1) => K.nc(() => {
    const Pm = M4(p.x, 0, p.z, ry); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.metal, 0.04, h, 0.04, sx * s / 2, 0, sz * s / 2, { P: Pm, c: 0xd8dadc });
    K.add(new THREE.ConeGeometry(s * 0.74, 0.95, 4, 1, true).rotateY(PI / 4).translate(0, h + 0.47, 0), M.fabric, Pm, c);
    for (let i = 0; i < 4; i++) K.box(M.fabric, i % 2 ? 0.02 : s + 0.04, 0.24, i % 2 ? s + 0.04 : 0.02, i === 1 ? s / 2 : i === 3 ? -s / 2 : 0, h - 0.22, i === 0 ? s / 2 : i === 2 ? -s / 2 : 0, { P: Pm, c });
  });
  // tall slim street lamp with an LED head reaching over the road (dx,dz = unit direction of the arm)
  H.lamp = (p, dx, dz, h = 9) => {
    K.cyl(M.metal, 0.06, 0.1, h, p.x, 0, p.z, { n: 6, c: 0xb4b8ba }); K.rod(M.metal, V(p.x, h - 0.05, p.z), V(p.x + dx * 1.8, h + 0.35, p.z + dz * 1.8), 0.04, { n: 5, c: 0xb4b8ba });
    const hx = p.x + dx * 2.1, hz = p.z + dz * 2.1, ry = Math.atan2(dx, dz); K.box(M.paint, 0.3, 0.09, 0.7, hx, h + 0.32, hz, { ry, c: 0x6a6e72 }); P.lampBox('white', 0.24, 0.04, 0.6, hx, h + 0.3, hz, { ry });
    P.pool(p.x + dx * 4, p.z + dz * 4, 9, 0xe8f0ff, 0.5); P.halo(hx, h + 0.3, hz, 0.8, 0xe8f0ff, 0.9); W.spots.push({ x: p.x + dx * 4, y: 6.5, z: p.z + dz * 4, c: 0xdfe8ff, i: 24, d: 26 }); col(p.x, p.z, 0.3, 0.3, 0);
  };
  // utility cabinet on a plinth with hazard stripes
  H.cabinet = (a) => K.nc(() => { K.box(M.conc, 1.5, 0.14, 1.1, 0, 0, 0, { P: a.Pm, c: 0xc9c5ba }); K.box(M.paint, 0.9, 1.75, 0.5, 0, 0.14, 0, { P: a.Pm, c: 0xd6d6d0, r: 0.03 }); H.q(a, 'cabinet', 0.86, 1.72, 0, 1.0, 0.26); H.q(a, 'cabinet', 0.86, 1.72, 0, 1.0, -0.26, { ry: PI }); col(a.x, a.z, 1, 0.6, a.face); });
  // sign board on two posts (both faces)
  H.board = (a, cell, w, h, y, o = {}) => K.nc(() => {
    for (const s of [-1, 1]) K.box(M.metal, 0.07, y + h / 2, 0.07, s * (w / 2 - (o.inset || 0)), 0, 0, { P: a.Pm, c: o.pc == null ? 0x9a9ea0 : o.pc });
    K.box(M.paint, w + 0.06, h + 0.06, 0.04, 0, y - h / 2 - 0.03, 0, { P: a.Pm, c: o.bc == null ? 0x4a4a4a : o.bc }); H.q(a, cell, w, h, 0, y, 0.03, { lit: o.lit }); if (o.back !== false) H.q(a, cell, w, h, 0, y, -0.03, { ry: PI, lit: o.lit });
  });
  H.light = (p, y, c, i, d, pri) => W.spots.push({ x: p.x, y, z: p.z, c, i, d, pri });
  H.rollerQuad = (a, w, h, lx, y, lz, ry, c) => K.quad(M.fac, w, h, lx, y, lz, { P: a.Pm, ry, uv: FA.roller, c });
  return H;
}
