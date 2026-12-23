// Segment A — south side of Mahawong, east to west. Local +x = west, +z = towards the road.
import * as THREE from 'three';
import { M4 } from '../kit.js';

export function buildSouth(H) {
  const { W, K, M, CUT, FA, B, P, R, rnd, col, MA, MAL, A, at, L, roadRy, zoneL, colL, slab, tiles, tilesZ, rail, railZ, tri, sheet, run, post, lightSpot, filler, V, PI } = H;
  const S = 1;

  // ---------- grey modern block: slatted upper storeys, hedge, tall boundary wall, carport ----------
  {
    const a = at(-69, 17.4, S), Pm = a.Pm, w = 17, dep = 16, hz = 8, LG = 0xc8cbcf, DG = 0x3c3f44, MG = 0x8b8f96, fz = 7.63;
    K.wall(M.plaster, w, 3.4, dep, 0, 0, 0, { P: Pm, c: LG, g: 0.2 });
    K.box(M.paint, w + 1.0, 0.28, dep + 0.6, 0, 3.4, 0.5, { P: Pm, c: DG });
    K.box(M.plaster, w - 0.4, 6.6, dep - 0.6, 0, 3.68, -0.1, { P: Pm, c: MG, r: 0.05 }); K.box(M.paint, w - 0.2, 0.2, dep - 0.4, 0, 10.28, -0.1, { P: Pm, c: DG });
    for (const [x0, x1] of [[-8.3, -4.4], [-0.8, 3.2], [5.4, 8.3]]) tiles(MA, A.slat, Pm, x0, x1, 6.98, fz, 6.5, 1.95);
    for (const x of [-2.6, 4.3]) K.quad(MA, 1.3, 2.3, x, 6.1, fz, { P: Pm, uv: A.slat, c: 0x8a8a8a });
    tilesZ(MA, A.slat, Pm, -(w / 2 - 0.17), -7.4, 2.5, 6.98, 6.5, 1.98, { ry: -PI / 2 }); tilesZ(MA, A.slat, Pm, w / 2 - 0.17, -3, 7.4, 6.98, 6.5, 2.08);
    K.quad(M.fac, 1.5, 1.6, -5.6, 1.6, hz + 0.02, { P: Pm, uv: FA.glass });
    for (const x of [-1.9, 2.3, 6.4]) K.quad(M.fac, 3.7, 2.7, x, 1.45, hz + 0.02, { P: Pm, uv: FA.roller, c: 0x9da0a6 });
    // boundary: tall wall (east), hedge in a white planter, low wall by the carport
    K.wall(M.plaster, 9, 2.5, 0.2, -7, 0, 11.2, { P: Pm, c: LG, g: 0.25 }); K.wall(M.plaster, 0.2, 2.5, 3.3, -11.4, 0, 9.65, { P: Pm, c: LG, g: 0.25 });
    K.box(M.plaster, 10.5, 0.45, 0.95, 2.75, 0, 10.7, { P: Pm, c: 0xf0eee8, r: 0.04 }); K.box(M.leaf, 10.3, 1.0, 0.8, 2.75, 0.42, 10.7, { P: Pm, c: 0x55803a, r: 0.22 });
    K.wall(M.plaster, 4.5, 1.7, 0.2, 10.25, 0, 11.2, { P: Pm, c: LG, g: 0.25 });
    slab(a, M.conc, -8.5, hz, 14.6, 11.1, 0xc9c6c0, 0.05);
    // carport
    K.box(M.paint, 6.4, 0.2, 9.2, 11.6, 3.0, 5.8, { P: Pm, c: DG }); for (const sz of [1.4, 10.2]) K.box(M.paint, 0.14, 3, 0.14, 14.6, 0, sz, { P: Pm, c: DG });
    { const p = L(a, 11.6, 5.5); P.car(p.x, p.z, a.face, 'sedan', 0xd8d8d6); const q = L(a, -2.6, 12.5); P.scooter(q.x, q.z, a.face + PI / 2 + 0.3, 0xc8ccd0); }
    for (const x of [-4, 0.2, 4.4, 8.4]) { P.lampBall('warm', 0.07, x, 3.3, hz + 0.5, { P: Pm }); }
    lightSpot(L(a, 2, hz + 2), 3, 0xffe2b8, 14, 16);
    colL(a, 0, 0, w, dep); colL(a, -7, 11.2, 9, 0.3); colL(a, 2.75, 10.7, 10.5, 0.95); colL(a, 10.25, 11.2, 4.5, 0.3); zoneL(a, 1.5, 1.5, 27, 20);
  }
  // ---------- sliding bar gate, paved yard, brown barn at the back ----------
  {
    const g0 = at(-81.5, 6.3, S), g1 = at(-89.3, 6.3, S);
    run(g0, g1, 2.6, (x, z, l, ry) => { K.quad(M.cut, l, 1.7, x, 0.95, z, { ry: ry + PI / 2, uv: CUT.rail, c: 0x55585e }); K.box(M.paint, 0.07, 1.85, 0.07, x, 0, z, { ry, c: 0x44474c }); K.box(M.paint, 0.05, 0.06, l, x, 1.8, z, { ry, c: 0x44474c }); });
    const y = at(-86.5, 18.5, S); slab(y, M.conc, -9, -14, 7.5, 12.2, 0xd2ccbc, 0.04); zoneL(y, -0.7, -1, 16.5, 27);
    const bn = at(-88, 37, S); K.setFar(true);
    B.house({ x: bn.x, z: bn.z, ry: bn.face, w: 13, d: 8, fl: 1, gh: 5, wall: 'corr', c: 0x7a4e3a, roof: { k: 'mono', m: 'corr', c: 0x5a5a5e, h: 0.6 }, front: { g: ['roller', 'roller'] }, far: true });
    const lh = at(-92.5, 21, S); if (W.free({ x: lh.x, z: lh.z, hw: 3.5, hd: 4.5, ry: lh.face }, 0.2, 0.2)) B.house({ x: lh.x, z: lh.z, ry: lh.face, w: 7, d: 9, fl: 1, gh: 2.8, c: 0xd8cfc0, roof: { k: 'gable', m: 'corr', c: 0x7a4a3a, h: 1.3 }, far: true });
    K.setFar(false);
  }
  // ---------- gatehouse shop: roller door between white posts, timber gable with a carved board ----------
  {
    const a = at(-92.1, 9.35, S), Pm = a.Pm, w = 4.8, dep = 5.5, hz = 2.75;
    K.wall(M.plaster, w, 2.9, dep, 0, 0, 0, { P: Pm, c: 0xe6e0d2 });
    for (const s of [-1, 1]) K.box(M.paint, 0.3, 3.0, 0.3, s * (w / 2 - 0.15), 0, hz + 0.05, { P: Pm, c: 0xf4f2ec, r: 0.03 });
    K.quad(M.fac, 3.9, 2.5, 0, 1.3, hz + 0.03, { P: Pm, uv: FA.roller, c: 0xa8abb0 });
    B.gable(M4(0, 2.9, 0.3, PI / 2, Pm), dep + 0.8, w + 0.5, 1.5, 0.35, M.corr, 0x7a4a3a, M.teak, 0x6e4a2c, { barge: 0x5a3a24, bargeW: 0.2 });
    K.quad(MA, 3.0, 0.75, 0, 3.32, 3.48, { P: Pm, uv: A.carve });
    K.nc(() => { const p = L(a, -2.9, 3.4); P.cone(p.x, p.z); for (const [lx, lz] of [[2.9, 3.5], [3.3, 3.2]]) K.sph(M.paint, 0.3, lx, 0.25, lz, { P: Pm, n: 7, m: 5, sc: [1, 0.8, 1], c: 0x1e1e20 }); });
    slab(a, M.conc, -2.6, hz, 14.5, hz + 0.75, 0xcfc9bb, 0.105);
    colL(a, 0, 0, w, dep);
    // driveway beside it, cars parked nose-in
    const d = at(-96, 0, S); slab(d, M.conc, -1.5, -40, 1.5, -4.3, 0xbdb7a9, 0.105); zoneL(d, 0, -23, 3.4, 36);
    { const p = at(-96.1, 15, S); P.car(p.x, p.z, p.face, 'pickup', 0xc8ccd0); const q = at(-96, 23.5, S); P.car(q.x, q.z, q.face, 'sedan', 0x8a8478); }
  }
  // ---------- beige four-storey: fish shop on the ground floor ----------
  {
    const a = at(-101.55, 14.9, S), Pm = a.Pm, w = 8.1, dep = 15, hz = 7.5, CR = 0xeadab8, TAN = 0xc79a68, gh = 3.5, fh = 3.1, Ht = gh + 3 * fh;
    K.wall(M.plaster, w, gh, dep - 1.4, 0, 0, -0.7, { P: Pm, c: CR }); K.box(M.plaster, w, 3 * fh, dep, 0, gh, 0, { P: Pm, c: CR, r: 0.05 });
    K.box(M.plaster, w + 0.2, 0.4, dep + 0.2, 0, Ht, 0, { P: Pm, c: TAN });
    for (const s of [-1, 1]) K.box(M.plaster, 0.55, Ht, 0.55, s * (w / 2 - 0.27), 0, hz - 0.2, { P: Pm, c: TAN, r: 0.04 });
    K.box(M.conc, w - 0.4, 0.25, 2.0, 0, 0, hz - 0.7, { P: Pm, c: 0xd8d2c4 });
    K.quad(M.fac, w - 1.3, 2.75, 0, 1.65, hz - 1.38, { P: Pm, uv: FA.shopOpen });
    K.box(M.plaster, w - 1.0, 0.9, 0.5, 0, 3.0, hz - 0.2, { P: Pm, c: 0x9c2f2a }); K.quad(MAL, w - 1.2, 0.82, 0, 3.45, hz + 0.06, { P: Pm, uv: A.fish });
    K.box(M.plaster, w + 0.3, 0.5, 0.9, 0, 6.35, hz - 0.1, { P: Pm, c: TAN, r: 0.04 });
    for (let f = 0; f < 2; f++) {
      const y0 = 6.85 + f * 3.0;
      K.box(M.paint, 4.6, 2.5, 0.06, -1.3, y0 + 0.15, hz + 0.02, { P: Pm, c: 0x4a4640 }); K.quad(M.fac, 1.5, 1.4, -1.6, y0 + 1.55, hz + 0.06, { P: Pm, uv: FA.glass });
      K.box(M.conc, 4.8, 0.12, 0.9, -1.3, y0 + 0.05, hz + 0.4, { P: Pm, c: TAN }); tiles(MA, A.hslat, Pm, -3.7, 1.1, y0 + 0.72, hz + 0.84, 1.1, 2.4);
      K.quad(M.fac, 1.3, 1.3, 2.7, y0 + 1.5, hz + 0.02, { P: Pm, uv: FA.glass });
    }
    for (const x of [1.3, 1.5, 1.7]) K.box(M.paint, 0.07, 6.0, 0.3, x, 6.85, hz + 0.25, { P: Pm, c: 0x2e2e30 });
    for (const fr of [-PI / 2, PI / 2]) for (let f = 1; f < 4; f++) B.row(M4(0, 0, 0, fr, Pm), dep - 2, w / 2, gh + (f - 1) * fh, ['glass', null, 'glass', 'glassLit', 'glass'], fh, { trim: 0x5c9a6c });
    K.nc(() => { for (const [x, z] of [[-2.2, hz - 1.6], [-0.9, hz - 1.9], [0.6, hz - 1.6], [2.0, hz - 1.9]]) K.box(M.paint, 1.0, 0.42, 0.7, x, 0.25, z, { P: Pm, c: 0x2a6fd0, r: 0.05 }); });
    { const p0 = L(a, -3.7, hz + 0.6), p1 = L(a, -2.3, hz + 1.0); P.potRow(p0.x, p0.z, p1.x, p1.z, 3, 1.25); const b = L(a, 3.9, hz + 0.7); P.bush(b.x, b.z, 1.7, 1.8, 'bush', 0xa8d070); const c = L(a, 3.2, hz + 1.1); P.pot(c.x, c.z, 1.3); }
    if (W.spill) { const p = L(a, 0, hz + 1.2); W.spill(p.x, p.z, a.face, w - 1.3, 2.6, 0xffe0b0, 0.8); } lightSpot(L(a, 0, hz + 2), 2.8, 0xffe0b0, 14, 14);
    colL(a, 0, 0, w, dep); zoneL(a, 0, 1, w + 0.6, dep + 3);
  }
  // ---------- garden restaurant: orange slat fence, umbrellas, sala ----------
  {
    const f0 = at(-105.8, 6.3, S), f1 = at(-112.4, 6.3, S), ga = at(-109.1, 6.3, S);
    const r = run(f0, f1, 2.2, (x, z, l, ry) => { K.box(M.plaster, 0.2, 0.3, l, x, 0, z, { ry, c: 0xf2efe6 }); K.quad(MA, l, 1.0, x, 0.8, z, { ry: ry + PI / 2, uv: A.oslat }); });
    for (let i = 0; i <= r.n; i++) { const t = i / r.n; post({ x: f0.x + (f1.x - f0.x) * t, z: f0.z + (f1.z - f0.z) * t }, 1.4, 0xf4f2ec, 0.26, r.ry); }
    slab(ga, M.conc, -3.3, -17, 3.5, 0, 0xcabfa8, 0.03); zoneL(ga, 0.1, -8.5, 7, 17);
    K.nc(() => {
      for (const [lx, lz, c] of [[-1.6, -3.2, 0x58a868], [1.4, -2.4, 0x58a868], [2.4, -6.2, 0xf08ab0], [-0.6, -7.4, 0xf08ab0]]) { const p = L(ga, lx, lz); P.umbrella(p.x, p.z, c, 1.25); P.table(p.x + 0.15, p.z, ga.face, 0.8, 0.8, 0xf2f0ea); for (const k of [-1, 1]) { const q = L(ga, lx + k * 0.75, lz + 0.1); P.stool(q.x, q.z, 0x2a62b8); } }
    });
    { const Pm = ga.Pm; for (const sx of [-2.6, 2.6]) for (const sz of [-10.2, -14.2]) K.box(M.teak, 0.16, 2.7, 0.16, sx, 0, sz, { P: Pm, c: 0x6a4630 }); B.hip(M4(0, 2.7, -12.2, 0, Pm), 5.6, 4.4, 1.6, 0.8, M.tile, 0x7a5a48); colL(ga, 0, -12.2, 5.4, 4.2); }
    { const p = L(ga, -2.6, -8.6); P.tree(p.x, p.z, 0.9, { kind: 'mango' }); const b = L(ga, -2.7, -1.1); P.banana(b.x, b.z, 1.0); const q = L(ga, 2.9, -1.0); P.bush(q.x, q.z, 1.5, 1.4, 'flower'); }
    lightSpot(L(ga, 0, -5), 2.6, 0xffc27a, 16, 15);
    { const c = W.mw(-108.6, 3.1); P.car(c.x, c.z, roadRy + PI, 'sedan', 0xf2f2f0); }
  }
  // ---------- grey two-storey house: teal sunroom, white balcony, khao-soi shop under a dark lean-to ----------
  {
    const a = at(-120, 15.2, S), w = 12, dep = 10, hz = 5, GR = 0x9aa0a8, WT = 0xf4f2ec;
    const h = B.house({ x: a.x, z: a.z, ry: a.face, w, d: dep, fl: 2, gh: 3.2, fh: 3.2, c: GR, trim: WT, hood: true, front: { g: [null, 'glass', 'door', null], u: [null, null, 'glass', 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0x8a8e94, h: 1.6, ov: 0.9 } });
    const Pm = h.Pm;
    for (const x of [-5.85, -0.5, 5.85]) K.box(M.plaster, 0.3, 6.4, 0.12, x, 0, hz + 0.03, { P: Pm, c: WT });
    K.box(M.conc, 5.6, 0.12, 1.3, 2.9, 3.2, hz + 0.65, { P: Pm, c: WT }); rail(Pm, 0.1, 5.7, 3.85, hz + 1.27);
    K.box(M.plaster, 5.3, 2.75, 1.4, -3.2, 3.45, hz + 0.7, { P: Pm, c: WT, r: 0.04 }); tiles(MA, A.teal, Pm, -5.7, -0.7, 4.85, hz + 1.42, 2.3, 2.5);
    B.awning(M4(-3.25, 3.05, hz, 0, Pm), 8.5, 3.9, 0.45, M.corr, 0x3a3a3e, { posts: 3, postH: 3.05, pc: 0x3a3a3e }); K.box(M.paint, 8.6, 0.32, 0.08, -3.25, 2.5, hz + 3.9, { P: Pm, c: 0x2e2e30 });
    K.wall(M.plaster, 1.6, 2.6, 0.15, -6.75, 0, hz - 0.1, { P: Pm, c: 0xe8e4da });
    for (const x of [-6.5, -1.3]) { K.box(M.paint, 1.7, 0.95, 0.08, x, 1.85, hz + 3.6, { P: Pm, c: 0xf0b62a }); K.quad(MAL, 1.5, 0.85, x, 2.33, hz + 3.66, { P: Pm, uv: A.khao }); }
    K.box(M.paint, 3.5, 0.95, 0.06, -3.9, 1.85, hz + 3.6, { P: Pm, c: WT }); K.quad(M.fac, 3.3, 1.25, -3.9, 1.2, hz + 3.55, { P: Pm, uv: FA.glassLit });
    K.box(M.plaster, 5, 0.3, 0.16, -5, 0, 8.9, { P: Pm, c: WT }); K.box(M.paint, 5, 0.8, 0.06, -5, 0.3, 8.9, { P: Pm, c: 0xf0b62a }); rail(Pm, -7.5, -2.5, 0.75, 8.94, { h: 0.85, c: 0x2a2a2c });
    K.nc(() => { const p = L(a, -1.4, 8.3); P.umbrella(p.x, p.z, 0xf08ab0, 1.2); K.box(M.fabric, 1.1, 0.75, 0.8, -1.2, 0, 8.6, { P: Pm, c: 0xf2f0ea }); });
    // corner garden: white wall with black railings, returning down the soi
    K.wall(M.plaster, 7.2, 0.85, 0.18, 4.7, 0, 8.9, { P: Pm, c: WT }); rail(Pm, 1.1, 8.3, 1.35, 8.9, { h: 1.0, c: 0x2a2a2c });
    K.wall(M.plaster, 0.18, 0.85, 13.9, 8.3, 0, 1.95, { P: Pm, c: WT }); railZ(Pm, 8.3, -5, 8.9, 1.35, { h: 1.0, c: 0x2a2a2c });
    for (const [x, z] of [[1.1, 8.9], [8.3, 8.9], [8.3, -5]]) K.wall(M.plaster, 0.32, 1.95, 0.32, x, 0, z, { P: Pm, c: WT });
    { const p0 = L(a, 2, 8.2), p1 = L(a, 7.6, 8.2); P.potRow(p0.x, p0.z, p1.x, p1.z, 6, 1.2); const s = L(a, 9.0, 9.7); P.streetSign('stM', s.x, s.z, a.face + PI / 2); }
    { const p = L(a, 6.6, 8.2); K.cyl(M.metal, 0.05, 0.05, 5.2, p.x, 0, p.z, { n: 6, c: 0x6a6a6a }); K.box(M.paint, 0.9, 1.3, 0.08, p.x, 3.7, p.z, { ry: a.face + PI / 2, c: 0xe8dcc0 }); K.box(M.paint, 0.9, 0.8, 0.08, p.x, 2.7, p.z, { ry: a.face + PI / 2, c: 0xd8643a }); }
    lightSpot(L(a, -3, 8), 2.6, 0xffd9a0, 16, 15);
    colL(a, -5, 8.9, 5, 0.3); colL(a, 4.7, 8.9, 7.2, 0.3); colL(a, 8.3, 1.95, 0.3, 13.9); zoneL(a, 0.5, 1.8, 16, 15);
  }
  // ---------- the soi south + corner plot behind a block fence ----------
  {
    const s = at(-130.75, 0, S); slab(s, M.conc, -2.25, -48, 2.25, -4.3, 0xbdb7a9, 0.105); zoneL(s, 0, -27, 4.4, 44);
    K.nc(() => { for (const sx of [-2.36, 2.36]) for (let i = 0; i < 6; i++) K.box(M.conc, 0.18, 0.16, 0.8, sx, 0, -6.4 - i * 0.8, { P: s.Pm, c: i % 2 ? 0xd8362e : 0xf6f3ea }); });
    const blk = (p, q) => { const r = run(p, q, 1.9, (x, z, l, ry) => { K.box(M.conc, 0.2, 0.2, l, x, 0, z, { ry, c: 0x9a9080 }); K.quad(MA, l, 1.3, x, 0.85, z, { ry: ry + PI / 2, uv: A.blockf }); }); for (let i = 0; i <= r.n; i += 2) { const t = i / r.n; K.box(M.conc, 0.24, 1.6, 0.24, p.x + (q.x - p.x) * t, 0, p.z + (q.z - p.z) * t, { ry: r.ry, c: 0x9a9080 }); } };
    blk(at(-133.3, 6.3, S), at(-139.4, 6.3, S)); blk(at(-133.3, 6.3, S), at(-133.3, 21, S));
    const g = at(-136.4, 14, S); slab(g, M.ground, -3, -8, 3, 7.5, 0x9cba60, 0.03); zoneL(g, 0, 0, 6.4, 16);
    for (const [st, d, sc] of [[-136.6, 10.5, 1.2], [-135.2, 16.5, 1.0], [-138, 13.5, 0.9]]) { const p = at(st, d, S); P.tree(p.x, p.z, sc, { kind: 'mango' }); }
    { const p = at(-137.8, 8, S); P.bush(p.x, p.z, 2.4, 1.6, 'bush', 0xa8cc68); const q = at(-134.6, 8.4, S); P.banana(q.x, q.z, 1.1); }
    { const p = at(-138.9, 7.2, S); K.cyl(M.metal, 0.05, 0.05, 4.4, p.x, 0, p.z, { n: 6, c: 0x6a6a6a }); K.box(M.paint, 1.3, 0.75, 0.08, p.x, 3.6, p.z, { ry: p.face, c: 0x3f9a96 }); }
    K.setFar(true);
    const t = at(-139.5, 29, S); B.house({ x: t.x, z: t.z, ry: t.face - PI / 2, w: 9, d: 8, fl: 2, wall: 'teak', up: 'teak', c: 0x5a3c28, c2: 0x5a3c28, trim: 0x4a3020, roof: { k: 'gable', m: 'corr', c: 0x6a4a3a, h: 1.8, ov: 0.7 }, far: true });
    K.setFar(false);
    filler(-124, 30, S, 9, 8, { kind: 'conc' }); filler(-130.75, 55, S, 10, 8); filler(-147, 36, S, 11, 9, { kind: 'conc' }); filler(-160, 40, S, 12, 9); filler(-172, 42, S, 10, 9, { kind: 'bung' }); filler(-113, 31, S, 9, 8, { kind: 'teak' });
  }
  // ---------- the new building (a concrete frame in scaffolding in 2024; white metal roof on the newer satellite) ----------
  {
    const a = at(-144.75, 14.75, S), w = 10.4, dep = 15.5, hz = 7.75;
    const h = B.house({ x: a.x, z: a.z, ry: a.face, w, d: dep, fl: 2, gh: 3.5, fh: 3.2, c: 0xf2f0ea, trim: 0x4a4a4c, front: { g: ['glassFront', 'glassFront', 'glassFront'], u: ['glass', 'glassLit', 'glass'] }, roof: { k: 'gableF', m: 'corr', c: 0xe6e8ea, h: 3.0, ov: 0.5, barge: 0x4a4a4c }, lit: 0.5 });
    K.box(M.paint, w + 0.3, 0.22, 1.5, 0, 3.35, hz + 0.75, { P: h.Pm, c: 0x3c3f44 });
    slab(a, M.conc, -w / 2, hz, w / 2, hz + 1.0, 0xcfc9bb, 0.105);
    { const p0 = L(a, -4.6, hz + 0.6), p1 = L(a, -2.2, hz + 0.6); P.potRow(p0.x, p0.z, p1.x, p1.z, 3, 1.3); }
    lightSpot(L(a, 0, hz + 2), 2.8, 0xffe2b8, 16, 15); zoneL(a, 0, 0.5, w + 0.6, dep + 2);
  }
  // ---------- chicken-rice restaurant: orange sheet fascia, brown folding doors, blue tarp bay ----------
  {
    const a = at(-158, 16.3, S), Pm = a.Pm, w = 13, dep = 16, hz = 8, OR = 0xe2572c;
    K.wall(M.plaster, w, 3.3, dep, 0, 0, 0, { P: Pm, c: 0xe8e2d6 });
    B.gable(M4(0, 3.3, 0, 0, Pm), w, dep, 1.7, 0.3, M.corr, 0x8a4a3c, M.plaster, 0xe8e2d6);
    B.awning(M4(0, 3.12, hz, 0, Pm), w + 0.4, 1.25, 0.1, M.corr, 0x8a4a3c);
    K.box(M.paint, w + 0.4, 1.4, 0.06, 0, 3.02, hz + 1.2, { P: Pm, c: OR, rx: -0.2 }); for (const s of [-1, 1]) K.box(M.paint, 0.06, 1.3, 1.3, s * (w / 2 + 0.2), 3.02, hz + 0.55, { P: Pm, c: OR });
    K.quad(MAL, 4.9, 1.3, 1.6, 3.72, hz + 1.12, { P: Pm, uv: A.chick, rx: -0.2 });
    tiles(M.fac, FA.vent, Pm, -1.9, 6.3, 2.76, hz + 0.02, 0.5, 1.1);
    for (const x of [0.2, 4.3]) K.quad(M.fac, 4.0, 2.45, x, 1.25, hz + 0.02, { P: Pm, uv: FA.foldGate, c: 0xa87868 });
    K.quad(M.fac, 4.1, 2.45, -4.3, 1.25, hz + 0.02, { P: Pm, uv: FA.shopOpen });
    K.box(M.fabric, 4.3, 0.04, 1.7, -4.3, 2.55, hz + 0.95, { P: Pm, c: 0x2f6fc0, rx: 0.22 });
    K.box(M.paint, 3.2, 0.9, 0.7, -4.3, 0, hz + 1.0, { P: Pm, c: 0xec6a4a }); K.box(M.paint, 3.0, 0.75, 0.8, -4.3, 0.9, hz + 1.0, { P: Pm, c: 0x2a6fd0, r: 0.05 }); K.quad(MA, 3.1, 0.86, -4.3, 0.46, hz + 1.37, { P: Pm, uv: A.banner });
    slab(a, M.conc, -w / 2, hz, w / 2, hz + 2.3, 0xcfc9bb, 0.105);
    { const p = L(a, -1.9, hz + 0.6); P.pot(p.x, p.z, 1.6); }
    P.lampBox('white', 1.2, 0.05, 0.14, -4.3, 2.4, hz + 0.6, { P: Pm }); if (W.spill) { const p = L(a, -4.3, hz + 1.6); W.spill(p.x, p.z, a.face, 4, 2.6, 0xffe0b0, 0.8); }
    lightSpot(L(a, 0, hz + 2.2), 2.8, 0xffd9a0, 18, 16);
    colL(a, 0, 0, w, dep); colL(a, -4.3, hz + 1, 3.2, 0.9); zoneL(a, 0, 1, w + 0.5, dep + 3);
    // gap to the store: brown fence and the round green sign
    const g = at(-165.8, 7.6, S); K.box(M.teak, 2.4, 1.8, 0.08, 0, 0, 0, { P: g.Pm, c: 0x7a5236 }); K.cyl(M.paint, 0.55, 0.55, 0.05, 0.2, 1.3, 0.1, { P: g.Pm, n: 14, rx: PI / 2, c: 0x9acb5a }); col(g.x, g.z, 2.4, 0.3, g.face);
    { const c = W.mw(-168.5, 3.1); P.car(c.x, c.z, roadRy + PI, 'pickup', 0xf2f2f0); }
  }
  // ---------- Ruam Mit store: gabled parapet with cross vents, arched upper windows, canopy, striped awnings ----------
  {
    const a = at(-170.75, 17.6, S), Pm = a.Pm, w = 7.5, dep = 18, hz = 9, WH = 0xeeeae0;
    K.wall(M.plaster, w, 3.9, dep, 0, 0, 0, { P: Pm, c: WH }); K.box(M.plaster, w, 3.5, dep, 0, 3.9, 0, { P: Pm, c: WH, r: 0.05 });
    B.gable(M4(0, 7.4, -0.2, PI / 2, Pm), dep - 0.4, w - 0.3, 1.9, 0, M.corr, 0x5a5d62, null);
    K.box(M.plaster, w + 0.1, 0.25, 0.3, 0, 7.4, hz - 0.12, { P: Pm, c: WH }); tri(Pm, M.plaster, null, -w / 2, w / 2, 7.6, 10.0, hz + 0.02, WH); tri(M4(0, 0, 0, PI, Pm), M.plaster, null, -w / 2, w / 2, 7.6, 10.0, -hz + 0.25, WH);
    for (const [x, y] of [[-2, 8.1], [0, 8.6], [2, 8.1]]) K.quad(MA, 0.85, 0.85, x, y, hz + 0.04, { P: Pm, uv: A.cross });
    for (let i = 0; i < 5; i++) K.quad(MA, 0.95, 1.45, -3 + i * 1.5, 5.45, hz + 0.02, { P: Pm, uv: A.archwin });
    K.box(M.conc, w + 0.3, 0.3, 1.9, 0, 3.75, hz + 0.95, { P: Pm, c: 0xd8d2c4 }); K.quad(MA, 5.6, 0.74, 0, 3.3, hz + 0.03, { P: Pm, uv: A.ruam });
    K.quad(M.fac, 1.6, 2.5, 0, 1.55, hz + 0.02, { P: Pm, uv: FA.glassFront }); for (const s of [-1, 1]) K.quad(MA, 2.0, 2.3, s * 2.3, 1.6, hz + 0.03, { P: Pm, uv: A.poster });
    K.box(M.conc, w, 0.3, 1.3, 0, 0, hz + 0.65, { P: Pm, c: 0xd0cabc });
    tiles(MA, A.stripe, Pm, -4.0, -0.9, 3.42, hz + 2.15, 0.75, 2.0, { rx: 0.5 });
    K.cyl(M.paint, 0.6, 0.6, 0.06, 2.4, 9.3, 2, { P: Pm, n: 12, rx: 1.0, c: 0xc8362a });
    slab(a, M.conc, -4.5, hz, 16, hz + 2.75, 0xcfc9bb, 0.105);
    lightSpot(L(a, 0, hz + 2.5), 3, 0xf2f6ff, 14, 15); colL(a, 0, 0, w, dep); colL(a, 0, hz + 0.65, w, 1.3);
    // lower flat-roofed annex: water bottles, wire dish
    const b = at(-176.4, 14.6, S), wb = 3.8;
    const h = B.house({ x: b.x, z: b.z, ry: b.face, w: wb, d: 12, fl: 2, gh: 3.4, fh: 3.0, c: WH, roof: { k: 'flat' }, front: { g: [null], u: ['glass', 'glass'] }, attL: true });
    K.quad(MA, 3.3, 2.6, 0, 1.4, 6.02, { P: h.Pm, uv: A.bottles }); tiles(MA, A.stripe, h.Pm, -wb / 2, wb / 2, 3.15, 6.95, 0.75, 1.9, { rx: 0.5 });
    K.cyl(M.metal, 0.85, 0.12, 0.3, 0.4, 7.4, -1, { P: h.Pm, n: 12, open: true, rx: -0.7, c: 0xb0b4b8 }); K.cyl(M.metal, 0.04, 0.04, 1.0, 0.4, 6.4, -1, { P: h.Pm, n: 5, c: 0x8a8c8e });
    zoneL(a, 2.6, 1, 12.5, dep + 3);
    // lattice mast at the corner
    const m = at(-178.9, 7.5, S), Pmm = m.Pm, MC = 0x9a9c98;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.rod(M.metal, V(sx * 0.5, 0, sz * 0.5), V(sx * 0.14, 14, sz * 0.14), 0.035, { P: Pmm, n: 4, c: MC });
    for (let i = 1; i < 7; i++) { const y = i * 2, r0 = 0.5 - 0.36 * y / 14, r1 = 0.5 - 0.36 * (y - 2) / 14; for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { K.rod(M.metal, V(ax * r0, y, az * r0), V(bx * r0, y, bz * r0), 0.02, { P: Pmm, n: 3, c: MC }); K.rod(M.metal, V(ax * r1, y - 2, az * r1), V(bx * r0, y, bz * r0), 0.016, { P: Pmm, n: 3, c: MC }); } }
    col(m.x, m.z, 1.1, 1.1, m.face);
  }
  // ---------- Wash Station café: dark flat-roofed glass pavilion behind a clipped hedge ----------
  {
    const a = at(-181.9, 12.6, S), Pm = a.Pm, w = 5.4, dep = 6, hz = 3, DK = 0x2c2c2e;
    K.box(M.paint, w + 0.6, 0.25, dep + 1.6, 0, 0, 0.5, { P: Pm, c: 0x4a4a4c });
    tiles(M.fac, FA.glassFront, Pm, -w / 2, w / 2, 1.85, hz, 3.1, 2.7); tilesZ(M.fac, FA.glassFront, Pm, w / 2, -hz, hz, 1.85, 3.1, 3); tilesZ(M.fac, FA.glassFront, Pm, -w / 2, -hz, hz, 1.85, 3.1, 3, { ry: -PI / 2 });
    K.wall(M.plaster, w, 3.3, 0.2, 0, 0.25, -hz + 0.1, { P: Pm, c: 0x3a3a3c }); K.box(M.paint, w - 0.3, 3.1, dep - 0.3, 0, 0.26, 0, { P: Pm, c: 0x4a3c30 });
    for (const sx of [-w / 2, 0, w / 2]) for (const sz of [-hz, hz]) K.box(M.paint, 0.12, 3.3, 0.12, sx, 0.25, sz, { P: Pm, c: DK });
    K.box(M.paint, w + 1.1, 0.24, dep + 1.3, 0, 3.5, 0.2, { P: Pm, c: DK, r: 0.03 }); sheet(Pm, w + 0.9, dep + 1.1, 0, 3.78, 0.2, 0xd8dadc, 0.02);
    tiles(MA, A.tslat, Pm, -w / 2, -w / 2 + 1.7, 1.85, hz + 0.05, 3.1, 1.7); K.quad(MAL, 2.7, 0.7, 0.7, 3.0, hz + 0.06, { P: Pm, uv: A.wash }); K.quad(MAL, 0.9, 0.9, w / 2 + 0.02, 2.0, 1.4, { P: Pm, uv: A.coffee, ry: PI / 2 });
    // smaller glass box on the lane side
    K.box(M.paint, 2.2, 0.2, 3.6, w / 2 + 1.25, 2.85, -0.6, { P: Pm, c: DK }); tiles(M.fac, FA.glassFront, Pm, w / 2 + 0.2, w / 2 + 2.3, 1.5, 1.15, 2.6, 2.1); tilesZ(M.fac, FA.glassFront, Pm, w / 2 + 2.3, -2.4, 1.15, 1.5, 2.6, 3.5);
    // hedge
    K.box(M.leaf, 7.6, 1.0, 0.95, -0.4, 0, 5.75, { P: Pm, c: 0x5c8a3e, r: 0.25 }); K.sph(M.leaf, 0.85, 3.9, 0.8, 5.6, { P: Pm, n: 9, m: 7, sc: [1, 1.1, 1], c: 0x5c8a3e });
    for (const sx of [-1.4, 1.4]) P.lampBall('warm', 0.08, sx, 2.9, 0.5, { P: Pm });
    if (W.spill) { const p = L(a, 0, hz + 1.3); W.spill(p.x, p.z, a.face, w, 2.6, 0xffc070, 0.8); } lightSpot(L(a, 0, hz + 1.5), 2.6, 0xffc27a, 18, 15);
    colL(a, 0, 0, w, dep); colL(a, w / 2 + 1.25, -0.6, 2.2, 3.6); colL(a, -0.4, 5.75, 7.6, 0.95); zoneL(a, 0.6, 1, 9, 11);
    const sh = at(-181.5, 29, S); K.setFar(true); B.house({ x: sh.x, z: sh.z, ry: sh.face, w: 11, d: 24, fl: 1, gh: 5.5, c: 0xe8e4da, roof: { k: 'gableF', m: 'corr', c: 0xb8bcc0, h: 1.6 }, far: true }); K.setFar(false);
    // the lane beside it, yellow / black kerb blocks on its west edge
    const s = at(-189, 0, S); slab(s, M.conc, -2.5, -48, 2.5, -4.3, 0xbdb7a9, 0.105); zoneL(s, 0, -27, 5, 44);
    K.nc(() => { for (let i = 0; i < 9; i++) K.box(M.conc, 0.3, 0.2, 1.0, 2.65, 0, -7 - i * 1.0, { P: s.Pm, c: i % 2 ? 0x2a2a2a : 0xe8b82a }); });
    { const p = at(-187.4, 13.5, S); P.car(p.x, p.z, p.face + PI, 'sedan', 0x3a3c44); }
    filler(-189, 56, S, 10, 8); filler(-196, 38, S, 9, 9, { kind: 'conc' });
  }

  const poi = (name, thai, st, d, r) => { const p = at(st, d, S); return { name, thai, x: p.x, z: p.z, r }; };
  return {
    pois: [
      poi('Nan Pla Suay · fish shop', 'ร้านน่านปลาสวย', -101.5, 8, 7),
      poi('Khao soi shop', 'ข้าวซอย', -117, 8, 7),
      poi('DeCafe', 'ดีคาเฟ่', -146, 9, 6),
      poi('Hong Kuaytiaw · noodle shop', 'โฮงก๋วยเตี๋ยว', -158, 9, 7),
      poi('Ruam Mit store', 'รวมมิตรสรรพสินค้า', -171, 9, 6),
      poi('Wash Station café', 'วอช สเตชั่น คาเฟ่', -182, 9, 7),
    ],
  };
}
