// Route 3, segment F: the lane (IL) from segment E's cross road east to x -100 — Wat Suan Hom and its boat shed,
// the shops opposite, the bend with the north lane, then the narrow lane of houses towards Inlamai.
// Surveyed from Street View (2024-25) + satellite z21: see nan/survey/route3/segF.md.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeTex } from './segF_tex.js';
import { buildWat } from './segF_wat.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(W) {
  const { K, M, CUT, FA, B, P, col, rnd, pick, R } = W;
  const IL = W.roads.IL, T = makeTex(W), { FM, FL, U } = T;

  /* ---------- frames ---------- */
  const XZ = (x, z) => ({ x, z });
  const frame = (x, z, ry) => ({ x, z, face: ry, Pm: M4(x, 0, z, ry) });
  const L = (a, lx, lz, y = 0) => V(lx, y, lz).applyMatrix4(a.Pm);
  const ilS = (x) => { let lo = 0, hi = IL.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (IL.at(m).x < x) lo = m; else hi = m; } return lo; };
  // road frame: x on the centreline, dist from it, side -1 = north, +1 = south. Local +z faces the road, +x = viewer's right.
  const fr = (x, dist, side) => { const a = IL.at(ilS(x), side * dist); a.face = Math.atan2(-side * a.nx, -side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  const N = (x, d) => IL.at(ilS(x), -d), S = (x, d) => IL.at(ilS(x), d);
  const slab = (a, mat, w, d, lx, lz, c, y = 0.02) => K.nc(() => K.box(mat, w, 0.03, d, lx, y, lz, { P: a.Pm, c }));
  const poly = (mat, pts, y, c) => {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * -q.z - q.x * -p.z; } if (ar < 0) pts = pts.slice().reverse();
    const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
    const sc = mat.userData.s || 1, pp = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / sc, pp.getZ(i) / sc); g.translate(0, y, 0); K.nc(() => K.add(g, mat, null, c));
  };
  const run = (p, q, step, fn, solid = true) => {
    const Lr = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(Lr / step)), ry = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fn(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Lr / n, ry); }
    if (solid) col((p.x + q.x) / 2, (p.z + q.z) / 2, 0.3, Lr, ry); return { ry, Lr };
  };
  const post = (p, h, c, w = 0.3) => { K.wall(M.plaster, w, h, w, p.x, 0, p.z, { c, g: 0.2 }); K.box(M.plaster, w + 0.08, 0.06, w + 0.08, p.x, h, p.z, { c }); };
  const blockWall = (p, q, h, c, mat = M.plaster) => run(p, q, 100, (x, z, len, ry) => K.wall(mat, 0.18, h, len, x, 0, z, { ry, c, g: 0.45 }));
  const panel = (p, q, cell, h, tw, o = {}) => run(p, q, tw, (x, z, len, ry) => K.quad(o.mat || FM, len, h, x, (o.y0 || 0) + h / 2, z, { ry: ry - PI / 2, uv: U[cell], c: o.c }), o.solid !== false);
  const chain = (p, q, h, c, cell = 'chain', solid = true) => run(p, q, cell === 'chain' ? 1.7 : 2.2, (x, z, len, ry) => K.quad(M.cut, len, h, x, h / 2, z, { ry: ry - PI / 2, uv: CUT[cell], c }), solid);
  const posts = (p, q, step, h, c, w = 0.16) => { const n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / step)); for (let i = 0; i <= n; i++) post(XZ(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n), h, c, w); };
  const sheet = (Pm, w, d, x, y, z, c, rx = 0, rz = 0, mat = M.corr) => K.add(B.roofUV(new THREE.BoxGeometry(w, 0.05, d), mat), mat, M4(x, y, z, 0, Pm, rx, rz), c);
  // free quad from four points (A,B low edge, C,D high edge); atlas rect or 0..1
  const quad3 = (mat, uv, A, Bq, C, D, c) => {
    const g = new THREE.BufferGeometry(), r = uv || [0, 0, 1, 1];
    g.setAttribute('position', new THREE.Float32BufferAttribute([A.x, A.y, A.z, Bq.x, Bq.y, Bq.z, C.x, C.y, C.z, A.x, A.y, A.z, C.x, C.y, C.z, D.x, D.y, D.z], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[1], r[2], r[3], r[0], r[3]], 2));
    g.computeVertexNormals(); const nn = g.attributes.normal; if (nn.getY(0) < 0) for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    K.add(g, mat, null, c);
  };
  // sloping cloth / sheet in a frame: from [y0, lz0] (low, outer) up to [y1, lz1], between lx0 and lx1, n pieces
  const slope = (a, cell, lx0, lx1, lo, hi, c, n = 1, mat = FM) => { for (let i = 0; i < n; i++) { const x0 = lx0 + (lx1 - lx0) * i / n, x1 = lx0 + (lx1 - lx0) * (i + 1) / n; quad3(mat, cell ? U[cell] : null, L(a, x0, lo[1], lo[0]), L(a, x1, lo[1], lo[0]), L(a, x1, hi[1], hi[0]), L(a, x0, hi[1], hi[0]), c); } };
  // atlas-cell covering laid over a gable roof (same arguments as B.gable)
  const cellRoof = (Pm, Ln, Wd, Hh, ov, cell, c, lift = 0.075) => {
    const run2 = Wd / 2 + ov, yE = Hh - run2 * Hh / (Wd / 2) + lift, n = Math.max(1, Math.round((Ln + ov * 2) / 2.1)), x0 = -Ln / 2 - ov, dx = (Ln + ov * 2) / n, pt = (x, y, z) => V(x, y, z).applyMatrix4(Pm);
    for (const s of [1, -1]) for (let i = 0; i < n; i++) quad3(FM, U[cell], pt(x0 + i * dx, yE, s * run2), pt(x0 + (i + 1) * dx, yE, s * run2), pt(x0 + (i + 1) * dx, Hh + lift, 0), pt(x0 + i * dx, Hh + lift, 0), c);
  };
  // atlas boards / windows across one face of a box in frame a (fry 0 front, PI back, PI/2 local +x, -PI/2 local -x)
  const face = (a, fry, off, w, h, y, cell, c, n = 1, mat = FM, lx = 0) => { const Pf = M4(0, 0, 0, fry, a.Pm); for (let i = 0; i < n; i++) K.quad(mat, w / n, h, lx - w / 2 + (i + 0.5) * w / n, y, off, { P: Pf, uv: U[cell], c }); };
  const spot = (p, y, c, i, d, pri) => W.spots.push({ x: p.x, y, z: p.z, c, i, d, pri });
  const hedge = (x, z, w, d, h, c = 0x86b04a, ry = 0) => K.nc(() => K.box(M.leaf, w, h, d, x, 0, z, { c, r: Math.min(0.3, h * 0.3), ry }));
  const H = { frame, L, quad3, panel, post, cellRoof, poly, blockWall, ilS, XZ, sheet };

  W.zone(-246, -905, -94, -775);
  const pois = buildWat(W, T, H);

  /* =====================================================================
     GROUND, SIDE LANES
     ===================================================================== */
  const NLn = W.makeRoad('seg-f-north', 4.5, 0, [[-176.4, -826.6], [-178, -834], [-184, -852], [-190, -869], [-193, -878], [-197, -892]]);
  W.ribbon(M.conc, NLn, 0, NLn.len, -2.25, 2.25, 0.03, { v: 5, step: 3, c: 0xd2cdc2 });
  poly(M.conc, [XZ(-183, -830.6), XZ(-158.7, -826.7), XZ(-158.7, -834.7), XZ(-166.2, -834.7), XZ(-166.6, -847.8), XZ(-174.2, -847.8), XZ(-179.4, -838.5)], 0.026, 0xd6d1c6);
  // verges: dirt strip on both sides where there is no forecourt
  W.ribbon(M.ground, IL, 0, ilS(-97), (s) => IL.hwAt(s), 4.1, 0.012, { v: 6, step: 3, c: 0xbfb49a }); W.ribbon(M.ground, IL, 0, ilS(-97), -4.1, (s) => -IL.hwAt(s), 0.012, { v: 6, step: 3, c: 0xbfb49a });
  // the open dirt ground south of the bend (temple fair ground) with its faded pink court
  poly(M.ground, [XZ(-217, -824.6), XZ(-190, -823.2), XZ(-186.5, -821.6), XZ(-186, -795), XZ(-217, -795)], 0.014, 0xcbb894);
  K.nc(() => K.flat(M.ground, -203, -816, -187.5, -799, 0.02, { c: 0xd8b0a0 }));

  /* =====================================================================
     NORTH SIDE, WEST: bike shop, grocery, shuttered shop, village head's garden
     ===================================================================== */
  { // open steel shed: tyre and bike repair shop
    const a = frame(-243.2, -870.4, 0), w = 11.8, d = 11.6, fz = d / 2, P_ = a.Pm;
    slab(a, M.conc, w + 1.2, d + 3.4, 0, 1.6, 0xbdb7aa);
    K.wall(M.plaster, w, 3.7, 0.2, 0, 0, -fz, { P: P_, c: 0xd9d3c5 }); K.wall(M.plaster, 0.2, 3.5, d * 0.55, -w / 2, 0, -d * 0.22, { P: P_, c: 0xd9d3c5 }); K.wall(M.plaster, 0.2, 3.4, d - 0.5, w / 2, 0, -0.25, { P: P_, c: 0xe6dcc6 });
    for (const sx of [-5.8, -1.95, 1.95, 5.8]) for (const sz of [fz - 0.15, 0]) { K.box(M.metal, 0.09, sz > 0 ? 3.25 : 3.6, 0.09, sx, 0, sz, { P: P_, c: 0x8a8c90 }); if (sz > 0) K.box(M.paint, 0.17, 1.6, 0.17, sx, 0, sz, { P: P_, c: 0xd9a9d2 }); }
    sheet(P_, w + 1.3, d + 1.7, 0, 3.68, 0.25, 0x6f6a62, 0.07); K.nc(() => K.box(M.metal, w + 1.2, 0.12, 0.06, 0, 3.2, fz + 0.9, { P: P_, c: 0x5a5c60 }));
    K.quad(FM, 4.7, 1.55, -2.3, 2.42, fz + 0.06, { P: P_, uv: U.bikeBanner, rz: -0.05 });
    K.box(M.paint, 3.4, 2.2, 0.5, -3.7, 0, -fz + 0.5, { P: P_, c: 0x4a3a6a }); K.quad(FM, 3.3, 2.0, -3.7, 1.15, -fz + 0.77, { P: P_, uv: U.goods });
    for (let i = 0; i < 5; i++) K.nc(() => K.box(M.paint, 0.7, 0.5, 0.6, 5.2, (i % 3) * 0.5, 2.6 + (i > 2 ? 0.8 : 0), { P: P_, c: 0xc8a070 }));
    for (const [lx, lz] of [[-1.6, -1.5], [-0.5, -1.5]]) { K.box(M.paint, 0.9, 0.75, 0.38, lx, 0.1, lz, { P: P_, c: 0xe8e6e0 }); K.quad(M.fac, 0.8, 0.56, lx, 0.5, lz + 0.2, { P: P_, uv: FA.ac }); }
    { const p = L(a, 3.2, -1.2); P.car(p.x, p.z, 0, 'pickup', 0x2a2c30); const s = L(a, 0.4, 1.2); P.scooter(s.x, s.z, 0.4, 0x1c1c20); const s2 = L(a, 1.6, 3.4); P.scooter(s2.x, s2.z, -0.5, 0x2452a0); const t = L(a, -4.6, 2.4); P.tyres(t.x, t.z, 4); P.tyres(t.x + 0.7, t.z - 0.5, 3); }
    col(a.x, a.z - fz, w, 0.3, 0); col(a.x + w / 2, a.z, 0.3, d, 0);
    P.pool(a.x, a.z + 4, 7, 0xe8f0ff, 0.5); spot(L(a, 0, 2), 3.1, 0xeef2ff, 24, 20);
    // chain-link corner with a bush and tyres hung on the pole
    chain(XZ(-249.5, -864.3), XZ(-249.5, -870), 1.5, 0xb8bcc0); chain(XZ(-252.4, -863.6), XZ(-249.5, -864.3), 1.5, 0xb8bcc0, 'chain', false); P.bush(-250.6, -865, 2.4, 1.9, 'bush', 0x8fb85a);
    for (const dy of [0, 0.5]) K.nc(() => K.add(new THREE.TorusGeometry(0.3, 0.09, 5, 10), M.paint, M4(-249.2, 4.6 - dy * 0.2, -862.7 + dy, 0.3), 0x1a1a1a));
  }
  { // cream house, grey fibre-cement gable to the lane, curved silver awning over the little grocery with its pink block wall
    const x = -233.4, z = -871, a = frame(x, z, 0), fz = 4.5;
    B.house({ x, z, ry: 0, w: 7.2, d: 9, fl: 1, gh: 3.0, c: 0xeadfc4, front: { g: [null, 'shopOpen'] }, roof: { k: 'gableF', m: 'corr', c: 0x8a8680, h: 1.7, ov: 0.6, barge: 0xe8dcb8 } });
    slope(a, 'awnSilver', -3.9, 3.8, [2.62, fz + 2.3], [3.05, fz + 0.05], 0xffffff, 4); slope(a, 'awnSilver', -3.9, 3.8, [2.2, fz + 2.75], [2.62, fz + 2.3], 0xe0e4e6, 4);
    for (const lx of [-3.8, 0, 3.7]) K.nc(() => K.box(M.metal, 0.05, 2.6, 0.05, lx, 0, fz + 2.3, { P: a.Pm, c: 0x9a9c9e }));
    K.box(M.paint, 3.5, 2.5, 0.16, 1.95, 0, fz + 1.4, { P: a.Pm, c: 0xe06a94 }); K.quad(FM, 3.5, 2.5, 1.95, 1.25, fz + 1.49, { P: a.Pm, uv: U.pinkBlock }); K.box(M.paint, 0.16, 2.5, 1.5, 3.65, 0, fz + 0.7, { P: a.Pm, c: 0xe06a94 });
    K.quad(FM, 2.4, 2.3, -2.7, 1.45, fz + 1.9, { P: a.Pm, uv: U.floral, ry: 0.4 }); K.quad(FM, 1.6, 0.7, 0.2, 2.25, fz + 2.5, { P: a.Pm, uv: U.floral, c: 0xf0c8d0 });
    K.quad(FM, 2.6, 1.7, -0.6, 1.1, fz + 0.5, { P: a.Pm, uv: U.goods });
    { const t = L(a, -0.4, fz + 2.5); P.table(t.x, t.z, 0, 1.8, 0.6, 0x58b8a8); for (let i = 0; i < 7; i++) K.nc(() => K.cyl(M.paint, 0.05, 0.05, 0.24, t.x - 0.7 + i * 0.22, 0.76, t.z + rnd(-0.12, 0.12), { n: 6, c: pick([0xe8c23a, 0xd8502e, 0xf2ede0, 0xc98a2e]) })); const b = L(a, -3.2, fz + 2.9); P.bin(b.x, b.z, 0, 0x2a4ab0); P.stool(b.x + 0.9, b.z + 0.1, 0xe890a8); K.nc(() => K.box(M.paint, 1.5, 0.45, 0.4, 2.2, 0, fz + 2.3, { P: a.Pm, c: 0xe890a8, r: 0.05 })); }
    slab(a, M.conc, 8, 3.6, 0, fz + 1.5, 0xc9c3b6); P.pool(x, z + 6, 4, 0xffc890, 0.5); spot(L(a, 0, fz + 1.5), 2.4, 0xffd9a8, 16, 14);
  }
  { // cream weatherboard gable shop: teal tarp awning, red folding door, grey roller shutter; two-storey house behind
    const x = -225, z = -869.3, w = 9, d = 8.5, a = frame(x, z, 0), fz = d / 2;
    B.house({ x, z, ry: 0, w, d, fl: 1, gh: 3.3, c: 0xeedfae, c2: 0xf0e2b4, front: { g: [null, null, null] }, roof: { k: 'gableF', m: 'corr', c: 0x7fb08c, h: 2.0, ov: 0.7, barge: 0xf6f4ee } });
    for (let i = 0; i < 3; i++) K.nc(() => K.box(M.paint, w * (0.8 - i * 0.27), 0.08, 0.05, 0, 3.6 + i * 0.52, fz + 0.03, { P: a.Pm, c: 0xf6f4ee }));
    K.quad(M.fac, 2.9, 2.5, -2.9, 1.3, fz + 0.03, { P: a.Pm, uv: FA.foldGate, c: 0xf08878 }); K.quad(M.fac, 2.6, 2.6, 0.15, 1.35, fz + 0.03, { P: a.Pm, uv: FA.shopOpen, c: 0x8a8a8a }); K.quad(M.fac, 2.7, 2.6, 3.0, 1.35, fz + 0.03, { P: a.Pm, uv: FA.roller });
    slope(a, 'tarp', -4.9, 0.9, [2.25, fz + 1.75], [3.3, fz + 0.1], 0x3f9fb8, 2); slope(a, 'tarp', 1.0, 4.9, [2.3, fz + 1.7], [3.3, fz + 0.1], 0x48a8c0, 1);
    K.nc(() => K.box(M.metal, w + 0.8, 0.05, 0.05, 0, 2.27, fz + 1.74, { P: a.Pm, c: 0x8a8c8e })); for (const lx of [-4.8, 4.8]) K.nc(() => K.box(M.metal, 0.05, 2.25, 0.05, lx, 0, fz + 1.74, { P: a.Pm, c: 0x8a8c8e }));
    slab(a, M.conc, w + 1, 3.6, 0, fz + 1.6, 0xcfc9bc); { const b = L(a, -4.9, fz + 2.2); P.bin(b.x, b.z, 0, 0x4a5ab8); }
    B.house({ x: -225.6, z: -879.8, ry: 0, w: 7.5, d: 6.5, fl: 2, c: 0xf0e8d0, roof: { k: 'hip', m: 'tile', c: 0xb8504a, h: 1.4, ov: 0.7 } }); sheet(frame(-225.6, -879.8, 0).Pm, 6.4, 1.4, 0, 5.5, 3.9, 0x4fae7a, 0.32);
  }
  { // village head's place: chain-link fence, notice board, yellow trumpet tree; long timber house with the blue lower roof
    const f = [XZ(-220.3, -863.5), XZ(-213.6, -861.7), XZ(-208.6, -859.3)];
    for (let i = 0; i < 2; i++) { K.nc(() => run(f[i], f[i + 1], 100, (x, z, len, ry) => K.box(M.conc, 0.16, 0.35, len, x, 0, z, { ry, c: 0xc9c3b6 }), false)); chain(f[i], f[i + 1], 1.35, 0xb8bcc0); posts(f[i], f[i + 1], 2.3, 1.45, 0xcfc9bc); }
    const nb = frame(-211.4, -859.7, -0.5); for (const s of [-1, 1]) K.box(M.teak, 0.1, 2.25, 0.1, s * 0.95, 0, 0, { P: nb.Pm, c: 0x6a4030 }); for (const s of [0, PI]) K.quad(FM, 1.9, 0.5, 0, 1.55, 0.03, { P: M4(0, 0, 0, s, nb.Pm), uv: U.village }); B.gable(M4(0, 2.25, 0, 0, nb.Pm), 2.3, 0.9, 0.42, 0.15, M.corr, 0x8a3a34, null); K.nc(() => K.box(M.paint, 0.5, 0.7, 0.03, 0, 0.6, 0, { P: nb.Pm, c: 0xe85a2a }));
    P.tree(-209.4, -862.8, 0.75, { c: 0x8aa550, n: 4 }); for (let i = 0; i < 18; i++) K.nc(() => K.sph(M.paint, rnd(0.2, 0.34), -209.4 + rnd(-1.7, 1.7), rnd(2.4, 4.6), -862.8 + rnd(-1.7, 1.7), { n: 5, m: 4, c: 0xf2c81e }));
    P.cycad(-218.4, -866.2, 1.4); P.cycad(-216.3, -864.8, 1.0); P.palm(-219.6, -867.6, 4.2, { areca: true, nocol: true }); P.potRow(-217.5, -863.6, -214.5, -862.8, 4, 1.1); P.bush(-212, -863.4, 1.6, 1.2, 'fern', 0xa8cc68);
    const hx = -212.6, hz = -876.4, ha = frame(hx, hz, 0);
    B.house({ x: hx, z: hz, ry: 0, w: 13, d: 9, fl: 2, gh: 2.8, fh: 2.8, wall: 'teak', c: 0x7a5a44, trim: 0x5a4030, upWin: ['shutter', 'shutterOpen', 'louvre'], roof: { k: 'gable', m: 'tile', c: 0x9a958c, h: 1.7, ov: 0.9 } });
    sheet(ha.Pm, 12, 3.4, -0.5, 2.6, 6.1, 0x4f86d8, 0.3); for (const lx of [-6.3, -2.2, 1.9, 5.3]) K.nc(() => K.box(M.teak, 0.1, 2.15, 0.1, lx, 0, 7.6, { P: ha.Pm, c: 0x6a4030 }));
    for (let i = 0; i < 7; i++) K.nc(() => K.box(M.teak, 1.1, 0.06, 0.3, 6.0, 0.35 + i * 0.35, 7.3 - i * 0.3, { P: ha.Pm, c: 0x8a6444 }));
    B.house({ x: -204.6, z: -867.8, ry: -0.2, w: 6, d: 8, fl: 1, gh: 3, c: 0xdcd4c4, roof: { k: 'gable', m: 'corr', c: 0x9a958c, h: 1.4, ov: 0.6 } }); sheet(frame(-204.6, -867.8, -0.2).Pm, 5, 1.6, 0, 2.6, 4.7, 0xb8423c, 0.3);
    spot(XZ(-212, -861), 3, 0xffe0b0, 10, 12);
  }

  /* =====================================================================
     THE BEND, EAST SIDE (between the lane and the north lane): timber house, orange shophouse, food shop, red-roofed hall
     ===================================================================== */
  const RI = -1.138; // these face west-south-west
  { // old dark timber house with the rusty lean-to, garden and washing in front
    const a = frame(-195.7, -858.4, RI), w = 6.8, d = 10.5;
    B.house({ x: a.x, z: a.z, ry: RI, w, d, fl: 1, gh: 3.4, wall: 'teak', c: 0x5e4a3a, trim: 0x4a3828, front: { g: ['shutter', 'door', 'glass'] }, roof: { k: 'gableF', m: 'corr', c: 0x8f8a82, h: 1.6, ov: 0.7, barge: 0xd8d0c0 } });
    sheet(a.Pm, 3.2, d + 0.4, w / 2 + 1.2, 2.75, 0, 0xa0563c, 0, -0.2); sheet(a.Pm, w + 2.6, 2.6, 1, 2.6, d / 2 + 1.1, 0x9a9488, 0.25);
    for (const lx of [-3.2, 0.6, 4.6]) K.nc(() => K.box(M.teak, 0.1, 2.3, 0.1, lx, 0, d / 2 + 2.2, { P: a.Pm, c: 0x5a4636 }));
    { const p = L(a, -2.6, d / 2 + 3.2), q = L(a, 2.4, d / 2 + 3.4); P.laundry(p.x, p.z, q.x, q.z); const p0 = L(a, -3.4, d / 2 + 4.6), p1 = L(a, 1, d / 2 + 5.4); P.potRow(p0.x, p0.z, p1.x, p1.z, 5, 1.3); const j = L(a, 3.2, d / 2 + 4.4); P.jar(j.x, j.z); K.nc(() => K.cyl(M.conc, 0.45, 0.45, 0.55, j.x - 1.2, 0, j.z + 0.6, { n: 9, c: 0xb9b4a8 })); P.bush(j.x - 1.2, j.z + 0.6, 1.3, 1.5, 'bush', 0xa8cc68, 0.4); }
    // creeper-covered fence at the kerb
    { const p = IL.at(ilS(-208.4), -4.6), q = IL.at(ilS(-205.9), -4.6); hedge((p.x + q.x) / 2, (p.z + q.z) / 2, 1.6, Math.hypot(q.x - p.x, q.z - p.z) + 0.6, 1.7, 0x6fa040, Math.atan2(q.x - p.x, q.z - p.z)); col((p.x + q.x) / 2, (p.z + q.z) / 2, 1.6, 4, Math.atan2(q.x - p.x, q.z - p.z)); P.bush(p.x - 0.4, p.z - 1.6, 2.2, 1.9, 'bush', 0x86b04a); }
  }
  { // orange boarded shophouse: pink ground floor, two roller shutters, blue canopy and fascia
    const a = frame(-194.1, -852.4, RI), w = 6.8, d = 9.5, fz = d / 2, OR = 0xd9763a, PK = 0xeaa2bc, BLU = 0x3a5fb8;
    K.wall(M.plaster, w, 3.0, d, 0, 0, 0, { P: a.Pm, c: PK }); K.box(M.paint, w + 0.06, 3.0, d + 0.06, 0, 3.0, 0, { P: a.Pm, c: OR });
    face(a, 0, fz + 0.045, w + 0.06, 3.0, 4.5, 'vboard', OR, 2); face(a, PI / 2, w / 2 + 0.045, d + 0.06, 3.0, 4.5, 'vboard', OR, 3); face(a, -PI / 2, w / 2 + 0.045, d + 0.06, 3.0, 4.5, 'vboard', OR, 3);
    B.gable(M4(0, 6, 0, 0, a.Pm), w, d, 1.9, 0.9, M.corr, 0x9a4e38, M.paint, OR, { barge: 0xb8623a, bargeW: 0.24 });
    for (const lx of [-1.8, 1.7]) { K.quad(M.fac, 1.05, 0.9, lx, 4.75, fz + 0.07, { P: a.Pm, uv: FA.glass }); K.box(M.paint, 1.2, 1.05, 0.05, lx, 4.225, fz + 0.04, { P: a.Pm, c: 0xf2f0ea }); }
    { const Pf = M4(0, 0, 0, PI / 2, a.Pm); K.quad(M.fac, 1.2, 1.1, 0.4, 4.9, w / 2 + 0.08, { P: Pf, uv: FA.glass }); K.box(M.paint, 1.35, 1.25, 0.05, 0.4, 4.27, w / 2 + 0.05, { P: Pf, c: 0xf2f0ea }); K.box(M.paint, 0.8, 0.55, 0.3, -2.2, 3.3, w / 2 + 0.2, { P: Pf, c: 0xdedcd4 }); K.quad(M.fac, 1.3, 1.2, 1.2, 1.7, w / 2 + 0.03, { P: Pf, uv: FA.glass }); }
    for (const lx of [-1.7, 1.7]) K.quad(M.fac, 3.0, 2.55, lx, 1.3, fz + 0.03, { P: a.Pm, uv: FA.roller });
    K.box(M.corr, w + 0.5, 0.75, 0.1, 0, 2.75, fz + 0.06, { P: a.Pm, c: BLU, sw: true }); sheet(a.Pm, w + 0.8, 2.3, 0, 2.72, fz + 1.15, BLU, 0.1); K.nc(() => K.box(M.paint, w + 0.8, 0.14, 0.05, 0, 2.52, fz + 2.3, { P: a.Pm, c: 0x2f4f9a }));
    slab(a, M.conc, w + 2, 4.6, 0.4, fz + 2.2, 0xc9c3b6);
    { const b = L(a, 1.4, fz + 2.4); K.nc(() => { K.box(M.paint, 1.9, 0.1, 0.8, b.x, 0.45, b.z, { ry: RI, c: 0x3f7fd0 }); K.box(M.metal, 1.7, 0.45, 0.6, b.x, 0, b.z, { ry: RI, c: 0x6a6c70 }); }); const g = L(a, 3.2, fz + 2.2); P.bin(g.x, g.z, RI, 0x3fae6a); const cr = L(a, -1.4, fz + 1.2); for (let i = 0; i < 3; i++) K.nc(() => K.box(M.paint, 0.6, 0.45, 0.5, cr.x + rnd(-0.1, 0.1), i * 0.45, cr.z, { ry: RI + rnd(-0.2, 0.2), c: 0xc8a070 })); const t = L(a, 4.3, fz + 1.0); P.tree(t.x, t.z, 0.6, { c: 0x5c9a40, n: 4 }); }
    col(a.x, a.z, w, d, RI); P.pool(L(a, 0, fz + 2).x, L(a, 0, fz + 2).z, 5, 0xffd0a0, 0.4);
  }
  { // food shop under the rusty lean-to roof with the silver awning
    const a = frame(-190.9, -845.4, RI), w = 8.5, d = 8, fz = d / 2;
    K.wall(M.plaster, w, 3.3, 0.18, 0, 0, -fz, { P: a.Pm, c: 0xd0c8b8 }); K.wall(M.plaster, 0.18, 3.0, d * 0.5, w / 2, 0, -d * 0.25, { P: a.Pm, c: 0xd0c8b8 }); col(L(a, 0, -fz).x, L(a, 0, -fz).z, w, 0.3, RI);
    sheet(a.Pm, w + 0.6, 4.6, 0, 3.35, -1.9, 0xa85a3c, 0.13); sheet(a.Pm, w + 0.6, 3.6, 0, 2.85, 2.1, 0xb0aca0, 0.15); slope(a, 'awnSilver', -w / 2 - 0.3, w / 2 - 2.6, [2.15, fz + 0.9], [2.6, fz - 0.1], 0xf0f0f0, 3);
    for (const lx of [-4.1, -1.2, 1.7, 4.1]) for (const lz of [fz - 0.2, -0.4]) K.nc(() => K.box(M.teak, 0.11, lz > 0 ? 2.6 : 3.1, 0.11, lx, 0, lz, { P: a.Pm, c: 0x6a5444 }));
    K.box(M.paint, 2.6, 0.95, 0.8, 2.6, 0, fz + 0.3, { P: a.Pm, c: 0x4a5ab8 }); K.quad(FM, 2.6, 0.9, 2.6, 0.48, fz + 0.71, { P: a.Pm, uv: U.awnSilver, c: 0x9ab0e8 }); K.quad(FM, 2.4, 0.5, 2.6, 1.2, fz + 0.3, { P: a.Pm, uv: [U.goods[0], U.goods[1], U.goods[2], U.goods[1] + (U.goods[3] - U.goods[1]) * 0.25] });
    for (const [lx, lz] of [[-1.6, 1.0], [0.6, -0.6]]) { const t = L(a, lx, lz); P.table(t.x, t.z, RI, 1.3, 0.75, 0xc8322a); for (const s of [-1, 1]) { const c = L(a, lx + s * 0.4, lz + 0.75); P.chair(c.x, c.z, RI + PI, 0xc8322a); } }
    { const t = L(a, -3.6, fz + 1.2); K.nc(() => { K.cyl(M.conc, 0.55, 0.55, 0.1, t.x, 0.62, t.z, { n: 12, c: 0xc9c4b8 }); K.cyl(M.conc, 0.16, 0.2, 0.62, t.x, 0, t.z, { n: 7, c: 0xb9b4a8 }); }); for (let i = 0; i < 3; i++) { const an = RI + 1.2 + i * 1.5; K.nc(() => K.cyl(M.bark, 0.2, 0.22, 0.48, t.x + Math.cos(an) * 0.95, 0, t.z + Math.sin(an) * 0.95, { n: 7, c: 0x9a8468 })); } const p = L(a, -4.6, fz + 0.2); P.pot(p.x, p.z, 1.5, 'fern'); P.pot(p.x + 0.5, p.z + 0.8, 1.2); }
    slab(a, M.conc, w + 1, d + 3, 0, 1.2, 0xbab4a6); P.pool(L(a, 0, 3).x, L(a, 0, 3).z, 5.5, 0xffc890, 0.6); spot(L(a, 0, 2), 2.5, 0xffd9a8, 20, 16);
  }
  { // community hall at the fork: cream walls, red concrete-tile hip roof, blue project banners, open shelter on the lane side
    const ry = -0.985, a = frame(-186.5, -836, ry), w = 9, d = 8;
    B.house({ x: a.x, z: a.z, ry, w, d, fl: 1, gh: 3.0, c: 0xf2ecdc, front: { g: [null, 'door', null] }, roof: { k: 'hip', m: 'tile', c: 0xc25440, h: 2.2, ov: 0.75 } });
    K.box(M.paint, w + 1.7, 0.2, d + 1.7, 0, 2.92, 0, { P: a.Pm, c: 0xf6f4ee });
    K.quad(FM, 4.6, 1.55, 0.6, 1.6, w / 2 + 0.04, { P: M4(0, 0, 0, PI / 2, a.Pm), uv: U.blueBanner }); K.quad(FM, 3.4, 1.3, 2.4, 1.6, d / 2 + 0.04, { P: a.Pm, uv: U.blueBanner }); K.nc(() => K.box(M.paint, 0.12, 0.4, 0.12, -1.2, 1.2, d / 2 + 0.08, { P: a.Pm, c: 0xc8221a }));
    sheet(a.Pm, 3.0, 5.4, -w / 2 - 1.5, 2.5, 0.6, 0x8a6a58, 0, 0.1); for (const lz of [-1.9, 0.6, 3.1]) K.nc(() => K.box(M.teak, 0.12, 2.4, 0.12, -w / 2 - 2.8, 0, lz, { P: a.Pm, c: 0x7a4a34 })); K.nc(() => K.box(M.teak, 0.4, 0.45, 4.6, -w / 2 - 1.2, 0, 0.6, { P: a.Pm, c: 0x8a5a3c }));
    { const s = L(a, w / 2 + 1.2, d / 2 + 0.2); P.tyres(s.x, s.z, 2); P.bush(s.x + 0.8, s.z - 1.2, 1.9, 1.5, 'fern', 0xa8cc68); P.bush(s.x - 0.2, s.z - 2.6, 1.6, 1.2, 'bush', 0x98bc58);
      const q = L(a, w / 2 + 0.6, d / 2 + 1.5); K.nc(() => { K.cyl(M.metal, 0.03, 0.03, 2.5, q.x, 0, q.z, { n: 5, c: 0xa0a4a6 }); for (const y of [1.5, 2.1]) for (const f of [0, PI]) K.quad(FM, 0.75, 0.5, q.x, y, q.z, { ry: ry + 0.8 + f, uv: U.whiteSign }); }); }
    spot(L(a, 0, d / 2 + 2), 2.6, 0xffe0b0, 12, 14);
  }

  /* =====================================================================
     NORTH SIDE, EAST of the north lane
     ===================================================================== */
  { // "อิงคุณา" apartments: grey rendered two-storey blocks, white mono-pitch roofs, brown doors off an open gallery
    const GR = 0xb4b0a6, CL = 0xa9b6c0, a = frame(-162.2, -844.8, -PI / 2), w = 20.5, d = 7.5, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: -PI / 2, w, d, fl: 2, gh: 3.0, fh: 3.0, c: GR, front: { g: Array(5).fill(null), u: Array(5).fill(null) }, roof: { k: 'mono', m: 'corr', c: 0xe9e7e1, h: 1.2, ov: 0.9 }, band: false });
    for (const s of [-1, 1]) { const A = L(a, s * w / 2, -fz, 6), Bq = L(a, s * w / 2, fz, 6), C = L(a, s * w / 2, fz, 7.25); quad3(FM, U.hboard, A, Bq, C, A, CL); }
    K.box(M.paint, w + 1.9, 0.34, 0.16, 0, 7.05, fz + 0.95, { P: a.Pm, c: 0xf4f2ec });
    K.box(M.conc, w, 0.14, 1.6, 0, 2.93, fz + 0.8, { P: a.Pm, c: 0xcfcbc0 }); K.wall(M.plaster, w, 1.0, 0.14, 0, 3.05, fz + 1.55, { P: a.Pm, c: GR, g: 0.1 }); K.box(M.paint, w + 0.6, 0.16, 2.1, 0, 5.78, fz + 0.95, { P: a.Pm, c: 0xf4f2ec });
    for (let i = 0; i < 5; i++) { const lx = -8.1 + i * 4.05; for (const y0 of [0, 3.07]) K.quad(FM, 3.3, 2.45, lx, y0 + 1.25, fz + 0.03, { P: a.Pm, uv: U.aptBay }); K.box(M.plaster, 0.22, 2.95, 0.22, lx + 2.0, 0, fz + 1.5, { P: a.Pm, c: GR }); }
    // west wing with the name, stair and the dark steel canopies between
    const bx = -169.8, bz = -852.2, b = frame(bx, bz, 0);
    B.house({ x: bx, z: bz, ry: 0, w: 7.5, d: 8.6, fl: 2, gh: 3.0, fh: 3.0, c: GR, front: { g: ['glassFront'], u: [null, null] }, roof: { k: 'mono', m: 'corr', c: 0xe9e7e1, h: 1.3, ov: 0.9 }, band: false });
    for (const s of [-1, 1]) { const A = L(b, s * 3.75, -4.3, 6), Bq = L(b, s * 3.75, 4.3, 6), C = L(b, s * 3.75, 4.3, 7.35); quad3(FM, U.hboard, A, Bq, C, A, CL); }
    face(b, 0, 4.34, 7.5, 1.2, 6.55, 'hboard', CL, 2); K.box(M.paint, 9.3, 0.34, 0.16, 0, 7.2, 5.25, { P: b.Pm, c: 0xf4f2ec });
    for (const lx of [-2.2, 1.2]) K.quad(FM, 0.75, 1.9, lx, 4.5, 4.34, { P: b.Pm, uv: U.teal }); K.quad(FM, 1.7, 0.85, 0.3, 3.2, 4.35, { P: b.Pm, uv: U.aptName });
    { const c = frame(-169.6, -843.6, 0); sheet(c.Pm, 6.4, 7.2, 0, 5.5, 0, 0x34363a, 0.06, 0, M.metal); for (const lx of [-3, 3]) K.box(M.metal, 0.1, 5.4, 0.1, lx, 0, 3.4, { P: c.Pm, c: 0x34363a }); sheet(c.Pm, 4.4, 3.2, 1.4, 2.75, 4.6, 0xe9e7e1, 0.08); K.box(M.metal, 0.1, 2.7, 0.1, 3.4, 0, 6.0, { P: c.Pm, c: 0x34363a });
      for (let i = 0; i < 9; i++) K.box(M.conc, 1.5, 0.33, 0.34, -2.2, i * 0.33, 1.6 - i * 0.34, { P: c.Pm, c: 0xb9b5aa }); col(c.x - 2.2, c.z, 1.6, 3.6, 0);
      for (const [lx, lz, r] of [[1.4, 5.4, 1.2], [2.3, 5.5, 1.4], [3.2, 5.2, 1.0]]) { const p = L(c, lx, lz); P.scooter(p.x, p.z, r, pick([0xb02020, 0x1c1c20, 0xe8e6e0])); } const bn = L(c, -5.2, 6.6); P.barrel(bn.x, bn.z, 0x2a4ab0); P.bin(bn.x + 0.9, bn.z + 0.5, 0, 0x2f2f33); const q0 = L(c, -1.4, 3.4); P.potRow(q0.x, q0.z, q0.x + 1.6, q0.z + 0.2, 3, 1.1); }
    P.pool(-168, -838, 8, 0xeef2ff, 0.45); spot(XZ(-167, -840), 5, 0xeef2ff, 26, 24);
    // old grey block wall on the east boundary + water barrier with the road-works sign
    blockWall(XZ(-158.5, -834.6), XZ(-158.5, -827.3), 1.75, 0x8f8b82, M.conc);
    { const p = N(-159.9, 3.9); K.box(M.paint, 1.7, 0.85, 0.5, p.x, 0, p.z, { ry: 0.05, c: 0xd8402a, r: 0.12 }); K.quad(FM, 1.3, 0.95, p.x, 0.95, p.z + 0.27, { uv: U.barrier }); col(p.x, p.z, 1.7, 0.5, 0); }
  }
  { // house A: pale-green boarded house behind a grey wall; white-boarded front room, brown fascias; side porch with a tiled roof
    const GN = 0xcfe2c2, w0 = N(-158.4, 3.75), w1 = N(-151.6, 3.75);
    blockWall(w0, w1, 1.75, 0x8a867c, M.conc); K.nc(() => run(w0, w1, 100, (x, z, len, ry) => K.box(M.paint, 0.09, 0.09, len, x, 1.75, z, { ry, c: 0x8fb8dc }), false));
    const a = fr(-153.6, 4.1 + 2.6, -1), w = 9.6, d = 5.2; K.wall(M.plaster, w, 3.1, d, 0, 0, 0, { P: a.Pm, c: 0xf2f0e8 }); col(a.x, a.z, w, d, a.face);
    face(a, 0, d / 2 + 0.03, w, 3.1, 1.55, 'hboard', 0xf6f4ee, 3); face(a, -PI / 2, w / 2 + 0.03, d, 3.1, 1.55, 'hboard', 0xf6f4ee, 2);
    sheet(a.Pm, w + 1.2, d + 1.3, 0, 3.3, 0, 0xa59a8a, 0.05); K.box(M.paint, w + 1.2, 0.34, 0.08, 0, 2.98, d / 2 + 0.62, { P: a.Pm, c: 0x9a6a5a }); K.box(M.paint, 0.08, 0.34, d + 1.3, -w / 2 - 0.6, 3.0, 0, { P: a.Pm, c: 0x9a6a5a });
    { const Pf = M4(0, 0, 0, -PI / 2, a.Pm); K.box(M.paint, 0.82, 0.58, 0.3, 1.2, 1.2, w / 2 + 0.17, { P: Pf, c: 0xdedcd4 }); K.quad(M.fac, 0.8, 0.56, 1.2, 1.49, w / 2 + 0.33, { P: Pf, uv: FA.ac }); K.sph(M.paint, 0.42, -0.3, 2.1, w / 2 + 0.5, { P: Pf, n: 9, m: 5, half: true, c: 0xc8ccd0, rx: PI / 2 }); K.quad(M.fac, 1.3, 0.8, -1.4, 1.5, w / 2 + 0.03, { P: Pf, uv: FA.shutter, c: 0x8a5a4a }); }
    const b = fr(-154.6, 9.6 + 4.6, -1); B.house({ x: b.x, z: b.z, ry: b.face, w: 10.5, d: 9.2, fl: 1, gh: 4.0, c: GN, c2: GN, roof: { k: 'gable', m: 'tile', c: 0x8f7466, h: 2.1, ov: 1.0, barge: 0x9a6a5a } }); face(b, -PI / 2, 5.28, 9.2, 4.0, 2.0, 'hboard', GN, 3);
    // porch: brown tiles on orange-varnished posts
    const p = fr(-146.9, 4.4 + 3.4, -1); sheet(p.Pm, 4.6, 7.2, 0, 3.0, 0, 0x8a5a48, 0.2, 0, M.tile); for (const lx of [-2.1, 2.1]) for (const lz of [3.3, 0, -3.2]) K.nc(() => K.box(M.teak, 0.13, 3.3 - (lz + 3.3) * 0.2, 0.13, lx, 0, lz, { P: p.Pm, c: 0xc8742e }));
    K.box(M.teak, 4.4, 0.9, 0.08, 0, 0.15, 3.3, { P: p.Pm, c: 0xc8742e }); slab(p, M.conc, 4.6, 7, 0, 0, 0xd8b898, 0.1); { const q = L(p, -1, 1); P.barrel(q.x, q.z, 0x2a5fa8); P.pot(q.x + 1.6, q.z + 1.6, 1.3); }
  }
  { // house B: long red corrugated veranda roof, tiled columns, glazed doors with white curtains, pots; lattice-block wall
    const a = fr(-143, 6.4 + 5, -1), w = 9.6, d = 10, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.5, c: 0xe8dcc8, front: { g: [null, null, null] }, roof: { k: 'gable', m: 'corr', c: 0x8a5040, h: 1.5, ov: 0.6 } });
    K.quad(FM, 6.4, 2.3, -1.2, 1.2, fz + 0.03, { P: a.Pm, uv: U.doors }); K.quad(FM, 1.5, 2.2, 3.5, 1.2, fz + 0.03, { P: a.Pm, uv: [U.doors[0], U.doors[1], U.doors[0] + (U.doors[2] - U.doors[0]) * 0.25, U.doors[3]] });
    K.box(M.paint, w + 0.9, 0.42, 0.1, 0, 3.25, fz + 0.3, { P: a.Pm, c: 0xd9863c }); sheet(a.Pm, w + 1.0, 2.9, 0, 2.85, fz + 1.5, 0xb44a44, 0.2); K.nc(() => K.box(M.paint, w + 1.0, 0.16, 0.05, 0, 2.5, fz + 2.9, { P: a.Pm, c: 0xd9863c }));
    for (const lx of [-4.6, -1.5, 1.6, 4.6]) K.box(M.brick, 0.44, 2.6, 0.44, lx, 0, fz + 2.3, { P: a.Pm, c: 0xe0a078 });
    K.box(M.plaster, 6, 0.5, 0.3, 1.2, 0, fz + 2.4, { P: a.Pm, c: 0xd8cfb8 }); { const p0 = L(a, -1.6, fz + 2.4), p1 = L(a, 4.2, fz + 2.4); for (let i = 0; i < 8; i++) { const t = i / 7; K.nc(() => { K.cyl(M.paint, 0.16, 0.12, 0.28, p0.x + (p1.x - p0.x) * t, 0.5, p0.z + (p1.z - p0.z) * t, { n: 7, c: pick([0xb5623c, 0x8c4a2c, 0xb9b4a8]) }); }); P.bush(p0.x + (p1.x - p0.x) * t, p0.z + (p1.z - p0.z) * t, rnd(0.6, 0.9), rnd(0.7, 1.1), pick(['fern', 'bush', 'flower']), 0xb8d880, 0.72); } }
    slab(a, M.conc, w + 1, 3.4, 0, fz + 1.6, 0xb9a898, 0.03);
    { const g = new THREE.SphereGeometry(0.55, 10, 5, 0, PI * 2, 0, PI / 2); g.rotateX(-2.2); K.add(g, M.metal, M4(3.4, 5.2, 0.5, 0.4, a.Pm), 0xb8bcc0); K.box(M.metal, 0.05, 0.9, 0.05, 3.4, 4.3, 0.5, { P: a.Pm, c: 0x8a8c8e }); }
    const w0 = N(-144.2, 3.7), w1 = N(-139.1, 3.7); panel(w0, w1, 'lattice', 1.0, 1.3, { c: 0xf0e8d0 }); for (let i = 0; i <= 2; i++) K.box(M.brick, 0.4, 1.25, 0.4, w0.x + (w1.x - w0.x) * i / 2, 0, w0.z + (w1.z - w0.z) * i / 2, { c: 0xc88a68 });
    K.nc(() => { const q = N(-140.6, 4.4); K.box(M.plaster, 0.4, 1.0, 0.4, q.x, 0, q.z, { c: 0xe8e2d4 }); K.box(M.paint, 0.5, 0.45, 0.4, q.x, 1.0, q.z, { c: 0xe8d8a0, r: 0.08 }); K.cone(M.gold, 0.3, 0.4, q.x, 1.45, q.z, { n: 4, ry: PI / 4 }); });
    spot(L(a, 0, fz + 2), 2.4, 0xffd9a8, 14, 14);
  }
  { // old teak house on stilts: slatted upper walls, rusty roof, tall lean-to on the west, weathered picket fence
    const a = fr(-132.4, 5.2 + 4.2, -1), w = 8, d = 8.4, fz = d / 2, TK = 0x6f5a48;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 2.2, fh: 2.8, stilts: true, wall: 'teak', c: TK, c2: TK, trim: 0x4a3828, front: { u: [null, null, null] }, upWin: ['shutter', 'shutterOpen'], roof: { k: 'gable', m: 'corr', c: 0x7c6c5e, h: 1.5, ov: 1.0 } });
    face(a, 0, fz + 0.03, w, 2.75, 3.6, 'slat', 0xffffff, 3); K.box(M.teak, w + 0.3, 0.9, 1.3, 0, 2.2, fz + 0.65, { P: a.Pm, c: 0x7a6452 }); face(a, 0, fz + 1.32, w, 0.9, 2.65, 'picket', 0xc8b8a0, 3);
    sheet(a.Pm, 5.2, 9.2, -w / 2 - 2.5, 4.3, 0.2, 0x8a5c46, 0, 0.16); for (const lz of [4.4, 0, -4.2]) K.box(M.teak, 0.12, 4.6, 0.12, -w / 2 - 4.9, 0, lz, { P: a.Pm, c: 0x6a5444 });
    for (let i = 0; i < 7; i++) K.nc(() => K.box(M.teak, 1.2, 0.06, 0.32, -w / 2 - 1.4 - i * 0.3, 2.15 - i * 0.31, 2.6, { P: a.Pm, c: 0x8a7458 }));
    { const j = L(a, -1.5, 1); P.crates(j.x, j.z, 2); P.jar(j.x + 1.4, j.z + 0.6); for (let i = 0; i < 4; i++) K.nc(() => K.sph(M.fabric, 0.36, j.x + 2.6 + rnd(-0.6, 0.6), 0.3, j.z + rnd(-1, 1), { n: 7, m: 5, sc: [1, 0.8, 1.2], c: 0xe8e6e0 })); K.nc(() => K.box(M.teak, 2.4, 0.06, 1.2, -3.6, 0.5, 3.4, { P: a.Pm, c: 0x9a8468, rz: 0.05 })); }
    const p0 = N(-139, 3.7), p1 = N(-126.6, 3.7); panel(p0, p1, 'picket', 1.25, 1.75); P.tree(N(-129.4, 5.4).x, N(-129.4, 5.4).z, 0.7, { c: 0x6fa040, n: 4 }); P.bush(N(-136.5, 4.6).x, N(-136.5, 4.6).z, 2.6, 2.0, 'bush', 0x7fa348);
  }
  { // concrete driveway north between the stilt house and the long row; scooters, chain-link
    const a = fr(-123.8, 3.25 + 16, -1); slab(a, M.conc, 4.5, 32, 0, 0, 0xcfc9bc, 0.024);
    chain(N(-126.3, 3.9), L(a, -2.45, -2), 1.5, 0xa8acb0);
    for (const [lz, r, c] of [[9, 1.3, 0xb02020], [7.6, 1.2, 0xb02020], [6.2, 1.4, 0x1c1c20], [4.8, 1.3, 0x7a1830]]) { const p = L(a, -1.4, lz); P.scooter(p.x, p.z, a.face + r, c); }
    { const p = L(a, 0.4, -6); P.car(p.x, p.z, a.face, 'sedan', 0xc8ccd0); const q = L(a, -0.6, -12.5); P.car(q.x, q.z, a.face + PI, 'pickup', 0xf2f2f0); }
  }
  { // long two-storey row (rooms): red-brown boards over cream, hip-roofed porch on the lane end, awnings along the drive
    const a = fr(-113.6, 6.2 + 15.5, -1), w = 10.4, d = 31, fz = d / 2, RB = 0x8e4a3a;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 2.9, c: 0xebe3d2, up: 'paint', c2: RB, trim: 0xe8e0d0, front: { g: [null, null, null], u: ['shutter', null, 'shutter'] }, upWin: ['shutter', 'glass'], roof: { k: 'gableF', m: 'corr', c: 0x7c4a40, h: 2.3, ov: 0.9, barge: 0x6a3a30 } });
    face(a, 0, fz + 0.035, w, 2.9, 4.45, 'vboard', RB, 3); face(a, -PI / 2, w / 2 + 0.035, d, 2.9, 4.45, 'vboard', RB, 9);
    B.hip(M4(0.4, 2.95, fz + 1.6, 0, a.Pm), 9.6, 3.2, 0.95, 0.35, M.corr, 0xb0463c); for (const lx of [-4.2, 0.4, 5.0]) K.box(M.plaster, 0.2, 2.95, 0.2, lx, 0, fz + 3.0, { P: a.Pm, c: 0xe8e0d0 });
    K.quad(M.teak, 2.7, 2.4, -1.4, 1.2, fz + 0.03, { P: a.Pm, c: 0xb8743e, s: 0.6 }); K.box(M.paint, 2.4, 2.9, 0.06, 3.6, 0, fz + 0.03, { P: a.Pm, c: 0x3f7f9a }); K.box(M.paint, 0.82, 0.58, 0.3, -4.2, 1.6, fz + 0.17, { P: a.Pm, c: 0xdedcd4 }); K.box(M.paint, 0.7, 1.4, 0.4, -3.4, 0, fz + 0.25, { P: a.Pm, c: 0xf2f0ea });
    slope(a, 'tarp', -5.9, -4.5, [2.0, fz + 3.2], [2.7, fz + 0.4], 0xe8dcc0, 1); slab(a, M.conc, w + 1.5, 3.2, 0.3, fz + 1.5, 0xc9b9a6, 0.03);
    // west face on the drive: doors, white awning strip
    { const Pf = M4(0, 0, 0, -PI / 2, a.Pm); for (let i = 0; i < 7; i++) { K.quad(M.fac, 1.0, 2.15, -13 + i * 4.3, 1.1, w / 2 + 0.03, { P: Pf, uv: FA.door }); K.quad(M.fac, 1.15, 1.2, -11 + i * 4.3, 1.6, w / 2 + 0.03, { P: Pf, uv: FA.glass }); } sheet(Pf, d - 2, 1.7, 0, 2.75, w / 2 + 0.85, 0xe8e6e0, 0.25); }
    { const p = L(a, -w / 2 - 0.9, fz + 1.2); for (let i = 0; i < 3; i++) K.nc(() => K.sph(M.leaf, rnd(0.8, 1.1), p.x + rnd(-0.4, 0.4), 0.8 + i * 0.7, p.z + rnd(-0.4, 0.4), { n: 7, m: 5, c: 0xc8dc5a })); }
    spot(L(a, 0, fz + 3), 2.6, 0xffe0b0, 12, 14);
  }
  { // lawn compound: precast "sun-ray" fence, spirit house, mango tree, white house with the red hip roof; gate at the east end
    const p0 = N(-108.2, 3.7), p1 = N(-99.75, 3.7); // (the gate east of here is segment G's)
    panel(p0, p1, 'sunray', 1.6, 2.7, { c: 0xf2ecd8 }); posts(p0, p1, 2.7, 1.75, 0xd8cfb4, 0.24);
    poly(M.ground, [N(-108, 3.9), N(-99.6, 3.9), N(-99.6, 22), N(-108, 22)].map((q) => XZ(q.x, q.z)), 0.016, 0x9ab868);
    { const s = N(-104.6, 5.6); K.box(M.brick, 1.5, 0.7, 1.5, s.x, 0, s.z, { c: 0xd89a7a }); P.spiritHouse(s.x, s.z, 0); K.nc(() => { for (const dx of [-0.5, 0.5]) K.cone(M.paint, 0.12, 0.5, s.x + dx, 0.7, s.z + 0.5, { n: 6, c: 0xd8382a }); }); }
    P.tree(N(-102.8, 10.5).x, N(-102.8, 10.5).z, 1.25, { c: 0x5c8540 }); K.nc(() => K.box(M.teak, 1.6, 0.25, 0.9, N(-106, 8).x, 0, N(-106, 8).z, { c: 0xb89a6a }));
    const h = fr(-103, 22 + 6, -1); B.house({ x: h.x, z: h.z, ry: h.face, w: 8, d: 12, fl: 2, c: 0xf4f2ec, hood: true, balc: true, roof: { k: 'hip', m: 'tile', c: 0xc0584a, h: 1.8, ov: 0.8 } });
  }

  /* =====================================================================
     SOUTH SIDE, EAST of the fair ground
     ===================================================================== */
  { // clipped tree ringed with jars at the corner, then the timber market shack under patched tin
    P.tree(-183.7, -820.6, 0.95, { c: 0x4f8a3a, n: 6 }); for (let i = 0; i < 7; i++) { const an = 0.4 + i * 0.75; P.jar(-183.7 + Math.cos(an) * 1.5, -820.6 + Math.sin(an) * 1.3, rnd(0.7, 1.0)); } P.barrel(-185.1, -821.6, 0xe8b82a); P.barrel(-184.6, -822.3, 0xb8bcc0);
    for (let i = 0; i < 5; i++) P.bush(-181.6 + i * 0.5 + rnd(-0.2, 0.2), -821.9 + i * 0.12, 1.3, 1.1, 'grass', 0xc8cc80);
    K.nc(() => K.box(M.paint, 0.95, 0.62, 0.6, -185.6, 0, -820.2, { c: 0x2f9a6a, r: 0.05 }));
    const a = fr(-179.2, 4.2 + 4.6, 1), w = 9, d = 9.2, fz = d / 2, P_ = a.Pm;
    for (const lx of [-4.3, 0, 4.3]) for (const lz of [fz, 0.6, -fz]) K.nc(() => K.box(M.teak, 0.13, lz === 0.6 ? 3.5 : 2.5, 0.13, lx, 0, lz, { P: P_, c: 0x7a6450 }));
    sheet(P_, w + 0.8, 5.2, 0, 3.05, 2.6, 0xa0583c, 0.2); sheet(P_, w + 0.8, 5.2, 0, 3.05, -2.4, 0x9a8a78, -0.2); sheet(P_, 4.4, 2.0, -2.4, 2.75, fz + 0.3, 0xc0bcb0, 0.24); sheet(P_, 4.2, 2.2, 2.6, 2.6, fz + 0.5, 0xb8663e, 0.22);
    K.box(M.teak, w, 1.1, 0.08, 0, 2.5, 0.6, { P: P_, c: 0x7a6858 }); K.wall(M.teak, w, 2.4, 0.1, 0, 0, -fz, { P: P_, c: 0x8a7460 }); col(L(a, 0, -fz).x, L(a, 0, -fz).z, w, 0.3, a.face);
    K.quad(FM, 4.6, 1.9, -1.6, 1.3, -0.4, { P: P_, uv: U.goods }); K.quad(FM, 3.2, 1.6, 2.6, 1.2, 0.2, { P: P_, uv: U.goods, c: 0xe8d8c0 });
    for (const [lx, lz, c] of [[-1.5, fz + 0.6, 0x6fae4a], [1.2, fz + 0.2, 0xe8e0c8]]) { const t = L(a, lx, lz); P.table(t.x, t.z, a.face, 2.0, 0.8, 0x9a8468); for (let i = 0; i < 6; i++) K.nc(() => K.sph(M.paint, 0.12, t.x + rnd(-0.8, 0.8), 0.8, t.z + rnd(-0.25, 0.25), { n: 6, m: 4, sc: [1.4, 0.6, 1], c })); }
    for (let i = 0; i < 4; i++) K.nc(() => K.quad(M.fabric, 0.45, 0.8, 2.2 + i * 0.5, 1.9, fz + 0.2, { P: P_, c: pick([0xe890a8, 0xf2f0ea, 0xd8503a, 0xe8c14e]) }));
    { const u = L(a, 0.4, fz + 1.2); P.umbrella(u.x, u.z, 0x7f9ab8, 1.6); const c1 = L(a, -3.4, fz + 0.9); P.chair(c1.x, c1.z, a.face, 0xc8322a); P.chair(c1.x - 0.7, c1.z + 0.2, a.face + 0.4, 0xc8322a); const st = L(a, 2.6, fz + 1.0); for (let i = 0; i < 2; i++) K.nc(() => K.cyl(M.bark, 0.2, 0.22, 0.6, st.x + i * 0.5, 0, st.z, { n: 7, c: 0x9a8468 }));
      const o = L(a, -5.3, fz - 0.2); for (let i = 0; i < 4; i++) { K.nc(() => K.cyl(M.paint, 0.26, 0.2, 0.42, o.x + (i % 2) * 0.6, i > 1 ? 0.42 : 0, o.z - (i % 2) * 0.2, { n: 8, c: 0xe0622e })); } }
    panel(S(-174.6, 4.3), S(-173.4, 5.6), 'picket', 0.6, 1.2, { c: 0xf6f4ee, solid: false });
    // rusty sheds behind
    K.setFar(true); for (const [x, z, ww, dd, c] of [[-179, -806.5, 11, 8, 0x9a5a44], [-177.5, -799.5, 12, 7, 0x8a4a3c]]) B.house({ x, z, ry: PI, w: ww, d: dd, fl: 1, gh: 2.6, wall: 'teak', c: 0x7a6858, roof: { k: 'gable', m: 'corr', c, h: 1.1, ov: 0.5 }, far: true }); K.setFar(false);
    // tall rain tree, shop sign and the traffic mirror
    P.tree(S(-174.9, 4.3).x, S(-174.9, 4.3).z, 1.6, { kind: 'rain', c: 0x5c8540 });
    { const q = S(-173.5, 3.9); K.nc(() => { K.cyl(M.metal, 0.035, 0.035, 2.9, q.x, 0, q.z, { n: 5, c: 0xa0a4a6 }); for (const f of [0, PI]) K.quad(FL, 0.72, 0.56, q.x, 2.5, q.z, { ry: PI / 2 + f, uv: U.shopSign }); const g = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14); g.rotateZ(PI / 2); K.add(g, M.paint, M4(q.x, 1.75, q.z + 0.2, 0.9), 0xe8622a); const m = new THREE.CylinderGeometry(0.3, 0.3, 0.06, 14); m.rotateZ(PI / 2); K.add(m, M.glass, M4(q.x, 1.75, q.z + 0.2, 0.9)); }); }
    P.pool(L(a, 0, fz + 1).x, L(a, 0, fz + 1).z, 5, 0xffc890, 0.5); spot(L(a, 0, fz), 2.3, 0xffd9a8, 16, 14);
  }
  { // long pale-green house (ridge along the lane) behind an old block wall: shade net, black tarp lean-to, green canvas awning, food table
    const a = fr(-164.75, 6.6 + 5.2, 1), w = 16.4, d = 10.4, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.2, c: 0xcfe6c8, c2: 0xf0ead8, roof: { k: 'gable', m: 'corr', c: 0xd2cec2, h: 2.4, ov: 0.9, barge: 0x8a5a4a } });
    const w0 = S(-173.2, 3.85), w1 = S(-157.6, 3.85); blockWall(w0, w1, 1.55, 0x8f8b82, M.conc);
    // lx: + = west on this side. West half: net; in front of it the tarp lean-to under rusty sheets
    K.quad(FM, 8.2, 2.0, 4.1, 2.2, fz + 0.9, { P: a.Pm, uv: U.net }); K.quad(FM, 3.4, 2.4, -6.6, 1.9, fz + 2.2, { P: a.Pm, uv: U.net, ry: 0.5 });
    sheet(a.Pm, 6.6, 2.9, 3.4, 2.45, fz + 1.3, 0x9a8a6a, 0.24); K.quad(M.fabric, 6.4, 1.1, 3.4, 1.75, fz + 2.62, { P: a.Pm, c: 0x1e1e22 }); K.quad(M.fabric, 2.6, 2.1, 6.75, 1.2, fz + 1.4, { P: a.Pm, ry: PI / 2, c: 0x1e1e22 }); K.quad(M.fabric, 2.6, 1.9, 0.1, 1.3, fz + 1.4, { P: a.Pm, ry: PI / 2, c: 0x26262a });
    { const c = S(-173.9, 3.9); K.box(M.paint, 0.6, 1.4, 0.5, c.x, 0, c.z, { c: 0xd8cf9a }); sheet(M4(c.x + 0.5, 0, c.z - 0.25, 0), 1.0, 2.2, 0, 1.0, 0, 0xd0d4d8, 1.35); }
    // east half: green canvas awning down to the wall, signs, opening with the food table
    slope(a, 'tarp', -7.0, -1.0, [2.2, fz + 2.75], [3.15, fz + 0.1], 0x3fb08e, 3);
    K.quad(FM, 1.9, 0.7, -5.6, 1.1, fz + 2.86, { P: a.Pm, uv: U.whiteSign });
    { const t = S(-156.7, 4.0); K.box(M.fabric, 1.7, 0.78, 0.8, t.x, 0, t.z, { c: 0xe8e0c0 }); for (let i = 0; i < 5; i++) K.nc(() => K.cyl(M.metal, 0.13, 0.11, 0.1, t.x - 0.6 + i * 0.3, 0.78, t.z + rnd(-0.2, 0.2), { n: 8, c: pick([0xd8d8d8, 0xe85a3a, 0xe8c23a]) })); const b = S(-155.2, 4.9); P.barrel(b.x, b.z, 0x2a5fa8); const sc = S(-155.9, 7); P.scooter(sc.x, sc.z, 0.6, 0xb02020); }
    spot(S(-159, 5), 2.4, 0xffd9a8, 14, 14);
  }
  { // cream annex with a small shop front, then the maroon timber house with the red carport
    const b = fr(-153.1, 4.6 + 3.2, 1); B.house({ x: b.x, z: b.z, ry: b.face, w: 4.4, d: 6.4, fl: 1, gh: 3.1, c: 0xe8dec6, front: { g: ['glassFront'] }, roof: { k: 'flat', ph: 0.3 }, attL: true });
    K.quad(M.fabric, 4.4, 0.9, 0, 2.75, 3.8, { P: b.Pm, c: 0x2a2a2e, rx: 0.9 }); K.quad(FL, 1.5, 0.5, -0.6, 2.2, 3.26, { P: b.Pm, uv: U.poster, c: 0xffe0e0 });
    blockWall(S(-154.1, 3.85), S(-152.6, 3.85), 1.5, 0x8f8b82, M.conc);
    const a = fr(-146.9, 7.6 + 4.5, 1), w = 8.4, d = 9, fz = d / 2, MR = 0x7c3c40;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 3.0, c: 0xf0ece2, up: 'paint', c2: MR, trim: 0xf0ece2, front: { g: [null, null, null], u: [null, null] }, upWin: ['glass', 'shutter'], roof: { k: 'hip', m: 'tile', c: 0x6e5046, h: 1.3, ov: 1.1 } });
    face(a, 0, fz + 0.035, w, 3.0, 4.5, 'vboard', MR, 3); face(a, PI / 2, w / 2 + 0.035, d, 3.0, 4.5, 'vboard', MR, 3); face(a, -PI / 2, w / 2 + 0.035, d, 3.0, 4.5, 'vboard', MR, 3);
    for (const lx of [-2.1, 2.1]) K.quad(FM, 3.5, 1.35, lx, 4.7, fz + 0.06, { P: a.Pm, uv: U.win4 }); K.quad(FM, 2.6, 1.25, w / 2 + 0.06, 4.7, 0, { P: a.Pm, ry: PI / 2, uv: U.win4 });
    K.quad(FM, 3.6, 2.3, -2.0, 1.2, fz + 0.03, { P: a.Pm, uv: [U.doors[0], U.doors[1], U.doors[0] + (U.doors[2] - U.doors[0]) * 0.5, U.doors[3]] }); K.quad(FM, 2.4, 1.25, 2.4, 1.6, fz + 0.03, { P: a.Pm, uv: [U.win4[0], U.win4[1], U.win4[0] + (U.win4[2] - U.win4[0]) * 0.5, U.win4[3]] });
    sheet(a.Pm, w + 0.8, 4.2, 0, 2.7, fz + 2.0, 0xb8403c, 0.08); K.box(M.paint, w + 0.8, 0.3, 0.06, 0, 2.4, fz + 4.1, { P: a.Pm, c: 0xa8322e }); for (const lx of [-4.4, 0, 4.4]) K.box(M.metal, 0.07, 2.45, 0.07, lx, 0, fz + 4.0, { P: a.Pm, c: 0xe8e6e0 });
    slab(a, M.conc, w + 0.8, 4.2, 0, fz + 2.0, 0xc9c3b6, 0.03);
    const f0 = S(-142.7, 3.75), f1 = S(-148.5, 3.75), f2 = S(-151, 3.75); panel(f0, f1, 'railW', 1.35, 2.0, { c: 0xf2f0ea }); chain(f1, f2, 1.35, 0xc8ccd0); K.box(M.brick, 0.42, 1.2, 0.42, f2.x, 0, f2.z, { c: 0x7a5a4a }); K.box(M.brick, 1.4, 0.8, 0.3, S(-151.8, 3.85).x, 0, S(-151.8, 3.85).z, { c: 0x8a6a58 }); P.bush(S(-151.8, 4.3).x, S(-151.8, 4.3).z, 1.0, 0.8, 'fern', 0xb8d880, 0.4);
    { const c = L(a, 1.2, fz + 1.9); P.car(c.x, c.z, a.face + PI / 2, 'sedan', 0xc8ccd0); const s = S(-144.6, 3.6); P.scooter(s.x, s.z, 1.9, 0xc8222a); P.scooter(s.x + 1.3, s.z + 0.05, 2.0, 0xc8222a); }
    spot(L(a, 0, fz + 2), 2.4, 0xffe0b0, 12, 13);
  }
  { // "ห้องพัก บ้านคุณแหม่ม": white over mint corner block, terracotta skirt roof on timber brackets, rooms down the side
    const a = fr(-138.3, 6.8 + 10, 1), w = 8.4, d = 20, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.2, fh: 3.0, c: 0xbfe8d6, c2: 0xf6f4ee, trim: 0xf6f4ee, front: { g: [null, null, null], u: [null, 'shutter', null] }, roof: { k: 'gableF', m: 'corr', c: 0xd8d6ce, h: 1.6, ov: 0.8, barge: 0x4a7fc8 } });
    K.quad(M.fac, 1.25, 2.3, 2.6, 1.17, fz + 0.03, { P: a.Pm, uv: FA.door, c: 0xf0a070 }); K.quad(M.fac, 3.6, 2.5, -1.0, 1.27, fz + 0.03, { P: a.Pm, uv: FA.roller }); K.quad(FL, 3.7, 0.62, -1.0, 2.85, fz + 0.05, { P: a.Pm, uv: U.roomSign });
    for (const lx of [-3.3, -3.75]) K.nc(() => K.quad(FM, 0.42, 0.6, lx, lx < -3.5 ? 1.2 : 1.9, fz + 0.035, { P: a.Pm, uv: U.poster }));
    sheet(a.Pm, w + 1.6, 1.7, 0, 3.05, fz + 0.75, 0xcc6238, 0.42, 0, M.tile); sheet(a.Pm, 1.7, 9, w / 2 + 0.75, 3.05, fz - 4.4, 0xcc6238, 0, -0.42, M.tile);
    for (const lx of [-4, 0, 4]) K.nc(() => K.box(M.teak, 0.1, 1.1, 0.1, lx, 2.2, fz + 0.55, { P: a.Pm, c: 0x7a4030, rx: 0.8 }));
    K.nc(() => K.box(M.paint, 0.16, 0.3, 0.16, 3.6, 2.4, fz + 0.2, { P: a.Pm, c: 0x2a2a2a }));
    { const Pf = M4(0, 0, 0, PI / 2, a.Pm); for (let i = 0; i < 4; i++) K.quad(FM, 3.2, 2.4, -6.6 + i * 4.4, 4.45, w / 2 + 0.04, { P: Pf, uv: U.aptBay, c: 0xffd0a8 }); K.box(M.conc, d - 2, 0.12, 1.1, -0.5, 3.1, w / 2 + 0.55, { P: Pf, c: 0xd8d2c4 }); K.quad(FM, d - 2, 0.9, -0.5, 3.65, w / 2 + 1.05, { P: Pf, uv: U.railW, c: 0xffffff, sx: 1 }); }
    slab(a, M.conc, w + 3.2, 3.6, 0.8, fz + 1.8, 0xb9b4a8, 0.03);
    P.pool(L(a, -1, fz + 2).x, L(a, -1, fz + 2).z, 5, 0xfff0d8, 0.5); spot(L(a, -1, fz + 1.5), 2.6, 0xfff0d8, 18, 15);
  }
  { // yard with the water-tank cage, then the old grey timber house behind its painted tin fence
    const k = fr(-132.6, 5.0, 1); K.box(M.paint, 2.6, 1.0, 1.4, 0, 0, 0, { P: k.Pm, c: 0xe8e6e0 }); K.cyl(M.paint, 0.5, 0.5, 1.1, 0, 1.0, 0, { P: k.Pm, n: 10, c: 0xf4f4f0 }); for (const lx of [-1.4, 1.4]) for (const lz of [-0.8, 0.8]) K.nc(() => K.box(M.metal, 0.05, 2.5, 0.05, lx, 0, lz, { P: k.Pm, c: 0x8a8c8e })); sheet(k.Pm, 3.4, 2.4, 0, 2.5, 0.2, 0x3fae6a, 0.15); col(k.x, k.z, 2.6, 1.4, k.face);
    { const p0 = S(-134, 9.5), p1 = S(-131, 9.5); run(p0, p1, 100, (x, z, len, ry) => K.add(B.roofUV(new THREE.BoxGeometry(0.05, 2.0, len), M.corr), M.corr, M4(x, 1.0, z, ry), 0x3fa06a)); const s = S(-133.6, 6.8); P.scooter(s.x, s.z, 2.6, 0x1c1c20); }
    const a = fr(-127.7, 6.6 + 4.4, 1), w = 6.8, d = 8.8, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 2.9, fh: 2.9, wall: 'teak', c: 0x8a7a68, c2: 0x8a7a68, trim: 0x6a5a4a, front: { g: ['shutter', 'door', null], u: [null, null] }, upWin: ['shutter', 'glass'], roof: { k: 'hip', m: 'corr', c: 0x8f8778, h: 1.2, ov: 1.3 } });
    K.box(M.paint, w + 2.7, 0.07, d + 2.7, 0, 5.7, 0, { P: a.Pm, c: 0xe8dfc8 }); K.quad(FM, w - 0.4, 2.0, 0, 4.4, fz + 0.04, { P: a.Pm, uv: U.winOld }); K.quad(FM, 6.4, 2.0, w / 2 + 0.04, 4.4, 0.5, { P: a.Pm, ry: PI / 2, uv: U.winOld });
    slope(a, 'awnStripe', -3.6, 3.6, [2.25, fz + 2.5], [2.95, fz + 0.1], 0xffffff, 2); K.quad(FM, 2.8, 1.5, 2.0, 1.5, fz + 2.3, { P: a.Pm, uv: U.tarp, c: 0x3f86d0 });
    const p0 = S(-131.1, 3.8), p1 = S(-123.5, 3.8); panel(p0, p1, 'corrFence', 1.8, 3.8); { const q0 = S(-130, 4.6), q1 = S(-125, 4.6); for (let i = 0; i < 5; i++) { const t = i / 4, x = q0.x + (q1.x - q0.x) * t, z = q0.z + (q1.z - q0.z) * t; P.pot(x, z, 1.1, 'flower'); } }
  }
  { // modern white-and-timber house behind a white wall and green mesh gate
    const a = fr(-121.8, 8.6 + 7, 1), w = 6.4, d = 14, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.1, fh: 3.0, c: 0xf4f2ee, front: { g: ['glassFront', null], u: [null, null] }, upWin: ['glass'], roof: { k: 'mono', m: 'corr', c: 0x8a8e92, h: 0.9, ov: 0.7 }, band: false });
    K.box(M.paint, 2.6, 3.4, 2.4, 2.0, 2.9, fz - 1.1, { P: a.Pm, c: 0x7c5c4c }); face(a, 0, fz + 0.12, 2.6, 3.4, 4.6, 'vboard', 0x8a6652, 1, FM, 2.0);
    K.quad(FM, 2.5, 3.6, -1.7, 4.5, fz + 0.04, { P: a.Pm, uv: U.teal }); K.quad(FM, 2.2, 3.6, -w / 2 - 0.04, 4.5, fz - 1.4, { P: a.Pm, ry: -PI / 2, uv: U.teal });
    K.box(M.paint, 0.82, 0.58, 0.3, 2.9, 3.3, fz + 0.2, { P: a.Pm, c: 0xdedcd4 }); sheet(a.Pm, 4.2, 2.6, -0.8, 3.0, fz + 1.3, 0x4a4c50, 0.05, 0, M.metal);
    const p0 = S(-123.5, 3.8), p1 = S(-122.6, 3.8), p2 = S(-120.3, 3.8), p3 = S(-119.2, 3.8);
    blockWall(p0, p1, 1.7, 0xf0eee8); blockWall(p2, p3, 1.7, 0xf0eee8); panel(p1, p2, 'net', 1.6, 2.4, { c: 0xb8f0d0 }); post(p1, 1.85, 0xe8e6e0, 0.2); post(p2, 1.85, 0xe8e6e0, 0.2);
    P.cycad(S(-120.4, 5.6).x, S(-120.4, 5.6).z, 1.3); slab(fr(-121.4, 6.2, 1), M.conc, 4.2, 4.6, 0, 0, 0xcfc9bc);
  }
  { // banana grove behind rough timber rails, then low white wall panels
    const p0 = S(-119.2, 3.8), p1 = S(-112.2, 3.8), p2 = S(-106.3, 3.8);
    K.nc(() => { run(p0, p1, 1.75, (x, z) => K.box(M.teak, 0.1, 1.15, 0.1, x, 0, z, { c: 0x8a7458 }), true); for (const y of [0.5, 0.95]) run(p0, p1, 100, (x, z, len, ry) => K.box(M.teak, 0.05, 0.1, len, x, y, z, { ry, c: 0x9a8468, rx: rnd(-0.02, 0.02) }), false); });
    blockWall(p1, p2, 1.1, 0xe8e6e0); posts(p1, p2, 2.0, 1.2, 0xdedcd4, 0.2);
    for (let i = 0; i < 24; i++) { const q = S(rnd(-118.6, -107), rnd(4.8, 22)); P.banana(q.x, q.z, rnd(1.0, 1.5)); }
    for (let i = 0; i < 12; i++) { const q = S(rnd(-118.6, -107), rnd(4.4, 14)); P.bush(q.x, q.z, rnd(1.6, 2.6), rnd(1.0, 1.8), pick(['bush', 'fern', 'grass']), pick([0xa8cc68, 0x98bc58, 0xb8d880])); }
    poly(M.ground, [S(-119, 4), S(-106.4, 4), S(-106.4, 24), S(-119, 24)].map((q) => XZ(q.x, q.z)), 0.016, 0x8fa860);
    for (const x of [-115.2, -113.4]) { const q = S(x, 4.3); K.nc(() => { K.box(M.teak, 0.07, 1.9, 0.07, q.x, 0, q.z, { c: 0x6a4a38 }); K.box(M.paint, 0.9, 0.6, 0.04, q.x, 1.3, q.z, { ry: 0.3, c: 0x9a5a44 }); }); }
    { const q = S(-113, 13); col(q.x, q.z, 12, 17, 0); }
  }
  { // house at the segment end: cream wall with a vent band, maroon tin-clad upper floor with white shutters, big red awning over black tables
    const a = fr(-100.2, 8.8 + 4.5, 1), w = 10, d = 9, fz = d / 2, MR = 0x8a3434;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 2.8, c: 0xe6dcc6, up: 'paint', c2: MR, front: { g: [null, 'door', 'glass'], u: [null, null, null] }, upWin: ['shutter'], roof: { k: 'gable', m: 'corr', c: 0xa8aaac, h: 1.7, ov: 0.9 } });
    face(a, 0, fz + 0.035, w, 2.8, 4.4, 'vboard', MR, 4); for (const lx of [-3.2, 0, 3.2]) K.quad(FM, 1.1, 1.3, lx, 4.5, fz + 0.06, { P: a.Pm, uv: U.shutW });
    sheet(a.Pm, w + 0.6, 5.0, 0, 2.75, fz + 2.4, 0xa83a34, 0.08); for (const lx of [-5, 0, 5]) K.box(M.metal, 0.07, 2.5, 0.07, lx, 0, fz + 4.7, { P: a.Pm, c: 0x8a8c8e });
    K.quad(FM, 4.6, 2.0, w / 2 + 0.3, 1.5, fz + 2.5, { P: a.Pm, ry: PI / 2, uv: U.tarp, c: 0xe0d2aa });
    for (const [lx, lz] of [[-2.8, 1.6], [0.2, 2.6], [3.0, 1.4]]) { const t = L(a, lx, fz + lz); P.table(t.x, t.z, a.face, 1.4, 0.8, 0x2a2a2c); for (const s of [-1, 1]) { const c = L(a, lx + s * 0.4, fz + lz + 0.75); P.chair(c.x, c.z, a.face + PI, 0x2a2a2c); } }
    slab(a, M.conc, w + 0.6, 5.2, 0, fz + 2.5, 0xbfb9ac, 0.03);
    const p0 = S(-106.3, 3.8), p1 = S(-99.4, 3.8), p2 = S(-96.6, 3.8), p3 = S(-94.2, 3.8); blockWall(p0, p1, 1.7, 0xd8cfb8); blockWall(p2, p3, 1.7, 0xd8cfb8); panel(p0, p1, 'lattice', 0.42, 1.7, { y0: 1.15, c: 0xf0e8d0, solid: false });
    spot(L(a, 0, fz + 2.5), 2.4, 0xffd9a8, 16, 14);
  }

  /* =====================================================================
     BACKGROUND: second rows read off the satellite
     ===================================================================== */
  K.setFar(true);
  for (const [x, z, ry, w, d, fl, wc, rk, rm, rc] of [
    // north, behind the shops and round the north lane
    [-241, -889, 0, 10, 9, 2, 0xe8e0d0, 'gable', 'corr', 0xb4b8bc], [-228.5, -889.5, 0, 10, 8, 1, 0xd8dee2, 'gable', 'corr', 0x7a8ea4], [-236.5, -880.5, 0, 6.5, 7, 1, 0xe8d9c4, 'gable', 'corr', 0xb0a898],
    [-215.5, -890, 0, 8, 8, 2, 0xf4f0e8, 'gable', 'corr', 0xd8d6ce], [-205.5, -886, 0.2, 9, 8, 1, 0xc8b8a0, 'gable', 'corr', 0x8a5a44], [-202, -897, 0.2, 9, 8, 2, 0xe8e0d0, 'gable', 'tile', 0xd0a090],
    // behind the houses east of the apartments
    [-150.5, -857, 0, 14, 16, 1, 0xd8d0c0, 'gable', 'corr', 0x8a5a44], [-134, -851.5, 0, 9, 11, 2, 0xc8b8a0, 'gable', 'corr', 0x8a5a44], [-134.5, -864, 0, 8, 8, 1, 0xd8dee2, 'gable', 'corr', 0x5a6aa8], [-102, -863, 0, 12, 9, 2, 0xf4f0e8, 'gable', 'corr', 0xd8d6ce],
    // south rows
    [-160.5, -800.5, PI, 9, 13, 1, 0xe8e0d0, 'gable', 'corr', 0xc8c4b8], [-149.5, -800, PI, 8, 8, 2, 0xf4f0e8, 'flat', 'corr', 0xf0eee8], [-144.5, -788, PI, 10, 9, 2, 0xc8b8a0, 'gable', 'corr', 0x8a5a44], [-129, -786.5, PI, 9, 10, 2, 0xd8d0c0, 'gable', 'corr', 0x8a5040],
    [-117.5, -783.5, PI, 8, 8, 1, 0xd8dee2, 'gable', 'corr', 0x7a8ea4], [-107.5, -785.5, PI, 9, 11, 2, 0xf4f0e8, 'gable', 'corr', 0xd8d6ce], [-94, -790, PI, 10, 9, 1, 0xc8b8a0, 'gable', 'corr', 0x8a5a44],
    // across the fair ground
    [-207, -789, PI, 10, 8, 2, 0xb8683a, 'gable', 'corr', 0x8a5040], [-191.5, -786.5, PI, 9, 9, 2, 0xf4f0e8, 'gable', 'corr', 0x7a8ea4], [-196, -775, PI, 16, 10, 1, 0xe8e0d0, 'gable', 'corr', 0x9a9488],
  ]) B.house({ x, z, ry, w, d, fl, c: wc, roof: { k: rk, m: rm, c: rc, h: 1.6, ov: 0.6 }, far: true });
  for (const [x, z, s, k] of [[-186, -866, 1.3, 'mango'], [-176, -862, 1.2, 'mango'], [-181, -876, 1.5, 'rain'], [-168, -868, 1.3, 'mango'], [-220, -884, 1.2, 'mango'], [-248, -882, 1.3, 'mango'], [-196, -872, 1.1, 'mango'],
    [-172, -790, 1.6, 'rain'], [-163, -786, 1.5, 'mango'], [-156, -779, 1.6, 'rain'], [-178, -782, 1.4, 'mango'], [-137, -776, 1.4, 'mango'], [-122, -792, 1.2, 'mango'], [-101, -778, 1.3, 'mango'], [-212, -806, 1.3, 'mango'], [-214, -797, 1.2, 'mango'],
    [-126, -858, 1.2, 'mango'], [-96, -846, 1.4, 'mango'], [-143, -868, 1.3, 'mango'], [-112, -872, 1.3, 'rain']]) P.tree(x, z, s, { far: true, nocol: true, kind: k });
  for (const [x, z, hh] of [[-186, -858, 9], [-171, -874, 10], [-160, -866, 8.5], [-168, -781, 10], [-150, -775, 9]]) P.palm(x, z, hh, { nocol: true });
  // green paddock north of the apartments behind a low wall
  poly(M.ground, [XZ(-186, -899), XZ(-160, -899), XZ(-160, -860), XZ(-174.5, -858.5), XZ(-181, -866)], 0.012, 0x8fae5a);
  K.setFar(false);

  /* =====================================================================
     POLES AND CABLES
     ===================================================================== */
  {
    const at = (x, d = -3.75, o = {}) => { const a = IL.at(ilS(x), d); return P.pole(a.x, a.z, a.ry, o); };
    const line = [at(-244.5), at(-222.4, -3.7, { lamp: -1 }), at(-213.9, -4.2), at(-203.6, -3.75), at(-194.2, -3.75, { lamp: -1 }), at(-184.3, -3.8), at(-158.9, -3.7, { lamp: -1 }), at(-141.8, -3.6), at(-126.6, -3.55, { lamp: -1 }), at(-108.6, -3.55)];
    { const g = IL.at(ilS(-98.6)); line.push({ x: -98.6, z: g.z - 3.62, ry: g.ry, h: 9.4 }); } // segment G's first pole
    P.stringLine(line);
    { const p = line[2]; for (const s of [-1, 1]) K.nc(() => K.cone(M.paint, 0.24, 0.5, p.x + s * 0.3, 6.6, p.z, { n: 8, rz: s * PI / 2, c: 0xb8bcc0 })); }
    const south = [at(-176.5, 3.75), at(-143.2, 3.6), at(-112.5, 3.6)]; P.stringLine(south, { tele: 2 });
  }

  return { pois, bounds: { minX: -262, maxX: -94, minZ: -900, maxZ: -790 } };
}
