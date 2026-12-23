// Route 3, segment I: Phakong Rd from (74,-611) south to the built test section (~z -365), both sides,
// including the traffic-light junction at z -531 and the Vespresso / Cafe Nan shophouse row.
// Surveyed from Street View + satellite: see nan/survey/route3/segI.md.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeTex } from './segI_tex.js';
import { buildWest } from './segI_west.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(W) {
  const { K, M, CUT, FA, B, P, col, rnd, pick, R } = W;
  const PH = W.roads.PH;
  const { IM, IL, U } = makeTex(W);
  const night = W.ctx.night;

  /* ---------- frames ---------- */
  const sOfZ = (z) => { let lo = 0, hi = PH.len; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (PH.at(m).z > z) lo = m; else hi = m; } return lo; };
  const ES = PH.at(sOfZ(-500), 1).x > PH.at(sOfZ(-500), 0).x ? 1 : -1;
  // frame on the building line: side +1 = east, -1 = west; local +z points at the road; local x = sx * metres south
  // distances from the centre line are the surveyed ones for the old 9 m + 3.3 m pavements; PH.re() moves them to today's cross-section
  const at = (s, off = 0) => PH.at(s, PH.re ? PH.re(s, off) : off);
  const fr = (s, off, side) => { const a = at(s, ES * side * off); a.face = Math.atan2(-ES * side * a.nx, -ES * side * a.nz); a.Pm = M4(a.x, 0, a.z, a.face); a.sx = side > 0 ? 1 : -1; a.side = side; a.off = off; return a; };
  const frZ = (z, off, side) => fr(sOfZ(z), off, side);
  // plot from the two front corners (game coords, north then south) at a given distance from the centreline
  const plot = (side, p0, p1, off) => { const s0 = PH.near(p0[0], p0[1]).s, s1 = PH.near(p1[0], p1[1]).s, a = fr((s0 + s1) / 2, off, side); a.w = Math.abs(s1 - s0); return a; };
  // local point in a frame. Things set out in front of a building line (scooters, parked cars, sign posts, stalls) were measured
  // from the old cross-section too: keep them on the pavement / at the kerb they stood at instead of carrying them out into the road.
  const L = (a, u, lz, y = 0) => {
    if (PH.re && a.off != null && a.s != null && lz > 0.25) {
      const f = Math.abs(PH.re(a.s, ES * a.side * a.off)), D = a.off - f, o = a.off - lz;   // D: how far this frontage came forward
      if (D > 1e-3) lz = Math.max(0.25, f - (o >= 7.94 ? o - D : o > 4.5 ? Math.max(o - D, Math.min(o, 4.8)) : o));
    }
    return V(a.sx * u, y, lz).applyMatrix4(a.Pm);
  };
  const sideM = (a, us, lz = 0, out = 0.03) => M4(a.sx * us * (a.w / 2 + out), 0, lz, a.sx * us * PI / 2, a.Pm); // frame on the north (us -1) / south (us +1) wall; x' = (sx*us) * depth from front
  const poly = (mat, pts, y, c) => {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * -q.z - q.x * -p.z; } if (ar < 0) pts = pts.slice().reverse();
    const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
    const sc = mat.userData.s || 1, pp = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / sc, pp.getZ(i) / sc); g.translate(0, y, 0); K.nc(() => K.add(g, mat, null, c));
  };
  const lightSpot = (p, y, c, i, d, pri) => W.spots.push({ x: p.x, y, z: p.z, c, i, d, pri });

  /* ---------- building helpers (all in the plot frame: u = metres south of the plot centre, z = 0 the front wall) ---------- */
  const T = {
    solid(a, d, H, c, o = {}) { const w = o.w || a.w, u = o.u || 0, z0 = o.z0 || 0; K.wall(M[o.m || 'plaster'], w, H, d, a.sx * u, o.y || 0, z0 - d / 2, { P: a.Pm, c, g: o.g == null ? 0.3 : o.g }); if (o.col !== false) { const p = L(a, u, z0 - d / 2); col(p.x, p.z, w, d, a.face); } },
    box(a, mat, w, h, d, u, y, z, c, o = {}) { K.box(mat, w, h, d, a.sx * u, y, z, Object.assign({ P: a.Pm, c }, o)); },
    // textured panel on the front (cell from the segment atlas), n repeats across
    face(a, cell, u0, u1, y0, y1, z = 0.03, o = {}) { const n = o.n || 1, w = (u1 - u0) / n; for (let i = 0; i < n; i++) K.quad(o.lit ? IL : IM, w, y1 - y0, a.sx * (u0 + w * (i + 0.5)), (y0 + y1) / 2, z, { P: a.Pm, uv: U[cell], c: o.c, rx: o.rx }); },
    fa(a, cell, u0, u1, y0, y1, z = 0.03, c) { K.quad(M.fac, u1 - u0, y1 - y0, a.sx * (u0 + u1) / 2, (y0 + y1) / 2, z, { P: a.Pm, uv: FA[cell], c }); },
    // panel on a side wall: us -1 north / +1 south, t0..t1 = metres back from the front
    side(a, us, cell, t0, t1, y0, y1, o = {}) { const Ps = sideM(a, us, 0, o.out == null ? 0.03 : o.out), n = o.n || 1, w = (t1 - t0) / n, k = a.sx * us; for (let i = 0; i < n; i++) K.quad(o.fa ? M.fac : o.lit ? IL : IM, w, y1 - y0, k * (t0 + w * (i + 0.5)), (y0 + y1) / 2, 0, { P: Ps, uv: (o.fa ? FA : U)[cell], c: o.c }); },
    sign(a, cell, u0, u1, y0, y1, z, o = {}) { K.box(M.paint, u1 - u0 + 0.1, y1 - y0 + 0.1, 0.06, a.sx * (u0 + u1) / 2, y0 - 0.05, z - 0.04, { P: a.Pm, c: o.bc == null ? 0x3a3a3a : o.bc }); T.face(a, cell, u0, u1, y0, y1, z, { lit: o.lit !== false }); },
    slab(a, mat, u0, u1, z0, z1, y, c, h = 0.03) { K.nc(() => K.box(mat, u1 - u0, h, z1 - z0, a.sx * (u0 + u1) / 2, y - h, (z0 + z1) / 2, { P: a.Pm, c })); },
    floor(a, cell, u0, u1, z0, z1, y, step = 3.2) { K.nc(() => { for (let u = u0; u < u1 - 0.01; u += step) for (let z = z0; z < z1 - 0.01; z += step) { const ua = a.sx * u, ub = a.sx * Math.min(u1, u + step); K.flat(IM, Math.min(ua, ub), z, Math.max(ua, ub), Math.min(z1, z + step), y, { uv: U[cell], P: a.Pm }); } }); },
    parapet(a, d, H, c, ph = 0.7, o = {}) { const w = o.w || a.w, u = a.sx * (o.u || 0), z0 = o.z0 || 0; K.box(M.plaster, w + 0.1, ph, 0.2, u, H, z0 - 0.08, { P: a.Pm, c }); K.box(M.plaster, w + 0.1, ph, 0.2, u, H, z0 - d + 0.08, { P: a.Pm, c }); for (const s of [-1, 1]) K.box(M.plaster, 0.2, ph, d - 0.3, u + s * (w / 2 - 0.05), H, z0 - d / 2, { P: a.Pm, c }); },
    hip(a, d, H, h, ov, c, o = {}) { B.hip(M4(a.sx * (o.u || 0), H, (o.z0 || 0) - d / 2, 0, a.Pm), o.w || a.w, d, h, ov, M[o.m || 'tile'], c); },
    // lean-to roof from the front wall out over the pavement
    skirt(a, u0, u1, y, dep, drop, c, o = {}) { B.awning(M4(a.sx * (u0 + u1) / 2, y, o.z || 0, 0, a.Pm), u1 - u0, dep, drop, M[o.m || 'tile'], c, { brackets: false }); },
    skirtSide(a, us, t0, t1, y, dep, drop, c, m = 'tile') { const k = a.sx * us; B.awning(M4(k * (t0 + t1) / 2, y, 0, 0, sideM(a, us, 0, 0)), t1 - t0, dep, drop, M[m], c, { brackets: false }); },
    tarp(a, u0, u1, y, dep, drop, c, z = 0) { const sl = Math.hypot(dep, drop), an = Math.atan2(drop, dep); K.nc(() => K.box(M.fabric, u1 - u0, 0.03, sl, a.sx * (u0 + u1) / 2, y - drop / 2, z + dep / 2, { P: a.Pm, c, rx: an })); },
    win(a, cell, u, y0, z, o = {}) { B.opening(a.Pm, cell, a.sx * u, y0, z, 3, 3.2, Object.assign({ streak: false }, o)); },
    // rooftop / freestanding billboard: frame of steel posts and a panel facing local +z of Pb
    bill(Pb, cell, w, h, y0, o = {}) { const n = Math.max(2, Math.round(w / 3.5)); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.3 + i * (w - 0.6) / (n - 1); K.box(M.metal, 0.12, y0 + h, 0.12, x, o.base || 0, -0.25, { P: Pb, c: 0x6a6660 }); K.rod(M.metal, V(x, o.base || 0, -1.8).applyMatrix4(Pb), V(x, (o.base || 0) + y0 + h * 0.7, -0.25).applyMatrix4(Pb), 0.04, { n: 4, c: 0x6a6660 }); } K.box(M.paint, w, h, 0.1, 0, (o.base || 0) + y0, -0.12, { P: Pb, c: o.bc == null ? 0x5a5c60 : o.bc }); K.quad(o.lit ? IL : IM, w - 0.15, h - 0.15, 0, (o.base || 0) + y0 + h / 2, -0.06, { P: Pb, uv: U[cell] }); },
    scooters(a, u0, u1, z, n, tilt = 0.5, real = 0) { for (let i = 0; i < n; i++) { const p = L(a, u0 + (u1 - u0) * (n === 1 ? 0.5 : i / (n - 1)), z + rnd(-0.15, 0.15)); (i < real ? P.scooter : T.moped)(p.x, p.z, a.face + PI + a.sx * tilt + rnd(-0.15, 0.15)); } },
    // cheap stand-ins for parked vehicles (the detailed ones cost ~3k / ~6k triangles each)
    moped(x, z, ry, c) { const Pm = M4(x, 0, z, ry, null, 0, 0.1); c = c || pick([0xc8322a, 0x2a55b8, 0xe8e6e0, 0x24262a, 0x9cc4b0, 0xd8a03a, 0xd86a8a]); K.nc(() => { for (const wz of [-0.62, 0.62]) { const g = new THREE.CylinderGeometry(0.24, 0.24, 0.1, 9); g.rotateZ(PI / 2); K.add(g, M.paint, M4(0, 0.24, wz, 0, Pm), 0x18181a); } K.box(M.paint, 0.3, 0.3, 0.95, 0, 0.3, 0.12, { P: Pm, c, r: 0.09 }); K.box(M.paint, 0.34, 0.62, 0.12, 0, 0.32, -0.42, { P: Pm, c, r: 0.05, rx: -0.25 }); K.box(M.paint, 0.28, 0.1, 0.62, 0, 0.68, 0.26, { P: Pm, c: 0x1c1c1e, r: 0.04 }); K.box(M.metal, 0.56, 0.04, 0.04, 0, 1.0, -0.5, { P: Pm, c: 0x2a2a2c }); K.box(M.metal, 0.05, 0.5, 0.05, 0, 0.55, -0.52, { P: Pm, c: 0x8a8c8e, rx: -0.3 }); }); col(x, z, 0.5, 1.6, ry); },
    lowCar(x, z, ry, kind, c) { const Pm = M4(x, 0, z, ry), pk = kind === 'pickup', Lc = pk ? 5.2 : 4.4; c = c || 0xd8dade; K.box(M.carpaint, 1.76, 0.62, Lc, 0, 0.3, 0, { P: Pm, c, r: 0.22 }); K.box(M.carpaint, 1.6, 0.6, pk ? 1.9 : 2.3, 0, 0.88, pk ? 0.5 : 0.1, { P: Pm, c, r: 0.26 }); K.nc(() => { K.box(M.glass, 1.63, 0.34, (pk ? 1.9 : 2.3) - 0.3, 0, 1.03, pk ? 0.5 : 0.1, { P: Pm, c: 0xffffff, r: 0.1 }); if (pk) K.box(M.paint, 1.5, 0.05, 1.9, 0, 0.86, -1.5, { P: Pm, c: 0x2a2a2c }); for (const sx of [-0.82, 0.82]) for (const wz of [-Lc * 0.31, Lc * 0.31]) { const g = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 10); g.rotateZ(PI / 2); K.add(g, M.paint, M4(sx, 0.33, wz, 0, Pm), 0x18181a); } }); col(x, z, 1.8, Lc, ry); },
    lattice(x, z, h, b, t, cols, r = 0.07, sec = 4.5) { K.nc(() => { const n = Math.round(h / sec), wAt = (y) => b + (t - b) * y / h; for (let i = 0; i < n; i++) { const y0 = i * h / n, y1 = (i + 1) * h / n, w0 = wAt(y0) / 2, w1 = wAt(y1) / 2, c = cols[i % cols.length]; const C0 = [[-w0, -w0], [w0, -w0], [w0, w0], [-w0, w0]], C1 = [[-w1, -w1], [w1, -w1], [w1, w1], [-w1, w1]]; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; K.rod(M.paint, V(x + C0[k][0], y0, z + C0[k][1]), V(x + C1[k][0], y1, z + C1[k][1]), r, { n: 4, c }); K.rod(M.paint, V(x + C0[k][0], y0, z + C0[k][1]), V(x + C1[k2][0], y1, z + C1[k2][1]), r * 0.55, { n: 3, c }); K.rod(M.paint, V(x + C1[k][0], y1, z + C1[k][1]), V(x + C1[k2][0], y1, z + C1[k2][1]), r * 0.55, { n: 3, c }); } } }); col(x, z, b, b, 0); },
  };
  const env = { W, K, M, CUT, FA, B, P, col, rnd, pick, R, PH, IM, IL, U, T, L, fr, frZ, plot, sideM, poly, lightSpot, sOfZ, ES, V };

  /* =====================================================================
     THE CROSS STREET at z -531 (traffic lights). Not in W.ROADS, so it is drawn here.
     ===================================================================== */
  // (street.js now owns it as W.roads.XS, a normal road: flush with Phakong's dropped kerbs. The fallback draws the old stand-alone strip.)
  const ux = 0.936, uz = 0.352, JC = W.roads.XS ? W.roads.XS.jc : PH.at(sOfZ(-531));
  const XR = W.roads.XS || W.makeRoad('phakong-cross', 9, 2.6, [[JC.x - ux * 78, JC.z - uz * 78], [JC.x, JC.z], [JC.x + ux * 78, JC.z + uz * 78]]);
  const zebra = (road, s, hw, y) => { for (let o = -hw + 0.3; o < hw - 0.5; o += 1.1) W.ribbon(M.mark, road, s - 1.5, s + 1.5, o, o + 0.55, y, { metric: 1.6, v: 1.6, step: 3, c: 0xf2efe6 }); };
  const sJ = XR.near(JC.x, JC.z).s, XN = XR.at(sJ + 30, 1).z < XR.at(sJ + 30, 0).z ? 1 : -1; // XN: offset sign of the north side
  env.XR = XR; env.sJ = sJ; env.XN = XN;
  if (!W.roads.XS) {
    const AS = M.asph.clone(); AS.name = 'segIroad'; AS.userData = Object.assign({}, M.asph.userData, { cast: false }); AS.polygonOffset = true; AS.polygonOffsetFactor = -6; AS.polygonOffsetUnits = -12;
    const CS = M.conc.clone(); CS.name = 'segIroadW'; CS.userData = Object.assign({}, M.conc.userData, { cast: false }); CS.polygonOffset = true; CS.polygonOffsetFactor = -6; CS.polygonOffsetUnits = -12;
    const inPH = (x, z) => PH.near(x, z).d < 4.3;
    // west arm pale concrete, east arm asphalt; raised 16 cm where they cross Phakong's pavements (covers its kerb)
    W.ribbon(CS, XR, 0, sJ - 8.1, -4.5, 4.5, 0.03, { v: 12, step: 4, c: 0xc9c4b8 }); W.ribbon(AS, XR, sJ + 8.1, XR.len, -4.5, 4.5, 0.03, { v: 12, step: 4 });
    W.ribbon(CS, XR, sJ - 8.1, sJ - 4.3, -5.4, 5.4, 0.158, { v: 12, step: 1.9, c: 0xc9c4b8 }); W.ribbon(AS, XR, sJ + 4.3, sJ + 8.1, -5.4, 5.4, 0.158, { v: 12, step: 1.9 });
    for (const sd of [-1, 1]) {
      const far = (x, z) => PH.near(x, z).d < 8.6;
      W.ribbon(M.pave, XR, 0, XR.len, sd * 4.64, sd * 7.1, 0.095, { v: 3.3, step: 1, skip: far });
      W.ribbon(M.conc, XR, 0, XR.len, sd * 4.5, sd * 4.66, 0.15, { v: 3, step: 1, skip: far, c: 0xd6d0c2 });
      W.ribbon(M.mark, XR, 0, XR.len, sd * 4.0, sd * 4.14, 0.045, { metric: 1.6, v: 1.6, step: 2, c: 0xf0ede4, skip: (x, z) => PH.near(x, z).d < 9 });
    }
    W.ribbon(M.mark, XR, 0, XR.len, -0.07, 0.07, 0.045, { metric: 1.6, v: 1.6, step: 2, c: 0xe8b020, skip: (x, z, s) => PH.near(x, z).d < 12 || (s % 8) > 4 });
    const sP = PH.near(JC.x, JC.z).s; zebra(PH, sP - 10.5, 4.4, 0.036); zebra(PH, sP + 10.5, 4.4, 0.036); zebra(XR, sJ - 11.5, 4.4, 0.047); zebra(XR, sJ + 11.5, 4.4, 0.047);
  } else { // zebra crossings on the four arms (the road itself, its kerbs, pavements and lines come from street.js)
    const sP = PH.near(JC.x, JC.z).s; zebra(PH, sP - 9.2, 4.4, 0.036); zebra(PH, sP + 9.2, 4.4, 0.036); zebra(XR, sJ - 9.4, 4.4, 0.02); zebra(XR, sJ + 9.4, 4.4, 0.02);
  }
  // keep generic filler off the cross street
  for (let s = 0; s < XR.len; s += 9) { const p = XR.at(s); if (PH.near(p.x, p.z).d > 9) W.zones.push({ x: p.x, z: p.z, hw: 5, hd: 7.2, ry: p.ry }); }
  // traffic lights at the four corners
  for (const [ds, dn, face] of [[-5.6, 5.9, 0], [5.6, -5.9, PI], [-5.9, -5.6, PI / 2], [5.9, 5.6, -PI / 2]]) { const p = XR.at(sJ + ds, dn); P.trafficLight(p.x, p.z, XR.at(sJ).ry + face, face === 0 || face === PI ? 2 : 0); }

  /* shophouse rows down the cross street (generic 3-storey rows as seen in Street View; exact units not surveyed) */
  const xrow = (arm, north, s0, s1, list) => {
    let s = s0, i = 0;
    while (s < s1 - 3) {
      const it = list[i % list.length], w = Math.min(it.w || 8, s1 - s), d = it.d || 13, sv = sJ + arm * (s + w / 2), a = XR.at(sv, XN * north * (7.3 + d / 2)), face = Math.atan2(-XN * north * a.nx, -XN * north * a.nz);
      const far = s > 34; K.setFar(far);
      if (W.free({ x: a.x, z: a.z, hw: w / 2 - 0.2, hd: d / 2 - 0.2, ry: face }, 0.05, -20)) {
        const n = Math.max(1, Math.round(w / 4));
        B.house({ x: a.x, z: a.z, ry: face, w: w - 0.1, d, fl: it.fl || 3, gh: 3.7, fh: 3.2, c: it.c, far, lit: 0.4, front: { g: Array.from({ length: n }, (_, k) => it.g ? it.g[k % it.g.length] : pick(['foldGate', 'roller', 'shopOpen', 'foldGate'])) }, roof: it.roof || { k: 'flat', ph: 0.6 }, awn: it.awn === null ? null : (it.awn || { m: 'corr', c: 0xa8a294, dep: 1.8, y: 3.3 }), balc: it.balc, sign: it.sign && !far ? { id: it.sign, y: 4.2, w: Math.min(w * 0.6, 3.6), lit: true } : null });
      }
      s += w + (it.gap || 0); i++;
    }
    K.setFar(false);
  };
  env.xrow = xrow;

  /* =====================================================================
     EAST SIDE, north to south
     ===================================================================== */
  // --- E1: three-storey white shophouse row with a terracotta tile skirt roof: Vespresso / Cafe Nan on the corner,
  //         bridal boutique, animal-feed shop, red-awning shop, obstetric clinic
  {
    const a = plot(1, [82.3, -608.8], [72.5, -584.5], 10.9), w = a.w, d = 16, H = 10.6, WH = 0xf3f0e6, CR = 0xe9dfc6, hw = w / 2;
    T.solid(a, d, H, WH); T.parapet(a, d, H, WH, 0.8);
    // raised tiled plinth with two steps down to the pavement, columns under the skirt roof
    T.box(a, M.conc, w + 0.4, 0.42, 2.9, 0, 0, 1.45, 0xe6dfd0); T.floor(a, 'tileFloor', -hw + 9, hw, 0.05, 2.85, 0.43); T.box(a, M.conc, w + 0.4, 0.2, 0.4, 0, 0, 3.05, 0xd9d2c2);
    T.skirt(a, -hw - 1.3, hw, 4.3, 2.9, 1.0, 0xb8674e); T.box(a, M.plaster, w + 1.2, 0.45, 0.3, -0.6, 2.95, 2.75, WH); T.box(a, M.ceil, w + 1.2, 0.05, 2.8, -0.6, 3.2, 1.4);
    T.skirtSide(a, -1, -2.9, 9, 4.3, 1.3, 0.45, 0xb8674e); K.box(M.plaster, 12, 0.45, 0.25, a.sx * (-hw - 1.15), 2.95, -3, { P: a.Pm, c: WH, ry: PI / 2 });
    for (const u of [-hw - 1.1, -hw + 4.2, -4.6, -0.2, 4.2, 8.6, hw - 0.2]) T.box(a, M.plaster, 0.34, 2.6, 0.34, u, 0.42, 2.7, WH, { r: 0.04 });
    // corner unit: Vespresso · Cafe Nan (glass shopfronts, white lattice screens at the corner)
    T.face(a, 'glassShop', -hw + 0.9, -4.8, 0.45, 3.2, 0.04, { n: 2 }); T.fa(a, 'louvre', -hw - 0.1, -hw + 0.9, 0.45, 3.2, 0.05, 0xffffff); T.fa(a, 'louvre', -4.8, -4.3, 0.45, 3.2, 0.05, 0xffffff);
    T.side(a, -1, 'glassShop', 0.4, 4.6, 0.45, 3.2); T.side(a, -1, 'louvre', 4.6, 5.6, 0.45, 3.2, { fa: true });
    T.sign(a, 'vesp', -hw + 0.3, -4.9, 4.55, 6.2, 0.5, { bc: 0xdfe6d6 }); T.box(a, M.plaster, 8.6, 1.9, 0.5, -hw + 4.3, 4.45, 0.25, 0xdfe6d6, { r: 0.05 });
    { const Ps = sideM(a, -1, 0, 0.3); K.box(M.plaster, 8.6, 1.9, 0.5, -a.sx * 4.6, 4.45, -0.25, { P: Ps, c: 0xdfe6d6, r: 0.05 }); K.quad(IL, 6.6, 1.65, -a.sx * 4.6, 5.38, 0.02, { P: Ps, uv: U.vesp }); }
    { const p = L(a, -hw + 2.2, 2.2); P.table(p.x, p.z, a.face, 0.7, 0.7, 0xe9e4d8); P.chair(L(a, -hw + 1.4, 2.2).x, L(a, -hw + 1.4, 2.2).z, a.face + PI / 2, 0x3f6a5a); P.chair(L(a, -hw + 3.0, 2.2).x, L(a, -hw + 3.0, 2.2).z, a.face - PI / 2, 0x3f6a5a); const s = L(a, -hw + 5.5, 3.6); P.scooter(s.x, s.z, a.face + PI + 0.5, 0x9cc4b0); const s2 = L(a, -hw + 0.6, 4.2); T.moped(s2.x, s2.z, a.face + PI - 0.3, 0xc44a3a); }
    // feed shop: open front with sack stacks, green / red banner
    T.face(a, 'sacks', -4.3, -0.2, 0.45, 3.0, 0.04); T.sign(a, 'feed', -4.5, 1.0, 3.0, 3.95, 0.5, { bc: 0x6fbf2a, lit: false }); T.box(a, M.paint, 0.9, 0.75, 0.05, -0.6, 0.45, 2.3, 0xf4f2ea, { rx: -0.2 });
    // shop under the red tarpaulin awning
    T.fa(a, 'glassFront', 0.1, 4.2, 0.45, 3.1, 0.04); T.tarp(a, 0.2, 4.6, 3.35, 1.5, 1.5, 0xd8483e, 2.75); T.box(a, M.fabric, 1.9, 0.9, 0.04, 5.0, 2.75, 3.3, 0xd42a2e, { rx: 0.5 });
    // clinic: name board, two grey roller shutters, white counter out front
    T.fa(a, 'roller', 4.6, 8.4, 0.45, 3.1, 0.04, 0xb9bcc0); T.fa(a, 'roller', 8.8, hw - 0.4, 0.45, 3.1, 0.04, 0xb9bcc0); T.sign(a, 'clinic', 4.7, 8.5, 3.15, 3.75, 0.08, { bc: 0xf6f5ef });
    T.box(a, M.paint, 2.6, 0.95, 0.8, 9.6, 0.42, 2.1, 0xf2f0ea, { r: 0.05 }); T.box(a, M.glass, 1.5, 0.5, 0.6, 9.4, 1.37, 2.1, 0xffffff);
    T.scooters(a, 5.5, 8.5, 3.9, 3);
    // upper floors: balconies, terracotta screen block over the middle units, plain windows
    const bw = w / 6;
    for (let i = 0; i < 6; i++) {
      const u = -hw + bw * (i + 0.5), scr = i === 2 || i === 3;
      for (const [y0, k] of [[4.5, 0], [7.5, 1]]) {
        if (scr) continue;
        if (!(i < 2 && k === 0)) { T.box(a, M.plaster, bw - 0.5, 1.0, 1.0, u, y0 + 0.3, 0.5, CR, { r: 0.04 }); T.box(a, M.conc, bw - 0.3, 0.12, 1.2, u, y0 + 0.2, 0.6, 0xd6cdb6); }
        T.win(a, (i + k) % 3 === 0 ? 'glassLit' : 'glass', u, y0 + 0.65, 0.0, { ww: 2.2, wh: 1.5, nosill: true });
      }
    }
    T.face(a, 'pinkBand', -hw + bw * 2 + 0.2, -hw + bw * 4 - 0.2, 4.7, 10.3, 0.35, { c: 0xe8a898 }); T.box(a, M.brick, bw * 2 - 0.3, 5.7, 0.3, -hw + bw * 3, 4.65, 0.15, 0xc8908a);
    T.box(a, M.conc, w + 0.2, 0.14, 1.1, 0, 10.3, 0.45, 0xe2dccc);
    // rooftop: water tank, lollipop sign on the south end
    K.cyl(M.metal, 0.6, 0.6, 1.5, L(a, -4, -6).x, H + 0.3, L(a, -4, -6).z, { n: 10, c: 0xc8ccd0 });
    { const p = L(a, hw - 1, 0.6); K.cyl(M.metal, 0.05, 0.05, 2.6, p.x, H, p.z, { n: 6, c: 0x9a9c98 }); K.cyl(M.paint, 0.55, 0.55, 0.12, p.x, H + 3.0, p.z, { n: 14, rx: PI / 2, ry: a.face + PI / 2, c: 0xd81e78 }); }
    P.pool(L(a, -6, 4).x, L(a, -6, 4).z, 8, 0xffe2b8, 0.6); lightSpot(L(a, -5, 4), 2.6, 0xffe6c4, 20, 16, 1); lightSpot(L(a, 6, 4), 2.6, 0xffe0b0, 12, 14);
  }
  // --- E2: white insurance office: magenta fascia, grille shutters, white steps, billboard above
  {
    const a = plot(1, [72.5, -584.5], [69.3, -576.2], 10.4), w = a.w, d = 13, H = 9.8, hw = w / 2;
    T.solid(a, d, H, 0xf4f3ee); T.parapet(a, d, H, 0xf4f3ee, 0.5);
    for (let i = 0; i < 3; i++) T.box(a, M.conc, w - 0.6 + i * 0.5, 0.17, 1.2 + i * 0.4, 0, 0.34 - i * 0.17, 0.6 + i * 0.2, 0xf2f0ea);
    T.fa(a, 'roller', -hw + 0.6, -0.5, 0.55, 3.2, 0.04, 0xa9adb2); T.fa(a, 'roller', 0.5, hw - 0.6, 0.55, 3.2, 0.04, 0xa9adb2); T.box(a, M.paint, 0.8, 2.3, 0.08, 0, 0.55, 0.08, 0xd81e78);
    T.box(a, M.paint, w + 0.5, 1.25, 1.3, 0, 3.4, 0.65, 0xd81e78, { r: 0.06 }); T.face(a, 'insure', -hw - 0.2, hw + 0.2, 3.42, 4.62, 1.33, { lit: true }); T.side(a, -1, 'insure', -1.3, 4.5, 3.42, 4.62, { lit: true, out: 0.28 }); T.box(a, M.paint, 0.5, 1.25, 6, -hw - 0.05, 3.4, -2.2, 0xd81e78);
    T.box(a, M.ceil, w, 0.05, 1.2, 0, 3.36, 0.65);
    T.sign(a, 'billAd', -hw + 0.6, hw - 0.6, 5.3, 9.2, 0.12, { bc: 0xe8e6e0, lit: false });
    { const p = L(a, hw + 0.3, 1.5); K.cyl(M.metal, 0.05, 0.05, 4.9, p.x, 0, p.z, { n: 6, c: 0xb8bcc0 }); K.cyl(M.paint, 0.5, 0.5, 0.14, p.x, 5.2, p.z, { n: 14, rx: PI / 2, ry: a.face + PI / 2, c: 0xd81e78 }); }
    // alley to the south: chain-link gate
    { const g0 = L(a, hw + 0.2, -1), g1 = L(a, hw + 3.2, -1); K.quad(M.cut, 3, 1.9, (g0.x + g1.x) / 2, 0.95, (g0.z + g1.z) / 2, { ry: a.face, uv: CUT.chain, c: 0xb8bcc0 }); col((g0.x + g1.x) / 2, (g0.z + g1.z) / 2, 3, 0.2, a.face); }
    { const p = L(a, 0.5, 5.2); P.car(p.x, p.z, a.face + PI / 2 + 0.03, 'pickup', 0x8a8e92); }
    lightSpot(L(a, 0, 3), 3, 0xffd0e4, 14, 12);
  }
  // --- E3: long three-storey row under a red hipped roof: pharmacy (blue boards), clothes stall with blue tarps,
  //         phone shop (yellow board), optician on the corner (blue / white stripes, tile skirt roof)
  {
    const a = plot(1, [68.3, -573.5], [55.4, -537.2], 10.2), w = a.w, d = 15, H = 10.4, hw = w / 2, CR = 0xeee6d0, BL = 0x2a78c8;
    T.solid(a, d, H, CR); T.hip(a, d, H, 2.8, 0.7, 0xb46450);
    T.box(a, M.conc, w + 0.2, 0.25, 2.6, 0, 0, 1.3, 0xcfc8ba);
    const uO = hw - 15; // optician's unit starts here
    // pharmacy
    T.fa(a, 'roller', -hw + 0.4, -hw + 3.9, 0.25, 3.0, 0.04, 0xa9adb2); T.fa(a, 'roller', -hw + 4.2, -hw + 7.7, 0.25, 3.0, 0.04, 0xa9adb2);
    T.box(a, M.corr, 7.6, 1.5, 0.12, -hw + 3.9, 4.5, 0.5, BL); T.sign(a, 'pharm', -hw + 0.6, -hw + 7.2, 3.25, 4.4, 0.55, { bc: BL }); T.box(a, M.corr, 7.6, 1.6, 0.1, -hw + 3.9, 6.2, 0.9, BL, { rx: -0.25 });
    T.box(a, M.paint, 2.4, 3.4, 0.14, -hw + 0.4, 6.4, 1.5, BL, { ry: PI / 2 }); T.tarp(a, -hw + 0.2, -hw + 3.0, 3.0, 1.6, 0.5, 0xf07a3a, 0.2); T.skirt(a, -hw + 3.2, -hw + 7.9, 3.15, 1.9, 0.45, 0x5fb89a, { m: 'corr' });
    T.box(a, M.paint, 2.2, 0.8, 0.9, -hw + 2.2, 0.25, 2.0, 0xf2a35a, { r: 0.05 }); { const p = L(a, -hw + 5.6, 2.2); P.pot(p.x, p.z, 1.2); const s = L(a, -hw + 1, 3.6); P.scooter(s.x, s.z, a.face + PI + 0.6); }
    // clothes stall + phone shop board
    T.fa(a, 'roller', -hw + 8.2, -hw + 12, 0.25, 3.0, 0.04, 0xb9bcc0); T.face(a, 'clothes', -hw + 12.2, uO - 0.3, 0.25, 2.9, 0.04, { n: 2 });
    T.sign(a, 'tele', -hw + 12.5, uO - 3.5, 4.0, 5.3, 0.3, { bc: 0xeab020 }); T.face(a, 'awnW', -hw + 8, uO, 3.05, 3.6, 0.9, { n: 6, rx: 0.9 });
    for (const [u0, u1] of [[-hw + 8.2, -hw + 12.6], [-hw + 12.8, uO - 4.6], [uO - 4.4, uO - 0.2]]) T.tarp(a, u0, u1, 3.15, 3.0, 1.15, 0x3f6fd0, 0.7);
    for (const u of [-hw + 8.3, -hw + 12.7, uO - 4.5, uO - 0.2]) T.box(a, M.metal, 0.04, 2.0, 0.04, u, 0, 3.65, 0x8a8c8e);
    T.face(a, 'clothes', -hw + 9, uO - 0.6, 0.35, 2.0, 2.7, { n: 2 }); T.box(a, M.paint, 1.6, 0.14, 1.4, uO - 2, 0.25, 3.3, 0xa8483a, { rx: 0.1 });
    T.scooters(a, -hw + 9, -hw + 11, 4.4, 2); P.pot(L(a, -hw + 12.5, 3.9).x, L(a, -hw + 12.5, 3.9).z, 1.1);
    // upper floors of the northern units: balconies with railings
    for (let i = 0; i < 6; i++) { const bw = (uO + hw) / 6, u = -hw + bw * (i + 0.5); for (const y0 of [4.2, 7.3]) { if (y0 < 5 && i < 2) continue; T.box(a, M.conc, bw - 0.3, 0.12, 1.1, u, y0 + 0.2, 0.55, 0xd8d0ba); K.quad(M.cut, bw - 0.4, 0.95, a.sx * u, y0 + 0.8, 1.06, { P: a.Pm, uv: CUT.rail, c: 0xe6e2d6 }); T.win(a, (i + y0 | 0) % 4 === 0 ? 'glassLit' : 'glass', u, y0 + 0.2, 0.0, { ww: 2.4, wh: 1.7, nosill: true }); } }
    T.box(a, M.paint, 1.5, 2.6, 0.12, -hw + 9.2, 6.3, 1.3, 0x2f9a6a, { ry: PI / 2 }); T.box(a, M.paint, 1.4, 1.5, 0.12, -hw + 9.2, 9.0, 1.3, 0x2a78c8, { ry: PI / 2 });
    // optician's corner: striped upper floors, tile skirt roof on both street faces, glass shopfronts
    T.face(a, 'stripe', uO, hw, 4.3, 7.4, 0.04, { n: 3 }); T.face(a, 'stripe', uO, hw, 7.4, 10.4, 0.04, { n: 3 }); T.side(a, 1, 'stripe', 0, d, 4.3, 7.4, { n: 3 }); T.side(a, 1, 'stripe', 0, d, 7.4, 10.4, { n: 3 });
    T.skirt(a, uO, hw + 2.5, 4.25, 2.6, 0.9, 0xb8674e); T.skirtSide(a, 1, -2.6, d, 4.25, 2.5, 0.9, 0xb8674e);
    for (let i = 0; i < 3; i++) T.fa(a, 'glassFront', uO + 0.3 + i * 4.9, uO + 4.9 + i * 4.9, 0.25, 3.0, 0.04); T.side(a, 1, 'glassFront', 0.4, d - 0.4, 0.25, 3.0, { fa: true, n: 3 });
    T.sign(a, 'optic', uO + 2.5, uO + 9.5, 3.05, 3.85, 2.3, { bc: 0xf7f7f2 }); T.side(a, 1, 'optic', 3, 10, 3.05, 3.85, { lit: true, out: 2.3 });
    for (const u of [uO + 0.1, uO + 5, uO + 10, hw + 2.2]) T.box(a, M.plaster, 0.32, 3.0, 0.32, u, 0.25, 2.35, 0xf4f3ee, { r: 0.04 });
    { const Ps = sideM(a, 1, 0, 0); for (const t of [4, 9, 14]) K.box(M.plaster, 0.32, 3.2, 0.32, a.sx * t, 0, 2.3, { P: Ps, c: 0xf4f3ee, r: 0.04 }); K.box(M.conc, d + 3, 0.25, 2.6, a.sx * (d / 2 - 1.2), 0, 1.3, { P: Ps, c: 0xcfc8ba }); }
    T.box(a, M.paint, 1.6, 1.6, 0.14, hw + 0.3, 7.2, 1.2, 0xf7f7f2, { ry: PI / 4 }); K.quad(IL, 1.5, 0.56, L(a, hw + 0.36, 1.26).x, 8.0, L(a, hw + 0.36, 1.26).z, { ry: a.face - a.sx * PI / 4, uv: U.optic });
    // roof clutter: lollipop sign, dish
    { const p = L(a, -hw + 9, 0.5); K.cyl(M.metal, 0.05, 0.05, 3.4, p.x, H, p.z, { n: 6, c: 0x9a9c98 }); K.cyl(M.paint, 0.6, 0.6, 0.14, p.x, H + 3.6, p.z, { n: 14, rx: PI / 2, ry: a.face + PI / 2, c: 0xd8262a }); }
    P.pool(L(a, hw - 6, 4).x, L(a, hw - 6, 4).z, 9, 0xeef4ff, 0.6); lightSpot(L(a, hw - 6, 4), 2.8, 0xf2f6ff, 24, 18, 1); lightSpot(L(a, -6, 4), 2.6, 0xffe0b0, 14, 14);
    // the row carries on east along the cross street
    xrow(1, 1, a.off + d + 0.5, 76, [{ w: 9, c: 0xf2efe6, sign: 'mart' }, { w: 12, c: 0xe9dfc6, balc: true }, { w: 8, c: 0xf4f0e8, sign: 'food' }, { w: 14, c: 0xe2d8c0, roof: { k: 'hip', m: 'tile', c: 0xa86450, h: 2.2 } }, { w: 10, c: 0xf0e6d6 }]);
  }
  // --- E4: weathered old three-storey block on the SE corner, caged balconies, banners along the canopy,
  //         big red hoarding on the roof
  {
    const a = plot(1, [47.6, -519.6], [38.9, -496.2], 9.6), w = a.w, d = 13, H = 10.2, hw = w / 2, OC = 0xcfc5a8;
    T.solid(a, d, H, OC, { g: 0.45 }); T.parapet(a, d, H, OC, 0.5);
    const n = 6, bw = w / n;
    for (let i = 0; i < n; i++) { const u = -hw + bw * (i + 0.5); T.fa(a, 'foldGate', u - bw / 2 + 0.25, u + bw / 2 - 0.25, 0.1, 3.0, 0.04, 0xb8a890); T.box(a, M.plaster, 0.4, 3.3, 0.3, u - bw / 2, 0, 0.1, 0xc4b99a); }
    for (const y0 of [3.9, 7.0]) { T.face(a, 'oldWin', -hw, hw, y0, y0 + 3.1, 0.75, { n: 3 }); T.box(a, M.conc, w + 0.2, 0.16, 0.9, 0, y0 - 0.1, 0.4, 0x8f8a7a); T.side(a, -1, 'oldWin', 0, d, y0, y0 + 3.1, { n: 2, out: 0.75 }); }
    T.side(a, -1, 'foldGate', 0.3, d - 0.3, 0.1, 3.0, { fa: true, n: 3, c: 0xb8a890 }); { const Ps = sideM(a, -1, 0, 0); K.box(M.conc, d + 1.4, 0.16, 1.4, -a.sx * (d / 2 - 0.4), 3.25, 0.7, { P: Ps, c: 0x8f8a7a }); K.quad(IM, d, 0.8, -a.sx * d / 2, 3.0, 1.45, { P: Ps, uv: U.banners }); }
    T.box(a, M.conc, w + 1.4, 0.16, 1.4, 0, 3.25, 0.7, 0x8f8a7a); T.face(a, 'banners', -hw, hw - 7, 2.6, 3.4, 1.45, { n: 2 }); T.tarp(a, hw - 6.6, hw - 0.4, 3.3, 2.2, 0.9, 0x4fae84, 0.3);
    T.face(a, 'banners', 2, 6.5, 5.0, 5.9, 0.82, { c: 0x9ab0e8 }); T.box(a, M.fabric, 2.6, 1.2, 0.04, -3, 8.4, 1.2, 0x3fa07a, { rx: 0.3 });
    // rooftop hoarding facing the junction
    T.bill(M4(a.sx * (-hw + 4.6), H, -2.2, a.sx * -0.5, a.Pm), 'billRed', 9.5, 6.2, 0.7, { bc: 0x8a2f22 });
    for (let i = 0; i < 4; i++) { const p0 = L(a, -hw + 1.2 + i * 2.4, 0.4, H + 7.6), p1 = L(a, -hw + 1.2 + i * 2.4, 2.0, H + 7.9); K.rod(M.metal, p0, p1, 0.025, { n: 3, c: 0x9a9c98 }); }
    { const p = L(a, 3, 3.3); T.lowCar(p.x, p.z, a.face + PI / 2, 'sedan', 0x24262a); const q = L(a, 8, 3.2); T.lowCar(q.x, q.z, a.face + PI / 2, 'sedan', 0xf2f2f0); const s = L(a, hw - 2.2, 2.2); T.moped(s.x, s.z, a.face + PI + 0.4, 0x2a55b8); P.crates(L(a, hw - 0.8, 1.8).x, L(a, hw - 0.8, 1.8).z, 3); }
    lightSpot(L(a, 0, 4), 2.8, 0xffd8a0, 16, 16);
    xrow(1, -1, a.off + d + 0.5, 76, [{ w: 10, c: 0xf2f0ea, fl: 3 }, { w: 8, c: 0xe6dcc4, sign: 'barber' }, { w: 13, c: 0xd9d2c0, balc: true }, { w: 9, c: 0xf2e2b8, fl: 2, roof: { k: 'gable', m: 'corr', c: 0x9a9488, h: 1.4 } }, { w: 11, c: 0xe9e4d8 }]);
  }
  // --- E5: open-fronted fruit and grocery shop under a long red tiled roof
  {
    const a = plot(1, [38.5, -495.6], [31.6, -476.1], 9.4), w = a.w, d = 10.5, H = 3.3, hw = w / 2;
    T.solid(a, d - 4.5, H, 0xe9e2d0, { z0: -4.5 }); T.solid(a, 4.5, H, 0xe9e2d0, { w: 6.2, u: hw - 3.1 }); T.solid(a, 4.5, H, 0xd8d0bc, { w: 0.3, u: -hw + 0.15 });
    T.slab(a, M.conc, -hw, hw, -4.5, 1.8, 0.1, 0xd2ccbe, 0.1);
    B.gable(M4(0, H, -d / 2 + 0.6, 0, a.Pm), w + 0.6, d + 1.8, 2.1, 0.5, M.tile, 0xb8614c, M.plaster, 0xe9e2d0, { barge: 0x8a8478 });
    T.box(a, M.paint, w + 0.6, 0.55, 0.12, 0, 2.75, 1.55, 0x3aa880); T.tarp(a, -hw, hw - 6.4, 2.85, 1.5, 0.5, 0x3aa880, 1.5);
    for (const u of [-hw + 0.15, -hw + 4.6, -hw + 9.4, hw - 6.3, hw - 0.15]) T.box(a, M.plaster, 0.3, H, 0.3, u, 0, 1.4, 0xf2efe6, { r: 0.04 });
    T.face(a, 'fruit', -hw + 0.4, hw - 6.4, 0, 2.7, -4.44, { n: 3 }); for (let i = 0; i < 3; i++) { T.box(a, M.paint, 3.6, 0.8, 1.3, -hw + 2.6 + i * 4.6, 0.1, 0.3, 0x3a8a5a, { r: 0.04 }); T.face(a, 'fruit', -hw + 0.9 + i * 4.6, -hw + 4.3 + i * 4.6, 0.5, 1.5, 0.98, { rx: -0.5 }); }
    T.box(a, M.glass, 1.3, 1.9, 0.7, -hw + 1.2, 0.1, -3.2, 0xffffff, { r: 0.04 });
    T.fa(a, 'foldGate', hw - 6, hw - 0.4, 0.05, 2.7, 0.04, 0xc8c2b0); T.face(a, 'banners', hw - 6, hw - 0.3, 2.7, 3.6, 0.1, { c: 0xffffff });
    { const p = L(a, -hw + 3.5, 4.6); P.car(p.x, p.z, a.face + PI / 2 + 0.05, 'pickup', 0xf2f2f0); P.crates(L(a, hw - 7, 1.9).x, L(a, hw - 7, 1.9).z, 4); P.crates(L(a, hw - 7.8, 2.0).x, L(a, hw - 7.8, 2.0).z, 2); const s = L(a, 1.5, 2.4); T.moped(s.x, s.z, a.face + PI + 0.6, 0x2a55b8); }
    P.pool(L(a, -3, 2).x, L(a, -3, 2).z, 8, 0xfff0d0, 0.6); lightSpot(L(a, -3, 0.5), 2.6, 0xfff0d0, 18, 14);
  }
  // --- E6: chicken-rice stall under a green and white tin roof
  {
    const a = plot(1, [31.4, -475.6], [26.2, -461.2], 9.2), w = a.w, d = 9, hw = w / 2;
    T.slab(a, M.conc, -hw, hw, -d, 1.5, 0.1, 0xcac4b6, 0.1);
    for (const u of [-hw + 0.2, -hw + 5, hw - 5, hw - 0.2]) for (const z of [1.2, -3.5, -8.6]) { T.box(a, M.metal, 0.09, 3.2 + (z < -3 ? 0 : 0.5 + z * 0.1), 0.09, u, 0, z, 0x8a9a92); }
    B.gable(M4(0, 3.3, -d / 2 + 0.8, 0, a.Pm), w + 0.6, d + 2.2, 1.5, 0.3, M.corr, 0x8fc49a, null, null, { fascia: 0xe8e6de });
    T.face(a, 'chick', -hw + 0.2, hw - 0.2, 2.55, 3.45, 1.9, { n: 2 }); T.tarp(a, -hw, -hw + 6, 2.6, 2.0, 0.8, 0x4fae84, 1.9);
    T.solid(a, 0.2, 3.0, 0xd8d2c4, { z0: -d + 0.2, w: w - 0.4 });
    { const c0 = L(a, 2.5, 2.3); P.cart(c0.x, c0.z, a.face + PI / 2, 0xd8d4c8); T.sign(a, 'banners', 0.6, 3.6, 2.1, 2.6, 2.6, { bc: 0xe8e4d8, lit: false });
      for (const [u, z] of [[-3, -1.5], [0.5, -2.5], [4, -1.2], [-4.5, -5]]) { const p = L(a, u, z); P.table(p.x, p.z, a.face, 1.2, 0.7, 0xb8bcc0); for (const k of [-0.5, 0.5]) { P.stool(L(a, u + k, z + 0.6).x, L(a, u + k, z + 0.6).z, 0xc8322a); P.stool(L(a, u + k, z - 0.6).x, L(a, u + k, z - 0.6).z, 0x2a62b8); } }
      const p = L(a, -hw + 3, 3.9); T.lowCar(p.x, p.z, a.face + PI / 2 - 0.04, 'pickup', 0x6f8f9a); const s = L(a, hw - 1.5, 2.4); T.moped(s.x, s.z, a.face + PI + 0.3, 0x2a55b8); P.gasBottles(L(a, 5, -0.4).x, L(a, 5, -0.4).z, 2); }
    P.pool(a.x, a.z, 8, 0xfff0d0, 0.7); lightSpot(L(a, 0, -1), 2.6, 0xfff2d8, 20, 15);
  }
  // --- drainage channel running north-east from the road, steel railings, banana + palms
  {
    const a = frZ(-457.5, 8.2, 1), q0 = L(a, 0, 0), dir = V(0.62, 0, -0.78), nrm = V(0.78, 0, 0.62), len = 34, ry = Math.atan2(dir.x, dir.z);
    const mid = q0.clone().addScaledVector(dir, len / 2);
    K.nc(() => { K.box(M.conc, 3.4, 0.12, len, mid.x, 0, mid.z, { ry, c: 0xb9b4a6 }); K.box(M.glass, 2.2, 0.03, len, mid.x, 0.12, mid.z, { ry, c: 0x3a4a44 }); });
    for (const sd of [-1, 1]) { const e = nrm.clone().multiplyScalar(sd * 1.6), n = 8; for (let i = 0; i < n; i++) { const p = q0.clone().addScaledVector(dir, (i + 0.5) * len / n).add(e); K.quad(M.cut, len / n, 1.0, p.x, 0.6, p.z, { ry: ry - PI / 2, uv: CUT.rail, c: 0xb8bcc0 }); } const m = mid.clone().add(e); col(m.x, m.z, 0.25, len, ry); }
    { const p = L(a, -1.5, -0.6), p2 = L(a, 1.6, -0.6); K.box(M.conc, 4.4, 0.75, 0.25, (p.x + p2.x) / 2, 0, (p.z + p2.z) / 2, { ry: a.face, c: 0xc4bfb2 }); col((p.x + p2.x) / 2, (p.z + p2.z) / 2, 4.4, 0.4, a.face); }
    P.banana(L(a, 3, -4).x, L(a, 3, -4).z, 1.3); P.palm(L(a, 3.6, -8).x, L(a, 3.6, -8).z, 6.5, { areca: true }); P.bush(L(a, 2.6, -2).x, L(a, 2.6, -2).z, 1.6, 1.2, 'fern', 0xb8d880);
    W.zones.push({ x: mid.x, z: mid.z, hw: 3, hd: len / 2 + 1, ry });
  }
  // --- E7: telecom office compound: yellow railings between white posts, guard booth, yellow-banded office,
  //         grey concrete exchange and the red / white lattice mast behind
  {
    const a = plot(1, [25.2, -455.2], [18.7, -427.4], 8.3), w = a.w, hw = w / 2, YL = 0xf2b61a;
    T.slab(a, M.conc, -hw, hw, -34, -0.1, 0.03, 0xcfc9bc);
    const gate = [-1.5, 4.5];
    for (let u = -hw; u < hw - 0.5; u += 2.45) {
      const u1 = Math.min(hw, u + 2.45); T.box(a, M.plaster, 0.34, 1.95, 0.34, u, 0, 0, 0xf4f2ec, { r: 0.04 });
      if (u + 1.2 > gate[0] && u + 1.2 < gate[1]) continue;
      K.quad(M.cut, u1 - u - 0.3, 1.5, a.sx * (u + u1) / 2, 0.95, 0, { P: a.Pm, uv: CUT.rail, c: YL }); T.box(a, M.paint, u1 - u - 0.3, 0.2, 0.12, (u + u1) / 2, 0, 0, YL); if ((u * 7 | 0) % 3 === 0) T.box(a, M.paint, 0.9, 0.9, 0.05, (u + u1) / 2, 0.5, 0.03, YL);
      const p = L(a, (u + u1) / 2, 0); col(p.x, p.z, u1 - u, 0.3, a.face + PI / 2 * 0);
    }
    T.box(a, M.plaster, 0.34, 1.95, 0.34, hw, 0, 0, 0xf4f2ec, { r: 0.04 });
    K.quad(M.cut, 3.4, 1.5, a.sx * (gate[1] + 1.4), 0.95, -0.35, { P: a.Pm, uv: CUT.rail, c: YL });
    // guard booth
    T.solid(a, 2.4, 2.5, 0xf4f2ec, { w: 2.4, u: gate[1] + 2.2, z0: -1.6 }); T.box(a, M.paint, 2.8, 0.25, 2.8, gate[1] + 2.2, 2.5, -2.8, YL, { r: 0.05 }); T.fa(a, 'glass', gate[1] + 1.4, gate[1] + 3.0, 1.0, 2.2, -1.56);
    // office: grey single storey with a yellow fascia band
    { const o = { z0: -13, w: 15, u: -2 }; T.solid(a, 11, 4.1, 0xd9d7d0, o); T.box(a, M.paint, 15.6, 0.95, 11.6, -2, 3.3, -18.5, YL, { r: 0.06 }); T.box(a, M.paint, 15.3, 0.35, 11.3, -2, 4.25, -18.5, 0x8d9094);
      for (let i = 0; i < 4; i++) T.fa(a, i === 1 ? 'door' : 'glass', -8.6 + i * 3.6, -6.2 + i * 3.6, 0.5, 2.7, -12.96); K.quad(IL, 3.6, 0.9, a.sx * -2, 3.78, -12.68, { P: a.Pm, uv: U.nt }); }
    // exchange building behind + lattice mast
    T.solid(a, 15, 10.5, 0xc9c6bc, { z0: -27, w: 20, u: -10, g: 0.4 }); T.parapet(a, 15, 10.5, 0xc9c6bc, 0.8, { z0: -27, w: 20, u: -10 });
    for (let f = 0; f < 3; f++) for (let i = 0; i < 5; i++) T.fa(a, 'glass', -19 + i * 3.8, -17 + i * 3.8, 1.2 + f * 3.4, 2.7 + f * 3.4, -26.96);
    { const p = L(a, -17, -20); T.lattice(p.x, p.z, 46, 5.2, 1.3, [0xd8362e, 0xf2f0ea], 0.075, 4.6); for (const y of [38, 42]) K.cyl(M.paint, 0.5, 0.5, 0.25, p.x + 0.9, y, p.z, { n: 8, rz: PI / 2, c: 0xe8e6e0 }); }
    // shade-net car shelter along the south wall
    { for (const u of [hw - 9, hw - 4.5, hw - 0.4]) for (const z of [-14, -8]) T.box(a, M.metal, 0.08, 2.6, 0.08, u, 0, z, 0x7a7c7e); T.box(a, M.fabric, 9.4, 0.04, 7, hw - 4.7, 2.6, -11, 0x26282a); const p = L(a, hw - 3, -11); T.lowCar(p.x, p.z, a.face, 'sedan', 0xf2f2f0); const q = L(a, hw - 6.5, -11); T.lowCar(q.x, q.z, a.face, 'pickup', 0xb8bcc0); }
    // trees + cones inside the fence, overhead direction sign on a mast arm at the north end
    P.tree(L(a, 1, -5).x, L(a, 1, -5).z, 0.9, { kind: 'mango', c: 0x4f8a3a }); P.tree(L(a, 6, -4.5).x, L(a, 6, -4.5).z, 0.8, { kind: 'mango', c: 0x5c9440 }); P.cone(L(a, 3, -2.2).x, L(a, 3, -2.2).z); P.cone(L(a, 3.7, -2.4).x, L(a, 3.7, -2.4).z);
    { const p = L(a, -hw - 2.4, 1.7), q = L(a, -hw - 2.4, 5.0, 6.2); K.cyl(M.metal, 0.09, 0.12, 7, p.x, 0, p.z, { n: 6, c: 0xa0a4a6 }); K.rod(M.metal, V(p.x, 6.3, p.z), q, 0.05, { n: 5, c: 0xa0a4a6 }); K.box(M.paint, 2.4, 1.2, 0.06, (p.x + q.x) / 2, 5.55, (p.z + q.z) / 2, { ry: a.face + a.sx * PI / 2, c: 0x1f8a52 }); K.quad(IM, 2.3, 1.1, 0, 6.15, 0.04, { P: M4((p.x + q.x) / 2, 0, (p.z + q.z) / 2, a.face + a.sx * PI / 2), uv: U.rdSign }); col(p.x, p.z, 0.4, 0.4, 0); }
    // transformer on its twin-pole frame at the north end of the fence
    { const p0 = L(a, -hw + 1.4, 0.8), p1 = L(a, -hw + 3.6, 0.8); for (const p of [p0, p1]) { K.cyl(M.conc, 0.1, 0.16, 9.4, p.x, 0, p.z, { n: 4, ry: PI / 4, c: 0xc9c4b8 }); col(p.x, p.z, 0.4, 0.4, 0); } for (const y of [4.4, 7.6, 8.9]) K.box(M.metal, 2.9, 0.1, 0.12, (p0.x + p1.x) / 2, y, (p0.z + p1.z) / 2, { ry: a.face + PI / 2, c: 0x8a8c88 }); K.box(M.paint, 1.1, 1.2, 0.8, (p0.x + p1.x) / 2, 4.5, (p0.z + p1.z) / 2, { ry: a.face + PI / 2, c: 0x8d9094, r: 0.1 }); for (const k of [-0.9, 0, 0.9]) K.cyl(M.paint, 0.05, 0.07, 0.5, (p0.x + p1.x) / 2 + Math.cos(a.face) * k, 7.7, (p0.z + p1.z) / 2 - Math.sin(a.face) * k, { n: 6, c: 0x6e3a2a }); }
    lightSpot(L(a, 2, -4), 4, 0xfff0c8, 14, 16);
  }
  // --- E8: big open-sided parking shelter, dark green roof on steel trusses and white columns
  {
    const a = plot(1, [17.6, -425.2], [15.4, -403.9], 8.4), w = a.w, d = 23, hw = w / 2, GR = 0x2f5a44;
    T.slab(a, M.conc, -hw - 0.5, hw + 0.5, -d - 0.5, 0.2, 0.06, 0xcdc7ba, 0.06);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const u = -hw + 0.4 + i * (w - 0.8) / 3, z = -0.6 - k * (d - 1.2) / 3; T.box(a, M.plaster, 0.42, 5.0, 0.42, u, 0, z, 0xf0eee8, { r: 0.05 }); const p = L(a, u, z); col(p.x, p.z, 0.5, 0.5, a.face); }
    B.gable(M4(0, 5.0, -d / 2, 0, a.Pm), w + 1.4, d + 1.6, 1.5, 0.3, M.corr, 0x3a5648, null, null, { fascia: GR, ridge: 0x2a4034 });
    K.nc(() => { for (let i = 0; i < 4; i++) { const u = -hw + 0.4 + i * (w - 0.8) / 3; T.box(a, M.metal, 0.12, 0.12, d, u, 4.9, -d / 2, GR); T.box(a, M.metal, 0.1, 0.1, d, u, 4.2, -d / 2, GR); for (let k = 0; k < 8; k++) K.rod(M.metal, L(a, u, -0.6 - k * d / 8, 4.25), L(a, u, -0.6 - (k + 1) * d / 8 + 0.3, 4.95), 0.035, { n: 3, c: GR }); } for (let k = 0; k < 4; k++) T.box(a, M.metal, w, 0.12, 0.12, 0, 4.9, -0.6 - k * (d - 1.2) / 3, GR); });
    { const p = L(a, -hw + 4, -6); P.car(p.x, p.z, a.face + 0.1, 'pickup', 0x3a5fa8); const q = L(a, -1, -5); T.lowCar(q.x, q.z, a.face - 0.05, 'pickup', 0xb8bcc0); const r = L(a, 5, -15); T.lowCar(r.x, r.z, a.face, 'sedan', 0x8a8e92); }
    T.scooters(a, 2, hw - 0.5, -2.2, 5, 1.2); T.scooters(a, hw - 5, hw - 1, -6, 3, 1.3); P.cone(L(a, hw + 0.4, 2.2).x, L(a, hw + 0.4, 2.2).z); P.cone(L(a, 3, 2.0).x, L(a, 3, 2.0).z);
    // low yellow fence + bushes along the north edge
    for (let i = 0; i < 5; i++) K.quad(M.cut, 2.3, 1.3, L(a, -hw - 0.7, -1.4 - i * 2.4).x, 0.7, L(a, -hw - 0.7, -1.4 - i * 2.4).z, { ry: a.face + PI / 2, uv: CUT.rail, c: 0xf2b61a });
    lightSpot(L(a, 0, -6), 4.4, 0xf4f6ff, 22, 22);
  }
  // --- E9: grand three-storey cream building: pink-tiled ground floor behind a white colonnade,
  //         balustraded terrace, grey hipped roofs; scooters parked along the steps
  {
    const a = plot(1, [14.2, -401.6], [11.6, -382.8], 8.3), w = a.w, hw = w / 2, PK = 0xd9a79c, WH = 0xf3efe2, GT = 0x8f9296;
    for (let i = 0; i < 3; i++) T.box(a, M.conc, w + 1.2 - i * 0.5, 0.17, 5.2 - i * 0.45, 0, i * 0.17, 2.3 - i * 0.2, 0xc8907a);
    T.solid(a, 20, 4.3, PK, { z0: -0.4, g: 0.15 }); T.floor(a, 'tileFloor', -hw, hw, 0.0, 3.9, 0.52, 3.8);
    for (let i = 0; i < 5; i++) { const u = -hw + 0.4 + i * (w - 0.8) / 4; T.box(a, M.plaster, 0.6, 3.75, 0.6, u, 0.51, 3.7, WH, { r: 0.07 }); T.box(a, M.plaster, 0.8, 0.5, 0.8, u, 0.51, 3.7, PK, { r: 0.05 }); const p = L(a, u, 3.7); col(p.x, p.z, 0.7, 0.7, a.face); }
    T.box(a, M.conc, w + 1.0, 0.35, 5.0, 0, 4.25, 2.1, WH, { r: 0.05 }); T.box(a, M.ceil, w, 0.05, 4.2, 0, 4.22, 1.9);
    T.face(a, 'balus', -hw - 0.3, hw + 0.3, 4.6, 5.5, 4.5, { n: 7 }); for (const us of [-1, 1]) T.side(a, us, 'balus', -4.5, 0.4, 4.6, 5.5, { n: 2, out: 0.5 });
    T.sign(a, 'gold', -4.5, 4.5, 3.35, 4.2, -0.3, { bc: PK }); for (let i = 0; i < 4; i++) T.fa(a, i === 1 ? 'door' : 'glassFront', -hw + 0.6 + i * 4.5, -hw + 4.6 + i * 4.5, 0.55, 3.3, -0.36);
    // upper block (set back), front bay, hipped roofs
    T.solid(a, 18, 6.6, WH, { z0: -1.6, y: 4.3, col: false, g: 0.1 }); T.solid(a, 3, 6.3, WH, { z0: 1.2, y: 4.3, w: 8, u: 2.5, col: false, g: 0.1 });
    T.hip(a, 18, 10.9, 2.3, 0.9, GT, { z0: -1.6 }); T.hip(a, 3.4, 10.6, 1.8, 0.8, GT, { z0: 1.5, w: 8.4, u: 2.5 }); T.skirt(a, -hw - 0.5, hw + 0.5, 7.9, 1.1, 0.35, GT, { z: -1.55 });
    for (const y0 of [4.6, 7.8]) { for (const u of [-7, -4]) T.win(a, 'glass', u, y0, -1.6, { ww: 1.6, wh: 1.7, hood: true }); for (const u of [0.5, 2.5, 4.5]) T.win(a, u === 2.5 && y0 > 5 ? 'glassLit' : 'glass', u, y0, 1.2, { ww: 1.5, wh: 1.7, hood: true }); T.win(a, 'glass', 8, y0, -1.6, { ww: 1.6, wh: 1.7, hood: true }); }
    for (const us of [-1, 1]) for (const y0 of [5.4, 8.6]) T.side(a, us, 'glass', 4, 16, y0, y0 + 1.6, { fa: true, n: 3, out: 0.04 });
    T.scooters(a, -hw + 1, hw - 1, 4.9, 9, 0.2); T.box(a, M.paint, 0.6, 1.5, 0.05, -1.5, 0.52, 3.3, 0xd8262a);
    P.cone(L(a, -hw - 0.8, 3).x, L(a, -hw - 0.8, 3).z); P.cone(L(a, -hw - 0.6, 5.2).x, L(a, -hw - 0.6, 5.2).z);
    P.pool(L(a, 0, 3).x, L(a, 0, 3).z, 9, 0xfff0d8, 0.6); lightSpot(L(a, 0, 2.5), 3.4, 0xfff2dc, 22, 18, 1);
  }
  // --- E10: low white shop under a grey sheet hip roof with blue eaves trim, folding grilles, bike-parts banner
  {
    const a = plot(1, [11.3, -382.3], [8.9, -366.3], 8.4), w = a.w, d = 13, H = 3.2, hw = w / 2;
    if (W.free({ x: L(a, 0, -d / 2).x, z: L(a, 0, -d / 2).z, hw: w / 2 - 0.4, hd: d / 2 - 0.4, ry: a.face }, 0.05, -20)) {
      T.solid(a, d, H, 0xf2f0ea); T.hip(a, d, H, 2.3, 1.3, 0x8a94a8, { m: 'corr' });
      T.skirt(a, -hw - 0.6, hw + 0.6, H - 0.1, 2.0, 0.4, 0xb8704e, { m: 'corr' }); T.box(a, M.paint, w + 1.4, 0.22, 0.06, 0, H - 0.72, 2.0, 0x2a62b8); T.box(a, M.fabric, w + 1.2, 0.3, 0.03, 0, H - 0.95, 2.0, 0x2a62b8);
      for (let i = 0; i < 3; i++) T.fa(a, 'foldGate', -hw + 0.5 + i * 3.6, -hw + 3.8 + i * 3.6, 0.05, 2.6, 0.04, 0xf2f2f2); T.fa(a, 'shopOpen', hw - 5.2, hw - 0.5, 0.05, 2.6, 0.04);
      T.sign(a, 'moto', hw + 0.2, hw + 3.2, 0.4, 2.6, -0.5, { bc: 0x16181c, lit: false }); T.face(a, 'banners', hw - 5, hw - 2.4, 2.0, 2.75, 0.4, { c: 0xf6e8a0 });
      P.potRow(L(a, -hw + 1, 1.2).x, L(a, -hw + 1, 1.2).z, L(a, -hw + 5, 1.2).x, L(a, -hw + 5, 1.2).z, 3, 1.1); const s = L(a, 3, 2.2); T.moped(s.x, s.z, a.face + PI + 0.4, 0xe8e6e0);
      lightSpot(L(a, 3, 2), 2.5, 0xffe0b0, 12, 12);
    }
    P.tree(L(a, 2, -22).x, L(a, 2, -22).z, 2.3, { kind: 'rain', c: 0x4f8a3a });
  }

  /* west side, poles, back rows: segI_west.js */
  buildWest(env);

  return {
    pois: [
      { name: 'Vespresso · Cafe Nan', thai: 'เวสเพรสโซ่ · คาเฟ่น่าน', x: 86, z: -604, r: 15 },
      { name: 'Phakong Road junction', thai: 'สี่แยกถนนผากอง', x: JC.x, z: JC.z, r: 16 },
      { name: 'Old city wall of Nan', thai: 'กำแพงเมืองน่าน', x: 4, z: -442, r: 14 },
    ],
    bounds: { minX: -70, maxX: 135, minZ: -625, maxZ: -360 },
  };
}
