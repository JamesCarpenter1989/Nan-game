// Route 2, segment D: Mahawong Rd from (-381,-595) north-west to the hotel-lane junction (-457,-724), the hotel
// lane east to (-348,-754) and the house at James's hotel spot. Surveyed from Street View + satellite:
// see nan/survey/route2/segD.md. "Real" coordinates = brief formula; south of z -640 everything is sheared
// east (up to 6.3 m) so the street meets segment C's road end.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeTex } from './segD_tex.js';
import { buildLane } from './segD_lane.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(W) {
  const { K, M, CUT, FA, B, P, col, rnd, pick, R } = W;
  const { MW, HL } = W.roads;
  const { DM, DL, U } = makeTex(W);

  /* ---------- frames ---------- */
  const shear = (z) => 6.3 * Math.max(0, Math.min(1, (z + 640) / 45));
  const T = (x, z) => ({ x: x + shear(z), z });                       // real -> game
  const mk = (a, side) => { a.face = Math.atan2(-side * a.nx, -side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); return a; };
  // Mahawong: z on the centreline, distance from it, side +1 = west, -1 = east
  const mwAt = (z, dist, side) => { let lo = 0, hi = MW.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (MW.at(m).z < z) lo = m; else hi = m; } return mk(MW.at(lo, MW.re ? MW.re(lo, side * dist) : side * dist), side); };   // MW.re: surveyed distance -> today's cross-section (the road narrows north of z -675)
  // hotel lane: x on the centreline, side +1 = south, -1 = north
  const hlAt = (x, dist, side) => { let lo = 0, hi = HL.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (HL.at(m).x < x) lo = m; else hi = m; } return mk(HL.at(lo, side * dist), side); };
  // free-standing frame at a real position, facing a compass bearing (degrees)
  const frame = (xr, zr, bearing) => { const p = T(xr, zr), ry = PI - bearing * PI / 180; return { x: p.x, z: p.z, face: ry, Pm: M4(p.x, 0, p.z, ry) }; };
  const L = (a, lx, lz, y = 0) => V(lx, y, lz).applyMatrix4(a.Pm);
  const slab = (a, mat, w, d, lx, lz, c, y = 0.02) => K.nc(() => K.box(mat, w, 0.03, d, lx, y, lz, { P: a.Pm, c }));
  const poly = (mat, pts, y, c) => {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * -q.z - q.x * -p.z; } if (ar < 0) pts = pts.slice().reverse();
    const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
    const sc = mat.userData.s || 1, pp = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / sc, pp.getZ(i) / sc); g.translate(0, y, 0); K.nc(() => K.add(g, mat, null, c));
  };
  const clap = (a, w, d, y0, h, c) => K.nc(() => { for (let y = y0 + 0.28; y < y0 + h - 0.05; y += 0.28) K.box(M.paint, w + 0.035, 0.03, d + 0.035, 0, y, 0, { P: a.Pm, c }); });
  // a fence run that follows Mahawong's curve (several short pieces instead of one chord cutting into the narrow road)
  const alongMW = (fn, z0, z1, dist, side, o) => { const n = Math.max(1, Math.ceil(Math.abs(z1 - z0) / 6)); for (let i = 0; i < n; i++) fn(mwAt(z0 + (z1 - z0) * i / n, dist, side), mwAt(z0 + (z1 - z0) * (i + 1) / n, dist, side), o); };
  const freeBox = (a, w, d) => W.free({ x: a.x, z: a.z, hw: w / 2, hd: d / 2, ry: a.face }, 0.2, 0);

  /* ---------- fences and walls (world-space runs) ---------- */
  const run = (p, q, step, fn, solid = true) => {
    const Lr = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(Lr / step)), ry = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fn(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Lr / n, ry, i); }
    if (solid) col((p.x + q.x) / 2, (p.z + q.z) / 2, 0.3, Lr, ry); return { ry, Lr };
  };
  const post = (p, h, c, w = 0.3) => { K.wall(M.plaster, w, h, w, p.x, 0, p.z, { c, g: 0.2 }); K.box(M.plaster, w + 0.08, 0.06, w + 0.08, p.x, h, p.z, { c }); };
  const posts = (p, q, every, h, c, w = 0.24) => { const n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / every)); for (let i = 0; i <= n; i++) post({ x: p.x + (q.x - p.x) * i / n, z: p.z + (q.z - p.z) * i / n }, h, c, w); };
  // pierced-block fence: plinth + block panels + cap, posts along it
  function ventWall(p, q, o = {}) {
    const h = o.h || 1.4, base = o.base == null ? 0.3 : o.base, c = o.c == null ? 0xf2efe6 : o.c, pc = o.pc == null ? c : o.pc;
    run(p, q, o.step || 1.5, (x, z, len, ry) => {
      K.box(M.plaster, 0.16, base, len, x, 0, z, { ry, c });
      K.quad(DM, len, h - base - 0.08, x, base + (h - base - 0.08) / 2, z, { ry: ry - PI / 2, uv: U[o.cell || 'ventSq'], c: o.tint == null ? c : o.tint });
      K.box(M.plaster, 0.2, 0.08, len, x, h - 0.08, z, { ry, c: pc });
    });
    posts(p, q, o.mid || 3, h + 0.12, pc, o.pw || 0.26);
  }
  const blockWall = (p, q, h, c, mat = M.plaster, g = 0.4) => run(p, q, 100, (x, z, len, ry) => K.wall(mat, 0.18, h, len, x, 0, z, { ry, c, g }));
  const sheet = (p, q, h, cs, step = 0.9) => run(p, q, step, (x, z, len, ry) => K.box(M.corr, 0.05, h * rnd(0.97, 1.02), len + 0.02, x, 0, z, { ry, c: Array.isArray(cs) ? pick(cs) : cs }));
  const rail = (p, q, h, c, cell = 'rail', y0 = 0, solid = true) => run(p, q, cell === 'chain' ? 1.7 : 2.2, (x, z, len, ry) => K.quad(M.cut, len, h, x, y0 + h / 2, z, { ry: ry - PI / 2, uv: CUT[cell], c }), solid);
  // strands of wire on leaning posts
  const wire = (p, q, o = {}) => { const h = o.h || 1.2, c = o.pc || 0x9a958a; K.nc(() => { run(p, q, 100, (x, z, len, ry) => { for (const y of [0.45, 0.8, h - 0.08]) K.box(M.metal, 0.018, 0.018, len, x, y, z, { ry, c: 0x6a6660 }); }); const n = Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 2.8); for (let i = 0; i <= n; i++) K.box(o.wood ? M.teak : M.conc, 0.1, h, 0.1, p.x + (q.x - p.x) * i / n, 0, p.z + (q.z - p.z) * i / n, { c, rz: rnd(-0.05, 0.05) }); }); };
  const quadAt = (mat, uv, w, h, p, y, ry, c) => K.quad(mat, w, h, p.x, y, p.z, { ry, uv, c });
  // board on a pole (double sided)
  const signPost = (p, cell, w, h, y, ry, o = {}) => K.nc(() => { for (const s of o.two ? [-w / 2 + 0.05, w / 2 - 0.05] : [0]) K.cyl(M.metal, 0.03, 0.03, y + (o.two ? h / 2 : -h / 2), p.x + Math.cos(ry) * s, 0, p.z - Math.sin(ry) * s, { n: 5, c: o.pc || 0x8a8c8e }); for (const k of [0, PI]) K.quad(o.lit ? DL : DM, w, h, p.x + Math.sin(ry + k) * 0.03, y, p.z + Math.cos(ry + k) * 0.03, { ry: ry + k, uv: U[cell] }); });
  const lightSpot = (p, y, c, i, d, pri) => W.spots.push({ x: p.x, y, z: p.z, c, i, d, pri });
  const bananas = (pts) => pts.forEach(([x, z, s]) => { const p = T(x, z); P.banana(p.x, p.z, s || rnd(1, 1.4)); });
  const far = (fn) => { K.setFar(true); try { fn(); } finally { K.setFar(false); } };
  const H = { K, M, CUT, FA, B, P, col, rnd, pick, R, W, DM, DL, U, T, mwAt, hlAt, frame, L, slab, poly, clap, freeBox, run, post, posts, ventWall, blockWall, sheet, rail, wire, quadAt, signPost, lightSpot, bananas, far };

  /* =====================================================================
     GROUND: verges, lots, the two junction arms that are not game roads
     ===================================================================== */
  {
    const e = (z, d, s) => mwAt(z, d, s);
    // dirt verge under the rain trees (west), grass field behind
    poly(M.ground, [e(-627, 4.5, 1), e(-640, 4.5, 1), e(-653, 4.5, 1), e(-662, 4.5, 1), e(-662, 11, 1), e(-648, 13, 1), e(-627, 11, 1)], 0.012, 0xcfa680);
    poly(M.ground, [T(-412, -612), T(-425, -640), T(-442, -648), T(-476, -650), T(-476, -600), T(-420, -598)], 0.009, 0x8fb45e);
    // dirt lane west past the food stall
    poly(M.ground, [e(-655, 4.4, 1), e(-660.5, 4.4, 1), T(-446, -660), T(-476, -657.5), T(-476, -653.5), T(-446, -655.5)], 0.016, 0xc9b392); // starts at the kerb line, not in the carriageway
    // dry lots north of it, both sides
    poly(M.ground, [e(-663, 4.5, 1), e(-689, 4.5, 1), T(-476, -690), T(-476, -660)], 0.01, 0xb9ae72);
    poly(M.ground, [e(-673, 5.9, -1), e(-694, 5.9, -1), T(-415, -700), T(-405, -676)], 0.01, 0xa9ac68);
    // west and north arms of the junction
    poly(M.asph, [T(-460.5, -721), T(-494, -723.4), T(-494, -729.6), T(-460.5, -727.6)], 0.005, 0xffffff);
    poly(M.asph, [T(-455.2, -727), T(-449.6, -727.6), T(-437.5, -774), T(-443.2, -774)], 0.005, 0xffffff);
    poly(M.ground, [T(-449, -729), T(-437, -731), T(-428, -772), T(-437, -774)], 0.008, 0x8fb45e);
    col(T(-492, -726).x, -726, 1, 14, 0); col(-440.5, -776, 14, 1, 0);
  }

  /* =====================================================================
     MAHAWONG — WEST SIDE (south to north)
     ===================================================================== */
  // --- เสน่ห์มอเตอร์: pink two-storey motorcycle shop, orange frame, dealer banners, scooters on a red-tile apron
  {
    const w = 13, d = 9.5, a = mwAt(-605, 9.3 + d / 2, 1), fz = d / 2, PK = 0xeaa598, OR = 0xe0703c;
    if (freeBox(a, w, d)) {
      B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.5, fh: 3.7, c: 0xd98a62, c2: PK, band: false, front: { g: ['shopOpen', 'shopOpen', 'shopOpen'], u: [null, null, null] }, roof: { k: 'flat', ph: 0.9 } });
      K.box(M.conc, w + 0.3, 0.32, 1.5, 0, 3.3, fz + 0.75, { P: a.Pm, c: 0xb9b3a6 });                              // weathered canopy slab
      for (let i = 0; i <= 3; i++) K.box(M.paint, 0.4, 3.3, 0.4, -w / 2 + 0.2 + i * (w - 0.4) / 3, 0, fz + 1.2, { P: a.Pm, c: OR, r: 0.04 });
      // recessed balcony bays (two southern bays) with orange surround and sliding windows; louvre window in the north bay
      for (const lx of [-4.3, 0]) { K.box(M.paint, 4.1, 2.9, 0.08, lx, 3.9, fz + 0.02, { P: a.Pm, c: OR }); K.quad(M.fac, 3.3, 1.35, lx, 5.55, fz + 0.08, { P: a.Pm, uv: FA.glass }); K.box(M.conc, 4.3, 0.14, 0.9, lx, 6.85, fz + 0.4, { P: a.Pm, c: 0xc9bdb0 }); }
      K.quad(M.fac, 1.5, 1.0, 4.3, 5.5, fz + 0.03, { P: a.Pm, uv: FA.louvre });
      K.quad(DL, 3.4, 1.02, -4.6, 4.25, fz + 1.55, { P: a.Pm, uv: U.motoSign });
      for (let i = 0; i < 4; i++) K.quad(DM, 3.1, 0.85, -4.8 + i * 3.2, 2.85, fz + 1.52, { P: a.Pm, uv: U['ban' + i], rx: 0.06 });
      // raised apron: red tiles with a cream strip
      K.box(M.pave, w + 0.6, 0.22, 3.0, 0, 0, fz + 1.5, { P: a.Pm, c: 0xc0563e, r: 0.04 }); K.box(M.pave, w + 0.6, 0.225, 0.5, 0, 0, fz + 2.2, { P: a.Pm, c: 0xe9dcc0 });
      const cs = [0xc8222a, 0x1e1e22, 0xe8e6e0, 0x3a5aa8, 0x8fae8a];
      cs.forEach((c, i) => { const p = L(a, -5.4 + i * 2.2, fz + 1.6 + (i % 2) * 0.25); P.scooter(p.x, p.z, a.face + 0.5 + rnd(-0.15, 0.15), c); });
      { const p = L(a, 0, fz + 4); P.pool(p.x, p.z, 8, 0xffd0a0, 0.6); lightSpot(L(a, 0, fz + 2.5), 2.8, 0xffe0b8, 22, 18); }
    }
    // single-storey timber-orange bay with the scalloped awning, pots
    const b = mwAt(-613, 9.3 + 3, 1);
    if (freeBox(b, 3.4, 6)) {
      B.house({ x: b.x, z: b.z, ry: b.face, w: 3.4, d: 6, fl: 1, gh: 3.3, wall: 'teak', c: 0xc8743e, front: { g: ['roller'] }, roof: { k: 'flat', ph: 0.3 } });
      B.awning(M4(0, 3.0, 3, 0, b.Pm), 3.6, 1.5, 0.35, M.fabric, 0xe6d9b8); const q0 = L(b, -1.4, 3.8), q1 = L(b, 1.5, 3.9); P.potRow(q0.x, q0.z, q1.x, q1.z, 4, 1.4);
    }
  }
  // --- green corrugated shed + fence, maroon timber house behind
  {
    const a = mwAt(-617.2, 7.4 + 3, 1); B.house({ x: a.x, z: a.z, ry: a.face, w: 4.6, d: 6, fl: 2, gh: 2.6, fh: 2.6, wall: 'corr', c: 0xa9adaa, c2: 0x3f9a78, band: false, front: { g: [null], u: [null] }, roof: { k: 'gableF', m: 'corr', c: 0x8c9a94, h: 1.2, ov: 0.3 } });
    sheet(mwAt(-619.6, 6.6, 1), mwAt(-627.4, 6.6, 1), 1.85, 0x4fa888); sheet(mwAt(-614.8, 6.9, 1), mwAt(-616.2, 6.9, 1), 1.5, [0xa9adaa, 0x4fa888]);
    const h = mwAt(-623, 9.4 + 4, 1); B.house({ x: h.x, z: h.z, ry: h.face, w: 8.5, d: 7.5, fl: 2, gh: 2.7, fh: 2.8, c: 0x6a6660, up: 'teak', c2: 0x7c3230, trim: 0x4a2422, upWin: ['shutter', 'shutterOpen'], front: { g: [null, null, null], u: ['shutter', 'shutter', 'shutterOpen'] }, roof: { k: 'gable', m: 'corr', c: 0x74605a, h: 1.3, ov: 0.9 } });
    K.quad(M.cut, 8.5, 2.3, 0, 1.3, 3.8, { P: h.Pm, uv: CUT.chain, c: 0x8a8c88 });
  }
  // --- rain trees over the verge, parked pickup, teak saplings with whitewashed trunks, signs
  {
    for (const [x, z, s] of [[-414, -631, 2.0], [-422, -639.5, 2.2], [-431, -646.5, 1.9], [-425, -627, 1.8], [-437, -636, 2.0], [-416, -617, 1.6]]) { const p = T(x, z); P.tree(p.x, p.z, s, { kind: 'rain', c: 0x6f9a48, nocol: z > -620 || x < -420 }); }
    { const p = mwAt(-630.5, 8.6, 1); P.car(p.x, p.z, p.face + PI / 2 + 0.25, 'pickup', 0x6a2a2c); }
    for (const z of [-634.5, -641, -646.5]) { const p = mwAt(z, 6.4 + rnd(0, 0.8), 1); P.tree(p.x, p.z, 0.62, { c: 0xa6cc62, n: 4, nocol: true }); K.nc(() => K.cyl(M.paint, 0.14, 0.15, 0.9, p.x, 0.1, p.z, { n: 6, c: 0xf2f0ea })); }
    { const a = mwAt(-645.5, 6.0, 1); signPost(a, 'bwSign', 0.8, 1.2, 3.0, a.face + PI / 2); const b = mwAt(-648.6, 6.3, 1); signPost(b, 'arrowSign', 1.3, 0.85, 2.1, b.face + PI / 2 + 0.2, { two: true }); const c = mwAt(-650.6, 6.9, 1); signPost(c, 'tealSign', 0.9, 0.45, 1.9, c.face + PI / 2); }
  }
  // --- food-stall hut under its rain tree, concrete rings, corner sign cluster
  {
    const a = frame(-437.5, -651.2, 95);
    for (const sx of [-2.5, 2.5]) for (const sz of [-1.8, 1.8]) K.box(M.teak, 0.12, 2.5, 0.12, sx, 0, sz, { P: a.Pm, c: 0x6a4a38 });
    K.add(B.roofUV(new THREE.BoxGeometry(6.2, 0.05, 5), M.corr), M.corr, M4(0, 2.6, 0, 0, a.Pm, 0.1), 0x9a6448); K.box(M.teak, 5.2, 0.9, 0.06, 0, 0, -1.8, { P: a.Pm, c: 0x7a5a44 });
    for (const [lx, lz] of [[-1.2, 0.2], [1.3, 0.6]]) { const t = L(a, lx, lz); P.table(t.x, t.z, a.face, 1.5, 0.8, 0x9a6a48); for (const k of [-0.5, 0.5]) { const s = L(a, lx + k, lz + 0.8); P.stool(s.x, s.z, pick([0xc8322a, 0x2a62b8])); } }
    slab(a, M.conc, 6, 5, 0, 0, 0xc2b8a4); col(a.x, a.z, 5.4, 4, a.face);
    signPost(L(a, 3.4, 2.2), 'orangeSign', 1.0, 0.66, 1.9, a.face + 0.4, { two: true });
    { const p = T(-443, -648.5); P.tree(p.x, p.z, 2.1, { kind: 'rain', c: 0x6a964a }); }
    for (const [x, z] of [[-431.2, -651.2], [-432.2, -649.8]]) K.cyl(M.conc, 0.55, 0.55, 0.9, x, 0, z, { n: 12, c: 0xa9a59a, open: true });
    const c = mwAt(-663.4, 5.3, 1); signPost(c, 'redVert', 0.75, 1.5, 4.2, c.face + PI / 2 + 0.2); signPost({ x: c.x + 0.6, z: c.z - 0.9 }, 'arrowSign', 1.0, 0.66, 1.6, c.face + PI / 2 - 0.2, { two: true }); signPost({ x: c.x - 1.0, z: c.z - 1.6 }, 'redPlate', 0.7, 0.7, 2.6, c.face + PI / 2);
    bananas([[-446, -652], [-448, -663], [-452, -666]]);
  }
  // --- dry lot behind barbed wire, bananas; green long building and a blue-roofed house far back
  {
    alongMW((p, q, o) => wire(p, q, o), -665, -688.5, 6.3, 1, { h: 1.25 }); wire(mwAt(-665, 6.3, 1), T(-452, -661.5), { h: 1.25, wood: true, pc: 0x7a6650 });
    bananas([[-452, -672], [-455, -679], [-460, -684], [-463, -672], [-458, -690]]);
    for (let i = 0; i < 14; i++) { const p = T(rnd(-472, -449), rnd(-688, -664)); P.bush(p.x, p.z, rnd(1.2, 2.4), rnd(0.8, 1.8), pick(['bush', 'grass', 'fern']), pick([0xa8b860, 0xc0b870, 0x98b058])); }
    far(() => {
      const g = frame(-474, -674, 100); B.house({ x: g.x, z: g.z, ry: g.face, w: 17, d: 6.5, fl: 1, gh: 3.2, c: 0x9cc8a4, far: true, roof: { k: 'gable', m: 'corr', c: 0x9aa09a, h: 1.2, ov: 0.6 } });
      const b = frame(-484, -692, 90); B.house({ x: b.x, z: b.z, ry: b.face, w: 9, d: 8, fl: 1, gh: 3.0, c: 0xe8e2d2, far: true, roof: { k: 'hip', m: 'tile', c: 0x4a7ac0, h: 1.7 } });
      for (const [x, z, s] of [[-480, -662, 1.6], [-470, -684, 1.3], [-486, -678, 1.7], [-478, -640, 1.8], [-466, -628, 1.9], [-452, -620, 2.0], [-446, -606, 1.8], [-436, -614, 2.1]]) { const p = T(x, z); P.tree(p.x, p.z, s, { far: true, nocol: true, kind: s > 1.7 ? 'rain' : 'mango' }); }
    });
  }
  // --- tan slot-block wall, the mint-green house with its balcony porch, sandy yard, terracotta carport row
  {
    const TAN = 0xe9d2ac;
    alongMW(ventWall, -689.5, -709.5, 6.3, 1, { cell: 'slotWall', h: 1.5, base: 0.25, c: TAN, tint: TAN, mid: 3.3 }); blockWall(mwAt(-689.5, 6.3, 1), T(-466, -688.6), 1.5, TAN);
    const a = frame(-469.5, -700.5, 90), w = 12, d = 10, fz = d / 2, MG = 0xaee0c4, BR = 0xb5644a;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.1, fh: 3.1, c: 0xe9e2d2, c2: MG, trim: 0xf6f4ee, hood: true, upWin: ['glass', 'glass', 'shutter'], front: { g: ['glassFront', 'door', 'glass', null], u: ['glass', 'glass', null, 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0x5e4034, h: 2.0, ov: 1.0 } });
    clap(a, w, d, 3.1, 3.1, 0x8fc4a6);
    for (let i = 0; i <= 4; i++) K.box(M.brick, 0.42, 3.0, 0.42, -w / 2 + 0.2 + i * (w - 0.4) / 4, 0, fz + 0.12, { P: a.Pm });
    K.quad(M.fac, 2.6, 2.1, 1.6, 4.55, fz + 0.06, { P: a.Pm, uv: FA.glassLit });                                      // tall central window group
    B.awning(M4(1.5, 3.0, fz, 0, a.Pm), 8.6, 1.5, 0.3, M.corr, 0x7fb89a);
    // flat-roofed porch on the south end (local -x) carrying the white balustraded balcony
    K.box(M.conc, 3.6, 0.2, 3.2, -4.2, 2.95, fz + 1.6, { P: a.Pm, c: 0xe9e4d8 }); for (const lx of [-5.8, -2.6]) K.box(M.brick, 0.4, 2.95, 0.4, lx, 0, fz + 3.0, { P: a.Pm });
    K.quad(M.cut, 3.6, 0.95, -4.2, 3.65, fz + 3.15, { P: a.Pm, uv: CUT.rail, c: 0xf6f4ee }); for (const s of [-1, 1]) K.quad(M.cut, 3.1, 0.95, -4.2 + s * 1.8, 3.65, fz + 1.6, { P: a.Pm, ry: PI / 2, uv: CUT.rail, c: 0xf6f4ee });
    poly(M.ground, [mwAt(-689.5, 6.5, 1), mwAt(-696, 6.4, 1), mwAt(-703, 6.4, 1), mwAt(-710, 6.3, 1), mwAt(-716, 6.3, 1), T(-476, -718), T(-476, -689)], 0.011, 0xd9c9a2);
    { const p = L(a, 2.5, fz + 4.2); K.nc(() => { K.box(M.fabric, 4.6, 0.5, 1.9, p.x, 1.5, p.z, { ry: a.face + 0.25, c: 0xf2f0ea, r: 0.2 }); for (const s of [-2, 2]) K.box(M.metal, 0.05, 1.5, 0.05, p.x + Math.cos(a.face + 0.25) * s, 0, p.z - Math.sin(a.face + 0.25) * s, { c: 0x9a9c9e }); }); P.potRow(L(a, -6, fz + 4).x, L(a, -6, fz + 4).z, L(a, -2, fz + 4.2).x, L(a, -2, fz + 4.2).z, 6, 1.2); }
    { const p = T(-461.5, -692.5); P.tree(p.x, p.z, 1.15, { c: 0x5f9244 }); }
    // terracotta-roofed carport row along the north of the yard
    const c = frame(-474.5, -714.5, 90); for (const sx of [-4.5, 0, 4.5]) K.box(M.plaster, 0.22, 2.5, 0.22, sx, 0, 2.2, { P: c.Pm, c: 0xe9e2d2 });
    K.wall(M.plaster, 10, 2.5, 0.2, 0, 0, -2.4, { P: c.Pm, c: 0xe9e2d2, g: 0.2 }); B.gable(M4(0, 2.5, 0, 0, c.Pm), 10.4, 5, 1.1, 0.5, M.tile, 0x9a6a50, null, null); col(c.x, c.z, 10, 5, c.face);
    { const k = T(-461, -712); K.nc(() => { K.wall(M.teak, 0.9, 0.7, 0.7, k.x, 0, k.z, { c: 0x6a4630 }); B.gable(M4(k.x, 0.7, k.z, 0), 1.1, 0.9, 0.4, 0.1, M.teak, 0x5a3a28, M.teak, 0x6a4630); }); }
    // south-west junction corner: stained block wall with a vent top, bananas
    const w0 = mwAt(-716.2, 6.3, 1), w1 = T(-461.4, -720.3), w2 = T(-493, -722.6);
    ventWall(w0, w1, { h: 1.5, base: 0.8, c: 0x9c978c, tint: 0xa9a498, mid: 4 }); ventWall(w1, w2, { h: 1.5, base: 0.8, c: 0x9c978c, tint: 0xa9a498, mid: 3.5 });
    bananas([[-463.5, -717.5, 1.5], [-467, -718.6, 1.2]]); signPost(T(-471, -721.6), 'orangeSign', 1.2, 0.8, 4.2, 0.1);
    far(() => { const r = frame(-484, -711, 90); B.house({ x: r.x, z: r.z, ry: r.face, w: 20, d: 9, fl: 1, gh: 3.2, c: 0xe2d8c4, far: true, roof: { k: 'gable', m: 'tile', c: 0x8c4a40, h: 1.8, ov: 0.6 } }); });
  }

  /* =====================================================================
     MAHAWONG — EAST SIDE (south to north)
     ===================================================================== */
  // --- grey corner building: three pointed gable fins with arched holes, white steel bar screen on the balcony
  {
    const w = 15, d = 13, a = mwAt(-609.2, 9.0 + d / 2, -1), fz = d / 2, GY = 0xb7b4ac;
    if (freeBox(a, w, d)) {
      B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.5, fh: 3.5, c: 0xe9c2a4, c2: GY, up: 'oldwall', trim: 0xc9c4b8, upWin: ['shutter', 'glass'], front: { g: [null, 'foldGate', 'foldGate', 'foldGate'], u: [null, null, null, null] }, roof: { k: 'hip', m: 'tile', c: 0x8690a8, h: 1.9, ov: 0.3 } });
      // local +x = south. North bay (-x): vent blocks + air-con; three balcony bays to the south
      K.quad(DM, 2.6, 1.3, -5.6, 2.3, fz + 0.03, { P: a.Pm, uv: U.ventSq, c: 0xe9c2a4 }); B.opening(a.Pm, 'ac', -5.6, 0, fz, 3, 3.5);
      K.wall(M.oldwall, 11.6, 1.05, 1.4, 1.75, 3.45, fz + 0.7, { P: a.Pm, c: GY, g: 0.5 }); K.box(M.teak, 11.4, 0.12, 1.3, 1.75, 3.33, fz + 0.7, { P: a.Pm, c: 0x8a5a3c });
      for (let i = 0; i < 3; i++) { K.quad(DM, 3.5, 2.35, -2.1 + i * 3.85, 5.72, fz + 1.36, { P: a.Pm, uv: U.barScreen }); K.quad(M.fac, 2.2, 1.4, -2.1 + i * 3.85, 5.4, fz + 0.04, { P: a.Pm, uv: i === 1 ? FA.glassLit : FA.shutter }); }
      for (let i = 0; i <= 3; i++) {                                                                                 // fin walls with pointed tops
        const lx = -4.02 + i * 3.85; K.box(M.oldwall, 0.3, 2.5, 1.5, lx, 4.5, fz + 0.72, { P: a.Pm, c: GY });
        const s = new THREE.Shape(); [[0, 0], [1.5, 0], [1.5, 1.0], [0.75, 2.0], [0, 1.0]].forEach(([x, y], k) => k ? s.lineTo(x, y) : s.moveTo(x, y)); const hole = new THREE.Path(); hole.absarc(0.75, 0.85, 0.36, 0, PI * 2, true); s.holes.push(hole);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 8 }); g.rotateY(-PI / 2); g.translate(0.15, 0, 0);
        K.add(g, M.oldwall, M4(lx, 7.0, fz - 0.03, 0, a.Pm), GY);
      }
      K.box(M.conc, 11.8, 0.1, 1.5, 1.75, 6.98, fz + 0.72, { P: a.Pm, c: 0xa9a69e });
      // red-tile pavement with white bollards
      K.box(M.pave, w + 1, 0.16, 2.6, 0, 0, fz + 1.5, { P: a.Pm, c: 0xc0563e, r: 0.03 }); for (let i = 0; i < 6; i++) { const p = L(a, -6.5 + i * 2.7, fz + 2.6); K.nc(() => K.cyl(M.conc, 0.1, 0.12, 0.7, p.x, 0.16, p.z, { n: 7, c: 0xe9e6de })); }
      { const q0 = L(a, 3, fz + 0.5), q1 = L(a, 6.5, fz + 0.5); P.potRow(q0.x, q0.z, q1.x, q1.z, 5, 1.6); }
    }
    // red sheet fence, mango trees behind; rusty grey corrugated fence in front of the overgrown lot
    sheet(mwAt(-617.2, 7.6, -1), mwAt(-621.2, 7.2, -1), 2.1, 0xb04c3c, 1.3); sheet(mwAt(-621.4, 7.0, -1), mwAt(-628.8, 6.6, -1), 1.9, [0x9a9c9e, 0x8f9194, 0xa0705a, 0x8a5a48, 0xa9abad]);
    for (const [z, dd, s] of [[-619, 13, 1.3], [-623.5, 12, 1.1], [-627, 16, 1.4], [-622, 22, 1.5]]) { const p = mwAt(z, dd, -1); P.tree(p.x, p.z, s, { nocol: true, c: pick([0x6f9a48, 0x86b04a]) }); }
    for (let i = 0; i < 8; i++) { const p = mwAt(rnd(-628, -621), rnd(8.5, 16), -1); P.bush(p.x, p.z, rnd(1.6, 2.8), rnd(1.2, 2.2), 'bush', pick([0xa8cc68, 0x98bc58])); }
  }
  // --- internet/phone shop (genericised): white panel wall, concrete forecourt, shed with printed front
  {
    const g0 = mwAt(-629, 6.6, -1), g1 = mwAt(-638.6, 6.6, -1);
    run(g0, g1, 100, (x, z, len, ry) => K.wall(M.plaster, 0.14, 2.0, len, x, 0, z, { ry, c: 0xf2f1ec, g: 0.25 })); posts(g0, g1, 3.2, 2.05, 0xf4f3ee, 0.3); post(g1, 2.4, 0xf4f3ee, 0.5);
    { const p = mwAt(-639.4, 7.4, -1); K.box(M.paint, 0.08, 2.2, 1.3, p.x, 0, p.z, { ry: p.face + 0.3, c: 0x8a3e2e }); }
    const a = frame(-395.5, -657.5, 258), w = 25, d = 26, fz = d / 2, Hh = 7.2;
    poly(M.conc, [mwAt(-639, 4.45, -1), mwAt(-655, 4.45, -1), mwAt(-672.5, 4.45, -1), T(-412.5, -670.5), T(-405, -643), T(-381, -647.5), T(-367, -653), T(-360, -640), T(-374, -621), T(-398, -630.5)], 0.014, 0xcdc8bc);
    K.wall(M.plaster, w, Hh, d, 0, 0, 0, { P: a.Pm, c: 0xd9ddd6, g: 0.15 }); col(a.x, a.z, w, d, a.face);
    K.add(B.roofUV(new THREE.BoxGeometry(w + 1.2, 0.16, d + 5.4), M.corr), M.corr, M4(0, Hh + 0.75, 1.9, 0, a.Pm, -0.045), 0xe9ebe8);                // mono-pitch, high at the front
    K.box(M.paint, w + 1.2, 0.3, 0.1, 0, Hh + 1.2, fz + 4.55, { P: a.Pm, c: 0xf2f2ee }); for (let i = 0; i < 9; i++) K.box(M.metal, 0.08, 0.16, 4.4, -w / 2 + 0.3 + i * (w - 0.6) / 8, Hh + 1.05, fz + 2.3, { P: a.Pm, c: 0x4a4c50 });
    for (let i = 0; i < 8; i++) K.quad(DM, w / 8, 1.9, -w / 2 + (i + 0.5) * w / 8, 6.25, fz + 0.03, { P: a.Pm, uv: U.slatBand });
    K.box(M.plaster, w + 0.06, 1.7, 0.06, 0, 3.6, fz, { P: a.Pm, c: 0xcfd9cd });
    K.add(B.roofUV(new THREE.BoxGeometry(w + 0.4, 0.05, 2.5), M.corr), M.corr, M4(0, 3.35, fz + 1.2, 0, a.Pm, 0.14), 0xe6eee6); K.box(M.paint, w + 0.4, 0.14, 0.06, 0, 3.1, fz + 2.42, { P: a.Pm, c: 0x6fae8a });
    for (let i = 0; i < 6; i++) K.box(M.metal, 0.07, 3.1, 0.07, -w / 2 + 0.3 + i * (w - 0.6) / 5, 0.3, fz + 2.3, { P: a.Pm, c: 0x6a6c70 });
    K.box(M.conc, w + 0.6, 0.3, 3.2, 0, 0, fz + 1.5, { P: a.Pm, c: 0xd6d2c8, r: 0.04 }); K.box(M.conc, w - 2, 0.15, 0.5, 0, 0, fz + 3.3, { P: a.Pm, c: 0xd6d2c8 });
    for (let i = 0; i < 3; i++) K.quad(DL, 5.2, 2.7, -9.6 + i * 5.3, 1.75, fz + 0.04, { P: a.Pm, uv: U.netPanel });
    K.quad(DL, 3.3, 2.7, 5.5, 1.75, fz + 0.04, { P: a.Pm, uv: U.netPeople }); K.quad(M.fac, 4.4, 2.7, 9.9, 1.75, fz + 0.04, { P: a.Pm, uv: FA.glassFront });
    for (const lx of [7.4, 10.6]) K.quad(M.fabric, 3.0, 1.3, lx, 2.6, fz + 2.45, { P: a.Pm, c: 0xf4f3ee });
    K.box(M.paint, 0.26, 1.15, 1.5, w / 2 + 0.2, 5.3, fz + 0.9, { P: a.Pm, c: 0xf6f6f3, r: 0.05 }); for (const s of [-1, 1]) K.quad(DL, 1.4, 1.05, w / 2 + 0.2 + s * 0.14, 5.88, fz + 0.9, { P: a.Pm, ry: s * PI / 2, uv: U.netBox });
    // south side (local +x): slat band, orange canvas awning, rollers and doors
    const Ps = M4(0, 0, 0, PI / 2, a.Pm); for (let i = 0; i < 3; i++) K.quad(DM, 3.4, 1.9, -fz + 1.7 + i * 3.4, 6.25, w / 2 + 0.03, { P: Ps, uv: U.slatBand });
    B.row(Ps, d, w / 2, 0, ['glassFront', 'roller', 'door', 'roller', null, 'roller', 'door'], 3.6, {}); B.opening(Ps, 'ac', -6, 1.5, w / 2, 3, 3.5);
    B.awning(M4(-fz + 3.2, 3.3, w / 2, 0, Ps), 5.6, 2.3, 1.0, M.fabric, 0xe9683c); B.awning(M4(4, 3.3, w / 2, 0, Ps), 9, 2.6, 0.5, M.corr, 0x9aa09a, { posts: 3, postH: 3.3 });
    { const p = L(a, w / 2 + 2, -3.5); P.scooter(p.x, p.z, a.face, 0xc8222a); }
    // cars nose-in at the front, pickups in the yard
    for (const [lx, k, c] of [[-1.5, 'sedan', 0xc9c2a8], [1.3, 'sedan', 0x2e3036]]) { const p = L(a, lx, fz + 7); P.car(p.x, p.z, a.face + PI + rnd(-0.08, 0.08), k, c); }
    for (const [x, z, r, c] of [[-401.5, -638.5, 1.9, 0xe9e7e0], [-386, -637, 0.5, 0xf2f2f0]]) { const p = T(x, z); P.car(p.x, p.z, r, 'pickup', c); }
    { const p = L(a, 0, fz + 5); P.pool(p.x, p.z, 13, 0xeef4ff, 0.6); lightSpot(L(a, 2, fz + 4), 3.2, 0xf2f6ff, 40, 28, 1); }
    far(() => {
      const s = frame(-364, -646, 255); B.house({ x: s.x, z: s.z, ry: s.face, w: 14, d: 10, fl: 1, gh: 4.6, c: 0xc9c2b0, far: true, front: { g: ['roller', 'roller', 'roller'] }, roof: { k: 'gable', m: 'corr', c: 0x8f9498, h: 1.4, ov: 0.4 } });
      for (const [x, z, s2] of [[-372, -662, 1.6], [-360, -630, 1.5], [-380, -618, 1.4], [-368, -627, 1.3], [-352, -650, 1.7], [-392, -684, 1.6], [-378, -678, 1.4]]) { const p = T(x, z); P.tree(p.x, p.z, s2, { far: true, nocol: true, kind: 'rain' }); }
    });
    // north end: white panel, bamboo platform, the tall rusty hoarding frame, dracaena, jersey barriers
    const n = frame(-415.5, -671.5, 232);
    K.wall(M.plaster, 4.2, 2.0, 0.16, 4.4, 0, -2.2, { P: n.Pm, c: 0xf2f1ec, g: 0.3 });
    for (let i = 0; i < 4; i++) K.box(M.conc, 0.26, 9 - (i % 2) * 0.6, 0.26, -4.5 + i * 3, 0, 0, { P: n.Pm, c: 0xa9a498 });
    for (const y of [3.6, 6.0, 8.2]) K.box(M.metal, 9.4, 0.1, 0.07, 0, y, 0.16, { P: n.Pm, c: 0x9a5a40 }); K.box(M.metal, 0.07, 4.6, 0.07, 3, 3.6, 0.16, { P: n.Pm, c: 0x9a5a40 });
    K.box(M.teak, 5, 0.08, 2.0, -1.5, 1.25, 1.4, { P: n.Pm, c: 0xb9a888 }); for (const sx of [-3.8, -1.5, 0.8]) for (const sz of [0.5, 2.3]) K.box(M.teak, 0.09, 1.25, 0.09, sx, 0, sz, { P: n.Pm, c: 0x9a8a6c });
    { const p = L(n, -3.2, 3.4); P.bush(p.x, p.z, 2.2, 1.7, 'fern', 0xc4dc7a); col(n.x, n.z, 9.5, 2.6, n.face); }
    for (let i = 0; i < 5; i++) { const p = mwAt(-661.5 - i * 2.2, 6.3, -1); K.box(M.conc, 0.5, 0.8, 2.0, p.x, 0, p.z, { ry: p.face + PI / 2, c: 0xb9b6ae, r: 0.12 }); col(p.x, p.z, 0.6, 2.0, p.face + PI / 2); }
  }
  // --- grassy bank with teak trees, teal sign board, bamboo rail; dry field with a shrine and banana grove
  {
    for (const [z, dd, s] of [[-674.5, 8.2, 1.25], [-678.5, 10, 1.4], [-682.5, 8.6, 1.2], [-687.5, 10.5, 1.5]]) { const p = mwAt(z, dd, -1); P.tree(p.x, p.z, s, { c: 0x86b04a, n: 5 }); }
    { const a = mwAt(-677, 6.9, -1); signPost(a, 'tealSign', 2.1, 1.05, 1.75, a.face + PI / 2 + 0.15, { two: true, pc: 0x7a5a40 }); }
    K.nc(() => { const p = mwAt(-675, 7.6, -1), q = mwAt(-683, 7.9, -1); K.rod(M.teak, V(p.x, 1.0, p.z), V(q.x, 1.05, q.z), 0.035, { c: 0xc9b07a }); });
    { const p = T(-436.5, -686); P.spiritHouse(p.x, p.z, 2.4); }
    bananas([[-424, -690], [-420, -694], [-416, -688], [-427, -697], [-419, -700]]);
    for (let i = 0; i < 10; i++) { const p = T(rnd(-432, -408), rnd(-698, -678)); P.bush(p.x, p.z, rnd(1.2, 2.2), rnd(0.7, 1.3), pick(['grass', 'bush']), pick([0xb8b868, 0xa8b860])); }
    far(() => { const h = frame(-398, -702, 250); B.house({ x: h.x, z: h.z, ry: h.face, w: 10, d: 9, fl: 2, c: 0xf2f0ea, far: true, roof: { k: 'hip', m: 'tile', c: 0x9aa0a6, h: 1.8 } }); });
  }
  // --- grey modern house behind its grey slot-block wall, mango tree and white car; white house on the lane corner
  {
    const GW = 0xc3cad0, BG = 0x8ea0b6;
    alongMW(ventWall, -694.5, -706.5, 6.3, -1, { cell: 'slotWall', h: 1.45, c: GW, tint: GW, pc: BG, mid: 3 }); alongMW(ventWall, -709.6, -719.6, 6.3, -1, { cell: 'slotWall', h: 1.45, c: GW, tint: GW, pc: BG, mid: 3.3 });
    blockWall(mwAt(-694.5, 6.3, -1), T(-431, -693.4), 1.45, GW);
    { const p = mwAt(-714, 7.0, -1); K.nc(() => K.box(M.leaf, 9, 0.55, 0.6, p.x, 1.05, p.z, { ry: p.face, c: 0x86b04a, r: 0.2 })); } // hedge along the wall (it used to be turned 90 degrees and stuck out across the road)
    const a = frame(-437, -700.6, 268), w = 11.5, d = 12, fz = d / 2;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.1, fh: 3.1, c: 0xd6d9dc, trim: BG, hood: true, upWin: ['glass', 'glass', 'glassLit'], front: { g: ['door', null, 'door', 'glass'], u: [null, null, null] }, roof: { k: 'hip', m: 'tile', c: 0x8c939c, h: 1.7, ov: 0.9 } });
    for (const lx of [-w / 2 + 0.2, 0.9, w / 2 - 0.2]) K.box(M.plaster, 0.42, 6.2, 0.42, lx, 0, fz + 0.06, { P: a.Pm, c: BG, r: 0.03 });
    for (const lx of [-2.6, 3.4]) K.quad(DM, 2.6, 1.9, lx, 4.75, fz + 0.04, { P: a.Pm, uv: U.louvreWin });
    B.awning(M4(0, 3.25, fz, 0, a.Pm), w + 0.8, 1.9, 0.75, M.tile, 0x8c939c); B.awning(M4(0, 3.25, w / 2, 0, M4(0, 0, 0, PI / 2, a.Pm)), d + 0.8, 1.6, 0.65, M.tile, 0x8c939c);
    K.quad(M.cut, 3.2, 0.9, -3.4, 3.9, fz + 1.3, { P: a.Pm, uv: CUT.rail, c: 0xd9dcde });
    slab(a, M.conc, w + 1, 4, 0, fz + 2, 0xc9c6bc);
    { const p = T(-445.3, -707.8); P.tree(p.x, p.z, 1.25, { c: 0x5f9244 }); }
    // white two-storey house facing the lane: brown gable roof, tiled porch roof, blue tarp lean-to towards Mahawong
    const b = frame(-438, -716.6, 348), bw = 12, bd = 9.6;
    B.house({ x: b.x, z: b.z, ry: b.face, w: bw, d: bd, fl: 2, gh: 3.0, fh: 3.0, c: 0xf4f2ec, trim: 0xfaf8f2, hood: true, upWin: ['glass', 'glass', 'glassLit'], front: { g: ['glass', 'glass', 'door', 'glass'], u: ['glass', 'glass', 'glass', 'glass'] }, roof: { k: 'gable', m: 'tile', c: 0x6e4c3c, h: 2.0, ov: 1.0, barge: 0x6a4630 } });
    B.awning(M4(0, 3.0, bd / 2, 0, b.Pm), bw + 0.6, 2.4, 0.7, M.tile, 0x8a5a44, { posts: 3, postH: 3.0, pc: 0xf4f2ec });
    { const Pw = M4(0, 0, 0, PI / 2, b.Pm); B.awning(M4(0, 2.7, bw / 2, 0, Pw), 6, 2.6, 0.5, M.corr, 0x9a7a64, { posts: 2, postH: 2.7 }); K.quad(M.fabric, 5.2, 1.3, 0, 1.75, bw / 2 + 2.5, { P: Pw, c: 0x2a62b8 }); }
    { const p = T(-447, -714.5); P.tree(p.x, p.z, 0.95, { kind: 'frangipani', nocol: true }); }
  }

  /* ---------- Mahawong poles and cables ---------- */
  {
    const defs = [[-614.6, 5.5, 1, {}], [-622.4, 5.6, 1, { tx: true }], [-647, 5.4, 1, { lamp: 1 }], [-664.5, 5.2, 1, {}], [-680, 5.6, -1, { lamp: 1 }], [-692.5, 5.6, -1, {}], [-705, 5.6, 1, { lamp: 1 }], [-716.4, 5.6, 1, {}]];
    const ps = defs.map(([z, dd, sd, o]) => { const a = mwAt(z, dd, sd); return P.pole(a.x, a.z, a.face - PI / 2, o); });
    const j = T(-451.2, -728.6); ps.push(P.pole(j.x, j.z, 0.2, { lamp: -1 })); P.stringLine(ps, { tele: 5 });
    W._segDpole = ps[ps.length - 1];
  }

  const lane = buildLane(H);
  return {
    pois: [{ name: 'Sanae Motor', thai: 'เสน่ห์มอเตอร์', x: mwAt(-605, 9, 1).x, z: -605, r: 11 }, { name: 'Hotel lane', thai: 'ซอยที่พัก', x: -452, z: -725, r: 10 }].concat(lane.pois),
    bounds: { minX: -482, maxX: -340, minZ: -770, maxZ: -590 },
  };
}
