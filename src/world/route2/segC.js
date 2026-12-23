// Segment C — Ropmueang Rd from the Mahawong junction to just past the convenience store, and Mahawong
// from the junction up to the crossroads at (-381,-595). Surveyed from Street View (April 2024 panoramas,
// log in nan/survey/route2/segC.md). s = metres along Ropmueang from the junction.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeC, V } from './segC_kit.js';
import { buildMahawong } from './segC_mw.js';

const PI = Math.PI;

export function build(W) {
  const { K, M, CUT, FA, R, rnd, pick, col, B, P } = W;
  const C = makeC(W), RM = W.roads.RM, E = -1, Wt = 1, PV = 5.6; // PV = back of the footpath
  const pt = (s, off) => { const a = C.at(RM, s, off); return [a.x, a.z]; };  // off > 0 = west side
  // fence line round the rounded west corner of the junction (kerb arc from street.js), shared with segC_mw
  { const cr = W.corners && W.corners.rmWest; C.bend = cr ? cr.arc(cr.R - cr.pw - 0.39, 9) : null; }
  const fac = (Pm, cell, w, h, x, y, z, c, ry) => K.quad(M.fac, w, h, x, y, z, { P: Pm, uv: FA[cell], c, ry });
  const scoot = (s, off, turn, c) => { const a = C.at(RM, s, off); P.scooter(a.x, a.z, a.ry + turn, c); };
  const lace = (Pm, w, x, y, z, c, n) => { n = n || Math.max(1, Math.round(w / 1.6)); for (let i = 0; i < n; i++) K.quad(M.cut, w / n, 0.34, x - w / 2 + (i + 0.5) * w / n, y, z, { P: Pm, uv: CUT.lace, c }); };

  /* =====================================================================================
     EAST (south-east) side of Ropmueang, north to south
     ===================================================================================== */
  // ---- corner: white 3-storey house with a single-storey white extension round the corner ----
  {
    const m = C.lot(RM, 6, 17.6, E, 13.6, 9.5);
    C.house(m, { fl: 3, gh: 3.3, fh: 3.1, c: 0xf4f2ec, roof: { k: 'flat', ph: 0.8 }, front: { g: [null, null], u: ['glass', 'vent', 'glass'] }, upWin: ['glass', 'glass', 'shutter'], lit: 0.3, attR: true });
    const e = C.lot(RM, 2.6, 17.4, E, 7.3, 6.3), Pm = e.Pm, w = e.w, fd = e.fd;
    C.house(e, { fl: 1, gh: 3.2, c: 0xf6f4ee, roof: { k: 'flat', ph: 0.2 }, front: { g: [null, null, null] }, attL: true, attB: true, attR: true });
    K.box(M.paint, w + 0.5, 0.42, e.d + 0.9, 0, 0, 0.25, { P: Pm, c: 0x2f4f8f, r: 0.05 });                       // blue plinth
    K.box(M.conc, w + 0.7, 0.1, e.d + 1.1, 0, 0.42, 0.25, { P: Pm, c: 0xd8d4c8 });
    B.awning(M4(0, 3.3, fd, 0, Pm), w + 0.5, 0.9, 0.22, M.corr, 0xe8dcbc, { brackets: false });
    B.opening(Pm, 'glassLit', -3.6, 0.3, fd, 5, 3.2, { ww: 3.6, wh: 1.75, trim: 0x283a5a });                       // blue curtained windows
    B.opening(Pm, 'glass', 3.9, 0.3, fd, 4, 3.2, { ww: 2.6, wh: 1.75, trim: 0x283a5a });
    K.quad(M.paint, 3.4, 1.55, -3.6, 0.3 + 0.95 + 0.8, fd + 0.075, { P: Pm, c: 0x3f8fb8 }); K.quad(M.paint, 2.4, 1.55, 3.9, 0.3 + 0.95 + 0.8, fd + 0.075, { P: Pm, c: 0x3f8fb8 });
    for (let i = 0; i < 6; i++) K.box(M.paint, 0.05, 1.6, 0.03, -5.2 + i * 0.66, 1.22, fd + 0.085, { P: Pm, c: 0x283a5a });
    { const Pf = M4(0, 0, 0, -PI / 2, Pm); B.opening(Pf, 'glass', 0.4, 0.3, w / 2, 5, 3.2, { ww: 3.2, wh: 1.7, trim: 0x283a5a }); K.quad(M.paint, 3.0, 1.5, 0.4, 2.05, w / 2 + 0.075, { P: Pf, c: 0x3f8fb8 }); B.awning(M4(0, 3.3, w / 2, 0, Pf), e.d + 0.4, 0.8, 0.2, M.corr, 0xe8dcbc, { brackets: false }); }
    for (let i = 0; i < 5; i++) { const p = e.L(-w / 2 - 0.2 + i * 0.85, fd + 1.0 + (i < 2 ? i * 0.3 : 0.6)); P.bollard(p.x, p.z, i % 2 ? 0xf2f0ea : 0xd8322a); }
    { const p = e.L(1.6, fd + 1.3); C.standee(p.x, p.z, e.ry, 'estateV', 1.35, 0.5); }
    W.zone(e.x - 9, e.z - 9, e.x + 9, e.z + 9);
  }
  // ---- white shophouse row, 4 bays (s 18-38.4) ----
  {
    const l = C.lot(RM, 17.9, 38.4, E, 8.4, 11), Pm = l.Pm, w = l.w, fd = l.fd, bw = w / 4, WH = 0xf3f0e8;
    C.house(l, { fl: 2, gh: 3.4, fh: 3.2, c: WH, front: { g: ['shopOpen', 'shopOpen', null, 'foldGate'], u: [null] }, roof: { k: 'gable', m: 'corr', c: 0x74787c, h: 2.0, ov: 0.45 }, attL: true, lit: 0.3 });
    C.fore(l, PV, 0xe8e4da, 0.14);
    // upper floor: bay 1 a green sliding window, bays 2-4 a recessed balcony behind an arched-slot balustrade
    B.opening(Pm, 'glass', -1.5 * bw, 3.4, fd, bw, 3.2, { ww: 3.0, wh: 1.4, trim: 0xe8e4d8 });
    const bx = bw / 2, bl = 3 * bw;
    K.box(M.paint, bl - 0.3, 2.55, 0.04, bx, 3.5, fd + 0.01, { P: Pm, c: 0x8a8478 });                                  // shaded recess
    for (let i = 0; i < 3; i++) for (const o of [-1.15, 0.2, 1.4]) fac(Pm, 'shutter', 0.95, o === 0.2 ? 2.1 : 1.35, -0.5 * bw + i * bw + o, o === 0.2 ? 4.6 : 5.05, fd + 0.04, 0xc8584a);
    K.box(M.conc, bl + 0.2, 0.14, 0.8, bx, 3.3, fd + 0.4, { P: Pm, c: 0xe8e4d8 });
    K.box(M.paint, bl - 0.1, 0.7, 0.02, bx, 3.56, fd + 0.7, { P: Pm, c: 0x5a564c });
    { const n = 9; for (let i = 0; i < n; i++) K.quad(M.cut, bl / n, 0.8, bx - bl / 2 + (i + 0.5) * bl / n, 3.87, fd + 0.74, { P: Pm, uv: CUT.arch, c: WH }); }
    K.box(M.plaster, bl + 0.2, 0.1, 0.2, bx, 4.27, fd + 0.74, { P: Pm, c: WH });
    for (let i = 0; i <= 3; i++) K.box(M.plaster, 0.34, 3.25, 0.34, -bw + i * bw + (i === 0 ? 0.17 : i === 3 ? -0.17 : 0), 3.4, fd + 0.72, { P: Pm, c: WH, r: 0.04 });
    K.box(M.plaster, bl + 0.3, 0.3, 0.9, bx, 6.35, fd + 0.45, { P: Pm, c: WH });
    for (let i = 0; i < 3; i++) { const gx = -0.5 * bw + i * bw; B.gable(M4(gx, 6.65, fd - 0.9, PI / 2, Pm), 3.4, 3.2, 1.15, 0.3, M.corr, 0x74787c, M.plaster, 0xf0e8d8, { barge: 0x7a4a34, bargeW: 0.16 }); K.cone(M.paint, 0.07, 0.5, gx, 7.8, fd + 0.95, { P: Pm, n: 5, c: 0x7a4a34 }); }
    // ground floor: bay 3 barred windows, scalloped awning, tarps, banners
    { const Pb = M4(0.5 * bw, 0, 0, 0, Pm); B.row(Pb, bw, fd, 0, ['glass', 'glass'], 3.4, { ww: 1.6, wh: 1.0 }); for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) K.box(M.paint, 0.03, 1.0, 0.03, sx * bw / 4 - 0.6 + i * 0.3, 0.95, fd + 0.09, { P: Pb, c: 0x4a4a48 }); }
    B.awning(M4(0, 3.25, fd, 0, Pm), w + 0.2, 1.75, 0.5, M.corr, 0xe4d6b4, {}); lace(Pm, w + 0.2, 0, 2.6, fd + 1.76, 0xe8dcc0, 14);
    K.quad(M.fabric, 3.3, 1.45, -1.5 * bw + 0.5, 1.95, fd + 1.6, { P: Pm, c: 0xf2f0ea }); K.quad(M.fabric, 4.3, 1.75, -0.5 * bw - 0.1, 1.8, fd + 1.62, { P: Pm, c: 0xecebe4 }); K.quad(M.fabric, 2.4, 0.9, 0.5 * bw - 1.2, 2.2, fd + 1.6, { P: Pm, c: 0xf2f0ea });
    C.sign(Pm, 'estate', -1.5 * bw - 0.4, 2.95, fd + 1.8, 3.1); C.sign(Pm, 'yellow', 0.15 * bw, 2.95, fd + 1.8, 2.5); C.sign(Pm, 'promo', 1.05 * bw, 2.95, fd + 1.8, 3.4); C.sign(Pm, 'promo', 1.7 * bw + 0.3, 2.95, fd + 1.8, 2.2, { h: 0.82 });
    // pottery / wreath shop spilling onto the forecourt, bush and bin at the south end
    for (let i = 0; i < 14; i++) { const p = l.L(-1.5 * bw - 1.6 + (i % 7) * 0.55, fd + 1.9 + (i / 7 | 0) * 0.5); K.nc(() => { K.cyl(M.paint, 0.2, 0.14, 0.24, p.x, 0.14, p.z, { n: 8, c: pick([0x8c4a2c, 0xb5623c, 0x2c2c2c, 0xc87a52]) }); const g = new THREE.TorusGeometry(0.17, 0.014, 4, 8, PI); K.add(g, M.paint, M4(p.x, 0.36, p.z, rnd(0, 3)), 0x6a4630); }); }
    { const p = l.L(-1.5 * bw + 1.8, fd + 0.8); P.pot(p.x, p.z, 1.6, 'fern'); const q = l.L(-1.5 * bw - 2.1, fd + 0.6); P.table(q.x, q.z, l.ry, 1.5, 0.7, 0x9a6a48); }
    { const p = l.L(w / 2 + 1.3, fd + 0.5); K.cyl(M.bark, 0.1, 0.13, 0.7, p.x, 0, p.z, { n: 6, c: 0x7a6a58 }); K.sph(M.leaf, 1.25, p.x, 1.75, p.z, { n: 10, m: 8, sc: [1, 1.2, 1], c: 0x6f9a44 }); K.sph(M.leaf, 0.8, p.x + 0.3, 2.6, p.z - 0.2, { n: 8, m: 6, c: 0x7fa850 }); col(p.x, p.z, 1.6, 1.6, 0); const b = l.L(w / 2 + 1.0, fd + 2.0); P.bin(b.x, b.z, l.ry, 0x2f7a3a); }
    W.spots.push({ x: l.L(-bw, fd + 2).x, y: 2.6, z: l.L(-bw, fd + 2).z, c: 0xffd9a0, i: 16, d: 16 });
  }
  // ---- cream modernist two-storey with the deep timber-soffit roof (s 40.6-54) ----
  {
    const l = C.lot(RM, 40.8, 54, E, 9.4, 10), Pm = l.Pm, w = l.w, fd = l.fd, CR = 0xe9dcc0, bw = w / 3;
    C.house(l, { fl: 2, gh: 3.4, fh: 3.3, c: CR, trim: 0xd8ccb0, front: { g: [null, null, 'shopOpen'], u: [null] }, roof: { k: 'flat', ph: 0.15 }, lit: 0.35 });
    C.fore(l, PV, 0xcfc9bb, 0.05);
    for (const i of [0, 1]) { fac(Pm, 'foldGate', bw - 0.5, 2.75, -bw + i * bw, 1.42, fd + 0.03, 0xf08a9a); }
    C.sign(Pm, 'closed', -bw + 0.3, 1.75, fd + 0.05, 1.1);
    B.row(Pm, w, fd, 3.4, ['glass', 'glass', 'glass', null, 'glassLit', 'glass', 'glass'], 3.3, { ww: 1.5, wh: 1.3, trim: 0xd8ccb0, streak: false });
    K.box(M.conc, w, 0.12, 1.25, 0, 3.32, fd + 0.62, { P: Pm, c: 0xdcd2ba }); { const r = CUT.rail; K.quad(M.cut, w - 0.2, 0.95, 0, 3.92, fd + 1.2, { P: Pm, uv: [r[0], r[1], r[2], r[3]], c: 0xa8a49a }); }
    for (const x of [-w / 2 + 0.14, 0.5 * bw, w / 2 - 0.14]) { K.box(M.plaster, 0.26, 3.4, 2.3, x, 3.4, fd + 0.95, { P: Pm, c: CR, r: 0.04 }); K.box(M.plaster, 0.26, 1.3, 1.5, x, 5.3, fd + 2.2, { P: Pm, c: CR, rx: -0.5 }); }
    K.box(M.plaster, w + 1.2, 0.62, l.d + 4.4, 0, 6.72, 1.6, { P: Pm, c: 0xe4d8bc, rx: -0.07, r: 0.05 });           // roof slab rising to the street
    K.box(M.teak, w + 0.9, 0.05, 3.3, 0, 6.82, fd + 1.9, { P: Pm, c: 0x8a5a3a, rx: -0.07 });
    B.awning(M4(0, 3.12, fd, 0, Pm), w + 0.6, 2.4, 0.4, M.corr, 0x5f8a6a, {});
    K.quad(M.cut, 2.8, 0.95, l.xs(47.3), 0.55, fd + 2.2, { P: Pm, uv: CUT.rail, c: 0xe8a0a0, ry: PI / 2 });
    for (let i = 0; i < 9; i++) { const p = l.L(bw + rnd(-1.4, 1.6), fd + rnd(0.9, 2.4)); K.nc(() => K.cyl(M.paint, 0.2, 0.14, 0.22, p.x, 0.05, p.z, { n: 8, c: pick([0x8c4a2c, 0xb5623c, 0x2c2c2c]) })); }
    { const p = l.L(bw - 1.2, fd + 0.7); P.crates(p.x, p.z, 2); const q = l.L(bw + 1.4, fd + 0.5); K.box(M.paint, 1.3, 1.0, 0.5, q.x, 0, q.z, { ry: l.ry, c: 0xe8e4da, r: 0.03 }); K.quad(M.cut, 1.2, 0.5, q.x, 1.3, q.z, { ry: l.ry, uv: CUT.tufts, c: 0xf2c060 }); }
    // side yard tarp, breeze-block wall and planter up to the bike shop
    { const a = pt(54.3, -11.5), b = pt(56, -11.5); K.quad(M.fabric, 2.0, 2.3, (a[0] + b[0]) / 2, 1.5, (a[1] + b[1]) / 2, { ry: l.ry, c: 0xf2f0ea }); }
    C.pierced(pt(54.6, -7.4), pt(58.2, -7.4), { h: 1.5, base: 0.5, c: 0x9a7c62, pcol: 0xb08a6a, sp: 3.6 });
    { const a = C.at(RM, 56.4, -6.7); K.box(M.conc, 3.3, 0.55, 0.7, a.x, 0, a.z, { ry: a.ry + PI / 2, c: 0x8a8880, r: 0.04 }); for (let i = 0; i < 4; i++) { const p = C.at(RM, 55.1 + i * 0.85, -6.7); P.bush(p.x, p.z, 0.9, 0.6, pick(['fern', 'bush']), 0xa8d070, 0.5); } }
  }
  // ---- motorbike repair shop (s 58.4-64.2) and the drive beside it ----
  {
    const l = C.lot(RM, 58.4, 64.2, E, 10.6, 7), Pm = l.Pm, w = l.w, fd = l.fd;
    C.house(l, { fl: 1, gh: 3.3, c: 0xe8dec8, front: { g: ['shopOpen', 'roller'] }, roof: { k: 'flat', ph: 1.3 }, awn: { m: 'corr', c: 0x9da1a4, dep: 4.4, drop: 0.45, posts: 2, y: 3.15, w: w + 0.4 } });
    C.fore(l, PV, 0xc9c3b5, 0.05);
    C.sign(Pm, 'moto', -0.6, 2.35, fd + 4.42, 3.9, { board: 0x2a2a2a });
    { const p = l.L(w / 2 - 0.4, fd + 3.9); C.standee(p.x, p.z, l.ry + 0.5, 'salonV', 0.7, 0.3); }
    for (let i = 0; i < 3; i++) { const p = l.L(-w / 2 + 0.8 + i * 1.5, fd + 1.3 + (i % 2) * 1.3); P.scooter(p.x, p.z, l.ry + PI + rnd(-0.5, 0.5)); }
    { const p = l.L(-1.2, fd + 0.5); P.tyres(p.x, p.z, 3); const q = l.L(w / 2 - 0.7, fd + 0.5); P.potRow(q.x - 0.4, q.z, q.x + 0.4, q.z, 2, 1.1); }
    W.spots.push({ x: l.L(0, fd + 2).x, y: 2.4, z: l.L(0, fd + 2).z, c: 0xffe0b0, i: 14, d: 14 });
    const dr = C.lot(RM, 64.2, 67.7, E, PV, 30); K.box(M.conc, dr.w, 0.05, dr.d, 0, 0, 0, { P: dr.Pm, c: 0xcbc5b7 });
    for (let i = 0; i < 1; i++) { const p = dr.L(-dr.w / 2 + 0.5, dr.fd - 9 - i * 0.9); P.scooter(p.x, p.z, dr.ry + PI / 2 + rnd(-0.2, 0.2)); }
    C.wall(pt(64.2, -12), pt(64.2, -17.6), { h: 1.3, c: 0xe4dcc8, posts: false });
  }
  // ---- orange two-storey with teal awnings (s 67.7-75.7) ----
  {
    const l = C.lot(RM, 67.7, 75.7, E, 8.8, 12), Pm = l.Pm, w = l.w, fd = l.fd;
    C.house(l, { fl: 2, gh: 3.3, fh: 3.1, c: 0xc8b49c, up: 'cboard', c2: 0xee8a48, jetty: 0.2, trim: 0xd8744a, front: { g: ['glassFront', 'glassFront'], u: ['glass', null, 'glass'] }, roof: { k: 'flat', ph: 0.25 }, lit: 0.4 });
    K.box(M.teak, w - 1.6, 1.5, 5.5, 0, 6.5, -1.5, { P: Pm, c: 0xd8784a, r: 0.04 }); K.box(M.paint, w + 0.5, 0.3, 0.5, 0, 3.15, fd + 0.3, { P: Pm, c: 0xe07a44 });
    K.box(M.paint, w + 0.1, 0.9, 0.1, 0, 0, fd + 0.04, { P: Pm, c: 0xa89484 });
    for (const sx of [-1, 1]) { B.awning(M4(sx * w / 4, 3.05, fd + 0.3, 0, Pm), w / 2 - 0.2, 1.9, 0.8, M.fabric, 0x3fae9a, {}); K.quad(M.fabric, w / 2 - 0.2, 0.3, sx * w / 4, 2.12, fd + 2.2, { P: Pm, c: 0x3aa490 }); }
    K.box(M.pave, w, 0.16, l.front - PV, 0, 0, fd + (l.front - PV) / 2, { P: Pm, c: 0xe0a488 });
    W.spots.push({ x: l.L(0, fd + 2).x, y: 2.4, z: l.L(0, fd + 2).z, c: 0xe8f0ff, i: 14, d: 14 });
  }
  // ---- pink clapboard salon + barber (s 76-83.2), orange house behind ----
  {
    const l = C.lot(RM, 76, 83.2, E, 7.2, 6.4), Pm = l.Pm, w = l.w, fd = l.fd;
    C.house(l, { fl: 1, gh: 2.95, wall: 'cboard', c: 0xf4aec2, front: { g: [null] }, roof: { k: 'hip', m: 'tile', c: 0x8c8882, h: 1.5, ov: 0.45 } });
    K.box(M.paint, 4.7, 0.52, 0.08, -w / 2 + 2.4, 2.4, fd + 0.05, { P: Pm, c: 0xf2a0b6 });
    fac(Pm, 'glass', 1.1, 2.1, -w / 2 + 0.85, 1.2, fd + 0.03, 0xffffff); C.sign(Pm, 'ple', -w / 2 + 3.0, 1.35, fd + 0.03, 2.5, { lit: true });
    K.box(M.paint, 2.6, 2.6, 0.06, w / 2 - 1.4, 0, fd + 0.03, { P: Pm, c: 0xf4f2ee }); fac(Pm, 'glassFront', 2.3, 2.2, w / 2 - 1.4, 1.2, fd + 0.07);
    C.sign(Pm, 'barber', w / 2 - 1.45, 2.75, fd + 0.12, 2.7, { lit: true, board: 0x1a1414 }); C.sign(Pm, 'barberV', w / 2 + 0.25, 1.35, fd + 0.3, 0.62);
    C.fore(l, PV, 0xd2ccbe, 0.08);
    const h = C.lot(RM, 76.5, 86.5, E, 15.5, 8); C.house(h, { fl: 2, c: 0xf0905a, c2: 0xe8824a, roof: { k: 'flat', ph: 0.3 }, upWin: ['glass', 'glass', 'shutter'], balc: 0xd8d4c8 }); K.box(M.teak, 8.6, 1.3, 6.4, 0, 6.9, 0, { P: h.Pm, c: 0xe89a6a });
  }
  // ---- open carport with bar gates and banners (s 83.6-92.4) ----
  {
    const l = C.lot(RM, 83.6, 92.4, E, 6.1, 9.5), Pm = l.Pm, w = l.w, fd = l.fd;
    K.box(M.conc, w, 0.05, l.d, 0, 0, 0, { P: Pm, c: 0xc6c0b2 });
    for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) for (const z of [fd - 0.1, -fd + 0.2]) K.box(M.metal, 0.09, 3.35, 0.09, x, 0, z, { P: Pm, c: 0x9a9c9e });
    C.flatRoof(Pm, w + 0.5, l.d + 1.0, 3.42, 0xb6babe, { rx: 0.035, z: 0.3 }); K.box(M.paint, w + 0.5, 0.22, 0.05, 0, 3.2, fd + 0.78, { P: Pm, c: 0xd8d4c8 });
    K.wall(M.brick, w, 1.5, 0.2, 0, 0, -fd, { P: Pm, c: 0xd0a080 }); for (const sx of [-1, 1]) K.wall(M.plaster, 0.16, 1.6, l.d * 0.55, sx * w / 2, 0, -fd * 0.4, { P: Pm, c: 0xe0d8c8 });
    for (const [x, gw] of [[-w / 2 + 1.3, 2.4], [-0.3, 1.5], [w / 2 - 1.2, 2.2]]) { const a = l.L(x - gw / 2, fd + 0.05), b = l.L(x + gw / 2, fd + 0.05); C.barGate([a.x, a.z], [b.x, b.z], 1.55, 0xd0d4d8, { solid: true }); }
    C.sign(Pm, 'wel', -w / 2 + 1.4, 2.62, fd + 0.8, 2.4); C.sign(Pm, 'jok', 0.9, 2.62, fd + 0.8, 3.0); C.sign(Pm, 'tooth', w / 2 - 0.2, 2.62, fd + 0.82, 2.2, { ry: 0 });
    { const p = l.L(-1.9, -0.6); P.scooter(p.x, p.z, l.ry + PI + 0.3, 0x1c1c20); const q = l.L(1.8, 0.4); P.table(q.x, q.z, l.ry, 1.4, 0.8); P.stool(q.x - 0.9, q.z, 0x2a62b8); P.stool(q.x + 0.9, q.z + 0.3); }
    col(l.L(0, -fd).x, l.L(0, -fd).z, w, 0.4, l.ry);
    C.pierced(pt(92.6, -6.2), pt(94.1, -6.2), { h: 1.4, base: 0.35, c: 0xe8e4da, sp: 1.5 });
    W.spots.push({ x: l.x, y: 2.8, z: l.z, c: 0xffe6c0, i: 14, d: 15 });
  }
  // ---- white clapboard house with the outside stair (s 94.2-103) ----
  {
    const l = C.lot(RM, 94.2, 103, E, 9.6, 8), Pm = l.Pm, w = l.w, fd = l.fd, RB = 0xa85840;
    C.house(l, { fl: 2, gh: 3.0, fh: 3.0, c: 0xf0ece2, up: 'cboard', c2: 0xf2f0ea, trim: 0xe0dcd0, front: { g: [null], u: [null] }, roof: { k: 'gable', m: 'corr', c: 0xa9a9a2, h: 1.3, ov: 1.0 }, lit: 0.3 });
    K.box(M.teak, w + 1.9, 0.05, l.d + 1.9, 0, 5.97, 0, { P: Pm, c: 0x7a5236 });
    fac(Pm, 'teakOpen', 4.1, 2.45, w / 4, 1.3, fd + 0.03); fac(Pm, 'shutter', 2.7, 2.3, 1.1, 4.25, fd + 0.05, 0xd0705a); fac(Pm, 'shutter', 1.5, 1.25, 3.4, 4.6, fd + 0.05, 0xd0705a); fac(Pm, 'shutter', 1.4, 1.25, -2.4, 4.5, fd + 0.05, 0xd0705a);
    B.awning(M4(w / 4, 2.95, fd, 0, Pm), w / 2 + 0.4, 2.1, 0.4, M.corr, 0xa87a5a, { posts: 1, postH: 2.95, pc: 0x7a4a34 });
    // stair up the left half of the front, landing at the first-floor door
    for (let i = 0; i < 12; i++) K.box(M.teak, 0.3, 0.06, 1.0, -0.7 - i * 0.3, 0.25 * (i + 1) - 0.06, fd + 0.55, { P: Pm, c: 0x8a5a3a });
    K.box(M.teak, 1.1, 0.08, 1.05, -w / 2 + 0.55, 2.96, fd + 0.55, { P: Pm, c: 0x8a5a3a }); for (const x of [-w / 2 + 0.1, -w / 2 + 1.0]) K.box(M.teak, 0.09, 2.96, 0.09, x, 0, fd + 1.0, { P: Pm, c: 0x7a4a34 });
    for (const z of [fd + 1.05]) { K.rod(M.paint, V(-0.6, 1.1, z), V(-4.2, 3.95, z), 0.03, { P: Pm, c: RB }); K.rod(M.paint, V(-0.6, 0.55, z), V(-4.2, 3.4, z), 0.02, { P: Pm, c: RB }); for (let i = 0; i <= 6; i++) K.box(M.paint, 0.04, 0.95, 0.04, -0.6 - i * 0.6, 0.2 + i * 0.475, z, { P: Pm, c: RB }); }
    fac(Pm, 'door', 0.9, 2.05, -w / 2 + 0.6, 4.05, fd + 0.04, 0xd0705a);
    K.box(M.pave, w, 0.07, l.front - PV, 0, 0, fd + (l.front - PV) / 2, { P: Pm, c: 0xe8b8a0 });
    { const p = l.L(-1.9, fd + 0.6); P.bench(p.x, p.z, l.ry, 1.6, 0xe8a0a8); for (const x of [0.9, 2.8]) { const q = l.L(x, fd + 2.6); P.scooter(q.x, q.z, l.ry + PI + rnd(-0.3, 0.3)); } const f = l.L(-0.2, fd + 0.3); C.smallFlag(f.x, f.z, 3.2, 0xc8262a, 0x2a3272); }
    // red rail on white pillars with the red post box
    C.pierced(pt(103.1, -6.3), pt(105, -6.3), { h: 1.25, base: 0.5, c: 0xe8e4da, pcol: 0xc8382a, cell: 'rail', sp: 1.9 });
    { const a = C.at(RM, 104.1, -6.0); K.box(M.paint, 0.32, 0.36, 0.2, a.x, 0.95, a.z, { ry: a.ry + PI / 2, c: 0xd02a2a, r: 0.03 }); }
    W.spots.push({ x: l.L(2, fd + 2).x, y: 2.4, z: l.L(2, fd + 2).z, c: 0xffc890, i: 12, d: 13 });
  }
  // ---- grey sheet fence, light-blue shop with the blue glazed roof (s 105-112.4) ----
  {
    C.sheet(pt(105.1, -6.6), pt(107.3, -6.6), 2.0, 0x70747a, M.corr, { cap: 0x4f9a5a });
    const l = C.lot(RM, 107.4, 112.4, E, 7.2, 6.5), Pm = l.Pm, fd = l.fd;
    C.house(l, { fl: 1, gh: 2.9, c: 0xbcd6e8, front: { g: ['roller'] }, roof: { k: 'hip', m: 'tile', c: 0x7fa2cc, h: 1.3, ov: 0.6 } });
    C.sign(Pm, 'kaoV', -l.w / 2 + 0.2, 1.25, fd + 0.35, 0.55); C.fore(l, PV, 0xcfc9bb, 0.05);
    { const p = l.L(l.w / 2 - 0.6, fd + 0.5); K.box(M.teak, 0.8, 0.5, 0.5, p.x, 0, p.z, { ry: l.ry, c: 0x9a8a6a }); P.pot(p.x, p.z + 0.1, 1.0, 'fern'); }
  }
  // ---- garden behind a rusty rail fence, brown wooden house (s 112.6-120) ----
  {
    C.pierced(pt(112.6, -6.4), pt(119.9, -6.4), { h: 1.55, base: 0.45, c: 0x9a7a5c, pcol: 0x8a5a44, cell: 'rail', sp: 2.4 });
    C.sheet(pt(112.6, -6.4), pt(112.6, -12.4), 1.7, 0x8a6a4a, M.teak);
    const l = C.lot(RM, 112.8, 120, E, 12.6, 8), fd = l.fd;
    C.house(l, { fl: 2, gh: 3.0, fh: 3.0, c: 0xe6e0d2, up: 'teak', c2: 0x8a5a3c, jetty: 0.15, trim: 0x6a4630, front: { g: ['door', 'glass'], u: ['glass', 'shutter', 'glass'] }, roof: { k: 'gable', m: 'corr', c: 0x8a6c5a, h: 1.9, ov: 0.9 }, lit: 0.4 });
    for (let i = 0; i < 9; i++) { const p = l.L(rnd(-3.2, 3.2), fd + rnd(1.0, 5.4)); P.bush(p.x, p.z, rnd(0.9, 1.6), rnd(0.8, 1.5), pick(['bush', 'fern', 'flower', 'bush']), pick([0xa8cc68, 0x98bc58, 0xffffff])); }
    { const p = l.L(1.0, fd + 3.2); P.bench(p.x, p.z, l.ry + 0.3, 1.4, 0xd8d0c0); const q = l.L(-2.6, fd + 2.2); P.banana(q.x, q.z, 1.0); const d = l.L(-2.5, fd + 0.1, 5.2); K.sph(M.paint, 0.42, d.x, d.y, d.z, { n: 9, m: 5, half: true, c: 0xc8382a, rx: PI / 2.4, ry: l.ry }); }
  }
  // ---- old tile-roofed coffee / beauty shop (s 120.2-127), blue tarp gap ----
  {
    const l = C.lot(RM, 120.2, 127, E, 9.0, 9), Pm = l.Pm, w = l.w, fd = l.fd;
    C.house(l, { fl: 2, gh: 2.9, fh: 2.9, c: 0xe8e2d4, up: 'teak', c2: 0x9a6c4a, trim: 0x6a4630, front: { g: ['roller', 'glassFront'], u: ['shutter', null, 'glass'] }, roof: { k: 'gable', m: 'corr', c: 0x8a7c6e, h: 1.5, ov: 0.8 }, lit: 0.4 });
    K.box(M.paint, 2.2, 1.3, 0.06, -0.3, 3.9, fd + 0.2, { P: Pm, c: 0xe8e6e0 }); for (let i = 0; i < 6; i++) K.box(M.teak, 2.4, 0.09, 0.05, 2.0, 3.7 + i * 0.2, fd + 0.22, { P: Pm, c: 0x8a5a3a });
    B.awning(M4(0, 3.25, fd, 0, Pm), w + 0.6, 2.9, 1.0, M.tile, 0x9a7c64, { posts: 2, postH: 3.25, pc: 0x6a4630 });
    K.quad(M.fabric, w + 0.4, 0.55, 0, 2.02, fd + 2.92, { P: Pm, c: 0xd9d79a }); for (let i = 0; i < 7; i++) K.quad(M.fabric, 0.3, 0.55, -w / 2 + 0.5 + i * 1.0, 2.02, fd + 2.925, { P: Pm, c: 0x8fb86a });
    C.sign(Pm, 'kluay', 0.9, 2.45, fd + 2.6, 4.1); K.box(M.paint, 2.3, 0.75, 0.5, 1.4, 0, fd + 1.2, { P: Pm, c: 0xe86a80, r: 0.03 });
    { const t = l.L(-0.9, fd + 2.3); P.table(t.x, t.z, l.ry, 1.0, 0.7, 0xdfe6ee); for (const [x, z] of [[-1.6, 2.0], [-0.2, 2.0], [-1.6, 2.9], [-0.2, 2.9]]) { const q = l.L(x, fd + z); P.stool(q.x, q.z, 0x9a6a48); } }
    { const p = l.L(-w / 2 + 0.3, fd + 3.3); C.standee(p.x, p.z, l.ry + 0.2, 'beautyV', 0.62, 0.3); }
    C.fore(l, PV, 0xcfc9bb, 0.05);
    { const a = C.at(RM, 127.75, -8.4); K.box(M.fabric, 1.5, 0.04, 3.6, a.x, 2.35, a.z, { ry: a.ry + PI / 2, rz: 0.12, c: 0x2a62b8 }); C.sheet(pt(127.1, -9.5), pt(128.4, -9.5), 1.8, 0x3f8a5a, M.fabric); }
    W.spots.push({ x: l.L(0, fd + 2).x, y: 2.3, z: l.L(0, fd + 2).z, c: 0xffd9a0, i: 14, d: 14 });
  }
  /* ---- the convenience store James uses (s 128.5-146.5): ground floor of a cream / orange 3-storey block.
          Its own colours and layout, no name or logo anywhere. ---- */
  const cvs = C.lot(RM, 128.5, 146.5, E, 8.7, 14);
  {
    const l = cvs, Pm = l.Pm, w = l.w, fd = l.fd, MR = 0x55282a, CRM = 0xf3e7cc, OR = 0xe59a5e, bw = w / 4, FL = 0.34;
    C.house(l, { fl: 3, gh: 3.7, fh: 3.1, c: CRM, trim: OR, hood: true, front: { g: [null], u: ['glass', 'glass', 'glass', 'glassLit', 'glass', 'glass', 'glass', 'glass'] }, upWin: ['glass', 'glass', 'shutter'], roof: { k: 'hip', m: 'tile', c: 0x9c5c48, h: 1.5, ov: 0.6 }, lit: 0.35 });
    K.box(M.plaster, w + 0.08, 0.12, l.d + 0.08, 0, 3.7 + 3.1 - 0.06, 0, { P: Pm, c: OR });
    for (let i = 0; i <= 4; i++) K.box(M.plaster, 0.24, 6.2, 0.07, -w / 2 + i * bw + (i === 0 ? 0.12 : i === 4 ? -0.12 : 0), 3.7, fd + 0.03, { P: Pm, c: 0xeaa672 });
    // two tiled steps along the whole front
    K.box(M.conc, w + 0.5, 0.17, l.front - PV - 0.3, 0, 0, fd + (l.front - PV - 0.3) / 2, { P: Pm, c: 0xe2d8c2, r: 0.03 }); K.box(M.conc, w + 0.1, 0.17, 2.1, 0, 0.17, fd + 1.05, { P: Pm, c: 0xe8dfca, r: 0.03 });
    // shop front: maroon-brown frame, glass bays, door bay at the south end with plain white panels
    K.box(M.paint, w - 0.02, 3.7 - FL, 0.1, 0, FL, fd + 0.02, { P: Pm, c: MR });
    for (let i = 0; i < 4; i++) {
      const cx = -w / 2 + (i + 0.5) * bw;
      if (i < 3) { fac(Pm, 'glassFront', bw - 0.7, 2.4, cx, FL + 0.5 + 1.2, fd + 0.08); }
      else { fac(Pm, 'glassFront', 2.1, 2.5, cx - 0.2, FL + 1.3, fd + 0.08); for (const sx of [-1, 1]) K.box(M.paint, 0.7, 2.5, 0.05, cx - 0.2 + sx * 1.55, FL + 0.05, fd + 0.09, { P: Pm, c: 0xf4f2ec }); }
      const gw = i < 3 ? bw - 0.7 : 2.1, gx = i < 3 ? cx : cx - 0.2;
      [0xf58220, 0x1a8a4a, 0xd8262a].forEach((c, k) => K.box(M.paint, gw, 0.05, 0.012, gx, FL + 1.12 + k * 0.065, fd + 0.09, { P: Pm, c }));
    }
    { const Pf = M4(0, 0, 0, PI / 2, Pm); K.box(M.paint, 5.2, 3.7 - FL, 0.1, -l.d / 2 + 2.6, FL, w / 2 + 0.02, { P: Pf, c: MR }); fac(Pf, 'glassFront', 4.3, 2.4, -l.d / 2 + 2.7, FL + 1.7, w / 2 + 0.08); [0xf58220, 0x1a8a4a, 0xd8262a].forEach((c, k) => K.box(M.paint, 4.3, 0.05, 0.012, -l.d / 2 + 2.7, FL + 1.12 + k * 0.065, w / 2 + 0.09, { P: Pf, c })); }
    // canopy and the silver louvre screen above it (wraps the lane corner); blank — no lettering
    K.box(M.paint, w + 1.1, 0.42, 2.1, 0.3, 3.28, fd + 1.05, { P: Pm, c: MR, r: 0.05 }); K.box(M.paint, w + 1.14, 0.1, 2.14, 0.3, 3.7, fd + 1.05, { P: Pm, c: 0xd8ccb4 });
    K.box(M.paint, w + 0.9, 2.05, 0.06, 0.3, 3.8, fd + 1.55, { P: Pm, c: 0x3a2a28 });
    for (let i = 0; i < 8; i++) { K.box(M.metal, w + 1.1, 0.13, 0.07, 0.3, 3.88 + i * 0.25, fd + 1.66, { P: Pm, c: 0xd4d8dc }); K.box(M.metal, 0.07, 0.13, 1.7, w / 2 + 0.82, 3.88 + i * 0.25, fd + 0.82, { P: Pm, c: 0xd4d8dc }); }
    for (let i = 0; i < 6; i++) { P.lampBox('white', 1.4, 0.04, 0.22, -w / 2 + 1.6 + i * 3.0, 3.26, fd + 1.3, { P: Pm }); }
    // projecting lightbox on a pole (three stripes only)
    { const p = l.L(-w / 2 + 3.2, fd + 2.9); K.cyl(M.paint, 0.07, 0.09, 6.4, p.x, 0, p.z, { n: 8, c: 0xe8e8e4 }); const Pb = M4(p.x, 6.4, p.z, l.ry + PI / 2); K.box(M.paint, 1.25, 1.25, 0.3, 0, 0, 0, { P: Pb, c: 0xf2f2ee, r: 0.04 }); for (const s of [-1, 1]) C.sign(Pb, 'cvs', 0, 0.625, s * 0.155, 1.15, { h: 1.15, lit: true, ry: s < 0 ? PI : 0 }); col(p.x, p.z, 0.3, 0.3, 0); }
    // standees, kiosk, bins, parked scooters
    { const a = l.L(-w / 2 + 3.9, fd + 1.6); C.standee(a.x, a.z, l.ry - 0.2, 'poster1', 0.6, 0.45); const b = l.L(-0.4, fd + 1.5); C.standee(b.x, b.z, l.ry + 0.25, 'poster2', 0.6, 0.45); const c = l.L(1.2, fd + 1.6); C.standee(c.x, c.z, l.ry - 0.3, 'poster1', 0.7, 0.45); }
    C.sign(Pm, 'promo2', bw + 1.6, 2.95, fd + 2.12, 2.6);
    { const k = l.L(bw + 3.2, fd + 0.7); K.box(M.paint, 0.5, 1.45, 0.5, k.x, FL, k.z, { ry: l.ry, c: 0xf0f0f4, r: 0.04 }); K.box(M.paint, 0.4, 0.35, 0.02, k.x + Math.sin(l.ry) * 0.26, FL + 0.95, k.z + Math.cos(l.ry) * 0.26, { ry: l.ry, c: 0x2a62c8 }); for (const x of [bw + 4.1, bw + 4.7]) { const q = l.L(x, fd + 0.6); K.nc(() => K.cyl(M.paint, 0.2, 0.17, 0.62, q.x, FL, q.z, { n: 10, c: 0xd8ccae })); } }
    for (const [s, c] of [[130.6, 0x1c1c20], [134.2, 0x7a7e84], [141.2, 0xb02020]]) scoot(s, -(PV + rnd(0.2, 0.9)), PI / 2 + rnd(-0.5, 0.5), c);
    const g = l.L(0, fd + 2.5); P.pool(g.x, g.z, 11, 0xe8f0ff, 0.85); P.spill(g.x, g.z, l.ry, w, 3, 0xeef4ff, 0.8);
    W.spots.push({ x: g.x, y: 3.0, z: g.z, c: 0xf2f6ff, i: 60, d: 30, pri: 1 });
    W.zone(l.x - 13, l.z - 13, l.x + 13, l.z + 13);
  }
  // ---- side lane, then the old wooden house behind its wall (just past the store) ----
  {
    const ln = C.lot(RM, 146.7, 151.3, E, PV, 34); K.box(M.conc, ln.w, 0.05, ln.d, 0, 0, 0, { P: ln.Pm, c: 0xc4beb0 }); W.zone(ln.x - 3, ln.z - 3, ln.x + 3, ln.z + 3);
    C.wall(pt(151.5, -6.3), pt(166, -6.3), { h: 1.55, c: 0xc0b49c, sp: 3.6, gaps: [[9.2, 12.4]] }); C.wall(pt(151.5, -6.3), pt(151.5, -24), { h: 1.55, c: 0xc0b49c, sp: 3.6 });
    { const a = pt(160.7, -6.3), b = pt(163.9, -6.3); C.barGate(a, b, 1.5, 0xe0a09c, {}); }
    { const a = C.at(RM, 155.4, -6.2); const Pm = M4(a.x, 0, a.z, a.ry + PI / 2 + PI); C.sign(Pm, 'uni', 0, 0.85, 0.09, 4.2); for (let i = 0; i < 6; i++) { const p = C.at(RM, 153 + i * 1.1, -6.55); P.bush(p.x, p.z, 0.7, 0.8, pick(['flower', 'fern', 'bush']), 0xffffff, 1.55); } }
    { const a = C.at(RM, 152.6, -8.6); K.cyl(M.bark, 0.12, 0.16, 2.0, a.x, 0, a.z, { n: 6, c: 0x7a6a58 }); K.sph(M.leaf, 1.6, a.x, 3.0, a.z, { n: 10, m: 8, sc: [1, 1.25, 1], c: 0x6a9440 }); P.bush(a.x - 0.5, a.z + 0.3, 2.6, 2.4, 'flower', 0xffffff, 2.3); P.bush(a.x + 0.4, a.z - 0.4, 2.2, 2.0, 'flower', 0xfff0f4, 3.2); }
    const l = C.lot(RM, 152.4, 164, E, 11.5, 9);
    C.house(l, { fl: 2, gh: 2.9, fh: 3.0, c: 0xe4dccc, up: 'teak', c2: 0xa87650, jetty: 0.12, trim: 0x6a4630, upWin: ['shutter', 'glass', 'shutterOpen'], roof: { k: 'gable', m: 'corr', c: 0x8d8176, h: 1.6, ov: 0.9 }, awn: { m: 'corr', c: 0x70645a, dep: 2.2, w: 6, posts: 1 }, lit: 0.4 });
    { const p = C.at(RM, 147.4, -6.0); const po = P.pole(p.x, p.z, p.ry, { tx: true, lamp: -1 }); C.poleS = po; }
    K.setFar(true);
    for (const [s0, s1, fr, fl, c] of [[166, 176, 7.5, 3, 0xf0c4c0], [176.5, 186, 7.5, 3, 0xe8e0d0], [150, 162, 26, 2, 0xe8d9c4], [128, 140, 26, 2, 0xd8dee2]]) { const f = C.lot(RM, s0, s1, E, fr, 11); C.house(f, { fl, c, far: true, front: fr < 10 ? { g: ['roller', 'foldGate'] } : undefined, roof: fl > 2 ? { k: 'flat' } : { k: 'gable', m: 'corr', c: pick([0xa06448, 0x9a9488, 0xb4b8bc]), h: 1.4 } }); }
    K.setFar(false);
  }
  // ---- second row behind the east side (roofs seen over and between the frontage) ----
  {
    K.setFar(true);
    for (const [s0, s1, fr, d, fl, c, rc, rk] of [[20, 34, 22, 10, 2, 0xe8e0d0, 0x8a8e92, 'gable'], [38, 52, 22.5, 11, 2, 0xdcd6c6, 0xb4b8bc, 'gable'], [56, 70, 22, 10, 1, 0xf0e6d6, 0xc8ccd0, 'gable'], [66, 80, 36, 11, 2, 0xcfd8e2, 0x7a8ea4, 'hip'], [90, 106, 22, 12, 2, 0xe9c9a3, 0xa06448, 'gable'], [108, 124, 24, 11, 2, 0xe8e2d4, 0x8a5a44, 'gable'], [44, 60, 37, 10, 2, 0xf2e2b8, 0x9a5a48, 'hip'], [92, 110, 38, 11, 1, 0xdcd6c6, 0xb0a898, 'gable']]) {
      const f = C.lot(RM, s0, s1, E, fr, d); if (!W.free({ x: f.x, z: f.z, hw: f.w / 2, hd: d / 2, ry: f.ry }, 0.2, 0.5)) continue;
      C.house(f, { fl, c, far: true, roof: { k: rk, m: rk === 'hip' ? 'tile' : 'corr', c: rc, h: 1.6 } });
    }
    for (const [s, off, sc, kind] of [[10, 24, 1.3, 'mango'], [36, 34, 1.5, 'rain'], [54, 31, 1.2, 'mango'], [84, 31, 1.4, 'mango'], [88, 20, 1.1, 'mango'], [112, 36, 1.5, 'rain'], [126, 21, 1.3, 'mango'], [142, 30, 1.4, 'mango']]) { const a = C.at(RM, s, -off); if (W.free({ x: a.x, z: a.z, hw: 1.2, hd: 1.2, ry: 0 }, 0.3, 0.5)) P.tree(a.x, a.z, sc, { kind, far: true, nocol: true }); }
    for (const [s, off, h] of [[100, 34, 9], [62, 44, 10], [136, 34, 8.5]]) { const a = C.at(RM, s, -off); if (W.free({ x: a.x, z: a.z, hw: 0.6, hd: 0.6, ry: 0 }, 0.3, 0.5)) P.palm(a.x, a.z, h, { nocol: true }); }
    K.setFar(false);
  }

  /* =====================================================================================
     WEST (north-west) side of Ropmueang
     ===================================================================================== */
  const FO = 6.0; // fence line
  {
    // white post-and-panel fence with the pierced top, blue tube gate, blue plates
    C.wall(C.bend ? C.bend[C.bend.length - 1] : pt(22, FO), pt(38, FO), { top: 'slots', h: 1.6 });   // from the end of the rounded junction corner (segC_mw) C.wall(pt(42, FO), pt(61, FO), { top: 'slots', h: 1.6 });
    C.barGate(pt(38, FO), pt(42, FO), 1.5, 0x2f62b0, { posts: 1.75 });
    for (const [s, id, w] of [[30, 'no', 0.55], [44.2, 'no', 0.5], [47.5, 'plate', 1.5]]) { const a = C.at(RM, s, FO - 0.09); C.sign(M4(a.x, 0, a.z, a.ry - PI / 2), id, 0, 1.05, 0, w); }
    { const a = C.at(RM, 33, 5.0); const Pm = M4(a.x, 0, a.z, a.ry); K.cyl(M.metal, 0.035, 0.035, 2.9, 0, 0, 0, { n: 6, P: Pm, c: 0xa0a4a6 }); for (const s of [1, -1]) C.sign(Pm, 'stR', 0, 2.66, s * 0.025, 1.5, { ry: s < 0 ? PI : 0 }); col(a.x, a.z, 0.25, 0.25, 0); }
    // white clapboard house with the grey roof and brown gables
    const h = C.lot(RM, 20.5, 30.7, Wt, 10.4, 6.8);
    C.house(h, { fl: 2, gh: 3.0, fh: 2.9, c: 0xf2efe8, up: 'cboard', c2: 0xf4f2ec, trim: 0x5e4032, front: { g: ['glass', 'door', 'glass'], u: ['glass', 'glassLit', 'glass'] }, upWin: ['glass'], roof: { k: 'gable', m: 'corr', c: 0xbcc0c0, h: 1.8, ov: 0.6 }, awn: { m: 'tile', c: 0x8a5a44, dep: 1.5, w: 4, drop: 0.35 }, lit: 0.3 });
    C.gableEnd(M4(0, 5.9, 0, 0, h.Pm), h.w, h.d, 1.8, 0x7a4a36, M.cboard);
    // sala / carport with the brown tile roof, big tree, dead stump, lawn
    { const Pm = M4(-347.2, 0, -505.0, 0.25); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.paint, 0.14, 2.5, 0.14, sx * 3.2, 0, sz * 1.9, { P: Pm, c: 0xf2efe8 }); K.box(M.conc, 7, 0.08, 4.4, 0, 0, 0, { P: Pm, c: 0xd8d2c4 }); B.hip(M4(0, 2.5, 0, 0, Pm), 6.8, 4.2, 0.9, 0.5, M.tile, 0x8a5a44); col(-347.2, -505, 6.8, 4.2, 0.25); }
    P.tree(-357, -508.5, 2.1, { kind: 'rain' }); P.tree(-353.5, -493, 1.3);
    { const a = C.at(RM, 27.5, 8.2); K.cyl(M.bark, 0.42, 0.62, 2.3, a.x, 0, a.z, { n: 8, c: 0x6a5a4c }); K.cyl(M.bark, 0.2, 0.36, 1.1, a.x + 0.2, 2.2, a.z, { n: 6, c: 0x6a5a4c, rz: 0.4 }); col(a.x, a.z, 1.0, 1.0, 0); }
    K.nc(() => { const a = C.at(RM, 39.5, 12); K.box(M.paint, 2.2, 0.08, 0.25, a.x, 0.55, a.z, { ry: 0.6, rz: 0.2, c: 0xd8322a }); K.box(M.paint, 0.2, 0.55, 0.3, a.x, 0, a.z, { ry: 0.6, c: 0x2a62b8 }); const b = C.at(RM, 36, 13); K.box(M.paint, 1.2, 0.5, 0.6, b.x, 0, b.z, { ry: 1.1, c: 0xe8b82a, r: 0.08 }); K.box(M.paint, 0.5, 0.5, 0.5, b.x + 1.3, 0, b.z + 0.4, { c: 0x2a62b8, r: 0.08 }); });
    { const a = C.lot(RM, 37.8, 42.2, Wt, PV, 12); K.box(M.conc, a.w, 0.05, a.d, 0, 0, 0, { P: a.Pm, c: 0xcfc9bb }); }
    // dark red wooden hall with the low teal-roofed lean-to in front, bananas along the fence
    const b = C.lot(RM, 41.5, 58.5, Wt, 23.5, 8.5);
    C.house(b, { fl: 2, gh: 3.0, fh: 3.3, wall: 'teak', c: 0x9a4a36, c2: 0x8a3e2e, trim: 0x5a2a20, upWin: ['glass', 'shutter'], front: { g: ['shutter', 'door', 'shutter', 'shutter'], u: ['glass', 'glass', 'shutter', 'glass', 'glass'] }, roof: { k: 'gable', m: 'corr', c: 0x8c8278, h: 0.7, ov: 0.9 } });
    const t = C.lot(RM, 44.5, 54.5, Wt, 13.5, 5.5); C.house(t, { fl: 1, gh: 2.5, c: 0xdfe6de, roof: { k: 'mono', m: 'corr', c: 0x4f9a8a, h: 0.7, ov: 0.5 }, front: { g: [null, 'door', 'louvre'] } });
    { const s = C.lot(RM, 54.8, 59.5, Wt, 14.5, 4); C.house(s, { fl: 1, gh: 2.3, wall: 'teak', c: 0x5a5048, roof: { k: 'mono', m: 'corr', c: 0x50504c, h: 0.5 }, front: { g: [null] }, far: true }); }
    for (const [s, off] of [[45.5, 8.2], [48, 9.2], [51.5, 8.0], [56.5, 9.0], [59, 8.4]]) { const a = C.at(RM, s, off); P.banana(a.x, a.z, rnd(1.0, 1.3)); }
    for (const [s, off, sc] of [[57.5, 12, 1.2], [62, 26, 1.5], [40, 30, 1.4]]) { const a = C.at(RM, s, off); P.tree(a.x, a.z, sc); }
    // lawn of the corner compound (drawn here so it meets both fences)
    C.poly(M.ground, [[-360.5, -528.3], [-357.7, -525.5], [-350, -518.2], ...(C.bend || [[-341.2, -512.7], [-341.75, -496.8]]), pt(61, FO + 0.1), pt(61, 20), pt(40, 34), [-372, -517], [-366.5, -524.5]], 0.02, 0x9cba60);
  }
  {
    // plain white wall, grey clapboard house with the blue two-tier roof
    C.wall(pt(61, FO), pt(74.6, FO), { h: 1.65, c: 0xecebe4, sp: 2.4 });
    { const a = C.at(RM, 66.5, FO - 0.09); C.sign(M4(a.x, 0, a.z, a.ry + PI / 2), 'no', 0, 1.15, 0, 0.9, { h: 0.3 }); }
    const h = C.lot(RM, 62, 71.6, Wt, 9.4, 9);
    C.house(h, { fl: 2, gh: 2.7, fh: 2.9, c: 0xdcd8cc, up: 'cboard', c2: 0x9ea198, trim: 0x8a8c84, upWin: ['shutter'], front: { g: ['shutter', 'door', 'shutter'], u: ['shutter', 'shutter'] }, roof: { k: 'hip', m: 'corr', c: 0x5578b4, h: 1.7, ov: 0.95 }, band: false });
    B.hip(M4(0, 3.25, 0, 0, h.Pm), h.w + 0.5, h.d + 0.5, 0.75, 0.9, M.corr, 0x5578b4);
    for (const [x, z] of [[-3.5, 4.4], [0, 4.4], [3.5, 4.4]]) K.box(M.teak, 0.14, 2.7, 0.14, x, 0, z, { P: h.Pm, c: 0x6a4630 });
    // office gate with flags, yard with a tree, buildings behind
    C.barGate(pt(74.9, FO), pt(76.8, FO), 0.9, 0xb0b4b8, { posts: 2.0 }); { const a = pt(80.3, FO); K.wall(M.plaster, 0.4, 2.0, 0.4, a[0], 0, a[1], { c: 0xefeae0 }); K.box(M.plaster, 0.5, 0.08, 0.5, a[0], 2.0, a[1], { c: 0xefeae0 }); col(a[0], a[1], 0.45, 0.45, 0); }
    C.wall(pt(74.9, FO), pt(76.8, FO), { h: 0.45, c: 0xe4dfd2, posts: false });
    for (const [s, c, c2] of [[74.7, 0xc8262a, 0x2a3272], [76.9, 0xf2c21b], [80.5, 0xf2c21b], [80.9, 0xc8262a, 0x2a3272]]) { const a = C.at(RM, s, FO + 0.5); C.smallFlag(a.x, a.z, 3.0, c, c2); }
    { const y = C.lot(RM, 74.8, 86, Wt, PV, 26); K.box(M.conc, y.w, 0.05, y.d, 0, 0, 0, { P: y.Pm, c: 0xcdc7b9 }); const a = C.at(RM, 79, 17); P.tree(a.x, a.z, 1.5); { const b2 = C.at(RM, 77.2, FO + 0.2); C.sign(M4(b2.x, 0, b2.z, b2.ry + PI / 2), 'no', 0, 0.75, 0, 0.6); } }
    const h2 = C.lot(RM, 83.5, 92, Wt, 15, 8); C.house(h2, { fl: 2, gh: 2.7, fh: 2.8, c: 0xdcd8cc, up: 'cboard', c2: 0x9ea198, upWin: ['shutter'], roof: { k: 'hip', m: 'corr', c: 0x5578b4, h: 1.5, ov: 0.9 }, band: false }); B.hip(M4(0, 3.2, 0, 0, h2.Pm), h2.w + 0.5, h2.d + 0.5, 0.7, 0.8, M.corr, 0x5578b4);
    K.setFar(true);
    { const f = C.lot(RM, 70, 88, Wt, 40, 9); C.house(f, { fl: 2, c: 0xf2f0ea, far: true, roof: { k: 'gable', m: 'tile', c: 0x9a6a54, h: 1.8 } }); const g = C.lot(RM, 92, 132, Wt, 56, 13); C.house(g, { fl: 4, c: 0xe8dfc8, far: true, roof: { k: 'flat' }, upWin: ['glass'] }); const s2 = C.lot(RM, 46, 62, Wt, 38, 9); C.house(s2, { fl: 2, c: 0xf4f2ec, far: true, roof: { k: 'gable', m: 'tile', c: 0xc8563e, h: 2.2 } }); }
    K.setFar(false);
  }
  {
    // white wall under the mango trees, flats with the brown roof behind a railed gate
    C.wall(pt(80.5, FO), pt(96, FO), { h: 1.7, c: 0xecebe4, sp: 2.6 }); C.wall(pt(100.2, FO), pt(113, FO), { h: 1.7, c: 0xecebe4, sp: 2.6 });
    C.pierced(pt(96, FO), pt(98.4, FO), { h: 1.25, base: 0.5, c: 0xe4dfd2, pcol: 0xa8acb0, cell: 'rail', sp: 2.4 });
    for (const s of [98.4, 100.2]) { const a = pt(s, FO); K.wall(M.plaster, 0.36, 1.9, 0.36, a[0], 0, a[1], { c: 0xecebe4 }); col(a[0], a[1], 0.4, 0.4, 0); }
    for (const [s, off, sc] of [[84, 9.5, 1.7], [89.5, 10.5, 1.9], [94, 9.2, 1.5], [103, 9.4, 1.6], [109.5, 10.2, 1.8], [100, 24, 1.5]]) { const a = C.at(RM, s, off); P.tree(a.x, a.z, sc, { kind: 'mango', c: 0x5f8a3e }); }
    const f = C.lot(RM, 94.6, 109.4, Wt, 13.6, 8);
    C.house(f, { fl: 2, gh: 3.0, fh: 3.0, c: 0xf4f2ec, front: { g: ['door', 'louvre', 'door', 'louvre', 'door'], u: ['shutter', 'glass', 'shutter', 'glass', 'shutter'] }, upWin: ['shutter', 'glass'], roof: { k: 'gable', m: 'corr', c: 0x9c7658, h: 1.5, ov: 0.7 }, lit: 0.3 });
    { const y = C.lot(RM, 96, 100.4, Wt, PV, 8); K.box(M.conc, y.w, 0.05, y.d, 0, 0, 0, { P: y.Pm, c: 0xcdc7b9 }); const a = C.at(RM, 97.2, FO + 0.2); C.sign(M4(a.x, 0, a.z, a.ry + PI / 2), 'no', 0, 0.85, 0, 0.6); }
    // red plank fence and gate, pink-grey wall with white posts, house with the red tile hip roof
    C.sheet(pt(113, FO), pt(120, FO), 1.75, 0xa8503c, M.teak, { fc: 0x7a3828, cap: 0x7a3828 });
    C.wall(pt(120, FO), pt(128, FO), { h: 1.8, c: 0xd9c6c2, pc: 0xf2f0ea, sp: 2.7 });
    const r = C.lot(RM, 116.5, 127.5, Wt, 14.5, 9);
    C.house(r, { fl: 2, c: 0xf0ece0, trim: 0x8a4a34, hood: true, front: { g: ['glass', 'door', 'glass'], u: ['shutter', 'glass', 'shutter'] }, upWin: ['shutter', 'glass'], roof: { k: 'hip', m: 'tile', c: 0xa84e3c, h: 1.9, ov: 0.7 }, lit: 0.35 });
    B.hip(M4(0, 3.25, r.fd + 0.9, 0, r.Pm), 5, 1.8, 0.5, 0.3, M.tile, 0xa84e3c);
    for (const [s, off] of [[114.5, 9], [121, 8.6], [125.5, 9.2]]) { const a = C.at(RM, s, off); P.bush(a.x, a.z, 2.4, 1.9, 'bush', 0x9cc468, 0.4); } { const a = C.at(RM, 123.5, 9.5); P.palm(a.x, a.z, 4.5, { areca: true }); const c2 = C.at(RM, 112, 13); P.tree(c2.x, c2.z, 1.4); }
    // bare grey wall with the red sheet gates; dense trees, palms and the pale green house behind
    C.wall(pt(128, FO), pt(136, FO), { h: 2.0, c: 0xb4b0a4, sp: 3.4, g: 0.6 }); C.wall(pt(142, FO), pt(147, FO), { h: 2.0, c: 0xb4b0a4, sp: 3.4, g: 0.6 }); C.wall(pt(151, FO), pt(170, FO), { h: 2.0, c: 0xb4b0a4, sp: 3.4, g: 0.6 });
    C.sheet(pt(136, FO), pt(142, FO), 1.9, 0xb45a4c, M.paint, { fc: 0x8a4238, cap: 0x8a4238 }); C.sheet(pt(147, FO), pt(151, FO), 1.9, 0xb45a4c, M.paint, { fc: 0x8a4238, cap: 0x8a4238 });
    { const a = C.at(RM, 146.6, FO - 0.14); K.box(M.paint, 0.3, 0.34, 0.16, a.x, 1.15, a.z, { ry: a.ry + PI / 2, c: 0xd02a2a, r: 0.03 }); const b2 = C.at(RM, 151.4, FO - 0.09); C.sign(M4(b2.x, 0, b2.z, b2.ry + PI / 2), 'no', 0, 1.5, 0, 0.5); }
    const g = C.lot(RM, 142, 154, Wt, 19, 9.5);
    C.house(g, { fl: 2, c: 0xd2e8d2, trim: 0xf2f0ea, hood: true, upWin: ['glass', 'glass', 'shutter'], roof: { k: 'hip', m: 'tile', c: 0x7c4c3c, h: 1.8, ov: 0.7 }, lit: 0.35 });
    for (const [s, off, sc, kind] of [[129.5, 10, 1.9, 'mango'], [134, 9.2, 1.6, 'mango'], [138.5, 13, 1.7, 'rain'], [131, 20, 1.5, 'mango'], [156, 10, 1.6, 'mango'], [160.5, 9.4, 1.4, 'mango'], [165, 11, 1.7, 'rain']]) { const a = C.at(RM, s, off); P.tree(a.x, a.z, sc, { kind, c: pick([0x5f8a3e, 0x6f9440, 0x7a9a48]), far: off > 18, nocol: off > 12 }); }
    for (const [s, off, hh, ar] of [[144.5, 9.2, 6.5, 0], [147.5, 10.5, 7.5, 0], [150, 8.8, 5.5, 1], [153.5, 9.6, 5, 1], [162.5, 8.8, 5.5, 1]]) { const a = C.at(RM, s, off); P.palm(a.x, a.z, hh, { areca: !!ar }); }
    K.setFar(true);
    for (const [s0, s1, fr, d, fl, c] of [[112, 124, 30, 10, 1, 0xe8e0d0], [150, 166, 34, 11, 2, 0xdcd6c6], [100, 116, 30, 9, 2, 0xf0e6d6]]) { const f2 = C.lot(RM, s0, s1, Wt, fr, d); if (W.free({ x: f2.x, z: f2.z, hw: f2.w / 2, hd: d / 2, ry: f2.ry }, 0.2, 0.5)) C.house(f2, { fl, c, far: true, roof: { k: 'gable', m: 'corr', c: pick([0x9a6a54, 0xb4b8bc, 0x8a8e92]), h: 1.5 } }); }
    K.setFar(false);
  }

  /* ---- poles, cables, street lamps, parked vehicles ---- */
  {
    const poles = [];
    for (const [s, lamp] of [[12.5, 1], [38.9, 0], [57.6, 1], [86, 0], [96.8, 1], [118, 0], [133.6, 1]]) { const a = C.at(RM, s, -5.15); poles.push(P.pole(a.x, a.z, a.ry, { lamp: lamp ? -1 : 0, h: 9.2 })); }
    poles.push(C.poleS); { const a = C.at(RM, 170, -5.2); poles.push(P.pole(a.x, a.z, a.ry, { h: 9 })); }
    P.stringLine(poles, { tele: 5 });
    for (const i of [2, 4]) { const p = poles[i]; K.nc(() => { for (let k = 0; k < 3; k++) { const g = new THREE.TorusGeometry(0.28 + k * 0.05, 0.03, 4, 12); K.add(g, M.wire, M4(p.x, 5.0 - k * 0.25, p.z + 0.25, p.ry + PI / 2 + k * 0.3)); } }); }
    P.drop(poles[6], cvs.L(-cvs.w / 2 + 1, cvs.fd).x, 6.4, cvs.L(-cvs.w / 2 + 1, cvs.fd).z);
    const wp = []; for (const s of [33.5, 73, 110, 152]) { const a = C.at(RM, s, 5.1); wp.push(P.pole(a.x, a.z, a.ry, { h: 8.4, lamp: s === 73 || s === 152 ? 1 : 0 })); } P.stringLine(wp, { tele: 2 });
    for (const [s, off, kind, c, flip] of [[87, 2.85, 'pickup', 0xc8b88a, 0]]) { const a = C.at(RM, s, off); P.car(a.x, a.z, a.ry + (flip ? PI : 0), kind, c); }
    scoot(91.5, 3.3, 0.5, 0xb02020);
  }

  const mw = buildMahawong(W, C);
  return {
    pois: [{ name: 'Convenience store · Rop Mueang Road', thai: 'ร้านสะดวกซื้อ · ถนนรอบเมือง', x: cvs.L(0, cvs.fd + 3).x, z: cvs.L(0, cvs.fd + 3).z, r: 13 }].concat(mw.pois),
    bounds: { minX: -470, maxX: -300, minZ: -640, maxZ: -370 },
  };
}
