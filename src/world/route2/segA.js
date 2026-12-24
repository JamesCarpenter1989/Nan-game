// Route 2, segment A — Mahawong Road from the teak shophouse (x -66) west to x -200.
// Surveyed from Street View (Apr 2024) + satellite; log in nan/survey/route2/segA.md.
// Everything is placed road-relative: at(st, d, side) = station st (x on the Mahawong centreline),
// d metres from the centreline, side -1 north / +1 south, local +z facing the road.
// North side: local +x = east.  South side: local +x = west.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeAtlas } from './segA_tex.js';
import { buildSouth } from './segA_south.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(W) {
  const { K, M, CUT, FA, B, P, R, rnd, col } = W, MW = W.roads.MW;
  const { MA, MAL, A } = makeAtlas(W);

  /* ---------------- helpers ---------------- */
  const at = (st, d, side) => { const a = W.mw(st, side * d); a.face = Math.atan2(-side * a.nx, -side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  const L = (a, lx, lz, y = 0) => V(lx, y, lz).applyMatrix4(a.Pm);
  const roadRy = W.mw(-130).ry;
  const zoneL = (a, lx, lz, w, d) => { const p = L(a, lx, lz); W.zones.push({ x: p.x, z: p.z, hw: w / 2, hd: d / 2, ry: a.face }); };
  const colL = (a, lx, lz, w, d) => { const p = L(a, lx, lz); col(p.x, p.z, w, d, a.face); };
  const slab = (a, mat, x0, z0, x1, z1, c, y = 0.03) => K.nc(() => K.flat(mat, x0, z0, x1, z1, y, { P: a.Pm, c }));
  // repeated atlas / cut-out panels along local x (facing +z) or along local z (facing +-x)
  const tiles = (mat, uv, Pm, x0, x1, yc, z, h, tw, o = {}) => { const n = Math.max(1, Math.round(Math.abs(x1 - x0) / tw)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) K.quad(mat, Math.abs(w), h, x0 + (i + 0.5) * w, yc, z, { P: Pm, uv, c: o.c, rx: o.rx }); };
  const tilesZ = (mat, uv, Pm, x, z0, z1, yc, h, tw, o = {}) => { const n = Math.max(1, Math.round(Math.abs(z1 - z0) / tw)), w = (z1 - z0) / n; for (let i = 0; i < n; i++) K.quad(mat, Math.abs(w), h, x, yc, z0 + (i + 0.5) * w, { P: Pm, uv, c: o.c, ry: o.ry == null ? PI / 2 : o.ry }); };
  const rail = (Pm, x0, x1, yc, z, o = {}) => tiles(M.cut, CUT.rail, Pm, x0, x1, yc, z, o.h || 0.9, 2.4, { c: o.c == null ? 0xf4f1e8 : o.c });
  const railZ = (Pm, x, z0, z1, yc, o = {}) => tilesZ(M.cut, CUT.rail, Pm, x, z0, z1, yc, o.h || 0.9, 2.4, { c: o.c == null ? 0xf4f1e8 : o.c });
  const tri = (Pm, mat, uv, x0, x1, y0, y1, z, c) => { // upright triangle facing local +z; uv = atlas rect or null (metric)
    const g = new THREE.BufferGeometry(), s = mat.userData.s || 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z, x1, y0, z, (x0 + x1) / 2, y1, z], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ? [uv[0], uv[1], uv[2], uv[1], (uv[0] + uv[2]) / 2, uv[3]] : [x0 / s, y0 / s, x1 / s, y0 / s, (x0 + x1) / 2 / s, y1 / s], 2));
    g.computeVertexNormals(); K.add(g, mat, Pm, c);
  };
  const sheet = (Pm, w, d, x, y, z, c, tilt = 0.03) => K.add(B.roofUV(new THREE.BoxGeometry(w, 0.06, d), M.corr), M.corr, M4(x, y, z, 0, Pm, tilt), c);
  // world-space run between two at() points, split into panels
  const run = (p, q, step, fn, solid = true) => {
    const Lr = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(Lr / step)), ry = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fn(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Lr / n, ry, i); }
    if (solid) col((p.x + q.x) / 2, (p.z + q.z) / 2, 0.3, Lr, ry); return { ry, Lr, n };
  };
  const post = (p, h, c, w = 0.3, ry = 0) => { K.wall(M.plaster, w, h, w, p.x, 0, p.z, { ry, c, g: 0.2 }); K.box(M.plaster, w + 0.08, 0.06, w + 0.08, p.x, h, p.z, { ry, c }); };
  const lightSpot = (p, y, c, i, d, pool) => { W.spots.push({ x: p.x, y, z: p.z, c, i, d }); P.pool(p.x, p.z, pool || d * 0.42, c, 0.6); };
  const filler = (st, d, side, w, dp, o = {}) => { const a = at(st, d, side); if (!W.free({ x: a.x, z: a.z, hw: w / 2, hd: dp / 2, ry: a.face }, 0.4, 0.4)) return null; K.setFar(true); const h = B.filler(a.x, a.z, a.face + (o.turn || 0), w, dp, Object.assign({ far: true }, o)); K.setFar(false); return h; };
  const H = { W, K, M, CUT, FA, B, P, R, rnd, col, MA, MAL, A, at, L, roadRy, zoneL, colL, slab, tiles, tilesZ, rail, railZ, tri, sheet, run, post, lightSpot, filler, V, PI };
  const N = -1;

  /* =====================================================================
     NORTH SIDE, east to west
     ===================================================================== */
  // ---------- glass & aluminium shop: open front, orange awning, tall grey gable ----------
  {
    const a = at(-73.75, 17.6, N), Pm = a.Pm, w = 12.5, dep = 16, hz = 8, CRM = 0xe9d6c6, ORG = 0xd4573a;
    slab(a, M.conc, -w / 2 - 0.8, hz - 0.2, w / 2 + 0.8, 11.55, 0xcfc9bb, 0.105); slab(a, M.conc, -w / 2, -hz, w / 2, hz, 0xb9b3a6, 0.06);
    for (const s of [-1, 1]) K.wall(M.plaster, 0.22, 6.0, dep, s * (w / 2 - 0.11), 0, 0, { P: Pm, c: CRM });
    K.wall(M.plaster, w, 6.0, 0.22, 0, 0, -hz + 0.11, { P: Pm, c: CRM });
    K.box(M.paint, w - 0.4, 3.0, 0.1, 0, 0.06, 3.2, { P: Pm, c: 0x35302c });
    K.box(M.paint, w, 3.1, 0.16, 0, 2.9, hz - 0.08, { P: Pm, c: 0x2b2624 });
    for (const sx of [-w / 2 + 0.1, -2.1, 2.1, w / 2 - 0.1]) K.box(M.metal, 0.12, 2.9, 0.12, sx, 0, hz - 0.08, { P: Pm, c: 0x6e6e70 });
    B.gable(M4(0, 6.0, 0, 0, Pm), w, dep, 3.8, 0.45, M.corr, 0xbfc2c4, M.plaster, CRM);
    B.awning(M4(0, 4.4, hz, 0, Pm), w + 0.6, 3.1, 0.95, M.corr, ORG, { posts: 3, postH: 4.4, pc: 0x77777a });
    K.box(M.corr, 0.05, 2.6, 3.0, -w / 2 - 0.25, 1.0, hz + 1.55, { P: Pm, c: ORG, sw: true });
    for (const y of [5.0, 5.5]) K.box(M.metal, w, 0.04, 0.04, 0, y, hz + 0.25, { P: Pm, c: 0x8a8c8e });
    for (let i = 0; i <= 5; i++) K.box(M.metal, 0.04, 1.05, 0.04, -w / 2 + i * w / 5, 4.48, hz + 0.25, { P: Pm, c: 0x8a8c8e });
    K.quad(MA, 7.9, 1.14, 0, 3.4, hz + 0.02, { P: Pm, uv: A.glass });
    for (const sx of [-1.9, 1.9]) { K.sph(M.paint, 0.24, sx, 2.72, hz + 1.3, { P: Pm, n: 8, m: 6, sc: [1, 1.1, 1], c: 0xd8261e }); K.cyl(M.gold, 0.1, 0.1, 0.06, sx, 2.97, hz + 1.3, { P: Pm, n: 6 }); K.cyl(M.gold, 0.035, 0.035, 0.32, sx, 2.14, hz + 1.3, { P: Pm, n: 5 }); }
    // stock: stacks of white board, a brown one, blue-wrapped rolls
    K.nc(() => {
      K.box(M.paint, 2.6, 2.0, 0.5, -3.3, 0.12, hz + 0.75, { P: Pm, c: 0xf4f4f0, rx: -0.1 }); K.box(M.paint, 2.5, 1.15, 1.25, -4.7, 0.12, hz + 2.0, { P: Pm, c: 0xeeeeea });
      K.box(M.paint, 2.3, 2.3, 0.45, 2.9, 0.12, hz + 0.7, { P: Pm, c: 0xf2f2ee, rx: -0.08 }); K.box(M.teak, 2.3, 2.1, 0.4, 0.2, 0.12, hz + 0.5, { P: Pm, c: 0xb89a78, rx: -0.07 });
      for (const sx of [-5.6, -5.0]) K.cyl(M.paint, 0.3, 0.3, 1.5, sx, 1.3, hz + 2.0, { P: Pm, n: 8, c: 0x3a5a9a }); K.cyl(M.paint, 0.3, 0.3, 1.4, 5.3, 0.12, hz + 0.9, { P: Pm, n: 8, c: 0x3a5a9a });
    });
    { const p = L(a, 1.4, hz + 2.6); P.car(p.x, p.z, roadRy, 'pickup', 0xb9b2a4); }
    for (const sx of [-3, 3]) P.lampBox('white', 1.2, 0.05, 0.14, sx, 2.85, hz + 0.4, { P: Pm });
    lightSpot(L(a, 0, hz + 2), 3, 0xfff0d8, 14, 14);
    colL(a, 0, 0, w, dep); zoneL(a, 0, 2.2, w + 2, dep + 5);
  }
  // ---------- motorbike shed + the cream building behind it ----------
  {
    const a = at(-86.75, 11.6, N), Pm = a.Pm, w = 12.3, dep = 9, hz = 4.5;
    slab(a, M.conc, -w / 2, -hz, w / 2, hz + 1.1, 0xc4beb0, 0.105);
    for (const z of [hz - 0.15, 0, -hz + 0.3]) for (let i = 0; i < 4; i++) K.box(M.teak, 0.14, 3.0, 0.14, -w / 2 + 0.2 + i * (w - 0.4) / 3, 0, z, { P: Pm, c: 0x7a6a58 });
    B.gable(M4(0, 3.0, 0, 0, Pm), w, dep, 1.5, 0.55, M.corr, 0xdedfdc, M.corr, 0xe6e6e2);
    K.wall(M.plaster, w, 3.0, 0.16, 0, 0, -hz + 0.08, { P: Pm, c: 0xeadfc8 }); K.box(M.paint, w - 0.2, 1.1, 0.04, 0, 0, -hz + 0.2, { P: Pm, c: 0xd9b24a });
    for (let i = 0; i < 6; i++) { const p = L(a, -5.0 + i * 1.95 + rnd(-0.1, 0.1), hz - 1.5); P.scooter(p.x, p.z, a.face + PI + rnd(-0.25, 0.25)); }
    colL(a, 0, -hz + 0.1, w, 0.3); zoneL(a, 0, 0.5, w, dep + 2);
    P.lampBox('white', 1.2, 0.05, 0.14, 0, 2.9, 1, { P: Pm }); lightSpot(L(a, 0, 2), 2.7, 0xf2f6ff, 10, 12);
    const b = at(-87, 27, N); K.setFar(true); B.house({ x: b.x, z: b.z, ry: b.face, w: 14, d: 11, fl: 2, c: 0xeadfc8, roof: { k: 'gable', m: 'corr', c: 0x93a0ac, h: 1.8 }, far: true }); K.setFar(false);
  }
  // ---------- red three-storey shophouse ----------
  {
    const a = at(-100, 17.2, N), Pm = a.Pm, w = 10, dep = 18, hz = 9, RED = 0xdc3838;
    K.wall(M.plaster, w, 4.0, dep, 0, 0, 0, { P: Pm, c: 0xece6dc }); K.box(M.plaster, w, 6.4, dep, 0, 4.0, 0, { P: Pm, c: 0xf3f0ea, r: 0.06 });
    for (const s of [-1, 1]) K.box(M.brick, 0.05, 10.4, dep - 0.3, s * (w / 2 + 0.01), 0, 0, { P: Pm, c: 0xa07a66, sw: true });
    K.box(M.conc, 6.6, 0.5, 1.5, -1.7, 0, hz + 0.75, { P: Pm, c: 0xf2f0ea }); K.box(M.conc, 6.6, 0.25, 0.6, -1.7, 0, hz + 1.8, { P: Pm, c: 0xf2f0ea });
    K.box(M.conc, 3.4, 0.5, 2.1, 3.3, 0, hz + 1.05, { P: Pm, c: 0xeadcd6 }); K.flat(MA, 1.6, hz, 5.0, hz + 2.1, 0.51, { P: Pm, uv: A.checker });
    for (const x of [-4.78, 0, 4.78]) K.box(M.paint, 0.44, 3.5, 0.44, x, 0.5, hz + 0.05, { P: Pm, c: RED, r: 0.04 });
    K.box(M.paint, w + 0.1, 0.55, 0.5, 0, 3.45, hz + 0.05, { P: Pm, c: RED });
    for (const x of [-2.39, 2.39]) K.quad(M.fac, 4.2, 2.9, x, 1.97, hz + 0.03, { P: Pm, uv: FA.roller, c: 0xffe0da });
    B.awning(M4(0, 3.95, hz + 0.25, 0, Pm), w + 0.8, 1.9, 0.4, M.corr, 0xc9cbcd);
    K.box(M.conc, w, 0.14, 1.15, 0, 4.0, hz + 0.57, { P: Pm, c: 0xe8e4da }); rail(Pm, -w / 2, w / 2, 4.62, hz + 1.1);
    B.row(Pm, w - 1, hz, 4.0, ['glass', 'glass', 'glassLit', 'glass'], 3.2, { trim: 0x5c9a6c });
    K.box(M.paint, w, 0.95, 1.25, 0, 7.05, hz + 0.62, { P: Pm, c: 0xf2a22e, r: 0.05 }); rail(Pm, -w / 2, w / 2, 8.3, hz + 1.2, { h: 0.6 });
    B.row(Pm, w - 1, hz, 7.2, ['glass', 'glassLit', 'glass', 'glass'], 3.2, { trim: 0x5c9a6c });
    for (const s of [-1, 1]) K.box(M.paint, 0.34, 6.4, 1.3, s * (w / 2 - 0.17), 4.0, hz + 0.65, { P: Pm, c: RED });
    K.box(M.paint, w + 0.1, 0.75, 1.35, 0, 9.65, hz + 0.65, { P: Pm, c: RED });
    for (const sx of [-4.6, 4.6]) for (const sz of [-8.4, 0, 8.6]) K.box(M.metal, 0.08, 1.9, 0.08, sx, 10.4, sz, { P: Pm, c: 0x8a8c8e });
    sheet(Pm, w + 1.4, dep + 2.2, 0, 12.3, 0.6, 0xc4c7ca, 0.035);
    // steel stair up the east flank
    K.nc(() => { for (let i = 0; i < 9; i++) K.box(M.metal, 0.9, 0.05, 0.28, w / 2 + 0.5, 0.4 + i * 0.4, hz - 0.4 - i * 0.42, { P: Pm, c: 0x6e6e70 }); K.box(M.metal, 0.05, 0.05, 5.4, w / 2 + 0.95, 2.9, hz - 2.2, { P: Pm, rx: 0.76, c: 0x6e6e70 }); });
    // yellow billboard on posts at the east corner
    { const bb = at(-94.1, 6.9, N), Pb = M4(bb.x, 0, bb.z, bb.face + 0.45); for (const sx of [-0.9, 0.9]) K.box(M.metal, 0.07, 3.4, 0.07, sx, 0, 0, { P: Pb, c: 0x8a8478 }); K.box(M.paint, 1.9, 2.3, 0.05, 0, 1.1, 0, { P: Pb, c: 0x9a9488 }); K.quad(MA, 1.8, 2.2, 0, 2.25, 0.03, { P: Pb, uv: A.bill }); col(bb.x, bb.z, 1.9, 0.3, bb.face + 0.45); }
    { const c = W.mw(-99.5, -3.1); P.car(c.x, c.z, roadRy, 'sedan', 0x4a4c54); }
    colL(a, 0, 0, w, dep); colL(a, -1.7, hz + 0.9, 6.6, 1.8); colL(a, 3.3, hz + 1.05, 3.4, 2.1); zoneL(a, 0, 1.5, w + 1.5, dep + 4);
    lightSpot(L(a, 0, hz + 3), 3, 0xffe0b0, 12, 14);
  }
  // ---------- open hall on orange steel posts, roller bay at the lane end ----------
  {
    const a = at(-110.25, 17, N), Pm = a.Pm, w = 10.5, dep = 20, hz = 10, OR = 0xd9562e;
    slab(a, M.conc, -w / 2, -hz, w / 2, hz + 1.0, 0xc9c3b5, 0.105);
    for (const z of [hz - 0.12, 3.3, -3.3, -hz + 0.3]) for (let i = 0; i < 4; i++) K.box(M.paint, 0.2, 5.0, 0.2, -w / 2 + 0.12 + i * (w - 0.24) / 3, 0, z, { P: Pm, c: OR });
    sheet(Pm, w + 0.8, dep + 0.8, 0, 5.4, 0, 0xcfd2d4);
    K.box(M.corr, w + 0.3, 0.95, 0.07, 0, 4.4, hz + 0.02, { P: Pm, c: 0xbdbfc1 }); for (const s of [-1, 1]) K.box(M.corr, 0.07, 0.95, dep + 0.2, s * (w / 2 + 0.1), 4.4, 0, { P: Pm, c: 0xbdbfc1, sw: true });
    K.wall(M.plaster, w, 5, 0.2, 0, 0, -hz + 0.1, { P: Pm, c: 0xdcd6c8 }); K.wall(M.plaster, 0.2, 5, dep, w / 2 - 0.1, 0, 0, { P: Pm, c: 0xdcd6c8 });
    K.box(M.paint, 3.5, 3.4, 0.1, -w / 2 + 1.87, 0, hz - 0.06, { P: Pm, c: 0xd8d2c4 }); K.quad(M.fac, 3.2, 3.3, -w / 2 + 1.87, 1.7, hz, { P: Pm, uv: FA.roller, c: 0xece4d4 }); K.box(M.corr, 3.5, 1.05, 0.06, -w / 2 + 1.87, 3.35, hz, { P: Pm, c: 0xc6c8ca });
    K.wall(M.plaster, 0.2, 0.9, dep, -w / 2 + 0.02, 0, 0, { P: Pm, c: 0xd8553a, g: 0.3 }); railZ(Pm, -w / 2 + 0.02, -hz, hz, 1.45, { h: 1.1 });
    { const p = L(a, 2.4, 1.5); P.car(p.x, p.z, a.face + PI, 'pickup', 0x3a3c40); }
    for (const z of [5, -4]) P.lampBox('white', 1.3, 0.05, 0.16, 0, 4.9, z, { P: Pm });
    lightSpot(L(a, 0, 6), 4.2, 0xf2f6ff, 16, 18);
    colL(a, 0, -hz + 0.1, w, 0.3); colL(a, w / 2 - 0.1, 0, 0.3, dep); colL(a, -w / 2, 0, 0.3, dep); colL(a, -w / 2 + 1.87, hz, 3.5, 0.3); zoneL(a, 0, 0.5, w + 0.5, dep + 2);
  }
  // ---------- the soi north, between the hall and the wat ----------
  {
    const s = at(-117.6, 0, N); slab(s, M.conc, -1.9, -46, 1.9, -4.3, 0xbdb7a9, 0.105); zoneL(s, 0, -26, 3.8, 42);
    filler(-117.6, 53, N, 10, 8, { kind: 'conc' }); filler(-108, 36, N, 9, 9, { kind: 'bung' }); filler(-98, 42, N, 10, 9); filler(-74, 39, N, 11, 9, { kind: 'conc' }); filler(-62, 44, N, 9, 9);
  }

  /* ---------- Wat Mongkhon ---------- */
  {
    const D0 = 7.6, wf = at(-152, D0, N);
    slab(wf, M.conc, -34.5, -40, 32.2, 0.1, 0xd8ceb6, 0.02); zoneL(wf, -1.2, -20, 67, 41);
    // wide brick-red footpath in front of the wall
    W.ribbon(M.pave, MW, W.mw(-186.5).s, W.mw(-119.6).s, -(D0 - 0.12), -5.95, 0.097, { metric: 3.3, v: 3.3, step: 2, c: 0xf2c2b2 });
    const wall = (p, q) => {
      const r = run(p, q, 2.4, (x, z, l, ry, i) => {
        K.box(M.plaster, 0.26, 0.2, l, x, 0, z, { ry, c: 0xf4f0e6 }); K.box(M.brick, 0.16, 0.72, l, x, 0.2, z, { ry, c: 0xe0a888 }); K.box(M.plaster, 0.22, 0.1, l, x, 0.92, z, { ry, c: 0xf6f2e8 });
        if (i % 3 === 1) K.box(M.paint, 0.2, 0.14, 0.5, x, 0.5, z, { ry, c: 0x2a4f9a });
      });
      for (let i = 0; i <= r.n; i++) { const t = i / r.n, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t; K.wall(M.plaster, 0.3, 1.25, 0.3, x, 0, z, { ry: r.ry, c: 0xf8f5ec, g: 0.25 }); K.sph(M.plaster, 0.13, x, 1.38, z, { n: 6, m: 5, sc: [1, 1.5, 1], c: 0xf8f5ec }); }
    };
    wall(at(-119.9, D0, N), at(-141.4, D0, N)); wall(at(-147.6, D0, N), at(-186.5, D0, N));
    wall(at(-119.9, D0, N), at(-119.9, 44, N)); wall(at(-186.5, D0, N), at(-186.5, 30, N));
    // gate: four white columns, red tiled gable to the road, gilded pediment
    {
      const g = at(-144.5, 9.4, N), Pm = g.Pm, RD = 0xc8362a, TL = 0xd4664c, GB = 0xe8b030;
      for (const sx of [-2.5, 2.5]) { for (const sz of [-1.3, 1.3]) { K.wall(M.plaster, 0.5, 4.3, 0.5, sx, 0, sz, { P: Pm, c: 0xf8f5ec, g: 0.2 }); K.box(M.paint, 0.6, 0.45, 0.6, sx, 0, sz, { P: Pm, c: RD }); K.box(M.gold, 0.6, 0.3, 0.6, sx, 4.0, sz, { P: Pm }); } colL(g, sx, 0, 0.6, 3.2); }
      K.box(M.paint, 5.9, 0.45, 3.5, 0, 4.3, 0, { P: Pm, c: RD }); K.box(M.gold, 6.0, 0.12, 3.6, 0, 4.75, 0, { P: Pm });
      B.gable(M4(0, 4.87, 0, PI / 2, Pm), 3.6, 6.3, 2.2, 0.55, M.tile, TL, M.gold, 0xffffff, { ovx: 0.3, barge: GB, bargeW: 0.26, ridge: GB });
      K.box(M.paint, 3.0, 1.5, 2.2, 0, 5.2, 0, { P: Pm, c: RD });
      B.gable(M4(0, 6.35, 0, PI / 2, Pm), 2.6, 4.0, 1.7, 0.45, M.tile, TL, M.gold, 0xffffff, { ovx: 0.3, barge: GB, bargeW: 0.24, ridge: GB });
      for (const e of [1, -1]) { tri(M4(0, 0, 0, e > 0 ? 0 : PI, Pm), MA, A.pedi, -2.9, 2.9, 4.9, 6.95, 1.83); tri(M4(0, 0, 0, e > 0 ? 0 : PI, Pm), MA, A.pedi, -1.8, 1.8, 6.4, 7.95, 1.33); K.cone(M.gold, 0.11, 1.2, 0, 7.95, e * 1.7, { P: Pm, n: 5, rx: e * 0.55 }); for (const s of [-1, 1]) K.cone(M.gold, 0.09, 0.8, s * 3.5, 4.7, e * 2.0, { P: Pm, n: 5, rz: -s * 0.9 }); }
      K.quad(MA, 1.9, 0.5, 0, 4.52, 1.77, { P: Pm, uv: A.watg });
      for (const sx of [-1.5, 1.5]) { K.box(M.plaster, 0.6, 0.5, 0.6, sx, 0, -2.8, { P: Pm, c: 0xf4f0e6 }); K.cyl(M.paint, 0.15, 0.22, 0.9, sx, 0.5, -2.8, { P: Pm, n: 7, c: 0xd88a8a }); K.sph(M.paint, 0.16, sx, 1.5, -2.8, { P: Pm, n: 7, m: 5, c: 0xe8a8a0 }); }
      slab(g, M.conc, -2.7, 1.2, 2.7, 5.2, 0xcfc8b8, 0.105);
      for (const sx of [-3.1, 3.1]) { const p = L(g, sx, 1.8); K.wall(M.plaster, 0.45, 1.7, 0.45, p.x, 0, p.z, { ry: g.face, c: 0xf8f5ec, g: 0.2 }); K.sph(M.plaster, 0.2, p.x, 1.9, p.z, { n: 6, m: 5, sc: [1, 1.5, 1], c: 0xf8f5ec }); }
      for (const sx of [-2.5, 2.5]) { P.lampBall('warm', 0.13, sx, 3.6, 1.65, { P: Pm }); const p = L(g, sx, 1.65); P.halo(p.x, 3.6, p.z, 0.6, 0xffc080, 0.9); }
      lightSpot(L(g, 0, 2.5), 3.4, 0xffb870, 20, 18);
      const sg = at(-140.3, 7.0, N); for (const sx of [-0.85, 0.85]) K.cyl(M.metal, 0.035, 0.035, 2.3, sx, 0, 0, { P: sg.Pm, n: 6, c: 0xa0a4a6 }); for (const s of [1, -1]) K.quad(MA, 1.6, 0.6, 0, 1.95, s * 0.02, { P: sg.Pm, uv: A.wat, ry: s < 0 ? PI : 0 });
    }
    // bell tower: white base with a balustraded gallery, red posts, three diminishing tiled roofs
    {
      const t = at(-126.6, 13.6, N), Pm = t.Pm, RD = 0xb8281e, TL = 0xd4664c;
      K.wall(M.plaster, 4.4, 2.7, 4.4, 0, 0, 0, { P: Pm, c: 0xf6f1e4, g: 0.2 }); K.box(M.gold, 4.5, 0.12, 4.5, 0, 2.58, 0, { P: Pm }); K.box(M.plaster, 5.2, 0.16, 5.2, 0, 2.7, 0, { P: Pm, c: 0xf6f1e4 });
      for (const fr of [0, PI / 2, PI, -PI / 2]) { const Pf = M4(0, 0, 0, fr, Pm); B.opening(Pf, 'watWin', 0, 0.1, 2.2, 3, 3, { ww: 1.0, wh: 1.6, trim: 0xc99a2e }); rail(Pf, -2.6, 2.6, 3.28, 2.56, { h: 0.85 }); }
      for (const sx of [-1.55, 1.55]) for (const sz of [-1.55, 1.55]) K.box(M.paint, 0.3, 2.9, 0.3, sx, 2.86, sz, { P: Pm, c: RD });
      K.sph(M.gold, 0.5, 0, 4.55, 0, { P: Pm, n: 8, m: 6, sc: [1, 1.2, 1] });
      let y = 5.76;
      for (const [s, hh] of [[3.7, 1.2], [2.3, 1.05], [1.2, 0.9]]) {
        K.box(M.paint, s, 0.4, s, 0, y, 0, { P: Pm, c: s > 3 ? RD : 0xe8b030 }); B.hip(M4(0, y + 0.4, 0, 0, Pm), s, s, hh, 0.7 * s / 3.7 + 0.2, M.tile, TL);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.cone(M.gold, 0.06, 0.55, sx * (s / 2 + 0.55), y + 0.1, sz * (s / 2 + 0.55), { P: Pm, n: 4, rz: -sx * 0.7, rx: sz * 0.7 });
        y += 0.4 + hh * 0.72;
      }
      K.cone(M.gold, 0.15, 2.1, 0, y + 0.15, 0, { P: Pm, n: 6 });
      colL(t, 0, 0, 5.2, 5.2);
      const o = at(-123.2, 21.5, N); B.house({ x: o.x, z: o.z, ry: o.face, w: 4.6, d: 3.6, fl: 1, gh: 2.8, c: 0xecc85a, roof: { k: 'gable', m: 'tile', c: 0x9a6a4a, h: 1.1, ov: 0.5 }, front: { g: ['door', 'glass'] }, lit: 0 });
      K.quad(MA, 1.5, 0.5, 0.9, 2.45, 1.84, { P: o.Pm, uv: A.watd });
      const s2 = at(-125.5, 28.5, N); B.house({ x: s2.x, z: s2.z, ry: s2.face, w: 9, d: 11, fl: 1, gh: 3.4, c: 0xf2ead8, roof: { k: 'hip', m: 'tile', c: 0xe0a090, h: 1.9 }, far: true });
    }
    // viharn deep in the grounds, long white building with the red tiled roof along the road
    { const v = at(-167, 33, N); B.viharn(v.x, v.z, 9, 20, 4.6, roadRy); }
    {
      const b = at(-177.5, 13.0, N);
      const h = B.house({ x: b.x, z: b.z, ry: b.face, w: 14, d: 7.4, fl: 1, gh: 3.3, c: 0xf6f2e8, hood: true, roof: { k: 'hip', m: 'tile', c: 0xd2604a, h: 1.9, ov: 0.7 }, front: { g: ['glass', 'door', 'glass', 'glass', 'door', 'glass'] }, lit: 0.2 });
      tiles(M.fac, FA.vent, h.Pm, -6.6, 6.6, 2.85, 3.73, 0.55, 1.2);
    }
    // trees, palms and planting
    for (const [st, d, s, k] of [[-136.3, 11.6, 1.7, 'rain'], [-153, 13.5, 1.8, 'rain'], [-157.5, 20, 1.9, 'rain'], [-163.5, 12.5, 1.55, 'mango'], [-150, 25, 1.6, 'rain'], [-134, 31, 1.5, 'mango'], [-140.5, 22, 1.3, 'mango'], [-168.5, 11.5, 1.5, 'rain']]) { const p = at(st, d, N); P.tree(p.x, p.z, s, { kind: k }); }
    for (const [st, d, hh] of [[-160.3, 9.6, 8], [-141, 14, 7], [-146.5, 30, 9]]) { const p = at(st, d, N); P.palm(p.x, p.z, hh); }
    { const p0 = at(-141.2, 8.6, N), p1 = at(-134, 8.6, N); P.potRow(p0.x, p0.z, p1.x, p1.z, 5, 1.2); const c = at(-138.5, 14.5, N); P.car(c.x, c.z, roadRy, 'pickup', 0xf2f2f0); }
    for (const [st, d] of [[-131, 24], [-155, 30]]) { const p = at(st, d, N); K.cyl(M.paint, 0.05, 0.07, 3.2, p.x, 0, p.z, { n: 6, c: 0x7a1f1a }); P.lampBall('warm', 0.17, p.x, 3.3, p.z); P.halo(p.x, 3.3, p.z, 0.6, 0xffc080, 0.8); P.pool(p.x, p.z, 4.5, 0xffb060, 0.5); }
  }
  // ---------- twin-gable food shop, lattice wall, the long timber building behind ----------
  {
    const a = at(-188.2, 10.1, N), Pm = a.Pm, w = 5.6, dep = 7, hz = 3.5, OB = 0xd98a52;
    slab(a, M.conc, -w / 2 - 0.3, -hz, w / 2 + 3.2, hz + 0.6, 0xc4beb0, 0.105);
    K.wall(M.plaster, w, 2.8, 0.16, 0, 0, -hz + 0.08, { P: Pm, c: OB }); for (const s of [-1, 1]) K.wall(M.plaster, 0.16, 2.8, dep * 0.55, s * w / 2, 0, -hz + dep * 0.275, { P: Pm, c: OB });
    for (const sx of [-2.7, 0, 2.7]) K.box(M.teak, 0.16, 2.6, 0.16, sx, 0, hz - 0.1, { P: Pm, c: 0x6a4630 });
    for (const sx of [-1.95, 1.95]) K.wall(M.plaster, 1.35, 0.9, 0.14, sx, 0, hz - 0.1, { P: Pm, c: OB });
    B.gable(M4(0, 2.9, -0.9, 0, Pm), w + 0.4, dep - 1.8, 1.5, 0.4, M.corr, 0xc0483a, M.teak, 0x8a5a36);
    for (const sx of [-1.42, 1.42]) B.gable(M4(sx, 2.65, hz - 1.3, PI / 2, Pm), 2.8, 2.84, 1.05, 0.25, M.corr, 0xb8683e, M.teak, 0x9a6a40, { barge: 0x6a4630, bargeW: 0.18 });
    K.quad(M.fabric, 0.9, 2.0, -w / 2 - 0.05, 1.3, hz - 0.3, { P: Pm, c: 0x3f9a5a });
    K.nc(() => { const p = L(a, 0.8, 0.8); P.table(p.x, p.z, a.face, 1.2, 0.7); for (const k of [-0.5, 0.5]) { const q = L(a, 0.8 + k, 1.5); P.stool(q.x, q.z); } const b = L(a, -3.6, 1.6); P.barrel(b.x, b.z, 0x2a62b8); P.barrel(b.x + 0.6, b.z + 0.3, 0x2a62b8); });
    { const p = L(a, 1.6, hz + 1.0); P.scooter(p.x, p.z, a.face + 0.5); }
    P.lampBall('warm', 0.08, 0, 2.4, 1.5, { P: Pm }); lightSpot(L(a, 0, 2), 2.3, 0xffc27a, 12, 12);
    colL(a, 0, -hz + 0.1, w, 0.3); for (const sx of [-1.95, 1.95]) colL(a, sx, hz - 0.1, 1.35, 0.3); zoneL(a, 0, 0, w + 1, dep + 2);
    // white pierced-block wall to the west, returning north along the yard
    const lat = (p, q) => { const r = run(p, q, 1.6, (x, z, l, ry) => { K.box(M.plaster, 0.2, 0.25, l, x, 0, z, { ry, c: 0xe8e4da }); K.quad(MA, l, 1.3, x, 0.9, z, { ry: ry + PI / 2, uv: A.lattice }); K.box(M.plaster, 0.2, 0.08, l, x, 1.55, z, { ry, c: 0xf0ede4 }); }); post(p, 1.75, 0xf0ede4, 0.3, r.ry); post(q, 1.75, 0xf0ede4, 0.3, r.ry); };
    lat(at(-191.3, 6.6, N), at(-193.9, 6.6, N)); lat(at(-191.3, 6.6, N), at(-191.3, 13.5, N));
    const tb = at(-190.5, 25, N); K.setFar(true); B.house({ x: tb.x, z: tb.z, ry: tb.face, w: 6.5, d: 18, fl: 1, gh: 3.0, wall: 'teak', c: 0x8a5a38, roof: { k: 'gableF', m: 'corr', c: 0x6a4a3a, h: 1.6 }, far: true }); K.setFar(false);
  }

  /* ===================================================================== */
  const south = buildSouth(H);

  /* ---------------- poles, lamps and wires ---------------- */
  {
    const pole = (st, side, o = {}) => { const a = W.mw(st, side * 4.85); return P.pole(a.x, a.z, a.ry, Object.assign({ h: 9 }, o)); };
    const first = W.mw(-68, -4.85), north = [{ x: first.x, z: first.z, ry: first.ry, h: 9 }];
    for (const [st, lamp] of [[-82, 1], [-96.6, 0], [-112.2, 1], [-125, 0], [-137.6, 0], [-151, 1], [-164, 0], [-178, 1], [-190.6, 0]]) north.push(pole(st, -1, lamp ? { lamp: -1 } : {}));
    const sth = []; for (const [st, lamp] of [[-88.6, 1], [-107.4, 0], [-127.6, 0], [-150.8, 0], [-165.8, 0], [-192.4, 1]]) sth.push(pole(st, 1, lamp ? { lamp: 1 } : {}));
    P.stringLine(north, { tele: 3 }); P.stringLine(sth, { tele: 2 });
    for (const [i, j] of [[1, 0], [3, 1], [6, 3], [9, 5]]) { const a = north[i], b = sth[j]; K.cable(M.wire, V(a.x, 6.8, a.z), V(b.x, 6.6, b.z), 0.5, 0.018, 7); K.cable(M.wire, V(a.x, 5.3, a.z), V(b.x, 5.2, b.z), 0.7, 0.026, 7); }
  }
  /* ---------------- background trees ---------------- */
  {
    K.setFar(true);
    for (let i = 0; i < 44; i++) {
      const side = R() < 0.5 ? -1 : 1, st = rnd(-196, -64), d = rnd(26, 62), a = at(st, d, side);
      if (!W.free({ x: a.x, z: a.z, hw: 1.6, hd: 1.6, ry: 0 }, 0.6, 0.6)) continue;
      const k = R(); if (k < 0.22) P.palm(a.x, a.z, rnd(7, 11), { nocol: true }); else if (k < 0.34) P.banana(a.x, a.z, rnd(1, 1.4)); else P.tree(a.x, a.z, rnd(1.1, 1.7), { far: true, nocol: true, kind: R() < 0.3 ? 'rain' : 'mango' });
      W.zones.push({ x: a.x, z: a.z, hw: 1.2, hd: 1.2, ry: 0 });
    }
    K.setFar(false);
  }

  const poi = (name, thai, st, d, side, r) => { const p = at(st, d, side); return { name, thai, x: p.x, z: p.z, r }; };
  return {
    pois: [
      poi('Wat Mongkhon', 'วัดมงคล', -144.5, 9, -1, 13),
      poi('Glass & aluminium shop', 'ร้านกระจก อลูมิเนียม', -73.75, 9, -1, 8),
    ].concat(south.pois),
    bounds: { minX: -202, maxX: -60, minZ: -462, maxZ: -352 },
  };
}
