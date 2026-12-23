// Segment D, part 2: the junction's north side and the hotel lane (both sides), including the house at
// James's hotel spot. Helpers come from segD.js (H). x values are real/game x on the lane centreline.
import * as THREE from 'three';
import { M4 } from '../kit.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildLane(H) {
  const { K, M, CUT, FA, B, P, col, rnd, pick, W, DM, DL, U, T, hlAt, frame, L, slab, poly, clap, run, post, posts, ventWall, blockWall, sheet, rail, wire, quadAt, signPost, lightSpot, bananas, far } = H;
  const nl = (x, dist) => hlAt(x, dist, -1), sl = (x, dist) => hlAt(x, dist, 1);
  const EDGE = 3.95;   // fences stand just outside the lane's (game) footpath

  /* =====================================================================
     JUNCTION — NORTH SIDE
     ===================================================================== */
  // --- repair garage: grey walls, dark brown tiled roof, two grey rollers and an open bay, pink banner
  {
    const a = frame(-459.3, -736.2, 186), w = 13.6, d = 11, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.3, c: 0xa9aaa6, trim: 0x8a8c88, front: { g: [null, 'roller', 'roller'] }, roof: { k: 'hip', m: 'tile', c: 0x5e4c42, h: 1.5, ov: 1.3 } });
    K.box(M.paint, 3.6, 2.9, 0.06, -4.5, 0.05, fz + 0.01, { P: a.Pm, c: 0x1c1a18 }); K.box(M.paint, 1.5, 1.0, 0.6, -4.4, 0, fz + 0.35, { P: a.Pm, c: 0xc8322a, r: 0.04 });
    K.quad(DM, 1.7, 0.68, 3.6, 2.45, fz + 0.06, { P: a.Pm, uv: U.pinkBan });
    for (const lx of [1.6, 3.4]) { const p = L(a, lx, fz + 1.7); K.nc(() => K.box(M.plaster, 1.0, 0.45, 0.5, p.x, 0, p.z, { ry: a.face + 0.2, c: 0xf2f0ea, r: 0.04 })); }
    { const p = L(a, -8.6, fz + 0.6); P.bench(p.x, p.z, a.face + PI / 2, 1.6, 0xf2f0ea); P.table(L(a, -8.4, fz - 0.8).x, L(a, -8.4, fz - 0.8).z, a.face + PI / 2, 1.3, 0.8, 0xe8823a); }
    slab(a, M.conc, w + 3, 4.4, -0.8, fz + 2.2, 0xc6c1b6, 0.012);
    { const p = T(-451.9, -731.6); P.tree(p.x, p.z, 1.25, { c: 0x5f9244 }); lightSpot(L(a, 0, fz + 2), 2.8, 0xffe0b0, 16, 16); }
    far(() => {
      const h = frame(-458.6, -747.5, 186); B.house({ x: h.x, z: h.z, ry: h.face, w: 13, d: 10, fl: 1, gh: 3.4, c: 0xf0e6d2, far: true, roof: { k: 'hip', m: 'tile', c: 0xc8743e, h: 2.2, ov: 0.7 } });
      const g = frame(-461, -763, 186); B.house({ x: g.x, z: g.z, ry: g.face, w: 14, d: 14, fl: 2, c: 0xd9dde2, far: true, roof: { k: 'gable', m: 'corr', c: 0x8f9aae, h: 1.6 } });
    });
  }
  // --- white modern two-storey block (flat roof, tall windows, timber slat panel); teal school-like block beyond
  {
    const a = frame(-473.2, -736.4, 184), w = 10, d = 12, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.4, fh: 3.4, c: 0xf6f5f1, band: false, upWin: ['glass'], front: { g: ['glassFront', 'door', 'glass'], u: ['glass', null, 'glass', 'glass'] }, roof: { k: 'flat', ph: 0.5 } });
    for (let i = 0; i < 9; i++) K.box(M.teak, 0.12, 3.0, 0.08, -2.3 + i * 0.3, 3.6, fz + 0.06, { P: a.Pm, c: 0x8a6444 });
    K.box(M.conc, 4, 0.12, 1.1, -1.2, 3.38, fz + 0.55, { P: a.Pm, c: 0xe9e7e1 }); K.quad(M.cut, 4, 0.9, -1.2, 3.95, fz + 1.08, { P: a.Pm, uv: CUT.rail, c: 0x3a3a3a });
    slab(a, M.conc, w + 2, 3.6, 0, fz + 1.8, 0xc6c1b6, 0.012);
    far(() => {
      const s = frame(-490, -738, 184); B.house({ x: s.x, z: s.z, ry: s.face, w: 14, d: 10, fl: 2, c: 0x8fcfc4, c2: 0xf4f2ec, far: true, roof: { k: 'gable', m: 'corr', c: 0xe89a3a, h: 1.4 } });
      const k = frame(-486, -729.6, 184); B.house({ x: k.x, z: k.z, ry: k.face, w: 3, d: 2.4, fl: 1, gh: 2.5, c: 0x9fd8c8, far: true, roof: { k: 'hip', m: 'corr', c: 0x3f9a78, h: 0.7 } });
      const r = frame(-476, -757, 186); B.house({ x: r.x, z: r.z, ry: r.face, w: 15, d: 16, fl: 1, gh: 4, c: 0xd8cfc0, far: true, roof: { k: 'gable', m: 'corr', c: 0xa85a48, h: 2 } });
    });
  }

  /* =====================================================================
     HOTEL LANE — NORTH SIDE (west to east)
     ===================================================================== */
  // --- huge vine-covered tree, tin lean-to behind green shade net, small wooden stall, bananas
  {
    { const p = T(-445.4, -735.8); P.tree(p.x, p.z, 2.5, { kind: 'rain', c: 0x4f7c3a, n: 8 }); const q = T(-440.5, -738.5); P.tree(q.x, q.z, 1.8, { c: 0x5a8a40, nocol: true }); }
    const a = nl(-443, 5.9);
    for (const sx of [-2.5, 2.5]) for (const sz of [-1.5, 1.5]) K.box(M.teak, 0.1, sz > 0 ? 2.0 : 2.5, 0.1, sx, 0, sz, { P: a.Pm, c: 0x7a6650 });
    K.add(B.roofUV(new THREE.BoxGeometry(5.8, 0.05, 4), M.corr), M.corr, M4(0, 2.35, 0, 0, a.Pm, 0.16), 0x9a6a54);
    K.quad(DM, 5.2, 1.7, 0, 0.95, 1.55, { P: a.Pm, uv: U.greenNet }); K.quad(DM, 3.1, 1.7, -2.6, 0.95, 0, { P: a.Pm, ry: PI / 2, uv: U.greenNet }); col(a.x, a.z, 5.2, 3.2, a.face);
    const s = nl(-438.4, 5.2); K.nc(() => { K.box(M.teak, 1.5, 0.08, 1.0, 0, 0.9, 0, { P: s.Pm, c: 0x8a6a50 }); for (const sx of [-0.7, 0.7]) for (const sz of [-0.45, 0.45]) K.box(M.teak, 0.07, 1.9, 0.07, sx, 0, sz, { P: s.Pm, c: 0x6a4a38 }); K.add(B.roofUV(new THREE.BoxGeometry(1.9, 0.04, 1.5), M.corr), M.corr, M4(0, 1.95, 0, 0, s.Pm, 0.2), 0x8a5a48); });
    bananas([[-437, -735.6, 1.5], [-435, -737.5], [-433.6, -739.4, 1.4], [-436.6, -741], [-430, -741.5]]);
    for (let i = 0; i < 6; i++) { const p = nl(rnd(-438, -430), rnd(5, 8)); P.bush(p.x, p.z, rnd(1.4, 2.4), rnd(0.9, 1.5), 'bush', pick([0x98bc58, 0x86b04a])); }
  }
  // --- dirt yard: pickup under a tarp, rusty low shed, the loudspeaker mast
  {
    poly(M.ground, [nl(-431.5, 3.9), nl(-421.5, 3.9), nl(-422, 14), nl(-431, 14)], 0.012, 0xcba682);
    const c = nl(-430.2, 7.6); K.box(M.fabric, 1.9, 1.5, 5.0, 0.2, 0.15, 0, { P: c.Pm, c: 0xe9e7e0, r: 0.5 }); col(c.x, c.z, 2, 5, c.face);
    K.nc(() => { K.box(M.fabric, 3.6, 0.05, 5.6, 0.2, 2.3, 0, { P: c.Pm, c: 0x4f9a84, rx: 0.07 }); for (const sx of [-1.5, 1.9]) for (const sz of [-2.6, 2.6]) K.cyl(M.teak, 0.04, 0.05, 2.4, sx, 0, sz, { P: c.Pm, n: 5, c: 0xb9a070 }); });
    const s = nl(-426.4, 12.6); B.house({ x: s.x, z: s.z, ry: s.face, w: 6.5, d: 3.2, fl: 1, gh: 2.2, wall: 'corr', c: 0x8f7260, front: { g: [null, null] }, roof: { k: 'mono', m: 'corr', c: 0x9a6a54, h: 0.5, ov: 0.5 } });
    { const p = T(-425.5, -749); P.tree(p.x, p.z, 1.7, { c: 0x4f7c3a, nocol: true }); }
    // mast: three rusty legs, braces, three horn speakers and a box with a solar panel on top
    const m = nl(-421.4, 4.7), R0 = 0x9a6a50;
    K.nc(() => {
      for (let k = 0; k < 3; k++) { const an = k * 2.094, bx = Math.cos(an) * 0.3, bz = Math.sin(an) * 0.3; K.rod(M.metal, V(m.x + bx, 0, m.z + bz), V(m.x + bx * 0.6, 8.6, m.z + bz * 0.6), 0.03, { n: 4, c: R0 }); }
      for (let y = 0.8; y < 8.4; y += 0.8) K.box(M.metal, 0.5, 0.03, 0.03, m.x, y, m.z, { ry: y * 2.1, c: R0 });
      for (let k = 0; k < 3; k++) { const an = m.face + k * 2.094; K.cone(M.paint, 0.26, 0.55, m.x + Math.sin(an) * 0.5, 7.3, m.z + Math.cos(an) * 0.5, { n: 9, ry: an, rx: -PI / 2, c: 0xc9ccd0 }); }
      K.box(M.paint, 0.7, 0.5, 0.7, m.x, 8.6, m.z, { c: 0x4a4c50 }); K.box(M.glass, 1.0, 0.04, 0.8, m.x, 9.15, m.z, { rx: 0.3, c: 0x26323e });
    }); col(m.x, m.z, 0.7, 0.7, 0);
    far(() => { const t = frame(-432, -753, 192); B.house({ x: t.x, z: t.z, ry: t.face, w: 9, d: 9, fl: 3, c: 0xd8d4cc, far: true, roof: { k: 'flat' } }); });
  }
  // --- long brick building (café look): teal west wall, big black steel window on a planted plinth, grilled terrace
  {
    const w = 10.6, d = 14, a = nl(-417.2, 4.6 + d / 2), fz = d / 2, Hh = 3.9;
    K.wall(M.brick, w, Hh, d, 0, 0, 0, { P: a.Pm, g: 0.2 }); col(a.x, a.z, w, d, a.face);
    K.box(M.plaster, 0.07, Hh, d + 0.02, -w / 2 - 0.02, 0, 0, { P: a.Pm, c: 0x2f86a0 }); K.box(M.plaster, 0.07, Hh, d + 0.02, w / 2 + 0.02, 0, 0, { P: a.Pm, c: 0x2e456e });
    B.row(M4(0, 0, 0, -PI / 2, a.Pm), d, w / 2 + 0.03, 0, ['glass', 'glass', null, 'glass', 'ac'], Hh, { trim: 0x1c1c1e }); B.row(M4(0, 0, 0, PI / 2, a.Pm), d, w / 2 + 0.03, 0, [null, 'glass', 'door', null], Hh, {});
    B.gable(M4(0, Hh, 0, PI / 2, a.Pm), d, w, 1.0, 1.1, M.corr, 0x45474b, M.brick, null, { fascia: 0x2a2a2c, barge: 0x2a2a2c }); K.box(M.paint, w + 2.1, 0.05, d + 2.1, 0, Hh - 0.06, 0, { P: a.Pm, c: 0xf4f2ee });
    // lane face: window bay (west) and terrace (east)
    K.quad(DM, 5.3, 2.65, -2.65, 2.0, fz + 0.04, { P: a.Pm, uv: U.brickWin }); K.quad(DL, 2.9, 2.0, -2.67, 2.05, fz + 0.03, { P: a.Pm, uv: [U.brickWin[0] + (U.brickWin[2] - U.brickWin[0]) * 0.24, U.brickWin[1] + (U.brickWin[3] - U.brickWin[1]) * 0.12, U.brickWin[0] + (U.brickWin[2] - U.brickWin[0]) * 0.77, U.brickWin[1] + (U.brickWin[3] - U.brickWin[1]) * 0.88], c: 0x8a8a8a });
    K.wall(M.conc, 5.4, 0.55, 1.1, -2.6, 0, fz + 0.55, { P: a.Pm, c: 0xb9b6ac, g: 0.3 });
    for (let i = 0; i < 5; i++) { const p = L(a, -4.8 + i * 1.1, fz + 0.6); P.bush(p.x, p.z, rnd(0.8, 1.3), rnd(0.7, 1.2), pick(['fern', 'bush', 'grass']), 0xa8cc68, 0.5); if (i % 2) K.nc(() => K.sph(M.conc, 0.2, p.x + 0.3, 0.6, p.z + 0.2, { n: 6, m: 4, c: 0xc9c6bc })); }
    K.box(M.paint, 4.7, 3.0, 0.1, 2.75, 0.35, fz - 0.02, { P: a.Pm, c: 0x24211e }); K.quad(M.cut, 4.7, 2.7, 2.75, 1.8, fz + 0.06, { P: a.Pm, uv: CUT.rail, c: 0x17171a }); K.quad(M.fac, 1.1, 2.1, 1.3, 1.45, fz + 0.045, { P: a.Pm, uv: FA.door });
    K.wall(M.conc, 4.9, 0.4, 0.5, 2.75, 0, fz + 0.25, { P: a.Pm, c: 0xb9b6ac, g: 0.3 }); { const p = L(a, 3.4, fz + 0.9); P.bench(p.x, p.z, a.face, 1.2, 0xc9c6bc); const q = L(a, 5.6, fz + 0.7); P.pot(q.x, q.z, 1.8, 'bush'); }
    K.nc(() => { K.cone(M.paint, 0.17, 0.16, 0.15, 3.05, fz + 0.28, { P: a.Pm, n: 8, c: 0x1c1c1e }); P.lampBall('sodium', 0.06, 0.15, 3.02, fz + 0.28, { P: a.Pm }); });
    // green kiosk and pots at the west corner
    K.box(M.paint, 0.9, 1.9, 0.7, -w / 2 - 0.7, 0, fz - 0.5, { P: a.Pm, c: 0x45c060, r: 0.05 }); { const q0 = L(a, -w / 2 - 0.6, fz - 2), q1 = L(a, -w / 2 - 0.6, fz - 6); P.potRow(q0.x, q0.z, q1.x, q1.z, 4, 1.3); }
    { const p = L(a, -1, fz + 2.2); P.pool(p.x, p.z, 5, 0xffc890, 0.6); lightSpot(L(a, 0.2, fz + 1.6), 2.6, 0xffd9a8, 16, 14); }
    far(() => { const n = nl(-418.6, 4.6 + d + 7.5); B.house({ x: n.x, z: n.z, ry: n.face, w: 12, d: 12, fl: 1, gh: 3.8, c: 0xd9d2c4, far: true, roof: { k: 'gable', m: 'corr', c: 0xd8d2c0, h: 1.4 } }); });
  }
  // --- driveway north to the three-storey terrace building; covered car
  {
    poly(M.conc, [nl(-411.6, 2.9), nl(-407.4, 2.9), nl(-407.4, 30), nl(-411.6, 30)], 0.013, 0xc9c4b8);
    const c = nl(-410.6, 11); K.nc(() => K.box(M.fabric, 1.9, 1.25, 4.4, c.x, 0.1, c.z, { ry: c.face, c: 0xb9bcc0, r: 0.55 })); col(c.x, c.z, 1.9, 4.4, c.face);
    far(() => {
      const t = nl(-405, 34); B.house({ x: t.x, z: t.z, ry: t.face, w: 13, d: 13, fl: 3, c: 0xaab6c4, far: true, roof: { k: 'flat', ph: 1.0 }, balc: 0xe8e4d8 });
      K.add(B.roofUV(new THREE.BoxGeometry(9, 0.06, 7), M.corr), M.corr, M4(0, 12.4, -2, 0, t.Pm), 0x8f949a);
    });
  }
  // --- old brick shophouse: pilasters, weathered parapet, teal louvre doors, round sign, spirit house, pots, plumbago
  {
    const w = 9.4, d = 14, a = nl(-402.5, 4.5 + d / 2), fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.6, wall: 'brick', c: 0xffffff, front: { g: [null, null, null] }, roof: { k: 'flat', ph: 0.2 } });
    B.gable(M4(0, 3.5, -1.5, PI / 2, a.Pm), d - 3.4, w, 2.7, 0.5, M.corr, 0x8a5c4a, M.teak, 0x7a5a44, {});
    K.wall(M.oldwall, w + 0.5, 0.85, 0.7, 0, 3.0, fz + 0.3, { P: a.Pm, c: 0xc2b6a2, g: 0.3 }); K.box(M.oldwall, w + 0.2, 0.3, 0.9, 0, 3.85, fz + 0.1, { P: a.Pm, c: 0xa9a092 });
    for (let i = 0; i <= 3; i++) K.box(M.brick, 0.5, 3.0, 0.5, -w / 2 + 0.25 + i * (w - 0.5) / 3, 0, fz + 0.2, { P: a.Pm });
    for (let i = 0; i < 3; i++) { const lx = -w / 2 + 0.25 + (i + 0.5) * (w - 0.5) / 3; K.quad(DM, 2.3, 2.75, lx, 1.42, fz + 0.04, { P: a.Pm, uv: U.tealDoor }); }
    K.quad(DM, 0.8, 0.8, -0.1, 2.72, fz + 0.5, { P: a.Pm, uv: U.roundSign });
    B.row(M4(0, 0, 0, PI / 2, a.Pm), d, w / 2, 0, ['louvre', 'ac', null, 'ac', 'louvre'], 3.6, {});
    { const p = L(a, -w / 2 - 0.4, fz + 1.1); P.spiritHouse(p.x, p.z, a.face); K.nc(() => { for (const s of [-1, 1]) K.cyl(M.paint, 0.03, 0.05, 0.7, p.x + s * 0.3, 1.2, p.z + 0.2, { n: 5, c: 0xf2c21b }); }); }
    { const q0 = L(a, -3.6, fz + 1.0), q1 = L(a, 1.6, fz + 1.1); P.potRow(q0.x, q0.z, q1.x, q1.z, 9, 1.5); for (const lx of [-1.5, 1.2]) { const p = L(a, lx, fz + 1.5); K.nc(() => K.cyl(M.plaster, 0.16, 0.22, 0.9, p.x, 0, p.z, { n: 8, c: 0xf2f0ea })); P.bush(p.x, p.z, 1.1, 0.9, 'fern', 0xb8d880, 0.9); } }
    for (const [lx, lz, s] of [[3.2, fz + 1.3, 2.6], [4.4, fz + 0.9, 2.2], [2.4, fz + 0.7, 1.8]]) { const p = L(a, lx, lz); P.bush(p.x, p.z, s, s * 0.8, 'bush', 0x9ab0e8); P.bush(p.x + 0.2, p.z + 0.2, s * 0.8, s * 0.7, 'flower', 0xb8c8ff, 0.3); }
    lightSpot(L(a, 0, fz + 2), 2.5, 0xffd9a8, 12, 13);
  }
  // --- narrow gap with a white iron gate, then the two-storey house: iron fence, tin lean-to, weathered timber box
  {
    { const g = nl(-397.3, 5.2); K.quad(M.cut, 1.5, 1.9, g.x, 0.95, g.z, { ry: g.face, uv: CUT.rail, c: 0xf2f0ea }); col(g.x, g.z, 1.5, 0.2, g.face); K.nc(() => K.cyl(M.paint, 0.05, 0.05, 3.2, g.x - 0.7, 0, g.z + 0.1, { n: 6, c: 0x7ab4dc })); }
    const w = 10.4, d = 11, a = nl(-391.5, 6.6 + d / 2), fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 3.0, c: 0xe9e6dc, c2: 0xf4f2ec, trim: 0xfaf8f2, hood: true, upWin: ['glass', 'shutter'], front: { g: ['shopOpen', 'shopOpen', null], u: ['glass', 'glass', 'glass', null] }, roof: { k: 'hip', m: 'tile', c: 0x6e4e3e, h: 1.8, ov: 0.8 } });
    B.awning(M4(-1.7, 3.0, fz, 0, a.Pm), 7, 2.6, 0.55, M.corr, 0xb08a70, { posts: 2, postH: 3.0, pc: 0xf2f0ea });
    // fence on the lane: white wrought iron (west), then the white vent-block wall under the timber box (east)
    const f0 = L(a, -w / 2, fz + 2.65), f1 = L(a, 1.7, fz + 2.65), f2 = L(a, w / 2, fz + 2.65);
    run(f0, f1, 2.3, (x, z, len, ry) => K.quad(M.cut, len, 1.85, x, 0.95, z, { ry: ry - PI / 2, uv: CUT.rail, c: 0xf6f4ee })); posts(f0, f1, 3.4, 2.0, 0xf2f0ea, 0.22);
    K.wall(M.plaster, 3.5, 3.0, 0.2, 3.45, 0, fz + 2.65, { P: a.Pm, c: 0xf0eee8, g: 0.35 }); for (const lx of [2.55, 4.3]) K.quad(DM, 1.5, 0.8, lx, 1.2, fz + 2.77, { P: a.Pm, uv: U.ventSq }); K.quad(M.cut, 3.0, 0.9, 3.45, 2.35, fz + 2.77, { P: a.Pm, uv: CUT.chain, c: 0x5a5a56 }); K.box(M.paint, 3.1, 1.0, 0.03, 3.45, 1.85, fz + 2.76, { P: a.Pm, c: 0x3a3a36 });
    K.wall(M.plaster, 0.2, 3.0, 2.7, w / 2 - 0.1, 0, fz + 1.35, { P: a.Pm, c: 0xf0eee8, g: 0.35 }); { const p = L(a, 3.45, fz + 1.4); col(p.x, p.z, 3.6, 2.8, a.face); }
    K.box(M.teak, 3.6, 2.7, 2.9, 3.45, 3.0, fz + 1.4, { P: a.Pm, c: 0x8f806c }); for (const [fr, fw, fd, lx, lz] of [[0, 3.6, 1.46, 3.45, fz + 1.4], [PI / 2, 2.9, 1.81, 3.45, fz + 1.4], [-PI / 2, 2.9, 1.81, 3.45, fz + 1.4]]) K.quad(DM, fw, 2.7, 0, 4.35, fd, { P: M4(lx, 0, lz, fr, a.Pm), uv: U.oldWood });
    K.add(B.roofUV(new THREE.BoxGeometry(4.0, 0.05, 3.3), M.corr), M.corr, M4(3.45, 5.78, fz + 1.4, 0, a.Pm, 0.06), 0x8a8478);
    K.nc(() => { K.cyl(M.teak, 0.07, 0.09, 6.6, w / 2 + 0.1, 0, fz + 2.8, { P: a.Pm, n: 6, c: 0x8a6a50 }); K.box(M.metal, 1.6, 0.03, 0.03, w / 2 + 0.1, 6.5, fz + 2.8, { P: a.Pm, c: 0xb8bcc0 }); K.box(M.metal, 0.03, 0.03, 1.2, w / 2 + 0.1, 6.2, fz + 2.8, { P: a.Pm, c: 0xb8bcc0 }); });
    { const g = nl(-385.4, 4.3); K.quad(M.cut, 2.3, 1.7, g.x, 0.85, g.z, { ry: g.face, uv: CUT.rail, c: 0xf2f0ea }); col(g.x, g.z, 2.3, 0.2, g.face); }
  }

  /* --- THE HOTEL SPOT: white two-storey house, terracotta gable roof, tile-hooded casements, scalloped arch porch --- */
  const hotel = nl(-381.2, 7.6 + 7.5);
  {
    const a = hotel, w = 8, d = 15, fz = d / 2, WH = 0xf6f4ee, MR = 0x8c4038;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.3, fh: 3.2, c: WH, trim: 0xfaf8f2, hood: true, upWin: ['glass', 'glass', 'glassLit'], front: { g: [null, null], u: [null, null] }, roof: { k: 'gableF', m: 'tile', c: 0x9c6650, h: 2.4, ov: 0.95, barge: 0x6a4030 } });
    K.box(M.paint, w + 0.5, 0.26, 1.5, 0, 0, fz + 0.6, { P: a.Pm, c: MR, r: 0.03 }); K.box(M.paint, w + 0.04, 0.5, d + 0.04, 0, 0, 0, { P: a.Pm, c: MR });
    K.quad(DM, 3.5, 3.0, -2.05, 1.76, fz + 0.035, { P: a.Pm, uv: U.hotArch }); K.quad(DM, 3.5, 3.0, 2.05, 1.76, fz + 0.035, { P: a.Pm, uv: U.hotGate });
    K.box(M.plaster, w + 0.3, 0.16, 0.34, 0, 3.24, fz + 0.1, { P: a.Pm, c: 0xfaf8f2 }); K.box(M.paint, 0.36, 0.14, 0.03, 0.05, 3.02, fz + 0.03, { P: a.Pm, c: 0x2f8a56 });
    K.box(M.plaster, 6.9, 1.02, 0.07, 0, 3.46, fz + 0.01, { P: a.Pm, c: 0xb4c2c8 });
    for (const s of [-1, 1]) {
      K.quad(DM, 2.75, 2.4, s * 1.95, 5.42, fz + 0.045, { P: a.Pm, uv: U.hotWin });
      K.box(M.tile, 2.9, 0.07, 0.75, s * 1.95, 6.28, fz + 0.32, { P: a.Pm, rx: 0.5, c: 0x9c6650 }); for (const k of [-1.25, 1.25]) K.box(M.plaster, 0.14, 0.4, 0.5, s * 1.95 + k, 5.95, fz + 0.24, { P: a.Pm, c: 0xfaf8f2 });
      K.box(M.paint, 0.5, 0.42, 0.05, s * 1.25, 7.25, fz + 0.03, { P: a.Pm, c: 0x4a3a34 });
      K.nc(() => { K.box(M.paint, 0.12, 0.2, 0.14, s * 3.55, 3.75, fz + 0.1, { P: a.Pm, c: 0x2a2a2c }); P.lampBall('sodium', 0.07, s * 3.55, 3.68, fz + 0.14, { P: a.Pm }); });
    }
    // west side: second arched porch door and awninged windows
    { const Pw = M4(0, 0, 0, -PI / 2, a.Pm); K.quad(DM, 3.0, 2.9, 3.6, 1.7, w / 2 + 0.035, { P: Pw, uv: U.hotArch }); for (const lx of [-3.5, 0.2]) K.box(M.tile, 1.6, 0.06, 0.6, lx, 5.95, w / 2 + 0.26, { P: Pw, rx: 0.5, c: 0x9c6650 }); }
    // front garden behind the white post-and-railing fence; mango trees; drive on the east side
    const f0 = nl(-385.2, EDGE), f1 = nl(-377.0, EDGE), f2 = L(a, w / 2 + 0.9, -fz);
    for (const [p, q] of [[f0, f1], [f1, f2]]) { blockWall(p, q, 0.5, 0xf4f2ec); rail(p, q, 0.95, 0x34343a, 'rail', 0.5, false); posts(p, q, 2.7, 1.6, 0xf0eee8, 0.3); }
    { const p0 = L(a, -w / 2 - 1.3, -fz), p1 = L(a, -w / 2 - 1.3, fz + 2.6); blockWall(p0, p1, 1.5, 0xf4f2ec); }
    poly(M.ground, [nl(-385.2, 4.1), nl(-377.2, 4.1), L(a, w / 2 + 0.7, fz + 0.5), L(a, -w / 2 - 1.1, fz + 0.5)], 0.02, 0xcdb48e);
    for (const [lx, lz, s] of [[-3.4, fz + 3.0, 0.7], [3.5, fz + 2.9, 0.55]]) { const p = L(a, lx, lz); P.tree(p.x, p.z, s, { c: 0x5f9a40, nocol: true, n: 4 }); }
    { const q0 = L(a, -0.6, fz + 0.9), q1 = L(a, 3.4, fz + 0.9); P.potRow(q0.x, q0.z, q1.x, q1.z, 4, 1.5); const p = L(a, 0.6, fz + 1.9); P.bush(p.x, p.z, 1.6, 1.2, 'fern', 0xc4dc7a); }
    signPost({ x: f1.x - 0.4, z: f1.z + 0.05 }, 'redPlate', 0.5, 0.5, 1.75, a.face);
    { const p = L(a, 0, fz + 2.5); P.pool(p.x, p.z, 5.5, 0xffc890, 0.7); lightSpot(L(a, 0, fz + 1.6), 3.2, 0xffd9a8, 18, 15, 1); }
  }
  // --- concrete drive north to the red house at the back
  {
    poly(M.conc, [nl(-376.4, 2.9), nl(-373.4, 2.9), nl(-373.0, 34), nl(-376.0, 34)], 0.013, 0xcdc8bc);
    far(() => {
      const r = nl(-371.5, 40); B.house({ x: r.x, z: r.z, ry: r.face, w: 10, d: 8, fl: 2, c: 0xa8463c, far: true, upWin: ['glass'], roof: { k: 'gable', m: 'tile', c: 0x7c4a3c, h: 1.6 } });
      const g = nl(-386, 34); B.house({ x: g.x, z: g.z, ry: g.face, w: 12, d: 8, fl: 1, gh: 3.4, c: 0xe9e6dc, far: true, roof: { k: 'gable', m: 'corr', c: 0xd9d6cc, h: 1.3 } });
      const s = nl(-398, 26); B.house({ x: s.x, z: s.z, ry: s.face, w: 12, d: 12, fl: 2, c: 0x9a8f86, far: true, roof: { k: 'gable', m: 'corr', c: 0x55504c, h: 1.8 } });
      for (const [x, dd, s2] of [[-394, 21, 1.7], [-389, 24, 1.4], [-364, 34, 1.5], [-410, 44, 1.6], [-346, 30, 1.6]]) { const p = nl(x, dd); P.tree(p.x, p.z, s2, { far: true, nocol: true }); }
    });
  }
  // --- grey bungalow with a terracotta hip roof behind a white wall, round-vent blocks and red-brown slatted gates
  {
    const a = nl(-366.6, 9.2 + 6.5), w = 10.4, d = 13, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.3, c: 0xc6cacc, trim: 0xf6f4ee, hood: true, front: { g: ['glass', 'glass', 'door', 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0x966452, h: 2.0, ov: 0.9 } });
    K.box(M.brick, 0.5, 3.1, 0.5, 1.3, 0, fz + 1.4, { P: a.Pm }); K.box(M.conc, 5.4, 0.16, 1.9, 2.6, 3.1, fz + 0.9, { P: a.Pm, c: 0xe9e7e1 }); K.box(M.conc, 5.4, 0.2, 1.9, 2.6, 0, fz + 0.9, { P: a.Pm, c: 0xd9d6cc });
    const p0 = nl(-373.0, EDGE), p1 = nl(-369.6, EDGE), p2 = nl(-367.4, EDGE), p3 = nl(-362.2, EDGE), p4 = nl(-361.0, EDGE);
    blockWall(p0, p1, 1.6, 0xf4f3ee); ventWall(p1, p2, { cell: 'ventRound', h: 1.6, base: 0.5, mid: 2.2 }); blockWall(p3, p4, 1.6, 0xf4f3ee);
    run(p2, p3, 2.6, (x, z, len, ry) => K.quad(DM, len - 0.08, 1.6, x, 0.86, z, { ry: ry - PI / 2, uv: U.slatGate })); post(p2, 1.8, 0xf4f3ee, 0.34); post(p3, 1.8, 0xf4f3ee, 0.34);
    blockWall(p4, L(a, w / 2 + 1.6, -fz), 1.5, 0xb9b6ae, M.conc); blockWall(p0, L(a, -w / 2 - 1.4, -fz), 1.5, 0xf4f3ee);
    slab(a, M.conc, w + 2.4, 5.4, 0, fz + 2.8, 0xcdc8bc, 0.015);
    { const p = nl(-372.4, 3.3); K.nc(() => { K.cyl(M.paint, 0.07, 0.07, 0.9, p.x, 0, p.z, { n: 6, c: 0xa8463c }); K.cyl(M.paint, 0.1, 0.1, 0.12, p.x, 0.9, p.z, { n: 6, c: 0xa8463c }); }); }
  }
  // --- chain-link fence on concrete posts round the grass lot; coconut palm
  {
    const p0 = nl(-360.6, EDGE), p1 = nl(-347.6, EDGE + 0.2);
    rail(p0, p1, 1.5, 0xc2c6ca, 'chain', 0.35); run(p0, p1, 100, (x, z, len, ry) => K.box(M.conc, 0.14, 0.38, len, x, 0, z, { ry, c: 0xb9b6ae }), false); posts(p0, p1, 2.9, 1.95, 0xc9c6be, 0.16);
    poly(M.ground, [nl(-360.4, 4.1), nl(-347.6, 4.3), nl(-345, 36), nl(-360, 36)], 0.011, 0xb0b46c);
    { const p = nl(-352, 14.5); P.palm(p.x, p.z, 9.5, { nocol: true }); const q = nl(-357.5, 9); P.tree(q.x, q.z, 0.8, { nocol: true, c: 0x5f9a40 }); const b = nl(-350, 11); P.bush(b.x, b.z, 2.4, 1.8, 'bush', 0x86b04a); }
  }

  /* =====================================================================
     HOTEL LANE — SOUTH SIDE (west to east)
     ===================================================================== */
  // --- old grey block wall with a vent top in front of the white corner house
  ventWall(sl(-449.4, EDGE), sl(-428.2, EDGE), { h: 1.5, base: 0.75, c: 0x9c978c, tint: 0xa9a498, mid: 3.5 });
  // --- overgrown strip: bananas behind a low tin fence
  {
    sheet(sl(-427.8, EDGE), sl(-420.6, EDGE), 0.85, [0x9a7a64, 0x8a8478, 0xa0705a], 1.1);
    bananas([[-427, -722.5, 1.5], [-424.6, -724.2], [-422.6, -722.8, 1.4], [-425.6, -719.5], [-421.2, -719.8], [-430, -713, 1.4]]);
    for (let i = 0; i < 8; i++) { const p = sl(rnd(-428, -420.5), rnd(5, 11)); P.bush(p.x, p.z, rnd(1.4, 2.4), rnd(0.9, 1.6), pick(['bush', 'fern']), pick([0x98bc58, 0xa8cc68])); }
    { const p = T(-428.5, -709); P.tree(p.x, p.z, 1.3, { far: true, nocol: true }); }
  }
  // --- dirt parking with two cars and blue barrels; rain trees over the lane; corn field behind
  {
    poly(M.ground, [sl(-420.4, 2.95), sl(-366, 2.95), sl(-366, 13), sl(-420.4, 13)], 0.012, 0xcdaa84);
    { const p = sl(-415, 8.2); P.car(p.x, p.z, p.face + PI / 2 + 0.5, 'sedan', 0xc0303a); const q = sl(-409.6, 7.4); P.car(q.x, q.z, q.face + PI / 2 + 0.75, 'sedan', 0x2e3036); const b = sl(-405.6, 4.6); P.barrel(b.x, b.z, 0x2a5fa8); P.barrel(b.x + 0.7, b.z + 0.2, 0x2a5fa8); }
    for (const [x, dd, s] of [[-418, 13.5, 1.0], [-411, 14.5, 1.2], [-403.5, 13, 0.9]]) { const p = sl(x, dd); P.tree(p.x, p.z, s, { nocol: true, c: 0x6f9a48 }); }
    bananas([[-414, -716], [-407, -718.5], [-401, -720.5]]);
    for (const [x, z, s] of [[-393, -729.3, 2.3], [-381.2, -732.6, 2.4], [-374.6, -730.6, 2.0]]) P.tree(x, z, s, { kind: 'rain', c: 0x6a964a, n: 8 });
    // corn rows
    poly(M.ground, [sl(-420, 13), sl(-352, 13), sl(-352, 52), sl(-420, 52)], 0.009, 0x93b060);
    K.nc(() => { for (let r = 0; r < 9; r++) { const p = sl(-399 - (r % 2), 15 + r * 3.6), q = sl(-362, 15 + r * 3.6); P.grassLine(p.x, p.z, q.x, q.z, 22, 1.5); } });
    wire(sl(-372, EDGE), sl(-349, EDGE + 0.1), { h: 1.15, wood: true, pc: 0x8a7860 });
  }
  // --- the new single-storey house east of the trees (roofed on satellite; Street View still shows the frame)
  {
    const a = frame(-357, -732.4, 332);
    B.house({ x: a.x, z: a.z, ry: a.face, w: 11.5, d: 9, fl: 1, gh: 3.3, c: 0xf2f0ea, hood: true, front: { g: ['glass', 'door', 'glass', 'glass'] }, roof: { k: 'gable', m: 'corr', c: 0xdcdedd, h: 1.5, ov: 0.8 } });
    slab(a, M.ground, 13, 7, 0, 8, 0xcdb48e, 0.012);
  }
  // --- lane poles: cable-nest pole by the corner wall, lamp pole, transformer pole
  {
    const defs = [[-449, 3.3, {}], [-427.2, 3.3, {}], [-398, 3.4, { lamp: -1 }], [-376.8, 3.4, { tx: true }], [-352, 3.4, { lamp: -1 }]];
    const ps = defs.map(([x, dd, o]) => { const a = sl(x, dd); return P.pole(a.x, a.z, a.face + PI / 2, o); });
    if (W._segDpole) ps.unshift(W._segDpole); P.stringLine(ps, { tele: 4 });
  }

  return { pois: [{ name: 'James’s hotel', thai: 'ที่พักของเจมส์', x: hotel.x, z: hotel.z + 6, r: 13 }] };
}
