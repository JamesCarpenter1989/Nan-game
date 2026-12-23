// Route 3, segment G: the lane ("Phakong 3", W.roads.IL) from x -100 east to x 60, both sides, with Inlamai café.
// Surveyed from Street View (Apr 2024, 16 panoramas x 8 yaws) + satellite: see nan/survey/route3/segG.md.
// Everything is placed by (x, offset from the road centreline): off < 0 = north side, off > 0 = south side.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeTex } from './segG_tex.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(W) {
  const { K, M, CUT, FA, B, P, col, rnd, pick, R } = W;
  const IL = W.roads.IL;
  const { GM, GL, U } = makeTex(W);
  W.zone(-99.5, -905, 60, -735);

  /* ---------- frames ---------- */
  const sAt = (x) => { let lo = 0, hi = IL.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (IL.at(m).x < x) lo = m; else hi = m; } return lo; };
  const p = (x, off = 0) => { const a = IL.at(sAt(x)); return { x, z: a.z + off, tx: a.tx, tz: a.tz }; };
  // frame facing the road: side -1 = north side (faces south), +1 = south side (faces north). rot turns it further.
  const fr = (x, off, side, rot = 0) => { const a = p(x, off), face = Math.atan2(side * a.tz, -side * a.tx) + rot; return { x, z: a.z, face, Pm: M4(x, 0, a.z, face) }; };
  const L = (a, lx, lz, y = 0) => V(lx, y, lz).applyMatrix4(a.Pm);
  const poly = (mat, pts, y, c) => {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a.x * -b.z - b.x * -a.z; } if (ar < 0) pts = pts.slice().reverse();
    const sh = new THREE.Shape(); pts.forEach((q, i) => i ? sh.lineTo(q.x, -q.z) : sh.moveTo(q.x, -q.z)); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
    const sc = mat.userData.s || 1, pp = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / sc, pp.getZ(i) / sc); g.translate(0, y, 0); K.nc(() => K.add(g, mat, null, c));
  };
  const rect = (mat, x0, o0, x1, o1, c, y = 0.02) => poly(mat, [p(x0, o0), p(x1, o0), p(x1, o1), p(x0, o1)], y, c);
  const lightSpot = (q, y, c, i, d, pri) => W.spots.push({ x: q.x, y, z: q.z, c, i, d, pri });

  /* ---------- fences ---------- */
  const GREY = 0xb9b4a8, WHITE = 0xf4f2ec, TERRA = 0xc9683e, CREAM = 0xece5d3;
  const run = (a, b, step, fn, solid = true) => {
    const Lr = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(Lr / step)), ry = Math.atan2(b.x - a.x, b.z - a.z);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fn(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, Lr / n, ry); }
    if (solid) col((a.x + b.x) / 2, (a.z + b.z) / 2, 0.3, Lr, ry); return { ry, Lr };
  };
  const post = (q, h, c, w = 0.3, cap = true) => { K.wall(M.plaster, w, h, w, q.x, 0, q.z, { c, g: 0.2 }); if (cap) K.box(M.plaster, w + 0.1, 0.07, w + 0.1, q.x, h, q.z, { c }); };
  // layered wall: layers bottom to top, each [cell | null (solid render), height]; cap on top, posts at ends / every o.mid metres
  function wall(a, b, layers, o = {}) {
    const c = o.c == null ? GREY : o.c, pc = o.pc == null ? c : o.pc, H = layers.reduce((s, l) => s + l[1], 0);
    run(a, b, o.step || 1.4, (x, z, len, ry) => {
      let y = 0; for (const [cell, h, tint] of layers) { if (cell) K.quad(GM, len, h, x, y + h / 2, z, { ry: ry - PI / 2, uv: U[cell], c: tint == null ? c : tint }); else K.box(M.plaster, 0.16, h, len, x, y, z, { ry, c: tint == null ? c : tint }); y += h; }
      if (o.cap !== false) K.box(M.plaster, 0.2, 0.07, len, x, H, z, { ry, c: pc });
    }, o.solid !== false);
    if (o.posts !== false) { post(a, H + 0.14, pc, o.pw || 0.26, o.pcap); post(b, H + 0.14, pc, o.pw || 0.26, o.pcap); }
    if (o.mid) { const n = Math.round(Math.hypot(b.x - a.x, b.z - a.z) / o.mid); for (let i = 1; i < n; i++) post({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }, H + (o.ph || 0.1), pc, o.pw || 0.24, o.pcap); }
    return H;
  }
  const gate = (a, b, cell, h, c, o = {}) => run(a, b, o.step || 3.4, (x, z, len, ry) => K.quad(o.cut ? M.cut : GM, len, h, x, (o.y0 || 0.06) + h / 2, z, { ry: ry - PI / 2, uv: o.cut ? CUT[cell] : U[cell], c }), o.solid !== false);
  const blockWall = (a, b, h, c = GREY) => wall(a, b, [['block', h]], { c, step: 1.3 * h / 1.0, posts: false });
  const lane = (xc, w, o0, o1, drift = 0) => { const s = Math.sign(o1); poly(M.conc, [p(xc - w / 2, o0), p(xc + w / 2, o0), p(xc + w / 2 + drift, o1), p(xc - w / 2 + drift, o1)], 0.03, 0xc6c1b5); };
  const lamp = (q, y, r = 0.16, cell = 'warm') => { P.lampBall(cell, r, q.x, y, q.z); };
  const laneSign = (q, ry) => K.quad(GM, 0.7, 0.22, q.x, 1.55, q.z, { ry, uv: U.laneSign });

  /* ---------- small props ---------- */
  const tarp = (a, w, h, lx, y, lz, o = {}) => K.nc(() => K.quad(GM, w, h, lx, y, lz, { P: a.Pm, uv: U[o.cell || 'tarpBlue'], rx: o.rx, ry: o.ry, c: o.c }));
  const shrub = (q, w, h, cell = 'bush', c = 0xa8cc68) => P.bush(q.x, q.z, w, h, cell, c);
  function drac(q, h = 4) { K.nc(() => { for (let k = 0; k < 3; k++) { const x = q.x + rnd(-0.5, 0.5), z = q.z + rnd(-0.5, 0.5), hh = h * rnd(0.7, 1.1); K.cyl(M.bark, 0.05, 0.08, hh, x, 0, z, { n: 5, c: 0x9a8a70 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) P.leafStrip('frond', V(x, hh - j * 0.7, z), i / 7 * 6.283 + j, 1.0, 0.34, 0.5, 1.5, pick([0x8fb04a, 0xa8c458, 0xb8cc60]), 3); } }); }
  function dish(q, y, r, ry, c = 0x9a9c9e) { K.nc(() => { K.cyl(M.metal, 0.03, 0.03, y, q.x, 0, q.z, { n: 5, c: 0x7a7c7e }); const g = new THREE.SphereGeometry(r, 12, 4, 0, PI * 2, 0, 0.7); g.rotateX(PI); g.translate(0, r * 0.95, 0); K.add(g, M.metal, M4(q.x, y - 0.1, q.z, ry, null, 0.55), c); }); }
  const flowers = (q, r, c, n = 14) => K.nc(() => { for (let i = 0; i < n; i++) K.sph(M.paint, 0.11, q.x + rnd(-r, r), q.y + rnd(-r * 0.5, r * 0.5), q.z + rnd(-r, r), { n: 5, m: 4, c }); });
  // far background house
  const back = (x, off, w, d, fl, c, roof, rc, rot = 0) => { const a = fr(x, off, off < 0 ? -1 : 1, rot); K.setFar(true); B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl, c, far: true, roof: { k: roof, m: roof === 'hip' ? 'tile' : 'corr', c: rc, h: roof === 'flat' ? 0 : 1.6, ov: 0.6 } }); K.setFar(false); };
  const facade = (a, cell, w, h, lx, y, lz, o = {}) => K.quad(o.lit ? GL : GM, w, h, lx, y, lz, { P: a.Pm, uv: U[cell], ry: o.ry, c: o.c });
  const boards = (a, w, d, y0, h, c) => { const n = Math.max(1, Math.round(w / 3.4)); for (let i = 0; i < n; i++) facade(a, 'boards', w / n, h, -w / 2 + (i + 0.5) * w / n, y0 + h / 2, d / 2 + 0.03, { c }); };

  /* =====================================================================
     SIDE LANES (concrete, walled both sides)
     ===================================================================== */
  lane(-81.2, 3.4, -2.65, -78); lane(-37.8, 2.8, -2.65, -78); lane(2.2, 2.6, -2.65, -75); lane(33.2, 2.8, -2.65, -72); lane(-92.6, 3.2, 2.65, 78, -2.6);   // from the edge of the 5.4 m lane

  /* =====================================================================
     NORTH SIDE, west to east
     ===================================================================== */
  // --- house no. 29: white two-storey, red-brick upper panels, low white gable to the road, lawn and dark drive
  {
    const a = fr(-91, -24.5, -1), w = 10.5, d = 13;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.2, fh: 3.1, c: 0xf2f0ec, hood: true, front: { g: ['glass', 'glassFront', 'glass'], u: [null, null, null] }, roof: { k: 'gableF', m: 'corr', c: 0xe9e9e4, h: 1.5, ov: 1.0, barge: 0xf6f6f2 } });
    facade(a, 'brickO', 4.2, 2.2, 2.6, 4.7, d / 2 + 0.03); B.opening(a.Pm, 'glass', -2.6, 3.3, d / 2, 4, 3.1, { ww: 2.4, wh: 1.3 }); B.opening(a.Pm, 'glass', 2.6, 3.3, d / 2 + 0.03, 3, 3.1, { ww: 1.6, wh: 1.2 });
    K.box(M.conc, 5.4, 0.12, 1.5, -2.5, 3.14, d / 2 + 0.75, { P: a.Pm, c: 0xe8e6e0 }); K.quad(M.cut, 5.4, 0.85, -2.5, 3.7, d / 2 + 1.45, { P: a.Pm, uv: CUT.rail, c: 0xf2f0ec });
    for (const sx of [-5, 0]) K.box(M.plaster, 0.3, 3.2, 0.3, sx, 0, d / 2 + 1.35, { P: a.Pm, c: 0xf2f0ec });
    for (let i = 0; i < 3; i++) K.box(M.conc, 3.4 - i * 0.3, 0.16, 0.4, 2.2, i * 0.16, d / 2 + 1.2 - i * 0.4, { P: a.Pm, c: 0xd9a98a });
    rect(M.ground, -99.5, -36, -83.4, -4.1, 0x9fae68, 0.016); poly(M.asph, [p(-98.3, -4), p(-91.8, -4), p(-92.5, -17), p(-96.5, -17)], 0.026, 0x8a8884);
    { const t = L(a, -3.4, d / 2 + 3); P.table(t.x, t.z, a.face, 1.6, 0.8, 0x9a7a58); shrub(L(a, 4.6, d / 2 + 2.5), 3, 2.2, 'bush', 0x8ab050); shrub(L(a, 6.4, d / 2 + 4), 1.8, 1.5, 'fern', 0xb8d070); }
    P.tree(-99, p(-99, -12).z, 1.5, { kind: 'mango' });
    // fence: brick-faced pier, black-and-gold sliding gate, oval-block wall, returning up the lane
    wall(p(-99.6, -3.95), p(-98.6, -3.95), [['brickO', 1.6, 0xffffff]], { c: GREY, step: 1.2 });
    gate(p(-98.4, -4.0), p(-91.7, -4.0), 'gateBlack', 1.75, 0xffffff, { step: 3.4 }); post(p(-91.5, -3.95), 2.0, GREY, 0.4); K.box(M.paint, 0.5, 0.34, 0.06, -90.6, 1.35, p(-90.6, -3.82).z, { c: 0x8a8c90 });
    wall(p(-91.3, -3.95), p(-83.1, -3.95), [['block', 0.75], ['oval', 0.7]], { c: GREY, mid: 2.7 });
    wall(p(-83.1, -3.95), p(-83.1, -40), [['block', 0.75], ['oval', 0.7]], { c: GREY, mid: 3 });
    // low annex + water tank beside the lane
    const b = fr(-87.5, -38.5, -1); B.house({ x: b.x, z: b.z, ry: b.face, w: 7, d: 5, fl: 1, gh: 2.8, c: 0xf0eee8, far: true, roof: { k: 'mono', m: 'corr', c: 0x7a5a4a, h: 0.5 } }); K.nc(() => K.cyl(M.paint, 0.55, 0.6, 1.7, -84.6, 0, p(-84.6, -33.5).z, { n: 10, c: 0xe6d8c0 }));
  }
  // --- lane end: white / mustard modern gable house
  { const a = fr(-80.5, -68, -1); B.house({ x: a.x, z: a.z, ry: a.face, w: 8, d: 10, fl: 2, gh: 3.2, fh: 3.4, c: 0xf6f4ee, front: { g: ['glassFront', 'glass'], u: ['glass', null] }, roof: { k: 'gableF', m: 'corr', c: 0x9a9ca0, h: 3.0, ov: 0.3, barge: 0xf6f4ee } }); K.box(M.paint, 2.2, 6.6, 0.1, -2.6, 0, 5.03, { P: a.Pm, c: 0xe0a030 }); }
  // --- orange-teak Lanna house in its garden (red roof with kalae), low cream slot fence
  {
    const a = fr(-70.5, -22.5, -1), w = 13.5, d = 11, OR = 0xc47a44, RF = 0x9a4034;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 3.0, c: 0xf0e6d6, up: 'teak', c2: OR, trim: 0x8a4a2c, jetty: 0.12, upWin: ['shutter', 'glass'], roof: { k: 'gable', m: 'tile', c: RF, h: 2.2, ov: 1.1, barge: 0x8a3028 } });
    B.awning(M4(-1.5, 3.0, d / 2 + 0.1, 0, a.Pm), 9, 2.8, 0.7, M.tile, RF, { posts: 2, postH: 3.0, pc: 0x8a4a2c });
    for (const sx of [-1, 1]) for (const s of [-1, 1]) K.box(M.teak, 0.07, 1.3, 0.1, sx * (w / 2 + 1.0) , 5.9 + 2.2, s * 0.3, { P: a.Pm, c: 0x8a3028, rx: s * 0.55 });
    rect(M.ground, -79.4, -17, -59.6, -4.1, 0xb9a878, 0.016);
    for (const [x, o, s, k] of [[-77, -7, 1.1, 'mango'], [-71.5, -6.5, 0.9, 'mango'], [-66, -7.5, 1.0, 'mango'], [-63.5, -12, 1.2, 'rain']]) P.tree(x, p(x, o).z, s, { kind: k, nocol: true, c: k === 'mango' && x === -71.5 ? 0xb8c850 : undefined });
    flowers({ x: -71.5, y: 4.4, z: p(-71.5, -6.5).z }, 1.6, 0xf2d040); flowers({ x: -75.5, y: 1.4, z: p(-75.5, -5.6).z }, 0.9, 0xf08aa0, 18);
    for (let i = 0; i < 12; i++) shrub(p(rnd(-78.5, -61), rnd(-11, -5)), rnd(1.4, 2.6), rnd(1, 2), pick(['bush', 'fern', 'flower']), pick([0xa8cc68, 0x98bc58, 0xffffff]));
    P.banana(-64.5, p(-64.5, -6).z, 1.1); P.banana(-62.4, p(-62.4, -7.4).z, 1.2);
    wall(p(-79.4, -3.95), p(-66.2, -3.95), [[null, 0.3, 0xe8e2d2], ['oval', 0.55, 0xf4f0e2]], { c: 0xe8e2d2, mid: 2.6, step: 1.3 }); wall(p(-79.4, -3.95), p(-79.4, -34), [[null, 0.3, 0xe8e2d2], ['oval', 0.55, 0xf4f0e2]], { c: 0xe8e2d2, mid: 3 });
    gate(p(-66, -3.95), p(-59.9, -3.95), 'chain', 1.25, 0xb07a5a, { cut: true, step: 1.7 }); P.potRow(-65.5, p(-65.5, -4.6).z, -61, p(-61, -4.6).z, 5, 1.1);
    K.nc(() => { const q = p(-68.5, -4.6); for (const s of [-1, 1]) K.box(M.teak, 0.06, 2.6, 0.06, q.x + s * 0.3, 0, q.z, { c: 0x8a7a60, rz: s * 0.1 }); for (let i = 0; i < 4; i++) K.box(M.teak, 0.6, 0.05, 0.05, q.x, 0.5 + i * 0.6, q.z, { c: 0x8a7a60 }); });
  }
  // --- teak stilt house under the big steel carport, white vent-block wall, stainless arched gate
  {
    const a = fr(-48.8, -21, -1), w = 13, d = 13;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 2.7, fh: 3.0, stilts: true, c: 0xe8e0d0, up: 'teak', c2: 0x7a4030, trim: 0x5a3024, upWin: ['shutter', 'shutterOpen', 'glass'], roof: { k: 'hip', m: 'tile', c: 0x7c4a40, h: 1.9, ov: 0.9 } });
    for (let i = 0; i < 3; i++) K.box(M.conc, 2.4, 0.3, 0.5, -4, i * 0.3, d / 2 + 1.4 - i * 0.5, { P: a.Pm, c: 0xcfc8ba });
    // carport: grey metal sheet on white steel posts, falling towards the road
    const c = fr(-49.2, -8.6, -1), cw = 19, cd = 8.2;
    for (let i = 0; i < 5; i++) for (const lz of [-cd / 2 + 0.2, cd / 2 - 0.2]) { K.box(M.metal, 0.11, lz > 0 ? 3.0 : 3.75, 0.11, -cw / 2 + 0.3 + i * (cw - 0.6) / 4, 0, lz, { P: c.Pm, c: 0xe6e8ea }); }
    K.add(B.roofUV(new THREE.BoxGeometry(cw + 0.5, 0.05, cd + 0.7), M.corr), M.corr, M4(0, 3.42, 0, 0, c.Pm, 0.09), 0xb9bcc0); K.box(M.metal, cw + 0.5, 0.2, 0.06, 0, 2.92, cd / 2 + 0.3, { P: c.Pm, c: 0xd6d8da });
    for (const lz of [-cd / 2 + 0.2, cd / 2 - 0.2]) K.box(M.metal, cw, 0.09, 0.09, 0, lz > 0 ? 3.0 : 3.72, lz, { P: c.Pm, c: 0xe6e8ea });
    rect(M.conc, -58.8, -27, -39.8, -4.1, 0xcbc6ba, 0.018);
    { const q = L(c, -5.5, 0.5); P.car(q.x, q.z, c.face + 0.25, 'sedan', 0xe8e4d8); const r = L(a, 2.5, 2); P.car(r.x, r.z, a.face, 'sedan', 0xb8bcc0); }
    for (const [x, o] of [[-45.2, -6.2], [-43, -8], [-41.4, -6]]) P.banana(x, p(x, o).z, 1.25);
    wall(p(-58.8, -3.95), p(-50.6, -3.95), [[null, 0.25, WHITE], ['oval', 0.95, WHITE]], { c: WHITE, mid: 2.7 }); wall(p(-58.8, -3.95), p(-58.8, -28), [['block', 1.5]], { c: GREY, posts: false });
    for (const x of [-50.3, -44.1]) { post(p(x, -3.95), 1.55, WHITE, 0.42); lamp({ x, z: p(x, -3.95).z }, 1.8, 0.17, 'amber'); }
    gate(p(-50, -4.0), p(-44.4, -4.0), 'gateSteel', 1.9, 0xffffff, { step: 6 }); K.nc(() => K.box(M.paint, 0.3, 0.24, 0.2, -43.4, 0.75, p(-43.4, -3.75).z, { c: 0x4a9ad8 }));
    wall(p(-43.8, -3.95), p(-39.6, -3.95), [[null, 0.25, WHITE], ['oval', 0.95, WHITE]], { c: WHITE }); wall(p(-39.6, -3.95), p(-39.6, -50), [['block', 1.3]], { c: GREY, posts: false, step: 1.7 });
    P.pool(c.x, c.z, 7, 0xffe0b0, 0.5); lightSpot(c, 2.8, 0xffe6c0, 14, 14);
  }
  // --- lane -37.8: back row
  { blockWall(p(-36.1, -24), p(-36.1, -60), 1.4); back(-44.5, -36, 8, 8, 2, 0x7a5a48, 'gable', 0x8a8478); back(-45, -52, 10, 9, 1, 0xd8d2c4, 'gable', 0x5a7aa8); P.tree(-32.5, p(-32.5, -36).z, 1.7, { kind: 'mango', nocol: true }); }
  // --- corner grocery: low rusty-red hip roof, red curved awning, two tan shutters over glass cabinets
  {
    const a = fr(-31.2, -15.4, -1), w = 9.6, d = 16, RED = 0xc8322c;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.0, c: 0xf2ede2, front: { g: [null] }, roof: { k: 'hip', m: 'corr', c: 0x9a5a48, h: 1.5, ov: 0.8 }, attR: true });
    K.quad(M.fac, 2.7, 2.6, -3.3, 1.34, d / 2 + 0.03, { P: a.Pm, uv: FA.shopOpen }); facade(a, 'shopShut', 6.4, 2.75, 1.5, 1.4, d / 2 + 0.035);
    for (const sx of [-4.7, -1.8, 4.7]) K.box(M.paint, 0.36, sx === -4.7 ? 3.0 : 1.0, 0.36, sx, 0, d / 2 + 0.1, { P: a.Pm, c: sx === -4.7 ? 0xf2ede2 : RED }); K.box(M.paint, 0.36, 1.0, 0.36, -4.7, 0, d / 2 + 0.12, { P: a.Pm, c: RED });
    // curved awning: two tilted strips
    K.quad(GM, w + 1.2, 0.75, 0, 2.95, d / 2 + 1.0, { P: a.Pm, uv: U.awnRed, rx: -1.0 }); K.quad(GM, w + 1.2, 0.6, 0, 2.52, d / 2 + 1.5, { P: a.Pm, uv: U.awnRed, rx: -0.25 }); K.box(M.metal, w + 1, 0.05, 0.05, 0, 2.24, d / 2 + 1.56, { P: a.Pm, c: 0x8a2a24 });
    // east wall: brick, white panel, magenta dado
    K.quad(GM, d, 3.0, w / 2 + 0.03, 1.5, 0, { P: a.Pm, ry: PI / 2, uv: U.brickO, c: 0xffffff }); K.box(M.plaster, 0.06, 1.7, 7, w / 2 + 0.04, 1.0, 1.5, { P: a.Pm, c: 0xf6f4ee }); K.box(M.plaster, 0.07, 0.95, d - 1, w / 2 + 0.05, 0, 0, { P: a.Pm, c: 0xb83a68 });
    // tiled forecourt, empty sign frame on the roof, mesh dish, cloths
    rect(M.pave, -36.2, -7.4, -26.2, -3.4, 0xd8d2c6, 0.03);
    K.nc(() => { for (const [lx, y, w2, h2] of [[0, 4.6, 6.6, 0.06], [0, 6.5, 6.6, 0.06]]) K.box(M.metal, w2, h2, 0.06, lx + 0.5, y, 3.2, { P: a.Pm, c: 0x7a4a3a }); for (const lx of [-2.8, 0.5, 3.8]) { K.box(M.metal, 0.06, 1.96, 0.06, lx, 4.6, 3.2, { P: a.Pm, c: 0x7a4a3a }); K.rod(M.metal, L(a, lx, 3.2, 5.9), L(a, lx, 1.6, 4.4), 0.025, { n: 4, c: 0x7a4a3a }); } });
    dish(L(a, 4.2, 5.4), 5.0, 1.0, a.face + 0.6, 0x6a6c70);
    tarp(a, 1.6, 2.2, -5.3, 1.9, d / 2 + 0.9, { cell: 'awnGrey', c: 0xf0c8d0, ry: 0.5 }); tarp(a, 1.3, 1.9, 4.9, 1.9, d / 2 + 1.3, { cell: 'awnGrey', c: 0xf8f6f2, ry: -0.4 }); tarp(a, 1.1, 1.7, 5.5, 2.0, d / 2 + 0.5, { cell: 'awnGrey', c: 0xf8f6f2, ry: -1.2 });
    K.nc(() => { const q = L(a, -4.9, d / 2 + 2.6); K.box(M.paint, 1.3, 0.75, 0.7, q.x, 0, q.z, { ry: a.face + 0.3, c: 0x2a4aa8, r: 0.08 }); const b = L(a, 4.3, d / 2 + 1.2); P.bench(b.x, b.z, a.face, 1.4, 0xb8b4a8); const k = L(a, -1.6, d / 2 + 1.4); P.crates(k.x, k.z, 1); });
    P.pool(L(a, 0, d / 2 + 2).x, L(a, 0, d / 2 + 2).z, 6, 0xffd9a0, 0.6); lightSpot(L(a, -2, d / 2 + 1.5), 2.4, 0xffe0b0, 18, 15);
  }
  // --- chain-link gate, concrete drive with two cars, old brown two-storey house at the back
  {
    gate(p(-26.3, -3.95), p(-20.8, -3.95), 'chain', 1.25, 0xc8ccd0, { cut: true, step: 1.8 }); for (const x of [-26.3, -23.5, -20.8]) K.box(M.metal, 0.06, 1.3, 0.06, x, 0, p(x, -3.95).z, { c: 0xb8bcc0 });
    rect(M.conc, -26.4, -24, -20.9, -3.4, 0xcdc8bc, 0.02);
    P.car(-24.9, p(-24.9, -8.5).z, 0.02, 'sedan', 0x5a5c62); { const q = p(-22.4, -10.5); P.car(q.x, q.z, 0.0, 'pickup', 0xc8ccd0); K.nc(() => K.box(M.fabric, 1.7, 0.5, 2.2, q.x, 0.95, q.z - 0.2, { c: 0x6a8ac8, r: 0.15 })); }
    const a = fr(-25.5, -30.5, -1); B.house({ x: a.x, z: a.z, ry: a.face, w: 9.5, d: 11, fl: 2, gh: 3.0, fh: 2.9, c: 0xb9b2a4, up: 'teak', c2: 0x6a4a38, trim: 0x4a3024, upWin: ['shutter', 'shutterOpen'], front: { g: ['door', 'roller', 'louvre'], u: ['shutterOpen', 'shutter', 'shutter'] }, roof: { k: 'gable', m: 'corr', c: 0x8a5a48, h: 1.5, ov: 0.9 }, balc: 0x6a4a38 });
    K.nc(() => { const q = L(a, 1, 0, 0); K.cyl(M.metal, 0.02, 0.02, 2.6, q.x, 7.4, q.z, { n: 4, c: 0x9a9c9e }); for (let i = 0; i < 4; i++) K.box(M.metal, 1.2 - i * 0.2, 0.02, 0.02, q.x, 9.2 + i * 0.22, q.z, { c: 0x9a9c9e }); });
    wall(p(-20.7, -3.95), p(-20.7, -22), [['block', 0.9], ['pat', 0.6]], { c: GREY, mid: 3 });
    wall(p(-20.7, -3.95), p(-14.3, -3.95), [['block', 0.9], ['pat', 0.6]], { c: GREY, mid: 2.2 });
    rect(M.ground, -20.5, -20, -14.6, -4.1, 0xa89a70, 0.016);
    for (const [x, o, w2, h2] of [[-18.5, -5.6, 3.2, 2.6], [-16, -6.2, 3, 2.9], [-17.5, -9, 3.4, 3], [-15.8, -12, 2.6, 2.2]]) shrub(p(x, o), w2, h2, 'bush', pick([0x8ab050, 0x9cc060])); flowers({ x: -17.5, y: 2.2, z: p(-17.5, -5.4).z }, 1.3, 0xe04a3a, 12);
    P.tree(-18.6, p(-18.6, -15).z, 1.2, { kind: 'mango', nocol: true }); P.palm(-16.4, p(-16.4, -9.5).z, 3.6, { nocol: true, areca: true });
  }
  // --- long two-storey house: dark teak upper with cream shutters, light low gable, striped awning, red arched gate
  {
    const a = fr(-8.6, -17.6, -1), w = 17, d = 12;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 3.0, c: 0xbdbab2, up: 'teak', c2: 0x5a3626, trim: 0x4a2c20, front: { g: [null], u: [null] }, roof: { k: 'gable', m: 'corr', c: 0xd9d9d4, h: 1.5, ov: 1.3, barge: 0xf4f4f0 } });
    for (let i = 0; i < 4; i++) facade(a, i === 3 ? 'curtain' : 'creamShut', 3.9, 2.9, -6.2 + i * 4.15, 4.5, d / 2 + 0.04, { lit: i === 3, c: i === 3 ? 0xf4f0e6 : 0xffffff });
    for (let i = 0; i < 3; i++) facade(a, 'curtain', 4.2, 2.7, -3 + i * 4.6, 1.4, d / 2 + 0.035, { lit: true }); K.quad(M.fac, 1.0, 2.15, -6.6, 1.1, d / 2 + 0.03, { P: a.Pm, uv: FA.door });
    for (let i = 0; i < 4; i++) K.quad(GM, 3.6, 1.75, -4.7 + i * 3.6, 2.6, d / 2 + 0.8, { P: a.Pm, uv: U.awnGrey, rx: 1.12 }); for (const sx of [-6.5, -1.7, 3.1, 7.9]) K.box(M.metal, 0.05, 2.25, 0.05, sx, 0, d / 2 + 1.55, { P: a.Pm, c: 0xc8ccd0 });
    // west lean-to with outside stair, green roll awning
    K.add(B.roofUV(new THREE.BoxGeometry(3.4, 0.05, 6), M.corr), M.corr, M4(-w / 2 - 1.7, 3.5, 2, 0, a.Pm, 0, -0.12), 0xe6e6e2); K.quad(GM, 3.0, 0.9, -w / 2 - 1.6, 2.9, 5.1, { P: a.Pm, uv: U.awnGrey, c: 0x9fd0a8, rx: 0.6 });
    for (let i = 0; i < 8; i++) K.box(M.teak, 1.0, 0.06, 0.3, -w / 2 - 0.6, 0.35 + i * 0.36, 4.6 - i * 0.34, { P: a.Pm, c: 0x4a3024 });
    rect(M.conc, -19.5, -11.4, 0.4, -4.1, 0xc9c4b8, 0.018);
    K.nc(() => { for (const lx of [-3.6, -2.9]) { const q = L(a, lx, d / 2 + 2.2); K.box(M.paint, 0.5, 0.45, 0.5, q.x, 0, q.z, { c: 0xf4f4f0, r: 0.06 }); K.box(M.paint, 0.5, 0.45, 0.06, q.x, 0.45, q.z - 0.22, { c: 0xf4f4f0 }); } });
    // east: blue-tarp lean-to under a red tin roof, orange dish, drying rack
    const t = fr(-2.6, -8, -1); K.add(B.roofUV(new THREE.BoxGeometry(5, 0.05, 4), M.corr), M.corr, M4(0, 2.55, 0, 0, t.Pm, 0.16), 0xb8563e); tarp(t, 4.8, 2.1, 0, 1.25, 2.0); tarp(t, 3.8, 2.1, -2.4, 1.25, 0.2, { ry: PI / 2 });
    for (const lx of [-2.4, 2.4]) for (const lz of [-1.9, 1.9]) K.box(M.metal, 0.05, 2.6, 0.05, lx, 0, lz, { P: t.Pm, c: 0x8a8c8e });
    K.nc(() => { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12); g.rotateX(PI / 2); K.add(g, M.paint, M4(2.1, 2.2, 2.3, -0.5, t.Pm, -0.4), 0xe07a50); const q = L(t, -3.6, 3.2); for (const s of [-0.8, 0.8]) K.box(M.metal, 0.03, 1.5, 0.03, q.x + s, 0, q.z, { c: 0x8ab8d0 }); K.box(M.metal, 1.7, 0.03, 0.03, q.x, 1.5, q.z, { c: 0x8ab8d0 }); for (let i = 0; i < 6; i++) K.quad(M.fabric, 0.26, 0.6, q.x - 0.7 + i * 0.28, 1.15, q.z, { ry: PI / 2, c: pick([0x8a7a6a, 0x3a3a44, 0xb8c8d8, 0xf2f0ea, 0x5a6a8a]) }); });
    // fence: grey patterned wall, piers with lanterns, red arched gate
    wall(p(-14.3, -3.95), p(-13.9, -3.95), [['block', 1.5]], { c: GREY, posts: false }); for (const x of [-13.7, -9.3]) { post(p(x, -3.95), 1.7, GREY, 0.45); K.nc(() => { K.box(M.metal, 0.22, 0.3, 0.22, x, 1.8, p(x, -3.95).z, { c: 0x3a3a3a }); }); lamp({ x, z: p(x, -3.95).z }, 1.95, 0.1); }
    gate(p(-13.4, -4.0), p(-9.6, -4.0), 'gateRed', 1.7, 0xffffff, { step: 4 });
    wall(p(-9.0, -3.95), p(0.5, -3.95), [['block', 0.95], ['pat', 0.55]], { c: GREY, mid: 3.1 }); wall(p(0.7, -3.95), p(0.7, -45), [['block', 0.95], ['pat', 0.55]], { c: GREY, mid: 4 });
    lightSpot(L(a, 0, d / 2 + 2), 2.4, 0xfff0d0, 12, 14);
  }
  // --- lane 2.2: banana garden, terracotta fence with cream pickets, terracotta-fascia house
  {
    blockWall(p(3.7, -4.6), p(3.7, -45), 1.2);
    for (let i = 0; i < 9; i++) P.banana(rnd(4.6, 9.2), p(6, rnd(-22, -6)).z, rnd(1.1, 1.4)); rect(M.ground, 3.9, -24, 9.6, -4.3, 0x9aa868, 0.014);
    // fence: terracotta plinth, cream pickets between terracotta posts, lantern pier with a red mailbox
    run(p(3.8, -3.95), p(15.4, -3.95), 2.9, (x, z, len, ry) => { K.box(M.plaster, 0.18, 0.85, len, x, 0, z, { ry, c: TERRA }); K.quad(GM, len - 0.3, 0.85, x, 1.3, z, { ry: ry - PI / 2, uv: U.picket }); K.box(M.plaster, 0.2, 0.12, len, x, 1.72, z, { ry, c: TERRA }); });
    for (let i = 0; i <= 4; i++) post(p(3.8 + i * 2.9, -3.95), 1.9, TERRA, 0.32, false);
    post(p(15.7, -3.95), 1.7, TERRA, 0.5); K.nc(() => { const q = p(15.7, -3.95); K.box(M.metal, 0.26, 0.32, 0.26, q.x, 1.78, q.z, { c: 0x4a4038 }); K.box(M.paint, 0.36, 0.3, 0.3, q.x - 0.2, 0.9, q.z + 0.4, { c: 0xc83a30, r: 0.04 }); }); lamp(p(15.7, -3.95), 1.94, 0.1);
    gate(p(16, -3.95), p(18.4, -3.95), 'chain', 1.3, 0xc8ccd0, { cut: true });
    const a = fr(14.6, -11.6, -1), w = 10.6, d = 11, YL = 0xf0e0a8;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 1, gh: 3.0, c: YL, front: { g: ['glassFront', 'glass', 'glassFront'] }, roof: { k: 'mono', m: 'corr', c: 0x8a6a58, h: 0.7, ov: 0.3 } });
    K.box(M.plaster, w + 0.1, 0.9, d + 0.1, 0, 0, 0, { P: a.Pm, c: 0xd8845a });
    // veranda roof with the deep terracotta board fascia, brown posts, red tiled floor
    K.box(M.ceil, w + 1.4, 0.08, 3.2, 0, 2.62, d / 2 + 1.5, { P: a.Pm }); for (let i = 0; i < 5; i++) K.box(M.teak, w + 1.6, 0.24, 0.07, 0, 2.66 + i * 0.25, d / 2 + 3.12, { P: a.Pm, c: 0xc86a44, sw: true });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.box(M.teak, 0.07, 0.24, 3.3, s * (w / 2 + 0.78), 2.66 + i * 0.25, d / 2 + 1.5, { P: a.Pm, c: 0xc0623e });
    for (const sx of [-5.6, -1.9, 1.9, 5.6]) K.box(M.teak, 0.16, 2.62, 0.16, sx, 0, d / 2 + 2.9, { P: a.Pm, c: 0x8a5a40 }); K.box(M.conc, w + 1.2, 0.12, 3.1, 0, 0, d / 2 + 1.5, { P: a.Pm, c: 0xb85a44 });
    { const q0 = L(a, -5, d / 2 + 3.5), q1 = L(a, 4.5, d / 2 + 3.6); P.potRow(q0.x, q0.z, q1.x, q1.z, 9, 1.25); const b = L(a, 3.4, d / 2 + 1.2); P.bench(b.x, b.z, a.face, 1.5, 0x8a4a34); for (let i = 0; i < 5; i++) shrub(L(a, rnd(-5.5, -2), d / 2 + rnd(3.4, 5)), rnd(0.9, 1.5), rnd(1, 1.9), pick(['fern', 'bush']), 0xa8cc68); }
    // west side: black shade net lean-to with a striped awning and blue umbrellas
    K.nc(() => { K.quad(GM, 4.6, 3, -w / 2 - 1.6, 2.5, 2.5, { P: a.Pm, uv: U.net, rx: 1.3 }); K.quad(GM, 3.4, 0.9, -w / 2 - 1.3, 2.05, 4.6, { P: a.Pm, uv: U.awnGrey, rx: 0.6 }); }); P.umbrella(L(a, -7.8, 3.5).x, L(a, -7.8, 3.5).z, 0x3a6ac8, 1.1);
    // round brick planter with red flowers in the drive
    { const q = p(21.2, -6.2); K.cyl(M.brick, 1.1, 1.1, 0.35, q.x, 0, q.z, { n: 12, c: 0xc8785a }); shrub(q, 1.8, 1.4, 'flower', 0xffffff); flowers({ x: q.x, y: 0.7, z: q.z }, 0.9, 0xe0382a, 16); const j = p(20.4, -5); K.nc(() => K.cyl(M.paint, 0.3, 0.22, 0.5, j.x, 0, j.z, { n: 9, c: 0x8a3a44 })); }
    rect(M.conc, 18.5, -30, 26, -3.4, 0xcbc6ba, 0.018);
    P.pool(L(a, 0, d / 2 + 2).x, L(a, 0, d / 2 + 2).z, 6, 0xffd9a0, 0.5); lightSpot(L(a, 0, d / 2 + 2), 2.3, 0xffe0b0, 14, 14);
    // terracotta wall with cream block band; black shade-net frames and the white-roofed shed behind
    wall(p(26.1, -3.95), p(31.6, -3.95), [[null, 0.85, TERRA], ['petal', 0.45, 0xffffff], [null, 0.12, TERRA]], { c: TERRA, cap: false, step: 1.8, mid: 2.75 }); wall(p(31.6, -3.95), p(31.6, -30), [['block', 1.5]], { c: GREY, posts: false, step: 1.9 });
    const n = fr(27.4, -8.6, -1); K.nc(() => { for (const lx of [-3.6, 0, 3.6]) for (const lz of [-3, 3]) K.box(M.metal, 0.07, 3.5, 0.07, lx, 0, lz, { P: n.Pm, c: 0x7a4a3a }); for (const lz of [-3, 3]) K.box(M.metal, 7.3, 0.06, 0.06, 0, 3.45, lz, { P: n.Pm, c: 0x7a4a3a }); K.quad(GM, 7.6, 4.2, 0, 3.3, -0.6, { P: n.Pm, uv: U.net, rx: 1.45 }); K.quad(GM, 7.2, 2.6, 0.2, 1.7, 3.4, { P: n.Pm, uv: U.net, rx: 0.5 }); K.quad(GM, 3.2, 2.4, -3.9, 2.4, 0, { P: n.Pm, uv: U.net, ry: PI / 2, rx: 0.2 }); });
    const s = fr(27.8, -18.5, -1); B.house({ x: s.x, z: s.z, ry: s.face, w: 7.4, d: 12, fl: 1, gh: 3.0, c: 0xd8d6d0, far: true, roof: { k: 'gableF', m: 'corr', c: 0xe6e6e2, h: 1.1, ov: 0.4 } });
    P.tree(24.5, p(24.5, -27).z, 1.6, { kind: 'rain', nocol: true, far: true });
  }
  // --- lane 33.2; orchard behind the oval-block wall, bow-tie gate, bungalow at the back
  {
    wall(p(34.8, -3.95), p(34.8, -40), [['block', 1.5]], { c: GREY, posts: false, step: 1.9 }); laneSign(p(35.6, -3.8), 0); laneSign(p(35.6, -3.78), PI);
    wall(p(34.8, -3.95), p(49.3, -3.95), [['block', 0.75], ['oval', 0.6]], { c: 0xa9a498, mid: 2.9 });
    for (const x of [49.5, 54.6]) post(p(x, -3.95), 1.75, 0x9a958a, 0.5); gate(p(49.8, -4.0), p(54.3, -4.0), 'gateBow', 1.5, 0xffffff, { step: 4.5 });
    wall(p(54.9, -3.95), p(61, -3.95), [['block', 0.75], ['oval', 0.6]], { c: 0xa9a498, mid: 3 });
    rect(M.ground, 35, -34, 61, -4.1, 0xb39a72, 0.016); poly(M.conc, [p(49.6, -4.1), p(54.4, -4.1), p(52, -22), p(46, -22)], 0.02, 0xc4bfb2);
    for (const [x, o, sc] of [[37.5, -9, 1.0], [42, -8, 1.15], [46.3, -9.5, 1.0], [39, -15, 1.1], [44, -16, 1.2], [57.5, -8.5, 1.3], [58.5, -16, 1.2], [36.8, -22, 1.2]]) P.tree(x, p(x, o).z, sc, { kind: 'mango', nocol: true, c: pick([0x6fa83a, 0x7ab040, 0x88b848]) });
    for (const [x, o] of [[53.8, -8.5], [55.2, -11], [48, -13]]) shrub(p(x, o), 2.6, 2.3, 'bush', x > 50 ? 0xd88a4a : 0x98bc58);
    { const t = p(52.6, -12.5); P.table(t.x, t.z, 0.2, 1.6, 0.7, 0xc8763a); P.bench(t.x, t.z + 0.8, 0.2, 1.6, 0xc8763a); }
    const a = fr(45, -27.5, -1); B.house({ x: a.x, z: a.z, ry: a.face, w: 11, d: 10, fl: 1, gh: 3.1, c: 0xf0e8d6, hood: true, front: { g: ['glassFront', 'glass', 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0x7a5244, h: 2.0, ov: 0.8 } });
    B.gable(M4(-2, 3.1, 5.6, PI / 2, a.Pm), 2.4, 5, 1.2, 0.4, M.tile, 0x7a5244, M.plaster, 0xf0e8d6); for (const sx of [-4.2, 0.2]) K.box(M.plaster, 0.25, 3.1, 0.25, sx, 0, 6.6, { P: a.Pm, c: 0xf0e8d6 });
    back(57.5, -43, 10, 10, 2, 0xf4f2ee, 'hip', 0x4a6aa8); P.car(51, p(51, -30).z, 0.1, 'sedan', 0xb02a2a);
    K.nc(() => { const q = p(44.6, -3.55); K.box(M.paint, 0.36, 0.6, 0.22, q.x, 2.2, q.z - 0.12, { c: 0x4a9ac8 }); });
  }
  // --- far back row behind the north side
  { for (const [x, o, w, d, fl, c, k, rc] of [[-66, -42, 12, 9, 1, 0xe8e2d4, 'gable', 0x8a5a4a], [-55, -41, 11, 9, 2, 0xf0ece2, 'gable', 0xd6d4cc], [-27, -50, 9, 12, 1, 0xd8d0c0, 'gable', 0x6a6c70], [-9, -40, 14, 7, 1, 0xe6e2d8, 'gable', 0xd9d9d4], [-7, -56, 14, 8, 1, 0xe8dcc8, 'gable', 0xb8926a], [15, -42, 6, 11, 1, 0xf0e8d0, 'gableF', 0xd8c8a0], [39, -52, 10, 11, 1, 0xe0dcd0, 'hip', 0x5a4a44], [-95, -52, 9, 9, 1, 0xf0ece4, 'hip', 0xa84a3a]]) back(x, o, w, d, fl, c, k, rc); for (const [x, o] of [[-48, -60], [8, -52], [24, -50], [50, -62], [-12, -68], [-70, -58]]) P.tree(x, p(x, o).z, 1.5, { far: true, nocol: true, kind: 'rain' }); }

  /* =====================================================================
     SOUTH SIDE, west to east
     ===================================================================== */
  // --- white two-storey with orange bands and a brown tiled roof; red-fascia lean-to carport with tarps
  {
    const a = fr(-85.6, 14, 1), w = 10.2, d = 9, ORB = 0xe09a6a;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.1, fh: 3.1, c: 0xf4f0e6, trim: ORB, front: { g: [null], u: ['glass', 'ac', 'glass', 'ac'] }, roof: { k: 'gable', m: 'tile', c: 0x7a5a4a, h: 2.1, ov: 0.9, barge: ORB } });
    for (const sx of [-w / 2, 0, w / 2]) K.box(M.paint, 0.12, 3.1, 0.06, sx * 0.99, 3.1, d / 2 + 0.03, { P: a.Pm, c: ORB }); K.box(M.paint, w + 0.1, 0.4, d + 0.1, 0, 5.85, 0, { P: a.Pm, c: 0xf0d8c0 });
    // lean-to: red corrugated fascia, posts, vent-block side wall, blue + white tarps, cage
    K.add(B.roofUV(new THREE.BoxGeometry(w + 0.6, 0.05, 5), M.corr), M.corr, M4(0, 3.0, d / 2 + 2.4, 0, a.Pm, 0.1), 0x9a3a32); K.box(M.corr, w + 0.6, 0.5, 0.05, 0, 2.5, d / 2 + 4.85, { P: a.Pm, c: 0xb8322c });
    for (const sx of [-5, -1.5, 2, 5]) K.box(M.metal, 0.07, 2.6, 0.07, sx, 0, d / 2 + 4.7, { P: a.Pm, c: 0x8a8c8e });
    K.wall(M.plaster, 0.16, 2.3, 5, w / 2 + 0.1, 0, d / 2 + 2.4, { P: a.Pm, c: 0xf4f0e6 }); K.quad(GM, 3.4, 0.6, w / 2 + 0.2, 1.75, d / 2 + 2.4, { P: a.Pm, ry: PI / 2, uv: U.oval, c: 0xf6f2e8 }); K.box(M.corr, 0.05, 0.6, 5, w / 2 + 0.1, 2.3, d / 2 + 2.4, { P: a.Pm, c: 0xb8322c });
    tarp(a, 6.2, 1.0, -1.9, 2.05, d / 2 + 4.9); tarp(a, 4.4, 1.6, 3, 1.9, d / 2 + 5.3, { cell: 'awnGrey', c: 0xf2f0ec, rx: -0.9 });
    K.nc(() => { K.quad(M.cut, 4.6, 1.9, 2.8, 1.0, d / 2 + 4.4, { P: a.Pm, uv: CUT.chain, c: 0xb8bcc0 }); K.box(M.paint, 1.9, 0.6, 0.9, 3, 0.3, d / 2 + 2.6, { P: a.Pm, c: 0xf2efe6, r: 0.1 }); K.box(M.paint, 0.5, 1.2, 0.3, -0.4, 0, d / 2 + 5.2, { P: a.Pm, c: 0xe8602a }); });
    { const q = L(a, -2.6, d / 2 + 2.4); P.car(q.x, q.z, a.face, 'pickup', 0x9a9ca0); } rect(M.conc, -90.8, 4, -77, 9.6, 0xbdb8ac, 0.018);
    for (const [x, o, h] of [[-90.2, 5.2, 5.2], [-89.5, 6, 4.4], [-90.4, 6.6, 3.6]]) P.palm(x, p(x, o).z, h, { nocol: true, areca: true }); P.potRow(-89.6, p(-89.6, 4.4).z, -88, p(-88, 4.6).z, 4, 1.2);
    K.nc(() => { const q = p(-87.6, 5.6); K.box(M.paint, 0.9, 0.5, 0.5, q.x, 0, q.z, { c: 0xf4f2ee, r: 0.08 }); });
    // rear block along the lane
    const b = fr(-85.6, 27, 1); B.house({ x: b.x, z: b.z, ry: b.face, w: 10.2, d: 14, fl: 2, gh: 3.1, fh: 3.1, c: 0xf4f0e6, trim: ORB, far: true, roof: { k: 'gableF', m: 'tile', c: 0x7a5a4a, h: 1.9, ov: 0.8 } });
    P.pool(L(a, 0, d / 2 + 3).x, L(a, 0, d / 2 + 3).z, 6, 0xffe0b0, 0.5); lightSpot(L(a, 0, d / 2 + 3), 2.4, 0xfff0d8, 12, 14);
  }
  // --- oval-block wall, chain-link gate, old stilt house, tarp shelter, long stilt house; tall grey wall
  {
    wall(p(-80.4, 3.95), p(-74.6, 3.95), [['block', 0.8], ['oval', 0.75, 0xd8c8b0]], { c: GREY, mid: 2.9 }); blockWall(p(-77.2, 4.1), p(-77.2, 22), 1.3);
    gate(p(-74.4, 3.95), p(-68.6, 3.95), 'chain', 1.5, 0xc0c4c8, { cut: true, step: 1.9 }); for (const x of [-74.4, -71.5, -68.6]) K.box(M.metal, 0.06, 1.55, 0.06, x, 0, p(x, 3.95).z, { c: 0xb0b4b8 });
    K.quad(GM, 0.9, 0.6, -67.9, 1.5, p(-67.9, 3.7).z, { ry: PI, uv: U.laneSign, c: 0xa8c8f0 });
    rect(M.ground, -77, 4.1, -51, 30, 0xb8a888, 0.016);
    const a = fr(-75.8, 16.5, 1); B.house({ x: a.x, z: a.z, ry: a.face, w: 7.6, d: 8, fl: 2, gh: 1.9, fh: 2.7, stilts: true, c: 0x8a7460, up: 'teak', c2: 0x7a6452, trim: 0x5a4636, upWin: ['shutterOpen', 'shutter'], roof: { k: 'gableF', m: 'corr', c: 0x7a7670, h: 1.3, ov: 1.0 } });
    for (let i = 0; i < 6; i++) K.box(M.teak, 0.9, 0.05, 0.28, 2.4, 0.3 + i * 0.3, 5.8 - i * 0.3, { P: a.Pm, c: 0x6a5646 });
    // shelter with green + blue tarps
    const s = fr(-66, 8.4, 1); K.add(B.roofUV(new THREE.BoxGeometry(6.5, 0.05, 3.6), M.corr), M.corr, M4(0, 2.5, 0, 0, s.Pm, 0.1), 0xb8b6ae); for (const lx of [-3, 3]) for (const lz of [-1.6, 1.6]) K.box(M.teak, 0.08, 2.5, 0.08, lx, 0, lz, { P: s.Pm, c: 0x6a5646 });
    tarp(s, 3.4, 1.7, -1.4, 1.3, 1.8, { c: 0x5aa87a }); tarp(s, 2.6, 1.6, 2.2, 1.2, 1.9, { rx: -0.3 }); tarp(s, 3, 0.9, -4.2, 1.7, 0.6, { c: 0x4ab880, ry: 0.5, rx: -0.6 });
    const l = fr(-61.5, 19.5, 1); B.house({ x: l.x, z: l.z, ry: l.face, w: 12.5, d: 7, fl: 2, gh: 2.0, fh: 2.7, stilts: true, c: 0x8a7460, up: 'teak', c2: 0x6e5646, trim: 0x4a382c, upWin: ['shutterOpen', 'shutter', 'shutter'], roof: { k: 'gable', m: 'corr', c: 0x8a5e4c, h: 1.3, ov: 1.0 } });
    K.box(M.teak, 6.5, 0.1, 1.6, -3, 2.0, 4.3, { P: l.Pm, c: 0x6a5646 }); K.quad(M.cut, 6.5, 0.85, -3, 2.5, 5.08, { P: l.Pm, uv: CUT.rail, c: 0xd8d2c4 }); for (let i = 0; i < 6; i++) K.box(M.teak, 0.9, 0.05, 0.28, 0.9, 0.3 + i * 0.3, 6.6 - i * 0.3, { P: l.Pm, c: 0x6a5646 });
    for (const [x, o, w2, h2] of [[-70.5, 9, 2.4, 1.8], [-63, 11.5, 2.8, 2], [-58.5, 9.5, 2.2, 1.6], [-72.5, 6.5, 2, 1.2]]) shrub(p(x, o), w2, h2, pick(['bush', 'fern']), 0xa0c060); P.banana(-60.2, p(-60.2, 10.5).z, 1.2);
    wall(p(-68.4, 3.95), p(-57.3, 3.95), [['block', 1.35], ['pat', 0.5]], { c: 0xb0ab9e, mid: 2.8 });
    // red wrought-iron gate into the dirt back lot (pickup under a blue tarp, old houses behind)
    for (const x of [-57.1, -51.2]) { post(p(x, 3.95), 1.75, 0xdcd6c8, 0.3); } gate(p(-56.9, 3.95), p(-51.4, 3.95), 'gateRed', 1.55, 0xffffff, { step: 2.75 });
    { const q = p(-52.3, 12.5); P.car(q.x, q.z, PI + 0.1, 'pickup', 0x8a8c90); K.nc(() => K.box(M.fabric, 2.0, 0.7, 2.6, q.x, 1.0, q.z + 0.8, { c: 0x3a7ad0, r: 0.2 })); shrub(p(-55.5, 9), 2.6, 1.9, 'bush', 0x8ab050); }
    back(-56, 36, 9, 8, 2, 0x7a6452, 'gable', 0x8a5a48); back(-45, 40, 9, 7, 2, 0x6a5646, 'gable', 0x9a5e4a); back(-70, 38, 10, 9, 2, 0x8a7460, 'gable', 0x8a5a48); back(-63.5, 31, 6, 5, 1, 0xe0dcd0, 'gable', 0xe6e6e2);
  }
  // --- weathered teak two-storey: pale blue-grey ground floor, lattice door, rusty awning with a green valance
  {
    const a = fr(-45.6, 12.2, 1), w = 9.6, d = 11, WD = 0xa8957e;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 3.1, c: 0xb9c6cc, up: 'teak', c2: WD, trim: 0x8a7a66, jetty: 0.2, front: { g: ['shutter', 'foldGate'], u: [null] }, roof: { k: 'gable', m: 'corr', c: 0x9a8a7c, h: 1.6, ov: 1.1, barge: 0x8a7a66 } });
    boards(a, w + 0.4, d + 0.4, 3.05, 3.0, 0xffffff);
    K.add(B.roofUV(new THREE.BoxGeometry(w + 0.6, 0.05, 1.9), M.corr), M.corr, M4(0, 2.95, d / 2 + 1.0, 0, a.Pm, 0.3), 0x9a6a54); K.quad(GM, w + 0.6, 0.42, 0, 2.48, d / 2 + 1.92, { P: a.Pm, uv: [U.valGreen[0], U.valGreen[1], U.valGreen[2], U.valGreen[3]] });
    // lean-to on the east side (local -x = east here)
    K.box(M.corr, 2.6, 2.3, 7, -w / 2 - 1.3, 0, 0.5, { P: a.Pm, c: 0x8aa08a }); K.add(B.roofUV(new THREE.BoxGeometry(3, 0.05, 7.6), M.corr), M.corr, M4(-w / 2 - 1.4, 2.6, 0.5, 0, a.Pm, 0, 0.18), 0x9a6a54);
    gate(p(-51, 3.95), p(-45.6, 3.95), 'chain', 1.3, 0xb85a48, { cut: true, step: 1.8 }); for (const x of [-51, -48.3, -45.6]) K.box(M.metal, 0.06, 1.35, 0.06, x, 0, p(x, 3.95).z, { c: 0xa84a3c });
    wall(p(-45.4, 3.95), p(-36.2, 3.95), [['block', 1.3], ['pat', 0.5]], { c: 0xb0ab9e, mid: 3 });
    rect(M.conc, -51, 4.1, -40.6, 6.6, 0xbdb8ac, 0.018);
  }
  // --- overgrown lot with bananas, chain-link gate, grey timber house with white multi-pane windows
  {
    rect(M.ground, -38.4, 4.1, -30.6, 30, 0x8fa860, 0.016); blockWall(p(-38.5, 6), p(-38.5, 26), 1.0);
    for (let i = 0; i < 12; i++) shrub(p(rnd(-38, -31), rnd(5, 22)), rnd(1.6, 3), rnd(1.2, 2.2), pick(['bush', 'grass', 'fern']), pick([0x98bc58, 0x8ab050, 0xb0cc68]));
    K.nc(() => { const q = p(-37.2, 5.3); for (let i = 0; i < 9; i++) P.leafStrip('frond', V(q.x, 0.9, q.z), i / 9 * 6.283, 1.2, 0.4, 0.7, 1.2, 0x9a3a54, 3); K.cyl(M.bark, 0.05, 0.07, 0.9, q.x, 0, q.z, { n: 5 }); });
    for (const [x, o] of [[-34.6, 6.5], [-33, 7.8], [-31.6, 6], [-32.4, 10]]) P.banana(x, p(x, o).z, 1.4); P.tree(-36, p(-36, 16).z, 1.5, { kind: 'rain', nocol: true }); P.tree(-33.5, p(-33.5, 24).z, 1.3, { kind: 'mango', nocol: true, far: true });
    gate(p(-36, 3.95), p(-30.6, 3.95), 'chain', 1.5, 0xc0c4c8, { cut: true, step: 1.8 }); for (const x of [-36, -33.3, -30.6]) K.box(M.metal, 0.06, 1.55, 0.06, x, 0, p(x, 3.95).z, { c: 0xb0b4b8 });
    wall(p(-30.4, 3.95), p(-14.7, 3.95), [['block', 0.7], ['pat', 0.95]], { c: 0xaaa598, mid: 3.1, ph: 0.25 });
    const a = fr(-26.4, 14, 1), w = 8.6, d = 10, MR = 0xa8484a;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.0, fh: 3.1, c: 0xf0e6d2, up: 'teak', c2: 0x9a948e, trim: 0xe8e4dc, front: { g: ['shopOpen', 'door'], u: [null] }, roof: { k: 'gableF', m: 'corr', c: 0x8a8884, h: 1.5, ov: 1.2, barge: 0x6a6660 } });
    for (const sx of [-2.15, 2.15]) facade(a, 'paneWin', 4.3, 3.0, sx, 4.55, d / 2 + 0.03);
    for (const sx of [-4.1, -1.2, 1.6, 4.1]) K.box(M.paint, 0.36, 3.0, 0.14, sx, 0, d / 2 + 0.06, { P: a.Pm, c: MR }); K.box(M.paint, w, 0.8, 0.1, 0, 0, d / 2 + 0.05, { P: a.Pm, c: MR });
    for (let i = 0; i < 3; i++) K.quad(GM, 3, 1.6, -3 + i * 3, 2.55, d / 2 + 0.72, { P: a.Pm, uv: U.awnBlue, rx: 1.1 });
    rect(M.ground, -30.4, 4.1, -21.5, 9.4, 0xb8a888, 0.016); { const b = L(a, 1.5, d / 2 + 1.6); P.bench(b.x, b.z, a.face, 1.8, 0x7a5a44); P.potRow(L(a, -3, d / 2 + 1).x, L(a, -3, d / 2 + 1).z, L(a, -1, d / 2 + 1.2).x, L(a, -1, d / 2 + 1.2).z, 3, 1.1); }
    lightSpot(L(a, 0, d / 2 + 2), 2.3, 0xffe0b0, 12, 13);
  }
  // --- weathered timber house with a rusty lean-to, mesh dish and bougainvillea; timber-post carport with an old sedan
  {
    const a = fr(-17.6, 15.5, 1), w = 7.6, d = 11;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 2.9, fh: 2.9, c: 0xa89a88, up: 'teak', c2: 0xa08a74, trim: 0x7a6a58, wall: 'teak', front: { g: [null, 'shutter'], u: [null] }, roof: { k: 'gableF', m: 'corr', c: 0x8a8478, h: 1.5, ov: 1.0 } });
    boards(a, w + 0.04, d + 0.02, 2.95, 2.8, 0xf0e8dc);
    K.add(B.roofUV(new THREE.BoxGeometry(w + 1.6, 0.05, 4.6), M.corr), M.corr, M4(0.4, 2.55, d / 2 + 2.1, 0, a.Pm, 0.2), 0x9a6650); for (const sx of [-3.6, 0.4, 4.4]) K.box(M.teak, 0.1, 2.1, 0.1, sx, 0, d / 2 + 4.1, { P: a.Pm, c: 0x6a5646 });
    tarp(a, 5.2, 1.5, 1.2, 1.0, d / 2 + 4.15, { cell: 'awnGrey', c: 0xf4f2ee }); dish(L(a, -2.6, d / 2 + 3), 3.4, 1.0, a.face + 0.5, 0x5a5c60);
    shrub(L(a, 0.5, d / 2 + 5.3), 2.6, 1.7, 'bush', 0x6fa040); flowers({ x: L(a, 0.5, 0).x, y: 1.35, z: L(a, 0.5, d / 2 + 5.3).z }, 1.1, 0xe04838, 16);
    // carport (east of the house): timber posts, dark low gable, old blue-grey sedan
    const c = fr(-11.8, 8, 1); for (const lx of [-2.6, 2.6]) for (const lz of [-3.3, 0, 3.3]) K.box(M.teak, 0.2, 2.5, 0.2, lx, 0, lz, { P: c.Pm, c: 0x6a5646 });
    B.gable(M4(0, 2.5, 0, 0, c.Pm), 6.2, 7.6, 1.1, 0.5, M.tile, 0x5a4a44, null); K.box(M.teak, 5.4, 0.16, 0.16, 0, 2.4, 3.3, { P: c.Pm, c: 0x6a5646 });
    P.car(c.x, c.z + 0.4, c.face, 'sedan', 0x8a9aaa); rect(M.conc, -14.6, 3.4, -9.2, 12, 0xbdb8ac, 0.018);
    tarp(c, 2.6, 2.0, 3.0, 1.3, 3.2, { cell: 'awnGrey', c: 0x9ac8e8, ry: 0.3, rx: -0.4 });
    gate(p(-14.5, 3.95), p(-9.4, 3.95), 'chain', 1.45, 0xc0c4c8, { cut: true, step: 1.7 }); for (const x of [-14.5, -9.4]) post(p(x, 3.95), 1.6, 0xaaa598, 0.4);
  }
  // --- white oval-block fence + clipped hedge, black gate, pale-blue house with a grey tiled hip roof; flat-roof shed
  {
    run(p(-9.1, 3.95), p(2.9, 3.95), 2.4, (x, z, len, ry) => { K.box(M.plaster, 0.16, 0.3, len, x, 0, z, { ry, c: 0xf2ecd8 }); K.quad(GM, len, 1.1, x, 0.85, z, { ry: ry - PI / 2, uv: U.oval, c: 0xf6f0de }); K.box(M.plaster, 0.18, 0.06, len, x, 1.4, z, { ry, c: 0xf2ecd8 }); K.quad(M.cut, len, 0.42, x, 1.68, z, { ry: ry - PI / 2, uv: CUT.rail, c: 0x3a3a3c }); });
    for (let i = 0; i <= 5; i++) post(p(-9.1 + i * 2.4, 3.95), 1.95, 0xf2ecd8, 0.34);
    K.nc(() => { const h = fr(-0.6, 5.3, 1); K.box(M.leaf, 8.6, 2.7, 1.3, 0, 0, 0, { P: h.Pm, c: 0x7fae44, r: 0.3 }); }); for (const x of [-7.6, -6.2]) drac(p(x, 5.4), 2.4);
    for (const x of [3.1, 7.3]) post(p(x, 3.95), 2.1, 0xf2ecd8, 0.5); gate(p(3.5, 6.4), p(6.9, 6.4), 'gateBlack', 1.8, 0xffffff, { step: 3.4 }); for (const x of [3.3, 7.1]) wall(p(x, 3.95), p(x, 6.4), [[null, 0.3, 0xf2ecd8], ['oval', 1.1, 0xf6f0de]], { c: 0xf2ecd8, posts: false });
    rect(M.pave, 3.3, 3.3, 7.1, 22, 0xb8a898, 0.02);
    const a = fr(-4.6, 23, 1), w = 14.5, d = 17, BL = 0xcfdde6;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.2, fh: 3.1, c: BL, hood: true, upWin: ['shutter', 'glass', 'glass'], front: { g: ['glass', 'door', 'glass', 'glass'], u: ['shutter', 'glass', 'shutter', 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0x8a8a88, h: 2.2, ov: 0.9 } });
    rect(M.ground, -9, 4.1, 3.2, 14.4, 0x8aa458, 0.016); P.tree(-2.2, p(-2.2, 8).z, 1.5, { kind: 'rain', nocol: true }); P.tree(-7.5, p(-7.5, 10).z, 1.3, { kind: 'mango', nocol: true }); flowers({ x: -6.5, y: 5.2, z: p(-6.5, 9).z }, 1.6, 0xe86a3a, 10);
    // flat-roofed open shed with a gravel pile
    const s = fr(8.6, 11, 1); for (const lx of [-3.4, 3.4]) for (const lz of [-3.6, 3.6]) K.box(M.teak, 0.16, 2.5, 0.16, lx, 0, lz, { P: s.Pm, c: 0x6a5244 }); K.add(B.roofUV(new THREE.BoxGeometry(7.6, 0.12, 8.2), M.corr), M.corr, M4(0, 2.56, 0, 0, s.Pm, 0.03), 0x5a4a44); K.wall(M.conc, 7, 1.9, 0.16, 0, 0, -3.6, { P: s.Pm, c: 0xc9c2b2 });
    K.nc(() => K.sph(M.ground, 1.5, L(s, 0, 0.5).x, 0, L(s, 0, 0.5).z, { n: 9, m: 5, half: true, sc: [1, 0.5, 1], c: 0xd8cdb0 }));
  }
  // --- old patterned wall with dark-blue railing, blue sliding gate, lamp posts; yard with spirit houses, dracaena, mangoes
  {
    const seg = (x0, x1) => { run(p(x0, 3.95), p(x1, 3.95), 1.5, (x, z, len, ry) => { K.quad(GM, len, 1.15, x, 0.58, z, { ry: ry - PI / 2, uv: U.pat, c: 0xd9d4c6 }); K.box(M.plaster, 0.2, 0.07, len, x, 1.15, z, { ry, c: 0xc9c4b6 }); K.quad(GM, len, 0.62, x, 1.52, z, { ry: ry - PI / 2, uv: U.railBlue }); }); };
    seg(7.6, 10.7); seg(18.2, 22.4);
    for (const x of [10.9, 17.9]) { const q = p(x, 3.95); K.cyl(M.plaster, 0.2, 0.22, 1.75, q.x, 0, q.z, { n: 9, c: 0xc9c4b6 }); K.nc(() => K.cyl(M.metal, 0.14, 0.1, 0.12, q.x, 1.75, q.z, { n: 8, c: 0x3a3a3a })); lamp(q, 1.98, 0.14); }
    gate(p(11.2, 4.0), p(17.6, 4.0), 'gateBlue', 1.6, 0xffffff, { step: 3.2 });
    rect(M.ground, 7.4, 4.1, 26, 16, 0xbcb09a, 0.016);
    P.spiritHouse(19.6, p(19.6, 9.2).z, PI); P.spiritHouse(21, p(21, 9.6).z, PI); K.nc(() => { const q = p(18.6, 5.2); K.box(M.teak, 0.4, 0.3, 0.3, q.x, 0.8, q.z, { c: 0xb8824a }); K.box(M.teak, 0.05, 0.8, 0.05, q.x, 0, q.z, { c: 0x8a6a4a }); });
    drac(p(20.6, 5.6), 4.6); drac(p(22, 6.2), 4.2); drac(p(21.2, 7), 3.6);
    P.tree(13.4, p(13.4, 7.2).z, 1.25, { kind: 'mango', nocol: true }); P.tree(21.5, p(21.5, 12.5).z, 1.8, { kind: 'rain', nocol: true }); P.tree(15.5, p(15.5, 14).z, 1.7, { kind: 'mango', nocol: true });
    // cream two-storey house with a brown hip roof (behind the Inlamai sign)
    const a = fr(21.6, 26.5, 1), w = 12, d = 12;
    B.house({ x: a.x, z: a.z, ry: a.face, w, d, fl: 2, gh: 3.2, fh: 3.1, c: 0xefe6d0, hood: true, upWin: ['glass'], front: { g: ['glass', 'door', 'glass'], u: ['glass', 'glass', 'glass'] }, roof: { k: 'hip', m: 'tile', c: 0x6e4a3c, h: 2.1, ov: 0.9 } });
    B.awning(M4(-1, 3.2, d / 2, 0, a.Pm), 6, 2.6, 0.6, M.tile, 0x8a4a3c, { posts: 2, postH: 3.2, pc: 0xefe6d0 });
    K.nc(() => { for (let i = 0; i < 9; i++) K.quad(M.fabric, 0.3, 0.38, 1.2 + i * 0.55, 3.1 - Math.sin(i / 8 * PI) * 0.25, d / 2 + 2.6, { P: a.Pm, c: pick([0xd8382a, 0x2a62b8, 0xf2f0ea]) }); });
  }

  /* =====================================================================
     INLAMAI CAFÉ (friend's café): forecourt off the lane, sign, entrance cube, pavilion, garden, house at the back
     ===================================================================== */
  const pois = [];
  {
    const CR = 0xebe4d2, DK = 0x4a3a30, OL = 0x6f6a48;
    // forecourt (pale concrete parking)
    rect(M.conc, 24.9, 3.25, 49.2, 9.2, 0xd2ccbe, 0.022);
    // --- west corner: white-brick curved wall with grey bar fence; the cream box sign on two posts, across the lane edge
    { const a0 = p(22.6, 4.0), a1 = p(23.6, 3.7), a2 = p(24.7, 4.3); for (const [u, v] of [[a0, a1], [a1, a2]]) run(u, v, 2, (x, z, len, ry) => K.quad(GM, len, 0.95, x, 0.48, z, { ry: ry - PI / 2, uv: U.brickW })); gate(p(22.6, 4.7), p(24.7, 4.9), 'barGate', 1.35, 0xffffff, { step: 1.1 }); gate(p(22.5, 4.0), p(22.5, 6.5), 'barGate', 1.35, 0xffffff, { step: 1.2, solid: false });
      for (let i = 0; i < 5; i++) shrub(p(rnd(22.9, 24.5), rnd(5.2, 8.5)), rnd(1.2, 2), rnd(1.4, 2.3), 'bush', pick([0xb0c060, 0x98b850])); }
    {
      const s = fr(23.7, 5.6, 1, PI / 2); // sign plane across the lane: faces east and west
      for (const lx of [-1.0, 1.0]) K.box(M.paint, 0.13, 4.05, 0.13, lx, 0, 0, { P: s.Pm, c: 0xd8d0b8 });
      K.box(M.paint, 3.2, 1.5, 0.42, 0, 4.0, 0, { P: s.Pm, c: 0xd8cfb4, r: 0.03 }); for (const k of [1, -1]) K.quad(GL, 3.08, 1.4, 0, 4.75, k * 0.215, { P: s.Pm, uv: U.inlSign, ry: k > 0 ? 0 : PI });
      for (const lx of [-1.0, 1.0]) K.rod(M.metal, L(s, lx, 0, 3.1), L(s, lx * 0.2, 0, 4.0), 0.03, { n: 4, c: 0xd8d0b8 });
    }
    // --- north–south cream wall with the row of potted shrubs and the notice board
    { const a0 = p(24.9, 4.3), a1 = p(24.9, 9.6); K.wall(M.plaster, 0.25, 1.35, 5.3, 24.9, 0, (a0.z + a1.z) / 2, { c: CR, g: 0.12 }); col(24.9, (a0.z + a1.z) / 2, 0.3, 5.3, 0);
      K.nc(() => { for (let i = 0; i < 7; i++) { const q = p(25.45, 4.7 + i * 0.7); K.cyl(M.paint, 0.17, 0.13, 0.36, q.x, 0, q.z, { n: 8, c: 0x3a3a38 }); P._bush(q.x, q.z, 0.55, 1.7, 'bush', 0x9ab858, 0.3); } });
      const n = fr(25.6, 3.9, 1, -0.5); K.nc(() => { for (const lx of [-0.42, 0.42]) K.box(M.paint, 0.06, 1.9, 0.06, lx, 0, 0, { P: n.Pm, c: 0xe8e2d0 }); K.box(M.paint, 1.05, 0.06, 0.4, 0, 1.9, 0, { P: n.Pm, c: 0x6a6658 }); K.quad(GM, 0.8, 1.1, 0, 1.3, 0.04, { P: n.Pm, uv: U.notice }); }); }
    // --- entrance cube: cream render, grey sliding glass doors with blinds, three steps
    const e = fr(28.7, 11.4, 1);
    {
      K.box(M.conc, 3.7, 0.5, 3.7, 0, 0, 0, { P: e.Pm, c: 0xd8d2c2 }); K.wall(M.plaster, 3.7, 2.75, 3.6, 0, 0.5, 0, { P: e.Pm, c: CR, g: 0.08, r: 0.05 });
      K.box(M.paint, 2.52, 2.42, 0.08, 0, 0.5, 1.79, { P: e.Pm, c: 0x8c8e8c }); K.quad(GL, 2.4, 2.3, 0, 1.71, 1.84, { P: e.Pm, uv: U.inlDoor });
      for (let i = 0; i < 3; i++) K.box(M.conc, 3.1 + i * 0.25, 0.165, 0.42, 0.1, (2 - i) * 0.165, 2.02 + i * 0.4, { P: e.Pm, c: 0xcfc9ba, r: 0.02 });
      col(e.x, e.z, 3.7, 3.7, e.face); P.spill(L(e, 0, 3.4).x, L(e, 0, 3.4).z, e.face, 2.6, 2.4, 0xffe6c0, 0.8);
      // traffic cone, white round table, small white spirit shrine west of the steps
      K.nc(() => { const q = L(e, -2.0, 3.0); K.cone(M.paint, 0.14, 0.6, q.x, 0, q.z, { n: 8, c: 0xf2f0ea }); const t = L(e, 2.6, 2.4); K.cyl(M.paint, 0.42, 0.42, 0.04, t.x, 0.72, t.z, { n: 12, c: 0xf6f4ee }); K.cyl(M.paint, 0.05, 0.16, 0.72, t.x, 0, t.z, { n: 7, c: 0xf6f4ee }); });
      { const q = L(e, -3.0, 2.9); K.at(q.x, q.z, () => { K.cyl(M.plaster, 0.08, 0.1, 1.1, q.x, 0, q.z, { n: 8, c: 0xf6f4ee }); K.box(M.plaster, 0.7, 0.06, 0.7, q.x, 1.1, q.z, { ry: e.face, c: 0xf6f4ee }); K.box(M.paint, 0.4, 0.34, 0.4, q.x, 1.16, q.z, { ry: e.face, c: 0xfaf8f2 }); B.gable(M4(q.x, 1.5, q.z, e.face), 0.5, 0.56, 0.3, 0.07, M.paint, 0xe8e2d0, null); K.cone(M.gold, 0.03, 0.26, q.x, 1.8, q.z, { n: 5 }); }); const b = L(e, 3.3, 3.2); K.nc(() => K.cyl(M.paint, 0.3, 0.24, 0.5, b.x, 0, b.z, { n: 9, c: 0xd8d2c2 })); P.bush(b.x, b.z, 1.2, 1.6, 'bush', 0xc0b860, 0.4); }
    }
    // --- low cream walls W1 (with the name) and W2, slatted grey gate leaf between them; tall east wall, bar gates, bins, scooters
    const lowWall = (x0, x1, off, h = 1.3) => { const a = fr((x0 + x1) / 2, off, 1); K.wall(M.plaster, x1 - x0, h, 0.26, 0, 0, 0, { P: a.Pm, c: CR, g: 0.14, r: 0.03 }); col(a.x, a.z, x1 - x0, 0.3, a.face); return a; };
    { const a = lowWall(31.3, 37.4, 9.2); K.quad(GM, 1.25, 0.31, 2.2, 1.08, 0.14, { P: a.Pm, uv: U.inlName, c: 0xfaf4e6 }); K.nc(() => { for (const lx of [-0.4, -2.6]) K.box(M.paint, 0.09, 0.09, 0.05, lx, 0.85, 0.15, { P: a.Pm, c: 0x2a2a2a }); });
      const b = lowWall(38.9, 45.4, 9.2); K.nc(() => { for (const lx of [1.6, -1.4]) K.box(M.paint, 0.09, 0.09, 0.05, lx, 0.85, 0.15, { P: b.Pm, c: 0x2a2a2a }); });
      gate(p(37.6, 9.3), p(38.0, 8.1), 'barGate', 1.55, 0xd8d6cc, { step: 1.3, solid: false });
      K.wall(M.plaster, 0.26, 2.3, 5.4, 49.3, 0, p(49.3, 6.8).z, { c: CR, g: 0.14 }); col(49.3, p(49.3, 6.8).z, 0.3, 5.4, 0); K.wall(M.plaster, 3.8, 2.3, 0.26, 47.4, 0, p(47.4, 9.4).z, { c: CR, g: 0.14 }); lamp(p(49.3, 4.3), 2.48, 0.17);
      gate(p(45.5, 9.1), p(45.6, 5.6), 'barGate', 1.3, 0xd8d6cc, { step: 1.2, solid: false }); gate(p(45.7, 5.3), p(48.2, 4.6), 'barGate', 1.3, 0xd8d6cc, { step: 1.25 }); gate(p(45.8, 5.5), p(48.3, 4.8), 'barGate', 1.3, 0xd8d6cc, { step: 1.25, solid: false });
      for (let i = 0; i < 3; i++) { const q = p(46.6 + i * 0.85, 7.6); P.scooter(q.x, q.z, PI / 2 + rnd(-0.2, 0.2), pick([0x1e1e22, 0x2a4ac8, 0x8a8c90])); }
      { const q = p(46.1, 4.9); P.bin(q.x, q.z, 0, 0xf2c21b); } }
    // --- pavilion (roastery / bar): open dark posts under a low pale roof, turned ~20 deg off the lane like the real plot
    const TURN = 0.36, v = fr(35.6, 19.4, 1, TURN), pw = 9, pd = 15;
    {
      K.box(M.conc, pw + 0.4, 0.42, pd + 0.4, 0, 0, 0, { P: v.Pm, c: 0xd6d0c0, r: 0.04 });
      for (const lx of [-pw / 2 + 0.15, pw / 2 - 0.15]) for (let i = 0; i < 5; i++) K.box(M.teak, 0.15, 2.5, 0.15, lx, 0.42, -pd / 2 + 0.2 + i * (pd - 0.4) / 4, { P: v.Pm, c: DK });
      for (const lx of [-1.5, 1.5]) K.box(M.teak, 0.15, 2.5, 0.15, lx, 0.42, pd / 2 - 0.2, { P: v.Pm, c: DK });
      B.gable(M4(0, 2.95, 0, PI / 2, v.Pm), pd + 1.2, pw + 0.9, 0.75, 0.55, M.corr, 0xd9d0a8, M.teak, DK, { fascia: 0x3a2c24, ridge: 0xc9c098 });
      K.box(M.paint, pw + 1.9, 0.26, 0.08, 0, 2.72, pd / 2 + 1.12, { P: v.Pm, c: 0x3a2c24 }); K.box(M.teak, pw + 0.6, 0.06, pd + 0.8, 0, 2.9, 0, { P: v.Pm, c: 0x5a463a });
      // enclosed back part (dark timber + glass), bar counter, shelves, hanging lanterns along the front
      K.wall(M.teak, pw - 0.5, 2.5, 6.4, 0, 0.42, -pd / 2 + 3.5, { P: v.Pm, c: 0x5a4234, g: 0.1 }); B.row(M4(0, 0, -pd / 2 + 3.5, 0, v.Pm), pw - 0.5, 3.2, 0.42, ['glassLit', 'glassFront', 'glassLit'], 2.6, { nosill: true });
      K.box(M.teak, 5.2, 1.05, 0.8, -0.8, 0.42, 2.2, { P: v.Pm, c: 0x4a382c }); K.box(M.plaster, 5.4, 0.06, 0.95, -0.8, 1.47, 2.2, { P: v.Pm, c: 0xe8e0cc });
      K.nc(() => { for (const lx of [-2.4, -1.0, 0.6]) K.cyl(M.metal, 0.12, 0.14, 0.32, lx, 1.53, 2.2, { P: v.Pm, n: 8, c: 0xc8ccd0 }); for (let i = 0; i < 4; i++) { const q = L(v, 2.2 + (i % 2) * 1.3, 4.6 + (i >> 1) * 1.6); P._stool(q.x, q.z, 0x6a5040); } });
      for (let i = 0; i < 5; i++) { const q = L(v, -3.4 + i * 1.7, pd / 2 - 0.9, 2.2 - (i % 2) * 0.25); K.nc(() => K.cyl(M.metal, 0.008, 0.008, 0.75 + (i % 2) * 0.25, q.x, q.y + 0.2, q.z, { n: 3, c: 0x2a2a2a })); P.lampBall('warm', 0.21, q.x, q.y, q.z); }
      // taupe canvas awning down the east flank (local -x)
      B.awning(M4(-pw / 2 - 0.4, 2.75, 1.5, -PI / 2, v.Pm), 9, 2.3, 0.9, M.fabric, 0x8f887a, { brackets: false });
      { const c0 = L(v, 0, -pd / 2 + 3.5); col(c0.x, c0.z, pw - 0.5, 6.4, v.face); const c1 = L(v, -0.8, 2.2); col(c1.x, c1.z, 5.2, 0.8, v.face); }
      P.pool(L(v, 0, pd / 2).x, L(v, 0, pd / 2).z, 7, 0xffc880, 0.7); lightSpot(L(v, 0, 4), 2.5, 0xffd9a0, 26, 18, 1);
    }
    // --- garden east of the pavilion: lawn, stepping path, pergola with white canvas, tables, golden-shower tree
    {
      poly(M.ground, [p(38.6, 9.4), p(49.1, 9.4), p(49.4, 27), p(44, 27)], 0.018, 0x8fb058); K.nc(() => { for (let i = 0; i < 7; i++) { const q = p(38.3 + i * 0.25, 9.9 + i * 1.3); K.box(M.conc, 0.9, 0.04, 0.6, q.x, 0.02, q.z, { ry: v.face, c: 0xd8d2c2 }); } });
      const g = fr(45.2, 16.4, 1, TURN); for (const lx of [-1.9, 1.9]) for (const lz of [-1.9, 1.9]) K.box(M.metal, 0.09, 2.6, 0.09, lx, 0, lz, { P: g.Pm, c: 0x2e2a28 }); for (const lz of [-1.9, 1.9]) K.box(M.metal, 3.9, 0.08, 0.08, 0, 2.56, lz, { P: g.Pm, c: 0x2e2a28 }); for (const lx of [-1.9, 1.9]) K.box(M.metal, 0.08, 0.08, 3.9, lx, 2.56, 0, { P: g.Pm, c: 0x2e2a28 });
      K.nc(() => { K.box(M.fabric, 3.6, 0.03, 3.6, 0, 2.5, 0, { P: g.Pm, c: 0xf6f2e8 }); K.quad(M.fabric, 2.2, 1.5, 1.2, 1.85, -1.95, { P: g.Pm, c: 0xf6f2e8 }); });
      { const t = L(g, 0, 0); P.table(t.x, t.z, g.face, 1.4, 0.8, 0x9a7a58); for (const [lx, lz] of [[-0.9, 0.5], [0.9, -0.5], [0, 0.9]]) { const q = L(g, lx, lz); P.stool(q.x, q.z, 0x7a5a44); } const t2 = L(g, -3.6, -3.4); P.table(t2.x, t2.z, g.face, 1.0, 0.8, 0x9a7a58); P.stool(L(g, -4.4, -3.4).x, L(g, -4.4, -3.4).z, 0x7a5a44); }
      { const q = p(43.6, 11.4); P.tree(q.x, q.z, 0.8, { kind: 'mango', nocol: true, c: 0x9ab850, n: 4 }); flowers({ x: q.x, y: 3.6, z: q.z }, 1.3, 0xf2cc30, 22); } P.tree(40.2, p(40.2, 12).z, 0.75, { kind: 'mango', nocol: true, n: 4 }); P.tree(47.2, p(47.2, 20).z, 1.4, { kind: 'rain', nocol: true });
      // big tree and the pole at the east end of the forecourt
      P.tree(47.9, p(47.9, 5.0).z, 1.5, { kind: 'rain' });
    }
    // --- the café house at the back (Google pin): cream two-storey, wood-framed glass doors, timber balcony
    {
      const h = fr(41.5, 35.5, 1, TURN), w = 10.5, d = 15;
      K.at(h.x, h.z, () => {
      B.house({ x: h.x, z: h.z, ry: h.face, w, d, fl: 2, gh: 3.1, fh: 3.0, c: 0xefe7d6, hood: true, upWin: ['glass', 'glassLit'], front: { g: [null], u: [null] }, roof: { k: 'hip', m: 'tile', c: 0x8c8478, h: 2.0, ov: 1.1 } });
      K.quad(GL, w - 0.8, 2.6, 0, 1.36, d / 2 + 0.03, { P: h.Pm, uv: U.woodDoor }); K.quad(GL, w - 3.4, 2.4, 0, 4.4, d / 2 + 0.03, { P: h.Pm, uv: U.woodDoor, c: 0xe8dcc8 });
      K.box(M.teak, w + 0.3, 0.14, 1.7, 0, 3.0, d / 2 + 0.85, { P: h.Pm, c: 0xa8744c }); K.quad(GM, w + 0.3, 0.95, 0, 3.62, d / 2 + 1.68, { P: h.Pm, uv: U.balc }); for (const s of [-1, 1]) K.quad(GM, 1.7, 0.95, s * (w / 2 + 0.14), 3.62, d / 2 + 0.85, { P: h.Pm, uv: [U.balc[0], U.balc[1], U.balc[0] + (U.balc[2] - U.balc[0]) * 0.17, U.balc[3]], ry: PI / 2 });
      for (const sx of [-w / 2, -w / 6, w / 6, w / 2]) K.box(M.teak, 0.16, 6.2, 0.16, sx, 0, d / 2 + 1.62, { P: h.Pm, c: 0x9a6a46 });
      K.box(M.conc, w + 1, 0.16, 3, 0, 0, d / 2 + 1.5, { P: h.Pm, c: 0xd6d0c0 });
      });
      P.pool(L(h, 0, d / 2 + 3).x, L(h, 0, d / 2 + 3).z, 7, 0xffc880, 0.7); lightSpot(L(h, 0, d / 2 + 2.5), 2.6, 0xffd9a0, 24, 18);
      for (const [lx, lz] of [[-7.5, 4], [7, 2], [-8, -6]]) { const q = L(h, lx, lz); P.tree(q.x, q.z, 1.4, { kind: 'mango', nocol: true, far: true }); }
      back(48, 50, 6, 6, 1, 0xe8e2d4, 'gable', 0xcfcabc, TURN); back(33, 44, 7, 6, 1, 0xe0dcd0, 'gable', 0xd8d4c8, TURN);
    }
    // two cars on the forecourt (silver hatchback, white sedan), parked nose-in as in the survey
    P.car(33.4, p(33.4, 6.2).z, PI + 0.03, 'sedan', 0xb8bcc0); P.car(36.6, p(36.6, 6.4).z, PI - 0.02, 'sedan', 0xf2f2f0);
    lightSpot(p(34, 6.5), 3.2, 0xffe6c8, 22, 20, 1); P.pool(34, p(34, 7).z, 8, 0xffd9a8, 0.45);
    pois.push({ name: 'Inlamai', thai: 'อินละไม', x: 30.5, z: p(30.5, 5.5).z, r: 9 });
  }
  // --- school field east of Inlamai: low holed wall + green mesh fence, bar gate, blue sign, frangipani row, one tall tree
  {
    blockWall(p(49.6, 9.6), p(49.6, 40), 1.9, 0xa9a498);
    gate(p(49.8, 4.2), p(53.4, 4.2), 'barGate', 1.5, 0xc8c6bc, { step: 1.2 }); K.wall(M.conc, 3.4, 1.9, 0.18, 51.4, 0, p(51.4, 7.4).z, { c: 0xa9a498 });
    run(p(53.8, 3.95), p(61, 3.95), 3.6, (x, z, len, ry) => { K.box(M.plaster, 0.3, 0.2, len, x, 0, z, { ry, c: 0xdcd6c8 }); K.quad(GM, len, 0.45, x, 0.42, z, { ry: ry - PI / 2, uv: U.holes }); K.box(M.plaster, 0.34, 0.1, len, x, 0.64, z, { ry, c: 0xdcd6c8 }); });
    for (const x of [53.8, 57.4, 61]) { post(p(x, 3.95), 0.95, 0xdcd6c8, 0.5); }
    gate(p(53.8, 4.35), p(61, 4.35), 'chain', 1.85, 0x6a9a6a, { cut: true, step: 2.4, solid: false }); for (let x = 53.8; x <= 61; x += 2.4) K.box(M.metal, 0.06, 1.9, 0.06, x, 0, p(x, 4.35).z, { c: 0x9aa0a0 });
    { const q = p(54.9, 4.45); for (const s of [-0.7, 0.7]) K.box(M.metal, 0.04, 2.1, 0.04, q.x + s, 0, q.z, { c: 0x9aa0a0 }); K.quad(GM, 1.6, 0.8, q.x, 1.75, q.z - 0.03, { uv: U.blueSign, ry: PI }); }
    rect(M.ground, 49.8, 4.4, 61, 60, 0xa8a868, 0.014);
    P.tree(52.2, p(52.2, 8.2).z, 2.1, { kind: 'rain' }); for (const x of [56.2, 59.8]) P.tree(x, p(x, 8).z, 0.95, { kind: 'frangipani', c: 0x86a04a, nocol: true });
    for (const [x, o] of [[55, 22], [59, 30], [52, 34]]) P.tree(x, p(x, o).z, 1.4, { kind: 'rain', nocol: true, far: true });
  }
  // --- far back row behind the south side
  { for (const [x, o, w, d, fl, c, k, rc] of [[-88, 46, 9, 9, 1, 0xe8e2d4, 'gable', 0x8a5a48], [-30, 34, 8, 8, 1, 0xd8d0c0, 'gable', 0x8a5a48], [-18, 34, 8, 9, 2, 0x8a7460, 'gable', 0x9a5e4a], [-6, 46, 6, 14, 1, 0xd8e0e8, 'gable', 0x4a7a9a], [8, 34, 10, 9, 1, 0xe8e0d0, 'gable', 0x8a4a40]]) back(x, o, w, d, fl, c, k, rc); for (const [x, o] of [[-80, 44], [-40, 46], [-24, 48], [4, 52], [16, 46], [28, 50]]) P.tree(x, p(x, o).z, 1.6, { far: true, nocol: true, kind: 'rain' }); }

  /* =====================================================================
     POLES AND WIRES (north side), twin-pole transformer by the Lanna house
     ===================================================================== */
  {
    const poles = [];
    for (const [x, lampS, sp] of [[-98.6, 0], [-83.6, -1], [-60.6, 0, 1], [-40.2, -1, 2], [-19.6, 0], [0.4, -1, 2], [29.6, 0], [44.6, -1], [59.5, 0]]) {
      const a = IL.at(sAt(x)), q = p(x, -3.62); poles.push(P.pole(q.x, q.z, a.ry, { h: 9.4, lamp: lampS || undefined }));
      if (sp === 1) { const q2 = p(x - 2.2, -3.62); P.pole(q2.x, q2.z, a.ry, { h: 8.6 }); K.box(M.conc, 2.6, 0.2, 0.5, x - 1.1, 5.4, q.z, { c: 0xb9b4a8 }); K.box(M.paint, 0.9, 1.2, 0.7, x - 1.1, 5.6, q.z, { c: 0x9a9c98, r: 0.08 }); }
      if (sp === 2) K.nc(() => { for (const s of [-1, 1]) { const g = new THREE.ConeGeometry(0.28, 0.5, 10, 1, true); g.rotateZ(s * PI / 2); K.add(g, M.metal, M4(q.x + s * 0.4, 6.3, q.z + 0.1), 0x8a8c90); } });
    }
    P.stringLine(poles);
    const q = p(48.9, 4.2); P.pole(q.x, q.z, IL.at(sAt(48.9)).ry, { h: 8.8 });
  }

  return { pois, bounds: { minX: -100, maxX: 60, minZ: -905, maxZ: -735 } };
}
