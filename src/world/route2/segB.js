// Route 2, segment B: Mahawong Rd from x -200 west to the Ropmueang junction, and Montien Rd down to
// Local Bean x น.น่าน. Surveyed from Street View (Apr 2024) + satellite: see nan/survey/route2/segB.md.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeTex } from './segB_tex.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(W) {
  const { K, M, CUT, FA, B, P, col, rnd, pick, R } = W;
  const { MW, MT, RM } = W.roads;
  const { BM, BL, GL, U } = makeTex(W);

  /* ---------- frames ---------- */
  // Mahawong: rx = x on the centreline, dist from the centreline, side +1 = south, -1 = north
  const mwAt = (rx, dist, side) => { const a = W.mw(rx, side * dist); a.face = Math.atan2(-side * a.nx, -side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  // Montien: z on the centreline, side +1 = west, -1 = east
  const mtS = (z) => { let lo = 0, hi = MT.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (MT.at(m).z < z) lo = m; else hi = m; } return lo; };
  const mtAt = (z, dist, side) => { const a = MT.at(mtS(z), side * dist); a.face = Math.atan2(-side * a.nx, -side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  const frame = (x, z, ry) => ({ x, z, face: ry, Pm: M4(x, 0, z, ry) });
  const L = (a, lx, lz, y = 0) => V(lx, y, lz).applyMatrix4(a.Pm);
  const slab = (a, mat, w, d, lx, lz, c, y = 0.02) => K.nc(() => K.box(mat, w, 0.03, d, lx, y, lz, { P: a.Pm, c }));
  const poly = (mat, pts, y, c) => {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * -q.z - q.x * -p.z; } if (ar < 0) pts = pts.slice().reverse();
    const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
    const sc = mat.userData.s || 1, pp = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / sc, pp.getZ(i) / sc); g.translate(0, y, 0); K.nc(() => K.add(g, mat, null, c));
  };
  // thin shadow lines of horizontal weatherboarding around a storey
  const clap = (a, w, d, y0, h, c) => K.nc(() => { for (let y = y0 + 0.28; y < y0 + h - 0.05; y += 0.28) K.box(M.paint, w + 0.035, 0.03, d + 0.035, 0, y, 0, { P: a.Pm, c }); });
  const freeBox = (a, w, d) => W.free({ x: a.x, z: a.z, hw: w / 2, hd: d / 2, ry: a.face }, 0.2, 0);

  /* ---------- fences and walls (world-space runs) ---------- */
  const run = (p, q, step, fn, solid = true) => {
    const Lr = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(Lr / step)), ry = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fn(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Lr / n, ry); }
    if (solid) col((p.x + q.x) / 2, (p.z + q.z) / 2, 0.3, Lr, ry); return { ry, Lr };
  };
  const post = (p, h, c, w = 0.3) => { K.wall(M.plaster, w, h, w, p.x, 0, p.z, { c, g: 0.2 }); K.box(M.plaster, w + 0.08, 0.06, w + 0.08, p.x, h, p.z, { c }); };
  // breeze-block fence: plinth + pierced panels + cap, posts at the ends
  function ventWall(p, q, o = {}) {
    const h = o.h || 1.35, base = o.base == null ? 0.3 : o.base, cell = o.cell || 'ventSq', c = o.c == null ? 0xf2efe6 : o.c, pc = o.pc == null ? c : o.pc;
    run(p, q, o.step || 1.5, (x, z, len, ry) => {
      K.box(M.plaster, 0.16, base, len, x, 0, z, { ry, c: o.bc == null ? c : o.bc });
      K.quad(BM, len, h - base - 0.08, x, base + (h - base - 0.08) / 2, z, { ry: ry - PI / 2, uv: U[cell], c: o.tint == null ? c : o.tint });
      K.box(M.plaster, 0.2, 0.08, len, x, h - 0.08, z, { ry, c: pc });
    });
    post(p, h + 0.15, pc); post(q, h + 0.15, pc);
    if (o.mid) { const n = Math.round(Math.hypot(q.x - p.x, q.z - p.z) / o.mid); for (let i = 1; i < n; i++) post({ x: p.x + (q.x - p.x) * i / n, z: p.z + (q.z - p.z) * i / n }, h + 0.1, pc, 0.24); }
  }
  const blockWall = (p, q, h, c, mat = M.plaster) => run(p, q, 100, (x, z, len, ry) => K.wall(mat, 0.18, h, len, x, 0, z, { ry, c, g: 0.45 }));
  // see-through railing from the cut-out atlas
  const rail = (p, q, h, c, cell = 'rail', y0 = 0, solid = true) => run(p, q, cell === 'chain' ? 1.7 : 2.2, (x, z, len, ry) => K.quad(M.cut, len, h, x, y0 + h / 2, z, { ry: ry - PI / 2, uv: CUT[cell], c }), solid);
  const quadAt = (mat, uv, w, h, p, y, ry, c) => K.quad(mat, w, h, p.x, y, p.z, { ry, uv, c });

  /* ---------- small props ---------- */
  function truck(x, z, ry, c = 0xf4f4f0) {
    const Pm = M4(x, 0, z, ry);
    K.box(M.paint, 2.1, 1.9, 1.7, 0, 0.75, 2.55, { P: Pm, c, r: 0.16 }); K.box(M.glass, 1.92, 0.75, 0.05, 0, 1.75, 3.42, { P: Pm });
    K.box(M.metal, 2.0, 0.28, 5.8, 0, 0.62, -0.5, { P: Pm, c: 0x3a3c40 }); K.box(M.paint, 2.2, 0.55, 4.2, 0, 0.9, -1.4, { P: Pm, c: 0xd8dade });
    for (const sx of [-1, 1]) for (const wz of [2.5, -2.1]) { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10); g.rotateZ(PI / 2); K.add(g, M.paint, M4(sx * 0.9, 0.42, wz, 0, Pm), 0x151515); }
    col(x, z, 2.3, 6.6, ry);
  }
  function flag(p, c = 0xd2202c) { K.nc(() => { K.cyl(M.metal, 0.02, 0.02, 2.4, p.x, 0, p.z, { n: 5, c: 0xc8ccd0 }); K.quad(M.fabric, 0.7, 0.5, p.x + 0.3, 2.1, p.z, { ry: R() * 3, c: 0xf6f4ee }); K.quad(M.fabric, 0.7, 0.22, p.x + 0.3, 2.0, p.z + 0.01, { ry: R() * 3, c }); }); }
  const cone = (p) => K.nc(() => { K.box(M.paint, 0.34, 0.03, 0.34, p.x, 0, p.z, { c: 0x1c1c1c }); K.cone(M.paint, 0.13, 0.6, p.x, 0.03, p.z, { n: 7, c: 0xf06a1e }); });
  const hedge = (a, len, lx, lz, h = 0.7, w = 0.9, c = 0x86b04a) => K.nc(() => K.box(M.leaf, len, h, w, lx, 0, lz, { P: a.Pm, c, r: 0.22 }));
  const lightSpot = (p, y, c, i, d, pri) => W.spots.push({ x: p.x, y, z: p.z, c, i, d, pri });

  /* =====================================================================
     MAHAWONG — NORTH SIDE (east to west)
     ===================================================================== */
  // --- white 3-storey shop with orange columns, balustraded balcony and a steel roof canopy
  {
    const a = mwAt(-202, 9.2 + 6, -1);
    if (freeBox(a, 14, 12)) {
      const h = B.house({ x: a.x, z: a.z, ry: a.face, w: 14, d: 12, fl: 2, gh: 3.6, fh: 3.3, c: 0xf6f4ee, front: { g: ['shopOpen', 'shopOpen', 'shopOpen', 'shopOpen'], u: ['glass', 'door', 'glass', 'glassLit'] }, roof: { k: 'flat', ph: 0.9 }, hood: true });
      for (let i = 0; i <= 4; i++) K.box(M.paint, 0.46, 3.35, 0.46, -6.8 + i * 3.4, 0, 6.05, { P: a.Pm, c: 0xe0652a, r: 0.04 });
      K.box(M.conc, 14.2, 0.12, 1.3, 0, 3.55, 6.65, { P: a.Pm, c: 0xe8e6de });
      for (let i = 0; i < 5; i++) K.quad(BM, 2.8, 0.9, -5.6 + i * 2.8, 4.15, 7.28, { P: a.Pm, uv: U.balus });
      for (let i = 0; i < 6; i++) K.quad(BM, 2.4, 0.45, -6 + i * 2.4, 3.3, 7.6, { P: a.Pm, uv: U.awnStripe, rx: 0.5 });
      for (let i = 0; i < 4; i++) K.quad(BM, 3.3, 0.8, -5.1 + i * 3.4, 2.95, 7.7, { P: a.Pm, uv: [U.banner[0] + (U.banner[2] - U.banner[0]) * (i % 2) * 0.5, U.banner[1], U.banner[0] + (U.banner[2] - U.banner[0]) * ((i % 2) * 0.5 + 0.5), U.banner[3]] });
      // set-back top room + dark steel canopy over the roof terrace
      K.wall(M.plaster, 13.6, 2.9, 6, 0, 6.9, -2.6, { P: a.Pm, c: 0xf2f0ea, g: 0.15 }); B.row(M4(0, 0, -2.6, 0, a.Pm), 13.6, 3, 6.9, ['glass', 'glass', 'door', 'glass', 'glass'], 2.9, {});
      for (const sx of [-6.8, 0, 6.8]) K.box(M.metal, 0.08, 3.6, 0.08, sx, 6.9, 5.6, { P: a.Pm, c: 0x6a6660 });
      K.add(B.roofUV(new THREE.BoxGeometry(14.8, 0.06, 12.6), M.corr), M.corr, M4(0, 10.5, 0, 0, a.Pm, 0.05), 0x6a645c);
      lightSpot(L(a, 0, 8), 2.6, 0xffe0b0, 16, 15);
    }
    // red sliding gate between the shop and the shophouse row
    const g = mwAt(-210.3, 9.6, -1); K.box(M.paint, 2.7, 1.7, 0.06, 0, 0.08, 0, { P: g.Pm, c: 0xb2503e }); for (let i = 0; i < 6; i++) K.box(M.paint, 0.05, 1.7, 0.09, -1.3 + i * 0.52, 0.08, 0, { P: g.Pm, c: 0x8a3a2c }); col(g.x, g.z, 2.7, 0.3, g.face);
  }
  // --- seven-bay, four-storey shophouse row: cream render, brick-red pilasters, balustraded balconies
  {
    const n = 7, w = 27, d = 14, bw = w / n, a = mwAt(-225.3, 9.3 + d / 2, -1), fz = d / 2, CR = 0xe9dcc0;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 4, gh: 3.6, fh: 3.0, c: CR, front: { g: Array(n).fill('foldGate'), u: Array(n).fill(null) }, roof: { k: 'flat', ph: 0.7 }, band: false });
    K.box(M.conc, w + 0.3, 0.16, 1.5, 0, 3.5, fz + 0.75, { P: a.Pm, c: 0xcfc6b0 });
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + bw * (i + 0.5);
      K.quad(BM, 2.5, 1.05, cx, 5.2, fz + 0.03, { P: a.Pm, uv: U.shopVent });
      for (const y0 of [6.6, 9.6]) { B.opening(a.Pm, i % 3 === 1 ? 'glassLit' : 'glass', cx, y0 + 0.1, fz, bw, 3.0, { ww: 2.4, wh: 1.5, streak: false }); K.quad(BM, bw - 0.6, 0.9, cx, y0 + 0.5, fz + 1.02, { P: a.Pm, uv: U.balus }); }
      if (i % 2 === 0) K.box(M.paint, 1.1, 0.3, 0.06, cx, 3.05, fz + 0.06, { P: a.Pm, c: 0xb8322a });
    }
    for (const y0 of [6.6, 9.6]) K.box(M.conc, w + 0.2, 0.12, 1.1, 0, y0 - 0.06, fz + 0.52, { P: a.Pm, c: 0xd8cfba });
    for (let i = 0; i <= n; i++) { K.box(M.brick, 0.56, 9.5, 0.5, -w / 2 + bw * i, 3.66, fz + 0.85, { P: a.Pm, c: 0xcdbcb2 }); K.box(M.plaster, 0.66, 0.5, 0.6, -w / 2 + bw * i, 13.1, fz + 0.85, { P: a.Pm, c: 0xd8cfba }); K.box(M.plaster, 0.5, 3.6, 0.36, -w / 2 + bw * i, 0, fz + 0.1, { P: a.Pm, c: 0xd9ceb4 }); }
    slab(a, M.conc, w + 1, 3.2, 0, fz + 1.7, 0xc9c3b6);
    const s = L(a, 6, fz + 1.2); P.scooter(s.x, s.z, a.face + 0.5);
  }
  // --- used-truck yard: tall grey canopy on white columns, hall behind, white railing on the pavement edge
  {
    const a = mwAt(-250.8, 8.2 + 9, -1), H = 6.2, GR = 0xb4b6b9;
    slab(a, M.conc, 23.4, 21, 0, 0.6, 0xcbc6ba);
    for (const sx of [-10.8, 0, 10.8]) for (const sz of [8.6, -8.6]) { K.box(M.plaster, 0.5, H, 0.5, sx, 0, sz, { P: a.Pm, c: 0xf0eee8, r: 0.05 }); const p = L(a, sx, sz); col(p.x, p.z, 0.6, 0.6, a.face); }
    K.add(B.roofUV(new THREE.BoxGeometry(22.8, 0.2, 18.8), M.corr), M.corr, M4(0, H + 0.1, 0, 0, a.Pm), 0x7c7e82);
    K.box(M.paint, 23, 1.35, 0.16, 0, H - 1.0, 9.4, { P: a.Pm, c: GR }); for (const sx of [-1, 1]) K.box(M.paint, 0.16, 1.35, 18.8, sx * 11.42, H - 1.0, 0, { P: a.Pm, c: GR });
    K.box(M.ceil, 22.4, 0.06, 18.4, 0, H - 0.05, 0, { P: a.Pm });
    // service hall behind (dark low-pitch roof)
    K.wall(M.plaster, 23, 7.6, 26, 0, 0, -22.2, { P: a.Pm, c: 0xa7a9ac, g: 0.2 }); B.gable(M4(0, 7.6, -22.2, 0, a.Pm), 23, 26, 1.3, 0.3, M.corr, 0x55585c, M.plaster, 0xa7a9ac);
    { const p = L(a, 0, -22.2); col(p.x, p.z, 23, 26, a.face); }
    B.row(a.Pm, 20, -9.15, 0, ['roller', null, 'roller', 'door'], 4, {});
    for (let i = 0; i < 4; i++) { const p = L(a, -8.2 + i * 3.1, -3.6); truck(p.x, p.z, a.face); }
    { const q = L(a, 7.6, 2.5); P.car(q.x, q.z, a.face + 0.5, 'sedan', 0xf2f2f0); const p = L(a, 4.4, -3.6); truck(p.x, p.z, a.face, 0xe8e8e4); }
    rail(mwAt(-246.4, 6.4, -1), mwAt(-262.3, 6.4, -1), 1.0, 0xf6f4ee); rail(mwAt(-246.4, 6.4, -1), mwAt(-246.4, 9.5, -1), 1.0, 0xf6f4ee);
    P.pool(a.x, a.z, 12, 0xe8f0ff, 0.5); lightSpot(a, 5.4, 0xeef2ff, 30, 26);
  }
  // --- car showroom (dealer name genericised, no brand marks): glass box + open hall under a louvred fascia
  {
    const RED = 0xd2202c, DG = 0x4a4c50;
    // the big shed behind everything
    const hb = mwAt(-287.5, 21 + 19, -1); K.wall(M.plaster, 51, 8.6, 38, 0, 0, 0, { P: hb.Pm, c: 0xb9bbbe, g: 0.15 }); B.gable(M4(0, 8.6, 0, 0, hb.Pm), 51, 38, 2.4, 0.3, M.corr, 0xd6d2c6, M.plaster, 0xb9bbbe); col(hb.x, hb.z, 51, 38, hb.face);
    // east: glazed showroom box under the grey name band and the red fascia
    const g = mwAt(-274.3, 11 + 5, -1), gw = 20.5, gd = 10;
    K.box(M.conc, gw, 0.3, gd, 0, 0, 0, { P: g.Pm, c: 0xeeece6 }); K.box(M.ceil, gw, 0.14, gd, 0, 5.2, 0, { P: g.Pm });
    K.box(GL, gw - 1.2, 4.9, 0.06, 0, 0.3, gd / 2 - 0.1, { P: g.Pm }); for (const sx of [-1, 1]) K.box(GL, 0.06, 4.9, gd - 0.6, sx * (gw / 2 - 0.1), 0.3, 0, { P: g.Pm }); K.wall(M.plaster, gw - 0.4, 4.9, 0.3, 0, 0.3, -gd / 2 + 0.2, { P: g.Pm, c: 0xe9e7e1, g: 0.05 }); for (const lx of [-6, 0, 6]) K.quad(M.fac, 4.2, 2.7, lx, 1.9, -gd / 2 + 0.38, { P: g.Pm, uv: FA.glassFront });
    for (let i = 0; i <= 4; i++) K.box(M.paint, i % 4 ? 0.1 : 0.7, 4.9, i % 4 ? 0.12 : 0.7, -gw / 2 + 0.35 + i * (gw - 0.7) / 4, 0.3, gd / 2 - 0.1 - (i % 4 ? 0 : 0.3), { P: g.Pm, c: i % 4 ? 0x2a2c30 : DG });
    K.box(M.paint, gw + 0.6, 1.0, gd + 0.4, 0, 5.3, 0, { P: g.Pm, c: 0x55575b }); K.box(M.paint, gw + 0.7, 1.7, gd + 0.5, 0, 6.3, 0, { P: g.Pm, c: RED, rz: 0.012 }); K.box(M.paint, gw + 0.8, 0.3, gd + 0.6, 0, 8.05, 0, { P: g.Pm, c: 0x3a3c40 });
    K.quad(BL, 7.6, 0.9, 3.4, 5.82, gd / 2 + 0.22, { P: g.Pm, uv: U.dealer });
    { const p = L(g, -3, 0.3); P.car(p.x, p.z, g.face + 1.1, 'pickup', 0x8a8e94); }
    col(g.x, g.z, gw, gd, g.face); P.pool(L(g, 0, 8).x, L(g, 0, 8).z, 11, 0xeef4ff, 0.7); lightSpot(L(g, 0, 6), 4, 0xf2f6ff, 46, 30, 1);
    // west: open hall, five dark columns, louvre fascia with the red lettering
    const o = mwAt(-298.2, 12 + 4.5, -1), ow = 27, od = 9;
    K.box(M.conc, ow - 2, 0.14, od - 2.4, 0, 0, -0.8, { P: o.Pm, c: 0xf2f0ea }); K.box(M.ceil, ow, 0.14, od, 0, 4.5, 0, { P: o.Pm });
    for (let i = 0; i < 5; i++) { const lx = -ow / 2 + 0.5 + i * (ow - 1) / 4; K.box(M.paint, 0.7, 4.5, 0.7, lx, 0, od / 2 - 0.4, { P: o.Pm, c: DG, r: 0.05 }); const p = L(o, lx, od / 2 - 0.4); col(p.x, p.z, 0.8, 0.8, o.face); }
    K.box(M.paint, ow + 0.4, 3.5, od + 0.3, 0, 4.72, 0, { P: o.Pm, c: 0x3b3d41 }); K.box(M.paint, ow + 0.5, 0.1, od + 0.4, 0, 4.62, 0, { P: o.Pm, c: RED });
    for (let i = 0; i < 12; i++) K.quad(BM, (ow + 0.4) / 12, 3.5, -(ow + 0.4) / 2 + (i + 0.5) * (ow + 0.4) / 12, 6.47, od / 2 + 0.17, { P: o.Pm, uv: U.louvre });
    K.quad(BL, 8.4, 2.1, 3, 6.5, od / 2 + 0.2, { P: o.Pm, uv: U.redName });
    for (let i = 0; i < 5; i++) K.quad(M.fac, 4.4, 2.75, -10.6 + i * 5.3, 1.6, -od / 2 + 0.3, { P: o.Pm, uv: FA.glassFront });
    K.wall(M.plaster, ow, 4.5, 0.3, 0, 0, -od / 2, { P: o.Pm, c: 0xe6e4de, g: 0.1 });
    { const cs = [['pickup', 0xb8bcc0, -6.5, 0.4], ['pickup', 0x2a2c30, 5, -0.3]]; for (const [k, c, lx, r] of cs) { const p = L(o, lx, -0.6); P.car(p.x, p.z, o.face + r, k, c); } }
    { const p = L(o, 0, -3); col(p.x, p.z, ow, 3, o.face); }
    P.pool(L(o, 0, 6).x, L(o, 0, 6).z, 13, 0xeef4ff, 0.7); lightSpot(L(o, 0, 4), 4, 0xf2f6ff, 46, 30, 1);
    // frontage: brown gravel strip, clipped hedge, banners on a low rail, flags
    const f = mwAt(-288, 8.9, -1); slab(f, M.ground, 49, 4.6, 0, 0, 0xc8b898, 0.03); hedge(f, 27, -9.6, -1.6); hedge(f, 9, 16, -1.6);
    for (let i = 0; i < 3; i++) { const q = L(f, 12.5 + i * 5.2, -2.25); K.quad(BM, 4.8, 0.95, q.x, 0.62, q.z, { ry: f.face, uv: U.carBanner }); }
    rail(L(f, 9.8, -2.3), L(f, 24.4, -2.3), 0.9, 0xd0d2d4, 'rail', 0, false);
    for (const lx of [-20, -13, -6, 1, 9, 17]) flag(L(f, lx, -1));
    // pylon: red + grey twin columns in a planter with palms, at the west driveway
    const y = mwAt(-316.5, 10.5, -1); K.wall(M.plaster, 6.5, 0.45, 4.5, 0, 0, 0, { P: y.Pm, c: 0x8a8c90, g: 0.2 });
    K.box(M.paint, 0.95, 13.2, 0.95, -0.75, 0.4, 0, { P: y.Pm, c: RED, r: 0.06 }); K.box(M.paint, 0.95, 13.2, 0.95, 0.75, 0.4, 0, { P: y.Pm, c: 0x5a5c60, r: 0.06 });
    K.box(M.paint, 2.9, 2.6, 0.9, 0, 13.4, 0, { P: y.Pm, c: RED, r: 0.1 }); for (const s of [-1, 1]) K.box(M.paint, 1.7, 1.5, 0.04, 0, 13.95, s * 0.47, { P: y.Pm, c: 0xf4f2ee });
    col(y.x, y.z, 6.5, 4.5, y.face); for (const lx of [-2.4, 2.5]) { const p = L(y, lx, 0.8); P.palm(p.x, p.z, 4.2, { nocol: true }); } { const p = L(y, 0, 1.6); P.bush(p.x, p.z, 1.6, 1.2, 'fern', 0xa8d070, 0.45); }
    K.box(M.paint, 0.8, 4.6, 0.5, 0, 0, 0, { P: mwAt(-311.8, 9.4, -1).Pm, c: RED, r: 0.05 });
    slab(mwAt(-315, 12, -1), M.conc, 7.5, 13, 0, 0, 0xc6c1b6, 0.018);
    // lawn towards the old city wall (the wall itself belongs to segment C)
    const lw = mwAt(-322.5, 15, -1); slab(lw, M.ground, 9, 17, 0, 0, 0xa8b070, 0.016); P.tree(L(lw, -1, -4).x, L(lw, -1, -4).z, 1.7, { kind: 'rain' });
  }

  /* =====================================================================
     MAHAWONG — SOUTH SIDE (east to west)
     ===================================================================== */
  // --- white 3-storey café building with the blue-balustered balcony (only if segment A left the plot free)
  {
    const a = mwAt(-197.6, 8.6 + 6, 1);
    if (freeBox(a, 9, 12)) {
      B.house({ x: a.x, z: a.z, ry: a.face, w: 9, d: 12, fl: 3, c: 0xf4f0e6, hood: true, front: { g: ['glassFront', 'shopOpen'], u: ['glass', 'door', 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0x5e4a42, h: 1.7, ov: 0.6 }, balc: 0x7f96c8 });
      for (let i = 0; i < 4; i++) K.quad(BM, 2.3, 0.5, -3.45 + i * 2.3, 3.0, 7.4, { P: a.Pm, uv: U.awnBrown, rx: 0.5 });
      const p = L(a, -5.2, 7.6); K.cyl(M.metal, 0.05, 0.05, 3.2, p.x, 0, p.z, { n: 6, c: 0x4a4a4a }); for (const s of [0, PI]) quadAt(BL, U.roundSign, 1.3, 1.3, p, 3.3, a.face + PI / 2 + s);
    }
    // low breeze-block wall and the timber pergola carport next door
    ventWall(mwAt(-203.2, 6.6, 1), mwAt(-208.2, 6.6, 1), { h: 1.5, c: 0xc9c0ae });
    const c = mwAt(-205.6, 13, 1); for (const sx of [-2.3, 2.3]) for (const sz of [-2.6, 2.6]) K.box(M.teak, 0.14, 2.5, 0.14, sx, 0, sz, { P: c.Pm, c: 0x6a4030 });
    for (let i = 0; i < 8; i++) K.box(M.teak, 5.2, 0.1, 0.16, 0, 2.5, -2.8 + i * 0.8, { P: c.Pm, c: 0x6a4030 }); P.car(c.x, c.z, c.face, 'sedan', 0xf2f2f0); slab(c, M.conc, 5.6, 13, 0, 0, 0xc9c3b6);
  }
  // --- cream boarded two-storey house, brown shutters
  {
    const a = mwAt(-212.4, 8.4 + 7, 1);
    B.house({ x: a.x, z: a.z, ry: a.face, w: 8.2, d: 14, fl: 2, gh: 3.0, fh: 2.9, c: 0xe6d6b6, c2: 0xf3e7c2, trim: 0x7a4a34, upWin: ['shutter', 'shutter', 'shutterOpen'], front: { g: ['roller', 'door'], u: ['shutter', 'shutter', 'shutter'] }, roof: { k: 'gableF', m: 'tile', c: 0x8a6a58, h: 1.9, ov: 0.8, barge: 0x7a5a48 } });
    clap(a, 8.2, 14, 3.0, 2.9, 0xcbbd94); slab(a, M.conc, 8.6, 2.6, 0, 8.2, 0xc9c3b6); const p = L(a, 2.6, 8); P.scooter(p.x, p.z, a.face + 2.4, 0xb02020);
  }
  // --- ณ น่าน: single-storey shop, cream Lanna gable with kalae, dark-red slatted fascia, grass forecourt
  {
    const a = mwAt(-221.6, 11.6 + 5, 1), RD = 0x8e3c36;
    B.house({ x: a.x, z: a.z, ry: a.face, w: 11, d: 10, fl: 1, gh: 3.3, c: 0xf0e9da, front: { g: ['shopOpen', 'shopOpen', 'shopOpen'] }, roof: { k: 'gableF', m: 'tile', c: 0x7c5c4a, h: 2.5, ov: 0.9, barge: 0x6a4030 } });
    B.awning(M4(0, 3.25, 5, 0, a.Pm), 11.8, 3.0, 0.55, M.tile, 0x7c5c4a, { posts: 3, postH: 3.25, pc: 0xe9a888 });
    for (let i = 0; i < 4; i++) K.box(M.teak, 11.8, 0.2, 0.07, 0, 2.2 + i * 0.27, 8.05, { P: a.Pm, c: RD, sw: true });
    K.quad(BL, 2.3, 0.86, 2.6, 2.7, 8.12, { P: a.Pm, uv: U.naNan });
    for (const s of [-1, 1]) K.box(M.teak, 0.07, 1.5, 0.1, s * 0.32, 5.6, 5.85, { P: a.Pm, c: 0x6a4030, rz: s * 0.5 });
    slab(a, M.ground, 6.4, 3.4, 2.4, 9.9, 0x6fae4a, 0.035); K.wall(M.teak, 4.6, 1.15, 0.2, -3.4, 0, 8.4, { P: a.Pm, c: 0x7a3a34, g: 0.2 });
    { const u = L(a, 3.6, 9.3); P.umbrella(u.x, u.z, 0xe2342e, 1.25); const t = L(a, 0.8, 9.6); P.table(t.x, t.z, a.face, 1.0, 0.6, 0xe8e4d8); const q0 = L(a, -5.4, 9.4), q1 = L(a, -1.6, 9.4); P.potRow(q0.x, q0.z, q1.x, q1.z, 6, 1.3); const c = L(a, 2.2, 10.6); K.box(M.paint, 0.6, 1.1, 0.06, c.x, 0, c.z, { ry: a.face + 0.2, c: 0x2a2a2a, rx: -0.2 }); }
    // black name board on its pole, west end of the frontage
    { const p = mwAt(-227.2, 7.6, 1); K.cyl(M.metal, 0.05, 0.05, 3.6, p.x, 0, p.z, { n: 6, c: 0x3a3a3a }); for (const s of [0, PI]) quadAt(BM, U.blackBoard, 2.1, 1.05, p, 3.0, p.face + PI / 2 + s); }
    P.pool(L(a, 0, 8).x, L(a, 0, 8).z, 7, 0xffb870, 0.7); lightSpot(L(a, 0, 7.5), 2.5, 0xffc880, 22, 16);
  }
  // --- driveway with the yellow sliding gate, metal shed and carport at the back
  {
    const a = mwAt(-230.6, 6.4, 1); slab(a, M.conc, 5.2, 26, 0, -12.6, 0xc9c3b6);
    for (const sx of [-2.6, 2.6]) post(L(a, sx, 0), 1.35, 0xf6f4ee, 0.5);
    K.quad(M.cut, 2.6, 1.5, 3.9, 0.85, -0.6, { P: a.Pm, ry: 0.5, uv: CUT.rail, c: 0xf2c21b }); K.quad(M.cut, 2.4, 1.5, -1.5, 0.85, -1.1, { P: a.Pm, ry: PI / 2, uv: CUT.rail, c: 0xf2c21b });
    K.wall(M.plaster, 0.18, 2.0, 9, 2.7, 0, -6, { P: a.Pm, c: 0x3fae5e, g: 0.3 });
    const s = mwAt(-230.2, 28 + 4, 1); B.house({ x: s.x, z: s.z, ry: s.face, w: 7.4, d: 8, fl: 1, gh: 3.4, wall: 'corr', c: 0xcdd0d3, front: { g: ['roller'] }, roof: { k: 'gableF', m: 'corr', c: 0xbfc3c7, h: 1.3, ov: 0.3 } });
    const c = mwAt(-233.4, 21, 1); K.add(B.roofUV(new THREE.BoxGeometry(4.4, 0.05, 7), M.corr), M.corr, M4(0, 2.5, 0, 0, c.Pm, 0, 0.07), 0xe6e8ea); for (const sz of [-3.3, 3.3]) K.box(M.metal, 0.06, 2.4, 0.06, 2.1, 0, sz, { P: c.Pm, c: 0x9a9c9e });
  }
  // --- แซ่บ: yellow single-storey shop, red-brown tiled roof, yellow columns
  {
    const a = mwAt(-237.9, 9.6 + 6, 1), YL = 0xf2c62e;
    B.house({ x: a.x, z: a.z, ry: a.face, w: 8.6, d: 12, fl: 1, gh: 3.2, c: YL, front: { g: ['shopOpen', 'shopOpen'] }, roof: { k: 'gable', m: 'tile', c: 0x8c4c3e, h: 2.1, ov: 0.7, barge: 0xf2f0ea } });
    B.awning(M4(0, 3.2, 6, 0, a.Pm), 9, 2.2, 0.5, M.tile, 0x8c4c3e, { posts: 2, postH: 3.2, pc: YL }); for (const sx of [-4.2, 0, 4.2]) K.box(M.paint, 0.42, 2.7, 0.42, sx, 0, 8.05, { P: a.Pm, c: YL, r: 0.04 });
    { const p = L(a, 2.2, 9.6); for (const s of [-1, 1]) K.box(M.metal, 0.04, 1.9, 0.04, p.x + s * 0.4, 0, p.z, { c: 0xc8ccd0, rx: s * 0.12 }); quadAt(BM, U.saep, 1.5, 0.64, p, 1.45, a.face); quadAt(BM, U.saep, 1.5, 0.64, { x: p.x + 0.01, z: p.z + 0.01 }, 1.45, a.face + PI); }
    { const t = L(a, -1.5, 8.9); P.table(t.x, t.z, a.face, 1.4, 0.7); P.stool(L(a, -2, 9.6).x, L(a, -2, 9.6).z); P.stool(L(a, -1, 9.6).x, L(a, -1, 9.6).z, 0x2a62b8); const j = L(a, -3.6, 7.2); P.crates(j.x, j.z, 3); const q0 = L(a, 3.3, 7), q1 = L(a, 4, 9); P.potRow(q0.x, q0.z, q1.x, q1.z, 3, 1.4); }
    K.wall(M.plaster, 0.9, 1.3, 0.3, -4.4, 0, 9.4, { P: a.Pm, c: 0xf6f4ee });
    P.pool(L(a, 0, 8).x, L(a, 0, 8).z, 6, 0xffb870, 0.6); lightSpot(L(a, 0, 7.5), 2.5, 0xffd9a0, 18, 15);
  }
  // --- concrete side lane, then the overgrown lot behind the old block wall ("SNEK" graffiti) and steel fence
  {
    const ln = mwAt(-244.6, 6.2 + 16, 1); slab(ln, M.conc, 2.7, 32, 0, 0, 0xbdb8ac, 0.03);
    const w0 = mwAt(-246.3, 6.5, 1), w1 = mwAt(-268.4, 6.5, 1), w2 = mwAt(-279.6, 6.5, 1), wl = mwAt(-246.3, 38, 1);
    blockWall(w0, w1, 2.0, 0x9a968c, M.conc); blockWall(w0, wl, 1.8, 0x9a968c, M.conc);
    { const p = mwAt(-249.4, 6.38, 1); quadAt(BM, U.graffiti, 5.4, 1.7, p, 0.95, p.face); }
    rail(w1, w2, 1.5, 0x5a5650, 'chain');
    P.grassLine(w0.x, w0.z - 0.25, w1.x, w1.z - 0.25, 14, 0.45);
    for (let i = 0; i < 46; i++) {
      const rx = rnd(-280, -249), dd = rnd(8.5, 44), p = mwAt(rx, dd, 1); if (MT.near(p.x, p.z).d < 4.6) continue;
      const k = R(); if (k < 0.3) P.banana(p.x, p.z, rnd(1, 1.5)); else if (k < 0.42) P.palm(p.x, p.z, rnd(7, 11), { nocol: true }); else if (k < 0.75) P.tree(p.x, p.z, rnd(0.9, 1.5), { nocol: true, far: dd > 26, kind: R() < 0.3 ? 'rain' : 'mango' }); else P.bush(p.x, p.z, rnd(2, 3.6), rnd(1.6, 2.6), pick(['bush', 'bush', 'fern']), pick([0xa8cc68, 0x98bc58, 0xb8d880]));
    }
    for (let i = 0; i < 16; i++) { const p = mtAt(rnd(-477, -443), rnd(3.6, 5.5), -1); P.bush(p.x, p.z, rnd(1.8, 3), rnd(1.2, 2.2), pick(['bush', 'fern', 'grass']), pick([0xa8cc68, 0x98bc58, 0xc0d880])); }
    poly(M.ground, [mwAt(-246.5, 6.7, 1), mwAt(-279.4, 6.7, 1), mtAt(-478, 3.3, -1), mtAt(-466, 3.3, -1), mtAt(-454, 3.3, -1), mtAt(-441.5, 3.3, -1), mwAt(-262, 47, 1), mwAt(-246.5, 40, 1)], 0.012, 0x8fa860); { const c = mwAt(-262, 25, 1); col(c.x, c.z, 24, 30, c.face); }
  }
  // --- pet-food / general shop on the Montien corner: tin awning to Mahawong, banners on the Montien wall
  {
    const f0 = mwAt(-296, 10, 1), a = frame(-296.1, -476.8, f0.face), w = 13, d = 13;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.0, c: 0xe6e0d2, front: { g: ['roller', 'shopOpen', 'shopOpen'] }, roof: { k: 'gableF', m: 'corr', c: 0xc6c6be, h: 2.3, ov: 0.8, barge: 0xd8d2c0 } });
    K.box(M.corr, 0.08, 1.0, d, -w / 2 - 0.05, 2.0, 0, { P: a.Pm, c: 0x5f9a78 }); K.box(M.teak, 0.06, 1.3, d, -w / 2 - 0.05, 3.0, 0, { P: a.Pm, c: 0xb9ad98 });
    B.awning(M4(0, 3.0, d / 2, 0, a.Pm), w + 0.6, 4.6, 0.7, M.corr, 0xb6b2a8, { posts: 3, postH: 3.0 });
    slab(a, M.conc, w + 1.6, 7.6, -0.3, d / 2 + 3.8, 0xd2cdc2);
    // Montien-side wall (local -x faces east here) with the pet-food banners and the painted mural
    { const p = L(a, -w / 2 - 0.12, 1.2), q = L(a, -w / 2 - 0.12, -4.2); quadAt(BM, U.petBanner, 5.2, 1.3, p, 1.55, a.face - PI / 2); quadAt(BM, [U.petBanner[0] + (U.petBanner[2] - U.petBanner[0]) * 0.58, U.petBanner[1], U.petBanner[2], U.petBanner[3]], 2.6, 1.5, q, 1.5, a.face - PI / 2); }
    { const p0 = L(a, -w / 2 - 0.9, d / 2 + 6.5), p1 = L(a, -w / 2 - 0.9, d / 2 + 0.4); blockWall(L(a, -w / 2 - 0.9, d / 2 + 5.4), p1, 1.25, 0xc9c3b4); const m = L(a, -w / 2 - 1.02, d / 2 + 2.9); quadAt(BM, U.mural, 5.4, 1.0, m, 0.68, a.face - PI / 2); }
    { const g0 = L(a, -3.5, d / 2 + 3); P.crates(g0.x, g0.z, 4); P.gasBottles(L(a, -1.8, d / 2 + 3.6).x, L(a, -1.8, d / 2 + 3.6).z, 3); P.barrel(L(a, 0.6, d / 2 + 3.9).x, L(a, 0.6, d / 2 + 3.9).z, 0xf2c14e); const t = L(a, 3, d / 2 + 2.6); P.table(t.x, t.z, a.face, 1.6, 0.8); for (let i = 0; i < 5; i++) K.sph(M.paint, 0.16, t.x + rnd(-0.6, 0.6), 0.9, t.z + rnd(-0.3, 0.3), { n: 7, m: 5, c: pick([0xf2c21b, 0xe85a3a, 0x3a8ad8]) }); }
    // tall open tin shed behind it on Montien
    const s = frame(-297, -467.2, a.face); for (const sx of [-4, 4]) for (const sz of [-1.6, 1.6]) K.box(M.metal, 0.08, 4.6, 0.08, sx, 0, sz, { P: s.Pm, c: 0x8a8c8e }); K.add(B.roofUV(new THREE.BoxGeometry(9, 0.05, 4.4), M.corr), M.corr, M4(0, 4.7, 0, 0, s.Pm, 0.1), 0xa8a49a);
    lightSpot(L(a, 0, d / 2 + 2.5), 2.5, 0xffe0b0, 18, 16);
  }
  // --- mint-green modernist shophouse (3 storeys, concrete canopies and fins, patterned-glass window band)
  {
    const a = mwAt(-302, 12.6 + 8.5, 1), w = 8.6, d = 17, fz = d / 2, MG = 0xc2e8d8;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 3, gh: 3.8, fh: 3.1, c: MG, front: { g: ['foldGate', 'shopOpen'], u: [null, null] }, roof: { k: 'flat', ph: 1.3 } });
    for (const y of [3.75, 4.75]) K.box(M.conc, w + 1.2, 0.14, 1.6, 0, y, fz + 0.8, { P: a.Pm, c: 0xdce8e0 }); K.box(M.conc, w + 1.4, 0.14, 1.3, 0, 9.3, fz + 0.65, { P: a.Pm, c: 0xdce8e0 });
    for (const sx of [-1, 1]) K.box(M.plaster, 0.22, 5.6, 1.3, sx * (w / 2 + 0.5), 3.8, fz + 0.65, { P: a.Pm, c: MG }); K.box(M.paint, w - 0.6, 0.55, 0.05, 0, 4.05, fz + 0.03, { P: a.Pm, c: 0x4a4640 });
    for (const sx of [-1, 1]) K.quad(BM, 3.6, 1.35, sx * 2.0, 7.9, fz + 0.03, { P: a.Pm, uv: U.glassGrid, c: 0xdfe8ec });
    slab(a, M.conc, w + 1, 6.4, 0, fz + 3.2, 0x9a968e); const p = L(a, -1.8, fz + 2.6); P.car(p.x, p.z, a.face + PI / 2, 'pickup', 0xb8bcc0);
    const g = mwAt(-307.6, 15.6, 1); K.add(B.roofUV(new THREE.BoxGeometry(2.6, 2.2, 0.05), M.corr), M.corr, M4(0, 1.1, 0, 0, g.Pm), 0xc0c4c8); col(g.x, g.z, 2.6, 0.3, g.face);
  }
  // --- junction corner: white 3-storey block facing Ropmueang with the single-storey glazed café wrapping the corner
  {
    const ry = Math.atan2(-0.775, -0.632), a = frame(-328.5, -481, ry);
    B.house({ x: a.x, z: a.z, ry, w: 13, d: 12, fl: 3, c: 0xf6f4ee, hood: true, front: { g: ['glassFront', 'door', 'glass'], u: ['glass', 'glassLit', 'glass'] }, roof: { k: 'flat' } });
    const e = mwAt(-313, 7.1 + 3.3, 1), ew = 11.4, ed = 6.6;
    {
      K.box(M.paint, ew + 0.5, 0.45, ed + 0.5, 0, 0, 0, { P: e.Pm, c: 0x3a5a94, r: 0.12 }); K.wall(M.plaster, ew, 3.0, ed, 0, 0.45, 0, { P: e.Pm, c: 0xf6f4ee, g: 0.1 });
      K.add(B.roofUV(new THREE.BoxGeometry(ew + 1.2, 0.1, ed + 1.6), M.corr), M.corr, M4(0, 3.6, 0.3, 0, e.Pm, 0.05), 0xd6d6d2);
      K.quad(BL, 5.2, 2.3, 3.0, 1.9, ed / 2 + 0.03, { P: e.Pm, uv: U.glassGrid }); K.quad(BM, 5.4, 2.6, -2.9, 1.8, ed / 2 + 0.03, { P: e.Pm, uv: U.brickWin });
      K.quad(BL, 5.6, 2.3, ew / 2 + 0.03, 1.9, 0, { P: e.Pm, ry: PI / 2, uv: U.glassGrid });
      K.box(M.conc, 6, 0.3, 2.2, -2.9, 0, ed / 2 + 1.1, { P: e.Pm, c: 0xd9c7a8 }); K.box(M.conc, 6.6, 0.15, 2.8, -2.9, 0, ed / 2 + 1.4, { P: e.Pm, c: 0xd9c7a8 });
      for (let i = 0; i < 4; i++) { const p = L(e, 1.2 + i * 1.3, ed / 2 + 0.9); K.nc(() => { K.cyl(M.paint, 0.09, 0.09, 0.75, p.x, 0, p.z, { n: 7, c: 0xf2f0ea }); K.cyl(M.paint, 0.095, 0.095, 0.25, p.x, 0.5, p.z, { n: 7, c: 0xd2262a }); }); }
      { const p = L(e, -6.4, ed / 2 + 1.6); K.cyl(M.metal, 0.04, 0.04, 2.6, p.x, 0, p.z, { n: 6, c: 0x3a3a3a }); for (const s of [0, PI]) quadAt(BL, U.roundSign, 0.9, 0.9, p, 2.5, e.face + PI / 2 + s, 0xd8d8d8); }
      col(e.x, e.z, ew, ed, e.face); P.pool(L(e, 0, 6).x, L(e, 0, 6).z, 7, 0xffc890, 0.6); lightSpot(L(e, 0, 5), 2.6, 0xffd9a8, 20, 16);
    }
  }

  /* =====================================================================
     MONTIEN ROAD — WEST SIDE (north to south)
     ===================================================================== */
  const BLUE = 0x8fb4e4;
  // --- cream boarded house over an open ground floor, orange steel truss lean-to on its south side
  {
    const a = mtAt(-461.6, 5.6 + 4.5, 1);
    B.house({ x: a.x, z: a.z, ry: a.face, w: 9, d: 9, fl: 2, gh: 2.8, fh: 2.9, c: 0xd9d2c4, c2: 0xefe4c4, trim: 0x8a3c30, upWin: ['shutter'], front: { g: [null, 'shopOpen', 'glass'], u: ['shutter', 'shutter', 'shutter', 'shutter'] }, roof: { k: 'gable', m: 'corr', c: 0x8f8a80, h: 1.4, ov: 0.9 } });
    clap(a, 9, 9, 2.8, 2.9, 0xc9bc96); ventWall(mtAt(-466.2, 3.3, 1), mtAt(-460, 3.3, 1), { h: 1.1, cell: 'balus', c: 0xc9c3b4, tint: 0xd8d2c4 });
    for (let i = 0; i < 3; i++) { const p = L(a, 3.3 - i * 0.9, 5.6); P.scooter(p.x, p.z, a.face + PI + rnd(-0.3, 0.3)); } { const p = L(a, -2.6, 5.3); P.crates(p.x, p.z, 4); P.crates(p.x + 0.6, p.z + 0.2, 3); }
    const t = mtAt(-455.9, 8.5, 1); for (const sx of [-1.5, 1.5]) for (const sz of [-3, 3]) K.box(M.metal, 0.09, 4.9, 0.09, sx, 0, sz, { P: t.Pm, c: 0xc8562c }); K.box(M.metal, 0.1, 0.5, 6.2, 1.5, 4.5, 0, { P: t.Pm, c: 0xc8562c }); K.add(B.roofUV(new THREE.BoxGeometry(3.6, 0.05, 6.6), M.corr), M.corr, M4(0, 5.0, 0, 0, t.Pm), 0x9a948a);
  }
  // --- maroon timber house on posts, rusty lean-to over the pickup, blue-and-white breeze-block fence
  {
    const a = mtAt(-451.4, 7 + 4.5, 1);
    B.house({ x: a.x, z: a.z, ry: a.face, w: 8, d: 9, fl: 2, gh: 2.6, fh: 2.9, stilts: true, up: 'teak', c2: 0x8e3f3a, upWin: ['shutter'], front: { u: [null, 'glass', null] }, roof: { k: 'gableF', m: 'corr', c: 0x7a5a4a, h: 2.2, ov: 1.1, barge: 0x5a3a2c } });
    B.awning(M4(0, 2.75, 4.5, 0, a.Pm), 8.6, 3.3, 0.5, M.corr, 0x9a7260, { posts: 2, postH: 2.75, pc: 0x6a4a3a }); P.car(L(a, 0.6, 2.5).x, L(a, 0.6, 2.5).z, a.face + PI, 'pickup', 0x5a5650);
    ventWall(mtAt(-456.6, 3.3, 1), mtAt(-449.4, 3.3, 1), { c: 0xf6f4ee, pc: BLUE, bc: 0xf6f4ee, mid: 2.4 });
    rail(mtAt(-449.2, 3.35, 1), mtAt(-446.6, 3.35, 1), 1.35, 0xa8c8ee);
    { const p = mtAt(-447.6, 5.4, 1); P.banana(p.x, p.z, 1.1); const q = L(a, -3.4, 6.2); P.potRow(q.x, q.z, L(a, -1, 6.4).x, L(a, -1, 6.4).z, 4, 1.4); }
  }
  // --- driveway to the Lanna brick house with the terracotta pavilion (set back)
  {
    ventWall(mtAt(-446.4, 3.3, 1), mtAt(-445.6, 3.3, 1), { c: 0xf6f4ee, pc: BLUE });
    rail(mtAt(-445.4, 3.35, 1), mtAt(-442.2, 3.35, 1), 1.3, 0xb8bcc0, 'chain', 0, false);
    const d = mtAt(-443.8, 3.4 + 7, 1); slab(d, M.conc, 6.6, 14, 0, 0, 0xcfc8b8);
    const h = mtAt(-444.2, 20.4 + 4, 1);
    B.house({ x: h.x, z: h.z, ry: h.face, w: 8.4, d: 8, fl: 2, gh: 3.0, fh: 2.5, wall: 'brick', c: 0xd89a7a, trim: 0x7a4a34, upWin: ['glass'], front: { g: ['door', 'glass'], u: [null, 'glass', null] }, roof: { k: 'hip', m: 'tile', c: 0xc47a54, h: 1.5, ov: 0.9 } });
    const p = mtAt(-444, 13 + 3, 1); for (const sx of [-2.9, 2.9]) for (const sz of [-2.3, 2.3]) K.box(M.brick, 0.4, 2.7, 0.4, sx, 0, sz, { P: p.Pm, c: 0xd89a7a }); B.hip(M4(0, 2.7, 0, 0, p.Pm), 6.4, 5.2, 1.5, 0.7, M.tile, 0xc47a54); K.box(M.conc, 6.4, 0.12, 5.2, 0, 0, 0, { P: p.Pm, c: 0xb85a48 });
    { const t = L(p, -1, 0); P.table(t.x, t.z, p.face, 1.3, 0.8, 0x9a6844); for (const k of [-1, 1]) P.chair(L(p, -1 + k * 0.9, 0).x, L(p, -1 + k * 0.9, 0).z, p.face - k * PI / 2, 0x7a4e32); P.lampBall('warm', 0.08, 0, 2.5, 0, { P: p.Pm }); P.pool(p.x, p.z, 4, 0xffb060, 0.5); const q0 = L(p, -3.4, 3), q1 = L(p, 3.4, 3); P.potRow(q0.x, q0.z, q1.x, q1.z, 5, 1.4); }
  }
  // --- periwinkle-blue two-storey house, grey tiled hip roof, porch on orange posts
  {
    const a = mtAt(-437, 7.6 + 10.5, 1), w = 12.6, d = 21;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, c: 0x8fa2dc, hood: true, trim: 0xf2f0ea, upWin: ['shutter', 'shutter', 'glass'], front: { g: ['glass', 'door', 'glass'], u: ['shutter', 'shutter', 'shutter'] }, roof: { k: 'hip', m: 'corr', c: 0x9da1a5, h: 2.3, ov: 0.9 } });
    for (const sx of [-2.6, 2.6]) K.box(M.paint, 0.34, 2.9, 0.34, sx, 0, d / 2 + 2.6, { P: a.Pm, c: 0xc8562e, r: 0.03 }); B.hip(M4(0, 2.9, d / 2 + 1.5, 0, a.Pm), 6.2, 3.2, 0.9, 0.5, M.corr, 0x9da1a5); slab(a, M.conc, 9, 3.6, 0, d / 2 + 1.8, 0xc9c3b6);
    ventWall(mtAt(-442, 3.3, 1), mtAt(-435.6, 3.3, 1), { c: 0xf6f4ee, pc: BLUE, bc: 0xf6f4ee, mid: 2.2 }); rail(mtAt(-435.4, 3.35, 1), mtAt(-432.8, 3.35, 1), 1.3, 0xa8c8ee); ventWall(mtAt(-432.6, 3.3, 1), mtAt(-429.9, 3.3, 1), { c: 0xf6f4ee, pc: BLUE, bc: 0xf6f4ee });
    P.tree(L(a, -3.8, d / 2 + 2.2).x, L(a, -3.8, d / 2 + 2.2).z, 0.8, { kind: 'mango' });
    
  }

  /* ---------- Local Bean x น.น่าน: vintage house behind a gravel yard and lawn ---------- */
  {
    const a = mtAt(-413, 22.4 + 6, 1), w = 11.5, d = 12, fz = d / 2, WH = 0xf4f2ec, DK = 0x4a3428;   // local +x = north, +z = towards Montien
    // ground storey: white frame, sage-green tile infill
    K.box(M.plaster, w + 0.3, 0.3, d + 0.3, 0, 0, 0, { P: a.Pm, c: 0xe6e4dc }); K.wall(M.plaster, w, 3.05, d, 0, 0.3, 0, { P: a.Pm, c: WH, g: 0.12 });
    const tiles = (x0, x1, y0, y1) => { const nx = Math.max(1, Math.round((x1 - x0) / 1.5)), ny = Math.max(1, Math.round((y1 - y0) / 1.5)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) K.quad(BM, (x1 - x0) / nx, (y1 - y0) / ny, x0 + (i + 0.5) * (x1 - x0) / nx, y0 + (j + 0.5) * (y1 - y0) / ny, fz + 0.02, { P: a.Pm, uv: U.greenTile }); };
    tiles(-1.45, 1.05, 1.3, 3.2); tiles(1.35, 5.6, 0.95, 3.2); tiles(-0.1, 1.05, 0.45, 1.3);
    for (const lx of [-1.6, 1.2, 5.62, -5.62]) K.box(M.plaster, 0.28, 3.05, 0.16, lx, 0.3, fz + 0.02, { P: a.Pm, c: WH });
    K.box(M.plaster, w + 0.1, 0.2, 0.2, 0, 3.15, fz + 0.03, { P: a.Pm, c: WH }); K.box(M.plaster, 4.3, 0.5, 0.22, 3.45, 0.45, fz + 0.03, { P: a.Pm, c: WH });
    K.quad(BL, 3.6, 2.3, 3.45, 2.05, fz + 0.06, { P: a.Pm, uv: U.archWin });
    K.quad(BL, 1.0, 1.15, -0.2, 2.5, fz + 0.05, { P: a.Pm, uv: [U.tallWin[0], U.tallWin[1], U.tallWin[2], U.tallWin[1] + (U.tallWin[3] - U.tallWin[1]) * 0.5] }); K.box(M.plaster, 1.2, 0.08, 0.2, -0.2, 1.86, fz + 0.06, { P: a.Pm, c: WH });
    K.box(M.paint, 1.1, 0.95, 0.05, -0.85, 0.35, fz + 0.03, { P: a.Pm, c: 0x1c1a18 });
    // the arched porch on the south end
    K.quad(BM, 3.9, 3.0, -3.62, 1.82, fz + 0.03, { P: a.Pm, uv: U.archDoor }); K.box(M.conc, 3.8, 0.16, 1.4, -3.62, 0, fz + 0.7, { P: a.Pm, c: 0xd8d4c8 });
    // upper storey: dark boards, white casement bands, tall central window, pierced white frieze under the eaves
    K.box(M.plaster, w + 0.36, 0.14, d + 0.36, 0, 3.33, 0, { P: a.Pm, c: WH }); K.box(M.teak, w + 0.24, 3.0, d + 0.24, 0, 3.45, 0, { P: a.Pm, c: DK });
    const uz = fz + 0.14;
    for (const lx of [-3.75, 3.6]) { K.quad(BL, 3.3, 1.45, lx, 5.15, uz, { P: a.Pm, uv: U.upWin4 }); K.box(M.plaster, 3.5, 0.08, 0.14, lx, 4.36, uz, { P: a.Pm, c: WH }); }
    K.quad(BL, 2.2, 2.5, -0.1, 4.85, uz, { P: a.Pm, uv: U.tallWin });
    for (let i = 0; i < 3; i++) K.quad(BM, (w + 0.24) / 3, 0.58, -(w + 0.24) / 2 + (i + 0.5) * (w + 0.24) / 3, 6.14, uz + 0.005, { P: a.Pm, uv: U.frieze });
    for (const s of [-1, 1]) { const Pf = M4(0, 0, 0, s * PI / 2, a.Pm); for (let i = 0; i < 3; i++) K.quad(BM, (d + 0.24) / 3, 0.58, -(d + 0.24) / 2 + (i + 0.5) * (d + 0.24) / 3, 6.14, w / 2 + 0.13, { P: Pf, uv: U.frieze }); K.quad(BL, 3.3, 1.45, 1.5, 5.15, w / 2 + 0.13, { P: Pf, uv: U.upWin4 }); B.row(Pf, d, w / 2, 0.3, [null, 'glass', 'glass'], 3, {}); }
    for (const lx of [-5.8, -1.6, 1.4, 5.8]) K.box(M.plaster, 0.1, 3.0, 0.1, lx, 3.45, uz, { P: a.Pm, c: 0xe8e4d8 });
    B.hip(M4(0, 6.45, 0, 0, a.Pm), w + 0.24, d + 0.24, 1.15, 1.05, M.corr, 0x6a5446);
    col(a.x, a.z, w, d, a.face);
    // garden: lawn in front of the house, gravel yard running north to the blue house, drive past the south end
    const wn = mtAt(-429.4, 3.35, 1), ws = mtAt(-412.4, 3.35, 1), gs = mtAt(-408.6, 3.35, 1), bs = L(a, -9.3, fz - 7), bn = L(a, 16.6, fz - 7);
    poly(M.ground, [mtAt(-429.4, 3.5, 1), mtAt(-408.6, 3.5, 1), bs, bn], 0.028, 0xd6ccb6);
    slab(a, M.ground, 20.6, 8.2, 5.6, fz + 4.1, 0x7fb24e, 0.04); slab(a, M.conc, 5.4, 2.2, 0.6, fz + 1.2, 0xdcd8cc, 0.05);
    K.nc(() => { for (let i = 0; i < 15; i++) K.cone(M.leaf, 0.3, 0.75, -2.6 + i * 0.72, 0.05, fz + 7.7, { P: a.Pm, n: 7, c: 0xa6c05e }); for (let i = 0; i < 8; i++) K.cone(M.leaf, 0.3, 0.72, 9.2 + i * 0.72, 0.05, fz + 6.6, { P: a.Pm, n: 7, c: 0x9ab85a }); });
    K.box(M.plaster, 2.0, 0.42, 0.5, 2.3, 0, fz + 1.3, { P: a.Pm, c: WH, r: 0.05 });
    { const f = L(a, 8.6, fz + 4.2); P.tree(f.x, f.z, 0.95, { kind: 'frangipani', c: 0x86a04a }); for (const [ox, oz] of [[1.2, 0.4], [-1, 0.9], [0.2, -1.2]]) K.rod(M.teak, V(f.x + ox, 0, f.z + oz), V(f.x + ox * 0.2, 2.1, f.z + oz * 0.2), 0.035, { n: 5, c: 0x9a7a54 }); }
    { const p = L(a, 1.1, fz + 0.9); P.pot(p.x, p.z, 2.2, 'fern'); const q = L(a, -1.7, fz + 0.9); P.pot(q.x, q.z, 1.6, 'fern'); P.tree(L(a, -6.4, fz + 2.4).x, L(a, -6.4, fz + 2.4).z, 0.55, { kind: 'mango' }); P.tree(L(a, 6.6, fz + 0.2).x, L(a, 6.6, fz + 0.2).z, 0.6, { kind: 'mango', nocol: true }); P.banana(L(a, 7.4, fz - 3).x, L(a, 7.4, fz - 3).z, 1.2); }
    { const t = L(a, 5.6, fz + 3.6); P.table(t.x, t.z, a.face, 0.8, 0.8, 0x9a6a48); for (const k of [-1, 1]) P.chair(L(a, 5.6 + k * 0.8, fz + 3.6).x, L(a, 5.6 + k * 0.8, fz + 3.6).z, a.face - k * PI / 2, 0x6a4630); }
    { const p = L(a, -2.2, fz + 11.4); P.car(p.x, p.z, a.face + PI, 'pickup', 0xcbbf9c); for (let i = 0; i < 4; i++) cone(L(a, -6.9 + i * 0.4, fz + 1.2 + (i % 2) * 0.45)); const s = L(a, 12.5, fz + 15.5); P.tree(s.x, s.z, 0.8, { kind: 'mango' }); P.scooter(L(a, 3.5, fz + 16.5).x, L(a, 3.5, fz + 16.5).z, a.face + 2.6); }
    // bamboo screen north of the house, breeze-block boundary walls, big tree by the gate
    K.box(M.teak, 9, 1.9, 0.12, 11.6, 0, fz - 2, { P: a.Pm, c: 0xd2b070 });
    ventWall(gs, bs, { h: 1.5, c: 0xb9b2a2 }); blockWall(wn, bn, 1.5, 0xd8d2c4);
    { const p = mtAt(-407.6, 5.8, 1); P.tree(p.x, p.z, 1.55, { kind: 'rain' }); }
    // street wall with the oval holes, gate posts with globe lamps, open wrought-iron gates, small café sign
    ventWall(wn, ws, { h: 1.42, base: 0.16, cell: 'ventOval', step: 1.3, c: 0x7a746a, tint: 0xffffff, pc: 0x6e685e });
    post(gs, 1.6, 0x6e685e, 0.4); post(ws, 1.6, 0x6e685e, 0.4);
    for (const p of [ws, gs]) { K.cyl(M.paint, 0.05, 0.07, 0.16, p.x, 1.66, p.z, { n: 6, c: 0x2a2a2a }); P.lampBall('warm', 0.17, p.x, 1.96, p.z); P.halo(p.x, 1.96, p.z, 0.5, 0xffd0a0, 0.9); }
    rail(mtAt(-412.2, 3.5, 1), mtAt(-411.7, 5.4, 1), 1.35, 0x6e2c2a, 'rail', 0.1, false); rail(mtAt(-408.8, 3.5, 1), mtAt(-409.2, 5.4, 1), 1.35, 0x6e2c2a, 'rail', 0.1, false);
    { const p = mtAt(-414.3, 4.1, 1); for (const s of [-0.42, 0.42]) K.box(M.teak, 0.07, 1.75, 0.07, 0, 0, s, { P: M4(p.x, 0, p.z, p.face), c: 0x5a3a24 }); for (const s of [0, PI]) quadAt(BL, U.lbSign, 0.95, 0.41, p, 1.52, p.face + PI / 2 + s); }
    // warm light at night
    { const p = L(a, 1, fz + 3); P.pool(p.x, p.z, 8, 0xffb060, 0.75); lightSpot(p, 2.8, 0xffc27a, 26, 20, 1); const q = mtAt(-410.5, 4.5, 1); P.pool(q.x, q.z, 4, 0xffb870, 0.6); }
    for (let i = 0; i < 5; i++) P.lampBall('warm', 0.06, -4.6 + i * 2.3, 3.02, fz + 0.5, { P: a.Pm });
  }
  // --- south neighbours: dark-red bar fence, blue wall, maroon stilt house
  {
    rail(mtAt(-408.2, 3.3, 1), mtAt(-402.6, 3.3, 1), 1.5, 0x7a2e2c); ventWall(mtAt(-402.4, 3.3, 1), mtAt(-396.5, 3.3, 1), { h: 1.5, c: 0x8fa8e0, tint: 0xa8bcec });
    const a = mtAt(-399.5, 9 + 4.5, 1); B.house({ x: a.x, z: a.z, ry: a.face, w: 9, d: 9, fl: 2, gh: 2.5, fh: 2.8, stilts: true, up: 'teak', c2: 0x7c3a34, upWin: ['shutter', 'shutterOpen'], roof: { k: 'gable', m: 'corr', c: 0x9a6850, h: 1.6, ov: 0.9 } });
    B.awning(M4(-1, 2.6, 4.5, 0, a.Pm), 6, 3, 0.4, M.corr, 0x9a7260, { posts: 2, postH: 2.6, pc: 0xf0eee8 }); K.box(M.fabric, 2.4, 1.5, 0.05, 2, 0.1, 2, { P: a.Pm, c: 0x2a62b8 });
    const b = mtAt(-398, 26, 1); K.setFar(true); B.house({ x: b.x, z: b.z, ry: b.face, w: 12, d: 10, fl: 2, far: true, up: 'teak', c2: 0x7a4a38, c: 0xd8d0c0, roof: { k: 'gable', m: 'corr', c: 0xc8c4b8, h: 1.6 } }); K.setFar(false);
  }

  /* =====================================================================
     MONTIEN ROAD — EAST SIDE (north to south, after the overgrown lot)
     ===================================================================== */
  {
    // chain-link yard with a carport, dark-roofed house behind
    rail(mtAt(-441, 3.4, -1), mtAt(-437.4, 3.4, -1), 1.6, 0xb8bcc0, 'chain'); rail(mtAt(-434, 3.4, -1), mtAt(-430.4, 3.4, -1), 1.6, 0xb8bcc0, 'chain');
    const y = mtAt(-435.8, 3.4 + 6, -1); slab(y, M.conc, 10, 12, 0, 0, 0xcbc6ba);
    const c = mtAt(-438.4, 9.5, -1); K.add(B.roofUV(new THREE.BoxGeometry(4.6, 0.05, 6.4), M.corr), M.corr, M4(0, 2.6, 0, 0, c.Pm, 0, 0.06), 0xe8e8e4); for (const sx of [-2.1, 2.1]) for (const sz of [-3, 3]) K.box(M.metal, 0.06, 2.6, 0.06, sx, 0, sz, { P: c.Pm, c: 0xf0f0ee });
    const h = mtAt(-436, 16 + 5, -1); B.house({ x: h.x, z: h.z, ry: h.face, w: 11, d: 10, fl: 1, gh: 3.2, c: 0xe8e2d4, hood: true, roof: { k: 'gable', m: 'tile', c: 0x6a625c, h: 1.8, ov: 0.8 } });
    // cream house, terracotta hip roof, white louvred upper bay, breeze-block wall with white posts
    const a = mtAt(-425, 8.5 + 5.5, -1);
    B.house({ x: a.x, z: a.z, ry: a.face, w: 10, d: 11, fl: 2, c: 0xf2e6cc, hood: true, front: { g: ['glass', 'door', 'glass'], u: [null, null, 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0xc8744c, h: 2.1, ov: 1.0 } });
    K.box(M.paint, 5.6, 1.9, 0.1, -1.6, 4.0, 5.56, { P: a.Pm, c: 0xf4f2ec }); for (let i = 0; i < 9; i++) K.box(M.paint, 5.6, 0.04, 0.14, -1.6, 4.1 + i * 0.2, 5.58, { P: a.Pm, c: 0xd0cdc4 });
    B.awning(M4(-1.5, 3.3, 5.5, 0, a.Pm), 6.6, 2.2, 0.5, M.tile, 0xc8744c, { brackets: false });
    ventWall(mtAt(-430.2, 3.35, -1), mtAt(-423.2, 3.35, -1), { h: 1.3, c: 0xe9e2d0, pc: 0xf6f4ee, mid: 2.4 }); rail(mtAt(-423, 3.4, -1), mtAt(-419.6, 3.4, -1), 1.5, 0xc8ccd0, 'chain');
    for (let i = 0; i < 6; i++) { const p = mtAt(-429.6 + i * 1.3, 4.4 + (i % 2) * 0.5, -1); P.bush(p.x, p.z, 1.3, 1.5, pick(['fern', 'bush', 'flower']), 0xb8d880, 0.2); } P.tree(mtAt(-427.4, 6.2, -1).x, mtAt(-427.4, 6.2, -1).z, 1.15, { kind: 'mango' });
    // dark teak house with the wide brown roof and a carport on white posts
    const t = mtAt(-414.6, 6.6 + 4.5, -1);
    B.house({ x: t.x, z: t.z, ry: t.face, w: 9, d: 9, fl: 2, gh: 2.8, fh: 2.8, wall: 'teak', c: 0xa27250, up: 'teak', c2: 0x94623f, trim: 0x5a3a24, upWin: ['shutter', 'shutterOpen'], front: { g: ['shutter', 'door', 'shutter'], u: ['shutter', 'shutterOpen', 'shutter'] }, roof: { k: 'gable', m: 'tile', c: 0x6c5446, h: 2.3, ov: 1.2 } });
    B.awning(M4(0, 2.75, 4.5, 0, t.Pm), 9.8, 2.6, 0.5, M.tile, 0x6c5446, { posts: 2, postH: 2.75, pc: 0xf2f0ea }); P.banana(L(t, 5.4, 5.2).x, L(t, 5.4, 5.2).z, 1.2);
    { const p = mtAt(-419.4, 3.35, -1), q = mtAt(-409.8, 3.35, -1); ventWall(p, q, { h: 0.9, c: 0xf2f0ea, mid: 2.4 }); rail(p, q, 0.6, 0x8a3a2c, 'rail', 0.9, false); }
    // peach wall with the cordyline hedge, cream house behind
    blockWall(mtAt(-409.6, 3.35, -1), mtAt(-403, 3.35, -1), 1.9, 0xf2c4b4); rail(mtAt(-402.8, 3.4, -1), mtAt(-396.5, 3.4, -1), 1.5, 0x8a3a2c);
    for (let i = 0; i < 7; i++) { const p = mtAt(-409 + i * 0.9, 4.3, -1); P.bush(p.x, p.z, 1.5, 1.7, 'fern', 0xd08a6a, 1.2); }
    const e = mtAt(-403.6, 8 + 5, -1); B.house({ x: e.x, z: e.z, ry: e.face, w: 9.4, d: 10, fl: 2, c: 0xf2eee4, up: 'teak', c2: 0x8a4a3c, roof: { k: 'gable', m: 'corr', c: 0xe8e8e4, h: 1.6, ov: 0.9 }, upWin: ['shutter'] }); P.tree(mtAt(-397, 6, -1).x, mtAt(-397, 6, -1).z, 1.3, { kind: 'mango' });
  }

  /* ---------- second rows / background roofs seen over the frontages ---------- */
  K.setFar(true);
  for (const [x, z, w, d, ry, fl, rc, wc] of [[-238, -430, 14, 11, 0.5, 2, 0x8c4c3e, 0xe8e0d0], [-222, -428, 12, 10, 0.5, 2, 0x8c4c3e, 0xf0e6d0], [-208, -424, 9, 16, 0.5, 2, 0xe8e8e4, 0xf2f0e8], [-262, -428, 11, 9, 0.1, 1, 0x6a625c, 0xe0d8c8], [-278, -432, 13, 10, 0.2, 2, 0x6a625c, 0xd8d0c0], [-270, -418, 9, 9, 0.1, 2, 0xa8b89a, 0xf0e8d8], [-322, -462, 16, 12, 0.6, 2, 0x55585c, 0xd8d4c8], [-345, -448, 14, 12, 0.6, 2, 0xe8e6de, 0xf0ece0], [-350, -428, 16, 22, 0.6, 2, 0xeeeae0, 0xe8e2d4], [-346, -404, 9, 9, 0.2, 2, 0x8a4a3c, 0x8a5a44], [-326, -396, 12, 14, 0.2, 2, 0xe8e6de, 0xe8e0d0], [-285, -403, 16, 9, 0.2, 2, 0xe6e2d6, 0xe8e0d0], [-272, -393, 12, 10, 0, 2, 0x8a4a3c, 0xd8d0c0], [-196, -482, 9, 12, 0.5, 1, 0x8c4c3e, 0x9a6a48]]) {
    if (!w) continue; const b = { x, z, hw: w / 2, hd: d / 2, ry }; if (!W.free(b, 0.5, 1)) continue;
    B.house({ x, z, ry, w, d, fl, far: true, c: wc, roof: { k: R() < 0.5 ? 'gable' : 'hip', m: R() < 0.5 ? 'corr' : 'tile', c: rc, h: 1.7 } });
  }
  for (const [x, z, s, k] of [[-215, -468, 1.5, 'rain'], [-192, -478, 1.4, 'mango'], [-330, -452, 1.3, 'mango'], [-340, -415, 1.5, 'rain'], [-322, -402, 1.3, 'mango'], [-262, -410, 1.4, 'mango'], [-282, -418, 1.2, 'mango'], [-250, -416, 1.3, 'rain'], [-342, -470, 1.2, 'mango']]) if (W.free({ x, z, hw: 1, hd: 1, ry: 0 }, 0.4, 0.5)) P.tree(x, z, s, { kind: k, far: true, nocol: true });
  for (const [x, z, h] of [[-336, -436, 9], [-318, -400, 10], [-274, -408, 9], [-246, -422, 10], [-344, -458, 8]]) if (W.free({ x, z, hw: 0.6, hd: 0.6, ry: 0 }, 0.4, 0.5)) P.palm(x, z, h, { nocol: true });
  K.setFar(false);

  /* ---------- poles, lamps and cable bundles ---------- */
  {
    const n = [], s = [], m = [];
    for (const [rx, o] of [[-209.5, { lamp: -1 }], [-238.6, {}], [-247.6, { tx: true, lamp: -1 }], [-264, {}], [-287, { lamp: -1 }], [-309.5, {}]]) { const a = W.mw(rx, -5.15); n.push(P.pole(a.x, a.z, a.ry, Object.assign({ h: 9.4 }, o))); }
    for (const [rx, o] of [[-216, { h: 8.6 }], [-245.4, { h: 8.6, lamp: 1 }], [-270.5, { h: 9 }], [-291, { h: 9, lamp: 1 }], [-318.6, { h: 9 }]]) { const a = W.mw(rx, 5.15); s.push(P.pole(a.x, a.z, a.ry, o)); }
    for (const [z, o] of [[-476, { lamp: 1 }], [-455, {}], [-434.5, { lamp: 1 }], [-414.8, {}], [-398, { lamp: 1 }]]) { const a = MT.at(mtS(z), 3.0); m.push(P.pole(a.x, a.z, a.ry, Object.assign({ h: 8.8 }, o))); }
    P.stringLine(n, { tele: 3 }); P.stringLine(s, { tele: 2 }); P.stringLine(m, { tele: 3 });
    K.cable(M.wire, V(s[3].x, 6.6, s[3].z), V(m[0].x, 6.4, m[0].z), 0.5, 0.02, 7); K.cable(M.wire, V(n[4].x, 6.8, n[4].z), V(s[3].x, 6.6, s[3].z), 0.5, 0.02, 7); K.cable(M.wire, V(n[1].x, 6.8, n[1].z), V(s[1].x, 6.4, s[1].z), 0.5, 0.02, 7);
    const lb = mtAt(-413, 21, 1); P.drop(m[3], lb.x, 5.6, lb.z);
  }
  // parked vehicles and scooters along the kerbs
  for (const [rx, sd, kind, c] of [[-258, 1, 'pickup', 0xf2f2f0]]) { const a = W.mw(rx, sd * (MW.w / 2 - 1.15)); P.car(a.x, a.z, a.ry + (sd < 0 ? 0 : PI), kind, c); }
  for (const [z, kind, c] of [[-460, 'sedan', 0xf2f2f0]]) { const a = MT.at(mtS(z), -3.7); P.car(a.x, a.z, a.ry + PI, kind, c); }
  { const a = W.mw(-296.5, 5.4); P.streetSign('stM', a.x, a.z, a.ry + PI / 2); }

  return {
    pois: [
      { name: 'Local Bean x N.Nan café', thai: 'Local Bean x น.น่าน', x: -322, z: -417, r: 17 },
      { name: 'Montien Road', thai: 'ถนนมณเฑียร', x: -285, z: -480, r: 9 },
      { name: 'Na Nan shop', thai: 'ร้าน ณ น่าน', x: -224, z: -446, r: 9 },
      { name: 'Saep · food & rice shop', thai: 'แซ่บ', x: -240, z: -457, r: 8 },
      { name: 'Car showroom', thai: 'โชว์รูมรถยนต์น่าน (1989)', x: -290, z: -505, r: 14 },
    ],
    bounds: { minX: -350, maxX: -196, minZ: -530, maxZ: -392 },
  };
}
