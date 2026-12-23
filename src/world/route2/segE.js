// Route 2, segment E: the hotel lane from (-348,-754) north to the cross road at (-300,-857), the coin laundry and
// the "Chokchai" corner shop at that junction, plus the first metres of the roads leading off it.
// Surveyed from Street View + satellite: see nan/survey/route2/segE.md.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { makeTex } from './segE_tex.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const FS = 0, FN = PI, FE = PI / 2, FW = -PI / 2; // which way a frame's local +z (its front) faces

export function build(W) {
  const { K, M, CUT, B, P, col, rnd, pick, R } = W;
  const { HL } = W.roads;
  const { EM, EL, U } = makeTex(W);
  const hw = HL.w / 2;

  /* ---------- helpers ---------- */
  const F = (x, z, ry) => ({ x, z, face: ry, Pm: M4(x, 0, z, ry) });
  const L = (a, lx, lz, y = 0) => V(lx, y, lz).applyMatrix4(a.Pm);
  const tq = (cell, w, h, x, y, z, o = {}) => K.quad(o.lit ? EL : EM, w, h, x, y, z, Object.assign({ uv: U[cell] }, o));
  // atlas cell repeated along a frame's x axis
  const tile = (cell, a, x0, x1, h, y, z, tw, o = {}) => { const n = Math.max(1, Math.round((x1 - x0) / tw)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) tq(cell, w, h, x0 + w * (i + 0.5), y, z, Object.assign({ P: a.Pm }, o)); };
  const poly = (mat, pts, y, c) => {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * -q.z - q.x * -p.z; } if (ar < 0) pts = pts.slice().reverse();
    const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
    const sc = mat.userData.s || 1, pp = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / sc, pp.getZ(i) / sc); g.translate(0, y, 0); K.nc(() => K.add(g, mat, null, c));
  };
  const XZ = (x, z) => ({ x, z });
  // strip along a road between two sideways offsets, each with its own height (offA < offB)
  function band(road, s0, s1, oA, yA, oB, yB, mat, c) {
    const pos = [], uv = [], nor = [], sc = mat.userData.s || 1;
    for (let s = s0; s < s1 - 1e-3; s += 2) {
      const e = Math.min(s1, s + 2), a = road.at(s), b = road.at(e);
      const q = [[a, oA, yA], [a, oB, yB], [b, oB, yB], [b, oA, yA]].map(([p, o, y]) => [p.x + p.nx * o, y, p.z + p.nz * o]);
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0], q[i][1], q[i][2]); uv.push(q[i][0] / sc, q[i][2] / sc); nor.push(0, 1, 0); }
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    K.nc(() => K.add(g, mat, null, c));
  }
  const run = (p, q, step, fn, solid = true) => {
    const Lr = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(Lr / step)), ry = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fn(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Lr / n, ry); }
    if (solid) col((p.x + q.x) / 2, (p.z + q.z) / 2, 0.3, Lr, ry); return { ry, Lr };
  };
  const post = (p, h, c, w = 0.3, cap = true) => { K.wall(M.plaster, w, h, w, p.x, 0, p.z, { c, g: 0.2 }); if (cap) K.box(M.plaster, w + 0.08, 0.06, w + 0.08, p.x, h, p.z, { c }); };
  const globe = (p, h) => K.nc(() => K.sph(M.paint, 0.15, p.x, h + 0.2, p.z, { n: 8, m: 6, c: 0xf6f4ec }));
  const blockWall = (p, q, h, c, mat = M.plaster, th = 0.18) => run(p, q, 100, (x, z, len, ry) => K.wall(mat, th, h, len, x, 0, z, { ry, c, g: 0.4 }));
  // fence of atlas panels (alpha) on an optional plinth
  const panel = (p, q, cell, h, tw, o = {}) => run(p, q, tw, (x, z, len, ry) => {
    if (o.base) K.box(M.conc, 0.2, o.base, len, x, 0, z, { ry, c: o.bc == null ? 0xbdb8ac : o.bc });
    K.quad(EM, len, h, x, (o.base || 0) + (o.y0 || 0) + h / 2, z, { ry: ry - PI / 2, uv: U[cell], c: o.c });
  }, o.solid !== false);
  // chain-link along a list of points
  function chain(pts, h, o = {}) {
    K.nc(() => { for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (o.conc) K.box(M.conc, 0.14, h + 0.25, 0.14, p.x, 0, p.z, { c: 0xcfcac0 }); else K.cyl(M.metal, 0.03, 0.03, h + 0.12, p.x, 0, p.z, { n: 5, c: 0xb4b8bc }); } });
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], len = Math.hypot(q.x - p.x, q.z - p.z), ry = Math.atan2(q.x - p.x, q.z - p.z);
      K.quad(M.cut, len, h, (p.x + q.x) / 2, h / 2 + 0.06, (p.z + q.z) / 2, { ry: ry - PI / 2, uv: CUT.chain, c: 0xa4aaaa });
      K.nc(() => { K.box(M.paint, 0.035, 0.035, len, (p.x + q.x) / 2, h + 0.04, (p.z + q.z) / 2, { ry, c: o.rail == null ? 0x9a5040 : o.rail }); if (o.conc) K.box(M.conc, 0.16, 0.28, len, (p.x + q.x) / 2, 0, (p.z + q.z) / 2, { ry, c: 0xc9c4b8 }); });
      col((p.x + q.x) / 2, (p.z + q.z) / 2, 0.25, len, ry);
    }
  }
  const hedge = (x, z, w, d, h, c = 0x86b04a, ry = 0) => K.nc(() => K.box(M.leaf, w, h, d, x, 0, z, { c, r: Math.min(0.3, h * 0.3), ry }));
  const spot = (x, z, y, c, i, d) => W.spots.push({ x, y, z, c, i, d });
  const hlS = (x, z) => HL.near(x, z).s;
  const hlZ = (z) => { let lo = hlS(-291, -804), hi = HL.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (HL.at(m).z > z) lo = m; else hi = m; } return lo; }; // northbound part
  const signPost = (x, z, h) => K.nc(() => K.cyl(M.metal, 0.03, 0.03, h, x, 0, z, { n: 5, c: 0xa0a4a6 }));

  /* =====================================================================
     ROADS AND GROUND
     ===================================================================== */
  const XR = W.makeRoad('seg-e-cross', 6.5, 0, [[-384, -869.5], [-345, -863.5], [-320, -859.5], [-300, -857.5], [-285, -857], [-246, -858]]);
  const NL = W.makeRoad('seg-e-north', 4.6, 0, [[-304.5, -860.4], [-304.5, -880], [-305.5, -908]]);
  const SL = W.makeRoad('seg-e-side', 4.2, 0, [[-292, -798.5], [-286.5, -793.5], [-284.6, -786], [-284.6, -736]]);
  const WL = W.makeRoad('seg-e-west', 4.4, 0, [[-345, -864.6], [-344.6, -908]]);
  const xrS = (x) => { let lo = 0, hi = XR.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (XR.at(m).x < x) lo = m; else hi = m; } return lo; };
  const xr = (x, offSouth = 0) => XR.at(xrS(x), offSouth); // cross road runs west -> east, so right = south
  // lane concrete: own copy of the concrete material that wins the depth test against the generic road paint
  const LC = M.conc.clone(); LC.name = 'segElane'; LC.userData = Object.assign({}, M.conc.userData, { cast: false }); LC.polygonOffset = true; LC.polygonOffsetFactor = -8; LC.polygonOffsetUnits = -16;
  const CONC = 0xd6d1c6, VERGE = 0xb9b08a, sA = hlS(-352, -752), sEnd = HL.len;
  {
    // the lane is pale concrete with no paint: lay it over the generic asphalt, and turn the pavements into grass verges
    band(HL, sA, sEnd, -hw, 0.05, hw, 0.05, LC, CONC);
    band(HL, sA, sEnd, hw, 0.158, hw + 1.15, 0.158, M.ground, VERGE); band(HL, sA, sEnd, hw + 1.15, 0.158, hw + 2.3, 0.0, M.ground, VERGE);
    band(HL, sA, sEnd, -hw - 1.15, 0.158, -hw, 0.158, M.ground, VERGE); band(HL, sA, sEnd, -hw - 2.3, 0.0, -hw - 1.15, 0.158, M.ground, VERGE);
    for (const s of [sA + 14, sA + 52, sA + 78, hlZ(-822), hlZ(-843)]) { const a = HL.at(s, rnd(-0.3, 0.3)); K.nc(() => K.cyl(M.metal, 0.42, 0.42, 0.012, a.x, 0.05, a.z, { n: 14, c: 0x5a5a58 })); }
    // cross road: asphalt, one yellow centre line, white edge lines
    W.ribbon(M.asph, XR, 0, XR.len, -3.25, 3.25, 0.075, { v: 12, step: 4 });
    W.ribbon(M.mark, XR, 0, XR.len, -0.06, 0.06, 0.088, { metric: 1.6, v: 1.6, step: 2, c: 0xe8b020 });
    W.ribbon(M.mark, XR, 0, XR.len, 2.9, 3.02, 0.088, { metric: 1.6, v: 1.6, step: 1, c: 0xf0ede4, skip: (x) => (x > -303.5 && x < -296) });
    W.ribbon(M.mark, XR, 0, XR.len, -3.02, -2.9, 0.088, { metric: 1.6, v: 1.6, step: 1, c: 0xf0ede4, skip: (x) => (x > -307.3 && x < -301.8) || (x > -347.6 && x < -342.4) });
    poly(M.asph, [XZ(-304.4, -855.4), XZ(-303, -854.1), XZ(-296.4, -854.1), XZ(-294.8, -855.6)], 0.075, 0xd8d8d8); // lane mouth
    band(NL, 0, NL.len, -2.3, 0.05, 2.3, 0.05, M.conc, CONC); band(WL, 0, WL.len, -2.2, 0.05, 2.2, 0.05, M.conc, 0xcfcabf);
    band(SL, 0, SL.len, -2.1, 0.165, 2.1, 0.165, M.conc, 0xd0cbc0);
    // verges of the cross road and side lanes
    band(XR, 0, XR.len, 3.25, 0.06, 4.3, 0.02, M.ground, 0xc0b896); band(XR, 0, XR.len, -4.3, 0.02, -3.25, 0.06, M.ground, 0xc0b896);
  }
  // keep generic filler off everything this segment builds
  W.zone(-366, -908, -246, -835); W.zone(-298, -836, -252, -768); W.zone(-349, -836, -296, -762); W.zone(-349, -792, -282, -734);

  /* =====================================================================
     LANE, SOUTH PART: field (south-east) and fenced orchard (north-west)
     ===================================================================== */
  {
    const sB = hlS(-296, -794.5);
    // dry-grass field with rows of saplings, short concrete posts and wire
    const edge = []; for (let s = sA; s <= sB; s += 6) edge.push(HL.at(s, hw + 2.1));
    poly(M.ground, [...edge, XZ(-287.2, -790), XZ(-287.2, -734), XZ(-352, -734)], 0.012, 0xc2b47e);
    K.nc(() => {
      let prev = null;
      for (let s = sA + 1; s <= sB; s += 3.1) {
        const a = HL.at(s, hw + 1.7); K.box(M.conc, 0.11, 1.1, 0.11, a.x, 0.1, a.z, { c: 0xc4bfb4, ry: R() * 0.2 });
        if (prev) for (const y of [0.55, 0.95]) K.rod(M.wire, V(prev.x, y + 0.1, prev.z), V(a.x, y + 0.1, a.z), 0.008, { n: 3 });
        prev = a;
      }
    });
    for (let i = 0; i < 26; i++) {
      const x = -344 + (i % 7) * 8.5 + rnd(-1.5, 1.5), z = -738 - Math.floor(i / 7) * 10 + rnd(-1.5, 1.5) - (i % 7) * 1.2;
      const q = HL.near(x, z); if (q.off < hw + 4 || x > -289) continue;
      P.tree(x, z, rnd(0.34, 0.6), { far: true, nocol: true, n: 2, c: pick([0x6f9a48, 0x86a850, 0x5f8a40]) });
      K.nc(() => K.box(M.teak, 0.05, 1.3, 0.05, x + 0.25, 0, z, { c: 0x8a7a66, rz: 0.12 }));
    }
    for (const [x, z] of [[-289, -786], [-288.6, -777], [-289.4, -768], [-288.4, -758], [-289, -747]]) P.banana(x, z, rnd(1.0, 1.3));
    K.setFar(true); for (let x = -346; x < -292; x += 7.5) P.tree(x + rnd(-2, 2), -730 + rnd(-3, 2), rnd(1.2, 1.7), { far: true, nocol: true }); K.setFar(false);
    for (let i = 0; i < 9; i++) P.bush(rnd(-340, -292), rnd(-760, -738), rnd(1, 1.8), rnd(0.5, 0.9), 'grass', 0xc8c080);

    // orchard behind chain-link: brown leaf litter, mango / longan trees, coconut palms near the bend
    const sG = hlS(-344.5, -757), sN = hlZ(-834.8);
    const fl = []; for (let s = sG + 3.4; s <= sN; s += 2.9) fl.push(HL.at(s, -(hw + 1.9)));
    const nl = HL.at(sN, -(hw + 1.9));
    poly(M.ground, [...fl, XZ(nl.x, -835.6), XZ(-341, -835.6), XZ(-342, -799), XZ(-341.2, -766)], 0.014, 0x9a7858);
    chain(fl, 1.55); chain([XZ(nl.x, nl.z), XZ(nl.x - 0.3, -835.6), XZ(-318, -835.8), XZ(-341, -835.6)].flatMap((p, i, a) => i ? [XZ((a[i - 1].x + p.x) / 2, (a[i - 1].z + p.z) / 2), p] : [p]), 1.55);
    const inOrch = (x, z) => { const q = HL.near(x, z); return q.off < -(hw + 4.2) && z > -833 && x > -340 && (z < -770 || q.off < -(hw + 5)); };
    let nT = 0;
    for (let i = 0; i < 80 && nT < 30; i++) {
      const x = rnd(-339, -296), z = rnd(-832, -764); if (!inOrch(x, z)) continue;
      const near = HL.near(x, z).off > -(hw + 12); nT++;
      P.tree(x, z, rnd(0.95, 1.5), { far: !near || nT % 2 === 0, nocol: !near, c: pick([0x4f8a3c, 0x5a9444, 0x6a9a40, 0x487a38, 0x7aa24a]) });
    }
    { // pink-flowering tree by the fence
      const x = -321.5, z = -787.5; P.tree(x, z, 1.25, { c: 0x86a850 }); K.nc(() => { for (let i = 0; i < 26; i++) K.sph(M.paint, rnd(0.25, 0.45), x + rnd(-2.6, 2.6), rnd(3.4, 6.4), z + rnd(-2.6, 2.6), { n: 5, m: 4, c: pick([0xf0c8cc, 0xf6dcd8, 0xe8b4bc]) }); });
    }
    for (const [x, z, h] of [[-300.5, -799, 9.5], [-297.6, -806.5, 8.5], [-304, -803, 10.5], [-299, -824, 9], [-352, -766.5, 11]]) P.palm(x, z, h, { nocol: true });
    for (let i = 0; i < 14; i++) { const x = rnd(-338, -298), z = rnd(-830, -768); if (inOrch(x, z)) P.bush(x, z, rnd(1.4, 2.4), rnd(1, 1.8), pick(['bush', 'fern']), 0x9cc468); }

    // west of the orchard: chain-link double gate on timber posts, dirt track north, grass plot on concrete posts
    const g0 = HL.at(sG + 3.4, -(hw + 1.9)), g1 = HL.at(sG - 1.6, -(hw + 1.9));
    for (const p of [g0, g1]) K.box(M.teak, 0.16, 1.9, 0.16, p.x, 0, p.z, { c: 0x4a4038 });
    K.quad(M.cut, Math.hypot(g1.x - g0.x, g1.z - g0.z), 1.5, (g0.x + g1.x) / 2, 0.82, (g0.z + g1.z) / 2, { ry: Math.atan2(g1.x - g0.x, g1.z - g0.z) - PI / 2, uv: CUT.chain, c: 0xdfe3e3 });
    col((g0.x + g1.x) / 2, (g0.z + g1.z) / 2, 0.25, 5, Math.atan2(g1.x - g0.x, g1.z - g0.z));
    poly(M.ground, [XZ(g0.x + 0.3, g0.z), XZ(g1.x - 0.3, g1.z), XZ(-346.6, -798), XZ(-342.4, -798)], 0.02, 0xc9b28c);
    const wl = []; for (let s = sG - 1.6; s >= sA - 0.5; s -= 3) wl.push(HL.at(s, -(hw + 1.9)));
    if (wl.length > 1) chain(wl, 1.45, { conc: true, rail: 0xb4b8bc });
    poly(M.ground, [XZ(g1.x, g1.z), ...wl.slice(1), XZ(-362, -760), XZ(-362, -798), XZ(-346.6, -798)], 0.012, 0xb9ac78);
    // the red house the track leads to, behind its maroon wall (background)
    K.setFar(true);
    B.house({ x: -344, z: -809.5, ry: FS, w: 13, d: 13, fl: 2, gh: 3.1, fh: 3, c: 0xe6e0d4, c2: 0xb4463c, roof: { k: 'gable', m: 'corr', c: 0x8a98ac, h: 2, ov: 0.8 }, far: true });
    K.setFar(false);
    blockWall(XZ(-356, -799), XZ(-333, -799), 1.5, 0x8c3238);
    for (const [x, z, s] of [[-331, -803, 1.3], [-355, -806, 1.4], [-336, -822, 1.2], [-352, -824, 1.5], [-360, -786, 1.2], [-364, -814, 1.4]]) P.tree(x, z, s, { far: true, nocol: true });
  }

  /* =====================================================================
     THE BEND: side lane, Suan Hom Ville reception
     ===================================================================== */
  {
    const a = F(-282, -783.5, FW), RED = 0x7c2b24; // front faces the lane (west); local x runs north (-) to south (+)
    K.box(M.plaster, 19, 3.0, 26, 0, 0, -13, { P: a.Pm, c: RED }); col(-269, -783.5, 26, 19, 0);
    for (let j = 0; j < 2; j++) tq('boards', 19, 1.5, 0, 0.75 + j * 1.5, 0.02, { P: a.Pm, c: 0x8c3028 });
    tile('slat', a, -9.5, 9.5, 2.7, 4.35, 0.12, 2.7);
    for (const sx of [-1, 1]) tile('slat', F(L(a, sx * 9.56, -3).x, L(a, sx * 9.56, -3).z, FW + sx * PI / 2), -3, 3, 2.7, 4.35, 0, 2.7);
    K.box(M.paint, 19.1, 0.1, 0.3, 0, 2.98, 0.06, { P: a.Pm, c: 0x5a2018 });
    B.gable(M4(0, 4.3, -13.6, PI / 2, a.Pm), 24.6, 19, 1.7, 0.2, M.corr, 0xcfe2e0, M.plaster, 0xd8d4c8);
    // raked yellow entrance at the north end, shelf window, sign, benches on a red plinth
    K.quad(M.paint, 2.5, 2.75, -7.9, 1.38, 0.03, { P: a.Pm, c: 0x17130f });
    K.box(M.paint, 1.0, 2.9, 0.16, -6.25, 0, 0.1, { P: a.Pm, c: 0xe6cf5a, rz: -0.09 });
    K.quad(M.paint, 2.6, 1.25, -3.6, 2.05, 0.035, { P: a.Pm, c: 0x15171a }); K.box(M.paint, 1.0, 0.07, 0.3, -3.6, 1.2, 0.15, { P: a.Pm, c: 0x8c3028 });
    tq('hotelSign', 4.9, 1.2, 3.6, 2.1, 0.06, { P: a.Pm, lit: true });
    K.box(M.conc, 13.2, 0.3, 1.5, 2.9, 0, 0.75, { P: a.Pm, c: 0x9c3a30, r: 0.04 }); K.box(M.conc, 3.2, 0.16, 1.5, -7.6, 0, 0.75, { P: a.Pm, c: 0xb4543c });
    for (const lx of [0.2, 6.6]) { const p = L(a, lx, 0.75); K.nc(() => { K.box(M.paint, 1.7, 0.08, 0.5, lx, 0.72, 0.7, { P: a.Pm, c: 0x2a2624 }); K.box(M.paint, 1.7, 0.5, 0.07, lx, 0.8, 0.46, { P: a.Pm, c: 0x2a2624 }); for (const e of [-0.75, 0.75]) K.box(M.paint, 0.07, 0.44, 0.45, lx + e, 0.3, 0.7, { P: a.Pm, c: 0x2a2624 }); }); col(p.x, p.z, 0.6, 1.8, 0); }
    for (const lx of [-5.3, -1.7, 2.6, 4.6, 8.9]) { const p = L(a, lx, lx < -1 ? 0.7 : 1.1); K.nc(() => { K.cyl(M.paint, 0.24, 0.17, 0.42, p.x, lx < -1 ? 0.16 : 0.3, p.z, { n: 8, c: 0x6a4a3a }); K.box(M.leaf, 0.55, lx < -1 ? 1.5 : 0.7, 0.55, p.x, (lx < -1 ? 0.16 : 0.3) + 0.4, p.z, { c: 0x6f9a48, r: 0.22 }); }); }
    K.nc(() => { for (const lx of [-7, -2.4, 2.2, 6.8]) K.box(M.paint, 0.1, 0.16, 0.14, lx, 5.45, 0.2, { P: a.Pm, c: 0x2a2624 }); });
    spot(-285.5, -783.5, 3.4, 0xffd9a0, 18, 16);
    // forecourt, the corner sign and its flowering hedge
    poly(M.conc, [XZ(-288.4, -795.6), XZ(-282, -797.2), XZ(-282, -771), XZ(-286.8, -771)], 0.16, 0xd2cdc2);
    const sg = F(-283.4, -797.6, -0.9); for (const lx of [-1.05, 1.05]) K.nc(() => K.box(M.paint, 0.08, 2.5, 0.08, lx, 0, 0, { P: sg.Pm, c: 0x8a3a2c })); tq('hotelRed', 2.3, 1.2, 0, 1.85, 0.05, { P: sg.Pm, lit: true }); K.box(M.paint, 2.36, 1.26, 0.04, 0, 1.22, 0, { P: sg.Pm, c: 0x7a2a20 });
    hedge(-283.3, -795.3, 1.4, 3.4, 1.1, 0x5f9a44); K.nc(() => { for (let i = 0; i < 16; i++) K.sph(M.paint, 0.12, -283.3 + rnd(-0.8, 0.8), rnd(0.5, 1.2), -795.3 + rnd(-1.8, 1.8), { n: 5, m: 4, c: 0xf0782a }); }); col(-283.3, -795.3, 1.4, 3.4, 0);
    // background across the side lane further south
    K.setFar(true);
    B.house({ x: -268, z: -759, ry: FW, w: 15, d: 26, fl: 1, gh: 3.6, c: 0xf0eee6, roof: { k: 'gable', m: 'corr', c: 0xe8e4dc, h: 2 }, far: true });
    for (const [x, z, s] of [[-279.5, -768.6, 1.2], [-272, -769.5, 1.3], [-262, -769, 1.2], [-279, -742, 1.5], [-270, -738, 1.4]]) P.tree(x, z, s, { far: true, nocol: true });
    K.setFar(false);
  }

  /* =====================================================================
     LANE, EAST SIDE (south to north): cream house, white store, teak house, mint village hall
     ===================================================================== */
  {
    // cream two-storey house with the blue roof, behind a brick + vent-block wall
    const h = B.house({ x: -273.5, z: -803.2, ry: FW, w: 13.6, d: 14, fl: 2, gh: 3.2, fh: 3.0, c: 0xf2e7c4, trim: 0xf6f0de, front: { g: ['glass', 'shutter', 'glass', 'door'], u: ['glass', 'glassLit', 'shutter', 'shutter'] }, roof: { k: 'hip', m: 'corr', c: 0x5074b4, h: 2.3 }, hood: true });
    B.awning(M4(0, 3.25, 7, 0, h.Pm), 13.8, 1.5, 0.6, M.corr, 0x5074b4, { brackets: false });
    K.quad(M.cut, 6.6, 0.95, -3.4, 3.95, 7.9, { P: h.Pm, uv: CUT.rail, c: 0x2f8f86 }); K.box(M.conc, 6.8, 0.1, 0.9, -3.4, 3.38, 7.5, { P: h.Pm, c: 0xd8d2c0 });
    B.awning(M4(5.2, 2.7, 7, 0, h.Pm), 2.2, 1.0, 0.3, M.corr, 0xb83a30, {});
    const wx = -283.7; blockWall(XZ(wx, -811.6), XZ(wx, -797.6), 1.05, 0xffffff, M.brick, 0.2);
    run(XZ(wx, -811.6), XZ(wx, -797.6), 2, (x, z, len, ry) => { K.quad(EM, len, 0.5, x, 1.3, z, { ry: ry - PI / 2, uv: U.ventBand }); }, false);
    for (let z = -811.6; z < -797; z += 3.5) post(XZ(wx, z), 1.75, 0xd9d4c8, 0.32);
    run(XZ(wx + 0.5, -812), XZ(wx + 0.5, -805.4), 2.2, (x, z, len, ry) => { for (let j = 0; j < 2; j++) K.quad(EM, len, 1.1, x, 1.25 + j * 1.1, z, { ry: ry - PI / 2, uv: U.boards, c: 0xf4f4f0 }); }, false);
    for (const [x, z, s] of [[-285.3, -811.6, 1.5], [-285.9, -809.9, 1.7], [-285.2, -808.2, 1.4]]) P.banana(x, z, s);
    P.tree(-285.2, -805.6, 0.55, { c: 0xb46a44, nocol: true }); P.palm(-286.3, -802.4, 7.2); P.cycad(-285.6, -804); P.bush(-285.5, -800.4, 2.2, 2.4, 'bush', 0x8ab850); P.bush(-285.2, -798.6, 1.8, 1.6, 'fern', 0x9cc468);
    poly(M.ground, [XZ(-288.6, -812.2), XZ(-283.6, -812.2), XZ(-283.6, -797.4), XZ(-287, -797.8)], 0.162, 0xb8a47c);

    // white single-storey community store: roller shutter, brown shuttered windows, fibre-cement gable roof
    const a = F(-282, -816.9, FW), WH = 0xf5f2ea;
    K.wall(M.plaster, 11.4, 3.0, 7, 0, 0, -3.5, { P: a.Pm, c: WH }); K.box(M.paint, 11.46, 0.32, 7.06, 0, 0, -3.5, { P: a.Pm, c: 0x8c5c42 }); col(-278.5, -816.9, 7, 11.4, 0);
    B.opening(a.Pm, 'roller', -3.5, 0, 0, 4.4, 3.2); B.opening(a.Pm, 'shutter', 0.9, 0, 0, 3, 3, { ww: 1.6, wh: 1.45 }); B.opening(M4(0, 0, -3.5, PI / 2, a.Pm), 'shutter', 1.2, 0, 5.7, 3, 3, { ww: 1.2, wh: 1.45 });
    tq('villSign', 1.25, 0.47, 0.9, 2.72, 0.04, { P: a.Pm });
    B.gable(M4(0, 3.0, -3.5, 0, a.Pm), 11.4, 7, 1.75, 0.95, M.corr, 0xa39a8c, M.plaster, WH, { fascia: 0x8a8274 });
    poly(M.conc, [XZ(HL.at(hlZ(-823.2), hw + 0.1).x, -823.2), XZ(-282, -823.2), XZ(-282, -812.3), XZ(HL.at(hlZ(-812.3), hw + 0.1).x, -812.3)], 0.163, 0xd8d3c8);

    // dark teak gabled house with orange tiles, set back
    K.setFar(true);
    B.house({ x: -278.4, z: -829.4, ry: FW, w: 10.5, d: 12, fl: 2, gh: 3, fh: 3, wall: 'teak', c: 0x4a3426, c2: 0x3e2c22, trim: 0x6a4630, roof: { k: 'gableF', m: 'tile', c: 0xffffff, h: 3, ov: 0.9, barge: 0x3a2a20 }, far: true });
    K.setFar(false);

    // mint-green village hall: long south wing with two open bays, wider north wing with two roller shutters
    const MINT = 0x74d2b0, PL = 0xb53b2c, GRN = 0x5aa972;
    const s = F(-290.1, -832, FW); // south wing, z -840 (local x -8) .. -824 (local x +8), 5 m deep
    K.box(M.paint, 16.1, 0.22, 5.1, 0, 0, -2.5, { P: s.Pm, c: PL });
    K.box(M.plaster, 16, 3.0, 0.2, 0, 0, -4.9, { P: s.Pm, c: MINT }); K.box(M.plaster, 0.2, 3.0, 5, 7.9, 0, -2.5, { P: s.Pm, c: MINT }); K.box(M.plaster, 0.2, 3.0, 5, 2, 0, -2.5, { P: s.Pm, c: MINT });
    K.wall(M.plaster, 6, 3.0, 0.22, 5, 0, -0.11, { P: s.Pm, c: MINT, g: 0.2 }); K.box(M.paint, 6.04, 0.5, 0.26, 5, 0, -0.11, { P: s.Pm, c: PL });
    for (const lx of [-7.85, -3, 1.9]) K.box(M.plaster, 0.3, 3.0, 0.3, lx, 0, -0.15, { P: s.Pm, c: MINT, r: 0.03 });
    K.box(M.plaster, 10, 0.45, 0.2, -3, 2.55, -0.1, { P: s.Pm, c: MINT });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) tq('floorBlue', 2.5, 2.45, -6.75 + i * 2.5, 0.225, -1.25 - j * 2.45, { P: s.Pm, rx: -PI / 2 });
    tq('noticeBlue', 1.5, 1.0, 3.0, 1.75, 0.02, { P: s.Pm }); tq('shutterRed', 1.3, 1.5, 4.7, 1.75, 0.02, { P: s.Pm }); tq('poster', 1.5, 1.2, 6.1, 1.7, 0.03, { P: s.Pm }); tq('shutterRed', 0.9, 1.5, 7.3, 1.75, 0.02, { P: s.Pm });
    tq('maroonBoard', 2.7, 0.5, 4.4, 2.75, 0.03, { P: s.Pm }); tq('poster', 1.4, 1.1, -5.5, 1.9, -4.78, { P: s.Pm }); tq('noticeBlue', 1.3, 0.9, -1.2, 1.9, -4.78, { P: s.Pm });
    B.gable(M4(0, 3.0, -2.5, 0, s.Pm), 16, 5, 1.35, 1.25, M.corr, GRN, M.plaster, MINT, { fascia: 0xb85a40 });
    K.nc(() => { // white trestle table, stacks of blue plastic chairs, a fan
      K.box(M.paint, 2.4, 0.05, 0.8, -6.3, 0.95, 0.9, { P: s.Pm, c: 0xf2f0ea }); for (const e of [-1.1, 1.1]) K.box(M.metal, 0.05, 0.75, 0.7, -6.3 + e, 0.2, 0.9, { P: s.Pm, c: 0x9a9c9e });
      for (const [lx, lz, n] of [[-4.2, -3.6, 5], [-3.7, -3.9, 3], [-5.2, -1.2, 1], [-4.5, -1.0, 1]]) { K.box(M.paint, 0.46, 0.42 + n * 0.09, 0.46, lx, 0.22, lz, { P: s.Pm, c: 0x2a55b8, r: 0.05 }); K.box(M.paint, 0.46, 0.4, 0.06, lx, 0.64 + n * 0.09, lz - 0.2, { P: s.Pm, c: 0x2a55b8 }); }
      K.cyl(M.paint, 0.03, 0.03, 1.2, -1, 0.22, -3.8, { P: s.Pm, n: 5, c: 0xe85a8a }); K.cyl(M.paint, 0.22, 0.22, 0.06, -1, 1.4, -3.8, { P: s.Pm, n: 10, rx: PI / 2, c: 0xe8e4dc });
    });
    col(-287.6, -832, 5, 16, 0); spot(-292.6, -835, 2.6, 0xf2f4ff, 14, 12); // the wing sits east of its west-facing front (the box used to lie over half the lane)
    const n = F(-291.2, -843.2, FW), cN = M4(0, 0, -4.25, 0, n.Pm), Pn = M4(0, 0, 0, -PI / 2, cN); // north wing 10 x 8.5
    K.wall(M.plaster, 10, 3.3, 8.5, 0, 0, -4.25, { P: n.Pm, c: MINT }); K.box(M.paint, 10.06, 0.3, 8.56, 0, 0, -4.25, { P: n.Pm, c: PL }); col(-286.95, -843.2, 8.5, 10, 0); // wing sits east of its west-facing front
    B.opening(n.Pm, 'roller', -2.45, 0, 0, 4.6, 3.3); B.opening(n.Pm, 'roller', 2.35, 0, 0, 4.6, 3.3);
    K.box(M.paint, 0.5, 1.55, 0.04, -4.72, 1.25, 0.03, { P: n.Pm, c: 0xf0d444 }); K.box(M.paint, 0.36, 0.36, 0.05, -4.72, 2.3, 0.035, { P: n.Pm, c: 0xf4f2ec });
    B.gable(M4(0, 3.3, -4.25, 0, n.Pm), 10, 8.5, 2.1, 0.8, M.corr, 0x4fb58c, M.plaster, MINT, { fascia: 0xb85a40 });
    tq('louvre', 1.5, 0.9, 0, 3.9, 5.02, { P: Pn }); B.opening(Pn, 'door', 2.2, 0, 5, 2, 3.3); B.awning(M4(-0.6, 2.45, 5, 0, Pn), 3.2, 1.5, 0.45, M.corr, 0xe9e9e4, { posts: 1, postH: 2.45, pc: 0x8a6a4a });
    // pavements: red clay tiles in front of the south wing, concrete apron round the north wing
    const sT0 = hlZ(-824), sT1 = hlZ(-840.2), sT2 = hlZ(-853.2);
    for (let sv = sT0; sv < sT1; sv += 1.6) { const p = HL.at(sv + 0.8, hw + 0.85); tq('redTile', 1.5, 1.6, p.x, 0.166, p.z, { rx: -PI / 2, ry: p.ry }); }
    band(HL, sT1, sT2, hw + 0.08, 0.163, hw + 4.6, 0.163, M.conc, 0xd2cdc2);
    poly(M.conc, [XZ(-296.2, -848), XZ(-283, -848), XZ(-283, -853.9), XZ(-294.8, -854.1)], 0.085, 0xd2cdc2);
    for (const [lx, lz, r] of [[-3.4, 1.3, 0.5], [-2.3, 1.4, 0.7]]) { const p = L(n, lx, lz); P.scooter(p.x, p.z, FW + PI + r); }
    // village loudspeaker mast at the corner
    K.cyl(M.metal, 0.06, 0.09, 9.2, -293.4, 0, -849.6, { n: 6, c: 0x8c8e90 }); K.nc(() => { for (let i = 0; i < 4; i++) K.cone(M.paint, 0.2, 0.42, -293.4 + Math.cos(i * 1.57) * 0.3, 8.5 + (i % 2) * 0.4, -849.6 + Math.sin(i * 1.57) * 0.3, { n: 8, rz: PI / 2 * Math.cos(i * 1.57), rx: -PI / 2 * Math.sin(i * 1.57), c: 0xa8acb0 }); }); col(-293.4, -849.6, 0.3, 0.3, 0);

    // along the cross road east of the hall: meter cage, brick wall, small pavilion, cream house with orange tiles
    K.box(M.metal, 1.0, 1.8, 0.8, -284.4, 0, -853.4, { c: 0xa0a4a8, r: 0.03 }); col(-284.4, -853.4, 1, 0.8, 0);
    const w0 = xr(-283.4, 4.6), w1 = xr(-258, 4.6); blockWall(w0, w1, 1.15, 0xffffff, M.brick, 0.2); for (let i = 0; i <= 6; i++) post(XZ(w0.x + (w1.x - w0.x) * i / 6, w0.z + (w1.z - w0.z) * i / 6), 1.5, 0xe9e4d8, 0.4);
    blockWall(XZ(w0.x, w0.z), XZ(-283.4, -838), 1.15, 0xffffff, M.brick, 0.2);
    const pv = F(-279.6, -848.6, FN); for (const [lx, lz] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6]]) K.box(M.teak, 0.16, 2.3, 0.16, lx, 0, lz, { P: pv.Pm, c: 0x8a4a38 });
    K.box(M.plaster, 4.6, 0.9, 0.12, 0, 0, -1.6, { P: pv.Pm, c: 0xf2efe6 }); B.gable(M4(0, 2.3, 0, 0, pv.Pm), 4.8, 3.6, 1.3, 0.6, M.tile, 0xd8b4a8, M.teak, 0x8a4a38, { barge: 0x7a3a2c });
    B.house({ x: -270.5, z: -845.4, ry: FN, w: 13, d: 11, fl: 2, gh: 3.2, fh: 3.1, c: 0xf6f0c4, front: { g: ['shutter', 'shutter', 'door', 'shutter'], u: ['shutter', 'shutter', 'shutter', 'shutter'] }, roof: { k: 'gableF', m: 'tile', c: 0xffffff, h: 3, ov: 0.9, barge: 0x8a4a38 }, hood: true });
    for (const [x, z, hh] of [[-284.6, -850.6, 6.5], [-285.6, -848.2, 7.2], [-284.4, -845.6, 6], [-276, -851.6, 6.8], [-262.5, -851.4, 7]]) P.palm(x, z, hh, { areca: true, nocol: true });
    K.setFar(true); for (const [x, z, s] of [[-268, -832, 1.4], [-270, -818, 1.2], [-258, -806, 1.3]]) P.tree(x, z, s, { far: true, nocol: true });   // (two more used to stand inside Wat Suan Hom's compound, by the chedi and in its tree row) K.setFar(false);
  }

  /* =====================================================================
     JUNCTION, SOUTH-WEST: rooms with a veranda, carport, and the corner shop "ร้านโชคชัย"
     ===================================================================== */
  {
    const MAR = 0x6e2a2c;
    // lane fence: concrete plinth with red / white slats and stainless hoops
    const fp = []; for (let z = -836.4; z > -853.3; z -= 2.4) fp.push(HL.at(hlZ(z), -(hw + 0.5))); fp.push(HL.at(hlZ(-853.3), -(hw + 0.5)));
    for (let i = 0; i < fp.length - 1; i++) panel(fp[i], fp[i + 1], 'slatRW', 1.15, 2.4, { base: 0.5 });
    K.cyl(M.metal, 0.05, 0.05, 1.8, fp[fp.length - 1].x, 0, fp[fp.length - 1].z, { n: 6, c: 0xc8ccd0 });
    // carport: maroon steel frame, corrugated roof, red banner on the road side
    const c = F(-305.9, -847.6, FN);
    for (const [lx, lz] of [[-2.4, -0.2], [2.4, -0.2], [-2.4, -8], [2.4, -8]]) K.box(M.paint, 0.1, 2.75, 0.1, lx, 0, lz, { P: c.Pm, c: MAR });
    K.add(B.roofUV(new THREE.BoxGeometry(5.6, 0.05, 9), M.corr), M.corr, M4(0, 2.85, -4.1, 0, c.Pm, 0, 0.07), 0xc9ccd0); K.box(M.paint, 5.6, 0.16, 0.08, 0, 2.62, -0.2, { P: c.Pm, c: MAR });
    tq('redBanner', 3.2, 1.2, 0.5, 2.0, -0.12, { P: c.Pm }); K.box(M.paint, 3.2, 1.2, 0.02, 0.5, 1.4, -0.15, { P: c.Pm, c: 0x9a2a2e });
    P.car(-305.9, -843.2, FS, 'pickup', 0x8e9296);
    P.banana(-303.6, -838.4, 1.3); P.bush(-303.7, -840.4, 1.6, 1.5, 'fern', 0xa8cc68); P.palm(-306.5, -836.8, 8.5);
    // brick rooms: veranda on white posts over a blue-grey plinth, pale veranda roof, deep maroon fascia
    const v = F(-314.75, -845.5, FN); // local +x = west
    K.wall(M.brick, 12.5, 3.1, 8.5, 0, 0, -4.25, { P: v.Pm, c: 0xf0d8cc, g: 0.15 }); col(-314.75, -841.25, 12.5, 8.5, 0);
    K.box(M.conc, 12.7, 0.4, 2.4, 0, 0, 1.2, { P: v.Pm, c: 0x6c7682, r: 0.04 }); col(-314.75, -846.7, 12.7, 2.4, 0);
    for (let i = 0; i < 3; i++) { const cx = -4.17 + i * 4.17; B.opening(v.Pm, 'door', cx - 1.05, 0.4, 0, 2, 2.7, { nosill: true }); B.opening(v.Pm, i === 1 ? 'glassLit' : 'glass', cx + 0.85, 0.3, 0, 2, 2.7, { ww: 1.3, wh: 1.25, trim: 0x3a2a24 }); }
    for (let i = 0; i < 4; i++) K.box(M.plaster, 0.2, 2.25, 0.2, -6.2 + i * 4.13, 0.4, 2.25, { P: v.Pm, c: 0xf4f2ec, r: 0.02 });
    for (const lx of [-4.1, 4.2]) K.quad(M.cut, 1.7, 0.75, lx, 0.8, 2.25, { P: v.Pm, uv: CUT.rail, c: 0xf4f2ec });
    B.awning(M4(0, 3.05, 0, 0, v.Pm), 13.3, 2.9, 0.4, M.corr, 0xd8d9d4, { brackets: false }); K.box(M.paint, 13.3, 0.2, 0.07, 0, 2.47, 2.88, { P: v.Pm, c: MAR });
    K.box(M.paint, 13.1, 0.85, 9.1, 0, 3.12, -4.25, { P: v.Pm, c: MAR, r: 0.05 }); K.add(B.roofUV(new THREE.BoxGeometry(13.5, 0.07, 9.5), M.corr), M.corr, M4(0, 4.0, -4.25, 0, v.Pm, 0.04), 0xe6e6e0);
    K.box(M.conc, 1.5, 0.2, 0.5, 0.6, 0, 2.65, { P: v.Pm, c: 0xcfc9bc });
    K.nc(() => { for (const lx of [-5.2, -1.0, 3.2]) { K.cyl(M.paint, 0.16, 0.11, 0.2, lx, 1.95, 2.1, { P: v.Pm, n: 7, c: 0x8c4a2c }); const p = L(v, lx, 2.1); P.bush(p.x, p.z, 0.8, 0.8, 'fern', 0xa8cc68, 1.7); } });
    for (const lx of [-5.6, 1.7, 5.3]) { const p = L(v, lx, 1.7); P.pot(p.x, p.z, 1.2); }
    // forecourt with parking lines and the silver pickup
    poly(M.conc, [XZ(-321, -847.9), XZ(-303.3, -847.9), XZ(-303.1, -853.6), XZ(-304.8, -855.9), XZ(-321, -856.6)], 0.06, 0xcfc9bc);
    K.nc(() => { for (const x of [-313.6, -310.9, -308.2]) K.box(M.paint, 0.1, 0.012, 4.6, x, 0.058, -850.6, { c: 0xf0ede4 }); K.box(M.paint, 8.2, 0.012, 0.1, -310.9, 0.058, -848.3, { c: 0xf0ede4 }); });
    P.car(-312.2, -851.2, FS, 'pickup', 0xb4b6b4);
    spot(-312, -849.5, 3, 0xffe2b0, 14, 14);

    // caged annex under the pink-red corrugated awning
    const r = F(-317.5, -847.5, FN);
    K.box(M.conc, 5, 0.45, 6, 0, 0, 3, { P: r.Pm, c: 0xb9b4a8, r: 0.03 }); col(-317.5, -850.5, 5, 6, 0);
    B.awning(M4(0, 3.25, 0, 0, r.Pm), 5.3, 6.5, 1.0, M.corr, 0xe2626c, { posts: 2, postH: 3.25, pc: 0x8a2a2a });
    tile('mesh', r, -2.5, 2.5, 1.8, 1.35, 6, 1.7, { c: 0xffffff }); tile('bars', F(L(r, -2.5, 3).x, L(r, -2.5, 3).z, FE), -3, 3, 1.8, 1.35, 0, 1.5, { c: 0xd0d4d8 });
    tq('promo2', 1.25, 1.0, 1.3, 1.5, 6.04, { P: r.Pm });
    K.nc(() => { K.box(M.paint, 0.7, 1.5, 0.6, 1.5, 0.45, 1.2, { P: r.Pm, c: 0x2a66b0, r: 0.05 }); for (let i = 0; i < 5; i++) K.cyl(M.paint, 0.16, 0.16, 0.55, -1.8 + (i % 3) * 0.4, 0.45, 4.6 - (i > 2 ? 0.45 : 0), { P: r.Pm, n: 8, c: pick([0x3a6ab0, 0xc8322a, 0x3a8a4a]) }); K.box(M.paint, 0.5, 0.9, 1.6, -0.4, 0.45, 1.6, { P: r.Pm, c: 0xc8322a, r: 0.04 }); });

    // the corner shop: open front on the road, orange banner, rainbow awning, orange upper floor with a slat balcony
    const s = F(-324.75, -853.8, FN), OR = 0xea7238; // local +x = west
    K.box(M.plaster, 9.5, 3.2, 12.8, 0, 0, -9.4, { P: s.Pm, c: 0xd6cdbc }); for (const e of [-4.65, 4.65]) K.box(M.plaster, 0.2, 3.2, 3.1, e, 0, -1.5, { P: s.Pm, c: 0xb8443a });
    K.box(M.conc, 9.5, 0.16, 3.2, 0, 0, -1.45, { P: s.Pm, c: 0xc4beb0 }); K.box(M.conc, 9.6, 0.1, 0.5, 0, 0, 0.4, { P: s.Pm, c: 0xbdb7aa });
    tq('shelves', 9.1, 2.7, 0, 1.55, -2.95, { P: s.Pm, lit: true }); tq('shelves', 3, 2.7, -4.52, 1.55, -1.5, { P: s.Pm, ry: PI / 2, lit: true }); tq('shelves', 3, 2.7, 4.52, 1.55, -1.5, { P: s.Pm, ry: -PI / 2, lit: true });
    K.box(M.plaster, 9.5, 3.2, 15.8, 0, 3.2, -7.9, { P: s.Pm, c: OR, r: 0.06 }); K.box(M.plaster, 9.6, 0.5, 0.12, 0, 3.2, 0.02, { P: s.Pm, c: 0xf4f0e8 }); col(-324.75, -845.9, 9.5, 15.8, 0);
    B.row(s.Pm, 9.5, 0, 3.2, ['glass', 'door', 'glassLit'], 3.2, { trim: 0x5a2a24 });
    K.box(M.conc, 9.5, 0.12, 1.3, 0, 3.2, 0.65, { P: s.Pm, c: 0xd8d2c4 }); tile('slatFence', s, -4.75, 4.75, 1.0, 3.84, 1.27, 2.4, { c: 0x9a6650 });
    K.box(M.paint, 10.4, 0.5, 16.9, 0, 6.4, -7.9, { P: s.Pm, c: MAR, r: 0.05 }); K.add(B.roofUV(new THREE.BoxGeometry(10.7, 0.07, 17.2), M.corr), M.corr, M4(0, 6.95, -7.9, 0, s.Pm, 0.035), 0xd8d9d4); K.box(M.paint, 10.4, 0.32, 2.2, 0, 5.85, 1.0, { P: s.Pm, c: MAR, r: 0.04 });
    K.quad(EM, 9.7, 1.75, 0, 2.98, 0.86, { P: s.Pm, uv: U.rainbow, rx: -PI / 2 + 0.2 }); for (const e of [-4.7, 0, 4.7]) K.nc(() => K.box(M.metal, 0.05, 2.8, 0.05, e, 0, 1.66, { P: s.Pm, c: 0x8a2a2a }));
    tq('shopBanner', 3.9, 0.98, -1.2, 2.3, 1.7, { P: s.Pm, lit: true });
    tq('mesh', 1.1, 2.5, -4.1, 1.35, 0.5, { P: s.Pm }); tq('mesh', 1.1, 2.5, 2.1, 1.35, 0.5, { P: s.Pm }); tq('goods', 2.6, 1.3, -1.0, 1.75, 0.2, { P: s.Pm }); tq('goods', 2.2, 1.1, 3.4, 1.9, -0.6, { P: s.Pm, ry: 0.3 });
    K.nc(() => {
      K.box(M.teak, 2.2, 0.75, 0.7, -1.4, 0.16, 0.2, { P: s.Pm, c: 0x9a7a5a }); for (let i = 0; i < 7; i++) K.cyl(M.paint, 0.13, 0.11, 0.26, -2.3 + i * 0.3, 0.91, 0.2 + (i % 2) * 0.15, { P: s.Pm, n: 7, c: pick([0xb8d048, 0xe8c030, 0x3a8ad0, 0xe85a8a, 0x48b0a0]) });
      K.box(M.teak, 0.8, 0.9, 0.5, 0.5, 0.1, 0.9, { P: s.Pm, c: 0xb06a3a }); for (let i = 0; i < 4; i++) K.cyl(M.paint, 0.05, 0.05, 0.3, 1.5 + i * 0.12, 0.1, 0.9, { P: s.Pm, n: 5, c: 0x6a3a1a });
      K.box(M.paint, 0.55, 0.95, 0.6, 3.3, 0, 1.3, { P: s.Pm, c: 0x2f7a4a, r: 0.05 }); K.box(M.paint, 0.6, 0.08, 0.66, 3.3, 0.95, 1.3, { P: s.Pm, c: 0x256a3c });
      K.box(M.teak, 1.4, 0.3, 0.7, 4.9, 0, 1.5, { P: s.Pm, c: 0xb8683a });
    });
    { const p = L(s, 4.1, 1.4); P.tree(p.x, p.z, 0.62, { c: 0x5a9444, nocol: true }); K.cyl(M.paint, 0.4, 0.32, 0.6, p.x, 0, p.z, { n: 8, c: 0x6a3030 }); col(p.x, p.z, 0.8, 0.8, 0); const q = L(s, 5, 1.5); P.pot(q.x, q.z, 1.3); }
    poly(M.conc, [XZ(-330.6, -853.6), XZ(-320, -853.6), XZ(-320, -856.6), XZ(-330.6, -857.9)], 0.06, 0xc9c3b6);
    spot(-324.5, -856, 2.6, 0xffe2b8, 20, 15);
    K.box(M.corr, 0.06, 2.9, 9, 4.8, 3.3, -9, { P: s.Pm, c: 0xd8d4c8 }); B.awning(M4(4.78, 5.0, -5, PI / 2, s.Pm), 1.6, 0.7, 0.3, M.corr, 0x3a9a94, {});

    // west neighbours (background): white fence, cream bungalow with blue-trimmed gables, blue house, white gabled house
    const f0 = xr(-338, 4.4), f1 = xr(-330.8, 4.4); panel(f0, f1, 'bars', 1.35, 1.5, { base: 0.3, c: 0xf4f4f0, bc: 0xe8e6e0 }); post(f0, 1.9, 0xf4f2ec); post(f1, 1.9, 0xf4f2ec); globe(f0, 1.9);
    const g0 = xr(-345.8, 4.4); blockWall(g0, f0, 1.7, 0x5a5c62);
    B.house({ x: -334.3, z: -848.6, ry: FN, w: 6.4, d: 8, fl: 1, gh: 3, c: 0xf2e8cc, front: { g: ['roller', 'glass'] }, roof: { k: 'gableF', m: 'corr', c: 0xdcdcd6, h: 1.5, ov: 0.6, barge: 0x2a4aa8 } });
    K.setFar(true);
    B.house({ x: -341.3, z: -843.5, ry: FN, w: 7, d: 10, fl: 2, c: 0x4f90dc, roof: { k: 'gable', m: 'corr', c: 0x7a8ea4, h: 1.5 }, far: true });
    B.house({ x: -352.5, z: -850.5, ry: FN, w: 8.5, d: 11, fl: 2, c: 0xf4f2ea, roof: { k: 'gableF', m: 'corr', c: 0xb0a898, h: 2 }, awn: { m: 'corr', c: 0x9a5a3e, posts: 2, dep: 2.6 }, far: true });
    B.house({ x: -366, z: -855, ry: FN, w: 11, d: 9, fl: 1, c: 0xeee6d6, roof: { k: 'gable', m: 'corr', c: 0xa8a294, h: 1.5, ov: 0.9 }, far: true });
    K.setFar(false);
    P.palm(-339.2, -853.4, 6.5, { areca: true }); const r0 = xr(-357.5, 4.3), r1 = xr(-347.5, 4.3); panel(r0, r1, 'bars', 1.2, 1.5, { c: 0xc8483a }); blockWall(xr(-372, 4.3), r0, 1.0, 0xbfe0d0);
  }

  /* =====================================================================
     JUNCTION, NORTH-EAST: blue shophouses with the grocery and the coin laundry under green awnings
     ===================================================================== */
  {
    const l = F(-291.75, -866.5, FS), BLUE = 0xa6cbee, CRM = 0xe9e0c6, GA = 0x419a6c; // local +x = east, +z = south (the road)
    K.wall(M.plaster, 15.5, 3.1, 10.5, 0, 0, -5.25, { P: l.Pm, c: BLUE }); K.box(M.plaster, 15.5, 3.0, 10.5, 0, 3.1, -5.25, { P: l.Pm, c: BLUE, r: 0.06 }); col(-291.75, -871.75, 15.5, 10.5, 0);
    B.row(l.Pm, 15.5, 0, 3.1, ['glass', 'glass', 'glassLit', 'glass', 'door', 'glass'], 3.0, { trim: 0x6a4a3a, hood: true });
    K.box(M.paint, 15.62, 0.3, 10.62, 0, 5.82, -5.25, { P: l.Pm, c: 0x3a9a94 });
    B.gable(M4(0, 6.1, -5.25, 0, l.Pm), 15.5, 10.5, 2.5, 0.6, M.tile, 0xffd4cc, M.plaster, BLUE, { fascia: 0xf0eee6 });
    for (const lx of [-3.6, 4.1]) { K.box(M.plaster, 2.0, 1.2, 2.4, lx, 6.75, -2.3, { P: l.Pm, c: CRM }); B.gable(M4(lx, 7.95, -2.3, PI / 2, l.Pm), 2.9, 2.0, 0.75, 0.3, M.tile, 0xffd4cc, M.plaster, CRM, { barge: 0xf4f2ec }); K.quad(M.paint, 1.1, 0.6, lx, 7.5, -1.08, { P: l.Pm, c: 0x4a5a60 }); }
    for (const y of [3.0, 5.4]) K.box(M.paint, 0.05, 0.28, 10.5, -7.77, y, -5.25, { P: l.Pm, c: 0xa9b6c2 }); for (const lz of [-0.2, -5.25, -10.3]) K.box(M.paint, 0.06, 6.1, 0.3, -7.77, 0, lz, { P: l.Pm, c: 0xa9b6c2 });
    // balcony over the east units: white rail on navy balusters
    K.box(M.conc, 10.4, 0.14, 1.3, 2.55, 3.05, 0.65, { P: l.Pm, c: 0xc9d8ea }); tile('balus', l, -2.65, 7.75, 0.9, 3.64, 1.27, 1.75);
    // front lean-to: two cream weatherboard gables with green roofs (grocery | laundry)
    const D = 3.0, bays = [-5.17, -0.02];
    for (const cx of bays) {
      B.gable(M4(cx, 2.9, D / 2, PI / 2, l.Pm), D, 5.15, 1.25, 0.35, M.corr, 0x4aa87c, M.plaster, CRM, { barge: 0xf4f2ec, bargeW: 0.24 });
      tq('boards', 5.15, 0.5, cx, 2.66, D + 0.02, { P: l.Pm, c: CRM }); tq('boards', 3.4, 0.7, cx, 3.25, D + 0.03, { P: l.Pm, c: CRM });
      for (const e of [-2.5, 2.5]) K.box(M.paint, 0.12, 2.9, 0.12, cx + e, 0, D - 0.06, { P: l.Pm, c: 0xdcdad2 });
      // green canvas awning on poles with a scalloped valance
      K.quad(M.fabric, 5.05, 2.75, cx, 2.38, D + 1.3, { P: l.Pm, rx: -PI / 2 + 0.27, c: GA }); tq('valance', 5.05, 0.34, cx, 1.86, D + 2.62, { P: l.Pm });
      K.nc(() => { for (const e of [-2.45, 2.45]) K.cyl(M.metal, 0.022, 0.022, 2.05, cx + e, 0, D + 2.6, { P: l.Pm, n: 5, c: 0xb8bcc0 }); K.box(M.metal, 5.0, 0.03, 0.03, cx, 2.0, D + 2.6, { P: l.Pm, c: 0xb8bcc0 }); });
    }
    K.box(M.plaster, 0.14, 2.9, D, -2.6, 0, D / 2, { P: l.Pm, c: CRM }); K.box(M.plaster, 0.14, 2.9, D, -7.68, 0, D / 2, { P: l.Pm, c: CRM });
    poly(M.conc, [XZ(-299.9, -866.4), XZ(-284, -866.4), XZ(-284, xr(-284, -3.27).z), XZ(-292, xr(-292, -3.27).z), XZ(-299.9, xr(-299.9, -3.27).z)], 0.085, 0xcbc6ba);
    // grocery (west bay): shelves, black banner under the awning edge, promo banner, red cloths, cartons
    tq('shelves', 5, 2.6, bays[0], 1.4, 0.04, { P: l.Pm, lit: true });
    tq('blackBanner', 3.5, 0.88, bays[0] - 0.6, 1.5, D + 2.56, { P: l.Pm }); tq('promo', 2.3, 0.86, bays[0] + 2.3, 1.45, D + 2.3, { P: l.Pm, ry: 0.45 });
    K.nc(() => {
      for (const [lx, lz, c] of [[-6.0, 3.6, 0xd8405a], [-4.6, 3.2, 0xd8405a]]) K.box(M.paint, 1.0, 0.8, 0.8, lx, 0.09, lz, { P: l.Pm, c, r: 0.06 });
      for (const [lx, lz, w] of [[-4.0, 4.6, 1.0], [-3.2, 4.2, 0.8], [-6.6, 4.8, 0.9]]) K.box(M.paint, w, 0.62, 0.62, lx, 0.09, lz, { P: l.Pm, c: 0xc9a878, ry: rnd(-0.3, 0.3) });
      K.box(M.paint, 1.1, 0.75, 0.6, -5.2, 0.09, 5.0, { P: l.Pm, c: 0x2f7a4a, r: 0.04 }); K.cone(M.fabric, 0.3, 0.16, -5.4, 0.9, 3.5, { P: l.Pm, n: 10, c: 0xd8c08a });
      K.quad(M.fabric, 0.6, 2.0, -7.5, 1.2, D + 2.3, { P: l.Pm, ry: 0.5, c: 0xd8405a });
    });
    tq('goods', 2.2, 1.1, -5.4, 2.0, D - 0.1, { P: l.Pm });
    for (const [lx, r] of [[-3.3, 0.4], [-2.4, 0.2]]) { const p = L(l, lx, 5.45); P.scooter(p.x, p.z, FS + PI / 2 + r); }
    // coin laundry (middle bay): top-loaders along the back, patterned floor, stools, blue sign at the east post
    K.quad(M.plaster, 5, 2.9, bays[1], 1.45, 0.03, { P: l.Pm, c: 0xe6e2d6 });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) tq('floorBlue', 2.55, 2.8, bays[1] - 1.28 + i * 2.55, 0.09, 1.4 + j * 2.8, { P: l.Pm, rx: -PI / 2, c: 0xc4c8d0 });
    for (let i = 0; i < 5; i++) { const lx = bays[1] - 2.0 + i * 0.74; K.box(M.paint, 0.64, 0.98, 0.64, lx, 0.09, 0.42, { P: l.Pm, c: 0xdcdcd8, r: 0.04 }); tq('washer', 0.6, 0.94, lx, 0.58, 0.76, { P: l.Pm }); K.box(M.paint, 0.6, 0.03, 0.5, lx, 1.07, 0.42, { P: l.Pm, c: 0x8c9094 }); }
    { const lx = bays[1] + 2.15; K.box(M.paint, 0.64, 0.98, 0.64, lx, 0.09, 4.5, { P: l.Pm, c: 0xdcdcd8, r: 0.04 }); tq('washer', 0.6, 0.94, 0, 0.58, 0, { P: M4(lx - 0.33, 0, 4.5, -PI / 2, l.Pm) }); }
    K.nc(() => { for (const [lx, lz, c] of [[-0.6, 2.6, 0x4aa894], [0.5, 3.4, 0xe8742a], [1.2, 2.2, 0x4aa894], [-1.6, 3.9, 0xd8405a]]) { K.cyl(M.paint, 0.16, 0.19, 0.44, lx, 0.09, lz, { P: l.Pm, n: 7, c }); } K.box(M.teak, 0.9, 0.7, 0.6, 0.6, 0.09, 2.6, { P: l.Pm, c: 0x6a4a34 }); K.box(M.paint, 0.4, 0.5, 0.4, 2.1, 0.09, 3.6, { P: l.Pm, c: 0xd8405a }); });
    { const p = L(l, 2.55, 5.55); const sp = F(p.x, p.z, -0.55); for (const e of [-0.6, 0.6]) signPost(L(sp, e, 0).x, L(sp, e, 0).z, 1.75); tq('laundrySign', 1.6, 0.8, 0, 1.4, 0.03, { P: sp.Pm, lit: true }); K.box(M.paint, 1.66, 0.86, 0.03, 0, 0.97, 0, { P: sp.Pm, c: 0x1c3f9a }); }
    spot(-292, -862.5, 2.6, 0xf2f6ff, 22, 14); spot(-297, -862.5, 2.6, 0xffe2b8, 16, 12);
    // east unit: rusty corrugated awning with a green valance, hedge, dark steel gate and fence, red letter box
    B.awning(M4(5.15, 2.95, 0, 0, l.Pm), 5.2, 2.7, 0.5, M.corr, 0xb48c6a, { brackets: false }); tq('valance', 5.2, 0.3, 5.15, 2.3, 2.7, { P: l.Pm, c: 0xd0ffd8 });
    B.opening(l.Pm, 'door', 3.6, 0, 0, 2, 3.1); B.opening(l.Pm, 'glass', 5.3, 0, 0, 2, 3.1, { trim: 0x6a4a3a }); B.opening(l.Pm, 'glass', 6.8, 0, 0, 2, 3.1, { trim: 0x6a4a3a });
    { const p = L(l, 3.9, 4.6); hedge(p.x, p.z, 2.8, 1.4, 1.45, 0x94b446); col(p.x, p.z, 2.9, 1.5, 0); }
    const e0 = L(l, 5.4, 5.55), e1 = XZ(-279, -861.1), e2 = XZ(-279, -866);
    panel(e0, XZ(-284, e0.z - 0.1), 'bars', 1.75, 1.5, { c: 0x5a5e66 }); panel(XZ(-284, e0.z - 0.1), e1, 'bars', 1.75, 1.6, { c: 0x6a6e76 }); panel(e1, e2, 'bars', 1.75, 1.6, { c: 0x6a6e76 });
    for (const p of [e0, XZ(-284, e0.z - 0.1), e1]) { post(p, 1.9, 0xa9c6e6, 0.26); globe(p, 1.9); }
    K.nc(() => K.box(M.paint, 0.3, 0.42, 0.2, e0.x + 0.5, 1.0, e0.z + 0.14, { c: 0xd8322c, r: 0.03 }));
    // further east: old concrete wall, brown gate, trees and a tin-roofed house behind
    blockWall(XZ(-279, -861.2), XZ(-267.5, -861.6), 2.0, 0x9a968c); panel(XZ(-267.5, -861.6), XZ(-263.6, -861.7), 'bars', 1.9, 1.4, { c: 0x7a4a34 }); blockWall(XZ(-263.6, -861.7), XZ(-250, -862.1), 1.2, 0x8a867c);
    K.setFar(true);
    B.house({ x: -271, z: -872, ry: FS, w: 10, d: 9, fl: 1, c: 0xd8d2c4, roof: { k: 'gable', m: 'corr', c: 0xa06448, h: 1.4, ov: 0.8 }, far: true });
    B.house({ x: -258, z: -872, ry: FS, w: 9, d: 11, fl: 2, c: 0xe8e0d0, roof: { k: 'gable', m: 'corr', c: 0xb4b8bc, h: 1.6 }, far: true });
    for (const [x, z, s] of [[-275.5, -865.5, 1.3], [-269, -866, 1.5], [-262, -866.4, 1.2], [-281.5, -872, 1.1]]) P.tree(x, z, s, { far: true, nocol: true });
    // houses up the north lane behind the shophouses
    B.house({ x: -293, z: -885.5, ry: FW, w: 10, d: 13, fl: 2, c: 0xdce6ee, c2: 0xa84a3c, roof: { k: 'gable', m: 'corr', c: 0x7a8ea4, h: 1.6 }, awn: { m: 'corr', c: 0x3a6ab0, posts: 2, dep: 2.4 }, far: true });
    B.house({ x: -293.5, z: -899, ry: FW, w: 11, d: 12, fl: 2, c: 0xe8dcc8, roof: { k: 'gable', m: 'corr', c: 0xb4b8bc, h: 1.6 }, far: true });
    K.setFar(false);
    panel(XZ(-301.4, -879.6), XZ(-301.6, -892), 'bars', 1.3, 1.6, { base: 0.4, c: 0x8a5a44 });
    // beside the west wall on the north lane: small green lean-to, old blue pickup, wheelie bin
    B.awning(M4(-7.75, 2.6, 1.6, -PI / 2, l.Pm), 3.0, 1.1, 0.35, M.corr, 0x4aa87c, {});
    P.car(-301.0, -870.6, FS, 'pickup', 0x8196b4);
    K.nc(() => { K.box(M.paint, 0.55, 0.95, 0.6, -300.9, 0.05, -865.4, { c: 0x2f7a4a, r: 0.05 }); K.box(M.paint, 0.6, 0.08, 0.66, -300.9, 1.0, -865.4, { c: 0x256a3c }); });
    poly(M.conc, [XZ(-302.2, -861), XZ(-299.7, -861), XZ(-299.7, -880), XZ(-302.2, -880)], 0.045, 0xcbc6ba);
  }

  /* =====================================================================
     JUNCTION, NORTH-WEST: modern white house behind ribbed panels and a timber-slat gate
     ===================================================================== */
  {
    const WHT = 0xf6f5f0;
    const h = B.house({ x: -324.6, z: -870.6, ry: FS, w: 16.5, d: 11.5, fl: 2, gh: 3.3, fh: 3.2, c: WHT, trim: 0xf8f8f4, front: { g: ['glassFront', 'glass', 'door', 'glass'], u: ['glass', 'glassLit', 'glass', 'glass'] }, roof: { k: 'hip', m: 'corr', c: 0x8c9096, h: 2, ov: 0.7 }, hood: true });
    K.box(M.conc, 9, 0.16, 1.7, 3.5, 3.25, 6.6, { P: h.Pm, c: 0xf2f2ee }); K.box(M.paint, 9, 0.95, 0.05, 3.5, 3.4, 7.42, { P: h.Pm, c: 0x62b4ac }); K.box(M.paint, 0.05, 0.95, 1.7, 8, 3.4, 6.6, { P: h.Pm, c: 0x62b4ac });
    K.box(M.plaster, 0.9, 6.3, 0.9, 7.6, 0, 6.3, { P: h.Pm, c: 0xb9a68e, r: 0.03 });
    // flat-roofed carport on the east side, with a white car
    K.box(M.plaster, 7.2, 0.32, 9.5, 11.9, 3.0, 0.4, { P: h.Pm, c: 0xf2f2ee, r: 0.04 }); for (const [lx, lz] of [[15.2, 4.8], [15.2, -4]]) K.box(M.plaster, 0.4, 3.0, 0.4, lx, 0, lz, { P: h.Pm, c: 0xe8e6e0 });
    K.wall(M.plaster, 3.4, 6.2, 5, 10.1, 0, -2, { P: h.Pm, c: 0xe9e7e0 }); col(-314.5, -872.6, 3.4, 5, 0);
    P.car(-311.6, -868.4, FE, 'sedan', 0xf2f2f0);
    poly(M.conc, [XZ(-316.4, -876.4), XZ(-307.5, -876.4), XZ(-307.5, -862.6), XZ(-316.4, -863.2)], 0.03, 0xd9d5cc);
    poly(M.ground, [XZ(-334.5, -864.9), XZ(-316.4, -863.2), XZ(-316.4, -877), XZ(-334.5, -877)], 0.02, 0x9cb070);
    // road fence: white panels with grey ribs under a creeper, then the orange / grey timber-slat sliding gate
    const a0 = xr(-334.6, -3.85), a1 = xr(-314.3, -3.85), a2 = xr(-309.3, -3.7), cn = XZ(-307.35, -862.05);
    blockWall(a0, a1, 1.9, 0xecedee); run(a0, a1, 1.25, (x, z, len, ry) => K.box(M.paint, 0.26, 1.92, 0.12, x, 0, z, { ry, c: 0xb9bdc2 }), false);
    panel(a1, a2, 'slatFence', 1.85, 2.4, { y0: 0.08 }); panel(a2, cn, 'slatFence', 1.85, 2.0, { y0: 0.08 }); panel(cn, XZ(-307.35, -876.4), 'slatFence', 1.85, 2.4, { y0: 0.08 });
    for (const p of [a1, a2, cn, XZ(-307.35, -869.2), XZ(-307.35, -876.4)]) { post(p, 2.05, 0xb4b8be, 0.36); globe(p, 2.05); }
    { const m = xr(-327.5, -4.2); K.nc(() => K.box(M.leaf, 12.5, 1.9, 1.5, m.x, 1.1, m.z, { c: 0x6fa844, r: 0.5, ry: 0.11 })); for (let i = 0; i < 8; i++) P.bush(m.x + rnd(-6, 6), m.z + rnd(-0.2, 0.9), 2.2, 1.6, 'bush', 0x8cc058, rnd(1.3, 2.2)); }
    for (const [x, z, s] of [[-318.6, -863.9, 0.85], [-311.6, -863.6, 0.8], [-321.5, -864.5, 0.7]]) { const p = xr(x, -4.6); P.tree(p.x, p.z, s, { c: 0x7fae48, nocol: true }); K.nc(() => { for (let i = 0; i < 34; i++) K.sph(M.paint, rnd(0.09, 0.16), p.x + rnd(-2.2, 2.2) * s, rnd(2.2, 5.4) * s, p.z + rnd(-1.9, 1.9) * s, { n: 5, m: 4, c: 0xf2cf2e }); }); }
    // corner signs: white arrow board, yellow room board, blue soi plate
    { const p = xr(-313.3, -3.45), sp = F(p.x, p.z, 0.12); signPost(p.x, p.z, 1.9); tq('arrowSign', 1.05, 0.63, 0, 1.55, 0.04, { P: sp.Pm }); }
    { const p = xr(-312, -3.45), sp = F(p.x, p.z, -0.25); signPost(p.x, p.z, 1.9); tq('yellowSign', 0.9, 1.35, 0, 1.2, 0.04, { P: sp.Pm }); }
    { const p = xr(-310.7, -3.5), sp = F(p.x, p.z, 0.5); signPost(p.x, p.z, 2.3); tq('soi', 0.9, 0.34, 0, 2.1, 0.04, { P: sp.Pm }); }
    // pale-green house with red tiles further up the lane, rail fence
    K.setFar(true);
    B.house({ x: -316.5, z: -887.5, ry: FE, w: 13, d: 10, fl: 1, gh: 3.2, c: 0xcfe6d2, roof: { k: 'gable', m: 'tile', c: 0xffd8d0, h: 2.2, ov: 0.8 }, far: true });
    B.house({ x: -330, z: -892, ry: FE, w: 12, d: 12, fl: 2, c: 0xe8dcd0, roof: { k: 'hip', m: 'tile', c: 0xd8a8a0, h: 2 }, far: true });
    B.house({ x: -317, z: -902.5, ry: FE, w: 10, d: 10, fl: 1, c: 0xeee6d6, roof: { k: 'gable', m: 'tile', c: 0xd8a8a0, h: 1.8 }, far: true });
    K.setFar(false);
    run(XZ(-307.35, -876.4), XZ(-307.6, -900), 2.2, (x, z, len, ry) => K.quad(M.cut, len, 1.2, x, 0.65, z, { ry: ry - PI / 2, uv: CUT.rail, c: 0x4a4e56 }));
    P.tree(-309.5, -879.5, 0.9, { c: 0x5a9444, nocol: true });
    // west lane corner: gold spirit house, frangipani, clipped hedge, houses behind
    P.spiritHouse(-350.6, -869.6, PI * 0.9); K.box(M.conc, 1.5, 0.3, 1.5, -350.6, 0, -869.6, { c: 0xd9d4c8 });
    P.tree(-353.2, -872.6, 1.25, { kind: 'frangipani' }); P.tree(-358.5, -885, 1.9, { kind: 'rain', far: true, nocol: true });
    { const p0 = xr(-349, -3.9), p1 = xr(-363, -3.9); run(p0, p1, 100, (x, z, len, ry) => { K.box(M.conc, 0.5, 0.35, len, x, 0, z, { ry, c: 0xcfcabf }); K.nc(() => K.box(M.leaf, 0.9, 0.9, len, x, 0.3, z, { ry, c: 0x6f9a48, r: 0.25 })); }); }
    run(XZ(-342.5, -866.4), XZ(-342.3, -900), 3, (x, z, len, ry) => { K.box(M.conc, 0.18, 0.4, len, x, 0, z, { ry, c: 0xcfcabf }); K.quad(EM, len, 1.1, x, 0.95, z, { ry: ry - PI / 2, uv: U.slatFence, c: 0xc9a890 }); });
    K.setFar(true);
    B.house({ x: -357, z: -882, ry: FE, w: 12, d: 11, fl: 2, c: 0xd8d0c4, c2: 0xa85a40, roof: { k: 'gable', m: 'corr', c: 0x8a5a44, h: 1.8 }, far: true });
    B.house({ x: -337, z: -891, ry: FW, w: 12, d: 8, fl: 1, c: 0xe9e4d8, roof: { k: 'gable', m: 'tile', c: 0xb89088, h: 1.8 }, far: true });
    B.house({ x: -373, z: -879, ry: FS, w: 10, d: 12, fl: 2, c: 0xeae4d6, roof: { k: 'hip', m: 'corr', c: 0x9a9488, h: 1.8 }, far: true });
    for (const [x, z, s] of [[-366, -874, 1.3], [-349, -895, 1.4], [-326, -903, 1.3], [-300, -906, 1.2], [-285, -890, 1.4], [-272, -886, 1.5], [-258, -888, 1.3]]) P.tree(x, z, s, { far: true, nocol: true });
    K.setFar(false);
  }

  /* =====================================================================
     POLES AND CABLES
     ===================================================================== */
  {
    const pl = (x, z, ry, o) => P.pole(x, z, ry, Object.assign({ h: 8.8 }, o));
    const at = (s, off) => HL.at(s, off);
    const se = [sA + 6, sA + 30, sA + 55].map((s) => { const a = at(s, hw + 1.45); return pl(a.x, a.z, a.ry); });
    const bend = pl(-288.3, -800.2, 0.3), w1 = HL.at(hlZ(-827), -(hw + 1.2)), w2 = HL.at(hlZ(-850.8), -(hw + 0.95));
    const lane = [...se, bend, pl(w1.x, w1.z, w1.ry), pl(w2.x, w2.z, w2.ry, { lamp: 1 })];
    const nE = [[-300.4, -861.5], [-283, -861.6], [-258, -862.4]].map(([x, z], i) => pl(x, z, FE, i === 1 ? { lamp: 1 } : {}));
    const nW = [[-308.4, -862.6, 1], [-336, -866.3, 0], [-362, -870.4, 0]].map(([x, z, lm]) => pl(x, z, FE + 0.13, lm ? { lamp: -1 } : {}));
    P.stringLine(lane, { tele: 3 }); P.stringLine([lane[lane.length - 1], nE[0]], { tele: 2 }); P.stringLine(nE, { tele: 4 }); P.stringLine([nE[0], ...nW], { tele: 3 });
    P.drop(nE[0], -297, 5.8, -866.4); P.drop(lane[5], -305, 2.9, -847.8); P.drop(nW[0], -316, 6.2, -865); P.drop(lane[4], -290.2, 3.2, -830);
  }

  return {
    pois: [
      { name: 'Coin laundry', thai: 'เครื่องซักผ้าหยอดเหรียญ', x: -291.8, z: -861.5, r: 6 },
      { name: 'Chokchai corner shop', thai: 'ร้านโชคชัย', x: -324.8, z: -856.2, r: 7 },
      { name: 'Village hall', thai: 'ที่ทำการชุมชน', x: -294, z: -836, r: 8 },
      { name: 'Suan Hom Ville', thai: 'สวนหอมวิลล์', x: -286, z: -784, r: 9 },
    ],
    bounds: { minX: -375, maxX: -246, minZ: -908, maxZ: -734 },
  };
}
