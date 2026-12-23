// Segment C, Mahawong part: the junction with Ropmueang up to the crossroads at (-381,-595).
// u = metres north of the bend at (-358,-535); off > 0 = west / south side of Mahawong.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { V } from './segC_kit.js';

const PI = Math.PI;

export function buildMahawong(W, C) {
  const { K, M, CUT, FA, R, rnd, pick, col, B, P } = W;
  const MW = W.roads.MW, RM = W.roads.RM, PV = 5.85, Wt = 1, E = -1;
  const sJ = MW.near(-323, -510).s, sB1 = MW.near(-346, -523).s, sB2 = MW.near(-358, -535).s;
  const A = (s, off) => { const a = C.at(MW, s, off); return [a.x, a.z]; };
  const U = (u, off) => C.at(MW, sB2 - u, off), Up = (u, off) => { const a = U(u, off); return [a.x, a.z]; };
  const lotU = (u0, u1, sd, front, d) => C.lot(MW, sB2 - u1, sB2 - u0, sd, front, d);
  const fac = (Pm, cell, w, h, x, y, z, c) => K.quad(M.fac, w, h, x, y, z, { P: Pm, uv: FA[cell], c });
  const rmW = (s, off) => { const a = C.at(RM, s, off); return [a.x, a.z]; };

  /* ================= corner compound fence (white, pierced top) round to its north gate ================= */
  {
    const g0 = [-357.7, -525.5], g1 = [-360.5, -528.3], c1 = [-350, -518.2], c2 = [-341.2, -512.7];
    // the fence follows the rounded kerb of the junction (W.corners.rmWest, street.js) just behind the pavement
    const cr = W.corners && W.corners.rmWest, bend = C.bend || [c2, rmW(22, 6.0)];
    C.wall(g0, c1, { top: 'slots', h: 1.6 }); C.wall(c1, bend[0], { top: 'slots', h: 1.6 });
    for (let i = 0; i < bend.length - 1; i++) C.wall(bend[i], bend[i + 1], { top: 'slots', h: 1.6, sp: 4 });
    C.barGate(g0, g1, 1.5, 0x2f62b0, { posts: 1.75 });
    for (const [x, z, id, w] of [[-355.6, -523.6, 'plate', 1.4], [-353.2, -521.3, 'no', 0.5]]) { const q = MW.near(x, z), a = MW.at(q.s); const ry = Math.atan2(-a.nx, -a.nz); C.sign(M4(x + Math.sin(ry) * 0.1, 0, z + Math.cos(ry) * 0.1, ry), id, 0, 1.05, 0, w); }
    if (cr) for (const k of [2, 6]) { const p = bend[k], q = bend[k + 1], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, ry = Math.atan2(x - cr.O.x, z - cr.O.z); C.sign(M4(x + Math.sin(ry) * 0.1, 0, z + Math.cos(ry) * 0.1, ry), 'no', 0, 1.05, 0, 0.5); }
    { const a = C.at(RM, 14, 12.4); C.standee(a.x, a.z, PI / 2 + 0.2, 'estateV', 1.0, 0.25); }
    K.box(M.conc, 3.6, 0.05, 17, -364.9, 0, -521.1, { ry: -PI / 4, c: 0xcfc9bb });
    // orange / white water barriers down the middle of the junction mouth
    for (let i = 0; i < 4; i++) { const a = C.at(MW, sJ - 9.5 - i * 1.75, 0.2); K.box(M.paint, 1.55, 0.85, 0.5, a.x, 0, a.z, { ry: a.ry + PI / 2 + 0.06, c: i % 2 ? 0xf2f0ea : 0xf07a4a, r: 0.12 }); col(a.x, a.z, 1.55, 0.5, a.ry + PI / 2); }
    { const a = C.at(MW, sJ - 8.2, 0.3); P.cone(a.x, a.z); }
  }

  /* ================= old grey breeze-block wall and the houses behind it (west side) ================= */
  {
    const GW = { h: 1.35, base: 0.5, c: 0xb4aea0, pcol: 0xc4beb0, sp: 3.2, pw: 1.7 };
    C.pierced([-360.7, -528.5], [-362.7, -530.5], GW); C.pierced([-362.7, -530.5], Up(1.6, 6.3), GW);
    C.pierced(Up(1.6, 6.3), Up(16, 6.3), GW); C.pierced(Up(20, 6.3), Up(33.6, 6.3), GW);
    C.barGate(Up(16, 6.3), Up(20, 6.3), 1.75, 0x6f8298, { posts: 2.5, pc: 0xc8c2b4 });
    // old two-storey house at the bend: cream ground floor, grey boards, rusty roof, green awning
    const hx = -379.5, hz = -533.5, hry = 2.19, Ph = M4(hx, 0, hz, hry);
    B.house({ x: hx, z: hz, ry: hry, w: 20, d: 10, fl: 2, gh: 3.0, fh: 2.8, c: 0xe8e0cc, up: 'cboard', c2: 0x93938a, trim: 0x77776e, upWin: ['shutter', 'glass', 'shutter'], front: { g: ['glass', 'door', 'roller', 'glass', 'door'], u: ['shutter', 'shutter', 'glass', 'shutter', 'shutter'] }, roof: { k: 'gable', m: 'corr', c: 0x9c6c52, h: 1.6, ov: 0.7 }, awn: { m: 'corr', c: 0x4f9a7c, dep: 2.0, w: 8, drop: 0.4 }, lit: 0.3 });
    { const p = V(-10.2, 0, 2.5).applyMatrix4(Ph); C.sign(M4(p.x, 0, p.z, hry - PI / 2), 'seed', 0, 2.3, 0.05, 3.4); }
    K.box(M.conc, 9, 0.05, 6, 0, 0, 8, { P: Ph, c: 0xc9c3b5 });
    for (const [x, z, sc, k] of [[-366.2, -537.5, 1.5, 'mango'], [-369.5, -545.5, 1.9, 'mango'], [-372.5, -553, 1.5, 'mango'], [-365.5, -530.2, 1.1, 'mango'], [-386, -547, 1.6, 'rain']]) P.tree(x, z, sc, { kind: k, c: pick([0x5f8a3e, 0x6f9440]) });
    for (const [u, off] of [[4.5, 8.6], [7, 9.6], [12.5, 8.4]]) { const a = U(u, off); P.banana(a.x, a.z, rnd(1.0, 1.3)); }
    for (const [u, off] of [[9.5, 8.2], [10.5, 9.2], [11.2, 8.0]]) { const a = U(u, off); P.palm(a.x, a.z, rnd(4.5, 6), { areca: true, nocol: true }); }
    // grey wooden house with the tin roof, set back behind the steel gate
    const t = lotU(17.5, 29.5, Wt, 15.5, 9);
    C.house(t, { fl: 2, gh: 2.9, fh: 2.9, wall: 'cboard', c: 0xa9a9a0, c2: 0x9d9d94, trim: 0x77776e, upWin: ['glass', 'shutter'], front: { g: ['shutter', 'door', 'glass', 'shutter'], u: ['glass', 'glass', 'shutter', 'glass'] }, roof: { k: 'gable', m: 'corr', c: 0xc6cace, h: 1.5, ov: 0.8 }, awn: { m: 'corr', c: 0xa6aaae, dep: 1.8, drop: 0.4 }, lit: 0.3 });
    { const y = lotU(13.5, 31, Wt, 6.5, 9); K.box(M.conc, y.w, 0.04, y.d, 0, 0, 0, { P: y.Pm, c: 0xc6c0b2 }); }
    // college billboard over the wall, cream switch cabinet by the pole
    { const b = lotU(21.6, 27.8, Wt, 7.3, 0.2), Pm = b.Pm; for (const x of [-2.6, 0, 2.6]) K.box(M.metal, 0.09, 5.4, 0.09, x, 0, -0.1, { P: Pm, c: 0x8a8c8e }); K.box(M.paint, 6.3, 3.2, 0.08, 0, 2.2, 0, { P: Pm, c: 0xe8e6e0 }); C.sign(Pm, 'college', 0, 3.8, 0.05, 6.2); for (const x of [-2.6, 2.6]) K.rod(M.metal, V(x, 4.6, -0.1), V(x, 0, -2.2), 0.03, { P: Pm, c: 0x8a8c8e }); }
    { const a = U(32.9, 6.6); const Pm = M4(a.x, 0, a.z, a.ry - PI / 2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.metal, 0.05, 0.7, 0.05, sx * 0.4, 0, sz * 0.2, { P: Pm, c: 0x6a6c6e }); K.box(M.paint, 1.0, 1.25, 0.55, 0, 0.7, 0, { P: Pm, c: 0xe9e2cc, r: 0.04 }); K.box(M.paint, 1.1, 0.06, 0.65, 0, 1.95, 0, { P: Pm, c: 0xd8d0b8 }); for (const sx of [-0.25, 0.25]) K.quad(M.fac, 0.3, 0.3, sx, 1.6, 0.285, { P: Pm, uv: FA.louvre }); col(a.x, a.z, 1.0, 0.6, a.ry); }
  }

  /* ================= three-storey shophouse row, five bays (west side, u 34-59) ================= */
  {
    const l = lotU(34.2, 59.2, Wt, 6.9, 14), Pm = l.Pm, w = l.w, fd = l.fd, bw = w / 5, GH = 3.5, FH = 3.1;
    C.house(l, { fl: 3, gh: GH, fh: FH, c: 0xf2f0ea, front: { g: ['foldGate', 'foldGate', 'glassFront', 'roller', 'glassFront'], u: [null] }, roof: { k: 'gable', m: 'tile', c: 0xa64a3c, h: 2.1, ov: 0.5 }, lit: 0.35 });
    const cols = [0xa6dc9c, 0xa6dc9c, 0xf2f0ea, 0xc9cdd6, 0xf2f0ea];
    for (let i = 0; i < 5; i++) {
      const cx = -w / 2 + (i + 0.5) * bw, mint = i < 2;
      K.box(i === 3 ? M.corr : M.plaster, bw - 0.5, 2 * FH - 0.1, 0.06, cx, GH + 0.05, fd + 0.02, { P: Pm, c: cols[i] });
      for (let f = 0; f < 2; f++) {
        const y0 = GH + f * FH;
        fac(Pm, R() < 0.3 ? 'glassLit' : 'glass', 2.6, 1.25, cx, y0 + 1.75, fd + 0.07);
        for (let k = 0; k < 6; k++) K.box(M.paint, 0.03, 1.25, 0.02, cx - 1.25 + k * 0.5, y0 + 1.12, fd + 0.085, { P: Pm, c: 0x5a4a44 });
        if (i !== 3) K.box(M.plaster, bw - 1.1, 0.85, 0.85, cx, y0 + 0.08, fd + 0.42, { P: Pm, c: mint ? 0x8fd088 : 0xeeece6, r: 0.06 });
        if (i === 2 && f === 0) K.box(M.paint, bw - 1.3, 0.5, 0.06, cx, y0 + 2.5 - 2.0, fd + 0.86, { P: Pm, c: 0xd0483a });
      }
    }
    for (let i = 0; i <= 5; i++) K.box(M.plaster, 0.42, 2 * FH + 0.3, 0.16, -w / 2 + i * bw + (i === 0 ? 0.21 : i === 5 ? -0.21 : 0), GH, fd + 0.06, { P: Pm, c: i <= 2 ? 0xf2b4b4 : 0xf2f0ea });
    for (const gx of [-w / 2 + bw, w / 2 - bw]) { B.gable(M4(gx, GH + 2 * FH + 0.1, fd - 1.4, PI / 2, Pm), 3.2, bw * 1.6, 1.5, 0.3, M.tile, 0xa64a3c, M.plaster, 0xf0e6d6, { barge: 0x7a3a2e, bargeW: 0.18 }); }
    // striped scalloped awning, shop signs
    B.awning(M4(0, 3.3, fd, 0, Pm), w + 0.2, 1.9, 0.55, M.fabric, 0xd8c85e, {}); for (let i = 0; i < 12; i++) K.box(M.fabric, 0.5, 0.045, 1.98, -w / 2 + 1.1 + i * 2.1, 3.03, fd + 0.95, { P: Pm, c: 0x6fae5c, rx: Math.atan2(0.55, 1.9) });
    { const n = 16; for (let i = 0; i < n; i++) K.quad(M.cut, (w + 0.2) / n, 0.34, -w / 2 + (i + 0.5) * (w + 0.2) / n, 2.6, fd + 1.91, { P: Pm, uv: CUT.lace, c: i % 2 ? 0xe8d870 : 0x8fc46a }); }
    C.sign(Pm, 'konrak', 0, 2.95, fd + 0.3, 2.6, { lit: true, board: 0x6a5a20 }); C.sign(Pm, 'fancy', 2 * bw - 0.9, GH + 0.85, fd + 0.95, 2.9, { board: 0x8a2a4a }); C.sign(Pm, 'clinic', 2 * bw + 1.6, GH + 0.8, fd + 0.98, 2.7, { lit: true, board: 0x3a2060 });
    { const Ps = M4(w / 2 + 0.05, 0, fd + 0.5, PI / 2, Pm); C.sign(Ps, 'clinicV', 0, GH + 2.6, 0, 0.9); C.sign(Ps, 'clinicV', 0, GH + 2.6, -0.01, 0.9, { ry: PI }); }
    C.fore(l, PV, 0xd8b8a4, 0.14, M.pave);
    for (const [x, z] of [[0.6, 1.0], [1.6, 0.8], [-1.2, 0.9], [2 * bw - 1.5, 0.9], [2 * bw + 0.8, 0.8]]) { const p = l.L(x, fd + z); P.pot(p.x, p.z, rnd(1.0, 1.5), pick(['fern', 'bush', 'flower'])); }
    for (const [x, c] of [[0.2, 0x3a8a4a], [0.9, 0x3a8a4a], [-0.6, 0x3a8a4a]]) { const p = l.L(x, fd + 1.7); P.stool(p.x, p.z, c); }
    for (const [x, c] of [[-bw * 1.4, 0xb02020]]) { const p = l.L(x, fd + 2.6); P.scooter(p.x, p.z, l.ry + PI / 2 + rnd(-0.3, 0.3), c); }
    W.spots.push({ x: l.L(bw, fd + 2).x, y: 2.5, z: l.L(bw, fd + 2).z, c: 0xffe0b0, i: 16, d: 16 });
    // side-street stub west of the crossroads
    const st = lotU(59.6, 67.6, Wt, PV, 30); K.box(M.conc, st.w, 0.04, st.d, 0, 0, 0, { P: st.Pm, c: 0x9a968e });
  }

  /* ================= east side: mint garden, shed, the mint agri shop, white corner block ================= */
  {
    const MINT = 0xbfe6cf, MF = { h: 1.15, base: 0.5, c: MINT, pcol: 0xd6f0de, sp: 2.6, pw: 1.3, cell: 'rail' };
    // small fenced garden at the tip
    C.pierced(Up(20, -6.4), Up(6.2, -6.4), MF); C.pierced(Up(6.2, -6.4), Up(9.5, -13), MF); C.pierced(Up(9.5, -13), Up(20, -13.6), MF);
    C.poly(M.ground, [Up(20, -6.5), Up(6.4, -6.5), Up(9.6, -12.8), Up(20, -13.4)], 0.03, 0xa8b868);
    { const a = U(11, -9.2); P.tree(a.x, a.z, 0.8, { kind: 'frangipani', c: 0x8aa04a }); const b = U(15, -9.6); P.cycad(b.x, b.z, 1.1); const c = U(17.6, -11.4); P.spiritHouse(c.x, c.z, c.ry + PI / 2); for (let i = 0; i < 6; i++) { const p = U(rnd(8, 19), rnd(-12, -7.4)); P.bush(p.x, p.z, rnd(0.7, 1.2), rnd(0.5, 0.9), pick(['flower', 'fern', 'bush']), 0xffffff); } }
    { const a = U(14.2, -6.0); C.standee(a.x, a.z, a.ry + PI / 2 + 0.2, 'estateV', 0.85, 0.25); }
    // taller mint fence with a sheet gate, open shed with the tan roof
    C.wall(Up(27.9, -6.4), Up(24.4, -6.4), { h: 1.9, c: MINT, sp: 3.5 }); C.sheet(Up(24.4, -6.4), Up(20, -6.4), 1.85, 0xcdeedb, M.paint, { fc: 0x9ccfb4, cap: 0x9ccfb4 });
    { const s = lotU(20.4, 28, E, 8.2, 9), Pm = s.Pm; for (const x of [-s.w / 2 + 0.15, s.w / 2 - 0.15]) for (const z of [s.fd - 0.15, -s.fd + 0.15]) K.box(M.metal, 0.1, 4.2, 0.1, x, 0, z, { P: Pm, c: 0x8a8c8e }); C.flatRoof(Pm, s.w + 0.8, s.d + 1.0, 4.35, 0xdcae6a, { rx: 0.08 }); K.box(M.conc, s.w, 0.04, s.d, 0, 0, 0, { P: Pm, c: 0xc6c0b2 }); C.sign(Pm, 'fert', s.w / 2 - 1.2, 3.6, s.fd + 0.5, 1.9, { ry: -0.5 }); P.crates(s.L(1, 0).x, s.L(1, 0).z, 3); for (let i = 0; i < 3; i++) { const p = s.L(-2 + i * 0.7, -2); P.barrel(p.x, p.z, pick([0x2a5fa8, 0x3a8a4a])); } col(s.L(0, -s.fd).x, s.L(0, -s.fd).z, s.w, 0.3, s.ry); }
    // the single-storey mint shop with the pink fascia board
    {
      const l = lotU(28, 44, E, 6.5, 10), Pm = l.Pm, w = l.w, fd = l.fd;   // local +x runs south
      C.house(l, { fl: 1, gh: 3.4, c: MINT, front: { g: ['foldGate', 'foldGate', 'roller', 'roller'] }, roof: { k: 'flat', ph: 1.5 }, attL: true });
      K.box(M.plaster, w + 0.02, 1.5, 0.2, 0, 3.42, fd - 0.08, { P: Pm, c: 0xf2f0ea });
      K.box(M.paint, 8.6, 1.32, 0.1, -w / 2 + 4.5, 3.5, fd + 0.06, { P: Pm, c: 0xee9484 }); C.sign(Pm, 'nanphuet', -w / 2 + 4.5, 4.16, fd + 0.12, 7.4, { h: 1.2 });
      K.box(M.plaster, w + 0.5, 0.16, 1.4, 0, 3.12, fd + 0.7, { P: Pm, c: MINT, r: 0.04 });
      for (let i = 0; i < 2; i++) K.quad(M.fac, w / 4 - 0.4, 2.75, -w / 2 + (i + 0.5) * w / 4, 1.42, fd + 0.035, { P: Pm, uv: FA.foldGate, c: 0x58c89a });
      for (let i = 2; i < 4; i++) K.quad(M.fac, w / 4 - 0.4, 2.75, -w / 2 + (i + 0.5) * w / 4, 1.42, fd + 0.035, { P: Pm, uv: FA.roller, c: 0xc4f0d8 });
      C.sign(Pm, 'seed', -w / 2 + 2, 2.85, fd + 1.42, 3.2, { h: 0.6 }); C.sign(Pm, 'fert', w / 4 - 0.5, 2.8, fd + 1.42, 2.3); C.sign(Pm, 'promo2', w / 2 - 2.6, 2.8, fd + 1.42, 2.2); C.sign(Pm, 'closed', -w / 2 + 2, 1.6, fd + 0.06, 1.5, { h: 0.6 });
      for (let i = 0; i <= 4; i++) K.box(M.plaster, 0.34, 3.4, 0.14, -w / 2 + i * w / 4 + (i === 4 ? -0.17 : i === 0 ? 0.17 : 0), 0, fd + 0.06, { P: Pm, c: MINT });
    }
    // lower two-storey link with the blue-tiled shop bay
    {
      const l = lotU(44, 53.4, E, 6.5, 11), Pm = l.Pm, w = l.w, fd = l.fd;
      C.house(l, { fl: 1, gh: 3.4, c: 0xe4f2e6, front: { g: ['shopOpen', 'foldGate'] }, roof: { k: 'flat', ph: 0.3 }, attL: true, attR: true });
      K.wall(M.plaster, w, 3.0, l.d - 3, 0, 3.4, -1.5, { P: Pm, c: 0xf2f0e8 }); K.box(M.plaster, w + 0.3, 0.2, l.d - 2.6, 0, 6.4, -1.5, { P: Pm, c: 0xe8e6de });
      K.box(M.plaster, 4.2, 1.0, 0.12, -w / 2 + 2.3, 3.4, fd - 0.4, { P: Pm, c: 0xf2f0e8 }); K.box(M.paint, 4.0, 0.8, 0.02, -w / 2 + 2.3, 3.5, fd - 0.47, { P: Pm, c: 0x6a665c }); for (let i = 0; i < 3; i++) K.quad(M.cut, 4.2 / 3, 0.85, -w / 2 + 0.9 + i * 1.4, 3.9, fd - 0.33, { P: Pm, uv: CUT.arch, c: 0xf2f0e8 });
      for (let i = 0; i < 7; i++) K.box(M.paint, 3.4, 0.1, 0.05, w / 2 - 2.2, 3.9 + i * 0.25, fd - 0.2, { P: Pm, c: 0xecebe4, rx: 0.5 }); B.row(Pm, w, fd - 3, 3.4, ['glass', 'glass', 'glassLit'], 3.0, { ww: 1.5, wh: 1.2 });
      K.box(M.plaster, w + 0.5, 0.16, 1.4, 0, 3.12, fd + 0.7, { P: Pm, c: 0xbfe6cf, r: 0.04 });
      for (const x of [-w / 2 + 0.3, -0.1]) K.box(M.paint, 0.55, 3.1, 0.12, x, 0, fd + 0.06, { P: Pm, c: 0x2a6fd0 }); K.box(M.paint, w / 2 + 0.2, 0.5, 2.0, -w / 4, 0, fd + 1.0, { P: Pm, c: 0x2a6fd0, r: 0.04 }); K.box(M.conc, w / 2 + 0.1, 0.04, 1.9, -w / 4, 0.5, fd + 1.0, { P: Pm, c: 0xd8d4c8 });
      fac(Pm, 'foldGate', w / 2 - 0.6, 2.75, w / 4, 1.42, fd + 0.035, 0x58c89a);
      C.sign(Pm, 'agri', -w / 4 + 0.6, 3.0, fd + 1.42, 1.9, { h: 0.85 }); C.sign(Pm, 'promo', w / 4, 2.85, fd + 1.42, 3.0, { h: 0.55 });
      W.spots.push({ x: l.L(-w / 4, fd + 2).x, y: 2.4, z: l.L(-w / 4, fd + 2).z, c: 0xffe6c0, i: 14, d: 14 });
    }
    // white two-storey corner block with the roof penthouse
    {
      const l = lotU(53.4, 66, E, 6.5, 13), Pm = l.Pm, w = l.w, fd = l.fd; // +x south, so the crossroads corner is at -w/2
      C.house(l, { fl: 2, gh: 3.4, fh: 3.3, c: 0xf2f0e8, trim: 0xe8e6de, front: { g: ['roller', 'roller', 'glassFront'], u: ['glass', 'glass', 'glass', null] }, upWin: ['glass'], roof: { k: 'flat', ph: 0.5 }, attR: true, lit: 0.35 });
      K.box(M.plaster, w + 0.02, 1.0, l.d + 0.02, 0, 0, 0, { P: Pm, c: 0xcdeedb, r: 0.06 });
      K.wall(M.plaster, w * 0.62, 2.6, l.d * 0.6, -w * 0.12, 6.7, -0.5, { P: Pm, c: 0xf0eee6 }); K.box(M.plaster, w * 0.62 + 0.4, 0.16, l.d * 0.6 + 0.4, -w * 0.12, 9.3, -0.5, { P: Pm, c: 0xe6e4dc });
      K.box(M.plaster, w + 1.6, 0.18, 1.5, -0.5, 3.14, fd + 0.75, { P: Pm, c: 0xbfe6cf, r: 0.05 }); K.box(M.plaster, 1.5, 0.18, l.d + 0.6, -w / 2 - 0.75, 3.14, 0.3, { P: Pm, c: 0xbfe6cf, r: 0.05 });
      K.box(M.plaster, w + 0.3, 0.5, 0.5, 0, 6.2, fd + 0.2, { P: Pm, c: 0xf2f0e8 }); for (const x of [-w / 2 + 0.2, -w / 6, w / 6 + 0.4, w / 2 - 0.2]) K.box(M.plaster, 0.3, 2.85, 0.5, x, 3.4, fd + 0.2, { P: Pm, c: 0xf2f0e8 });
      for (let i = 0; i < 8; i++) K.box(M.paint, w / 3 - 0.9, 0.1, 0.05, w / 3 + 0.1, 3.95 + i * 0.25, fd + 0.3, { P: Pm, c: 0xecebe4, rx: 0.5 });
      K.box(M.paint, w / 3 + 0.2, 0.95, 0.1, w / 3, 0, fd + 0.05, { P: Pm, c: 0x2a6fd0 }); C.sign(Pm, 'cafe', w / 3, 2.92, fd + 0.08, 2.0, { lit: true });
      { const Pf = M4(0, 0, 0, -PI / 2, Pm); B.row(Pf, l.d, w / 2, 0, ['roller', 'roller', 'door'], 3.4, {}); B.row(Pf, l.d, w / 2, 3.4, ['glass', 'glass', 'glass', 'glass'], 3.3, { ww: 1.5 }); }
      for (const [x, c] of [[-w / 2 + 1.8, 0x2452a0]]) { const p = l.L(x, fd + 2.0); P.scooter(p.x, p.z, l.ry + PI + rnd(-0.3, 0.3), c); }
      { const p = l.L(w / 3 - 1.6, fd + 0.7); C.standee(p.x, p.z, l.ry, 'poster2', 0.5, 0.2); P.pot(p.x + 0.6, p.z, 1.1); }
      K.box(M.conc, w + 1.5, 0.12, 6.5 - PV + 0.2, -0.4, 0, fd + (6.5 - PV) / 2, { P: Pm, c: 0xd8c8b8 });
      W.spots.push({ x: l.L(w / 3, fd + 2).x, y: 2.4, z: l.L(w / 3, fd + 2).z, c: 0xffe0b0, i: 14, d: 14 });
      const st = lotU(66.4, 75.5, E, PV, 34); K.box(M.conc, st.w, 0.04, st.d, 0, 0, 0, { P: st.Pm, c: 0x9a968e });
    }
    // grey two-storey block behind the mint shop
    K.setFar(true); { const f = lotU(40, 54, E, 20, 9); C.house(f, { fl: 2, c: 0xd8d8d2, far: true, roof: { k: 'flat' } }); } K.setFar(false);
  }

  /* ================= the old city wall (brick rampart) on its grass bank, east of the road ================= */
  {
    const S = [-332.4, -529.6], N = [-340.8, -578.6], dx = N[0] - S[0], dz = N[1] - S[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ry = Math.atan2(ux, uz), BR = 0xffffff;
    const Pm = M4(S[0], 0, S[1], ry);  // local +z runs north along the wall
    C.poly(M.ground, [A(sJ - 4, -6.3), A(sB1, -6.4), A(sB2 + 2, -6.6), Up(5, -6.6), Up(9.6, -13.2), Up(29, -17.6), Up(47, -17), [-322, -584], [-322, -517.5]], 0.02, 0xb4b06e);
    K.box(M.ground, 6.5, 0.5, L + 4, 0, -0.12, L / 2 - 1, { P: Pm, c: 0xa8a862, r: 0.4 });                     // low bank
    K.wall(M.cbrick, 2.3, 1.6, L - 5, 0, 0.3, L / 2 + 2.5, { P: Pm, c: BR, g: 0.35 }); K.wall(M.cbrick, 1.9, 2.7, L - 5, 0, 1.6, L / 2 + 2.5, { P: Pm, c: BR, g: 0.1 });
    { const n = Math.floor((L - 5) / 1.25); for (let i = 0; i < n; i++) for (const sx of [-1, 1]) K.box(M.cbrick, 0.34, 0.62, 0.72, sx * 0.78, 4.3, 5.4 + i * 1.25, { P: Pm, c: BR, r: 0.05 }); K.box(M.cbrick, 1.3, 0.12, L - 5, 0, 4.24, L / 2 + 2.5, { P: Pm, c: 0xf0e0d0 }); }
    // ruined, stepped south end
    [[3.7, 1.9], [3.0, 2.0], [2.3, 2.1], [1.6, 2.3], [0.95, 2.6], [0.45, 3.0]].forEach(([h, wd], i) => K.wall(M.cbrick, wd, h, 1.02, rnd(-0.1, 0.1), 0.25, 4.5 - i * 0.95, { P: Pm, c: BR, g: 0.3, r: 0.1 }));
    K.box(M.ground, 4.2, 0.5, 3, 0.2, 0, -1.6, { P: Pm, c: 0xa89870, r: 0.4 });
    // brick turret with a little tiled roof at the north end
    K.wall(M.cbrick, 3.0, 5.0, 3.0, 0, 0.3, L + 0.9, { P: Pm, c: BR, g: 0.3 }); K.box(M.cbrick, 3.3, 0.3, 3.3, 0, 5.3, L + 0.9, { P: Pm, c: 0xf0e0d0 }); B.hip(M4(0, 5.6, L + 0.9, 0, Pm), 3.0, 3.0, 1.3, 0.25, M.tile, 0xc87850);
    col(S[0] + ux * L / 2, S[1] + uz * L / 2, 2.6, L + 4, ry);
    // paver path, info boards, bench, striped lamp pole, promo board
    K.box(M.pave, 1.9, 0.045, 30, -325.3, 0, -532.5, { ry: 0.09, c: 0xe2a690 });
    for (const [x, z, w] of [[-327.4, -526.2, 1.0], [-326.6, -529.4, 1.3]]) { const Pb = M4(x, 0, z, 2.6); for (const s of [-1, 1]) K.box(M.paint, 0.07, 1.7, 0.07, s * w / 2, 0, 0, { P: Pb, c: 0x4a4a48 }); K.box(M.paint, w + 0.1, 0.85, 0.06, 0, 0.9, 0, { P: Pb, c: 0x5a5a56, r: 0.02 }); K.quad(M.paint, w - 0.1, 0.65, 0, 1.33, 0.035, { P: Pb, c: 0xd8d4c4 }); col(x, z, w, 0.3, 2.6); }
    P.bench(-323.6, -534.5, -PI / 2 + 0.1, 1.7, 0xb8a078); P.bench(-327.2, -540, PI / 2 + 0.2, 1.7, 0xb8a078);
    { const a = C.at(MW, sB1 + 4, -6.9); const po = P.pole(a.x, a.z, a.ry, { lamp: 1, h: 9.4 }); for (let i = 0; i < 4; i++) K.cyl(M.paint, 0.185, 0.19, 0.38, a.x, 0.3 + i * 0.38, a.z, { n: 4, ry: a.ry + PI / 4, c: i % 2 ? 0x1c1c1c : 0xe8c020 }); const b = C.at(MW, sJ - 2, -7.2), p2 = P.pole(b.x, b.z, b.ry, { h: 9 }); const c = U(-8, -6.6), p3 = P.pole(c.x, c.z, c.ry, { h: 9 }); P.stringLine([p2, po, p3], { tele: 3 }); }
    { const a = C.at(MW, sB1 - 6, -7.4); C.standee(a.x, a.z, a.ry - PI / 2 + PI, 'yellow', 1.1, 0.9); }
    // shade trees behind the wall (the little park)
    for (const [x, z, sc, kind, c] of [[-327.5, -557, 2.5, 'rain', 0x5f8a3e], [-325.5, -573, 2.3, 'rain', 0x6a9442], [-330.5, -543.5, 1.5, 'mango', 0xc890a0], [-324, -545, 1.9, 'rain', 0x5f8a3e], [-334, -586, 1.8, 'mango', 0x5f8a3e]]) P.tree(x, z, sc, { kind, c });
    { const a = U(2.5, -8.6); P.tree(a.x, a.z, 0.9, { kind: 'frangipani', c: 0x90a050 }); }
    W.zone(-345, -590, -321, -518);
  }

  /* ================= the crossroads at (-381,-595): fenced traffic island, hatching, arm ends ================= */
  {
    // Street View / satellite: a narrow island sits in Mahawong's southern mouth, 9-15 m short of the crossing,
    // on the centre line (a touch to its east, so the keep-left lane to the hotel runs clear past it): concrete with a red-and-white picket fence, two globe lamps, a direction
    // board facing north-bound traffic and a yellow hatched wedge painted on the road in front of it.
    const OFF = -0.7, IW = 1.8, u0 = 51, u1 = 57.4, IL = u1 - u0, a = U((u0 + u1) / 2, OFF), Pm = M4(a.x, 0, a.z, a.ry);   // local +z = south
    K.box(M.conc, IW, 0.2, IL, 0, 0, 0, { P: Pm, c: 0xd2ccbe, r: 0.08, mode: 'rigid' });
    K.nc(() => {
      const RED = 0xd23a30, WH = 0xf4f1ea, hw = IW / 2 - 0.12, hl = IL / 2 - 0.12;
      const side = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.26), ry = Math.atan2(x1 - x0, z1 - z0);
        for (const y of [0.42, 0.98]) K.box(M.paint, 0.05, 0.07, L, (x0 + x1) / 2, y, (z0 + z1) / 2, { P: Pm, ry, c: WH });
        for (let i = 0; i <= n; i++) { const t = i / n; K.box(M.paint, 0.09, 0.95, 0.035, x0 + (x1 - x0) * t, 0.2, z0 + (z1 - z0) * t, { P: Pm, ry: ry + PI / 2, c: i % 2 ? WH : RED }); }
      };
      side(-hw, -hl, hw, -hl); side(hw, -hl, hw, hl); side(hw, hl, -hw, hl); side(-hw, hl, -hw, -hl);
      for (const [x, z] of [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]) for (let i = 0; i < 4; i++) K.box(M.paint, 0.13, 0.3, 0.13, x, 0.2 + i * 0.3, z, { P: Pm, c: i % 2 ? WH : RED });
      // globe lamps on black posts
      for (const z of [-hl + 0.5, hl - 0.9]) { K.cyl(M.paint, 0.04, 0.055, 2.7, 0, 0.2, z, { P: Pm, n: 6, c: 0x222222 }); P.lampBall('white', 0.2, 0, 3.05, z, { P: Pm }); }
      // direction board at the south end: white panel, black arrows, striped posts
      for (const x of [-0.56, 0.56]) for (let i = 0; i < 7; i++) K.box(M.paint, 0.08, 0.3, 0.08, x, 0.2 + i * 0.3, hl - 0.25, { P: Pm, c: i % 2 ? WH : RED });
      K.box(M.paint, 1.4, 1.0, 0.05, 0, 1.3, hl - 0.25, { P: Pm, c: WH, r: 0.02 }); K.box(M.paint, 1.46, 1.06, 0.03, 0, 1.27, hl - 0.26, { P: Pm, c: 0x2a2a2a });
      if (W.DC && W.DC.arrow) for (const [x, rz] of [[-0.34, 0.5], [0.34, -0.5]]) K.quad(M.decal, 0.34, 0.8, x, 1.8, hl - 0.215, { P: Pm, uv: W.DC.arrow, c: 0x181818, rz });
    });
    col(a.x, a.z, IW - 0.2, IL - 0.2, a.ry);
    W.spots.push({ x: a.x, y: 3.0, z: a.z, c: 0xffe2b0, i: 14, d: 15 });
    // yellow hatched wedge on the road south of the island, white edge lines
    {
      const y = 0.022, tipU = u0 - 8.5, hwI = IW / 2, pos = [], uv = [], add3 = (p, q, r) => { for (const v of [p, q, r]) { pos.push(v.x, y, v.z); uv.push(v.x / 1.6, v.z / 1.6); } };
      const n = 8; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, ua = u0 + (tipU - u0) * t0, ub = u0 + (tipU - u0) * t1, wa = hwI * (1 - t0), wb = hwI * (1 - t1); const A = U(ua, OFF * (1 - t0) - wa), Bq = U(ua, OFF * (1 - t0) + wa), Cc = U(ub, OFF * (1 - t1) + wb), D = U(ub, OFF * (1 - t1) - wb); add3(A, Bq, Cc); add3(A, Cc, D); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      { const nn = g.attributes.normal; if (nn.getY(0) < 0) { const ix = []; for (let i = 0; i < pos.length / 3; i += 3) ix.push(i, i + 2, i + 1); g.setIndex(ix); g.computeVertexNormals(); } }
      K.add(g, M.mark, null, 0xe2b326);
      for (const sd of [-1, 1]) W.ribbon(M.mark, { at: (s) => { const q = U(u0 - s, (OFF + sd * hwI) * (1 - s / 8.5)); q.s = s; return q; }, len: 8.5 }, 0, 8.5, -0.06, 0.06, y + 0.006, { metric: 1.6, v: 1.6, step: 1, c: 0xf2efe6 });
    }
    // give-way lines across the two side arms
    for (const r of [W.roads.CW, W.roads.CE]) if (r) W.ribbon(M.mark, r, 0.5, 0.85, -r.w / 2 + 0.4, r.w / 2 - 0.4, 0.024, { metric: 1.6, v: 1.6, step: 0.35, c: 0xf2efe6 });
    // the stubs end at a low wall so nobody rides off the map
    for (const [r, cc] of [[W.roads.CW, 0xd8d2c4], [W.roads.CE, 0xd8d2c4]]) if (r) { const e = C.at(r, r.len + 1.2, 0); K.wall(M.plaster, 0.25, 1.5, r.w + 3, e.x, 0, e.z, { ry: e.ry, c: cc }); col(e.x, e.z, 0.4, r.w + 3, e.ry); }
  }

  /* ================= west side poles, kerbside vehicles, background ================= */
  {
    const poles = []; for (const [u, lamp] of [[-6, 0], [10.6, 1], [33.6, 0], [57.5, 1]]) { const a = U(u, 5.3); poles.push(P.pole(a.x, a.z, a.ry, { h: 9.4, lamp: lamp ? -1 : 0 })); } P.stringLine(poles, { tele: 5 });
    K.nc(() => { const p = poles[2]; for (let k = 0; k < 3; k++) { const g = new THREE.TorusGeometry(0.3 + k * 0.05, 0.03, 4, 12); K.add(g, M.wire, M4(p.x, 5.1 - k * 0.3, p.z + 0.25, p.ry + PI / 2 + k * 0.3)); } });
    for (const [u, off, kind, c, flip] of [[9.5, 3.1, 'pickup', 0xb02222, 0]]) { const a = U(u, off); P.car(a.x, a.z, a.ry + (flip ? PI : 0), kind, c); }
    K.setFar(true);
    B.house({ x: -399.1, z: -513.1, ry: -0.6435, w: 26, d: 13, fl: 4, c: 0xf2f0ea, far: true, upWin: ['glass'], roof: { k: 'hip', m: 'tile', c: 0xc2523e, h: 2.4, ov: 0.6 } });
    B.house({ x: -387.5, z: -521.1, ry: -0.6435 + PI, w: 36, d: 9.5, fl: 1, gh: 3.6, c: 0xe8e6de, far: true, roof: { k: 'gable', m: 'corr', c: 0xd8dce0, h: 1.3, ov: 0.5 } });
    for (const [u0, u1, fr, d, fl, c, rc] of [[30, 44, 26, 11, 2, 0xe8d9c4, 0xa64a3c], [46, 60, 27, 11, 3, 0xf0e6d6, 0xa64a3c], [2, 14, 30, 10, 2, 0xdcd6c6, 0x8a8e92]]) { const f = lotU(u0, u1, Wt, fr, d); if (W.free({ x: f.x, z: f.z, hw: f.w / 2, hd: d / 2, ry: f.ry }, 0.2, 0.5)) C.house(f, { fl, c, far: true, roof: { k: 'gable', m: 'tile', c: rc, h: 1.8 } }); }
    for (const [x, z, sc] of [[-409, -534, 1.5], [-404, -548, 1.6], [-414, -560, 1.4], [-398, -500, 1.5], [-412, -498, 1.7], [-384, -502, 1.3]]) if (W.free({ x, z, hw: 1.2, hd: 1.2, ry: 0 }, 0.3, 0.5)) P.tree(x, z, sc, { far: true, nocol: true, kind: R() < 0.4 ? 'rain' : 'mango' });
    K.setFar(false);
  }

  return { pois: [{ name: 'Old city wall', thai: 'กำแพงเมืองเก่าน่าน', x: -338, z: -548, r: 17 }] };
}
