// Route 3, segment H: the Inlamai lane from x 60 round the field bend to Phakong Rd, and Phakong Rd from
// (166,-838) south to (74,-611), both sides. Surveyed from Street View (2024/25) + satellite: nan/survey/route3/segH.md.
// Positions along Phakong are given as z on the road + distance from the game centreline (the real road is ~2.5 m west of it).
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeH } from './segH_kit.js';
import { buildSouth } from './segH_south.js';

export function build(W) {
  const { K, M, CUT, FA, B, P, col, rnd, pick, R } = W;
  const { PH, IL } = W.roads;
  const H = makeH(W), { V, PI, L, slab, poly, q, sheet, strip, post } = H;
  const pw = (z, d) => H.ph(z, d, -1), pe = (z, d) => H.ph(z, d, 1);
  // lane frames: first leg by x (off < 0 = north side), second leg by z (off > 0 = west / field side)
  const lnA = (s, off) => { const a = IL.at(s, off), sd = Math.sign(off) || 1; a.face = Math.atan2(-sd * a.nx, -sd * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  const ln = (x, off) => lnA(IL.near(x, -817 - (x - 34) * 14 / 57).s, off);
  const ls = (z, off) => lnA(IL.near(100 + (z + 827) * 13 / 40, z).s, off);
  const xz = (x, z) => ({ x, z });
  const tree = (p, s, o = {}) => P.tree(p.x, p.z, s, Object.assign({ kind: 'rain' }, o));

  W.zone(60, -880, 215, -770); W.zone(46, -770, 185, -613);

  /* =====================================================================
     LANE — FIELD SIDE (state land): low pierced wall + mesh fence round the bend, gate, signs, open hall
     ===================================================================== */
  {
    const FP = [[60, -819.5], [75, -823], [86, -825.5], [93, -824.5], [97, -821], [99.5, -815], [101.5, -808], [104, -801]];
    H.pts(FP, (p, p2) => {
      strip(p, p2, 'oval', 0.55, { tile: 2.0, cap: 0xcfcabd }); strip(p, p2, 'wire', 1.15, { tile: 2.3, y: 0.6, solid: false });
      H.run(p, p2, 3.4, (x, z) => { K.box(M.conc, 0.3, 0.8, 0.3, x, 0, z, { c: 0xcbc6ba, r: 0.03 }); K.sph(M.conc, 0.17, x, 0.95, z, { n: 7, m: 5, c: 0xcbc6ba, sc: [1, 1.25, 1] }); K.box(M.metal, 0.05, 1.0, 0.05, x, 0.8, z, { c: 0x9a9e9a }); }, false);
    });
    poly(M.ground, [...FP.map(([x, z]) => xz(x, z)), xz(107.5, -790.5), xz(98, -786), xz(60, -786)], 0.014, 0xaab070);
    for (const [x, z, l] of [[78, -815, 15], [72, -808, 12], [86, -806, 10]]) K.nc(() => K.box(M.leaf, l, 0.8, 1.2, x, 0, z, { ry: 0.12, c: 0x6f9a48, r: 0.25 }));
    // long low sheds with green netting at the back of the field, brown-roofed sala, blue tank
    K.setFar(true);
    { const a = H.frame(72, -791, 0.1); H.hall(a, 30, 6, 2.8, { nx: 8, nz: 1, rc: 0x8a6a58, rh: 1.2, end: false, floor: false, pc: 0xd8d4c8, ps: 0.2 }); strip(L(a, -15, 3), L(a, 15, 3), 'tarpGreen', 1.5, { tile: 3, solid: false }); }
    { const a = H.frame(89.5, -800, 0.3); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.teak, 0.2, 2.6, 0.2, sx * 2.6, 0, sz * 2.6, { P: a.Pm, c: 0x6a4636 }); B.hip(M4(0, 2.6, 0, 0, a.Pm), 5.6, 5.6, 1.9, 0.9, M.tile, 0x6e4a3a); slab(a, M.conc, 6.4, 6.4, 0, 0, 0xc9c4b8); K.cyl(M.paint, 1.0, 1.0, 1.9, 95, 0, -798.5, { n: 12, c: 0x2a5ab8 }); K.box(M.fabric, 2.6, 1.5, 0.1, 95, 0, -796.6, { c: 0x2f9a72 }); }
    K.setFar(false);
    // gate: stainless sliding leaves set back from the lane, urn pillars, concrete apron
    const ex = 0.949, ez = -0.316, g0 = xz(104, -801), g1 = xz(107.5, -790.5), gp0 = xz(104 - ex * 1.2, -801 - ez * 1.2), gp1 = xz(107.5 - ex * 1.2, -790.5 - ez * 1.2);
    strip(gp0, gp1, 'gate', 1.55, { tile: 2.76, y: 0.08 });
    for (const p of [gp0, gp1, xz((gp0.x + gp1.x) / 2, (gp0.z + gp1.z) / 2)]) { post(p, 1.75, 0xd2cec2, 0.42); K.sph(M.conc, 0.2, p.x, 2.0, p.z, { n: 7, m: 5, c: 0xd2cec2, sc: [1, 1.3, 1] }); }
    H.wall(g0, gp0, 1.2, 0xd2cec2); H.wall(g1, gp1, 1.2, 0xd2cec2);
    poly(M.conc, [gp0, gp1, xz(g1.x + ex * 1.15, g1.z + ez * 1.15), xz(g0.x + ex * 1.15, g0.z + ez * 1.15)], 0.02, 0xc9c4b8);
    poly(M.conc, [gp0, gp1, xz(gp1.x - ex * 14, gp1.z - ez * 14), xz(gp0.x - ex * 14, gp0.z - ez * 14)], 0.02, 0xc4bfb2);
    // Treasury Department land boards (maroon, gold lettering, stainless frames) on the verge north of the gate
    H.board(ls(-806.2, 3.85), 'treasury', 2.7, 1.05, 1.45, { bc: 0xd9dcdc, pc: 0xd9dcdc }); H.board(ls(-811.6, 3.85), 'treasury', 2.1, 0.85, 1.2, { bc: 0xd9dcdc, pc: 0xd9dcdc });
    // white wall from the gate to the hall, red notice board by the pole
    H.wall(g1, xz(110.3, -785.2), 1.5, 0xeceae4); H.board(ls(-788.2, 4.0), 'notice', 1.05, 0.8, 1.75, { bc: 0xf4f4f4 });
    // open hall: white columns and gable, low side walls, brown-grey tin roof; gable end faces the lane
    const a = H.frame(103.5, -777.5, 1.92); H.hall(a, 12, 16, 3.3, { gf: true, nx: 5, nz: 4, rc: 0x8f8578, rh: 1.9, ov: 1.2, gc: 0xf0eee8, low: 0.9, barge: 0x7a6a5c });
    K.wall(M.plaster, 12, 3.3, 0.16, 0, 0, -7.9, { P: a.Pm, c: 0xeceae4, g: 0.2 }); slab(a, M.conc, 13, 2.6, 0, 9.4, 0xc6c1b5);
    H.light(L(a, 0, 4), 3, 0xfff0d0, 14, 16);
    // trees along the fence: tall bare-crowned tree, palms, young trees inside the bend
    P.tree(77.5, -821.6, 1.9, { kind: 'rain', c: 0xb4c486, n: 4, nocol: true }); P.palm(86.8, -823.6, 7.5, { nocol: true }); P.palm(63, -818.4, 6.2, { nocol: true }); P.palm(99, -805.5, 6.8, { nocol: true }); P.palm(95, -802.5, 7.4, { nocol: true });
    P.tree(95.5, -818.5, 1.2, { nocol: true }); P.tree(97.6, -811.5, 1.1, { nocol: true }); P.tree(100.5, -796, 1.5, { kind: 'rain', c: 0xb4c486, n: 4, nocol: true }); P.tree(97, -790, 1.6, { kind: 'rain', nocol: true });
    K.setFar(true); for (const [x, z, s] of [[66, -802, 1.7], [82, -796, 1.5], [62, -790, 1.9], [78, -784, 2.0], [92, -782, 1.8]]) P.tree(x, z, s, { kind: 'rain', far: true, nocol: true }); K.setFar(false);
    P.grassLine(60, -820.4, 86, -826.4, 16, 0.4); P.grassLine(99.9, -815, 104, -801.6, 12, 0.45);
  }

  /* =====================================================================
     LANE — NORTH SIDE: white parapet + welcome sign, block wall, dark timber house, terracotta house, homestay drive
     ===================================================================== */
  {
    // white parapet with pierced balusters (small ditch bridge) and the blue community sign
    { const p0 = ln(57, -4.3), p1 = ln(68, -4.3); H.wall(p0, p1, 0.2, 0xf2f0ea, M.plaster, 0.3); strip(p0, p1, 'balus', 0.9, { tile: 1.8, y: 0.2, cap: 0xf4f2ec, solid: false }); for (const x of [57, 62.5, 68]) post(ln(x, -4.3), 1.3, 0xf2f0ea, 0.36); H.board(ln(63.5, -5.3), 'welcome', 2.3, 1.15, 2.3, { bc: 0xf4f4f4, pc: 0xe8e8e4 }); }
    // grey pierced-block wall with posts, maroon bar gate, pale slat fence
    { const p0 = ln(68.8, -4.2), p1 = ln(82, -4.2); H.wall(p0, p1, 0.4, 0xc4c0b6); strip(p0, p1, 'ventGrey', 1.25, { tile: 1.32, y: 0.4, cap: 0xcfccc4, solid: false }); for (let i = 0; i <= 4; i++) post(ln(68.8 + i * 3.3, -4.2), 1.85, 0xcbc8c0, 0.3); }
    H.rail(ln(82.4, -4.2), ln(86, -4.2), 1.6, 0x7a3a34); post(ln(86.2, -4.2), 1.8, 0xcbc8c0);
    H.wall(ln(86.4, -4.2), ln(94.6, -4.2), 0.5, 0xcfccc4); H.run(ln(86.4, -4.2), ln(94.6, -4.2), 100, (x, z, len, ry) => K.box(M.teak, 0.07, 1.45, len, x, 0.5, z, { ry, c: 0xd2c298 }), false);
    // dark timber two-storey house, cream bargeboards, white casements, red tin awning; black steel pergola in the yard
    const a = ln(81, -20.3);
    B.house({ x: a.x, z: a.z, ry: a.face, w: 9, d: 13, fl: 2, gh: 2.9, fh: 3.0, wall: 'teak', c: 0x54382c, up: 'teak', c2: 0x4e342a, trim: 0xe8dcc0, front: { g: ['glass', 'door', 'glass'], u: [null, null] }, roof: { k: 'gableF', m: 'corr', c: 0x8d8a84, h: 2.3, ov: 1.1, barge: 0xe6d49a } });
    q(a, 'winWhite', 2.3, 1.5, -2.2, 4.75, 6.56); K.quad(M.fac, 1.7, 1.35, 2.3, 4.7, 6.56, { P: a.Pm, uv: FA.shutter }); K.quad(M.fac, 1.0, 0.8, 0, 6.6, 6.56, { P: a.Pm, uv: FA.louvre });
    B.awning(M4(0, 2.85, 6.5, 0, a.Pm), 9.6, 2.1, 0.45, M.corr, 0x9a4e40, { posts: 2, postH: 2.85 });
    const pg = ln(79.5, -9.6); slab(pg, M.conc, 15, 9, 0.5, 0, 0xc4beb0);
    for (const sx of [-3.5, 0, 3.5]) for (const sz of [-2.4, 2.4]) K.box(M.metal, 0.1, 2.95, 0.1, sx, 0, sz, { P: pg.Pm, c: 0x2a2a2c });
    K.add(B.roofUV(new THREE.BoxGeometry(7.6, 0.05, 5.4), M.corr), M.corr, M4(0, 3.0, 0, 0, pg.Pm, 0.06), 0xb9bdc0); for (const sz of [-2.4, 2.4]) K.box(M.metal, 7.2, 0.08, 0.08, 0, 2.85, sz, { P: pg.Pm, c: 0x2a2a2c });
    K.nc(() => { K.box(M.teak, 2.6, 0.28, 1.0, -1.6, 0, 0.6, { P: pg.Pm, c: 0xd8c8a0 }); K.box(M.teak, 1.8, 0.5, 0.8, 1.4, 0, -1, { P: pg.Pm, c: 0xb89a70, ry: 0.4 }); K.box(M.fabric, 1.9, 0.55, 1.3, 2.4, 0, 1.2, { P: pg.Pm, c: 0x2c5cc0, r: 0.2 }); K.box(M.paint, 1.6, 0.9, 0.7, -2.6, 0, -1.6, { P: pg.Pm, c: 0xd8dcdc }); });
    { const c = ln(85.6, -9.2); P.car(c.x, c.z, c.face + 0.5, 'pickup', 0xb4b8c4); }
    // tall narrow white house behind the parapet, terracotta-roofed houses behind the slat fence
    { const t = ln(64, -27); B.house({ x: t.x, z: t.z, ry: t.face, w: 6, d: 11, fl: 3, c: 0xf2f0ea, roof: { k: 'gableF', m: 'corr', c: 0x9a9c9e, h: 1.6, ov: 0.4 } }); }
    B.house({ x: 96, z: -861, ry: 0, w: 18, d: 14, fl: 2, c: 0xf0e2c4, hood: true, roof: { k: 'hip', m: 'tile', c: 0xd08a5a, h: 2.5, ov: 0.9 } });
    B.house({ x: 89, z: -849.5, ry: 0.12, w: 8, d: 7, fl: 2, c: 0xefe0c0, roof: { k: 'hip', m: 'tile', c: 0xcc8452, h: 1.9, ov: 0.8 } });
    P.tree(90, -840.5, 1.4, { nocol: true }); P.tree(93.6, -843, 1.2, { nocol: true }); P.banana(87.6, -838.6, 1.2); P.bush(91.5, -837.6, 2.4, 2.0, 'fern', 0x9cc468);
    // concrete drive to the homestay: brown gateway, dark name board with the gold gable mark
    poly(M.conc, [xz(95.4, -834.7), xz(104.6, -832.4), xz(106.5, -846), xz(103.4, -874), xz(97, -874), xz(98, -848)], 0.02, 0xc6c0b2);
    { const g = H.frame(100.2, -869, 0); for (const sx of [-2.5, 2.5]) { K.box(M.plaster, 0.4, 3.0, 0.4, sx, 0, 0, { P: g.Pm, c: 0x8a4a34, r: 0.04 }); col(g.x + sx, g.z, 0.5, 0.5, 0); } B.gable(M4(0, 3.0, 0, 0, g.Pm), 6.2, 2.2, 0.9, 0.4, M.tile, 0x9a4a3a, M.teak, 0x7a4630); }
    H.board(H.frame(105.3, -842, -0.75), 'resort', 2.7, 1.0, 1.35, { bc: 0x1f2022, pc: 0x3a3a3a, lit: true }); K.nc(() => K.box(M.paint, 0.9, 0.7, 0.04, 103.9, 0.9, -838.4, { ry: -0.6, c: 0xf2f2ee }));
    P.bush(106.2, -839, 2.2, 1.6, 'fern', 0x98bc58); P.bush(104.9, -845.2, 2.4, 1.8, 'bush', 0xa8cc68);
    K.setFar(true); B.house({ x: 108, z: -884, ry: 0, w: 14, d: 10, fl: 2, c: 0xe8dcc8, far: true, roof: { k: 'hip', m: 'tile', c: 0x9a4a3a, h: 2 } }); P.tree(116, -868, 2.2, { kind: 'rain', far: true, nocol: true }); P.tree(84, -872, 1.8, { far: true, nocol: true }); P.tree(70, -866, 1.6, { far: true, nocol: true }); K.setFar(false);
  }

  /* =====================================================================
     LANE — EAST BANK: earth bank with white posts, notice case, big rain trees between the lane and Phakong
     ===================================================================== */
  {
    const b0 = ls(-816, -10.4); K.box(M.ground, 22, 1.15, 12.4, 0, 0, 0, { P: b0.Pm, c: 0xd9c8a2, r: 0.55 }); col(b0.x, b0.z, 22, 12.4, b0.face);
    const b1 = H.frame(113.5, -834.5, 0.2); K.box(M.ground, 13, 1.15, 9, 0, 0, 0, { P: b1.Pm, c: 0xd9c8a2, r: 0.55 }); col(b1.x, b1.z, 13, 9, b1.face);
    const b2 = ls(-800.5, -9.5); K.box(M.ground, 10, 0.6, 10, 0, 0, 0, { P: b2.Pm, c: 0xd9c8a2, r: 0.45 });
    K.nc(() => { for (let z = -827; z <= -805; z += 3.1) { const p = ls(z, -5.0); K.box(M.plaster, 0.13, 1.0, 0.13, p.x, 1.1, p.z, { c: 0xf0eee8 }); } for (let x = 108.5; x <= 119; x += 3.4) K.box(M.plaster, 0.13, 1.0, 0.13, x, 1.1, -831 - (x - 108.5) * 0.12, { c: 0xf0eee8 }); H.run(ls(-827, -5.0), ls(-805, -5.0), 100, (x, z, len, ry) => { for (const y of [1.55, 1.95]) K.box(M.metal, 0.02, 0.02, len, x, y, z, { ry, c: 0x9a9c98 }); }, false); });
    // roofed notice case at the corner, yellow board
    { const n = H.frame(109.6, -830.8, -0.9); K.nc(() => { for (const s of [-0.55, 0.55]) K.box(M.teak, 0.08, 1.9, 0.08, s, 1.1, 0, { P: n.Pm, c: 0x7a5a3a }); K.box(M.teak, 1.3, 0.9, 0.12, 0, 1.9, 0, { P: n.Pm, c: 0x8a6a48 }); q(n, 'papers', 1.2, 0.8, 0, 2.35, 0.07); B.gable(M4(0, 2.95, 0, 0, n.Pm), 1.5, 0.7, 0.3, 0.12, M.corr, 0x8a6a58, null); K.box(M.paint, 0.9, 0.5, 0.04, -2.6, 1.3, 0.4, { P: n.Pm, c: 0xe8c040 }); }); }
    for (const [x, z, s, n] of [[113, -826, 2.1, 5], [119.5, -817, 2.3, 4], [114.5, -809, 1.9, 5], [124, -827, 2.0, 0], [117, -840, 2.2, 4], [127, -839, 2.1, 0], [112.5, -801.5, 1.5, 4]]) { K.setFar(!n); P.tree(x, z, s, { kind: 'rain', nocol: true, n: n || 5, far: !n }); K.setFar(false); }
    P.bush(111, -822, 2.6, 2.0, 'bush', 0x98bc58, 1.1); P.bush(112.5, -813, 2.4, 1.8, 'fern', 0xa8cc68, 1.1);
    K.nc(() => { K.cyl(M.bark, 0.32, 0.32, 1.3, 117, 0.15, -794, { n: 7, rz: PI / 2, c: 0x9a8a74 }); K.cyl(M.bark, 0.26, 0.26, 1.1, 118.6, 0.1, -792.6, { n: 7, rz: PI / 2, ry: 0.7, c: 0x9a8a74 }); });
  }

  /* =====================================================================
     PHAKONG WEST — corner block: long red-roofed building on a cobble-walled terrace (black mesh hall + restaurant)
     ===================================================================== */
  {
    const a = pw(-797.5, 14.3), y0 = 0.5;
    K.box(M.conc, 36, y0, 11.6, 0, 0, 0.6, { P: a.Pm, c: 0xcbc6ba }); { const p = L(a, 0, 0.6); col(p.x, p.z, 36, 11.6, a.face); }
    strip(L(a, -18.02, 6.42), L(a, 18, 6.42), 'cobble', y0, { tile: 1.5, solid: false }); strip(L(a, -18.02, -5.2), L(a, -18.02, 6.42), 'cobble', y0, { tile: 1.5, solid: false }); strip(L(a, -18.02, -5.2), L(a, 18, -5.2), 'cobble', y0, { tile: 1.5, solid: false });
    strip(L(a, -17.8, -5), L(a, -17.8, 6.2), 'picket', 0.9, { tile: 1.6, y: y0, solid: false }); strip(L(a, -17.8, 6.2), L(a, -9.6, 6.2), 'picket', 0.9, { tile: 1.64, y: y0, solid: false });
    for (const lx of [-7.6, 9.5]) for (let i = 0; i < 2; i++) K.box(M.conc, 3.2, 0.33 - i * 0.165, 0.36, lx, 0, 6.6 + i * 0.36, { P: a.Pm, c: 0xc4bfb3 });
    // shell: white back wall, grey roller end, black shade-mesh bays, open restaurant at the north end
    K.wall(M.plaster, 31, 3.0, 0.2, 0, y0, -4.4, { P: a.Pm, c: 0xf0eee8, g: 0.25 }); K.wall(M.plaster, 0.2, 3.0, 9, -15.4, y0, 0, { P: a.Pm, c: 0xa2a4a6, g: 0.2 }); K.wall(M.plaster, 0.2, 3.0, 9, 15.4, y0, 0, { P: a.Pm, c: 0x4a3c34, g: 0.1 });
    for (const lz of [-2.15, 2.15]) H.rollerQuad(a, 3.9, 2.55, -15.52, y0 + 1.3, lz, -PI / 2, 0xb4b6b8);
    strip(L(a, -15.4, 4.4), L(a, 4.6, 4.4), 'mesh', 2.75, { tile: 3.33, y: y0, solid: false }); for (let i = 0; i <= 6; i++) K.box(M.plaster, 0.16, 3.0, 0.16, -15.4 + i * 3.33, y0, 4.42, { P: a.Pm, c: 0xe2dccc });
    K.box(M.ceil, 30.6, 0.08, 8.6, 0, y0 + 2.95, 0, { P: a.Pm });
    q(a, 'inside', 10.6, 2.7, 10, y0 + 1.37, 1.2, { lit: true }); K.box(M.plaster, 0.2, 3.0, 5.6, 4.6, y0, -1.6, { P: a.Pm, c: 0x3a302a }); for (const lx of [8.2, 11.8, 15.3]) K.box(M.teak, 0.16, 3.0, 0.16, lx, y0, 4.42, { P: a.Pm, c: 0x8a4a34 });
    B.gable(M4(0, y0 + 3.0, 0, 0, a.Pm), 31, 9, 2.1, 1.3, M.tile, 0xb4544a, M.plaster, 0xdad4c6, { barge: 0xece4d4 });
    H.awn(a, 10, 8.4, y0 + 2.75, 4.5, 2.5, 0.55, 0x3f9a6a); K.nc(() => { for (const lx of [6.2, 13.8]) K.box(M.metal, 0.05, 2.2, 0.05, lx, y0, 6.9, { P: a.Pm, c: 0x8a4a34 }); });
    for (const [lx, lz] of [[7.5, 5.6], [10.6, 5.9], [13.4, 5.5], [9, 3]]) { const p = L(a, lx, lz); K.nc(() => { const Pm = M4(p.x, y0, p.z, a.face); K.box(M.teak, 1.5, 0.06, 0.8, 0, 0.72, 0, { P: Pm, c: 0x9a6a40 }); for (const s of [-0.6, 0.6]) K.box(M.teak, 0.08, 0.72, 0.7, s, 0, 0, { P: Pm, c: 0x8a5a34 }); for (const s of [-0.62, 0.62]) K.box(M.teak, 1.4, 0.44, 0.26, 0, 0, s, { P: Pm, c: 0x8a5a34 }); }); }
    sheet(a, 'tarpGreen', 5.2, 2.6, 12.4, y0 + 2.2, -5.7, { tilt: 0.4 });
    // yellow price banners on stands, spirit house, thin tree north of the terrace; big tree and street furniture at the corner
    K.nc(() => { for (const [lx, lz, r] of [[18.9, 7.4, 0.3], [20.4, 6.9, -0.2]]) { const p = L(a, lx, lz); K.box(M.paint, 0.62, 1.7, 0.04, p.x, 0.15, p.z, { ry: a.face + r, c: 0xf2c21b }); K.box(M.paint, 0.5, 0.3, 0.05, p.x, 1.45, p.z, { ry: a.face + r, c: 0xd8322c }); } });
    { const s = L(a, 21.8, 4.2); P.spiritHouse(s.x, s.z, a.face); const t = L(a, 22.5, 1); P.tree(t.x, t.z, 1.3, { kind: 'rain', c: 0xb4c486, n: 4, nocol: true }); }
    tree(L(a, -21.6, 2.2), 1.7, { n: 5 });
    { const c = pw(-775.6, 6.9); K.nc(() => { K.cyl(M.metal, 0.04, 0.04, 3.3, c.x, 0, c.z, { n: 6, c: 0xa0a4a6 }); for (const s of [0, PI]) K.quad(H.HM, 1.0, 0.75, c.x, 2.9, c.z, { ry: c.face + PI / 2 + s, uv: H.U.street }); const b = pw(-773.6, 6.2); for (let i = 0; i < 5; i++) K.cyl(M.paint, 0.06, 0.06, 0.24, b.x, i * 0.24, b.z, { n: 6, c: i % 2 ? 0xf2f0ea : 0x1c1c1c }); P.tyres(b.x + 0.5, b.z + 0.3, 1); K.box(M.paint, 0.9, 0.7, 0.04, c.x - 1.6, 1.5, c.z + 1.2, { ry: c.face + 0.4, c: 0xf0efea }); K.cyl(M.metal, 0.03, 0.03, 1.5, c.x - 1.6, 0, c.z + 1.2, { n: 5, c: 0x9a9c9e }); }); }
    H.light(L(a, 10, 6), 3, 0xffd9a0, 20, 16); P.pool(L(a, 10, 8).x, L(a, 10, 8).z, 6, 0xffb870, 0.6, 0.11);
  }

  /* =====================================================================
     PHAKONG WEST — white three-storey shophouse (plastics shop), dark timber house with the steel canopy, banner wall
     ===================================================================== */
  {
    const a = pw(-823, 15.3), w = 16, fz = 7;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d: 14, fl: 3, gh: 3.4, fh: 3.1, c: 0xf3f1ea, front: { g: ['shopOpen', 'shopOpen', 'shopOpen', 'shopOpen'], u: [null, null, null, null] }, roof: { k: 'flat', ph: 0.9 } });
    for (let i = 0; i < 4; i++) q(a, 'winBrown', 2.5, 1.55, -6 + i * 4, 5.1, fz + 0.03); for (const lx of [-5, 0, 5]) q(a, 'winBrown', 1.9, 1.3, lx, 8.3, fz + 0.03);
    K.box(M.conc, w + 0.2, 0.12, 1.25, 0, 3.3, fz + 0.6, { P: a.Pm, c: 0xdedad0 }); strip(L(a, -8, fz + 1.18), L(a, 8, fz + 1.18), 'balus', 0.9, { tile: 2, y: 3.42, cap: 0xf4f2ec, solid: false });
    K.box(M.plaster, w + 0.1, 0.45, 0.1, 0, 6.3, fz + 0.02, { P: a.Pm, c: 0xe6e2d6 });
    // dark steel canopy over the roof terrace
    K.nc(() => { for (const sx of [-7.8, 0, 7.8]) for (const sz of [-6.8, 6.8]) K.box(M.metal, 0.09, 2.7, 0.09, sx, 9.6, sz, { P: a.Pm, c: 0x4a3e38 }); });
    K.add(B.roofUV(new THREE.BoxGeometry(17, 0.06, 15.2), M.corr), M.corr, M4(0, 12.45, 0, 0, a.Pm, 0.07), 0x5e4e48); K.box(M.paint, 17, 0.36, 0.08, 0, 11.7, 7.6, { P: a.Pm, c: 0x4a3a34 });
    B.awning(M4(0, 3.25, fz, 0, a.Pm), w + 0.4, 2.5, 0.5, M.corr, 0xb49c78, { posts: 4, postH: 3.25 }); K.box(M.paint, w + 0.4, 0.26, 0.05, 0, 2.5, fz + 2.5, { P: a.Pm, c: 0x4a8a5a });
    q(a, 'shopBlue', 3.6, 1.3, -5.6, 3.95, fz + 1.24, { lit: true }); q(a, 'shopBlue', 3.0, 1.1, 4.4, 2.05, fz + 2.56, { lit: true });
    for (const [lx, lz] of [[-5.6, 1.5], [-1.2, 1.9], [4.2, 1.4]]) q(a, 'plastic', 3.7, 1.75, lx, 0.98, fz + lz);
    { const c = L(a, 1.6, fz + 2.3); P.crates(c.x, c.z, 3); const s = L(a, -9.4, fz + 1.4); P.scooter(s.x, s.z, a.face + 0.6); }
    slab(a, M.conc, w + 3, 3.2, -1, fz + 1.65, 0xcfcabd); H.cabinet(pw(-816.6, 6.7));
    P.pool(L(a, 0, 9).x, L(a, 0, 9).z, 8, 0xffe0b0, 0.6, 0.11); H.light(L(a, 0, 9), 2.8, 0xffe0b0, 22, 18, 1);
  }
  {
    const a = pw(-840.5, 17.7), fz = 5, wz = 9.45;
    B.house({ x: a.x, z: a.z, ry: a.face, w: 14, d: 10, fl: 2, gh: 3.0, fh: 3.0, c: 0xe9e7e1, up: 'teak', c2: 0x6a4636, trim: 0x5a3a2c, front: { g: ['roller', 'roller', 'glass', 'door'], u: [null, null, null, null] }, roof: { k: 'gable', m: 'tile', c: 0x8e5c4a, h: 1.9, ov: 0.9 } });
    q(a, 'teal', 7.2, 1.6, -3, 4.55, fz + 0.03); q(a, 'winWhite', 1.7, 1.35, 4.4, 4.6, fz + 0.03); K.box(M.paint, 14.1, 0.5, 0.08, 0, 2.75, fz + 0.04, { P: a.Pm, c: 0x8a3e30 });
    K.nc(() => { for (const sx of [-6.9, 0, 6.9]) K.box(M.metal, 0.1, 5.7, 0.1, sx, 0, wz - 0.3, { P: a.Pm, c: 0xf0f0ee }); K.box(M.metal, 14.4, 0.12, 0.08, 0, 5.6, wz - 0.3, { P: a.Pm, c: 0xf0f0ee }); });
    K.add(B.roofUV(new THREE.BoxGeometry(14.8, 0.05, 4.7), M.corr), M.corr, M4(0, 5.82, 7.1, 0, a.Pm, 0.06), 0xb8bcc0);
    // street wall: white with a red base, brick-red slatted sliding gate at the south end; tin lean-to with food banners to the north
    H.wall(L(a, -4.8, wz), L(a, 17.5, wz), 1.7, 0xeceae4); H.run(L(a, -4.8, wz + 0.02), L(a, 17.5, wz + 0.02), 100, (x, z, len, ry) => K.box(M.paint, 0.2, 0.24, len, x, 0, z, { ry, c: 0xa83a30 }), false);
    strip(L(a, -9.6, wz), L(a, -4.9, wz), 'gateRed', 1.6, { tile: 2.35, y: 0.06 }); post(L(a, -9.7, wz), 1.8, 0xeceae4); post(L(a, -4.8, wz), 1.8, 0xeceae4);
    for (const [lx, r] of [[2.6, 0.2]]) { const s = L(a, lx, 7.4); P.scooter(s.x, s.z, a.face + r); }
    slab(a, M.conc, 27, 4.4, 4, 7.2, 0xc9c4b8);
    K.wall(M.plaster, 9, 3.0, 5, 12.4, 0, 2.6, { P: a.Pm, c: 0xd8d2c4 }); { const p = L(a, 12.4, 2.6); col(p.x, p.z, 9, 5, a.face); }
    K.add(B.roofUV(new THREE.BoxGeometry(9.6, 0.05, 8), M.corr), M.corr, M4(12.4, 3.55, 5.4, 0, a.Pm, 0.1), 0xb9a98c); K.nc(() => { for (const lx of [8, 16.8]) K.box(M.metal, 0.07, 3.1, 0.07, lx, 0, wz - 0.4, { P: a.Pm, c: 0x8a8c8e }); });
    q(a, 'dessert', 4.7, 1.55, 9.6, 2.5, wz + 0.06, { lit: true }); q(a, 'pizza', 4.3, 1.6, 14.8, 2.55, wz + 0.06, { lit: true });
    K.setFar(true); { const b = pw(-862, 16); B.house({ x: b.x, z: b.z, ry: b.face, w: 10, d: 9, fl: 1, c: 0xe6dccb, far: true, roof: { k: 'gable', m: 'corr', c: 0xa06448, h: 1.4 } }); const b2 = pw(-846, 33); B.house({ x: b2.x, z: b2.z, ry: b2.face, w: 14, d: 12, fl: 2, c: 0x7a5040, far: true, roof: { k: 'gable', m: 'corr', c: 0x8a5a44, h: 1.8 } }); } K.setFar(false);
    H.light(L(a, 12, 11), 3, 0xffe0b0, 16, 14);
  }

  /* =====================================================================
     PHAKONG EAST (north of the junction): purple-post fence + white house, garage compound, plant-nursery hedge
     ===================================================================== */
  {
    const p0 = pe(-853, 8.2), p1 = pe(-818, 8.2); strip(p0, p1, 'pierce', 1.05, { tile: 2.6, cap: 0xf0efe9 }); H.run(p0, p1, 2.6, (x, z) => K.box(M.plaster, 0.24, 1.25, 0.24, x, 0, z, { c: 0x9a7cc4 }), false);
    const a = pe(-836, 26); B.house({ x: a.x, z: a.z, ry: a.face, w: 22, d: 10, fl: 1, gh: 3.4, c: 0xf2f0ea, front: { g: ['glass', 'door', 'glass', 'glass', 'door', 'glass'] }, roof: { k: 'gable', m: 'corr', c: 0xb6babc, h: 2.8, ov: 0.8 } });
    for (const lx of [-7, 0, 7]) H.awn(a, lx, 5.4, 3.0, 5.05, 2.4, 0.8, 0x2f9a72);
    for (const [z, d, s] of [[-829, 10.6, 1.4], [-825, 11.4, 1.2], [-846, 10.4, 1.3], [-840, 12, 1.1]]) { const p = pe(z, d); P.banana(p.x, p.z, s); }
    { const h = pe(-836, 10.2); K.nc(() => K.box(M.leaf, 9, 1.1, 1.1, 0, 0, 0, { P: h.Pm, c: 0x6f9a48, r: 0.25 })); const t = pe(-850, 14); P.tree(t.x, t.z, 1.6, { nocol: true }); const t2 = pe(-822, 17); P.tree(t2.x, t2.z, 1.4, { nocol: true }); }
    
    // garage compound: white pierced-block wall, garage with dark door under a grey hipped roof, low white house behind
    for (const [z0, z1] of [[-817, -811], [-802, -797.6]]) { const s0 = pe(z0, 8.2), s1 = pe(z1, 8.2); H.wall(s0, s1, 0.3, 0xf2f1ec); strip(s0, s1, 'ventGrey', 0.75, { tile: 1.5, y: 0.3, cap: 0xf4f3ee, solid: false }); post(s0, 1.2, 0xf2f1ec, 0.26); post(s1, 1.2, 0xf2f1ec, 0.26); }
    const g = pe(-806.5, 12.6); B.house({ x: g.x, z: g.z, ry: g.face, w: 7.4, d: 7, fl: 1, gh: 2.9, c: 0xf2f0ea, front: { g: [null] }, roof: { k: 'hip', m: 'corr', c: 0x7c7e82, h: 1.3, ov: 0.7 } }); H.rollerQuad(g, 5.4, 2.4, 0, 1.24, 3.53, 0, 0x3c3c3e); slab(g, M.conc, 7.4, 1.6, 0, 4.2, 0xcfcabd);
    { const b = pe(-815, 27); B.house({ x: b.x, z: b.z, ry: b.face, w: 13, d: 9, fl: 1, c: 0xf2f0ea, roof: { k: 'gable', m: 'corr', c: 0xc0c2c4, h: 2.3, ov: 0.7 } }); H.awn(b, -3, 5, 2.9, 4.55, 2.2, 0.7, 0x2f9a72); const t = pe(-811.5, 13); P.palm(t.x, t.z, 5.5, { areca: true, nocol: true }); const u = pe(-812.5, 11); P.bush(u.x, u.z, 2.4, 1.6, 'bush', 0x8fbf5a); }
    // nursery: clipped hedge with the white "trees / pots / soil" banner, grey-roofed gate shelter, cars on the verge
    const hg = pe(-788.5, 9.3); K.box(M.leaf, 17.5, 1.75, 1.4, 0, 0, 0, { P: hg.Pm, c: 0x5f8f3e, r: 0.3 }); col(hg.x, hg.z, 17.5, 1.4, hg.face); q(hg, 'plants', 5.4, 1.55, 1.2, 1.4, 0.74);
    { const s = pe(-799.6, 10.6); H.hall(s, 4.4, 3, 2.7, { nx: 1, nz: 1, rc: 0x8a8c90, rh: 0.9, ov: 0.5, floor: false, pc: 0xe8e6e0, gc: 0xe8e6e0 }); const b = pe(-792, 27); B.house({ x: b.x, z: b.z, ry: b.face, w: 12, d: 9, fl: 1, c: 0xe9e4d6, roof: { k: 'hip', m: 'corr', c: 0x9a9c9e, h: 1.6, ov: 0.7 } }); }
    { const c = pe(-792.4, 6.4); P.car(c.x, c.z, c.ry, 'pickup', 0xb42a2a); }
    for (const [z, d, s] of [[-786, 17, 2.4], [-774, 20, 2.5], [-803, 21, 2.0]]) tree(pe(z, d), s, { n: 5, nocol: true }); K.setFar(true); tree(pe(-790, 36), 2.2, { far: true, nocol: true }); K.setFar(false);
    K.setFar(true); for (const [z, d, sc] of [[-852, 44, 2.3], [-838, 52, 2.5], [-822, 44, 2.4], [-806, 46, 2.5], [-812, 62, 2.6], [-796, 50, 2.4], [-778, 44, 2.6], [-768, 60, 2.5], [-830, 70, 2.6], [-846, 66, 2.4]]) tree(pe(z, d), sc, { far: true, nocol: true }); K.setFar(false);
    H.cabinet(pe(-778, 6.8)); { const p = pe(-780.4, 6.9); K.nc(() => { K.cyl(M.metal, 0.03, 0.03, 2.4, p.x, 0, p.z, { n: 5, c: 0x9a9c9e }); K.cyl(M.paint, 0.3, 0.3, 0.03, p.x, 2.3, p.z, { n: 12, rx: PI / 2, ry: p.face, c: 0x2a4ab8 }); }); }
  }

  /* ---------- poles and cables: lane (north side, then the field side) and Phakong west pavement ---------- */
  {
    const pl = (a, o) => P.pole(a.x, a.z, a.ry, o);
    const lane = [pl(ln(61, -3.7)), pl(ln(84.5, -3.7)), P.pole(106.4, -836.2, 0.6, { tx: true }), pl(ls(-813.5, 3.9)), pl(ls(-789.4, 4.1), { lamp: 1 }), pl(lnA(IL.len - 9, 4.0))];
    P.stringLine(lane, { tele: 4 });
    K.nc(() => { const p = ls(-813.5, 3.9); for (let i = 0; i < 4; i++) K.box(M.paint, 0.36, 0.22, 0.36, p.x, 0.45 + i * 0.22, p.z, { c: i % 2 ? 0xf2f0ea : 0xd8362e }); K.box(M.paint, 0.44, 0.45, 0.44, p.x, 0, p.z, { c: 0x1c1c1c }); });
    const west = [-848, -824, -801, -778.5].map((z, i) => pl(pw(z, 5.7), { lamp: i % 2 ? 0 : -1, tx: i === 1 }));
    P.stringLine(west, { tele: 5 }); P.stringLine([lane[lane.length - 1], west[3]], { tele: 3 });
    H.westPoles = west;
  }

  const south = buildSouth(W, H);
  return {
    pois: [
      { name: 'State-land field gate', thai: 'ที่ราชพัสดุ กรมธนารักษ์', x: 106, z: -796, r: 10 },
      { name: 'Corner restaurant', thai: 'ร้านอาหารหัวมุมผากอง', x: H.ph(-806, 12, -1).x, z: -806, r: 10 },
      { name: 'Plastics shop', thai: 'โชคอนันต์พานิช', x: H.ph(-823, 9, -1).x, z: -823, r: 9 },
      ...south.pois,
    ],
    bounds: { minX: 46, maxX: 205, minZ: -872, maxZ: -600 },
  };
}
