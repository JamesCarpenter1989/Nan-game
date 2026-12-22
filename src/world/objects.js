// Rounded street objects at real-world sizes (overrides the simple versions in props.js).
//   fuel pump 0.9 x 0.5 x 2.25 m · 240 L wheelie bin 0.58 x 0.73 x 1.07 m · 200 L drum 0.58 dia x 0.88 m
//   monobloc chair seat 0.44 m, back 0.8 m · café table 0.75 m high, 0.8 m top · park bench 1.6 m, seat 0.45 m
//   signal head 0.36 x 1.1 m with 300 mm lenses · 50 kVA pole transformer 0.5 dia x 0.9 m · pots 0.3-0.55 m
import * as THREE from 'three';
import { M4 } from './kit.js';
import { rrLoft } from './vehicles.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function addObjects(W) {
  const { K, M, P, B, SG, CUT, PAL, R, rnd, pick, col } = W;
  const lathe = (pts, n = 12) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n);
  const lampUV = (g, cell) => { const uv = g.attributes.uv, r = PAL[cell]; for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + r[2]) / 2, 0.5); return g; };
  P.lampEll = (cell, sx, sy, sz, x, y, z, Pm, o = {}) => K.add(lampUV(new THREE.SphereGeometry(1, 10, 6).scale(sx, sy, sz), cell), o.sig ? M.sig : M.lamp, M4(x, y, z, o.ry, Pm, o.rx));

  /* pots: rolled-rim terracotta, glazed bowls, square concrete planters */
  const POTC = [0xb5623c, 0x9c5234, 0x3d5f8a, 0xb9b4a8, 0x8a3a2a, 0x4a6a4a, 0xd8d0c0];
  P._pot = (x, z, s = 1, cell) => {
    const k = R(), c = pick(POTC), r = 0.2 * s, h = 0.34 * s;
    if (k < 0.2) { K.add(rrLoft([{ w: r * 1.7, d: r * 1.7, y: 0, r: 0.03 }, { w: r * 2.1, d: r * 2.1, y: h, r: 0.04 }, { w: r * 2.2, d: r * 2.2, y: h + 0.03, r: 0.04 }, { w: r * 1.8, d: r * 1.8, y: h + 0.03, r: 0.03 }]), M.conc, M4(x, 0, z, R()), 0xd0cabc); }
    else K.add(lathe([[r * 0.62, 0], [r * 0.7, 0.01], [r * (k < 0.6 ? 0.98 : 1.12), h * (k < 0.6 ? 0.86 : 0.55)], [r * (k < 0.6 ? 1.0 : 0.95), h * 0.9], [r * 1.12, h * 0.93], [r * 1.1, h], [r * 0.92, h - 0.01], [0.001, h - 0.03]], 9), M.paint, M4(x, 0, z), c);
    const kind = cell || pick(['fern', 'fern', 'bush', 'flower']);
    P._bush(x, z, rnd(0.7, 1.0) * s, rnd(0.7, 1.15) * s, kind, kind === 'flower' ? 0xffffff : pick([0xb8d880, 0x9cc468, 0xd0e098]), h * 0.85);
  };
  /* 240 L wheelie bin */
  P._bin = (x, z, ry = 0, c = 0x2f7a3a) => {
    const Pm = M4(x, 0, z, ry);
    K.add(rrLoft([{ w: 0.46, d: 0.56, y: 0.06, r: 0.07 }, { w: 0.56, d: 0.7, y: 0.95, r: 0.08 }, { w: 0.6, d: 0.74, y: 0.98, r: 0.08 }], { bottom: true }), M.paint, Pm, c);
    K.add(rrLoft([{ w: 0.6, d: 0.76, y: 0.98, r: 0.08 }, { w: 0.6, d: 0.76, y: 1.02, r: 0.09 }, { w: 0.5, d: 0.64, y: 1.07, r: 0.14 }]), M.paint, Pm, c);
    K.cyl(M.paint, 0.016, 0.016, 0.5, -0.25, 0.99, -0.4, { P: Pm, n: 5, rz: -PI / 2, c: 0x2a2a2c });
    for (const s of [-1, 1]) K.cyl(M.paint, 0.1, 0.1, 0.05, s * 0.24 - (s > 0 ? 0.05 : 0), 0.1, -0.3, { P: Pm, n: 10, rz: -PI / 2, c: 0x1a1a1c });
  };
  /* 200 L steel drum with rolling hoops */
  P._barrel = (x, z, c = 0x2a5fa8) => {
    K.add(lathe([[0.275, 0], [0.29, 0.02], [0.285, 0.28], [0.3, 0.295], [0.285, 0.31], [0.285, 0.57], [0.3, 0.585], [0.285, 0.6], [0.29, 0.86], [0.285, 0.88], [0.27, 0.88], [0.265, 0.855], [0.001, 0.855]], 14), M.carpaint, M4(x, 0, z), c);
    K.cyl(M.metal, 0.03, 0.03, 0.02, x + 0.16, 0.855, z + 0.05, { n: 6, c: 0x9a9ea2 });
  };
  /* monobloc plastic chair */
  P._chair = (x, z, ry, c = 0xc8322a) => {
    const Pm = M4(x, 0, z, ry);
    K.add(rrLoft([{ w: 0.42, d: 0.42, y: 0.4, r: 0.07 }, { w: 0.45, d: 0.45, y: 0.44, r: 0.09 }]), M.paint, Pm, c);
    K.add(rrLoft([{ w: 0.4, d: 0.035, y: 0, r: 0.016 }, { w: 0.44, d: 0.035, y: 0.26, r: 0.016 }, { w: 0.36, d: 0.03, y: 0.4, r: 0.014 }]), M.paint, M4(0, 0.42, -0.2, 0, Pm, -0.2), c);
    for (const sx of [-1, 1]) { for (const sz of [-1, 1]) K.rod(M.paint, V(sx * 0.2, 0, sz * 0.2 - (sz < 0 ? 0.03 : 0)), V(sx * 0.17, 0.41, sz * 0.17), 0.016, { P: Pm, n: 5, r2: 0.024, c }); K.rod(M.paint, V(sx * 0.21, 0.62, 0.17), V(sx * 0.2, 0.66, -0.2), 0.016, { P: Pm, n: 5, c }); K.rod(M.paint, V(sx * 0.21, 0.42, 0.17), V(sx * 0.21, 0.62, 0.17), 0.014, { P: Pm, n: 5, c }); }
  };
  /* plastic stool */
  P._stool = (x, z, c = 0xc8322a) => {
    K.add(rrLoft([{ w: 0.34, d: 0.34, y: 0, r: 0.05 }, { w: 0.27, d: 0.27, y: 0.42, r: 0.05 }, { w: 0.29, d: 0.29, y: 0.445, r: 0.06 }, { w: 0.26, d: 0.26, y: 0.455, r: 0.07 }]), M.paint, M4(x, 0, z, R()), c);
    K.cyl(M.paint, 0.03, 0.03, 0.004, x, 0.455, z, { n: 6, c: 0x1a1a1c });
  };
  /* tables: round café table when square-ish, folding steel table otherwise */
  P._table = (x, z, ry, w = 1.2, d = 0.7, c = 0xb8bcc0) => {
    const Pm = M4(x, 0, z, ry);
    if (Math.abs(w - d) < 0.05) {
      K.add(lathe([[0.001, 0.715], [w / 2 - 0.01, 0.715], [w / 2, 0.73], [w / 2 - 0.01, 0.75], [0.001, 0.75]], 16), M.teak, Pm, c); K.cyl(M.metal, 0.03, 0.03, 0.7, 0, 0.02, 0, { P: Pm, n: 8, c: 0x2a2a2c });
      K.add(lathe([[0.24, 0], [0.24, 0.015], [0.05, 0.04], [0.03, 0.06]], 12), M.metal, Pm, 0x2a2a2c);
    } else {
      K.add(rrLoft([{ w, d, y: 0.715, r: 0.04 }, { w, d, y: 0.74, r: 0.045 }, { w: w - 0.015, d: d - 0.015, y: 0.75, r: 0.05 }], { bottom: true }), M.metal, Pm, c);
      for (const sx of [-1, 1]) { for (const sz of [-1, 1]) K.rod(M.metal, V(sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.03)), V(sx * (w / 2 - 0.1), 0.72, -sz * (d / 2 - 0.12)), 0.012, { P: Pm, n: 5, c: 0x8a8c8e }); }
    }
    K.cyl(M.paint, 0.04, 0.035, 0.11, 0.1, 0.75, 0, { n: 8, P: Pm, c: 0xd8d0c0 }); K.add(rrLoft([{ w: 0.14, d: 0.1, y: 0, r: 0.02 }, { w: 0.14, d: 0.1, y: 0.1, r: 0.03 }]), M.paint, M4(-0.2, 0.75, 0.05, 0.3, Pm), pick([0xc8322a, 0x2a62b8, 0x3a8a4a]));
  };
  /* slatted bench with cast ends */
  P.bench = (x, z, ry, L = 1.6, c = 0x9a6a48) => K.nc(() => {
    const Pm = M4(x, 0, z, ry);
    for (const sx of [-1, 1]) { K.rod(M.metal, V(sx * (L / 2 - 0.12), 0, 0.22), V(sx * (L / 2 - 0.12), 0.44, 0.2), 0.02, { P: Pm, n: 6, c: 0x2a2a2c }); K.rod(M.metal, V(sx * (L / 2 - 0.12), 0, -0.2), V(sx * (L / 2 - 0.12), 0.86, -0.3), 0.02, { P: Pm, n: 6, c: 0x2a2a2c }); K.rod(M.metal, V(sx * (L / 2 - 0.12), 0.62, 0.2), V(sx * (L / 2 - 0.12), 0.62, -0.25), 0.018, { P: Pm, n: 6, c: 0x2a2a2c }); K.rod(M.metal, V(sx * (L / 2 - 0.12), 0.44, 0.2), V(sx * (L / 2 - 0.12), 0.62, 0.2), 0.016, { P: Pm, n: 6, c: 0x2a2a2c }); }
    for (let i = 0; i < 4; i++) K.box(M.teak, L, 0.03, 0.085, 0, 0.44, 0.18 - i * 0.11, { P: Pm, c, r: 0.012 });
    for (let i = 0; i < 3; i++) K.box(M.teak, L, 0.085, 0.03, 0, 0.55 + i * 0.11, -0.23 - i * 0.025, { P: Pm, c, r: 0.012, rx: -0.2 });
    col(x, z, L, 0.6, ry);
  });
  /* fuel dispenser with hoses and nozzles; Pp frame: faces along local z */
  P.pump = (Pp, RED, YEL) => {
    K.add(rrLoft([{ w: 0.96, d: 0.56, y: 0, r: 0.05 }, { w: 0.96, d: 0.56, y: 0.1, r: 0.05 }]), M.paint, Pp, 0x3a3a3c);
    K.add(rrLoft([{ w: 0.88, d: 0.48, y: 0.1, r: 0.07 }, { w: 0.88, d: 0.48, y: 1.2, r: 0.07 }, { w: 0.9, d: 0.5, y: 1.25, r: 0.08 }, { w: 0.9, d: 0.5, y: 1.9, r: 0.08 }, { w: 0.86, d: 0.46, y: 1.95, r: 0.1 }]), M.carpaint, Pp, 0xf2f0ea);
    K.add(rrLoft([{ w: 0.94, d: 0.54, y: 1.95, r: 0.1 }, { w: 0.96, d: 0.56, y: 2.12, r: 0.12 }, { w: 0.9, d: 0.5, y: 2.22, r: 0.16 }, { w: 0.7, d: 0.34, y: 2.25, r: 0.16 }]), M.carpaint, Pp, RED);
    K.add(rrLoft([{ w: 0.9, d: 0.5, y: 1.2, r: 0.075 }, { w: 0.9, d: 0.5, y: 1.25, r: 0.08 }], { top: false }), M.carpaint, Pp, YEL);
    for (const s of [1, -1]) {
      K.quad(M.signLit, 0.7, 1.62, 0, 1.03, s * 0.246, { P: Pp, ry: s < 0 ? PI : 0, uv: SG.pump });
      for (const [sx, col2] of [[-1, 0x2f9a4a], [1, 0xe8862a]]) {
        const hx = sx * 0.49, a = V(hx, 2.0, s * 0.12).applyMatrix4(Pp), b = V(hx + sx * 0.05, 1.12, s * 0.14).applyMatrix4(Pp);
        K.add(rrLoft([{ w: 0.07, d: 0.16, y: 0, r: 0.02 }, { w: 0.07, d: 0.16, y: 0.3, r: 0.03 }]), M.paint, M4(hx, 0.92, s * 0.13, 0, Pp), 0x2a2a2c);
        K.cable(M.wire, a, b, 0.62, 0.016, 8);
        K.rod(M.paint, V(hx + sx * 0.05, 1.12, s * 0.14), V(hx + sx * 0.05, 1.3, s * 0.1), 0.028, { P: Pp, n: 6, c: col2 }); K.rod(M.metal, V(hx + sx * 0.05, 1.12, s * 0.14), V(hx + sx * 0.035, 0.98, s * 0.2), 0.012, { P: Pp, n: 5, c: 0xb8bcc2 });
      }
    }
  };
  /* small domestic water meter on a riser by a wall */
  P.waterMeter = (x, z, ry = 0) => K.nc(() => {
    const Pm = M4(x, 0, z, ry);
    for (const sx of [-0.16, 0.16]) K.cyl(M.paint, 0.016, 0.016, 0.3, sx, 0, 0, { P: Pm, n: 6, c: 0x2a62b8 });
    K.cyl(M.paint, 0.016, 0.016, 0.32, -0.16, 0.3, 0, { P: Pm, n: 6, rz: -PI / 2, c: 0x2a62b8 });
    K.sph(M.paint, 1, 0, 0.31, 0, { P: Pm, n: 8, m: 5, sc: [0.05, 0.04, 0.05], c: 0x2a6fd0 }); K.cyl(M.metal, 0.035, 0.035, 0.02, 0, 0.345, 0, { P: Pm, n: 8, c: 0xd8d8d0 });
    K.box(M.paint, 0.05, 0.015, 0.02, 0.11, 0.33, 0, { P: Pm, c: 0xc8322a });
  });
  /* pole-mounted distribution transformer (Pm = pole frame) */
  P.transformer = (Pm) => {
    K.box(M.metal, 0.9, 0.08, 0.5, 0, 5.9, 0.45, { P: Pm, c: 0x8a8c88, r: 0.02 });
    K.add(lathe([[0.001, 0], [0.24, 0], [0.26, 0.03], [0.26, 0.82], [0.24, 0.87], [0.12, 0.92], [0.001, 0.93]], 14), M.carpaint, M4(0, 5.98, 0.48, 0, Pm), 0x7f8a8c);
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; if (Math.abs(Math.sin(a)) > 0.92 && Math.cos(a) < 0.5) continue; K.box(M.paint, 0.012, 0.6, 0.09, Math.cos(a) * 0.3, 6.1, 0.48 + Math.sin(a) * 0.3, { P: Pm, ry: -a + PI / 2, c: 0x76807f }); }
    for (const ox of [-0.13, 0, 0.13]) K.add(lathe([[0.02, 0], [0.045, 0.02], [0.02, 0.05], [0.05, 0.08], [0.02, 0.11], [0.05, 0.14], [0.02, 0.17], [0.015, 0.24], [0.001, 0.24]], 7), M.paint, M4(ox, 6.88, 0.48, 0, Pm), 0x6e3a2a);
    K.cyl(M.paint, 0.035, 0.035, 0.14, 0.2, 6.3, 0.2, { P: Pm, n: 6, c: 0x2a2a2c });
  };
  /* Lanna-roofed traffic signal with rounded housing and hooded lenses */
  P.trafficLight = (x, z, ry, state = 0) => {
    const Pm = M4(x, 0, z, ry), BR = 0x5a3a28;
    K.add(lathe([[0.19, 0], [0.19, 0.05], [0.14, 0.12], [0.13, 0.5], [0.105, 0.56], [0.09, 0.6], [0.085, 4.3]], 10), M.paint, Pm, BR);
    K.add(rrLoft([{ w: 0.3, d: 0.22, y: 3.22, r: 0.07 }, { w: 0.36, d: 0.28, y: 3.27, r: 0.09 }, { w: 0.36, d: 0.28, y: 4.27, r: 0.09 }, { w: 0.3, d: 0.22, y: 4.32, r: 0.07 }], { bottom: true }), M.paint, M4(0, 0, 0.22, 0, Pm), 0x1c1c1c);
    K.box(M.paint, 0.5, 1.2, 0.02, 0, 3.17, 0.09, { P: Pm, c: 0x161616, r: 0.008 });
    ['red', 'amber', 'green'].forEach((n, i) => {
      const y = 4.1 - i * 0.33;
      if (i === state) { P.lampEll(n, 0.125, 0.125, 0.03, 0, y, 0.36, Pm, { sig: true }); const hp = V(0, y, 0.44).applyMatrix4(Pm); P.halo(hp.x, hp.y, hp.z, 0.45, [0xff3b2f, 0xffb020, 0x3bff6a][i], 0.8); }
      else K.sph(M.glass, 1, 0, y, 0.36, { P: Pm, n: 10, m: 5, sc: [0.125, 0.125, 0.03], c: [0x7a2a22, 0x7a5a18, 0x1c6a30][i] });
      const hood = new THREE.CylinderGeometry(0.15, 0.15, 0.2, 10, 1, true, -PI / 2, PI); hood.rotateX(PI / 2); K.add(hood, M.fabric, M4(0, y, 0.46, 0, Pm), 0x141414);
    });
    B.hip(M4(0, 4.4, 0.12, 0, Pm), 0.85, 0.75, 0.38, 0.1, M.tile, 0x9a5a40); K.cone(M.gold, 0.06, 0.32, 0, 4.77, 0.12, { P: Pm, n: 6 });
    col(x, z, 0.4, 0.4, 0);
  };
  /* little wooden hut with the old ox-cart */
  P.cartHut = (x, z, ry = 0) => {
    const Pm = M4(x, 0, z, ry), TK = 0x6a4630;
    for (const sx of [-1.15, 1.15]) for (const sz of [-1.15, 1.15]) { K.cyl(M.teak, 0.07, 0.085, 2.25, sx, 0, sz, { P: Pm, n: 8, c: TK }); K.add(rrLoft([{ w: 0.3, d: 0.3, y: 0, r: 0.04 }, { w: 0.22, d: 0.22, y: 0.14, r: 0.04 }]), M.conc, M4(sx, 0, sz, 0, Pm), 0xc8c2b4); }
    for (const s of [-1, 1]) { K.cyl(M.teak, 0.05, 0.05, 2.5, s * 1.15, 2.2, -1.25, { P: Pm, n: 6, rx: PI / 2, c: TK }); K.cyl(M.teak, 0.05, 0.05, 2.5, -1.25, 2.2, s * 1.15, { P: Pm, n: 6, rz: -PI / 2, c: TK }); }
    B.hip(M4(0, 2.25, 0, 0, Pm), 2.5, 2.5, 1.15, 0.5, M.tile, 0x8a6a56);
    // cart: plank bed, slatted sides, 1.2 m spoked wheels, twin shafts
    const Pc = M4(0, 0, -0.1, 0.25, Pm);
    K.box(M.teak, 1.0, 0.06, 1.5, 0, 0.66, 0, { P: Pc, c: 0x8a6444, r: 0.015 });
    for (const sx of [-1, 1]) {
      for (const pz of [-0.68, 0, 0.68]) K.cyl(M.teak, 0.022, 0.022, 0.36, sx * 0.48, 0.72, pz, { P: Pc, n: 5, c: TK });
      for (const y of [0.86, 1.02]) K.box(M.teak, 0.03, 0.07, 1.5, sx * 0.48, y, 0, { P: Pc, c: 0x8a6444, r: 0.01 });
      const t = new THREE.TorusGeometry(0.58, 0.035, 6, 20); t.rotateY(PI / 2); K.add(t, M.teak, M4(sx * 0.62, 0.61, 0, 0, Pc), 0x5a3a24);
      for (let k = 0; k < 6; k++) K.add(new THREE.CylinderGeometry(0.018, 0.018, 1.14, 5), M.teak, M4(sx * 0.62, 0.61, 0, 0, Pc, k * PI / 6), 0x6a4630);
      K.cyl(M.teak, 0.07, 0.07, 0.16, sx * 0.62 - 0.08, 0.61, 0, { P: Pc, n: 8, rz: -PI / 2, c: 0x4a2e1c });
      K.rod(M.teak, V(sx * 0.36, 0.66, 0.7), V(sx * 0.3, 0.3, 2.3), 0.03, { P: Pc, n: 6, c: TK });
    }
    K.cyl(M.teak, 0.03, 0.03, 1.3, -0.65, 0.61, 0, { P: Pc, n: 6, rz: -PI / 2, c: 0x4a2e1c });
    col(x, z, 2.5, 2.5, ry);
  };
}
