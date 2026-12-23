// Segment I, west side of Phakong Rd (north to south), poles, plot zones and the far background rows.
import * as THREE from 'three';
import { M4 } from '../kit.js';

const PI = Math.PI;

export function buildWest(E) {
  const { W, K, M, CUT, FA, B, P, col, rnd, pick, R, PH, IM, IL, U, T, L, fr, frZ, plot, sideM, poly, lightSpot, sOfZ, ES, V, XR, xrow } = E;
  const atZ = (z, off = 0) => { const sv = sOfZ(z); return PH.at(sv, PH.re ? PH.re(sv, off) : off); };   // surveyed offset -> today's cross-section
  const pt = (z, off, y = 0) => { const a = atZ(z, -ES * off); return V(a.x, y, a.z); }; // point west of the centreline
  const pe = (z, off, y = 0) => { const a = atZ(z, ES * off); return V(a.x, y, a.z); };
  const wallRun = (p, q, h, c, mat = M.plaster, th = 0.18, g = 0.4) => { const Lr = Math.hypot(q.x - p.x, q.z - p.z), ry = Math.atan2(q.x - p.x, q.z - p.z); K.wall(mat, th, h, Lr, (p.x + q.x) / 2, 0, (p.z + q.z) / 2, { ry, c, g }); col((p.x + q.x) / 2, (p.z + q.z) / 2, Math.max(0.3, th), Lr, ry); return ry; };

  /* --- W1: long single-storey shop under a red tiled roof (noodles / grilled chicken), tin awning, tree at the north end --- */
  {
    const a = plot(-1, [65.6, -615.6], [61.8, -597], 9.0), w = a.w, d = 6.5, H = 3.0, hw = w / 2;
    { // abuts segment H's park wall (which ends at z -613.5)
      T.solid(a, d, H, 0xe6dcc6);
      B.gable(M4(0, H, -d / 2, 0, a.Pm), w, d, 2.0, 0.9, M.tile, 0xb8584a, M.plaster, 0xe6dcc6, { barge: 0x8a8478 });
      T.skirt(a, -hw, hw, H - 0.15, 2.3, 0.55, 0xb09a7c, { m: 'corr' }); for (const u of [-hw + 0.2, -3, 3.5, hw - 0.2]) T.box(a, M.metal, 0.06, 2.3, 0.06, u, 0, 2.2, 0x8a8c8e);
      T.fa(a, 'roller', -hw + 0.6, -hw + 4.2, 0.05, 2.6, 0.04, 0xb9bcc0); T.fa(a, 'shopOpen', -hw + 4.8, 1.5, 0.05, 2.6, 0.04); T.fa(a, 'shopOpen', 2, hw - 4.2, 0.05, 2.6, 0.04); T.fa(a, 'roller', hw - 3.8, hw - 0.5, 0.05, 2.6, 0.04, 0xa8a294);
      K.quad(IM, 4.2, 0.85, a.sx * 4.2, 2.15, 2.25, { P: a.Pm, uv: [U.banners[0] + (U.banners[2] - U.banners[0]) * 0.8, U.banners[1], U.banners[2], U.banners[3]] }); T.box(a, M.paint, 3.2, 0.6, 0.05, -2.5, 1.9, 2.3, 0xf2efe6);
      { const c1 = L(a, -1.5, 2.9); P.cart(c1.x, c1.z, a.face + PI / 2, 0xc85a6a); const t = L(a, 2, 1.2); P.table(t.x, t.z, a.face, 1.2, 0.7, 0xb8bcc0); P.stool(L(a, 1.6, 1.9).x, L(a, 1.6, 1.9).z, 0xc8322a); P.stool(L(a, 2.5, 1.9).x, L(a, 2.5, 1.9).z, 0x2a62b8); const um = L(a, -7.5, 3.0); P.umbrella(um.x, um.z, 0x2f9a5a, 1.5); }
      T.scooters(a, 4.5, 7, 3.3, 2, -0.5); T.scooters(a, -6.5, -5, 3.4, 2, -0.6);
      P.tree(L(a, -hw + 2.5, 3.2).x, L(a, -hw + 2.5, 3.2).z, 1.0, { kind: 'mango', c: 0x6f8a4a }); P.potRow(L(a, -5, 2.2).x, L(a, -5, 2.2).z, L(a, -3, 2.2).x, L(a, -3, 2.2).z, 3, 1.1);
      P.pool(L(a, 0, 2).x, L(a, 0, 2).z, 7, 0xffd8a0, 0.6); lightSpot(L(a, 0, 2), 2.4, 0xffd8a0, 14, 12);
    }
  }
  /* --- the green lattice mast, transformer frame and gilded shrine between the shop and the bank --- */
  {
    const a = frZ(-594.2, 9.6, -1);
    const m = L(a, 0.6, -2.2); T.lattice(m.x, m.z, 30, 1.5, 0.7, [0x2f9a5a], 0.05, 2.5);
    { const p0 = L(a, -1.6, 0.4), p1 = L(a, -3.8, 0.4); for (const p of [p0, p1]) { K.cyl(M.conc, 0.1, 0.16, 9.6, p.x, 0, p.z, { n: 4, ry: PI / 4, c: 0xc9c4b8 }); col(p.x, p.z, 0.4, 0.4, 0); } for (const y of [4.6, 7.8, 9.0]) K.box(M.metal, 2.9, 0.1, 0.12, (p0.x + p1.x) / 2, y, (p0.z + p1.z) / 2, { ry: a.face + PI / 2, c: 0x8a8c88 }); K.box(M.paint, 1.2, 1.3, 0.9, (p0.x + p1.x) / 2, 4.7, (p0.z + p1.z) / 2, { ry: a.face + PI / 2, c: 0x8d9094, r: 0.1 }); }
    const s = L(a, 2.6, -1.2); K.box(M.conc, 1.5, 0.5, 1.5, s.x, 0, s.z, { ry: a.face, c: 0xf2efe6 }); P.spiritHouse(s.x, s.z, a.face);
  }
  /* --- W2: the bank: green bar fence between white posts, ATM kiosk, car park, white building with brown mansard gables --- */
  {
    const a = plot(-1, [58, -590], [47.5, -557.5], 8.3), w = a.w, hw = w / 2, GN = 0x2f9a5a, WH = 0xf4f3ee;
    T.slab(a, M.conc, -hw, hw, -17, -0.2, 0.03, 0xcfc9bc);
    const gate = [-5.5, 0.5];
    for (let u = -hw + 5.2, i = 0; u < hw - 0.5; u += 2.9, i++) {
      const u1 = Math.min(hw, u + 2.9); T.box(a, M.plaster, 0.42, 1.45, 0.42, u, 0, 0, WH, { r: 0.05 }); T.box(a, M.plaster, 0.5, 0.08, 0.5, u, 1.45, 0, WH);
      if (u + 1.4 > gate[0] && u + 1.4 < gate[1]) continue;
      T.box(a, M.plaster, u1 - u - 0.4, 0.3, 0.22, (u + u1) / 2, 0, 0, WH); for (const y of [0.45, 0.72, 0.99, 1.26]) T.box(a, M.paint, u1 - u - 0.4, 0.12, 0.06, (u + u1) / 2, y, 0, GN);
      const p = L(a, (u + u1) / 2, 0); col(p.x, p.z, u1 - u, 0.3, a.face);
    }
    T.box(a, M.plaster, 0.42, 1.45, 0.42, hw, 0, 0, WH, { r: 0.05 });
    for (const y of [0.3, 0.6, 0.9, 1.2]) T.box(a, M.paint, 3.6, 0.1, 0.05, gate[1] + 2.1, y, -0.45, GN); // gate slid open behind the fence
    T.box(a, M.paint, 1.0, 1.2, 0.5, gate[0] + 0.4, 0, 1.0, 0xf2f0ea, { rx: 0 }); for (const y of [0.25, 0.75]) T.box(a, M.paint, 1.05, 0.2, 0.06, gate[0] + 0.4, y, 1.26, 0xd8362e);
    // ATM kiosk at the north end: glass box, green frame, barrel canopy
    { const u = -hw + 2.4; T.box(a, M.conc, 5.4, 0.45, 3.2, u, 0, -1.3, 0xe6dfd0); T.solid(a, 2.2, 2.5, 0x2f8a52, { w: 4.6, u, z0: -0.4, y: 0.45 }); T.fa(a, 'glassFront', u - 2.2, u + 2.2, 0.5, 2.8, -0.36); for (const k of [-2.3, 0, 2.3]) T.box(a, M.paint, 0.16, 2.7, 0.16, u + k, 0.45, 0.5, GN);
      const g = new THREE.CylinderGeometry(1.7, 1.7, 5.2, 10, 1, true, 0, PI); g.rotateZ(PI / 2); g.rotateX(-PI / 2); g.scale(1, 0.45, 1); K.add(g, M.corr, M4(a.sx * u, 3.1, -0.9, 0, a.Pm), 0x8fd0a8); T.box(a, M.paint, 5.2, 0.22, 3.4, u, 3.0, -2.6, GN);
      for (let i = 0; i < 3; i++) T.box(a, M.conc, 3 + i * 0.4, 0.15, 0.4, u, 0.3 - i * 0.15, 0.5 + i * 0.4, 0xe6dfd0); lightSpot(L(a, u, 1), 2.6, 0xeafff0, 16, 12); P.pool(L(a, u, 1.5).x, L(a, u, 1.5).z, 5, 0xe0ffe8, 0.6); }
    // parked cars nose-in behind the fence, conifer at the south end, banner frame
    const CC = [0xf2f2f0, 0x24262a, 0xf2f2f0, 0xb8bcc0, 0xf2f2f0, 0x8a2a22, 0xf2f2f0];
    for (let i = 0; i < 7; i++) { const p = L(a, -2 + i * 2.9 + (i > 0 ? 1.5 : 0), -3.6); if (i === 0) continue; (i < 3 ? P.car : T.lowCar)(p.x, p.z, a.face + 0.5 * a.sx, i % 3 === 0 ? 'pickup' : 'sedan', CC[i]); }
    { const p = L(a, hw - 1.6, -3.4); K.cyl(M.bark, 0.14, 0.2, 2.2, p.x, 0, p.z, { n: 6 }); for (let i = 0; i < 5; i++) K.cone(M.leaf, 1.8 - i * 0.3, 1.9, p.x, 1.4 + i * 1.15, p.z, { n: 8, c: 0x3f6a3a }); col(p.x, p.z, 0.6, 0.6, 0); }
    T.sign(a, 'banners', hw - 12, hw - 6.5, 1.9, 3.1, -1.2, { bc: 0x2f9a5a, lit: false }); for (const u of [hw - 12, hw - 6.5]) T.box(a, M.metal, 0.07, 1.9, 0.07, u, 0, -1.25, 0x8a8c8e);
    // the building: two wings with steep brown mansard gables, recessed centre with white columns, green name box on top
    const z0 = -17, bw = 26, bd = 20, H = 7.4, BR = 0x6b4436, uc = -3;
    T.solid(a, bd, H, WH, { z0, w: bw, u: uc, g: 0.12 }); T.parapet(a, bd, H, WH, 0.9, { z0, w: bw, u: uc });
    for (const k of [-1, 1]) {
      const u = uc + k * 8.6; T.solid(a, 3, H + 0.2, WH, { z0: z0 + 3, w: 7.6, u, g: 0.12 });
      B.gable(M4(a.sx * u, 4.0, z0 + 1.4, PI / 2, a.Pm), 3.4, 7.8, 5.6, 0.25, M.tile, BR, M.tile, BR, { barge: WH, bargeW: 0.3, ridge: BR });
      T.fa(a, 'glass', u - 1.1, u + 1.1, 5.1, 6.9, z0 + 3.22); T.fa(a, 'glassFront', u - 3, u + 3, 0.4, 3.2, z0 + 3.04);
    }
    for (let i = 0; i < 4; i++) { const u = uc - 3.9 + i * 2.6; T.box(a, M.plaster, 0.4, H, 0.4, u, 0, z0 + 1.4, WH, { r: 0.05 }); }
    T.box(a, M.conc, 9.6, 0.25, 2.2, uc, 3.7, z0 + 1.1, WH); T.box(a, M.tile, 9.6, 1.0, 0.2, uc, 3.95, z0 + 2.1, BR);
    T.fa(a, 'glassFront', uc - 4.4, uc + 4.4, 0.3, 3.4, z0 + 0.04); for (let i = 0; i < 3; i++) T.fa(a, i === 1 ? 'glassLit' : 'glass', uc - 4 + i * 2.9, uc - 1.8 + i * 2.9, 4.9, 6.8, z0 + 0.04);
    T.box(a, M.paint, bw + 0.4, 0.5, 0.3, uc, H + 0.35, z0 + 0.1, GN); T.box(a, M.paint, 7, 2.0, 1.2, uc, H + 0.9, z0 - 2, GN, { r: 0.06 }); K.quad(IL, 2.6, 1.9, a.sx * uc, H + 1.9, z0 - 1.38, { P: a.Pm, uv: U.bank });
    // roadside name board on a pole
    { const p = L(a, gate[1] + 1.2, 0.9); K.cyl(M.metal, 0.07, 0.09, 5.4, p.x, 0, p.z, { n: 6, c: GN }); K.box(M.paint, 1.7, 2.3, 0.22, p.x, 3.3, p.z, { ry: a.face + PI / 2, c: GN, r: 0.05 }); for (const s of [1, -1]) K.quad(IL, 1.55, 1.15, 0, 4.9, s * 0.12, { P: M4(p.x, 0, p.z, a.face + PI / 2 + (s < 0 ? PI : 0)), uv: U.bank }); col(p.x, p.z, 0.4, 0.4, 0); }
    for (const [u, z] of [[-hw + 9, -9], [hw - 9, -11]]) { const p = L(a, u, z); K.cyl(M.metal, 0.06, 0.09, 6.5, p.x, 0, p.z, { n: 6, c: 0xb8bcc0 }); P.lampBox('white', 0.6, 0.1, 0.3, p.x, 6.5, p.z); P.halo(p.x, 6.4, p.z, 0.9, 0xeef4ff, 0.7); P.pool(p.x, p.z, 8, 0xe8f0ff, 0.4); }
    lightSpot(L(a, 0, -8), 5.5, 0xeef4ff, 22, 24);
    W.zones.push({ x: L(a, 0, -22).x, z: L(a, 0, -22).z, hw: hw + 2, hd: 24, ry: a.face });
  }
  /* --- W3: NW corner: two-storey yellow / green shophouse selling drums, tyres and tanks; huge blue hoarding on the roof --- */
  {
    const a = plot(-1, [43.9, -557.5], [39.8, -541.5], 10.2), w = a.w, d = 30, H = 7.2, hw = w / 2;
    T.solid(a, d, H, 0xe6d47a); T.parapet(a, d, H, 0xe6d47a, 0.5);
    T.box(a, M.plaster, w * 0.42, H - 3.6, 0.12, hw - w * 0.21, 3.6, 0.04, 0x9ccc52); T.box(a, M.plaster, w + 0.1, 3.5, 0.1, 0, 0, 0.03, 0xd8cfb8);
    T.slab(a, M.conc, -hw - 0.5, hw + 3, 0, 2.6, 0.12, 0xcfc8ba, 0.12);
    for (let i = 0; i < 4; i++) { const u = -hw + 0.3 + i * (w - 0.6) / 4; T.face(a, 'goods', u + 0.3, u + (w - 0.6) / 4 - 0.1, 0.1, 3.0, 0.1, { c: 0xa8a298 }); T.box(a, M.plaster, 0.4, 3.4, 0.4, u, 0, 0.12, 0xd8cfb8); if (i > 0 || 1) T.win(a, i === 2 ? 'glassLit' : 'glass', u + 2, 3.8, 0.11, { ww: 1.8, wh: 1.5, nosill: true }); }
    T.side(a, 1, 'goods', 0.3, 12, 0.1, 3.0, { n: 3, c: 0xa8a298 }); T.side(a, 1, 'foldGate', 12.5, 29, 0.1, 3.0, { fa: true, n: 4, c: 0xc8bfa8 }); for (let i = 0; i < 7; i++) { const Ps = sideM(a, 1, 0, 0.05); K.quad(M.fac, 1.7, 1.5, a.sx * (2.2 + i * 4.1), 5.4, 0, { P: Ps, uv: FA.glass }); }
    T.skirt(a, -hw, hw + 2.6, 3.55, 2.6, 0.55, 0xb9ae96, { m: 'corr' }); T.skirtSide(a, 1, -2.6, d, 3.55, 2.6, 0.55, 0xb9ae96, 'corr');
    T.face(a, 'banners', -hw, hw, 2.55, 3.05, 2.62, { n: 2, c: 0xf0d8a8 }); T.sign(a, 'tool', -hw + 0.6, -hw + 4.4, 3.75, 4.9, 0.2, { bc: 0xd42a26 });
    // goods on the apron
    K.nc(() => { for (let i = 0; i < 7; i++) { const p = L(a, -hw + 1 + (i % 4) * 0.7, 1.4 + (i > 3 ? 0.7 : 0)); P.barrel(p.x, p.z, 0x2a5fc8); } const t = L(a, 0.5, 1.6); P.tyres(t.x, t.z, 4); P.tyres(L(a, 1.2, 1.9).x, L(a, 1.2, 1.9).z, 3); for (let i = 0; i < 3; i++) { const p = L(a, 3 + i * 0.8, 1.8); K.box(M.paint, 0.55, 1.3, 0.3, p.x, 0, p.z, { ry: a.face + 0.2, c: i % 2 ? 0xd8362e : 0x2a62b8, rx: -0.15 }); } const k = L(a, hw - 1.2, 1.7); K.box(M.paint, 1.1, 1.15, 1.1, k.x, 0.15, k.z, { ry: a.face, c: 0xeef2f2, r: 0.12 }); K.box(M.metal, 1.2, 0.15, 1.2, k.x, 0, k.z, { ry: a.face, c: 0x8a8c8e }); P.crates(L(a, 5.5, 1.5).x, L(a, 5.5, 1.5).z, 4); });
    T.scooters(a, -2.5, -0.8, 3.4, 2, -0.5);
    // hoarding over the south end, facing the junction
    T.bill(M4(a.sx * (hw - 6.5), H, -3.5, a.sx * 0.42, a.Pm), 'billBlue', 13, 7, 1.0, { bc: 0x2a4aa0 });
    for (let i = 0; i < 4; i++) { const p0 = L(a, hw - 11 + i * 3, -2.2, H + 8.2), p1 = L(a, hw - 11 + i * 3, 0.2, H + 8.6); K.rod(M.metal, p0, p1, 0.03, { n: 3, c: 0x9a9c98 }); }
    lightSpot(L(a, 0, 3), 2.8, 0xffe0b0, 18, 16);
    xrow(-1, 1, a.off + d + 0.5, 76, [{ w: 12, c: 0xe9dfc6, fl: 2 }, { w: 9, c: 0xf2efe6, sign: 'ice' }, { w: 14, c: 0xd9d2c0, balc: true }]);
  }
  /* --- W4: SW corner: old three-storey block behind green steel cages, grey canopy, tool shop, empty sign frame on the roof --- */
  {
    const a = plot(-1, [35.8, -527], [29.8, -512.5], 8.5), w = a.w, d = 26, H = 10.2, hw = w / 2, OC = 0xd6c89c;
    T.solid(a, d, H, OC, { g: 0.4 }); T.parapet(a, d, H, OC, 0.5);
    for (const y0 of [3.8, 7.0]) { T.face(a, 'cage', -hw, hw, y0, y0 + 3.2, 0.9, { n: 2 }); T.box(a, M.conc, w + 0.9, 0.14, 0.95, -0.45, y0 - 0.1, 0.47, 0x9a958a); T.side(a, -1, 'cage', -0.9, d, y0, y0 + 3.2, { n: 4, out: 0.9 }); K.box(M.conc, d + 0.9, 0.14, 0.95, 0, y0 - 0.1, 0, { P: M4(a.sx * (-hw - 0.47), 0, -d / 2 + 0.45, PI / 2, a.Pm), c: 0x9a958a }); T.side(a, 1, 'oldWin', 0, d, y0, y0 + 3.1, { n: 4, out: 0.04 }); }
    T.box(a, M.conc, w + 2.2, 0.3, 2.0, -1.1, 3.3, 1.0, 0x9aa0a4, { r: 0.05 }); K.box(M.conc, d + 2, 0.3, 2.0, 0, 3.3, 0, { P: M4(a.sx * (-hw - 1.0), 0, -d / 2 + 1, PI / 2, a.Pm), c: 0x9aa0a4, r: 0.05 });
    T.face(a, 'goods', -hw + 0.3, hw - 0.3, 0.1, 3.1, 0.04, { n: 3, c: 0xa8a298 }); T.side(a, -1, 'goods', 0.3, 12, 0.1, 3.1, { n: 3, c: 0xa8a298 }); T.side(a, -1, 'foldGate', 12.5, d - 0.5, 0.1, 3.0, { fa: true, n: 3, c: 0xb8a890 });
    for (let i = 0; i <= 3; i++) T.box(a, M.plaster, 0.45, 3.3, 0.45, -hw + i * w / 3, 0, 0.05, 0xb9ae90);
    T.face(a, 'banners', -1, hw, 2.5, 3.3, 2.05, { n: 2 }); T.tarp(a, -hw + 2, -hw + 6.5, 3.2, 1.2, 1.4, 0xe9e6de, 1.9);
    { const Ps = sideM(a, -1, 0, 2.02); K.quad(IL, 4.4, 1.15, -a.sx * 2.6, 3.0, 0, { P: Ps, uv: U.tool }); K.quad(IM, 6, 0.8, -a.sx * 9, 2.9, 0, { P: Ps, uv: U.banners }); }
    K.nc(() => { for (let i = 0; i < 5; i++) { const p = L(a, 5.5 + (i % 3) * 0.7, 1.2 + (i > 2 ? 0.7 : 0)); P.barrel(p.x, p.z, 0x2a5fc8); } for (let i = 0; i < 4; i++) { const p = L(a, 3 + (i % 2) * 0.7, 1.5 + (i >> 1) * 0.7); K.cyl(M.metal, 0.3, 0.27, 0.6, p.x, 0, p.z, { n: 9, c: 0xc8ccd0 }); } for (let i = 0; i < 4; i++) { const p = L(a, -4 + i * 0.7, 1.6); K.box(M.paint, 0.5, 1.25, 0.28, p.x, 0, p.z, { ry: a.face + 0.3, c: i % 2 ? 0xd8362e : 0x2a62b8, rx: -0.15 }); } const tb = L(a, 1, 1.8); P.table(tb.x, tb.z, a.face, 1.4, 0.8, 0x4a78c8); });
    // utility cabinet on the corner with hazard stripes, scooter
    { const p = L(a, -hw + 1.2, 3.6); K.box(M.conc, 1.3, 0.25, 0.9, p.x, 0, p.z, { ry: a.face, c: 0xf2b61a }); K.box(M.paint, 0.9, 2.1, 0.6, p.x, 0.25, p.z, { ry: a.face, c: 0xb9bcb4, r: 0.05 }); col(p.x, p.z, 1.2, 0.9, a.face); const s = L(a, -hw - 1.6, 2.4); T.moped(s.x, s.z, a.face + 2.6, 0xe8e6e0); }
    // empty hoarding frame on the roof
    K.nc(() => { const Pb = M4(a.sx * (-hw + 4), H, -3, a.sx * 0.5, a.Pm); for (const x of [-3.5, 0, 3.5]) { K.box(M.metal, 0.12, 6.5, 0.12, x, 0, 0, { P: Pb, c: 0x7a4a3a }); K.rod(M.metal, V(x, 0, -2).applyMatrix4(Pb), V(x, 4.5, 0).applyMatrix4(Pb), 0.04, { n: 4, c: 0x7a4a3a }); } for (const y of [2.2, 4.3, 6.4]) K.box(M.metal, 7.2, 0.1, 0.1, 0, y, 0, { P: Pb, c: 0x7a4a3a }); });
    P.pool(L(a, 0, 3).x, L(a, 0, 3).z, 8, 0xffe0b0, 0.5); lightSpot(L(a, 0, 3), 2.8, 0xffe0b0, 18, 16);
    xrow(-1, -1, a.off + d + 0.5, 76, [{ w: 8, c: 0xee8a52, fl: 3 }, { w: 8, c: 0xe9c9a3, fl: 3, balc: true }, { w: 7, c: 0xe8a898, fl: 3 }, { w: 12, c: 0xf2efe6, fl: 2, sign: 'laundry' }]);
  }
  /* --- W5: the empty lot: bare earth behind a line of concrete posts and wire, grey block wall along its north and west sides --- */
  {
    const zN = -511.6, zS = -467.5, back = 50;
    poly(M.ground, [pt(zN, 7.95), pt(zN, back), pt(zS + 14, back), pt(zS, 26), pt(zS, 7.95)], 0.03, 0xcbb490);
    poly(M.ground, [pt(zN, 7.95), pt(zN, 11.5), pt(zS, 11.5), pt(zS, 7.95)], 0.045, 0xd2b08a);
    K.nc(() => { const n = 18; for (let i = 0; i <= n; i++) { const p = pt(zN + (zS - zN) * i / n, 11.8); K.box(M.conc, 0.12, 1.25, 0.12, p.x, 0, p.z, { c: 0xc9c4b8 }); } for (const y of [0.45, 0.8, 1.15]) K.rod(M.wire, pt(zN, 11.8, y), pt(zS, 11.8, y), 0.008, { n: 3 }); for (let i = 0; i <= 6; i++) { const p = pt(zS, 11.8 + i * 2.4); K.box(M.conc, 0.12, 1.25, 0.12, p.x, 0, p.z, { c: 0xc9c4b8 }); } });
    { const p = pt((zN + zS) / 2, 11.8); col(p.x, p.z, 0.2, Math.abs(zS - zN) * 1.06, PH.at(sOfZ(-490)).ry); }
    wallRun(pt(zN - 0.4, 15), pt(zN - 0.4, back), 2.0, 0xb9b5a8); wallRun(pt(zN - 0.4, 9.2), pt(zN - 0.4, 15), 3.0, 0x8a5a48, M.corr, 0.1, 0); wallRun(pt(zN, back), pt(zS + 14, back), 1.9, 0xb9b5a8);
    K.quad(IM, 2.2, 1.3, pt(zN + 0.1, 16).x, 1.3, pt(zN + 0.1, 16).z, { ry: PH.at(sOfZ(-500)).ry + PI, uv: U.clinic, c: 0xe6e2d6 });
    P.grassLine(pt(zN, 11.4).x, pt(zN, 11.4).z, pt(zS, 11.4).x, pt(zS, 11.4).z, 26, 0.45); P.grassLine(pt(zN + 6, 20).x, pt(zN + 6, 20).z, pt(zS, 30).x, pt(zS, 30).z, 20, 0.5);
    for (const [z, o, s, k] of [[-474, 33, 1.5, 'rain'], [-481, 43, 1.4, 'rain'], [-470, 24, 1.2, 'mango'], [-492, 47, 1.2, 'mango'], [-466, 40, 1.5, 'rain']]) { const p = pt(z, o); P.tree(p.x, p.z, s, { kind: k, c: pick([0x5c8540, 0x6f9440, 0x557c3c]) }); }
    for (let i = 0; i < 8; i++) { const p = pt(rnd(zN + 3, zS - 2), rnd(13, 20)); P.bush(p.x, p.z, rnd(0.6, 1.1), rnd(0.4, 0.7), 'fern', 0xb8c878); }
    { const p = pt(-492, 9.6); T.lowCar(p.x, p.z, PH.at(sOfZ(-492)).ry, 'sedan', 0x9a9a8a); }
    W.zones.push({ x: pt((zN + zS) / 2, 30).x, z: pt((zN + zS) / 2, 30).z, hw: 23, hd: 24, ry: PH.at(sOfZ(-490)).ry });
  }
  /* --- W6: moat remnant (lotus, bushes, blue water pipe on the culvert), big trees, and the old brick city wall --- */
  {
    const e0 = pt(-441.2, 9.2), dir = V(-0.86, 0, -0.51).normalize(), nrm = V(-dir.z, 0, dir.x), ry = Math.atan2(dir.x, dir.z), BRK = 0xffcfa4;
    // the wall: stepped ruined end near the road, then 3.3 m high, 2.6 m thick, running WNW behind the lot
    const seg = (t0, t1, h, th = 2.6) => { const m = e0.clone().addScaledVector(dir, (t0 + t1) / 2); K.wall(M.brick, th, h, t1 - t0, m.x, 0, m.z, { ry, c: BRK, g: 0.3, r: 0.06 }); col(m.x, m.z, th, t1 - t0, ry); };
    seg(0, 1.3, 0.7, 3.4); seg(1.3, 2.6, 1.4, 3.2); seg(2.6, 3.9, 2.1, 3.0); seg(3.9, 5.2, 2.8, 2.8); let t = 5.2; while (t < 86) { const l = rnd(7, 11); seg(t, t + l, 3.3 + rnd(-0.25, 0.25), 2.6 + rnd(-0.15, 0.15)); t += l; }
    K.nc(() => { for (let i = 0; i < 9; i++) { const m = e0.clone().addScaledVector(dir, 0.6 + i * 0.55).addScaledVector(nrm, -1.9 + (i % 2) * 0.2); K.box(M.brick, 1.0, 0.25 + i * 0.22, 0.7, m.x, 0, m.z, { ry, c: 0xf2c098 }); } for (let i = 0; i < 12; i++) { const m = e0.clone().addScaledVector(dir, rnd(6, 80)); K.quad(M.cut, rnd(0.8, 1.3), 0.5, m.x, 3.5, m.z, { ry: rnd(0, 3), uv: CUT.tufts || CUT.grass, c: 0xb8c878 }); } });
    W.zones.push({ x: e0.x + dir.x * 43, z: e0.z + dir.z * 43, hw: 5, hd: 45, ry });
    // information board on two posts in front of the wall end
    { const p = pt(-441.4, 8.4); for (const k of [-0.75, 0.75]) K.box(M.paint, 0.1, 2.0, 0.1, p.x + Math.cos(ry) * k * 0, p.z + k, 0, { c: 0x1c1c1c }); K.box(M.paint, 1.6, 1.25, 0.08, p.x, 0.75, p.z, { ry: PI / 2, c: 0x1c1c1c }); K.quad(IM, 1.45, 1.1, p.x + 0.05, 1.37, p.z, { ry: PI / 2, uv: U.info }); col(p.x, p.z, 0.3, 1.7, 0); }
    // dirt lane along the south face of the wall, pale-pink paved strip, tree
    { const a0 = pt(-437.4, 7.95), a1 = pt(-441.0, 7.95); poly(M.ground, [a0, a1, a1.clone().addScaledVector(dir, 60).addScaledVector(nrm, -2), a0.clone().addScaledVector(dir, 60).addScaledVector(nrm, -6.5)], 0.04, 0xd9b48c); const m = a0.clone().addScaledVector(dir, 14).addScaledVector(nrm, -2.6); K.nc(() => K.box(M.pave, 2.2, 0.03, 9, m.x, 0.04, m.z, { ry, c: 0xe8b8a8 })); const tp = e0.clone().addScaledVector(dir, 14).addScaledVector(nrm, -2.6); P.tree(tp.x, tp.z, 1.3, { kind: 'mango', c: 0x6f9440 }); W.zones.push({ x: a0.x + dir.x * 30, z: a0.z + dir.z * 30 + 2, hw: 4, hd: 31, ry }); }
    // moat / ditch north of the wall
    poly(M.leaf, [pt(-445, 8.6), pt(-447.5, 30), pt(-459, 36), pt(-459.5, 8.6)], 0.04, 0x5f7a44); poly(M.ground, [pt(-441.5, 12.5), pt(-445, 8.6), pt(-447.5, 30), pt(-455, 44), pt(-449, 44)], 0.035, 0xd6b88a);
    for (let i = 0; i < 16; i++) { const p = pt(rnd(-458.5, -446), rnd(9.6, 30)); P.bush(p.x, p.z, rnd(1.0, 1.8), rnd(0.45, 0.9), i % 3 ? 'fern' : 'bush', pick([0x9cc468, 0xb8d880, 0x86b04a])); }
    { const p0 = pt(-459.8, 8.2), p1 = pt(-453.2, 8.2), m = p0.clone().add(p1).multiplyScalar(0.5); K.box(M.conc, 0.3, 0.55, p0.distanceTo(p1), m.x, 0, m.z, { ry: Math.atan2(p1.x - p0.x, p1.z - p0.z), c: 0xc4bfb2 }); col(m.x, m.z, 0.4, p0.distanceTo(p1), Math.atan2(p1.x - p0.x, p1.z - p0.z));
      const b0 = pt(-460.2, 8.9, 0.95), b1 = pt(-449.5, 13.8, 0.5); K.rod(M.paint, b0, b1, 0.12, { n: 7, c: 0x2a55c8 }); K.cyl(M.paint, 0.2, 0.2, 0.28, b0.x, 0.82, b0.z, { n: 8, c: 0x2a55c8 }); for (const k of [0.25, 0.7]) { const s = b0.clone().lerp(b1, k); K.box(M.conc, 0.3, s.y, 0.3, s.x, 0, s.z, { c: 0xc4bfb2 }); } }
    for (const [z, o, s, k, c] of [[-447, 21, 1.5, 'rain', 0x5c8540], [-452.5, 30, 1.6, 'rain', 0x4f8a3a], [-457, 17, 1.2, 'mango', 0x6f9440], [-446, 34, 1.3, 'mango', 0x557c3c], [-462.5, 22, 1.2, 'mango', 0x6f9440]]) { const p = pt(z, o); P.tree(p.x, p.z, s, { kind: k, c }); }
    // dracaena / palm clump and the white notice on posts at the lot corner
    { const p = pt(-463.2, 11.2); P.palm(p.x, p.z, 5.2, { areca: true }); P.palm(p.x - 1.2, p.z - 0.8, 4.2, { areca: true }); P.banana(p.x - 0.6, p.z + 1.2, 1.2); P.bush(p.x + 0.8, p.z + 0.6, 1.6, 1.3, 'fern', 0x9cc468);
      const q = pt(-465.3, 9.4), fy = PH.at(sOfZ(-465)).ry - PI / 2 * ES; for (const k of [-0.7, 0.7]) K.box(M.conc, 0.1, 2.3, 0.1, q.x, 0, q.z + k, { c: 0xc9c4b8 }); K.box(M.paint, 1.7, 1.0, 0.04, q.x, 1.25, q.z, { ry: PI / 2, c: 0xf4f2ea }); K.box(M.paint, 1.5, 0.22, 0.05, q.x, 1.9, q.z, { ry: PI / 2, c: 0x2a55c8 }); }
    W.zones.push({ x: pt(-452, 22).x, z: pt(-452, 22).z, hw: 15, hd: 9, ry: PH.at(sOfZ(-452)).ry });
  }
  /* --- W8: building-materials store: open ground floor on blue steel posts, green banners, faded pink / grey sheet fascia --- */
  {
    const a = plot(-1, [4.6, -437.2], [3.4, -417], 8.3), w = a.w, d = 20, H = 7.6, hw = w / 2, BL = 0x2a55b8;
    T.solid(a, d - 0.6, H, 0xbdb6a8, { z0: -0.6 }); T.slab(a, M.conc, -hw, hw, -0.6, 2.4, 0.1, 0xcac4b6, 0.1);
    T.face(a, 'goods', -hw + 0.3, hw - 0.3, 0.1, 3.5, -0.55, { n: 4, c: 0x9a948a }); for (let i = 0; i <= 5; i++) T.box(a, M.metal, i % 5 ? 0.9 : 0.3, 3.5, 0.14, -hw + 0.15 + i * (w - 0.3) / 5, 0.1, -0.1, BL);
    T.face(a, 'pinkBand', -hw, hw, 4.5, H + 0.3, 0.25, { n: 2 }); T.box(a, M.corr, w + 0.2, 3.5, 0.5, 0, 4.4, -0.05, 0xc9b6aa); T.face(a, 'hard', -hw, hw - 3, 3.4, 4.6, 0.35, { n: 2 }); T.box(a, M.fabric, 3.2, 1.2, 0.04, hw - 1.6, 3.4, 0.36, 0xe6f0f6);
    T.box(a, M.fabric, 3.2, 2.6, 0.05, -hw + 1.2, 5.0, 0.4, 0x9a9c9a); T.side(a, -1, 'pinkBand', -0.3, 8, 4.5, H + 0.3, { out: 0.06 }); T.side(a, -1, 'hard', -0.3, 5.7, 3.4, 4.6, { out: 0.08 }); T.side(a, -1, 'roller', 0.6, 5.4, 0.1, 3.3, { n: 2, c: 0xf2f0ea });
    // rusty lean-to down the lane side
    K.box(M.corr, 0.1, 3.0, 11, 0, 0, 0, { P: M4(a.sx * (-hw - 0.1), 0, -14, 0, a.Pm), c: 0x9a9488 }); B.awning(M4(-a.sx * 5.6, 3.2, 0, 0, sideM(a, -1, -14, 0)), 11, 2.4, 0.5, M.corr, 0x9a8a78, { brackets: false });
    K.nc(() => { for (let i = 0; i < 2; i++) { const p = L(a, -2.5 + i * 3.2, 1.6); K.box(M.teak, 1.25, 0.14, 2.45, p.x, 0, p.z, { ry: a.face + PI / 2, c: 0xa88a68 }); K.box(M.paint, 1.22, 0.9 - i * 0.3, 2.42, p.x, 0.14, p.z, { ry: a.face + PI / 2, c: 0xf2f2ee }); } for (let i = 0; i < 3; i++) { const p = L(a, 4.6 + i * 0.5, 1.2); const g = new THREE.TorusGeometry(0.42, 0.09, 5, 12); K.add(g, M.paint, M4(p.x, 0.5, p.z, a.face + 0.3, null, 0.25), 0x16181a); } for (let i = 0; i < 4; i++) { const p = L(a, -6 + (i % 2) * 0.55, 1.2 + (i >> 1) * 0.5); K.cyl(M.paint, 0.2, 0.16, 0.34, p.x, 0, p.z, { n: 8, c: pick([0x4a6a9a, 0x8a8c8e, 0x2a55b8]) }); } const tb = L(a, 7.4, 1.4); K.box(M.paint, 1.6, 0.55, 0.8, tb.x, 0, tb.z, { ry: a.face, c: 0xe9e6de }); });
    T.box(a, M.paint, 1.5, 2.9, 0.06, -hw + 0.9, 0.1, 0.5, 0xe8b23a);
    lightSpot(L(a, 0, 2.5), 3, 0xfff0d0, 20, 16); P.pool(L(a, 0, 2.5).x, L(a, 0, 2.5).z, 8, 0xfff0d0, 0.5);
  }
  /* --- W9a: cream three-storey shophouse: three roller shutters between maroon tiled piers, wide steps, red roof-terrace rail --- */
  {
    const a = plot(-1, [3.4, -417], [2.0, -405.6], 8.6), w = a.w, d = 14, H = 10.0, hw = w / 2, CR = 0xecdcb4, MR = 0x8f3a36;
    T.solid(a, d, H - 3, CR); T.solid(a, d - 2.6, 3, CR, { z0: -2.6, y: H - 3, col: false }); T.box(a, M.conc, w + 0.6, 0.2, 1.3, 0, H - 3.1, 0.35, 0xe2d2aa);
    K.quad(M.cut, w, 1.0, 0, H - 2.4, 0.9, { P: a.Pm, uv: CUT.rail, c: 0xc84a48 }); B.awning(M4(0, H + 0.5, -2.6, 0, a.Pm), w + 0.4, 1.8, 0.4, M.corr, 0x8a8478, { brackets: false });
    for (let i = 0; i < 4; i++) T.box(a, M.conc, w + 0.2, 0.19, 2.6 - i * 0.42, 0, i * 0.19, 1.3 - i * 0.21, 0xd6cfbe);
    for (let i = 0; i < 3; i++) { const u0 = -hw + 0.5 + i * (w - 0.5) / 3; T.face(a, 'roller', u0, u0 + (w - 0.5) / 3 - 0.5, 0.76, 3.9, 0.04); }
    for (let i = 0; i <= 3; i++) T.box(a, M.paint, 0.5, 3.2, 0.3, -hw + 0.25 + i * (w - 0.5) / 3, 0.76, 0.1, MR, { r: 0.03 });
    T.box(a, M.plaster, w + 0.5, 0.5, 1.0, 0, 3.95, 0.3, 0xe2d2aa, { r: 0.05 });
    T.fa(a, 'vent', -hw + 1.2, -hw + 3.2, 5.3, 6.1, 0.04, 0xe9dcc0); T.fa(a, 'vent', hw - 3.2, hw - 1.2, 5.3, 6.1, 0.04, 0xe9dcc0); K.cyl(M.paint, 0.42, 0.42, 0.08, L(a, 0.6, 0.05).x, 5.3, L(a, 0.6, 0.05).z, { n: 14, rx: PI / 2, ry: a.face, c: 0x7a3a34 });
    for (const u of [-2.5, 2.5]) T.win(a, 'glass', u, H - 3 + 0.1, -2.6, { ww: 1.8, wh: 1.4, nosill: true });
    { const p = L(a, -hw - 0.3, 3.0); K.cyl(M.metal, 0.06, 0.08, 6.2, p.x, 0, p.z, { n: 6, c: 0xa0a4a6 }); K.box(M.paint, 1.5, 1.5, 0.16, p.x, 6.2, p.z, { ry: a.face + PI / 2, c: 0xf2f2ee, r: 0.04 }); for (const s of [1, -1]) K.quad(IL, 1.35, 1.0, 0, 6.95, s * 0.09, { P: M4(p.x, 0, p.z, a.face + PI / 2 + (s < 0 ? PI : 0)), uv: U.bank }); col(p.x, p.z, 0.4, 0.4, 0); }
    { const p = L(a, 2, 4.2); P.car(p.x, p.z, a.face + PI / 2 - 0.05, 'pickup', 0xf2f0ea); }
  }
  /* --- W9b: white sheet-clad shop with a full glass front and green lettering (health products), terracotta apron --- */
  {
    const a = plot(-1, [2.0, -405.6], [0.6, -394.2], 8.9), w = a.w, d = 15, H = 7.6, hw = w / 2;
    T.solid(a, d, H, 0xeceeec, { g: 0.1 }); T.slab(a, M.pave, -hw, hw + 12, 0, 3.4, 0.3, 0xd8845e, 0.3); T.box(a, M.conc, w + 12, 0.15, 0.4, 6, 0, 3.6, 0xc8704e);
    T.face(a, 'zshop', -hw, hw, 4.3, H, 0.05, { n: 2 }); T.box(a, M.paint, w + 0.3, 1.2, 0.9, 0, 3.2, 0.45, 0xf0f1ef, { r: 0.05 }); T.face(a, 'zname', -4, 2.5, 3.25, 4.35, 0.92, { lit: true }); T.box(a, M.ceil, w, 0.04, 0.9, 0, 3.18, 0.45);
    T.fa(a, 'glassFront', -hw + 0.3, -1.3, 0.3, 3.15, 0.04); T.fa(a, 'glassFront', -1.2, 2.6, 0.3, 3.15, 0.04); T.fa(a, 'door', 2.8, 4.0, 0.3, 3.1, 0.04, 0xffffff); T.box(a, M.paint, 1.4, 2.9, 0.7, hw - 0.8, 0.3, 0.35, 0xf4f4f2);
    T.side(a, -1, 'zshop', 0, d, 3.2, H, { n: 3 }); T.side(a, 1, 'zshop', 0, d, 3.2, H, { n: 3 });
    P.potRow(L(a, hw - 1.5, 1.6).x, L(a, hw - 1.5, 1.6).z, L(a, hw - 0.2, 2.6).x, L(a, hw - 0.2, 2.6).z, 3, 1.2); T.scooters(a, 3.5, 5, 3.9, 2, -0.6);
    P.pool(L(a, -1, 2.5).x, L(a, -1, 2.5).z, 7, 0xf0fff2, 0.6); lightSpot(L(a, -1, 2.5), 2.6, 0xf2fff4, 20, 15, 1);
  }
  /* --- W9c: electrical / lighting shop: open glass front full of goods, huge green-white-red board across the upper storey --- */
  {
    const a = plot(-1, [0.6, -394.2], [-0.8, -382.6], 8.9), w = a.w, d = 15, H = 8.0, hw = w / 2;
    T.solid(a, d, H, 0xe4e2dc, { g: 0.15 });
    T.face(a, 'goods', -hw + 0.3, hw - 0.3, 0.3, 3.2, 0.04, { n: 3, c: 0xfff4e0, lit: true }); for (let i = 0; i <= 3; i++) T.box(a, M.paint, 0.22, 3.0, 0.22, -hw + 0.2 + i * (w - 0.4) / 3, 0.3, 0.1, 0xf0f0ee);
    T.box(a, M.paint, w + 0.3, 0.75, 1.0, 0, 3.25, 0.5, 0xd8d6d0, { r: 0.05 }); T.box(a, M.ceil, w, 0.04, 1.0, 0, 3.22, 0.5);
    K.box(M.paint, w + 0.4, 4.1, 0.14, 0, 4.0, 0.75, { P: a.Pm, c: 0xd8d6d0, rx: -0.12 }); K.quad(IL, w + 0.2, 3.9, 0, 6.05, 1.08, { P: a.Pm, uv: U.billElec, rx: -0.12 });
    for (let i = 0; i < 4; i++) { const p0 = L(a, -hw + 1.5 + i * 2.8, 0.9, H + 0.3), p1 = L(a, -hw + 1.5 + i * 2.8, 2.2, H + 0.6); K.rod(M.metal, p0, p1, 0.025, { n: 3, c: 0x9a9c98 }); }
    T.side(a, 1, 'awnW', 0, d, 3.2, H, { n: 4, c: 0xdedcd6 });
    { const p = L(a, 1, 4.6); T.lowCar(p.x, p.z, a.face - PI / 2 + 0.04, 'sedan', 0xc8ccd0); }
    P.pool(L(a, 0, 2.5).x, L(a, 0, 2.5).z, 7, 0xfff4e0, 0.6); lightSpot(L(a, 0, 2.5), 2.6, 0xfff4e0, 22, 15, 1);
  }
  /* --- W10: old timber noodle shop under a rusty hipped tin roof, green tarps, brown bar fence on concrete posts --- */
  {
    const a = plot(-1, [-1.2, -381.6], [-2.9, -367.2], 9.2), w = a.w, d = 8, H = 2.8, hw = w / 2, c0 = L(a, 0, -d / 2);
    if (W.free({ x: c0.x, z: c0.z, hw: w / 2 - 0.4, hd: d / 2 - 0.3, ry: a.face }, 0.05, -20)) {
      T.solid(a, d, H, 0x7a5a42, { m: 'teak', g: 0.2 }); T.hip(a, d, H, 2.0, 1.4, 0xb0603c, { m: 'corr' });
      T.fa(a, 'teakOpen', -hw + 0.5, -1, 0.05, 2.5, 0.04); T.fa(a, 'shutter', 3, 4.4, 0.9, 2.3, 0.04);
      for (const [u0, u1] of [[-0.6, 2.6], [4.6, hw - 0.3]]) T.box(a, M.fabric, u1 - u0, 2.2, 0.04, (u0 + u1) / 2, 0.5, 0.5, 0x3f9a78);
      for (let u = -hw; u < hw - 0.3; u += 2.4) { T.box(a, M.conc, 0.3, 1.5, 0.3, u, 0, 1.2, 0xd8d2c4); if (u > -hw + 2 && u < -hw + 4.5) continue; K.quad(M.cut, 2.1, 1.25, a.sx * (u + 1.2), 0.7, 1.2, { P: a.Pm, uv: CUT.rail, c: 0x7a4a34 }); }
      { const p = L(a, 0, 1.2); col(p.x, p.z, w, 0.3, a.face); }
      T.box(a, M.paint, 0.55, 1.5, 0.04, 1, 0.3, 1.3, 0xf4e6a8); T.box(a, M.paint, 0.9, 0.7, 0.04, 4.6, 0.6, 1.3, 0xf2e24a); T.box(a, M.paint, 1.0, 0.8, 0.04, 3.4, 0.5, 1.3, 0x6aa8d8);
      P.potRow(L(a, -hw + 0.6, 1.9).x, L(a, -hw + 0.6, 1.9).z, L(a, hw - 0.6, 1.9).x, L(a, hw - 0.6, 1.9).z, 6, 1.2); T.scooters(a, -hw + 2.4, -hw + 3.8, 0.4, 2, -0.6); P.bush(L(a, 2, 2.1).x, L(a, 2, 2.1).z, 1.2, 1.2, 'fern', 0x9cc468);
      lightSpot(L(a, -3, 1), 2.2, 0xffc890, 12, 10);
    }
  }

  /* ---------- poles and the heavy cable bundles ---------- */
  {
    const mk = (z, off, side, o = {}) => { const a = atZ(z, ES * side * off); return P.pole(a.x, a.z, a.ry, o); };
    const west = [mk(-493.2, 5.4, -1, { h: 9.6 }), mk(-515, 5.9, -1, { lamp: 1 }), mk(-549, 6.4, -1, { lamp: 1 }), mk(-571, 5.5, -1, { lamp: 1 }), mk(-599, 5.6, -1, { lamp: 1 }), mk(-612, 5.6, -1, {})];
    P.stringLine(west);
    const east = [mk(-372, 5.6, 1, { h: 9 }), mk(-402.5, 5.6, 1, { h: 9, lamp: -1 }), mk(-427, 5.6, 1, { h: 9 }), mk(-461, 5.8, 1, { h: 9, lamp: -1 }), mk(-497, 5.5, 1, { h: 9 }), mk(-521, 6.2, 1, { h: 9, lamp: -1 }), mk(-576, 6.0, 1, { h: 9 }), mk(-610.5, 6.4, 1, { h: 9, lamp: -1 })];
    P.stringLine(east, { tele: 3 });
    // extra telecom bundles on the west run (the real street carries dozens of lines)
    const all = []; for (let z = -369; z > -480; z -= 31) all.push({ x: atZ(z, -ES * 5.1).x, z: atZ(z, -ES * 5.1).z }); for (const p of west) all.push(p);
    K.nc(() => { for (let i = 0; i < all.length - 1; i++) for (let k = 0; k < 5; k++) K.cable(M.wire, V(all[i].x + 0.15, 6.3 + k * 0.22, all[i].z), V(all[i + 1].x + 0.15, 6.3 + k * 0.22, all[i + 1].z), 0.6 + k * 0.12 + rnd(0, 0.2), 0.03, 6); });
  }
  // parked vehicles along the kerb
  for (const [z, off, sd, kind, c] of [[-603, 3.4, -1, 'sedan', 0xc8ccd0], [-609, 3.4, -1, 'pickup', 0xb8bcc0], [-560, 3.5, 1, 'pickup', 0x24262a], [-486, 3.5, 1, 'pickup', 0xf2f2f0], [-470, 3.5, -1, 'sedan', 0x9a9a8a]]) { const a = PH.at(sOfZ(z), ES * sd * off); if (W.free({ x: a.x, z: a.z, hw: 1, hd: 2.4, ry: a.ry }, 0.1, -20)) T.lowCar(a.x, a.z, a.ry + (sd < 0 ? 0 : PI), kind, c); }

  /* ---------- plot zones: keep the generic filler out of the surveyed corridor ---------- */
  for (let z = -366; z > -613; z -= 9) for (const sd of [-1, 1]) { const a = PH.at(sOfZ(z), ES * sd * 22); W.zones.push({ x: a.x, z: a.z, hw: 14.5, hd: 5.2, ry: a.ry + PI / 2 }); }
  { const p = pe(-441, 30); W.zones.push({ x: p.x, z: p.z, hw: 24, hd: 18, ry: PH.at(sOfZ(-441)).ry + PI / 2 }); const q = pe(-392, 24); W.zones.push({ x: q.x, z: q.z, hw: 18, hd: 12, ry: 0 }); }

  /* ---------- background: second rows and trees behind the frontage (not individually surveyed) ---------- */
  K.setFar(true);
  const PAST = [0xefe6d6, 0xf2e2b8, 0xd9e6d8, 0xf0cdb4, 0xd8dee2, 0xe8d9c4, 0xf4f0e8, 0xdcd6c6];
  for (let gx = -90; gx < 150; gx += 14) for (let gz = -612; gz < -362; gz += 14) {
    const x = gx + rnd(-3, 3), z = gz + rnd(-3, 3), q = PH.near(x, z);
    if (q.d < 37 || q.d > 105) continue;
    if (z > -447 && x > -172 && x < 140) continue;        // the generic grid in street.js covers this part
    if (XR.near(x, z).d < 22) continue;
    const big = R() < 0.3, w = big ? rnd(12, 18) : rnd(7, 11), d = big ? rnd(10, 14) : rnd(7, 10), ry = PH.at(q.s).ry + pick([0, PI / 2, PI, -PI / 2]) + rnd(-0.1, 0.1);
    if (!W.free({ x, z, hw: w / 2 + 1.2, hd: d / 2 + 1.2, ry }, 0.5, 2.0)) continue;
    const k = R();
    if (k < 0.62) B.filler(x, z, ry, w, d, { far: true, kind: big ? 'shop' : pick(['conc', 'conc', 'teak', 'bung', 'shop']), c: pick(PAST), fl: big ? pick([2, 3, 3]) : undefined });
    else if (k < 0.75) P.palm(x, z, rnd(7, 11), { nocol: true });
    else P.tree(x, z, rnd(1, 1.7), { far: true, nocol: true, kind: R() < 0.3 ? 'rain' : 'mango' });
    W.zones.push({ x, z, hw: w / 2 + 1, hd: d / 2 + 1, ry });
  }
  K.setFar(false);
}
