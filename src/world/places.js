// Hand-built landmarks of the Phakong Rd test section (surveyed from Street View).
// World: X east, Z south. Phakong runs north (-Z); Mahawong crosses at about z = -340.
import * as THREE from 'three';
import { M4 } from './kit.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildPlaces(W) {
  const { K, M, CUT, FA, SG, DC, R, rnd, pick, col, B, P } = W;
  const { MW } = W.roads;
  const xW = (z) => W.pk(z, -8.1).x, xE = (z) => W.pk(z, 8.1).x;

  /* ================= wall / fence helpers ================= */
  const run = (ax, az, bx, bz, gaps, fn) => { // split a run by gaps [t0,t1] measured from a
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ry = Math.atan2(ux, uz);
    let t = 0; const gs = (gaps || []).slice().sort((a, b) => a[0] - b[0]).concat([[L, L]]);
    for (const [g0, g1] of gs) { if (g0 - t > 0.3) fn(ax + ux * t, az + uz * t, ax + ux * g0, az + uz * g0, g0 - t, ry); t = g1; }
  };
  function oldWall(ax, az, bx, bz, h, gaps) {
    run(ax, az, bx, bz, gaps, (x0, z0, x1, z1, L, ry) => {
      const g = new THREE.BoxGeometry(0.28, h, L), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, o = R() * 3;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 6 + o + (Math.abs(n.getZ(i)) > 0.5 ? p.getX(i) / 6 : 0), n.getY(i) > 0.5 ? 0.985 : (p.getY(i) + h / 2) / h);
      K.add(g, M.oldwall, M4((x0 + x1) / 2, h / 2, (z0 + z1) / 2, ry));
      col((x0 + x1) / 2, (z0 + z1) / 2, 0.4, L, ry);
      P.grassLine(x0 - Math.cos(ry) * 0.25, z0 + Math.sin(ry) * 0.25, x1 - Math.cos(ry) * 0.25, z1 + Math.sin(ry) * 0.25, Math.round(L / 1.6), 0.45);
    });
  }
  function watWall(ax, az, bx, bz, gaps, h = 1.0, c = 0xf6f1e6) {
    run(ax, az, bx, bz, gaps, (x0, z0, x1, z1, L, ry) => {
      K.wall(M.plaster, 0.2, h, L, (x0 + x1) / 2, 0, (z0 + z1) / 2, { ry, c, g: 0.3 });
      K.box(M.plaster, 0.3, 0.08, L, (x0 + x1) / 2, h, (z0 + z1) / 2, { ry, c });
      const n = Math.max(1, Math.round(L / 3));
      for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; K.wall(M.plaster, 0.4, h + 0.25, 0.4, x, 0, z, { ry, c, g: 0.3 }); K.cone(M.plaster, 0.3, 0.3, x, h + 0.25, z, { n: 4, ry: ry + PI / 4, c }); }
      col((x0 + x1) / 2, (z0 + z1) / 2, 0.4, L, ry);
    });
  }
  function archWall(ax, az, bx, bz, gaps) {
    run(ax, az, bx, bz, gaps, (x0, z0, x1, z1, L, ry) => {
      const n = Math.max(1, Math.round(L / 2.8)), sl = L / n, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      K.box(M.plaster, 0.26, 0.16, L, (x0 + x1) / 2, 0, (z0 + z1) / 2, { ry, c: 0xe6e0d2 }); K.box(M.plaster, 0.26, 0.09, L, (x0 + x1) / 2, 1.14, (z0 + z1) / 2, { ry, c: 0xf4efe4 });
      for (let i = 0; i < n; i++) { const t = (i + 0.5) * sl; K.quad(M.cut, sl, 0.98, x0 + ux * t, 0.65, z0 + uz * t, { ry: ry + PI / 2, uv: CUT.arch }); }
      for (let i = 0; i <= n; i++) { const x = x0 + ux * i * sl, z = z0 + uz * i * sl; K.wall(M.plaster, 0.34, 1.3, 0.34, x, 0, z, { ry, c: 0xf6f1e6, g: 0.3 }); K.box(M.plaster, 0.42, 0.08, 0.42, x, 1.3, z, { ry, c: 0xf6f1e6 }); }
      col((x0 + x1) / 2, (z0 + z1) / 2, 0.4, L, ry);
    });
  }
  function chainFence(ax, az, bx, bz, h = 1.8, gaps) {
    run(ax, az, bx, bz, gaps, (x0, z0, x1, z1, L, ry) => {
      const n = Math.max(1, Math.round(L / 1.7)), sl = L / n, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      K.box(M.conc, 0.18, 0.28, L, (x0 + x1) / 2, 0, (z0 + z1) / 2, { ry, c: 0xb8b2a4 });
      for (let i = 0; i < n; i++) { const t = (i + 0.5) * sl; K.quad(M.cut, sl, h - 0.28, x0 + ux * t, 0.28 + (h - 0.28) / 2, z0 + uz * t, { ry: ry + PI / 2, uv: CUT.chain }); }
      for (let i = 0; i <= n; i += 2) K.cyl(M.metal, 0.03, 0.03, h + 0.05, x0 + ux * Math.min(L, i * sl), 0, z0 + uz * Math.min(L, i * sl), { n: 5, c: 0x9aa0a2 });
      col((x0 + x1) / 2, (z0 + z1) / 2, 0.3, L, ry);
    });
  }
  function blockWall(ax, az, bx, bz, h, c = 0xd8d2c4, gaps) {
    run(ax, az, bx, bz, gaps, (x0, z0, x1, z1, L, ry) => { K.wall(M.plaster, 0.18, h, L, (x0 + x1) / 2, 0, (z0 + z1) / 2, { ry, c, g: 0.45 }); col((x0 + x1) / 2, (z0 + z1) / 2, 0.3, L, ry); });
  }
  function gate(x, z, ry, w, h, c) { // sheet-metal gate, panel across local x
    const Pm = M4(x, 0, z, ry); K.box(M.paint, w, h, 0.05, 0, 0.08, 0, { P: Pm, c });
    for (let i = 0; i <= 4; i++) K.box(M.paint, 0.05, h, 0.08, -w / 2 + i * w / 4, 0.08, 0, { P: Pm, c: 0x5a5040 });
    K.box(M.paint, w, 0.06, 0.08, 0, h + 0.05, 0, { P: Pm, c: 0x5a5040 }); col(x, z, w, 0.3, ry);
  }
  function poly(mat, pts, y, c) { // flat polygon from [x,z] points
    const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); const p = g.attributes.position, uv = g.attributes.uv, s = mat.userData.s || 1;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); g.translate(0, y, 0); K.add(g, mat, null, c);
  }
  function thaiFlag(x, z) {
    K.cyl(M.paint, 0.035, 0.05, 8.2, x, 0, z, { n: 6, c: 0xf2f0ea }); K.sph(M.gold, 0.08, x, 8.25, z, { n: 6, m: 4 });
    for (const s of [-1, 1]) { K.quad(M.fabric, 1.35, 0.9, x + 0.7, 7.6, z, { ry: 0.15, c: 0xc8262a }); K.quad(M.fabric, 1.35, 0.6, x + 0.7, 7.6, z + s * 0.006, { ry: 0.15, c: 0xf4f2ea }); K.quad(M.fabric, 1.35, 0.3, x + 0.7, 7.6, z + s * 0.012, { ry: 0.15, c: 0x2a3272 }); }
    col(x, z, 0.25, 0.25, 0);
  }
  function pavilion(x, z, w, d, ry) { // open-sided dining sala
    const Pm = M4(x, 0, z, ry);
    K.box(M.conc, w, 0.3, d, 0, 0, 0, { P: Pm, c: 0xe2dccd });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.teak, 0.2, 2.9, 0.2, sx * (w / 2 - 0.2), 0.3, sz * (d / 2 - 0.2), { P: Pm, c: 0x8a5a3a });
    K.box(M.teak, w - 0.2, 0.95, 0.1, 0, 0.3, -d / 2 + 0.2, { P: Pm, c: 0x9a6844 }); for (const sx of [-1, 1]) K.box(M.teak, 0.1, 0.95, d - 0.4, sx * (w / 2 - 0.2), 0.3, 0, { P: Pm, c: 0x9a6844 });
    K.box(M.teak, w, 0.2, d, 0, 3.05, 0, { P: Pm, c: 0x7a4e32 });
    B.hip(M4(0, 3.25, 0, 0, Pm), w, d, 2.1, 0.9, M.tile, 0x9a7a66);
    for (const sx of [-1, 1]) { const t = V(sx * w * 0.22, 0, 0).applyMatrix4(Pm); P.table(t.x, t.z, ry, 1.1, 0.7, 0x9a6844); for (const k of [-1, 1]) { const c = V(sx * w * 0.22, 0, k * 0.65).applyMatrix4(Pm); P.stool(c.x, c.z, 0x7a4e32); } }
    P.lampBall('warm', 0.09, 0, 2.7, 0, { P: Pm }); const c0 = V(0, 0, 0).applyMatrix4(Pm); P.pool(c0.x, c0.z, 4.5, 0xffb060, 0.5, 0.34); P.halo(c0.x, 2.7, c0.z, 0.6, 0xffc080, 0.8);
    col(x, z, w, d, ry);
  }

  /* ================= Wat Hua Khuang (west, z -206..-150) ================= */
  {
    const xw = xW(-178);
    K.flat(M.conc, -47.5, -207, xw, -148.6, 0.02, { c: 0xe6d6b4 }); W.zone(-48, -207.5, xw + 0.3, -148);
    watWall(xw, -148.8, xw, -206.5, [[19, 26]], 1.05);
    watWall(-47.5, -148.8, xw, -148.8, [], 1.05); watWall(-47.5, -206.7, xw, -206.7, [], 1.05); watWall(-47.5, -206.7, -47.5, -148.8, [], 1.05);
    // gate posts + sign
    for (const gz of [-167.8, -174.8]) { K.wall(M.plaster, 0.75, 2.9, 0.75, xw, 0, gz, { c: 0xf8f3e8, g: 0.25 }); K.box(M.gold, 0.85, 0.14, 0.85, xw, 2.9, gz); K.cone(M.gold, 0.34, 0.75, xw, 3.04, gz, { n: 8 }); P.lampBall('warm', 0.16, xw, 3.95, gz); P.halo(xw, 3.95, gz, 0.7, 0xffc080, 0.9); col(xw, gz, 0.8, 0.8, 0); }
    P.pool(xw + 2, -171.3, 6, 0xffb060, 0.6); W.spots.push({ x: xw + 1.5, y: 3.4, z: -171.3, c: 0xffb870, i: 22, d: 20 });
    { const Pm = M4(xw - 1.3, 0, -163.2, PI / 2); for (const s of [-1.7, 1.7]) K.box(M.paint, 0.14, 2.6, 0.14, s, 0, 0, { P: Pm, c: 0x7a1f1a }); B.sign(Pm, 'wat', 0, 2.15, 0.06, 3.3, { bc: 0xc99a2e }); B.gable(M4(0, 2.75, 0, 0, Pm), 3.8, 0.7, 0.4, 0.15, M.tile, 0xf0d8c0, null); }
    B.viharn(-28, -180, 10, 22, 4.8, PI / 2);
    // white + gold chedi
    { const Pm = M4(-15, 0, -158.5, 0); let y = 0; for (const [w, h] of [[5, 1.4], [4, 1.2], [3.2, 1.1]]) { K.wall(M.plaster, w, h, w, 0, y, 0, { P: Pm, c: 0xfaf6ec, g: 0.2 }); K.box(M.gold, w + 0.12, 0.1, w + 0.12, 0, y + h - 0.1, 0, { P: Pm }); y += h; }
      K.cyl(M.gold, 1.1, 1.5, 1.4, 0, y, 0, { n: 8, P: Pm }); K.sph(M.gold, 1.2, 0, y + 1.4, 0, { P: Pm, n: 12, m: 8, half: true, sc: [1, 1.25, 1] });
      for (let i = 0; i < 5; i++) K.cyl(M.gold, 0.6 - i * 0.1, 0.65 - i * 0.1, 0.35, 0, y + 2.8 + i * 0.35, 0, { n: 10, P: Pm }); K.cone(M.gold, 0.35, 3.2, 0, y + 4.5, 0, { n: 8, P: Pm });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.box(M.plaster, 0.6, 2.0, 0.6, sx * 2.9, 0, sz * 2.9, { P: Pm, c: 0xfaf6ec }); K.cone(M.gold, 0.3, 0.9, sx * 2.9, 2.0, sz * 2.9, { n: 6, P: Pm }); }
      col(-15, -158.5, 6.4, 6.4, 0); }
    // old brick ho trai / chedi
    { const Pm = M4(-40, 0, -160, 0.2); let y = 0; for (const [w, h] of [[6, 1.8], [4.8, 1.6], [3.8, 1.4], [3, 1.2]]) { K.wall(M.brick, w, h, w, 0, y, 0, { P: Pm, g: 0.35 }); y += h; } K.cyl(M.brick, 0.9, 1.4, 2.2, 0, y, 0, { n: 8, P: Pm }); K.cone(M.brick, 0.8, 3, 0, y + 2.2, 0, { n: 8, P: Pm, rz: 0.05 }); P.grassLine(-43, -157, -37, -157, 6, 0.5); col(-40, -160, 6, 6, 0.2); }
    // drum tower
    { const Pm = M4(-14.5, 0, -199, 0); K.wall(M.plaster, 3.2, 2.6, 3.2, 0, 0, 0, { P: Pm, c: 0xfaf6ec }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.paint, 0.2, 2.4, 0.2, sx * 1.4, 2.6, sz * 1.4, { P: Pm, c: 0x7a1f1a }); K.cyl(M.paint, 0.55, 0.55, 1.1, 0, 3.2, 0, { n: 10, P: Pm, rx: PI / 2, c: 0x7a3a22 }); B.hip(M4(0, 5.0, 0, 0, Pm), 3.2, 3.2, 1.6, 0.7, M.tile, 0xf0d8c0); K.cone(M.gold, 0.1, 0.8, 0, 6.6, 0, { P: Pm, n: 5 }); col(-14.5, -199, 3.2, 3.2, 0); }
    P.palm(-11.5, -203, 9); P.tree(-42, -198, 1.25, { kind: 'rain' }); P.tree(-12, -186.5, 0.8, { kind: 'frangipani', c: 0x86a04a }); P.tree(-12, -164.5, 0.75, { kind: 'frangipani', c: 0x86a04a }); P.tree(-44, -176, 1.0);
    thaiFlag(xw - 1.6, -165.8); P.flagpole(xw - 1.6, -176.8, 0xf2c21b);
    P.potRow(xw - 0.9, -151, xw - 0.9, -165, 6, 1.2); P.potRow(-19, -193.5, -36, -193.5, 6, 1.1);
    for (let i = 0; i < 3; i++) P.scooter(xw - 3.4 - i * 0.2, -158.5 + i * 0.85, PI / 2 + rnd(-0.2, 0.2));
    for (const [x, z] of [[-22, -168], [-22, -192], [-36, -168]]) { K.cyl(M.paint, 0.05, 0.07, 3.2, x, 0, z, { n: 6, c: 0x7a1f1a }); P.lampBall('warm', 0.17, x, 3.3, z); P.pool(x, z, 4.5, 0xffb060, 0.5); P.halo(x, 3.3, z, 0.6, 0xffc080, 0.8); }
  }

  /* ================= NE compound behind a white wall (east, z -205..-152) ================= */
  {
    const xe = xE(-178);
    watWall(xe, -150.5, xe, -205, [[31, 37]], 1.5, 0xf2ede0); watWall(xe, -205, 46, -205, [], 1.5, 0xf2ede0); watWall(46, -205, 46, -150.5, [], 1.5, 0xf2ede0); watWall(xe, -150.5, 46, -150.5, [], 1.5, 0xf2ede0);
    K.flat(M.ground, xe, -205, 46, -150.5, 0.015, { c: 0xa8c070, s: 5 }); K.flat(M.conc, xe, -188, 21, -181, 0.03); W.zone(xe - 0.3, -205.5, 46.5, -150);
    gate(xe + 0.1, -184.5, PI / 2, 5.6, 1.5, 0x4a5a48);
    const h = B.house({ x: 29, z: -174, ry: -PI / 2, w: 12, d: 10, fl: 2, c: 0xf6f2e8, hood: true, roof: { k: 'hip', m: 'tile', c: 0xd8b8a8, h: 2.1, ov: 0.6 }, front: { g: ['glass', 'door', 'glassLit', 'glass'], u: ['glassLit', 'glass', 'glass', 'glass'] } });
    K.box(M.conc, 3, 0.15, 5, 22.5, 0, -174, { c: 0xd8d2c4 }); for (const s of [-1, 1]) K.box(M.plaster, 0.25, 2.9, 0.25, 21.3, 0.15, -174 + s * 2.2, { c: 0xf6f2e8 }); B.awning(M4(24, 3.3, -174, -PI / 2), 5.4, 3.2, 0.3, M.tile, 0xd8b8a8, { brackets: false });
    { const Pm = M4(15, 0, -186, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(M.metal, 0.08, 2.4, 0.08, sx * 2.6, 0, sz * 2.6, { P: Pm, c: 0x8a8c8e }); K.add(B.roofUV(new THREE.BoxGeometry(5.8, 0.05, 5.8), M.corr), M.corr, M4(0, 2.5, 0, 0, Pm, 0, 0.06), 0xb4b8bc); P.car(15, -186, PI / 2 + 0.03, 'pickup', 0xc8ccd0); }
    P.waterTank(40, -190); P.spiritHouse(12, -194, PI / 2 + 0.4); P.laundry(36, -160, 42, -160);
    for (const [x, z, s] of [[14, -160, 1.4], [16, -198, 1.5], [38, -158, 1.3], [41, -199, 1.5], [12, -176, 1.2]]) P.tree(x, z, s, { kind: s > 1.35 ? 'rain' : 'mango' });
    P.palm(34, -200, 8); P.potRow(xe + 1, -153, xe + 1, -180, 7, 1.2); P.bush(xe + 0.6, -197, 3.5, 2.2, 'flower', 0xffffff, 0.7); P.bush(xe + 0.5, -200.5, 3, 2.0, 'flower', 0xffffff, 0.6);
    P.banana(43, -170, 1.2); P.banana(42, -180, 1.1);
  }

  /* ================= old teak stilt house (east, z -236..-206) ================= */
  {
    const xe = xE(-221);
    oldWall(xe, -205.6, xe, -236.5, 1.3, [[13, 16]]); W.zone(xe - 0.3, -237, 40, -205.5);
    const Pm = M4(22, 0, -220, -PI / 2);
    B.house({ x: 22, z: -220, ry: -PI / 2, w: 10.4, d: 7.6, fl: 2, gh: 2.3, fh: 2.8, stilts: true, up: 'teak', c2: 0x6e4a30, upWin: ['shutter', 'shutter', 'shutterOpen'], front: { u: ['shutter', 'shutterOpen', 'shutter', 'shutter'] }, roof: { k: 'gable', m: 'corr', c: 0x9a6850, h: 2.5, ov: 0.9 }, lit: 0.5 });
    // veranda + stair on the front (west) side
    K.box(M.teak, 4.2, 0.12, 1.8, -2.6, 2.2, 4.7, { P: Pm, c: 0x7a5236 }); for (const sx of [-4.6, -0.6]) K.cyl(M.teak, 0.1, 0.12, 2.2, sx, 0, 5.5, { n: 6, P: Pm, c: 0x6a4630 });
    K.quad(M.cut, 4.2, 0.9, -2.6, 2.75, 5.58, { P: Pm, uv: CUT.rail, c: 0x7a5236 });
    for (let i = 0; i < 8; i++) K.box(M.teak, 1.1, 0.06, 0.3, 0.6 + i * 0.3, 2.2 - (i + 1) * 0.27, 4.7, { P: Pm, c: 0x7a5236 });
    B.awning(M4(-2.6, 5.0, 3.8, 0, Pm), 4.8, 2.4, 0.7, M.corr, 0x9a6850, { brackets: false });
    // lived-in clutter underneath
    for (const [lx, lz] of [[-3.5, -1], [-2.6, -1.4], [3.6, 1.5]]) { const p = V(lx, 0, lz).applyMatrix4(Pm); P.jar(p.x, p.z, rnd(0.9, 1.3)); }
    { const p = V(1.5, 0, 0.5).applyMatrix4(Pm); P.scooter(p.x, p.z, 0.4, 0x1e1e22); const q = V(-1, 0, 1.2).applyMatrix4(Pm); P.table(q.x, q.z, 0.2, 1.4, 0.8, 0x7a5236); P.crates(p.x + 2, p.z - 2.5, 3); }
    P.lampBall('warm', 0.07, -2.6, 4.6, 4.6, { P: Pm }); { const p = V(-2.6, 0, 5).applyMatrix4(Pm); P.pool(p.x, p.z, 3.5, 0xffb060, 0.45); }
    P.laundry(30, -212, 30, -218, 1.8); P.waterTank(31, -230, 2.6);
    for (const [x, z, hh] of [[13.5, -209.5, 9], [32, -211, 10.5], [34, -231, 8], [12.5, -233, 10]]) P.palm(x, z, hh);
    P.banana(11, -226, 1.3); P.banana(12.5, -228.5, 1.1); P.banana(27, -233, 1.3); P.tree(36, -222, 1.3); P.potRow(14.5, -214, 14.5, -221, 4, 1.1);
    K.flat(M.ground, xe, -236.5, 40, -205.6, 0.012, { c: 0xb8a880, s: 6 });
  }

  /* ================= jungle block behind an old wall (east, z -298..-238) ================= */
  {
    const xa = xE(-238), xb = xE(-298);
    oldWall(xa, -237.4, xb, -298.4, 1.5); W.zone(xb - 0.3, -299, 66, -237);
    let n = 0;
    for (let i = 0; i < 70 && n < 44; i++) {
      const x = rnd(9.5, 64), z = rnd(-297, -239); if (x < xb + 1.6) continue; n++;
      const k = R(), near = x < 20;
      if (k < 0.36) P.banana(x, z, rnd(1, 1.5)); else if (k < 0.56) P.palm(x, z, rnd(8, 13), { nocol: !near, areca: R() < 0.3 }); else P.tree(x, z, rnd(1.2, 1.9), { nocol: !near, kind: R() < 0.3 ? 'rain' : 'mango', far: x > 34 });
    }
    for (let i = 0; i < 9; i++) { const z = rnd(-296, -240), x = xE(z); P.bush(x + rnd(0.1, 0.5), z, rnd(2.5, 4), rnd(1.6, 2.4), R() < 0.3 ? 'flower' : 'bush', R() < 0.5 ? 0xb8d880 : 0x98c060, rnd(0.5, 0.9)); }
    for (let i = 0; i < 26; i++) P.bush(rnd(10, 30), rnd(-296, -240), rnd(1.5, 3), rnd(1, 2), pick(['bush', 'fern', 'grass']), pick([0xa8cc68, 0x98bc58, 0xc0d880]));
    { const z = -262, x = xE(z); const Pm = M4(x - 0.16, 0, z, -PI / 2); B.sign(Pm, 'land', 0, 1.25, 0, 1.5, { board: false }); }
    K.flat(M.ground, xb, -298.4, 66, -237.4, 0.012, { c: 0x90a860, s: 6 });
  }

  /* ================= east shophouses facing the station (z -328..-300) ================= */
  {
    const xe = xE(-312);
    K.flat(M.conc, xe, -328, 9.05, -299.6, 0.05, { c: 0xd0cabc }); W.zone(xe, -328.5, 21.5, -299);
    const a = B.house({ x: 15.2, z: -306.2, ry: -PI / 2, w: 12.2, d: 12, fl: 2, c: 0xefe6d6, front: { g: ['roller', 'foldGate', 'shopOpen'], u: ['glass', 'glassLit', 'glass', 'glass'] }, roof: { k: 'flat' }, awn: { m: 'corr', c: 0x9a5a3e, dep: 2.0 }, balc: true, sign: { id: 'moto', y: 3.9, w: 4.2 }, attR: true });
    const b = B.house({ x: 15.2, z: -319.4, ry: -PI / 2, w: 13.4, d: 12, fl: 2, c: 0xe8d9c4, front: { g: ['roller', 'shopOpen', 'roller'], u: ['glass', 'glass', 'glassLit', 'glass'] }, roof: { k: 'flat' }, awn: { m: 'corr', c: 0xa06448, dep: 1.8 }, balc: 0xd8d4c8, sign: { id: 'food', y: 3.9, w: 3.6, lit: true }, attL: true });
    K.wall(M.plaster, 8, 3.6, 0.3, 19.2, 6.3, -319.4, { c: 0xf6f1e6, g: 0.1 }); // tall white fin wall on the roof
    P.banana(9.8, -298.2, 1.3); P.banana(10.6, -296.2, 1.1);
    P.scooter(8.2, -303, PI / 2 + 0.3); P.scooter(8.3, -304.1, PI / 2 + 0.2, 0xc62a2a); P.scooter(8.2, -305.3, PI / 2 + 0.35); P.tyres(8.6, -308.6, 4); P.tyres(8.1, -309.3, 2);
    P.potRow(8.5, -311.5, 8.5, -314.5, 3, 1.2); P.table(8, -320, PI / 2, 1.2, 0.7); P.stool(7.3, -319.6); P.stool(7.3, -320.5, 0x2a62b8); P.stool(8.7, -321.2); P.cart(7.9, -323.6, PI / 2, 0xd8503a); P.gasBottles(8.7, -325.6, 2); P.bin(7.2, -326.6, 0.1);
    W.spots.push({ x: 7.5, y: 2.6, z: -318, c: 0xffd9a0, i: 18, d: 16 });
  }

  /* ================= west side houses, Mahaphrom → station (z -262..-207) ================= */
  {
    // pale blue house behind a chain fence
    const x1 = xW(-214);
    K.flat(M.conc, -16, -220.4, x1, -207.6, 0.03); W.zone(-29, -262.5, x1 + 0.3, -207);
    B.house({ x: -22, z: -214, ry: PI / 2, w: 11, d: 12, fl: 2, c: 0xcfd6dc, front: { g: ['roller', 'door', 'glass'], u: ['glass', 'glassLit', 'glass'] }, roof: { k: 'flat' }, hood: true, balc: true });
    chainFence(x1, -207.6, x1, -220.4, 1.8, [[4.5, 8]]); blockWall(-28, -207.4, x1, -207.4, 1.8, 0xd8d2c4); blockWall(-16, -220.6, x1, -220.6, 1.6, 0xd0cabc);
    P.car(-12.6, -216.3, 0.06, 'pickup', 0xf2f2f0); P.potRow(-15.3, -209, -15.3, -212, 3, 1.2); P.bin(-10.2, -208.6, 0, 0x2a62b8); P.scooter(-14.6, -219, PI / 2 + 0.2);
    // lawn lot with the yellow gate
    const x2 = xW(-227);
    K.flat(M.ground, -30, -232.6, x2, -221, 0.015, { c: 0xa8c070, s: 5 });
    oldWall(x2, -221, x2, -226.6, 1.6); oldWall(x2, -229.6, x2, -233, 1.6);
    { const Pm = M4(x2, 0, -228.1, PI / 2); K.box(M.paint, 2.9, 1.75, 0.05, 0, 0.06, 0, { P: Pm, c: 0xf2c21b }); for (let i = 0; i <= 6; i++) K.box(M.paint, 0.04, 1.75, 0.07, -1.45 + i * 2.9 / 6, 0.06, 0, { P: Pm, c: 0xd8a810 }); K.box(M.paint, 2.9, 0.06, 0.08, 0, 1.8, 0, { P: Pm, c: 0x8a6a10 }); col(x2, -228.1, 0.3, 3, 0); }
    P.gasBottles(-12.3, -223, 1); P.barrel(-11.2, -231.2, 0xf2c14e); P.barrel(-14, -230.4, 0x8a4a2a); P.barrel(-12.4, -223.9, 0x3d6fc7);
    P.tree(-20, -227, 1.15); P.palm(-16, -224, 6.5); P.banana(-26, -230, 1.2); P.laundry(-24, -223.2, -18.5, -223.2);
    B.house({ x: -26.5, z: -227.5, ry: PI / 2, w: 6, d: 5, fl: 1, gh: 2.7, wall: 'teak', c: 0x8a6040, roof: { k: 'gable', m: 'corr', c: 0x9a6850, h: 1.2, ov: 0.6 }, front: { g: ['shutter', 'door'] }, far: true });
    blockWall(-30, -233, x2, -233, 1.7, 0xd0cabc, [[0, 0]]);
    // cream house with the grey gable roof
    const x3 = xW(-240);
    K.flat(M.conc, -17, -246.8, x3, -233.3, 0.03, { c: 0xd8d2c4 });
    B.house({ x: -23, z: -240, ry: PI / 2, w: 12, d: 13, fl: 2, c: 0xf2e2b8, front: { g: ['roller', 'glass', 'door'], u: ['glass', 'glass', 'glassLit', 'glass'] }, roof: { k: 'gable', m: 'corr', c: 0xb0b4b8, h: 1.7, ov: 0.6 }, hood: true, awn: { m: 'corr', c: 0xa8acb0, dep: 2.6, w: 6, posts: 1 } });
    chainFence(x3, -233.6, x3, -246.9, 1.8, [[8, 11.5]]);
    P.scooter(-14.5, -237, PI / 2 - 0.2); P.scooter(-14.6, -238.1, PI / 2 - 0.1, 0x2a62b8); P.potRow(-16.3, -242.5, -16.3, -246, 4, 1.2); P.jar(-15.8, -234.4, 1.2); P.spiritHouse(-11, -245.6, -PI / 2);
    blockWall(-29, -247.2, x3, -247.2, 1.6, 0xd8d2c4);
  }

  /* ================= Phu Payak café (z -262..-248) ================= */
  {
    const xf = xW(-255);
    K.flat(M.conc, -16.2, -262, xf, -247.6, 0.04, { c: 0xc8b8a0 });
    const h = B.house({ x: -21.2, z: -254.8, ry: PI / 2, w: 10.4, d: 14, fl: 2, c: 0xf4f0e8, up: 'teak', c2: 0x9a6a48, jetty: 0.12, trim: 0x6a4630, front: { g: ['glassFront', 'teakOpen'], u: ['shutterOpen', 'shutter', 'shutterOpen'] }, roof: { k: 'gable', m: 'tile', c: 0xd0b0a0, h: 1.7, ov: 0.7 }, awn: { m: 'teak', c: 0x9a6a48, dep: 3.0, drop: 0.35, posts: 2, y: 3.0 } });
    const Pm = h.Pm;
    B.sign(Pm, 'phu', 0, 3.75, 7.2, 4.4, { lit: true, bc: 0x3a2a20 });
    // purple / white bunting along the awning edge and the fence line
    for (let i = 0; i < 5; i++) K.quad(M.cut, 2.05, 0.52, -4.1 + i * 2.05, 2.36, 10.0, { P: Pm, uv: CUT.bunting });
    for (let i = 0; i < 5; i++) K.quad(M.cut, 2.05, 0.52, -4.1 + i * 2.05, 2.05, 11.7, { P: Pm, uv: CUT.bunting });
    for (const sx of [-5.1, 5.1]) K.cyl(M.paint, 0.03, 0.03, 2.4, sx, 0, 11.7, { n: 5, P: Pm, c: 0x4a3a2a });
    // terrace: planters, tables, umbrella
    for (const sx of [-3, 3]) { K.box(M.paint, 0.7, 0.6, 0.7, sx, 0, 8.3, { P: Pm, c: 0x9c5a3c, r: 0.08 }); const p = V(sx, 0, 8.3).applyMatrix4(Pm); P.bush(p.x, p.z, 1.3, 1.2, 'bush', 0xa8d070, 0.5); }
    for (const [lx, lz] of [[-3.2, 10.2], [0.3, 10.6], [3.4, 10.1]]) { const p = V(lx, 0, lz).applyMatrix4(Pm); P.table(p.x, p.z, PI / 2 + rnd(-0.2, 0.2), 0.8, 0.8, 0x9a6a48); for (const k of [-1, 1]) { const c = V(lx + k * 0.75, 0, lz).applyMatrix4(Pm); P.chair(c.x, c.z, PI / 2 - k * PI / 2 + PI / 2, 0x6a4630); } }
    { const p = V(0.3, 0, 10.6).applyMatrix4(Pm); P.umbrella(p.x, p.z, 0xf2ece0, 1.5); }
    for (let i = 0; i < 6; i++) { P.lampBall('warm', 0.06, -4.2 + i * 1.7, 2.55, 9.8, { P: Pm }); }
    { const p = V(0, 0, 9.6).applyMatrix4(Pm); P.pool(p.x, p.z, 6, 0xffb060, 0.7); W.spots.push({ x: p.x, y: 2.4, z: p.z, c: 0xffc080, i: 20, d: 16 }); }
    K.quad(M.cut, 5.2, 0.8, -2.6, 0.45, 11.75, { P: Pm, uv: CUT.rail, c: 0x6a4630 }); K.quad(M.cut, 2.4, 0.8, 4, 0.45, 11.75, { P: Pm, uv: CUT.rail, c: 0x6a4630 });
    P.potRow(xf + 0.4, -249, xf + 0.4, -252.5, 4, 1.25); P.scooter(-10.6, -260.6, PI / 2 + 0.25, 0xe87a9a); P.scooter(-10.7, -259.5, PI / 2 + 0.15, 0xe8e6e0);
    P.tree(-13.2, -261.2, 0.75, { kind: 'frangipani', c: 0x86a04a });
  }

  /* ================= the petrol station (generic yellow / red brand, no name) ================= */
  {
    const YEL = 0xf2c21b, RED = 0xd2262a, BRN = 0x8a6446;
    const xa = xW(-263), xb = xW(-336);
    // forecourt slab, corner garden, boundary walls
    K.flat(M.conc, -47.2, -338.2, xa + 0.6, -262.6, 0.025); W.zone(-48, -339, xa + 0.6, -262.3);
    const cA = W.mw(-7.1, 6.15), cB = W.mw(-23.2, 6.15);
    poly(M.ground, [[-25, -322], [xb, -322], [cA.x, cA.z], [cB.x, cB.z], [-25, -338.2]], 0.06, 0x9cba60);
    K.box(M.conc, 16, 0.14, 0.16, -17.3, 0, -321.9, { c: 0xf2f0ea }); K.box(M.conc, 0.16, 0.14, 16.4, -25.05, 0, -330.1, { c: 0xf2f0ea });
    archWall(xb, cA.z + 0.2, xa, -262.8, [[19.5, 29.5], [56.5, 66.5]]);
    archWall(cA.x, cA.z, cB.x, cB.z, []);
    blockWall(-47.2, -338.4, cB.x, cB.z - 0.2, 2.0, 0xd8d2c4); blockWall(-47.4, -338.4, -47.4, -262.6, 2.2, 0xd8d2c4); blockWall(-47.4, -262.5, -16.4, -262.5, 2.0, 0xdcd6c8);
    // driveway aprons over the footpath
    for (const [z0, z1] of [[-317.4, -306.2], [-280.3, -269.2]]) { const xk = W.pk((z0 + z1) / 2, -4.52).x; K.flat(M.conc, xk - 3.6, z0, xk, z1, 0.1, { c: 0xc8c2b4 }); }
    // ---- canopy ----
    {
      const Pm = M4(-26, 0, -299, 0), H = 5.2;
      for (const [x, z] of [[-3.6, -6], [3.6, -6], [-3.6, 6], [3.6, 6]]) {
        K.box(M.ceil, 0.55, H, 0.55, x, 0, z, { P: Pm, r: 0.07 }); K.box(M.paint, 0.6, 0.9, 0.6, x, 0.0, z, { P: Pm, c: RED, r: 0.08 }); K.box(M.paint, 0.6, 0.14, 0.6, x, 0.9, z, { P: Pm, c: YEL, r: 0.08 });
        K.box(M.paint, 0.8, 0.5, 0.8, x, H - 0.5, z, { P: Pm, c: 0xf6f4ee }); col(-26 + x, -299 + z, 0.7, 0.7, 0);
      }
      K.box(M.ceil, 11, 0.5, 17, 0, H, 0, { P: Pm });
      for (const z of [8.56, -8.56]) { K.box(M.teak, 11.4, 1.1, 0.14, 0, H - 0.1, z, { P: Pm, c: BRN }); K.box(M.paint, 11.44, 0.16, 0.17, 0, H - 0.02, z, { P: Pm, c: YEL }); K.box(M.paint, 11.44, 0.07, 0.17, 0, H - 0.1, z, { P: Pm, c: RED }); }
      for (const x of [5.63, -5.63]) { K.box(M.teak, 0.14, 1.1, 17.26, x, H - 0.1, 0, { P: Pm, c: BRN, sw: true }); K.box(M.paint, 0.17, 0.16, 17.3, x, H - 0.02, 0, { P: Pm, c: YEL }); K.box(M.paint, 0.17, 0.07, 17.3, x, H - 0.1, 0, { P: Pm, c: RED }); }
      K.add(B.roofUV(new THREE.BoxGeometry(11.2, 0.05, 17.2), M.corr), M.corr, M4(0, H + 1.03, 0, 0, Pm), 0xb8bcc0);
      for (const x of [-2.8, 2.8]) for (const z of [-5.4, 0, 5.4]) { P.lampBox('white', 1.5, 0.04, 0.9, x, H - 0.02, z, { P: Pm }); P.halo(-26 + x, H - 0.3, -299 + z, 1.3, 0xeef4ff, 0.5); }
      P.pool(-26, -299, 15, 0xe8f0ff, 0.85); P.pool(-26, -299, 8, 0xf4f8ff, 0.5);
      W.spots.push({ x: -26, y: 4.6, z: -299, c: 0xf2f6ff, i: 70, d: 34, pri: 1 });
      // pump islands
      for (const x of [-2, 2]) {
        K.box(M.conc, 1.25, 0.2, 7.2, x, 0, 0, { P: Pm, c: 0xe4dfd2 }); K.box(M.paint, 1.3, 0.1, 0.5, x, 0.06, 3.4, { P: Pm, c: YEL }); K.box(M.paint, 1.3, 0.1, 0.5, x, 0.06, -3.4, { P: Pm, c: YEL });
        col(-26 + x, -299, 1.3, 7.3, 0);
        for (const z of [-2, 2]) {
          const Pp = M4(x, 0.2, z, PI / 2, Pm);
          P.pump(Pp, RED, YEL);
        }
        for (const z of [-3.9, 3.9]) { const p = V(x, 0, z).applyMatrix4(Pm); P.bollard(p.x - 0.4, p.z); P.bollard(p.x + 0.4, p.z); }
        { const p = V(x, 0.2, 0).applyMatrix4(Pm); K.cyl(M.paint, 0.08, 0.08, 0.5, p.x, 0.2, p.z, { n: 7, c: RED }); P.bin(p.x, p.z + 0.7, 0, 0x2a2a2c); }
      }
    }
    // ---- shop building (glass front, brown fascia, hipped sheet roof) ----
    {
      B.house({ x: -40.6, z: -307.6, ry: PI / 2, w: 11, d: 9, fl: 1, gh: 4.2, c: 0xf1e4c8, front: { g: ['glassFront', 'glassFront', 'door'] }, roof: { k: 'hip', m: 'corr', c: 0xa89888, h: 1.5, ov: 0.5 }, lit: 0 });
      const Pm = M4(-40.6, 0, -300, PI / 2); // lx runs north to south along the front
      K.box(M.teak, 11.5, 0.95, 0.3, 7.6, 3.3, 4.62, { P: Pm, c: BRN }); K.box(M.paint, 11.54, 0.12, 0.32, 7.6, 4.05, 4.62, { P: Pm, c: YEL }); K.box(M.paint, 11.54, 0.06, 0.32, 7.6, 3.97, 4.62, { P: Pm, c: RED });
      K.quad(M.signLit, 1.25, 0.95, 8, 3.78, 4.79, { P: Pm, uv: SG.n6 });
      B.sign(Pm, 'wc', 11.2, 2.95, 4.56, 1.1, { board: false });
      B.awning(M4(7.6, 3.3, 4.75, 0, Pm), 11.5, 1.6, 0.2, M.corr, 0xb0a898);
      for (let i = 0; i < 2; i++) P.lampBox('white', 1.2, 0.05, 0.12, 5 + i * 5, 3.2, 5.3, { P: Pm });
      { const p = V(0, 0, 7.5).applyMatrix4(Pm); W.spots.push({ x: p.x, y: 3, z: p.z, c: 0xf2f6ff, i: 30, d: 24 }); P.pool(p.x, p.z, 9, 0xe8f0ff, 0.5); P.pool(p.x, p.z - 9, 7, 0xe8f0ff, 0.4); P.pool(p.x, p.z + 9, 7, 0xe8f0ff, 0.4); }
      // clutter along the front
      const at = (lx, lz) => V(lx, 0, lz).applyMatrix4(Pm);
      { const p = at(3.5, 5.4); P.bench(p.x, p.z, PI / 2, 1.6); } { const p = at(6.6, 5.2); P.gasBottles(p.x, p.z, 3); }
      for (const lx of [2.4, 9.5, 12.3]) { const p = at(lx, 5.3); P.pot(p.x, p.z, 1.3); }
      { const p = at(12.4, 6.4); P.bin(p.x, p.z, PI / 2, 0x2f7a3a); P.bin(p.x, p.z - 0.75, PI / 2, 0xf2c21b); }
      P.car(-33.4, -312.4, 0.02, 'sedan', 0x8a7a66); P.scooter(-35, -294.3, PI / 2 + 0.2, 0x2a62b8); P.scooter(-35, -293.2, PI / 2 + 0.1, 0x1e1e22);
    }
    // ---- Ik & Im's house: two-tier teak tower on the lot, veranda in front, white work bay with two pits beside it ----
    {
      const Pt = M4(-41.2, 0, -290.5, PI / 2), DK = 0x6a3f2a, DK2 = 0x4e2c1c, TILE = 0xa39c90;
      W.ikim = { x: -36.5, z: -291 };
      K.wall(M.teak, 4.4, 4.5, 6.6, 0, 0, 0, { P: Pt, c: DK, g: 0.3 }); B.row(Pt, 4.4, 3.3, 0.25, ['teakOpen'], 2.7, { maxW: 3.2 });
      K.box(M.teak, 4.5, 2.8, 6.7, 0, 4.5, 0, { P: Pt, c: DK }); K.box(M.teak, 4.7, 0.16, 6.9, 0, 4.45, 0, { P: Pt, c: DK2 });
      B.row(Pt, 4.4, 3.35, 4.5, ['shutterOpen', 'shutterOpen'], 2.7, { trim: 0x2f5a44 });
      for (const q of [-1, 1]) B.row(M4(0, 0, 0, q * PI / 2, Pt), 6.4, 2.25, 4.5, ['shutter', 'shutter'], 2.7, { trim: 0x2f5a44 });
      B.gable(M4(0, 7.3, 0, PI / 2, Pt), 6.8, 4.5, 1.7, 0.75, M.corr, TILE, M.teak, DK, { barge: DK2 });
      B.gable(M4(0, 8.35, -0.3, PI / 2, Pt), 4.6, 2.4, 1.6, 0.6, M.corr, TILE, M.teak, DK, { barge: DK2 });
      // veranda: raised boards, tiled lean-to, warm lamps, plants
      K.box(M.teak, 4.8, 0.32, 2.5, 0, 0, 4.5, { P: Pt, c: 0x8a5a3c }); for (const i of [0, 1]) K.box(M.teak, 1.5, 0.16 * (2 - i), 0.32, 0, 0, 5.9 + i * 0.3, { P: Pt, c: DK2 });
      B.awning(M4(0, 4.4, 3.3, 0, Pt), 5.2, 2.7, 1.3, M.corr, TILE, { posts: 3, postH: 4.4, pc: DK2 });
      B.sign(Pt, 'ikim', 0, 2.95, 5.75, 1.7, { bc: 0x3a2416, lit: true });
      for (const lx of [-1.4, 1.4]) P.lampBall('warm', 0.08, lx, 2.5, 5.0, { P: Pt });
      const at = (lx, lz) => V(lx, 0, lz).applyMatrix4(Pt);
      { const p = at(0, 5); P.pool(p.x, p.z, 6, 0xffb060, 0.85); W.spots.push({ x: p.x, y: 2.4, z: p.z, c: 0xffc27a, i: 24, d: 15, pri: 1 }); }
      { const a = at(-2.6, 6.5), b = at(-1.1, 6.5); P.potRow(a.x, a.z, b.x, b.z, 3, 1.3); const c = at(1.3, 6.5), d = at(2.7, 6.5); P.potRow(c.x, c.z, d.x, d.z, 3, 1.3); const e = at(2.9, 5.6); P.jar(e.x, e.z, 1.2); }
      { const e = at(-4.2, 3.5), f = at(-3.8, -2.5); P.palm(e.x, e.z, 7); P.banana(f.x, f.z, 1.2); }
      col(-40.2, -290.5, 9, 4.8, 0);
      // white work bay between the house and the shop, open to the forecourt
      const Pb = M4(-40.6, 0, -297.2, PI / 2);
      K.wall(M.plaster, 8.8, 6.6, 0.2, 0, 0, -4.4, { P: Pb, c: 0xf1ece0 }); for (const q of [-1, 1]) { K.wall(M.plaster, 0.22, 6.6, 8.8, q * 4.3, 0, 0, { P: Pb, c: 0xf1ece0 }); K.box(M.plaster, 0.4, 6.6, 0.4, q * 4.2, 0, 4.4, { P: Pb, c: 0xf6f2e8 }); }
      K.box(M.plaster, 8.8, 0.18, 9.0, 0, 6.6, 0, { P: Pb, c: 0xe4ded0 }); K.box(M.plaster, 8.8, 2.4, 0.2, 0, 4.2, 4.45, { P: Pb, c: 0xf1ece0 });
      K.box(M.paint, 8.6, 1.0, 0.12, 0, 5.4, 4.6, { P: Pb, c: YEL }); K.box(M.paint, 8.6, 0.12, 0.13, 0, 5.3, 4.61, { P: Pb, c: RED }); B.sign(Pb, 'oil', 0, 5.9, 4.68, 4.2, { board: false, lit: true });
      for (let i = 0; i < 6; i++) K.box(M.paint, 0.42, 0.42, 0.05, -3.4 + i * 1.36, 4.5, 4.58, { P: Pb, c: [0x2f9a56, 0x2a62b8, 0xd8d2c4, 0xc8402a, 0xe8b82a, 0xd8d2c4][i] });
      for (const lx of [-1.9, 1.9]) { K.box(M.paint, 1.1, 0.03, 5.2, lx, 0, 0.6, { P: Pb, c: 0x0c0a09 }); for (const q of [-1, 1]) K.box(M.paint, 0.12, 0.06, 5.4, lx + q * 0.61, 0, 0.6, { P: Pb, c: 0xe8b82a }); } // mechanics' pits
      const ab = (lx, lz) => V(lx, 0, lz).applyMatrix4(Pb);
      { const p = ab(-3.4, -3.4); P.barrel(p.x, p.z, 0x2a5fa8); P.barrel(p.x + 0.7, p.z, RED); const t = ab(3.4, -3.2); P.tyres(t.x, t.z, 4); }
      for (const lx of [-2, 2]) P.lampBox('white', 1.2, 0.05, 0.14, lx, 4.1, 0.5, { P: Pb });
      { const p = ab(0, 4); P.pool(p.x, p.z, 7, 0xe8f0ff, 0.5); }
      col(-40.6, -297.2, 9, 8.8, 0);
    }
    // ---- oil-change shed (north... south end of the lot) ----
    {
      const Pm = M4(-31, 0, -270.2, PI / 2);
      K.wall(M.plaster, 10.4, 3.7, 0.2, 0, 0, -2.75, { P: Pm, c: 0xf1e4c8 }); for (const sx of [-5.1, 5.1]) K.wall(M.plaster, 0.2, 3.7, 5.5, sx, 0, 0, { P: Pm, c: 0xf1e4c8 });
      for (const sx of [-5.1, 0, 5.1]) K.box(M.paint, 0.22, 3.6, 0.22, sx, 0, 2.7, { P: Pm, c: 0xf2f0ea });
      K.add(B.roofUV(new THREE.BoxGeometry(10.9, 0.05, 6.4), M.corr), M.corr, M4(0, 3.95, 0.2, 0, Pm, 0.07), 0x9a9ea2);
      K.box(M.paint, 10.6, 0.7, 0.1, 0, 3.55, 2.85, { P: Pm, c: RED }); B.sign(Pm, 'oil', 0, 3.9, 2.92, 4.6, { board: false, lit: true });
      K.box(M.paint, 1.9, 0.14, 3.8, -2.4, 0.02, 0, { P: Pm, c: 0xe8b82a }); K.box(M.paint, 0.5, 0.14, 3.8, 2.2, 0.02, 0, { P: Pm, c: 0xe8b82a }); K.box(M.paint, 0.5, 0.14, 3.8, 3.6, 0.02, 0, { P: Pm, c: 0xe8b82a });
      K.box(M.metal, 3.2, 1.9, 0.5, 2.9, 0, -2.4, { P: Pm, c: 0x7a8088 }); for (let i = 0; i < 9; i++) K.cyl(M.paint, 0.1, 0.1, 0.3, 1.6 + i * 0.32, 1.0 + (i % 2) * 0.5, -2.35, { n: 6, P: Pm, c: pick([YEL, RED, 0x2a62b8, 0x1c1c1c]) });
      const at = (lx, lz) => V(lx, 0, lz).applyMatrix4(Pm);
      { const p = at(-4.4, -2); P.barrel(p.x, p.z, 0x2a5fa8); P.barrel(p.x + 0.65, p.z + 0.1, RED); P.barrel(p.x + 0.3, p.z + 0.7, 0x2a5fa8); } { const p = at(4.5, 1.6); P.tyres(p.x, p.z, 5); P.tyres(p.x + 0.7, p.z + 0.2, 3); }
      for (const lx of [-2.6, 2.6]) P.lampBox('white', 1.2, 0.05, 0.14, lx, 3.5, 0.5, { P: Pm });
      { const p = at(0, 2); P.pool(p.x, p.z, 7, 0xe8f0ff, 0.6); }
      col(-33.7, -270.2, 0.4, 10.4, 0); col(-31, -275.4, 5.6, 0.3, 0); col(-31, -265, 5.6, 0.3, 0);
    }
    // ---- price pylon (plain boards, no brand name) ----
    {
      const Pm = M4(-12.6, 0, -326.2, 0.12);
      for (const sx of [-0.62, 0.62]) K.box(M.metal, 0.16, 7.7, 0.3, sx, 0, 0, { P: Pm, c: 0x8e9499 });
      K.box(M.carpaint, 1.5, 1.5, 0.5, 0, 6.25, 0, { P: Pm, c: YEL, r: 0.12 }); K.box(M.carpaint, 1.52, 0.34, 0.52, 0, 6.42, 0, { P: Pm, c: RED, r: 0.12 }); K.box(M.paint, 1.56, 0.08, 0.56, 0, 7.75, 0, { P: Pm, c: 0xe8e6e0 });
      K.box(M.paint, 1.22, 4.6, 0.3, 0, 1.5, 0, { P: Pm, c: 0x16181b });
      for (const s of [1, -1]) K.quad(M.signLit, 1.2, 4.5, 0, 3.8, s * 0.155, { P: Pm, ry: s < 0 ? PI : 0, uv: SG.prices });
      K.box(M.conc, 1.9, 0.35, 0.9, 0, 0, 0, { P: Pm, c: 0xe4dfd2 }); col(-12.6, -326.2, 1.9, 0.9, 0.12);
      P.halo(-12.6, 6.9, -326.2, 1.4, 0xffd060, 0.5);
    }
    // ---- corner garden: flags, palms, cycads, shrine, street sign ----
    [RED, 0x2a3f8c, YEL, 0xf4f2ee].forEach((c, i) => P.flagpole(-19.2 + i * 1.1, -333.2 - i * 0.55, c));
    for (const [x, z, hh] of [[-14.2, -324.6, 5.2], [-19.4, -328.6, 6.2], [-22.6, -324.6, 4.6], [-13.2, -334.2, 5.4]]) P.palm(x, z, hh, { areca: hh < 5 });
    for (const [x, z] of [[-16.5, -322.8], [-21.4, -334.6], [-11.2, -330.6]]) P.cycad(x, z, 1.1);
    for (let i = 0; i < 7; i++) P.bush(rnd(-24, -11), rnd(-334, -323), rnd(0.9, 1.5), rnd(0.6, 1), pick(['bush', 'flower', 'fern']), 0xc0e088);
    P.spiritHouse(-23.2, -332.6, PI / 2);
    // big shade tree, little wooden hut with the ox-cart, small trees along the wall
    P.tree(-12.2, -302.6, 1.7, { kind: 'rain' }); P.tree(-12.2, -288.6, 0.85); P.tree(-12.4, -283.2, 0.8); P.tree(-12.6, -265.6, 0.8);
    P.cartHut(-13.8, -295.6, 0);
    // forecourt details
    P.car(-29.6, -297.2, PI + 0.03, 'pickup', 0x3a3e44); P.scooter(-22.6, -301.4, 0.1, 0xc62a2a);
    for (const [x, z] of [[-27.2, -297.2], [-24.8, -300.6], [-27.1, -301.3]]) K.decal(M.decal, DC.oil, x, z, 0.55, 0.45, R() * 6, 0.04); // a few small oil drops at the pumps only
    K.decal(M.decal, DC.arrow, -16.5, -311.8, 1.2, 2.6, -PI / 2, 0.04, 0xf2e8c0);
    K.decal(M.decal, DC.arrow, -16.5, -274.6, 1.2, 2.6, PI / 2, 0.04, 0xf2e8c0);
    for (const [x, z] of [[-45, -330], [-45, -268]]) { K.cyl(M.metal, 0.07, 0.11, 7.5, x, 0, z, { n: 6, c: 0x9aa0a2 }); P.lampBox('white', 0.7, 0.12, 0.4, x + 0.5, 7.5, z); P.halo(x + 0.5, 7.4, z, 1.0, 0xeef4ff, 0.8); P.pool(x + 6, z, 9, 0xe8f0ff, 0.4); col(x, z, 0.3, 0.3, 0); }
    P.cone(-10.6, -317.6); P.cone(-10.6, -306); P.pot(-35.2, -286.6, 1.4); P.pot(-35.2, -314.6, 1.4);
    // air / water post
    K.box(M.paint, 0.4, 1.3, 0.3, -35.4, 0, -283.4, { c: 0x2a6fd0 }); K.cable(M.wire, V(-35.3, 1.1, -283.4), V(-35.0, 0.3, -283.0), 0.5, 0.015, 5);
  }

  /* ================= steak house (south side of Mahawong, behind the station) ================= */
  {
    const a = W.mwNear(-30.4, -344.5, 9.7), b = W.mwNear(-38.6, -349, 9.2);
    pavilion(a.x, a.z, 7, 6, a.face); pavilion(b.x, b.z, 6, 5, b.face);
    const s = W.mwNear(-34.5, -346.8, 6.35), Pm = M4(s.x, 0, s.z, s.face);
    // orange slatted screens on a white plinth along the footpath
    for (const cx of [-6.6, 6.6]) { K.box(M.plaster, 3.6, 0.42, 0.22, cx, 0, 0, { P: Pm, c: 0xf2ede2 }); for (let i = 0; i < 11; i++) K.box(M.paint, 3.3, 0.14, 0.05, cx, 0.5 + i * 0.2, 0, { P: Pm, c: 0xe3852e }); for (const e of [-1.65, 1.65]) K.box(M.paint, 0.08, 2.4, 0.1, cx + e, 0.42, 0, { P: Pm, c: 0xc86a1e }); const p = V(cx, 0, 0).applyMatrix4(Pm); col(p.x, p.z, 3.6, 0.3, s.face); }
    { const Ps = M4(0, 0, 0.2, 0, Pm); for (const e of [-1.3, 1.3]) K.box(M.teak, 0.12, 2.9, 0.12, e, 0, 0, { P: Ps, c: 0x6a4630 }); B.sign(Ps, 'steak', 0, 2.9, 0.08, 2.5, { lit: true, bc: 0x2a1c14 }); }
    P.potRow(a.x + 4.6, a.z + 1.5, a.x + 3, a.z + 4.2, 3, 1.2); P.scooter(s.x + 3.2, s.z + 2.6, s.face + 0.6); P.scooter(s.x + 4.1, s.z + 2.2, s.face + 0.7, 0x1e1e22);
    W.spots.push({ x: s.x, y: 2.8, z: s.z + 2, c: 0xffc080, i: 16, d: 15 });
    const zc = W.mwNear(-34, -346, 11);
    W.zones.push({ x: zc.x, z: zc.z, hw: 13, hd: 7, ry: zc.face });
  }

  /* ================= old teak shophouse on Mahawong: dark teak, lace eaves, orange tarps, green banner ================= */
  {
    const h0 = W.mwNear(-53, -354, 11.3), ry = h0.face, x = h0.x, z = h0.z;
    W.teakShop = { x, z };
    const Pm = M4(x, 0, z, ry), DT = 0x7a5438, DT2 = 0x8a6040;
    K.box(M.conc, 10.4, 0.12, 13.6, 0, 0, 1.4, { P: Pm, c: 0xc8c0b0 });
    // ground storey: teak boards, open shop front
    K.wall(M.teak, 8.6, 3.2, 9, 0, 0.1, 0, { P: Pm, c: DT, g: 0.3 });
    B.row(Pm, 8.6, 4.5, 0.1, ['teakOpen', 'teakOpen'], 3.1, { maxW: 3.9 });
    K.box(M.teak, 0.3, 3.1, 0.12, 0, 0.1, 4.52, { P: Pm, c: 0x5a3a24 });
    // jettied upper storey of planks with four shuttered windows
    K.box(M.teak, 9.4, 3.0, 9.8, 0, 3.3, 0.3, { P: Pm, c: DT2 }); K.box(M.teak, 9.5, 0.16, 9.9, 0, 3.22, 0.3, { P: Pm, c: 0x5a3a24 });
    B.row(M4(0, 0, 0.3, 0, Pm), 9.2, 4.9, 3.3, ['shutter', 'shutterOpen', 'shutter', 'shutter'], 3, { trim: 0x5a3a24 });
    for (const s of [-1, 1]) B.row(M4(0, 0, 0.3, s * PI / 2, Pm), 9.4, 4.7, 3.3, ['shutter', null, 'shutter'], 3, { trim: 0x5a3a24 });
    for (const s of [-1, 1]) B.row(M4(0, 0, 0, s * PI / 2, Pm), 8.6, 4.3, 0.1, [null, 'shutter', 'door'], 3.1, { trim: 0x5a3a24 });
    // lace trim under the eaves and along the jetty
    const lace = (y, zz, w, P2) => { const n = Math.round(w / 1.15), sl = w / n; for (let i = 0; i < n; i++) K.quad(M.cut, sl, 0.42, -w / 2 + (i + 0.5) * sl, y, zz, { P: P2, uv: CUT.lace }); };
    lace(3.02, 5.22, 9.4, Pm); lace(6.12, 5.75, 10.4, Pm);
    for (const s of [-1, 1]) lace(6.12, 5.4, 10.6, M4(0, 0, 0.3, s * PI / 2, Pm));
    // main roof: rusty corrugated gable, ridge along the road
    B.gable(M4(0, 6.3, 0.3, 0, Pm), 9.4, 9.8, 2.6, 0.75, M.corr, 0x9c6a52, M.teak, DT2, { barge: 0xeadbcc, bargeW: 0.16 });
    // lean-to awning over the frontage
    B.awning(M4(0, 3.2, 4.6, 0, Pm), 9.6, 3.2, 0.75, M.corr, 0xa06448, { posts: 3, postH: 3.2, pc: 0x5a3a24 });
    // orange tarps hanging from the awning edge + the green noodle banner
    for (const cx of [-2.4, 2.4]) { const g = new THREE.PlaneGeometry(4.3, 0.95, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.6 + cx) * 0.05); g.computeVertexNormals(); K.add(g, M.fabric, M4(cx, 1.96, 7.72, 0, Pm), 0xf07226); K.cyl(M.fabric, 0.07, 0.07, 4.3, cx - 2.15, 1.46, 7.72, { P: Pm, rz: -PI / 2, n: 6, c: 0xe0661e }); }
    B.sign(Pm, 'noodle', 0, 0.98, 7.82, 5.6, { board: false });
    for (const cx of [-4.7, 0, 4.7]) K.box(M.teak, 0.08, 0.95, 0.08, cx, 0.1, 7.78, { P: Pm, c: 0x5a3a24 });
    // noodle shop under the awning: tables, stools, cart, hanging bulbs
    const at = (lx, lz) => V(lx, 0, lz).applyMatrix4(Pm);
    for (const [lx, lz] of [[-2.9, 6.1], [0.4, 6.3], [-1.2, 5.2]]) { const p = at(lx, lz); P.table(p.x, p.z, ry + rnd(-0.1, 0.1), 1.2, 0.7); for (const [ox, oz] of [[-0.4, 0.6], [0.4, 0.6], [-0.4, -0.6], [0.4, -0.6]]) { const q = at(lx + ox, lz + oz); P.stool(q.x, q.z, pick([0xc8322a, 0x2a62b8, 0xc8322a])); } }
    { const p = at(3.3, 6.5); P.cart(p.x, p.z, ry, 0x2f8f3a); const q = at(4.4, 5.3); P.gasBottles(q.x, q.z, 2); const r = at(2.2, 5.0); K.cyl(M.metal, 0.28, 0.24, 0.5, r.x, 0.5, r.z, { n: 9, c: 0xc8ccd0 }); K.box(M.metal, 0.6, 0.5, 0.6, r.x, 0, r.z, { ry, c: 0x8a8c8e }); }
    for (const lx of [-3.4, -1.1, 1.2, 3.5]) { P.lampBall('warm', 0.07, lx, 2.55, 6.3, { P: Pm }); const p = at(lx, 6.3); P.halo(p.x, 2.55, p.z, 0.5, 0xffc080, 0.9); K.cable(M.wire, V(p.x, 2.95, p.z), V(p.x, 2.6, p.z), 0, 0.008, 1); }
    { const p = at(0, 6.4); P.pool(p.x, p.z, 7, 0xffb060, 0.85); W.spots.push({ x: p.x, y: 2.3, z: p.z, c: 0xffc27a, i: 26, d: 17, pri: 1 }); }
    // side lean-to kitchen, jars, plants, laundry, shrine, scooters
    K.wall(M.teak, 2.6, 2.4, 5, -5.7, 0.1, -1.5, { P: Pm, c: 0x8a6444 }); B.awning(M4(-4.4, 3.0, -1.5, -PI / 2, Pm), 5.6, 3.0, 0.6, M.corr, 0x8a8478, { brackets: false });
    for (const [lx, lz] of [[-5.2, 2.4], [-5.9, 3.1], [5.1, 3.6]]) { const p = at(lx, lz); P.jar(p.x, p.z, rnd(1, 1.3)); }
    { const a = at(-4.9, 7.6), b = at(4.9, 7.9); P.potRow(a.x, a.z, at(-4.9, 5).x, at(-4.9, 5).z, 3, 1.2); P.pot(b.x, b.z, 1.4, 'flower'); P.pot(at(5.3, 6.8).x, at(5.3, 6.8).z, 1.2); }
    { const a = at(5.6, 2.5), b = at(5.6, -3); P.laundry(a.x, a.z, b.x, b.z, 1.85); }
    { const p = at(6.3, 7.2); P.spiritHouse(p.x, p.z, ry); const s1 = at(-5.6, 7.4), s2 = at(-6.5, 7.0); P.scooter(s1.x, s1.z, ry + PI + 0.3, 0xc62a2a); P.scooter(s2.x, s2.z, ry + PI + 0.2, 0x1e1e22); }
    { const p = at(-7.5, -2), q = at(7.8, -4), r = at(0, -7.5); P.banana(p.x, p.z, 1.3); P.banana(q.x, q.z, 1.2); P.banana(r.x - 2, r.z, 1.25); P.palm(r.x + 3, r.z - 1, 9); P.tree(at(-8, -7).x, at(-8, -7).z, 1.3, { kind: 'mango' }); P.waterTank(at(6.6, -6.5).x, at(6.6, -6.5).z, 2.8); }
    col(x, z, 9.4, 9.8, ry); const lc = at(-5.7, -1.5); col(lc.x, lc.z, 2.6, 5, ry);
    W.zones.push({ x, z, hw: 9, hd: 10, ry });
  }

  /* ================= north side of Mahawong ================= */
  {
    // wood / furniture shop
    const a = W.mwNear(-16.5, -361, -11.1);
    const h = B.house({ x: a.x, z: a.z, ry: a.face, w: 9, d: 9, fl: 1, gh: 3.6, wall: 'teak', c: 0x7a5438, front: { g: ['teakOpen', 'teakOpen'] }, roof: { k: 'gable', m: 'corr', c: 0xa06448, h: 1.5, ov: 0.6 }, awn: { m: 'corr', c: 0x7a8ea4, dep: 2.2, y: 3.2 }, sign: { id: 'wood', y: 3.95, w: 4.6, out: 0.1 } });
    const at = (lx, lz) => V(lx, 0, lz).applyMatrix4(h.Pm);
    for (let i = 0; i < 6; i++) { const p = at(-3.6 + (i % 3) * 0.1, 5.3); K.box(M.teak, 0.9, 0.06, 3.2, p.x, i * 0.065, p.z, { ry: a.face + PI / 2 + rnd(-0.03, 0.03), c: pick([0xc89a6a, 0xb88a5a, 0xa87a4a]) }); }
    { const p = at(2.4, 5.5); P.table(p.x, p.z, a.face, 1.5, 0.8, 0xa87a4a); const q = at(0.2, 5.4); P.chair(q.x, q.z, a.face, 0xa87a4a); P.chair(at(0.9, 5.4).x, at(0.9, 5.4).z, a.face, 0xa87a4a); const r = at(4.1, 5.2); K.box(M.teak, 0.5, 1.6, 0.9, r.x, 0, r.z, { ry: a.face, c: 0x9a6a48 }); }
    W.spots.push({ x: at(0, 6).x, y: 2.6, z: at(0, 6).z, c: 0xffc080, i: 14, d: 14 });
    // 3-storey shophouse with the blue awning
    const b = W.mwNear(-30.5, -366, -12.5);
    const h2 = B.house({ x: b.x, z: b.z, ry: b.face, w: 13, d: 12, fl: 3, c: 0xf2e2b8, front: { g: ['shopOpen', 'roller', 'shopOpen'], u: ['glass', 'glassLit', 'glass', 'glass'] }, roof: { k: 'flat' }, awn: { m: 'fabric', c: 0x2f6fb8, dep: 2.3 }, balc: true, sign: { id: 'mart', y: 4.25, w: 5, lit: true } });
    const at2 = (lx, lz) => V(lx, 0, lz).applyMatrix4(h2.Pm);
    { const p = at2(-4, 6.8); P.crates(p.x, p.z, 4); const q = at2(-2.8, 6.9); P.crates(q.x, q.z, 3); const r = at2(4.4, 6.9); K.box(M.paint, 0.7, 1.8, 0.7, r.x, 0, r.z, { ry: b.face, c: 0xd2262a }); const s = at2(1, 7.4); P.scooter(s.x, s.z, b.face + 0.4); P.scooter(at2(1.9, 7.4).x, at2(1.9, 7.4).z, b.face + 0.5, 0xe8e6e0); }
    W.spots.push({ x: at2(0, 7).x, y: 2.6, z: at2(0, 7).z, c: 0xffe0b0, i: 18, d: 16 });
    // NE corner: white house, red tiled gable, little gabled porch
    const c = W.mwNear(14, -347.5, -14.2);
    const h3 = B.house({ x: c.x, z: c.z, ry: c.face, w: 8, d: 8, fl: 2, c: 0xf8f5ee, hood: true, front: { g: ['glass', null, 'glass'], u: ['glass', 'glassLit', 'glass'] }, roof: { k: 'gableF', m: 'tile', c: 0xc89080, h: 1.9, ov: 0.5, barge: 0xf8f5ee } });
    K.wall(M.plaster, 3.2, 3.0, 1.5, 0, 0, 4.7, { P: h3.Pm, c: 0xf8f5ee }); B.gable(M4(0, 3.0, 4.7, PI / 2, h3.Pm), 1.5, 3.2, 1.3, 0.35, M.tile, 0xc89080, M.plaster, 0xf8f5ee, { barge: 0xf8f5ee });
    B.opening(h3.Pm, 'door', 0, 0, 5.45, 3, 3);
    const at3 = (lx, lz) => V(lx, 0, lz).applyMatrix4(h3.Pm);
    { const p0 = at3(-5.5, 9.2), p1 = at3(5.5, 9.2); watWall(p0.x, p0.z, p1.x, p1.z, [[4, 7]], 0.9, 0xf4f0e6); const q = at3(-3, 7); P.car(q.x, q.z, c.face + PI / 2, 'sedan', 0xc8ccd0); P.potRow(at3(1.5, 6).x, at3(1.5, 6).z, at3(4.5, 6).x, at3(4.5, 6).z, 4, 1.2); P.tree(at3(4.8, 8).x, at3(4.8, 8).z, 0.9, { kind: 'frangipani', c: 0x86a04a }); P.spiritHouse(at3(-5, 8.3).x, at3(-5, 8.3).z, c.face); }
    W.zones.push({ x: at3(0, 4).x, z: at3(0, 4).z, hw: 7, hd: 9.5, ry: c.face });
    // บ้านไฟ teak café, set back behind a garden
    const d = W.mwNear(31, -352, -24.6);
    const h4 = B.house({ x: d.x, z: d.z, ry: d.face, w: 11, d: 10, fl: 2, gh: 3.2, c: 0xf6f2e8, up: 'teak', c2: 0xa87a54, jetty: 0.3, trim: 0x6a4630, upWin: ['shutter', 'shutterOpen'], front: { g: ['glassFront', 'teakOpen', 'glassFront'], u: ['shutter', 'shutterOpen', 'shutterOpen', 'shutter'] }, roof: { k: 'gable', m: 'tile', c: 0x9a7868, h: 3.2, ov: 0.9, barge: 0x6a4630 }, sign: { id: 'baanfai', y: 3.05, w: 2.8, lit: true, out: 0.36 }, lit: 0.6 });
    const at4 = (lx, lz) => V(lx, 0, lz).applyMatrix4(h4.Pm);
    { const g0 = at4(0, 12.5); K.add(new THREE.PlaneGeometry(15, 15).rotateX(-PI / 2), M.ground, M4(g0.x, 0.02, g0.z, d.face), 0xd8c8a0);
      for (const [lx, lz, uc] of [[-3.2, 8, 0xf2ece0], [2.6, 9.5, 0xf2ece0], [-1.5, 13.5, 0xe8d8b0], [4.2, 14.5, 0xf2ece0]]) { const p = at4(lx, lz); P.umbrella(p.x, p.z, uc, 1.3); P.table(p.x + 0.1, p.z + 0.1, d.face, 0.8, 0.8, 0x9a6a48); for (const k of [-1, 1]) P.chair(at4(lx + k * 0.8, lz).x, at4(lx + k * 0.8, lz).z, d.face - k * PI / 2, 0x7a5236); }
      for (let i = 0; i < 2; i++) { const a0 = at4(-6.5, 6 + i * 6), b0 = at4(6.5, 6.5 + i * 6); K.cable(M.wire, V(a0.x, 3.0, a0.z), V(b0.x, 3.0, b0.z), 0.5, 0.01, 8); for (let k = 1; k < 8; k++) { const t = k / 8; P.lampBall('warm', 0.06, a0.x + (b0.x - a0.x) * t, 3.0 - 0.5 * 4 * t * (1 - t) - 0.06, a0.z + (b0.z - a0.z) * t); } K.cyl(M.teak, 0.05, 0.06, 3.1, a0.x, 0, a0.z, { n: 5, c: 0x6a4630 }); K.cyl(M.teak, 0.05, 0.06, 3.1, b0.x, 0, b0.z, { n: 5, c: 0x6a4630 }); }
      P.pool(g0.x, g0.z, 10, 0xffb060, 0.7); W.spots.push({ x: g0.x, y: 2.8, z: g0.z, c: 0xffc27a, i: 22, d: 18 });
      const f0 = at4(-7.5, 19.6), f1 = at4(7.5, 19.6); run(f0.x, f0.z, f1.x, f1.z, [[5.5, 9.5]], (x0, z0, x1, z1, L, ry) => { const n = Math.max(1, Math.round(L / 2)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; K.quad(M.cut, L / n, 0.95, x0 + (x1 - x0) * t, 0.5, z0 + (z1 - z0) * t, { ry: ry + PI / 2, uv: CUT.rail, c: 0x7a5236 }); } col((x0 + x1) / 2, (z0 + z1) / 2, 0.25, L, ry); });
      { const s = at4(-3.4, 19.3); const Ps = M4(s.x, 0, s.z, d.face); for (const e of [-0.8, 0.8]) K.box(M.teak, 0.1, 2.3, 0.1, e, 0, 0, { P: Ps, c: 0x6a4630 }); B.sign(Ps, 'baanfai', 0, 2.3, 0.06, 1.7, { lit: true, bc: 0x2a2018 }); }
      P.potRow(at4(-6.8, 7).x, at4(-6.8, 7).z, at4(-6.8, 17).x, at4(-6.8, 17).z, 6, 1.3); P.potRow(at4(6.8, 8).x, at4(6.8, 8).z, at4(6.8, 18).x, at4(6.8, 18).z, 5, 1.3);
      P.tree(at4(6, 12).x, at4(6, 12).z, 1.1, { kind: 'rain' }); P.banana(at4(-8.5, 3).x, at4(-8.5, 3).z, 1.3); P.palm(at4(8.5, 2).x, at4(8.5, 2).z, 8.5); P.scooter(at4(-1, 18.3).x, at4(-1, 18.3).z, d.face + 2.2);
      W.zones.push({ x: g0.x, z: g0.z, hw: 8.2, hd: 8.5, ry: d.face });
    }
  }
}
