// Segment H, south part: Phakong Rd from the lane junction (z -770) down to z -611 — the open activity ground and
// kiosks on the west side, the long run of food stalls, covered market and striped canopies on the east side.
import * as THREE from 'three';
import { M4 } from '../kit.js';

export function buildSouth(W, H) {
  const { K, M, FA, B, P, col, rnd } = W;
  const { PI, L, slab, q, sheet, strip } = H;
  const pw = (z, d) => H.ph(z, d, -1), pe = (z, d) => H.ph(z, d, 1);
  const tree = (p, s, o = {}) => P.tree(p.x, p.z, s, Object.assign({ kind: 'rain', nocol: true }, o));
  const toRoad = (a) => [Math.sin(a.face), Math.cos(a.face)];
  // striped market canopy on thin poles: two slightly pitched sheets
  const canopy = (a, w, d, y = 2.9, cell = 'canopy') => { K.nc(() => { const n = Math.max(2, Math.round(w / 4.5)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) K.box(M.metal, 0.05, y - 0.15, 0.05, -w / 2 + i * w / n, 0, s * d / 2, { P: a.Pm, c: 0xc8ccd0 }); }); for (const s of [-1, 1]) sheet(a, cell, w, d / 2 + 0.05, 0, y + 0.08, s * d / 4, { tilt: s * 0.2 }); };
  const boxStall = (a, w, h, d, c, mat = M.fabric) => { K.box(mat, w, h, d, 0, 0, 0, { P: a.Pm, c, r: 0.1 }); col(a.x, a.z, w, d, a.face); };

  /* =====================================================================
     WEST — activity ground (bare lot with platforms and pop-up tents), park trees, kiosks, lawn platform
     ===================================================================== */
  {
    const g = pw(-734, 30); slab(g, M.ground, 68, 44, 0, 0, 0xcfc2a2, 0.012);
    K.nc(() => { for (const lx of [-13, 12]) K.box(M.conc, 22, 0.16, 9, lx, 0, 13, { P: g.Pm, c: 0xcbc6ba, r: 0.03 }); K.box(M.conc, 60, 0.14, 0.5, 2, 0, 21.4, { P: g.Pm, c: 0xc4bfb3 }); });
    H.board(pw(-751, 9.7), 'market', 2.3, 1.15, 2.5, { bc: 0xf4f4f4 });
    canopy(pw(-728, 44), 16, 5); canopy(pw(-749, 46), 14, 5);
    { const a = pw(-738.5, 53); K.setFar(true); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.teak, 0.22, 2.7, 0.22, sx * 3.6, 0, sz * 2.6, { P: a.Pm, c: 0x6a4636 }); B.hip(M4(0, 2.7, 0, 0, a.Pm), 7.6, 5.6, 1.8, 0.9, M.tile, 0x70483a); K.setFar(false); }
    for (const [z, d, c] of [[-722, 15, 0x2a6ad0], [-716, 16.5, 0xf2f0ea], [-709.5, 15, 0xd8402c], [-703.5, 16.5, 0xf2f0ea], [-697, 16, 0x2a6ad0], [-689, 24, 0xe8703a], [-745, 30, 0xf2f0ea]]) { const p = pw(z, d); H.gazebo(p, p.face, c, 3); P.table(p.x, p.z, p.face, 1.5, 0.75); }
    K.nc(() => { for (let i = 0; i < 6; i++) { const p = pw(-756 + i * 1.6, 22 + (i % 2) * 2.4); P.tyres(p.x, p.z); } });
    H.cabinet(pw(-721.5, 6.9));
    for (const z of [-763, -716, -668, -629]) { const p = pw(z, 6.7), [dx, dz] = toRoad(p); H.lamp(p, dx, dz); }
    // red / white marker posts along the park pavement, rain trees
    K.nc(() => { for (let z = -700; z <= -672; z += 3.5) { const p = pw(z, 8.5); K.cyl(M.paint, 0.04, 0.04, 0.55, p.x, 0, p.z, { n: 5, c: 0xf2f0ea }); K.cyl(M.paint, 0.045, 0.045, 0.5, p.x, 0.55, p.z, { n: 5, c: 0xd8362e }); } });
    for (const [z, d, s] of [[-693, 21, 2.2], [-682, 17, 2.0], [-671.5, 24, 2.3], [-663, 33, 2.1], [-705, 36, 2.2]]) tree(pw(z, d), s, { n: 4 });
    slab(pw(-682, 22), M.ground, 36, 28, 0, 0, 0xbfae8a, 0.012);
    K.setFar(true); for (let z = -768; z <= -688; z += 13) tree(pw(z, 58 + rnd(-4, 6)), 2.4 + rnd(0, 0.4), { far: true }); for (const [z, d] of [[-676, 48], [-660, 56], [-690, 62]]) tree(pw(z, d), 2.3, { far: true });
    { const b = pw(-646, 52); B.house({ x: b.x, z: b.z, ry: b.face, w: 22, d: 18, fl: 2, c: 0xb9b6ae, far: true, roof: { k: 'gable', m: 'corr', c: 0x8a8c8e, h: 2.4 } }); } K.setFar(false);

    // kiosks: white hut, orange/black striped bar front with its black name board, green/white canopy bar, small tents
    { const k = pw(-661.5, 10.4); K.box(M.paint, 2.4, 2.3, 2.0, 0, 0, 0, { P: k.Pm, c: 0xf2f1ec, r: 0.05 }); K.box(M.paint, 2.7, 0.08, 2.4, 0, 2.3, 0, { P: k.Pm, c: 0xd8d8d2 }); K.box(M.paint, 1.6, 0.8, 0.04, 0, 1.05, 1.0, { P: k.Pm, c: 0x2a2c30 }); col(k.x, k.z, 2.4, 2, k.face); K.nc(() => K.box(M.paint, 0.5, 1.5, 0.04, L(k, 1.9, 1.2).x, 0, L(k, 1.9, 1.2).z, { ry: k.face, c: 0x2f8a5a })); }
    { const o = pw(-655.5, 11.7); K.box(M.paint, 5.1, 2.8, 3.5, 0, 0, 0, { P: o.Pm, c: 0x1c1c1e }); col(o.x, o.z, 5.1, 3.5, o.face); q(o, 'stripeOB', 5.2, 2.3, 0, 1.15, 1.78); for (const s of [-1, 1]) q(o, 'stripeOB', 3.6, 2.3, s * 2.58, 1.15, 0, { ry: s * PI / 2 }); q(o, 'barSign', 3.5, 0.95, 0, 2.8, 1.82, { lit: true }); K.box(M.paint, 5.7, 0.1, 4.2, 0, 2.85, 0.1, { P: o.Pm, c: 0xd8c8a0 });
      for (const lx of [3.1, 3.7, -3.2]) { const p = L(o, lx, 1.6); P.bush(p.x, p.z, 1.3, 3.2, 'fern', 0xb8d880); } }
    { const b = pw(-648.6, 11.2); K.nc(() => { for (const sx of [-3.4, 3.4]) for (const sz of [-1.9, 1.9]) K.box(M.metal, 0.06, 2.6, 0.06, sx, 0, sz, { P: b.Pm, c: 0xd8dadc }); });
      for (const s of [-1, 1]) sheet(b, 'stripeGW', 7.5, 2.4, 0, 2.95, s * 1.1, { tilt: s * 0.28 }); K.box(M.paint, 5.2, 1.05, 0.6, 0, 0, 1.2, { P: b.Pm, c: 0xf2f0ea }); K.box(M.teak, 5.4, 0.06, 0.8, 0, 1.05, 1.2, { P: b.Pm, c: 0x9a6a40 }); q(b, 'counter', 4.8, 1.5, 0, 1.6, -0.8, { lit: true });
      for (const lx of [-1.8, -0.6, 0.6, 1.8]) { const p = L(b, lx, 2.0); P.stool(p.x, p.z, 0x2a2a2c); } const c = L(b, 0, 0.6); col(c.x, c.z, 5.4, 2.6, b.face); H.light(L(b, 0, 2.5), 2.6, 0xffd9a0, 16, 14); P.pool(L(b, 0, 3).x, L(b, 0, 3).z, 5, 0xffb870, 0.6, 0.11); }
    { const p = pw(-640.6, 10.9); H.gazebo(p, p.face, 0xb8442e, 2.7); const p2 = pw(-636.6, 11.2); H.gazebo(p2, p2.face, 0xd8c8a0, 2.7); }
    // white raised platform edge, lawn with young trees and clipped shrubs
    H.wall(pw(-640, 12), pw(-613.5, 12), 0.55, 0xe9e7e0, M.plaster, 0.5); slab(pw(-626.5, 26), M.ground, 27, 27, 0, 0, 0xa2b26c, 0.014);
    for (const [z, d, s] of [[-635, 17, 1.5], [-628, 21, 1.7], [-620.5, 16, 1.4], [-616, 23, 1.6], [-630, 31, 1.8], [-641, 27, 1.6]]) { const p = pw(z, d); P.tree(p.x, p.z, s, { nocol: true }); }
    for (const [z, d] of [[-632, 14], [-624, 14.5], [-618, 14]]) { const p = pw(z, d); K.nc(() => K.sph(M.leaf, 0.6, p.x, 0.45, p.z, { n: 8, m: 6, c: 0x6f9a48 })); }
    { const p = pw(-619.6, 7.1); K.nc(() => { K.cyl(M.metal, 0.03, 0.03, 2.5, p.x, 0, p.z, { n: 5, c: 0x9a9c9e }); K.cyl(M.paint, 0.3, 0.3, 0.03, p.x, 2.4, p.z, { n: 12, rx: PI / 2, ry: p.face, c: 0x2a4ab8 }); }); }
    const poles = [-752, -726, -700, -674, -648, -622].map((z) => { const a = pw(z, 6.1); return P.pole(a.x, a.z, a.ry, { h: 8.8 }); });
    P.stringLine([H.westPoles[3], ...poles], { tele: 3 });
  }

  /* =====================================================================
     EAST — old tin-roofed house and stall, white board shed, the run of food stalls
     ===================================================================== */
  {
    const a = pe(-765, 14.5); B.house({ x: a.x, z: a.z, ry: a.face, w: 9, d: 5, fl: 1, gh: 2.4, c: 0xb9b2a4, front: { g: ['shutter', 'door', 'shutter'] }, roof: { k: 'gable', m: 'corr', c: 0x9a6a4a, h: 0.9, ov: 1.1 } });
    H.rail(L(a, -3.5, 4.4), L(a, 1.5, 4.4), 0.9, 0x8a8c8e, 'rail', 0, false); { const p0 = L(a, -3.2, 3.7), p1 = L(a, 1.2, 3.7); P.laundry(p0.x, p0.z, p1.x, p1.z, 1.7); const r0 = L(a, -4.2, 5.4), r1 = L(a, 2.5, 5.6); P.potRow(r0.x, r0.z, r1.x, r1.z, 7, 1.4); }
    const s = pe(-760.4, 10.2); H.stall(s, 4.4, 3, 2.4, { rc: 0x9a6a4a, back: 0x8a7a66, pc: 0x7a5a3a }); K.nc(() => { K.box(M.teak, 4.2, 0.9, 0.08, 0, 0, 1.4, { P: s.Pm, c: 0x9a7a54 }); K.cyl(M.metal, 0.12, 0.12, 1.6, 1.6, 2.2, -0.8, { P: s.Pm, n: 7, c: 0xa8aaac }); const u = L(s, -3.2, 0.6); P.umbrella(u.x, u.z, 0x3a7ad0, 1.3); const c = L(s, -1.6, 2.2); P.chair ? P.chair(c.x, c.z, s.face) : 0; });
    { const p = pe(-757.6, 6.9); K.nc(() => { K.cyl(M.metal, 0.07, 0.1, 3.3, p.x, 0, p.z, { n: 7, c: 0x9a9ea0 }); K.box(M.conc, 0.4, 0.3, 0.4, p.x, 0, p.z, { c: 0xb9b5aa }); for (const r of [0, PI]) K.quad(H.HM, 1.0, 0.55, p.x, 3.45, p.z, { ry: p.face + PI / 2 + r, uv: H.U.street }); }); }
    // white board shed with holes along the foot, rusty roof, concrete apron
    const b = pe(-748.5, 14.2); K.wall(M.plaster, 17, 3.0, 7, 0, 0, 0, { P: b.Pm, c: 0xeeece6, g: 0.3 }); col(b.x, b.z, 17, 7, b.face); strip(L(b, -8.5, 3.53), L(b, 8.5, 3.53), 'holes', 3.0, { tile: 3.4, solid: false });
    B.gable(M4(0, 3.0, 0, 0, b.Pm), 17, 7, 1.2, 1.4, M.corr, 0x9a6a48, M.plaster, 0xe8e6e0); K.nc(() => { for (let i = 0; i <= 3; i++) K.box(M.metal, 0.05, 2.7, 0.05, -8 + i * 5.33, 0, 4.7, { P: b.Pm, c: 0x8a8c8e }); }); slab(b, M.conc, 19, 6, 0, 5.6, 0xd4cfc4);
    H.cabinet(pe(-739.6, 6.8));
  }
  {
    // red-and-white block with tin lean-to: pink, tan and green awnings over dark counters
    const a = pe(-728, 17.5); K.wall(M.plaster, 24, 4.9, 6, 0, 0, 0, { P: a.Pm, c: 0xf0eee8, g: 0.25 }); col(a.x, a.z, 24, 6, a.face); K.box(M.paint, 8.05, 1.5, 0.1, -8, 3.4, 3.02, { P: a.Pm, c: 0xd0282c }); K.box(M.paint, 0.1, 1.5, 6.05, -12.02, 3.4, 0, { P: a.Pm, c: 0xd0282c });
    K.add(B.roofUV(new THREE.BoxGeometry(24.6, 0.05, 5.3), M.corr), M.corr, M4(0, 3.12, 5.5, 0, a.Pm, 0.12), 0x8f8a80); K.nc(() => { for (let i = 0; i <= 6; i++) K.box(M.metal, 0.06, 2.8, 0.06, -12 + i * 4, 0, 7.9, { P: a.Pm, c: 0x8a8c8e }); });
    H.awn(a, -9.6, 4.4, 2.75, 7.9, 2.0, 0.55, 0xe86a7a); H.awn(a, -3.8, 6.6, 2.75, 7.9, 1.8, 0.5, 0xb9a88c); H.awn(a, 4.6, 9.4, 2.75, 7.9, 2.1, 0.55, 0x3fae8a);
    K.box(M.paint, 15, 1.0, 0.08, -4.4, 0, 7.75, { P: a.Pm, c: 0x2a2c30 }); q(a, 'counter', 4.6, 2.3, -9.6, 1.15, 6.5, { lit: true }); q(a, 'inside', 8, 2.3, -3.2, 1.6, 5.2, { lit: true }); q(a, 'inside', 8.4, 2.5, 5.2, 1.3, 4.4, { lit: true }); q(a, 'redBanner', 2.8, 1.05, -9.4, 0.62, 7.82, { lit: true });
    K.box(M.paint, 2.6, 1.3, 0.08, 10.6, 0, 7.6, { P: a.Pm, c: 0x2a2c30 }); { const h = L(a, 2.4, 8.3); P.bush(h.x, h.z, 1.6, 1.9, 'bush', 0x7fae4a, 0.4); K.nc(() => K.box(M.conc, 0.7, 0.45, 0.7, h.x, 0, h.z, { c: 0xdedad0 })); for (const lx of [5, 7.6]) { const t = L(a, lx, 6.6); P.table(t.x, t.z, a.face, 1.2, 0.7, 0xd8322c); P.stool(L(a, lx - 0.8, 7.1).x, L(a, lx - 0.8, 7.1).z); P.stool(L(a, lx + 0.8, 7.1).x, L(a, lx + 0.8, 7.1).z); } }
    for (const [z, d, r, c] of [[-733.6, 6.4, 1.2, 0x1c1c1c]]) { const p = pe(z, d); P.scooter(p.x, p.z, p.face + r, c); }
    slab(a, M.conc, 25, 6, 0, 6.2, 0xcfcabd); P.pool(L(a, 0, 8).x, L(a, 0, 8).z, 9, 0xffc080, 0.6, 0.11); H.light(L(a, -3, 8), 2.6, 0xffd9a0, 24, 18, 1);
  }
  {
    // long stall shed under a pale fascia: rolled brown tarps, green netting, yellow menu banner, mesh-fronted noodle shop
    const a = pe(-704, 12.3); H.stall(a, 24, 7, 3.2, { fascia: 0xe2e0da, fh: 0.55, rc: 0xa9a9a4, back: 0x4a4038 });
    sheet(a, 'tarpBlue', 4.6, 3.2, -9.4, 3.75, 1.8, { tilt: 0.07 }); q(a, 'tarpBlue', 3.2, 0.85, -9.9, 3.95, 3.86);
    q(a, 'tarpBrown', 9.4, 2.4, -7, 1.8, 3.58); q(a, 'tarpGreen', 8.6, 1.75, 2.2, 0.88, 3.95); q(a, 'inside', 8.6, 2.7, 2.2, 1.55, 1.0, { lit: true });
    q(a, 'menuY', 6.3, 1.55, 8.6, 2.55, 3.87, { lit: true }); q(a, 'wire', 5.2, 1.75, 9.2, 0.88, 3.6, { c: 0xe8e8e8 }); q(a, 'counter', 5.2, 2.3, 9.2, 1.15, 2.0, { lit: true }); q(a, 'redBanner', 2.3, 0.9, 10.5, 0.75, 3.7, { lit: true });
    { const u = pe(-699.4, 8.7); P.umbrella(u.x, u.z, 0xd86aa0, 1.5); P.cart(u.x + 0.3, u.z + 0.5, u.face + PI / 2, 0x3a8a4a); const r0 = pe(-712.5, 8.6), r1 = pe(-710.8, 8.6); P.potRow(r0.x, r0.z, r1.x, r1.z, 3, 1.5); }
    slab(a, M.conc, 25, 4.4, 0, 5.8, 0xcfcabd); P.pool(L(a, 4, 5).x, L(a, 4, 5).z, 9, 0xffc080, 0.6, 0.11); H.light(L(a, 5, 5), 2.6, 0xffd9a0, 24, 18, 1);
  }
  {
    // grill hut with three steel flues, farm-supply sign over the cabinet
    const a = pe(-681, 13); B.house({ x: a.x, z: a.z, ry: a.face, w: 8, d: 6, fl: 1, gh: 2.6, wall: 'corr', c: 0xb9b6ae, front: { g: ['shopOpen', 'door'] }, roof: { k: 'gable', m: 'corr', c: 0xa8a49a, h: 1.1, ov: 0.8 } });
    K.nc(() => { for (let i = 0; i < 3; i++) { K.cyl(M.metal, 0.19, 0.19, 2.9, 2.6 + i * 0.55, 2.3, 3.5, { P: a.Pm, n: 8, c: 0xb4b8ba }); K.box(M.metal, 0.5, 0.14, 0.5, 2.6 + i * 0.55, 5.3, 3.5, { P: a.Pm, c: 0x9a9ea0 }); } }); q(a, 'tarpBlue', 4, 1.3, -5.6, 1.9, 1.5, { rx: -0.5 }); q(a, 'wire', 2.4, 1.8, -1.6, 0.9, 4.4, { c: 0xe8e8e8 }); q(a, 'redBanner', 1.6, 0.6, -1.6, 0.5, 4.44);
    H.cabinet(pe(-674.6, 6.9)); H.board(pe(-673.4, 9.8), 'sambi', 3.3, 1.65, 3.0, { bc: 0xf4f4f0, lit: true });
  }
  {
    // covered market: grey roof on steel columns, stalls with green awnings and white name boards in front
    const a = pe(-665, 19.2); H.hall(a, 32, 14, 4.3, { nx: 8, nz: 2, steel: true, pc: 0xb8bcbe, rc: 0xa9aba8, rh: 1.5, ov: 1.0, end: false, ps: 0.16 });
    q(a, 'tarpGreen', 6, 2, -13, 1, 7.1); for (const lx of [-6, 2, 10]) q(a, 'counter', 5, 2.2, lx, 1.1, -2, { lit: true }); K.nc(() => { for (const lx of [-9, 6]) K.cyl(M.metal, 0.22, 0.22, 2.6, lx, 3.6, 5.5, { P: a.Pm, n: 8, c: 0xb4b8ba }); });
    boxStall(pe(-666.2, 9.9), 4.2, 2.4, 2.8, 0x8a8880); { const s2 = pe(-662.4, 9.9); q(s2, 'tarpBlue', 2.5, 2.2, 0, 1.1, 1.4); K.nc(() => { const y = pe(-663.6, 8.7); K.cyl(M.metal, 0.03, 0.03, 3.6, y.x, 0, y.z, { n: 5, c: 0x9a9c9e }); H.q(y, 'yellowRed', 1.2, 0.9, 0, 3.2, 0.03, { lit: true }); }); }
    for (const [z, sign] of [[-658.4, 'white1'], [-653, 'white2']]) { const s = pe(z, 9.9); H.stall(s, 5, 3, 2.6, { rc: 0xa6a8a6, floor: false }); q(s, sign, 4.7, 1.25, 0, 3.25, 1.55, { lit: true }); H.awn(s, 0, 5, 2.55, 1.5, 1.9, 0.5, 0x3fae8a); q(s, 'counter', 4.7, 2.0, 0, 1.0, 1.2, { lit: true }); }
    slab(pe(-660, 10), M.conc, 22, 4, 0, 0, 0xcfcabd); H.light(L(a, 6, 10.5), 2.6, 0xffe6c0, 22, 18, 1); P.pool(pe(-656, 8.5).x, pe(-656, 8.5).z, 8, 0xffc080, 0.6, 0.11);
  }
  {
    // striped canopies with black shade-net walls, the yellow "suki" board; green tarp tents, long canopy over the yard
    boxStall(pe(-649.4, 10), 3.6, 2.0, 2.4, 0x2f9a72); q(pe(-649.4, 10), 'tarpBlue', 3.2, 0.9, 0, 0.5, 1.25);
    const c = pe(-642.4, 13.6); canopy(c, 13, 8.6, 3.0); q(c, 'mesh', 8, 2.2, -2.5, 1.1, 4.3); q(c, 'mesh', 8.6, 2.2, -6.5, 1.1, 0, { ry: -PI / 2 }); q(c, 'inside', 4.5, 2.2, 4.3, 1.1, 1.6, { lit: true });
    q(c, 'suki', 4.5, 1.55, 4.3, 3.0, 4.42, { lit: true }); K.box(M.paint, 4.5, 0.5, 0.1, 4.3, 1.75, 4.36, { P: c.Pm, c: 0xf2b23a }); q(c, 'redBanner', 2, 0.75, -3.5, 2.65, 4.36); { const p = L(c, 0, 1); col(p.x, p.z, 13, 7, c.face); }
    H.light(L(c, 4, 6), 2.6, 0xffe6c0, 18, 16);
    { const k = pe(-635.2, 10.6); boxStall(k, 2.2, 2.2, 1.8, 0xa9b0a8, M.paint); const t = pe(-630.4, 12.6); boxStall(t, 5, 2.3, 4, 0x2a9068); K.box(M.fabric, 5, 0.55, 3.3, 0, 2.3, 0, { P: t.Pm, c: 0x2a9068, r: 0.26 }); K.nc(() => { K.cyl(M.metal, 0.22, 0.22, 2.7, 2.9, 1.5, 1.3, { P: t.Pm, n: 8, c: 0xb4b8ba }); K.box(M.metal, 0.6, 0.16, 0.6, 2.9, 4.2, 1.3, { P: t.Pm, c: 0x9a9ea0 }); }); }
    slab(pe(-623.5, 16.5), M.conc, 26, 16, 0, 0, 0xcfcabd, 0.016); canopy(pe(-620.5, 15.6), 18, 5, 2.9);
    { const b = pe(-622.6, 10.2); boxStall(b, 2.6, 1.6, 2, 0x1c1c1e); K.nc(() => { for (const s of [-1.25, 1.25]) K.box(M.metal, 0.04, 2.8, 0.04, s, 0, 1.02, { P: b.Pm, c: 0xc8ccd0 }); }); q(b, 'redBanner', 2.6, 0.9, 0, 2.3, 1.03, { lit: true }); }
    { const p = pe(-614.4, 14); H.gazebo(p, p.face, 0xe2d6b8, 3.2); const p2 = pe(-613, 18.5); H.gazebo(p2, p2.face, 0xe2d6b8, 3.2); const k = pe(-613.4, 9.4); boxStall(k, 2.2, 1.5, 1.4, 0x2f9a72); }
    K.setFar(true); { const b = pe(-620, 46); B.house({ x: b.x, z: b.z, ry: b.face, w: 16, d: 10, fl: 1, gh: 4, c: 0xe8e2d4, far: true, roof: { k: 'gable', m: 'corr', c: 0xa8443a, h: 2 } }); const t = pe(-632, 76); for (let i = 0; i < 9; i++) K.cyl(M.paint, 2.3 - (i + 1) * 0.21, 2.3 - i * 0.21, 5, t.x, i * 5, t.z, { n: 4, c: i % 2 ? 0xf0efea : 0xd8362e }); K.cyl(M.metal, 0.05, 0.05, 5, t.x, 45, t.z, { n: 4, c: 0x9a9c9e }); } K.setFar(false);
  }
  // giant rain trees behind the east-side stalls (the canopy line over every roof), deeper rows as backdrop
  for (const [z, d, s] of [[-768, 26, 2.6], [-754, 24, 2.5], [-741, 27, 2.7], [-727, 26, 2.6], [-713, 23, 2.5], [-700, 25, 2.7], [-688, 22, 2.4], [-676, 30, 2.5]]) tree(pe(z, d), s, { n: 5 });
  K.setFar(true); for (const [z, d] of [[-762, 44], [-745, 42], [-728, 45], [-711, 40], [-694, 42], [-678, 46], [-662, 38], [-646, 36], [-655, 50], [-636, 34], [-624, 62], [-782, 48]]) tree(pe(z, d), 2.6, { far: true }); K.setFar(false);
  { const e = [-736, -692].map((z) => { const a = pe(z, 6.2); return P.pole(a.x, a.z, a.ry, { h: 8.8, lamp: 1 }); }); void e; }

  return { pois: [
    { name: 'Activity ground', thai: 'ลานจัดกิจกรรม', x: pw(-735, 20).x, z: -735, r: 16 },
    { name: 'Phakong food stalls', thai: 'ร้านอาหารริมถนนผากอง', x: pe(-712, 10).x, z: -712, r: 14 },
    { name: 'Covered market', thai: 'ตลาดสด', x: pe(-662, 14).x, z: -662, r: 14 },
    { name: 'Hot-pot bar kiosks', thai: 'หมูจุ่ม บาร์ช้างไฟ', x: pw(-652, 10).x, z: -652, r: 9 },
  ] };
}
