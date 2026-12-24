// The test street: Phakong Road north from Wat Hua Khuang to the petrol station at the
// Mahawong Road junction, the start of Mahawong both ways; Ik & Im's teak house is on the station lot.
// World coordinates match the mockup survey (X east, Z south, metres).
import * as THREE from 'three';
import { makeKit, M4, mulberry, obbHit } from './kit.js';
import { makeMaterials } from './tex.js';
import { makeProps } from './props.js';
import { makeBuildings } from './buildings.js';
import { buildPlaces } from './places.js';
import { addVehicles } from './vehicles.js';
import { addObjects } from './objects.js';
import { SEGMENTS } from './route2/index.js';
import { makeTerrain, heightAt } from './terrain.js';

const PI = Math.PI;

const ALL_ROADS = [];
function makeRoad(name, w, pw, p) {
  const pts = []; let s = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2);
    for (let k = 0; k < n; k++) { const t = k / n; pts.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, s: s + L * t }); }
    s += L;
  }
  const last = p[p.length - 1]; pts.push({ x: last[0], z: last[1], s });
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], l = Math.hypot(b.x - a.x, b.z - a.z);
    pts[i].tx = (b.x - a.x) / l; pts[i].tz = (b.z - a.z) / l;
  }
  const road = {
    name, w, pw, pts, len: s, ctrl: p,
    // point at distance s along the centreline, offset sideways (off > 0 = right of travel)
    at(sv, off = 0) {
      sv = Math.max(0, Math.min(s - 1e-3, sv));
      let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s <= sv) lo = m; else hi = m; }
      const a = pts[lo], b = pts[hi], t = (sv - a.s) / Math.max(1e-6, b.s - a.s);
      let tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
      const nx = -tz, nz = tx;
      return { x: a.x + (b.x - a.x) * t + nx * off, z: a.z + (b.z - a.z) * t + nz * off, tx, tz, nx, nz, ry: Math.atan2(tx, tz), s: sv };
    },
    near(x, z) {
      let best = 0, bd = Infinity; for (let i = 0; i < pts.length; i++) { const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2; if (d < bd) { bd = d; best = i; } }
      const q = pts[best], dx = x - q.x, dz = z - q.z, ds = dx * q.tx + dz * q.tz, off = dx * -q.tz + dz * q.tx;
      const cl = Math.max(0, Math.min(s, q.s + ds)), over = q.s + ds - cl;
      return { s: cl, off, d: Math.hypot(off, over) };
    },
    // half width of the carriageway and pavement width at distance s (roads may taper: see buildStreet)
    hwAt() { return w / 2; },
    pwAt() { return road.noPave ? 0 : pw; },
    // distance from the carriageway edge (negative on the road)
    edge(x, z) { const q = road.near(x, z); return q.d - road.hwAt(q.s); },
  };
  ALL_ROADS.push(road);
  return road;
}

export function buildStreet(ctx) {
  const R = mulberry(20261222), rnd = (a, b) => a + (b - a) * R(), pick = (a) => a[(R() * a.length) | 0];
  const K = makeKit();
  const { M, CUT, FA, SG, DC, PAL, WR } = makeMaterials(ctx); K.grime = WR.wallBase;
  const cols = [], zones = [];
  const col = (x, z, w, d, ry = 0) => { const c = { x, z, hw: w / 2, hd: d / 2, ry }; ctx.colliders.push(c); cols.push(c); return c; };
  const W = { wear: WR, ctx, K, M, CUT, FA, SG, DC, PAL, R, rnd, pick, col, spots: [], zones, zone(x0, z0, x1, z1) { zones.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2, ry: 0 }); } };
  const B = W.B = makeBuildings(W), P = W.P = makeProps(W); W.spill = P.spill; addVehicles(W); addObjects(W);
  // Everything a prop or building helper adds settles on the terrain as one piece, at the helper's own x,z
  // (first two numbers, an {x, z} object, or - for parts built in a frame - the frame's origin).
  for (const [obj, skip] of [[P, ['halo', 'grassLine', 'leafStrip', 'lampBox', 'lampBall', 'lampEll', 'stringLine', 'drop', 'pool', 'spill']], [B, ['roofUV']]]) for (const k of Object.keys(obj)) {
    const f = obj[k]; if (typeof f !== 'function' || skip.includes(k)) continue;
    obj[k] = function (a, b) {
      let an = null;
      if (typeof a === 'number' && typeof b === 'number') an = [a, b];
      else if (a && a.isMatrix4) { if (!K.anchor) an = [a.elements[12], a.elements[14]]; }
      else if (a && typeof a === 'object' && typeof a.x === 'number' && typeof a.z === 'number') an = [a.x, a.z];
      if (!an) return f.apply(this, arguments);
      const o = K.anchor; K.anchor = an; try { return f.apply(this, arguments); } finally { K.anchor = o; }
    };
  }
  W.spill = P.spill;

  /* ---------------- roads ---------------- */
  const PH = makeRoad('phakong', 9, 3.3, [[0.2, -30], [-0.6, -150], [-0.8, -216], [-1.8, -340], [1.2, -365], [4.1, -380], [7.5, -400], [10.8, -420], [12.6, -430], [16.6, -450], [21.2, -465], [26.8, -480], [34, -500], [74, -611], [136, -770], [166, -838]]);
  // north of the junction the line is fitted to the satellite in the test section's own frame (the built street sits 2.8 m east of
  // Google's imagery all the way up, checked at z -200 and -285): the real road swings gently between z -360 and -480 (no kinks).
  // Route 2 roads come from OpenStreetMap: game = OSM + (-3, +7) metres (see ROUTE2.md)
  const MW = makeRoad('mahawong', 8.5, 1.6, [[-457, -724], [-455.5, -708], [-452, -694], [-443, -680], [-430, -660], [-411, -640], [-402.6, -630], [-395.7, -620], [-389.8, -610], [-381, -595], [-358, -535], [-346, -523], [-323, -510], [-230, -460], [-200, -440.5], [-110, -396], [-3, -340], [100, -300], [200, -262], [260, -240]]);
  const RM = makeRoad('ropmueang', 8, 1.6, [[-323, -510], [-372, -450], [-423, -388]]);
  const MT = makeRoad('montien', 5.6, 0.4, [[-283, -488.5], [-286, -476], [-290, -460], [-299.5, -440], [-305.5, -420], [-308.5, -410], [-311, -396]]);
  const HL = makeRoad('hotel-lane', 5.5, 0.9, [[-457, -724], [-373, -742], [-348, -754], [-300, -791.5], [-293.5, -797], [-291, -804], [-299.7, -853.6]]); // seg E: ends at the cross road (cross road + north lane are drawn by route2/segE.js)
  // route 3 lane: from segment E's cross road east past Inlamai to Phakong (OSM)
  const IL = makeRoad('inlamai-lane', 6.5, 0, [[-246, -858], [-238, -858.4], [-225, -858.5], [-215, -857], [-210, -854.3], [-205.5, -849], [-201, -842], [-196, -835], [-191.5, -829.6], [-187, -826.8], [-180, -825], [-170, -823.9], [-160, -823.3], [-140, -821.8], [-120, -820.4], [-100, -818.6], [-91, -817.7], [-75, -815], [-62, -812.7], [-52, -810.9], [-45, -810.1], [-40, -809.9], [-35, -810.2], [-30, -810.9], [-25, -811.9], [-20, -813.1], [-10, -815.2], [0, -816.8], [10.5, -817.8], [21, -818.6], [31, -819.2], [40.5, -819.7], [46, -820.4], [51.3, -821.5], [61, -823.9], [91, -831], [100, -827], [113, -787], [122, -777], [136, -770]]);
  const MP = makeRoad('mahaphrom', 8, 2.2, [[-260, -118], [-140, -128], [-1, -143], [60, -152], [106, -146], [150, -118], [190, -96]]);
  // the crossroads on Mahawong just north of the old city wall, at (-381,-595): its west and east arms are short
  // side-street stubs (their concrete is laid by route2/segC_mw.js). Being roads, they open the kerbs and
  // pavements of Mahawong and break its lines across the junction.
  const sX = MW.near(-358, -535).s;
  const arm = (name, u, sd, w, len) => { const a = MW.at(sX - u, sd * MW.w / 2), b = MW.at(sX - u, sd * (MW.w / 2 + len)); const r = makeRoad(name, w, 0, [[a.x, a.z], [b.x, b.z]]); r.noPave = r.noPaint = true; return r; };
  const CW = arm('mw-cross-west', 63.6, 1, 8, 31.6), CE = arm('mw-cross-east', 69.8, -1, 6.4, 35.6);
  // ...and Mahawong's south mouth is flared on its east side (no raised pavement in front of the corner block), so
  // traffic heading south has a full lane between the traffic island and the buildings
  const flare = (r, sd, s) => r === MW && sd < 0 && s > sX - 66.5 && s < sX - 43;
  // per-road options: noPave = no pavement/kerbs, noPaint = no markings, single = one yellow centre line, conc = concrete surface
  MT.noPave = true; MT.single = true; IL.noPave = true; IL.single = true; HL.noPave = HL.noPaint = HL.conc = true;
  // the traffic-light cross street on Phakong at z -531 (route 3, segment I builds its frontages): straight WNW-ESE, 78 m each way,
  // west arm pale concrete, east arm asphalt. A normal road, so Phakong's kerbs and pavements open for it and it lies flush.
  const XS = (() => { let j = PH.pts[0]; for (const q of PH.pts) if (Math.abs(q.z + 531) < Math.abs(j.z + 531)) j = q; const jx = j.x + (-531 - j.z) * j.tx / j.tz, ux = 0.936, uz = 0.352;
    return makeRoad('phakong-cross', 9, 2.4, [[jx - ux * 78, -531 - uz * 78], [jx, -531], [jx + ux * 78, -531 + uz * 78]]); })();
  XS.dashY = true;
  const ROADS = [PH, MW, MP, RM, MT, HL, IL, CW, CE, XS]; W.roads = { PH, MW, MP, RM, MT, HL, IL, CW, CE, XS }; W.ROADS = ROADS; W.makeRoad = makeRoad;
  const zS = (r, z) => { let b = 0, bd = Infinity; for (const q of r.pts) { const d = Math.abs(q.z - z); if (d < bd) { bd = d; b = q.s; } } return b; };   // distance along r where it passes z
  const xS = (r, x) => { let b = 0, bd = Infinity; for (const q of r.pts) { const d = Math.abs(q.x - x); if (d < bd) { bd = d; b = q.s; } } return b; };
  const ramp = (s, a, b, va, vb) => va + (vb - va) * Math.max(0, Math.min(1, (s - a) / (b - a)));
  /* ---- widths that change along a road ----
     Phakong from the test section up to the Inlamai-lane junction: same 9 m of asphalt (two 3.4 m lanes + shoulders), but the
     pavements are only as wide as each frontage needs (1.4 m at least instead of 3.3 m everywhere), so the shophouse fronts
     stand up to 1.9 m closer to the centre line, as they really do.
     Mahawong north of z -675: a 6 m plain concrete road without pavements or lines, up to the hotel-lane junction.
     Inlamai lane east of the wat bend: 5.4 m. */
  { // How far each frontage could come forward: [z of the centre line going north, metres]. Measured on the built street: the
    // clear width between the old kerb and the first step, post, stall or awning of each plot (0 = its porch already stands at the kerb).
    const PULL = { E: [[-362, 0], [-367, 1.6], [-384, 0], [-405, 1.9], [-459, 1.3], [-463, 0], [-479, 0.1], [-499, 0.7], [-523, 1.9], [-540, 0.6], [-577, 1], [-578, 0], [-588, 1.6], [-615, 1.9], [-649, 1.7], [-664, 1.9], [-731, 1.8], [-739, 1.9], [-772, 0]],
      W: [[-362, 0], [-367, 1.9], [-382, 0], [-417, 1.3], [-437, 1.9], [-509, 1.5], [-510, 0.6], [-527, 1.5], [-529, 1.9], [-539, 1.4], [-555, 1.9], [-595, 0.1], [-614, 0.4], [-615, 1.1], [-616, 1.9], [-772, 0]] };
    const pull = (s, sd) => { const z = PH.at(s).z, t = sd > 0 ? PULL.E : PULL.W; let v = 0; for (const [z0, d] of t) { if (z0 >= z) v = d; else break; } return v; };
    PH.pwAt = (s, sd = 1) => 3.3 - pull(s, sd);
    const a = zS(PH, -362), b = zS(PH, -374), c = zS(PH, -772), d = zS(PH, -782);
    PH.edgeAt = (s) => s < c ? ramp(s, a, b, 4.0, 3.45) : ramp(s, c, d, 3.45, 4.0); }
  { const a = zS(MW, -677), b = zS(MW, -662); MW.hwAt = (s) => ramp(s, a, b, 3.0, 4.25); MW.pwAt = (s) => s < (a + b) / 2 ? 0 : 1.6; MW.noPaintAt = (s) => s < b + 3; MW.concTo = (a + b) / 2; }
  { const a = xS(IL, -196), b = xS(IL, -187); IL.hwAt = (s) => ramp(s, a, b, 3.25, 2.7); }
  XS.jc = XS.at(XS.len / 2); XS.concTo = XS.len / 2 - 4.5;
  // Segments were laid out against the old cross-sections (distance from the centre line). remap(road, s, d) gives the distance
  // that keeps a thing in the same place relative to the kerb, the pavement or the building line now that the widths changed.
  const remapper = (r, oHw, oPw) => (s, d) => {
    const sg = d < 0 ? -1 : 1, a = Math.abs(d), hw = r.hwAt(s), pw = r.pwAt(s, sg); if (Math.abs(hw - oHw) < 1e-3 && Math.abs(pw - oPw) < 1e-3) return d;
    const oAv = 0.14 + oPw, av = pw > 0 ? 0.14 + pw : 0.3, keep = Math.min(0.7, av / 2);
    if (a <= oHw) return sg * a * hw / oHw;
    const e = a - oHw; if (e >= oAv) return sg * (hw + av + e - oAv);
    return sg * (hw + (e <= keep ? e : keep + (e - keep) * (av - keep) / (oAv - keep)));
  };
  PH.re = remapper(PH, 4.5, 3.3); MW.re = remapper(MW, 4.25, 1.6);
  W.pk = (z, off = 0) => { const s = PH.near(-2, z).s; return PH.at(s, PH.re(s, off)); };
  W.mw = (x, off = 0) => { let lo = 0, hi = MW.len; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (MW.at(m).x < x) lo = m; else hi = m; } return MW.at(lo, off); };
  W.mwNear = (x, z, off) => { const q = MW.near(x, z), a = MW.at(q.s, off), sg = Math.sign(off) || 1; a.face = Math.atan2(-sg * a.nx, -sg * a.nz); return a; };
  const sPH = (z) => PH.near(-2, z).s, sMW = (x) => W.mw(x).s;
  const JX = W.pk(-339.6).x, JZ = -339.6; // Phakong x Mahawong

  /* ---------------- terrain ---------------- */
  // The town is flat except for the river terrace the hotel sits on (surveyed in Street View, see
  // nan/survey/hills.md): Mahawong climbs about 2.7 m between z -655 and -697 and reaches +3 m at the hotel-lane
  // junction; the hotel lane, the laundry lanes and the Inlamai lane stay up on the terrace, and the Inlamai lane
  // drops back down its last 80 m to Phakong. Profiles are [distance along the road, height].
  const TOP = 3.0, TER = 2.4;
  const T = W.T = makeTerrain();
  T.profile(MW.ctrl, [[0, TOP], [14, 2.95], [26, 2.85], [34, 2.65], [42, 2.2], [50, 1.6], [58, 0.95], [66, 0.4], [74, 0.1], [82, 0], [MW.len, 0]]);
  T.profile(HL.ctrl, [[0, TOP], [40, 2.85], [115, TER], [HL.len, TER]]);
  { const k = IL.near(91, -831).s - 354.4;   // the descent starts at the bend at (91,-831), wherever the line west of it runs
    T.profile(IL.ctrl, [[0, TER], [352 + k, TER], [368 + k, 2.1], [386 + k, 1.4], [404 + k, 0.65], [420 + k, 0.18], [432 + k, 0], [IL.len, 0]]); }
  T.profile(XS.ctrl, [[0, 0], [XS.len, 0]]);
  for (const pts of [[[-384, -869.5], [-345, -863.5], [-300, -857.5], [-246, -858]], [[-304.5, -860.4], [-305.5, -908]], [[-292, -798.5], [-284.6, -786], [-284.6, -736]], [[-345, -864.6], [-344.6, -908]]]) T.profile(pts, [[0, TER], [1, TER]]); // segment E's lanes
  T.profile(PH.ctrl, [[0, 0], [PH.len, 0]]);                             // Phakong runs along the foot of the terrace
  T.bake(2); K.terrain = T; W.heightAt = ctx.heightAt = heightAt;
  const roadGap = (x, z, skip) => { let m = Infinity; for (const r of ROADS) { if (r === skip) continue; m = Math.min(m, r.edge(x, z)); } return m; };

  function ribbon(mat, road, s0, s1, offA, offB, y, o = {}) {
    // offA / offB: metres right of the centre line, or functions of the distance along the road (tapering strips)
    const step = o.step || 2, pos = [], uv = [], vS = o.v || 12, fA = typeof offA === 'function' ? offA : () => offA, fB = typeof offB === 'function' ? offB : () => offB;
    const sw = fA((s0 + s1) / 2) > fB((s0 + s1) / 2), fLo = sw ? fB : fA, fHi = sw ? fA : fB;
    for (let s = s0; s < s1 - 1e-3; s += step) {
      const e = Math.min(s1, s + step), a = road.at(s), b = road.at(e), la = fLo(a.s), ha = fHi(a.s), lb = fLo(b.s), hb = fHi(b.s);
      if (o.skip) { const m = road.at((s + e) / 2, (la + ha + lb + hb) / 4); if (o.skip(m.x, m.z, (s + e) / 2)) continue; }
      const P4 = [[a, la, sw ? 1 : 0], [a, ha, sw ? 0 : 1], [b, hb, sw ? 0 : 1], [b, lb, sw ? 1 : 0]].map(([q, off, k]) => [q.x + q.nx * off, q.z + q.nz * off, o.metric ? off / o.metric : k, q.s / vS]);
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(P4[i][0], y, P4[i][1]); uv.push(P4[i][2], P4[i][3]); }
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    K.add(g, mat, null, o.c);
  }
  // kerb-cut driveways along Phakong: [side, zSouth, zNorth]
  const DRIVES = [[-1, -306.2, -317.4], [-1, -269.2, -280.3], [-1, -167.6, -175], [1, -181.6, -187.6], [-1, -212.2, -215.6], [-1, -226.6, -229.6], [-1, -241.6, -245.2], [1, -218.6, -221.6]];
  const inDrive = (side, z) => DRIVES.some(([sd, a, b]) => sd === side && z < a && z > b);

  K.flat(M.ground, -900, -1100, 900, 500, -0.05, { mode: 'none' });   // flat base under everything
  { // the same ground again as a grid over the part of town that is not flat, draped on the terrain
    const b = T.bounds, w = b.maxX - b.minX, d = b.maxZ - b.minZ;
    if (w > 0) {
      const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / 8), Math.ceil(d / 8)); g.rotateX(-PI / 2); g.translate((b.minX + b.maxX) / 2, -0.05, (b.minZ + b.maxZ) / 2);
      const sc = M.ground.userData.s || 1, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sc, p.getZ(i) / sc);
      K.add(g, M.ground, null, undefined, null, 'drape', 0.025);
    }
  }
  // rounded junction corners (see corner() below): pavement and kerb stones inside a corner's cut are left out and redrawn on the arc
  const cuts = [], inCut = (x, z) => cuts.some((f) => f(x, z));
  const CORNERS = W.corners = {};
  // corner(name, rA, sA, sdA, rB, sB, sdB, R): the land corner between side sdA of road rA and side sdB of road rB, near
  // distances sA / sB along them, rounded to kerb radius R. Returns the arc so segments can bend fences round it.
  function corner(name, rA, sA, sdA, rB, sB, sdB, R, o = {}) {
    const a = rA.at(sA, sdA * rA.hwAt(sA)), b = rB.at(sB, sdB * rB.hwAt(sB));
    // kerb lines: point + direction; C = where they cross
    const den = a.tx * b.tz - a.tz * b.tx, t = ((b.x - a.x) * b.tz - (b.z - a.z) * b.tx) / den, C = { x: a.x + a.tx * t, z: a.z + a.tz * t };
    // unit directions from C along each kerb, towards the sample points (so the wedge between them is the land corner)
    const un = (q) => { const l = Math.hypot(q.x - C.x, q.z - C.z); return { x: (q.x - C.x) / l, z: (q.z - C.z) / l }; };
    const uA = un(a), uB = un(b), cs = uA.x * uB.x + uA.z * uB.z, half = Math.acos(Math.max(-1, Math.min(1, cs))) / 2, tl = R / Math.tan(half);
    const bx = uA.x + uB.x, bz = uA.z + uB.z, bl = Math.hypot(bx, bz), O = { x: C.x + bx / bl * R / Math.sin(half), z: C.z + bz / bl * R / Math.sin(half) };
    const T1 = { x: C.x + uA.x * tl, z: C.z + uA.z * tl }, T2 = { x: C.x + uB.x * tl, z: C.z + uB.z * tl };
    let a1 = Math.atan2(T1.z - O.z, T1.x - O.x), a2 = Math.atan2(T2.z - O.z, T2.x - O.x); while (a2 - a1 > PI) a2 -= 2 * PI; while (a2 - a1 < -PI) a2 += 2 * PI;
    const pw = o.pw == null ? Math.max(rA.pwAt(sA, sdA), rB.pwAt(sB, sdB)) : o.pw;
    const arc = (rad, n = 12) => { const out = []; for (let i = 0; i <= n; i++) { const an = a1 + (a2 - a1) * i / n; out.push([O.x + Math.cos(an) * rad, O.z + Math.sin(an) * rad]); } return out; };
    // inside the cut = within the corner's tangent kite (plus the pavement behind it)
    const nA = { x: (O.x - T1.x) / R, z: (O.z - T1.z) / R }, nB = { x: (O.x - T2.x) / R, z: (O.z - T2.z) / R };
    cuts.push((x, z) => { const dx = x - C.x, dz = z - C.z, ua = dx * uA.x + dz * uA.z, ub = dx * uB.x + dz * uB.z, da = dx * nA.x + dz * nA.z, db = dx * nB.x + dz * nB.z;
      return (ua > -pw - 1 && ua < tl && da > -0.5 && da < pw + 0.6) || (ub > -pw - 1 && ub < tl && db > -0.5 && db < pw + 0.6); });
    const c = CORNERS[name] = { C, O, R, T1, T2, a1, a2, pw, arc, rw: o.rw, yR: o.yR == null ? 0.004 : o.yR, uA, uB, tl };
    return c;
  }
  function drawCorner(c) {
    const n = Math.max(6, Math.ceil(Math.abs(c.a2 - c.a1) * c.R / 0.9)), kerb = c.arc(c.R, n), back = c.arc(Math.max(0.05, c.R - 0.14 - c.pw), n), front = c.arc(c.R - 0.14, n);
    const tri = (mat, pts, y, col, sc) => { const pos = [], uv = []; for (const [x, z] of pts) { pos.push(x, y, z); uv.push(x / sc, z / sc); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); K.add(g, mat, null, col); };
    const up = (p, q, r3) => ((q[0] - p[0]) * (r3[1] - p[1]) - (q[1] - p[1]) * (r3[0] - p[0])) > 0 ? [p, r3, q] : [p, q, r3];   // wind so the face looks up
    // asphalt over the cut-off tip, pavement ring, kerb stones
    const asph = [], pave = [];
    for (let i = 0; i < n; i++) { asph.push(...up([c.C.x, c.C.z], kerb[i], kerb[i + 1])); pave.push(...up(front[i], back[i], back[i + 1]), ...up(front[i], back[i + 1], front[i + 1])); }
    tri(M.asph, asph, c.yR + 0.001, undefined, 12); tri(M.pave, pave, 0.095, undefined, 3.3);
    for (let i = 0; i < n; i++) {
      const p = kerb[i], q = kerb[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, ry = Math.atan2(q[0] - p[0], q[1] - p[1]);
      const inx = c.O.x - mx, inz = c.O.z - mz, il = Math.hypot(inx, inz);
      K.nc(() => K.box(M.conc, 0.18, 0.15, len + 0.04, mx + inx / il * 0.07, 0, mz + inz / il * 0.07, { ry, c: c.rw ? (i % 2 ? 0xd8362e : 0xf6f3ea) : 0xd6d0c2, r: 0.03 }));
    }
  }
  // Ropmueang x Mahawong: the walled compound's kerb sweeps round on a wide ~17 m radius (the mouth of Ropmueang is flared), the
  // glazed corner pavilion's on ~5 m, both with red/white kerbs, instead of two square corners
  { const sJm = MW.near(-323, -510).s;
    corner('rmWest', MW, sJm - 14, 1, RM, 14, 1, 17.5, { rw: true });
    corner('rmEast', MW, sJm + 14, 1, RM, 14, -1, 5, { rw: true }); }

  for (const r of ROADS) {
    const yR = r === PH ? 0.02 : 0.004, isPH = r === PH, hw = (s) => r.hwAt(s);
    const surf = (mat, s0, s1, c) => ribbon(mat, r, s0, s1, (s) => -hw(s), hw, yR, { v: 12, step: r.hwAt(0) === r.hwAt(r.len) && r.concTo == null ? 4 : 2, c });
    if (r.concTo != null) { surf(M.conc, 0, r.concTo, 0xcfc8ba); surf(M.asph, r.concTo, r.len); } else surf(r.conc ? M.conc : M.asph, 0, r.len, r.conc ? 0xcfc8ba : undefined);
    const skipP = (x, z) => inCut(x, z) || ROADS.some((o) => { if (o === r) return false; const q = o.near(x, z); return q.d < o.hwAt(q.s) + (isPH ? 0.35 : o === PH ? o.pwAt(q.s, q.off) + 0.4 : 0.35); });
    for (const sd of (r.noPave ? [] : [-1, 1])) {
      ribbon(M.pave, r, 0, r.len, (s) => sd * (hw(s) + 0.14), (s) => sd * (hw(s) + 0.14 + Math.max(0.01, r.pwAt(s, sd))), 0.095, { v: 3.3, step: 1, skip: (x, z, s) => r.pwAt(s, sd) <= 0 || skipP(x, z) || flare(r, sd, s) });
      if (r === MW && sd < 0) ribbon(M.asph, r, sX - 66.5, sX - 43, -(r.w / 2 + r.pw + 0.2), -r.w / 2, yR, { v: 12, step: 2, metric: 4 });
      // kerbs: red/white near the junction, plain elsewhere
      let shortTo = -1;
      for (let s = 0; s < r.len; s += 1) {
        const m = r.at(s + 0.5, sd * (hw(s + 0.5) + 0.07)), gone = r.pwAt(s + 0.5, sd) <= 0 || skipP(m.x, m.z) || flare(r, sd, s + 0.5) || (isPH && inDrive(sd, m.z)) || m.x < -470 || m.x > 135 || m.z < -890 || m.z > -118;
        const dj = Math.hypot(m.x - JX, m.z - JZ), painted = dj < 34 || (isPH && m.z > -208 && m.z < -150 && sd < 0) || (r === XS && Math.hypot(m.x - XS.jc.x, m.z - XS.jc.z) < 22) || (isPH && Math.hypot(m.x - XS.jc.x, m.z - XS.jc.z) < 22);
        const longK = m.x < -150 || m.x > 110 || m.z < -420 || m.z > -140 ? 8 : 4;
        let len = 1;
        if (!painted && s >= shortTo) {
          if (s % longK) continue;
          // a long stone only where its whole length is clear; next to a side road fall back to 1 m stones
          let clear = !gone; for (let t = 0.5; clear && t < longK; t += 1) { const q = r.at(s + t, sd * (hw(s + t) + 0.07)); if (r.pwAt(s + t, sd) <= 0 || skipP(q.x, q.z) || flare(r, sd, s + t)) clear = false; }
          if (clear) len = longK; else shortTo = s + longK;
        }
        if (gone) continue;
        const mm = len === 1 ? m : r.at(s + longK / 2, sd * (hw(s + longK / 2) + 0.07));
        { // kerb stone with a rounded road-side nose
          const sh = new THREE.Shape(); [[-0.09, 0], [-0.09, 0.15], [0.03, 0.15], [0.065, 0.135], [0.085, 0.1], [0.09, 0]].forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b));
          const g = new THREE.ExtrudeGeometry(sh, { depth: len + 0.01, bevelEnabled: false }); g.translate(0, 0, -len / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 2, (p.getX(i) + p.getY(i)) / 2);
          K.nc(() => K.add(g, M.conc, M4(mm.x, 0, mm.z, mm.ry + (sd < 0 ? PI : 0)), painted ? ((s | 0) % 2 ? 0xd8362e : 0xf6f3ea) : 0xd6d0c2));
        }
      }
    }
    // paint: yellow centre line, white edge lines (broken at junctions)
    const nearJ = (x, z, s) => (r.noPaintAt && r.noPaintAt(s)) || ROADS.some((o) => o !== r && o.edge(x, z) < 6.5);
    const mk = { metric: 1.6, v: 1.6, step: 2, skip: nearJ };
    if (r.noPaint) continue;
    if (r.single) ribbon(M.mark, r, 0, r.len, -0.06, 0.06, yR + 0.012, { ...mk, c: 0xe8b020 });
    else if (r.dashY) ribbon(M.mark, r, 0, r.len, -0.07, 0.07, yR + 0.012, { ...mk, c: 0xe8b020, skip: (x, z, s) => nearJ(x, z, s) || (s % 8) > 4 });
    else if (r !== MP) { ribbon(M.mark, r, 0, r.len, -0.17, -0.05, yR + 0.012, { ...mk, c: 0xe8b020 }); ribbon(M.mark, r, 0, r.len, 0.05, 0.17, yR + 0.012, { ...mk, c: 0xe8b020 }); }
    else ribbon(M.mark, r, 0, r.len, -0.07, 0.07, yR + 0.012, { ...mk, c: 0xf0ede4, skip: (x, z, s) => nearJ(x, z, s) || (s % 9) > 4 });
    if (!r.single) for (const sd of [-1, 1]) { const e = (s) => (r.edgeAt ? r.edgeAt(s) : hw(s) - 0.5); ribbon(M.mark, r, 0, r.len, (s) => sd * e(s), (s) => sd * (e(s) + 0.14), yR + 0.012, { ...mk, c: 0xf0ede4 }); }
  }
  for (const k in CORNERS) drawCorner(CORNERS[k]);
  // junction paint: stop lines + zebra crossings (traffic keeps left)
  {
    const sJ = PH.near(JX, JZ).s, mJ = MW.near(JX, JZ).s, y = 0.034;
    ribbon(M.mark, PH, sJ - 14.4, sJ - 13.9, -4.1, -0.1, y, { metric: 1.6, v: 1.6, step: 0.5, c: 0xf4f1e8 });
    ribbon(M.mark, PH, sJ + 12.2, sJ + 12.7, 0.1, 4.1, y, { metric: 1.6, v: 1.6, step: 0.5, c: 0xf4f1e8 });
    ribbon(M.mark, MW, mJ - 14.2, mJ - 13.7, -3.9, -0.1, 0.03, { metric: 1.6, v: 1.6, step: 0.5, c: 0xf4f1e8 });
    ribbon(M.mark, MW, mJ + 10.4, mJ + 10.9, 0.1, 3.9, 0.03, { metric: 1.6, v: 1.6, step: 0.5, c: 0xf4f1e8 });
    for (let i = 0; i < 8; i++) { ribbon(M.mark, PH, sJ - 13, sJ - 10, -4.0 + i * 1.06, -4.0 + i * 1.06 + 0.56, y, { metric: 1.6, v: 1.6, step: 1.5, c: 0xf4f1e8 }); ribbon(M.mark, PH, sJ + 8.4, sJ + 11.2, -4.0 + i * 1.06, -4.0 + i * 1.06 + 0.56, y, { metric: 1.6, v: 1.6, step: 1.5, c: 0xf4f1e8 }); }
    for (let i = 0; i < 7; i++) ribbon(M.mark, MW, mJ - 12.8, mJ - 10.2, -3.7 + i * 1.08, -3.7 + i * 1.08 + 0.56, 0.03, { metric: 1.6, v: 1.6, step: 1.3, c: 0xf4f1e8 });
    // zebra in front of the wat gate
    const sW = sPH(-171.3); for (let i = 0; i < 8; i++) ribbon(M.mark, PH, sW - 1.5, sW + 1.5, -4.0 + i * 1.06, -4.0 + i * 1.06 + 0.56, y, { metric: 1.6, v: 1.6, step: 1.5, c: 0xf4f1e8 });
    const a1 = PH.at(sJ - 17, -2.2), a2 = PH.at(sJ + 16, 2.2); K.decal(M.decal, DC.arrow, a1.x, a1.z, 1.3, 3.4, 0, 0.04, 0xf4f1e8); K.decal(M.decal, DC.arrow, a2.x, a2.z, 1.3, 3.4, PI, 0.04, 0xf4f1e8);
  }
  // pavement infill at the four junction corners
  { const sJ = PH.near(JX, JZ).s; for (const sd of [-1, 1]) for (const dir of [-1, 1]) { let k = 4; while (k < 20 && MW.near(PH.at(sJ + dir * k, sd * 6.4).x, PH.at(sJ + dir * k, sd * 6.4).z).d < 5.6) k += 0.25; const c = PH.at(sJ + dir * (k - 0.6), sd * 6.9); const g = new THREE.CircleGeometry(3.6, 14); g.rotateX(-PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.35 + p.getX(i) / 12, p.getZ(i) / 3.3); K.add(g, M.pave, M4(c.x, 0.08, c.z)); } }
  // wear and tear: patches, cracks, manholes, grates, sand, leaves
  {
    for (const r of [PH, MW]) {
      const [s0, s1] = r === PH ? [sPH(-140), sPH(-420)] : [sMW(-68), sMW(110)];
      for (let s = s0 + 4; s < s1; s += rnd(5, 11)) {
        if (R() > WR.roadDecals) continue;
        const k = pick(['patch', 'crack', 'crack', 'patch', 'stain', 'pothole', 'crack', 'manhole', 'crack']), off = rnd(-3.6, 3.6), a = r.at(s, off);
        if (roadGap(a.x, a.z, r) < 1.5 && k === 'patch') continue;
        const sz = k === 'manhole' ? [0.8, 0.8] : k === 'pothole' ? [rnd(0.7, 1.2), rnd(0.6, 1)] : k === 'patch' ? [rnd(1.4, 2.8), rnd(1.6, 4)] : [rnd(1.6, 3.2), rnd(1.6, 3.2)];
        K.decal(M.decal, DC[k], a.x, a.z, sz[0], sz[1], k === 'patch' || k === 'manhole' ? a.ry : R() * 6.28, r === PH ? 0.045 : 0.03);
      }
      for (let s = s0; s < s1; s += 14) for (const sd of [-1, 1]) {
        const a = r.at(s + rnd(-2, 2), sd * (r.w / 2 - 0.32)); if (roadGap(a.x, a.z, r) < 2) continue;
        K.decal(M.decal, DC.grate, a.x, a.z, 0.5, 0.75, a.ry + PI / 2, r === PH ? 0.045 : 0.03);
        if (R() < 0.6) { const b = r.at(s + rnd(3, 9), sd * (r.w / 2 - 0.5)); K.decal(M.decal, DC[R() < 0.5 ? 'sand' : 'leaves'], b.x, b.z, rnd(2, 4), rnd(0.8, 1.4), b.ry + PI / 2, r === PH ? 0.045 : 0.03); }
      }
    }
  }

  /* ---------------- the surveyed places ---------------- */
  buildPlaces(W);

  /* ---------------- junction furniture ---------------- */
  {
    const sJ = PH.near(JX, JZ).s, mJ = MW.near(JX, JZ).s;
    const sw = PH.at(sJ - 14.8, -5.2), ne = PH.at(sJ + 13, 5.2), nw = MW.at(mJ - 14.6, -4.95), se = MW.at(mJ + 11.4, 4.95);
    P.trafficLight(sw.x, sw.z, 0, 2); P.trafficLight(ne.x, ne.z, PI, 2);
    P.trafficLight(nw.x, nw.z, nw.ry + PI, 0); P.trafficLight(se.x, se.z, se.ry, 0);
    const s1 = PH.at(sJ - 6.5, -7.4); P.streetSign('stP', s1.x, s1.z, 0.1);
    const s2 = MW.at(mJ + 13.5, -5.6); P.streetSign('stM', s2.x, s2.z, s2.ry + PI / 2);
    P.pool(JX, JZ, 13, 0xffa860, 0.35);
  }

  /* ---------------- power poles and cable bundles ---------------- */
  {
    const west = [], east = [], mwN = [], mwE = [];
    for (let z = -152, i = 0; z > -500; z -= 31, i++) { const a = W.pk(z - (Math.abs(z + 340) < 12 ? 14 : 0), -5.1); if (roadGap(a.x, a.z, PH) < 0.8) continue; west.push(P.pole(a.x, a.z, a.ry, { lamp: -1, tx: i === 3 || i === 9 })); }
    for (let z = -166, i = 0; z > -330; z -= 34, i++) { const a = W.pk(z, 5.1); east.push(P.pole(a.x, a.z, a.ry, { h: 9, lamp: i % 2 ? 1 : 0 })); }
    for (let x = -68; x < -12; x += 28) { const a = W.mw(x, -4.85); mwN.push(P.pole(a.x, a.z, a.ry, { h: 9, lamp: -1 })); }
    for (let x = 14; x < 130; x += 30) { const a = W.mw(x, 4.85); mwE.push(P.pole(a.x, a.z, a.ry, { h: 9, lamp: 1 })); }
    P.stringLine(west); P.stringLine(east, { tele: 2 }); P.stringLine(mwN, { tele: 3 }); P.stringLine(mwE, { tele: 2 });
    // crossings + service drops
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const near = (list, x, z) => list.reduce((b, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(b.x - x, b.z - z) ? p : b));
    for (const zz of [-200, -262, -312]) { const a = near(west, -8, zz), b = near(east, 8, zz); K.cable(M.wire, V3(a.x, 6.9, a.z), V3(b.x, 6.6, b.z), 0.5, 0.018, 7); K.cable(M.wire, V3(a.x, 5.4, a.z), V3(b.x, 5.2, b.z), 0.7, 0.026, 7); }
    { const a = near(west, -8, -330), b = mwN[mwN.length - 1], c = mwE[0]; K.cable(M.wire, V3(a.x, 7, a.z), V3(b.x, 6.8, b.z), 0.6, 0.02, 7); K.cable(M.wire, V3(a.x, 5.4, a.z), V3(b.x, 5.3, b.z), 0.8, 0.03, 7); K.cable(M.wire, V3(b.x, 6.8, b.z), V3(c.x, 6.8, c.z), 0.7, 0.02, 8); const e = east[east.length - 1]; K.cable(M.wire, V3(e.x, 6.6, e.z), V3(c.x, 6.8, c.z), 0.5, 0.02, 7); }
    for (const [x, y, z] of [[-16, 5.6, -214], [-17, 5.6, -238], [-14.2, 5.4, -252], [-36, 4.6, -292], [-36, 4.6, -306], [-16, 5.2, -209]]) P.drop(near(west, x, z), x, y, z);
    for (const [x, y, z] of [[9.1, 5.6, -304], [9.1, 5.6, -318], [17, 4.6, -220], [23, 5.4, -176]]) P.drop(near(east, x, z), x, y, z);
    if (W.teakShop) { const p = near(mwN, W.teakShop.x, W.teakShop.z); P.drop(p, W.teakShop.x + 2, 5.9, W.teakShop.z - 4); }
  }

  /* ---------------- background fill: rows behind and beyond, scattered houses, trees ---------------- */
  const free = (b, pad = 0.4, roadPad = 1.2) => {
    for (const [dx, dz] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c = Math.cos(b.ry), s = Math.sin(b.ry), lx = dx * b.hw, lz = dz * b.hd, px = b.x + lx * c + lz * s, pz = b.z - lx * s + lz * c;
      for (const r of ROADS) { const q = r.near(px, pz); if (q.d < r.hwAt(q.s) + r.pwAt(q.s, q.off) + roadPad) return false; }
    }
    for (const c of cols) if (Math.abs(c.x - b.x) < 30 && Math.abs(c.z - b.z) < 30 && obbHit(b, c, pad)) return false;
    for (const c of zones) if (obbHit(b, c, pad)) return false;
    return true;
  };
  const nearPlay = (x, z) => ROADS.some((r) => r !== MP && r.near(x, z).d < 26) && x > -470 && x < 110 && z > -890 && z < -140;
  function rowAlong(road, s0, s1, side, o = {}) {
    let s = s0;
    while (s < s1) {
      const w = rnd(o.minW || 5.5, o.maxW || 10), d = rnd(8, 12), setb = road.hwAt(s) + road.pwAt(s, side) + 0.5 + (o.setback || 0) + (R() < 0.3 ? rnd(0.5, 3) : 0);
      const a = road.at(s + w / 2, side * (setb + d / 2)), face = Math.atan2(-side * a.nx, -side * a.nz), box = { x: a.x, z: a.z, hw: w / 2, hd: d / 2, ry: face };
      if (free(box, 0.1, 0.2)) {
        const far = o.far || !nearPlay(a.x, a.z); K.setFar(far);
        B.filler(a.x, a.z, face, w - 0.25, d, { far, kind: o.kind && R() < 0.7 ? o.kind : undefined });
        if (!far) {
          const Pm = M4(a.x, 0, a.z, face), f = (lx, lz) => new THREE.Vector3(lx, 0, lz).applyMatrix4(Pm);
          if (R() < 0.6) { const p = f(rnd(-w / 3, w / 3), d / 2 + 0.9); P.scooter(p.x, p.z, face + rnd(0.2, 0.6)); }
          if (R() < 0.7) { const p0 = f(-w / 2 + 0.5, d / 2 + 0.5), p1 = f(-w / 2 + 2.2, d / 2 + 0.5); P.potRow(p0.x, p0.z, p1.x, p1.z, 1 + (R() * 3 | 0), 1.15); }
        }
        K.setFar(false);
      }
      s += w + (R() < (o.gap == null ? 0.22 : o.gap) ? rnd(2, 7) : 0.05);
    }
  }
  // segments run before the generic fill so their plots stay clear
  /* ---------------- route 2 segments (src/world/route2/) ---------------- */
  W.free = free; W.rowAlong = rowAlong; W.ribbon = ribbon; W.roadGap = roadGap; W.cols = cols;
  const segOut = SEGMENTS.map((seg) => seg(W) || {});

  // roadside rows that close the vistas
  rowAlong(MW, sMW(-68), sMW(-38), -1, {});
  rowAlong(MW, sMW(25), sMW(180), 1, {}); rowAlong(MW, sMW(42), sMW(180), -1, {});
  rowAlong(PH, sPH(-40), sPH(-134), -1, { kind: 'shop', far: true }); rowAlong(PH, sPH(-40), sPH(-134), 1, { kind: 'shop', far: true });
  rowAlong(MP, 60, MP.len - 90, 1, { far: true }); rowAlong(MP, 60, MP.len - 90, -1, { far: true });
  // second rows + scattered houses in the blocks behind
  K.setFar(true);
  for (let gx = -172; gx < 140; gx += 16) for (let gz = -445; gz < -100; gz += 16) {
    const x = gx + rnd(-3, 3), z = gz + rnd(-3, 3), w = rnd(7, 11), d = rnd(7, 10), ry = pick([0, PI / 2, PI, -PI / 2]) + rnd(-0.15, 0.15);
    if (R() < 0.34 || (x < -68 && z < -370)) continue;
    if (free({ x, z, hw: w / 2 + 1.5, hd: d / 2 + 1.5, ry }, 0.5, 2.5)) B.filler(x, z, ry, w, d, { far: true });
  }
  for (let i = 0; i < 620; i++) {
    const x = rnd(-200, 180), z = rnd(-480, -90), s = rnd(1, 1.7);
    if ((x < -68 && z < -370) || !free({ x, z, hw: 1.3, hd: 1.3, ry: 0 }, 0.4, 0.5)) continue;
    const np = nearPlay(x, z), k = R();
    if (k < 0.2) P.palm(x, z, rnd(7, 12), { nocol: !np }); else if (k < 0.32) P.banana(x, z, rnd(1, 1.4)); else P.tree(x, z, s, { far: !np, nocol: !np, kind: R() < 0.25 ? 'rain' : 'mango' });
    zones.push({ x, z, hw: 1.2, hd: 1.2, ry: 0 });
  }
  K.setFar(false);
  // a few parked vehicles along the kerbs
  for (const [r, s, sd, kind] of [[PH, sPH(-196), 1, 'pickup'], [PH, sPH(-236), -1, 'sedan'], [PH, sPH(-258), 1, 'pickup'], [PH, sPH(-292), 1, 'sedan'], [PH, sPH(-372), -1, 'pickup'], [PH, sPH(-388), 1, 'sedan'], [MW, sMW(-72), 1, 'pickup'], [MW, sMW(-44), -1, 'sedan'], [MW, sMW(40), 1, 'pickup'], [MW, sMW(62), -1, 'sedan']]) {
    const a = r.at(s, sd * (r.w / 2 - 1.15)); P.car(a.x, a.z, a.ry + (sd < 0 ? 0 : PI), kind);
  }
  { const a = PH.at(sPH(-276), 3.3); P.songthaew(a.x, a.z, a.ry + PI); }
  for (const [z, sd, n] of [[-200, -1, 3], [-248, 1, 2], [-352, -1, 3], [-380, 1, 2], [-298, 1, 2]]) for (let i = 0; i < n; i++) { const a = W.pk(z - i * 1.0, sd * 4.05); P.scooter(a.x, a.z, (sd < 0 ? PI : 0) + sd * rnd(0.5, 0.8)); }
  K.setFar(true);
  // distant hills ring
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * PI * 2 + rnd(-0.05, 0.05), r = rnd(700, 900), h = rnd(55, 120), w = rnd(150, 240);
    const g = new THREE.SphereGeometry(1, 10, 5, 0, PI * 2, 0, PI / 2), pp = g.attributes.position;
    for (let k = 0; k < pp.count; k++) { const y = pp.getY(k); if (y > 0.05) { const hsh = Math.sin(pp.getX(k) * 91.7 + pp.getZ(k) * 47.3 + y * 13.1 + i) * 43758.5; const f = 0.85 + 0.3 * (hsh - Math.floor(hsh)); pp.setXYZ(k, pp.getX(k) * f, y * (0.8 + 0.4 * (1 - f + 0.15)), pp.getZ(k) * f); } }
    g.scale(w, h, w * rnd(0.6, 1)); g.rotateY(R() * 3); g.computeVertexNormals();
    K.add(g, M.mtn, M4(Math.cos(a) * r * 1.15 - 180, -4, Math.sin(a) * r * 1.15 - 500), pick([0xffffff, 0xe8f0e8, 0xf0f0ff, 0xd8e8e0]));
  }
  M.mtn.vertexColors = true; M.mtn.userData.cast = false;
  K.setFar(false);

  /* ---------------- merge ---------------- */
  const meshes = K.finish(ctx.scene);
  const glow = meshes.find((m) => m.material === M.glow); if (glow) { glow.visible = false; ctx.night.glow(glow, 0.9); }

  /* ---------------- night: four point lights that follow the player between lamp spots ---------------- */
  const lights = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffc080, 0, 30, 1.6); l.position.set(0, -50, 0); ctx.scene.add(l); lights.push({ l, spot: null, k: 0 }); }
  let acc = 1;
  let cullT = 1;
  function update(dt) {
    if ((cullT += dt) > 0.5) { cullT = 0; K.cull(ctx.camera.position.x, ctx.camera.position.z); }
    const n = ctx.env.night || 0; acc += dt;
    if (acc > 0.2) {
      acc = 0; const cx = ctx.camera.position.x, cz = ctx.camera.position.z;
      for (const s of W.spots) s._d = Math.hypot(s.x - cx, s.z - cz) * (s.pri ? 0.7 : 1);
      const best = W.spots.slice().sort((a, b) => a._d - b._d).slice(0, 4);
      for (const L of lights) if (L.spot && !best.includes(L.spot)) L.spot = null;
      for (const s of best) if (!lights.some((L) => L.spot === s)) { const L = lights.find((q) => !q.spot); if (L) { L.spot = s; L.k = 0; L.l.position.set(s.x, s.y + heightAt(s.x, s.z), s.z); L.l.color.set(s.c); L.l.distance = s.d; } }
    }
    for (const L of lights) {
      if (!L.spot) { L.l.intensity = 0; continue; }
      L.k = Math.min(1, L.k + dt * 2.5);
      const f = Math.max(0, Math.min(1, (70 - L.spot._d) / 25));
      L.l.intensity = L.spot.i * n * L.k * f;
    }
  }

  const sp = PH.at(sPH(-166), -2.2);
  return {
    roads: ALL_ROADS,
    spawn: { x: sp.x, z: sp.z, heading: 0 },
    bounds: segOut.reduce((b, o) => o.bounds ? { minX: Math.min(b.minX, o.bounds.minX), maxX: Math.max(b.maxX, o.bounds.maxX), minZ: Math.min(b.minZ, o.bounds.minZ), maxZ: Math.max(b.maxZ, o.bounds.maxZ) } : b, { minX: -130, maxX: 90, minZ: -400, maxZ: -152 }),
    pois: [
      { name: 'Wat Hua Khuang', thai: 'วัดหัวข่วง', x: -14, z: -176, r: 20 },
      { name: 'Phu Payak Café', thai: 'ภูพยัคฆ์ คาเฟ่', x: -13, z: -255, r: 11 },
      { name: 'Petrol station · Phakong Road', thai: 'ปั๊มน้ำมัน · ถนนผากอง', x: -24, z: -299, r: 19 },
      { name: 'Mahawong Road', thai: 'ถนนมหาวงศ์', x: JX, z: JZ, r: 12 },
      { name: 'Ik & Im’s house', thai: 'บ้านอิ๊กกับอิม', x: W.ikim.x, z: W.ikim.z, r: 9 },
    ].concat(...segOut.map((o) => o.pois || [])),
    update(dt) { update(dt); for (const o of segOut) o.update?.(dt); },
  };
}
