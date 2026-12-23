// Segment F: Wat Suan Hom (วัดสวนหอม) — boat shed on the lane, ho trai, bell tower, viharn, chedi, east gate and the lawn in the bend.
import * as THREE from 'three';
import { M4 } from '../kit.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildWat(W, T, H) {
  const { K, M, FA, CUT, B, P, col, rnd, R } = W, { FM, FL, U } = T, IL = W.roads.IL;
  const { frame, L, quad3, panel, post, cellRoof, poly, blockWall, ilS, XZ, sheet } = H;
  const GOLD = 0xd9a640, WH = 0xf4f1e8, MAROON = 0x5e2c30, DARK = 0x4a3e34;

  /* ---------- ground ---------- */
  poly(M.ground, [XZ(-262, -851.6), XZ(-218.2, -853.4), XZ(-217.6, -836.6), XZ(-217.6, -821.5), XZ(-262, -819)], 0.012, 0xcdbf9e);       // sandy compound
  poly(M.ground, [XZ(-230.5, -855.1), XZ(-217.5, -854.3), XZ(-213.5, -852.6), XZ(-218.2, -850.4), XZ(-230.5, -851.4)], 0.02, 0xc9b08a); // dirt under the trees by the lane
  // access road from the bend to the gate, and on into the compound
  const AR = W.makeRoad('seg-f-wat', 4.4, 0, [[-189.6, -827.4], [-200, -829], [-217, -829.4], [-227.6, -829.3]]);
  W.ribbon(M.asph, AR, 0, AR.len - 10.6, -2.2, 2.2, 0.03, { v: 12, step: 3, c: 0xdcdcdc });
  W.ribbon(M.conc, AR, AR.len - 10.6, AR.len, -2.4, 2.4, 0.03, { v: 5, step: 3, c: 0xd8cfba });
  // lawn in the bend + concrete path along its kerb
  const sA = ilS(-215.5), sB = ilS(-190.4), lawn = [];
  for (let s = sA; s <= sB + 0.01; s += (sB - sA) / 12) { const a = IL.at(s, 4.75); lawn.push(XZ(a.x, a.z)); }
  lawn.push(XZ(-192.5, -831.5), XZ(-216.8, -831.9), XZ(-217.4, -850.5));
  poly(M.ground, lawn, 0.035, 0x8fae5a);
  W.ribbon(M.conc, IL, ilS(-218), sB, 3.3, 4.7, 0.03, { v: 5, step: 2, c: 0xcfc8b8 });
  // chained bollards round the lawn
  const bollards = (pts) => { for (let i = 0; i < pts.length; i++) { const p = pts[i]; K.nc(() => { K.cyl(M.metal, 0.05, 0.06, 0.85, p.x, 0, p.z, { n: 6, c: 0xb8bcc0 }); K.sph(M.metal, 0.075, p.x, 0.88, p.z, { n: 6, m: 4, c: 0xc8ccd0 }); }); if (i) { const q = pts[i - 1]; K.quad(FM, Math.hypot(p.x - q.x, p.z - q.z), 0.42, (p.x + q.x) / 2, 0.58, (p.z + q.z) / 2, { ry: Math.atan2(p.x - q.x, p.z - q.z) - PI / 2, uv: U.chain }); } } };
  { const a = []; for (let s = ilS(-214.5); s <= sB - 0.5; s += 2.3) { const q = IL.at(s, 4.95); a.push(XZ(q.x, q.z)); } bollards(a); const b = []; for (let x = -198.18; x >= -214.6; x -= 2.34) b.push(XZ(x, -831.75 - (x + 193.5) * -0.012)); bollards(b); col(-206.3, -831.8, 16.4, 0.3, 0); }   // starts at the lawn's tip (the first two posts and their chain used to stand out in the lane)

  /* ---------- racing-boat shed along the lane ---------- */
  {
    const a = frame(-245.25, -853.2, 0), Ln = 28.5, hw = 1.4;
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const lx = -Ln / 2 + 0.3 + i * (Ln - 0.6) / 8; K.box(M.teak, 0.17, 2.65, 0.17, lx, 0, s * hw, { P: a.Pm, c: 0x8a7a68 }); if (s > 0) K.nc(() => K.box(M.teak, 0.1, 0.14, hw * 2, lx, 2.5, 0, { P: a.Pm, c: 0x6a5a4a })); }
    for (const s of [-1, 1]) K.nc(() => K.box(M.teak, Ln, 0.16, 0.1, 0, 2.55, s * hw, { P: a.Pm, c: 0x6a5a4a }));
    const Pr = M4(0, 2.65, 0, 0, a.Pm); B.gable(Pr, Ln, hw * 2, 1.2, 0.55, M.teak, DARK, null, null, { ridge: 0x5a4c40, fascia: 0x5a4c40 }); cellRoof(Pr, Ln, hw * 2, 1.2, 0.6, 'shingle');
    // taller entrance porch at the east end
    const Pp = M4(Ln / 2 + 1.75, 3.3, 0, PI / 2, a.Pm); B.gable(Pp, 3.9, 3.5, 1.35, 0.5, M.teak, DARK, M.teak, 0x6a5444, { ridge: 0x5a4c40, fascia: 0x5a4c40 }); cellRoof(Pp, 3.9, 3.5, 1.35, 0.55, 'shingle');
    for (const sx of [0.1, 3.4]) for (const s of [-1, 1]) K.box(M.teak, 0.18, 3.3, 0.18, Ln / 2 + sx, 0, s * 1.6, { P: a.Pm, c: 0x8a7a68 });
    // long boat under its blue cover on red cradles
    K.box(M.paint, 23, 0.42, 0.95, -1, 0.72, 0.15, { P: a.Pm, c: 0xd0502a, r: 0.18 }); K.box(M.fabric, 21, 0.1, 1.05, -1, 1.14, 0.15, { P: a.Pm, c: 0x2f62b8 });
    for (const s of [-1, 1]) { K.quad(FM, 23, 0.6, -1, 0.9, 0.15 + s * 0.49, { P: a.Pm, uv: U.boat, ry: s < 0 ? PI : 0 }); K.box(M.paint, 2.6, 0.3, 0.6, -1 + s * 12.4, 0.95, 0.15, { P: a.Pm, c: 0xd0502a, rz: s * 0.3, r: 0.1 }); }
    for (let i = 0; i < 6; i++) K.nc(() => { K.box(M.paint, 0.1, 0.7, 1.5, -11 + i * 4, 0, 0.15, { P: a.Pm, c: 0xb83428 }); });
    panel(XZ(-259.5, -855.0), XZ(-231.3, -855.0), 'railW', 1.0, 2.4, { c: 0xe6e3da });
    K.nc(() => K.box(M.ground, Ln + 1, 0.02, 4.4, 0, 0.012, 0.2, { P: a.Pm, c: 0xb9b0a0 }));
  }
  // brick boundary wall with white posts behind the shed, then round the bell tower to the big trees
  { const p = XZ(-258, -851.55), q = XZ(-231.4, -851.55); blockWall(p, q, 1.5, 0xc07a5c, M.brick); for (let i = 0; i <= 8; i++) post(XZ(p.x + (q.x - p.x) * i / 8, p.z), 1.8, WH, 0.38);
    const p2 = XZ(-224.6, -853.7), q2 = XZ(-219, -853.8); blockWall(p2, q2, 1.5, 0xc07a5c, M.brick); for (let i = 0; i <= 2; i++) post(XZ(p2.x + (q2.x - p2.x) * i / 2, p2.z), i === 2 ? 2.7 : 2.0, WH, i === 2 ? 0.6 : 0.4); }

  /* ---------- open sala with the salmon roof (second boat inside) ---------- */
  {
    const a = frame(-245.25, -847.6, 0), w = 14.5, d = 6.8;
    K.nc(() => K.box(M.conc, w + 0.6, 0.12, d + 0.6, 0, 0, 0, { P: a.Pm, c: 0xd8d2c4 }));
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) K.box(M.plaster, 0.32, 3.3, 0.32, -w / 2 + 0.3 + i * (w - 0.6) / 4, 0, s * (d / 2 - 0.3), { P: a.Pm, c: WH, r: 0.04 });
    K.wall(M.plaster, w, 3.3, 0.18, 0, 0, -d / 2 + 0.1 + d - 0.2, { P: a.Pm, c: 0xf2ecdc, g: 0.2 });
    B.gable(M4(0, 3.3, 0, 0, a.Pm), w, d, 1.9, 0.8, M.corr, 0xe08a66, M.plaster, 0xf2ecdc, { barge: 0xb85a40 });
    K.box(M.teak, 12, 0.4, 0.8, -0.5, 1.0, -1.2, { P: a.Pm, c: 0x9a6238, r: 0.15 }); for (const lx of [-5, 0, 5]) K.nc(() => K.box(M.teak, 0.12, 1.0, 1.3, lx - 0.5, 0, -1.2, { P: a.Pm, c: 0x6a4630 }));
    col(a.x, a.z + d / 2 - 0.1, w, 0.3, 0);
    P.umbrella(-239.3, -851.0, 0x2a4ab8, 1.7);
  }

  /* ---------- ho trai: teak library on white columns, tiered roof ---------- */
  {
    const x = -234.6, z = -848.9, a = frame(x, z, 0);
    for (const sx of [-1.7, 1.7]) for (const sz of [-2.7, 0, 2.7]) K.box(M.plaster, 0.36, 2.5, 0.36, sx, 0, sz, { P: a.Pm, c: WH, r: 0.05 });
    // golden teak (oiled boards, as in Street View): a light honey colour the weathered-teak texture cannot reach, so the
    // boards are painted and the plank joints laid on as thin shadow lines
    const HONEY = 0xc9955a, JOINT = 0x9a6a38, TRIM = 0x9a5f2c, SHINGLE = 0x6e645c;
    const planks = (w, h, d, y0) => K.nc(() => { for (let y = y0 + 0.22; y < y0 + h - 0.05; y += 0.22) K.box(M.paint, w + 0.03, 0.02, d + 0.03, 0, y, 0, { P: a.Pm, c: JOINT }); });
    K.box(M.teak, 4.6, 0.25, 6.8, 0, 2.4, 0, { P: a.Pm, c: 0xc89a5c });
    K.box(M.paint, 4.1, 2.9, 6.3, 0, 2.65, 0, { P: a.Pm, c: HONEY }); planks(4.1, 2.9, 6.3, 2.65);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.nc(() => K.box(M.paint, 0.16, 2.9, 0.16, sx * 2.03, 2.65, sz * 3.13, { P: a.Pm, c: TRIM }));   // corner posts
    for (const s of [-1, 1]) K.quad(M.fac, 0.9, 1.3, s * 1.0, 4.0, -3.17, { P: a.Pm, ry: PI, uv: FA.shutter, c: 0xf0c890 });
    B.hip(M4(0, 5.55, 0, 0, a.Pm), 4.1, 6.3, 1.0, 1.25, M.tile, SHINGLE);
    K.box(M.paint, 2.9, 1.5, 4.4, 0, 6.2, 0, { P: a.Pm, c: HONEY }); planks(2.9, 1.5, 4.4, 6.2);
    { const P1 = M4(0, 7.7, 0, PI / 2, a.Pm), P2 = M4(0, 8.75, 0, PI / 2, a.Pm);
      B.gable(P1, 4.4, 2.9, 1.9, 0.75, M.tile, SHINGLE, M.paint, HONEY, { barge: TRIM, bargeW: 0.26, ovx: 0.5 }); cellRoof(P1, 4.4, 2.9, 1.9, 0.78, 'shingle');
      B.gable(P2, 2.9, 2.2, 1.9, 0.5, M.tile, SHINGLE, M.paint, HONEY, { barge: TRIM, bargeW: 0.24, ovx: 0.45 }); cellRoof(P2, 2.9, 2.2, 1.9, 0.53, 'shingle'); }
    for (const s of [-1, 1]) K.cone(M.paint, 0.07, 0.9, 0, 10.6, s * 1.95, { P: a.Pm, n: 5, rx: s * 0.5, c: 0xa9692f });
    for (const sx of [-1, 1]) for (const sz of [-2.6, 2.6]) K.nc(() => K.box(M.paint, 0.08, 1.2, 0.08, sx * 2.35, 4.5, sz, { P: a.Pm, c: 0xb5622c, rz: -sx * 0.6 }));
    // timber stair on the west side
    for (let i = 0; i < 8; i++) K.nc(() => K.box(M.paint, 1.1, 0.07, 0.3, -2.6 - i * 0.3, 2.3 - i * 0.3, 1.8, { P: a.Pm, c: 0xc8743a }));
    col(x, z, 4.2, 6.4, 0);
  }

  /* ---------- bell and drum tower ---------- */
  {
    const x = -227, z = -849.8, a = frame(x, z, 0), BL = 0x2f4a9a;
    K.wall(M.plaster, 4.8, 1.1, 6.6, 0, 0, 0, { P: a.Pm, c: WH, g: 0.25 });
    for (const [ry, wd, off] of [[0, 4.8, 3.3], [PI, 4.8, 3.3], [PI / 2, 6.6, 2.4], [-PI / 2, 6.6, 2.4]]) { const Pf = M4(0, 0, 0, ry, a.Pm); K.quad(FM, wd, 0.85, 0, 1.55, off - 0.06, { P: Pf, uv: [U.balus[0], U.balus[1], U.balus[0] + (U.balus[2] - U.balus[0]) * 1, U.balus[3]], c: WH }); }
    for (const sx of [-2.3, 2.3]) for (const sz of [-3.2, 0, 3.2]) { K.box(M.plaster, 0.3, 1.0, 0.3, sx, 1.1, sz, { P: a.Pm, c: WH }); K.nc(() => K.cone(M.plaster, 0.18, 0.4, sx, 2.1, sz, { P: a.Pm, n: 6, c: WH })); }
    for (let i = 0; i < 5; i++) K.nc(() => K.box(M.plaster, 1.6, 0.22, 0.32, 0, i * 0.22, 3.5 + (4 - i) * 0.32, { P: a.Pm, c: 0xe8e2d4 }));
    for (const sx of [-1.15, 1.15]) for (const sz of [-1.15, 1.15]) { K.box(M.plaster, 0.42, 3.2, 0.42, sx, 1.1, sz, { P: a.Pm, c: WH, r: 0.05 }); K.box(M.plaster, 0.32, 2.2, 0.32, sx, 4.55, sz, { P: a.Pm, c: WH, r: 0.04 }); K.nc(() => K.quad(FM, 0.9, 0.7, sx * 0.6, 6.35, sz + Math.sign(sz) * 0.18, { P: a.Pm, uv: U.gold })); }
    // drum in its red frame, bell above
    K.box(M.paint, 1.6, 1.5, 0.12, 0, 1.1, 0.7, { P: a.Pm, c: 0xb8322a }); { const g = new THREE.CylinderGeometry(0.62, 0.62, 0.9, 12); g.rotateX(PI / 2); K.add(g, M.paint, M4(0, 2.0, 0, 0, a.Pm), 0xc8a878); }
    K.cyl(M.metal, 0.12, 0.3, 0.45, 0, 5.45, 0, { P: a.Pm, n: 8, c: 0x4a4238 });
    K.box(M.plaster, 3.5, 0.28, 3.5, 0, 4.25, 0, { P: a.Pm, c: WH });
    for (const ry of [0, PI / 2, PI, -PI / 2]) { const Pf = M4(0, 0, 0, ry, a.Pm); K.quad(FM, 3.5, 0.5, 0, 4.0, 1.76, { P: Pf, uv: U.frieze }); K.quad(FM, 3.2, 0.75, 0, 4.92, 1.66, { P: Pf, uv: U.balus, c: WH }); K.quad(FM, 4.1, 0.5, 0, 6.95, 2.06, { P: Pf, uv: U.frieze }); }
    K.box(M.paint, 4.1, 0.5, 4.1, 0, 6.7, 0, { P: a.Pm, c: BL }); K.box(M.gold, 4.3, 0.08, 4.3, 0, 7.2, 0, { P: a.Pm });
    for (const ry of [0, PI / 2]) B.gable(M4(0, 7.28, 0, ry, a.Pm), 3.3, 2.3, 1.9, 0.25, M.tile, BL, M.gold, 0xffffff, { barge: GOLD, bargeW: 0.3, ovx: 0.2, ridge: GOLD });
    K.cone(M.gold, 0.5, 2.6, 0, 8.7, 0, { P: a.Pm, n: 6 });
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) K.cone(M.gold, 0.1, 1.0, sx * 1.95, 9.0, sz * 1.95, { P: a.Pm, n: 5, rz: -sx * 0.5, rx: sz * 0.5 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.cone(M.gold, 0.09, 0.8, sx * 2.05, 7.2, sz * 2.05, { P: a.Pm, n: 5, rz: -sx * 0.45, rx: sz * 0.45 });
    col(x, z, 4.8, 6.6, 0); P.pool(x, z + 4, 5, 0xffc070, 0.5); W.spots.push({ x, y: 5, z: z + 2.5, c: 0xffc880, i: 20, d: 18 });
  }

  /* ---------- viharn (front to the east) ---------- */
  K.setFar(true);
  {
    const a = frame(-239.3, -829.2, 0), w = 18, d = 10, h = 6.2, TR = 0x5e2c30;
    K.wall(M.plaster, w + 2, 1.0, d + 2, 0, 0, 0, { P: a.Pm, c: 0xf0ebe0, g: 0.3 }); K.wall(M.plaster, w, h, d, 0, 1, 0, { P: a.Pm, c: 0xfaf6ec, g: 0.12 });
    K.box(M.gold, w + 0.1, 0.16, d + 0.1, 0, 1.0, 0, { P: a.Pm }); K.box(M.paint, w + 0.12, 0.3, d + 0.12, 0, h + 0.75, 0, { P: a.Pm, c: 0x8a2a1e });
    for (const s of [0, PI]) B.row(M4(0, 0, 0, s, a.Pm), w - 3, d / 2, 1.3, ['watWin', 'watWin', 'watWin', 'watWin', 'watWin'], 4, { ww: 1.1, wh: 2.2, trim: 0xc99a2e });
    B.opening(M4(0, 0, 0, PI / 2, a.Pm), 'watDoor', 0, 1.0, w / 2, 3, 4);
    const tier = (Ln, Wd, Hh, y, xc) => B.gable(M4(xc, y, 0, 0, a.Pm), Ln, Wd, Hh, 0.5, M.tile, TR, M.gold, 0xe8c070, { ovx: 0.3, barge: GOLD, bargeW: 0.32, ridge: 0xf0ece0 });
    tier(8.5, d + 1.6, 4.9, h + 1.9, 0); tier(5.2, d + 1.2, 4.3, h + 1.2, 6.6); tier(5.2, d + 1.2, 4.3, h + 1.2, -6.6);
    for (const s of [-1, 1]) { sheet(a.Pm, w + 1, 2.6, 0, h + 0.6, s * (d / 2 + 0.9), TR, s * 0.42, 0, M.tile); K.cone(M.gold, 0.12, 1.4, s * 4.6, h + 6.9, 0, { P: a.Pm, n: 5, rz: -s * 0.6 }); K.cone(M.gold, 0.11, 1.2, s * 9.5, h + 5.6, 0, { P: a.Pm, n: 5, rz: -s * 0.6 }); }
    for (const sz of [-3.4, -1.2, 1.2, 3.4]) K.box(M.plaster, 0.45, h - 0.6, 0.45, w / 2 + 1.4, 1, sz, { P: a.Pm, c: WH, r: 0.06 });
    sheet(a.Pm, 3.2, d + 0.6, w / 2 + 1.2, h + 0.3, 0, TR, 0, -0.3, M.tile);
    for (let i = 0; i < 4; i++) K.box(M.conc, 0.4, 0.25, 4.2, w / 2 + 3.6 - i * 0.4, i * 0.25, 0, { P: a.Pm, c: 0xe8e2d4 });
    col(a.x, a.z, w + 2, d + 2, 0);
  }
  /* ---------- white chedi ---------- */
  {
    const x = -256.6, z = -828.8;
    K.wall(M.plaster, 10.6, 1.3, 10.6, x, 0, z, { c: 0xf2ede2, g: 0.3 });
    [[8.2, 1.2], [6.6, 1.1], [5.2, 1.1]].reduce((y, [s, hh]) => { K.box(M.plaster, s, hh, s, x, y, z, { c: WH, r: 0.1 }); return y + hh; }, 1.3);
    K.cyl(M.plaster, 2.0, 2.4, 1.5, x, 4.7, z, { n: 8, c: WH }); K.sph(M.plaster, 1.9, x, 6.2, z, { n: 12, m: 7, half: true, sc: [1, 1.35, 1], c: WH });
    K.box(M.plaster, 1.1, 0.7, 1.1, x, 8.6, z, { c: WH }); K.cone(M.gold, 0.55, 4.6, x, 9.3, z, { n: 8 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.cone(M.plaster, 0.5, 2.2, x + sx * 4.4, 1.3, z + sz * 4.4, { n: 6, c: WH }); K.cone(M.gold, 0.12, 0.8, x + sx * 4.4, 3.4, z + sz * 4.4, { n: 5 }); }
    col(x, z, 10.6, 10.6, 0);
  }
  // school / kuti roofs to the south (seen through the gate)
  B.house({ x: -247, z: -803.5, ry: PI, w: 29, d: 8, fl: 1, gh: 3.6, c: 0xefe8d6, roof: { k: 'gable', m: 'corr', c: 0x5fae98, h: 2.2, ov: 0.9 }, far: true });
  B.house({ x: -227.4, z: -799, ry: -PI / 2, w: 9, d: 10, fl: 1, gh: 3.4, c: 0xefe8d6, roof: { k: 'gable', m: 'corr', c: 0x8a96a8, h: 1.8, ov: 0.8 }, far: true });
  for (const [x, z, s] of [[-257, -841.5, 1.0], [-250.5, -841, 1.1], [-244, -841.3, 1.0], [-237.5, -841, 1.1], [-231.5, -841.5, 1.0], [-222, -815, 1.4], [-258, -812, 1.3], [-236, -812.5, 1.2]]) P.tree(x, z, s, { far: true, nocol: true, n: 4 });
  K.setFar(false);

  /* ---------- east gate, name board, low walls ---------- */
  {
    const a = frame(-217.4, -829.4, PI / 2);
    for (const s of [-1, 1]) {
      K.box(M.plaster, 1.45, 4.5, 1.45, s * 2.95, 0, 0, { P: a.Pm, c: WH, r: 0.06 }); K.box(M.paint, 1.7, 0.6, 1.7, s * 2.95, 0, 0, { P: a.Pm, c: 0xb8862a, r: 0.08 });
      for (const f of [0, PI]) K.quad(FM, 1.3, 3.6, s * 2.95, 2.5, 0.74, { P: M4(0, 0, 0, f, a.Pm), uv: U.gold }); K.quad(FM, 1.3, 3.6, s * 3.69, 2.5, 0, { P: a.Pm, ry: s * PI / 2, uv: U.gold });
      { const p = L(a, s * 2.95, 0); col(p.x, p.z, 1.6, 1.6, 0); }
      // naga finials + roof edges of the pointed pediment
      K.box(M.tile, 5.8, 0.22, 1.3, s * 1.95, 6.9, 0, { P: a.Pm, rz: -s * PI / 4, c: 0x8a6a48 });
      K.cone(M.gold, 0.2, 1.5, s * 4.2, 4.9, 0, { P: a.Pm, n: 5, rz: -s * 0.75 });
    }
    K.box(M.gold, 8.6, 0.5, 1.9, 0, 4.5, 0, { P: a.Pm });
    for (const f of [0.55, -0.55]) { const A = L(a, -3.9, f, 5.0), Bq = L(a, 3.9, f, 5.0), C = L(a, 0, f, 8.9); quad3(FM, [U.gold[0], U.gold[1], U.gold[2], U.gold[3]], A, Bq, C, C, 0xffffff); }
    K.box(M.paint, 6.2, 3.2, 0.9, 0, 5.0, 0, { P: a.Pm, c: 0x9a6a20, r: 0.1 }); K.cone(M.gold, 0.22, 1.6, 0, 8.7, 0, { P: a.Pm, n: 6 });
    // low cream walls either side
    blockWall(XZ(-217.6, -833.2), XZ(-218.3, -850.2), 1.2, 0xe8dfc8); blockWall(XZ(-217.6, -825.6), XZ(-217.6, -819), 1.2, 0xe8dfc8);
    // guardian lions on pedestals
    for (const s of [-1, 1]) { const p = L(a, s * 4.3, 1.6); K.box(M.plaster, 0.9, 0.7, 1.2, p.x, 0, p.z, { c: WH }); K.box(M.plaster, 0.55, 0.7, 0.9, p.x, 0.7, p.z, { c: WH, r: 0.2 }); K.sph(M.plaster, 0.34, p.x + 0.38, 1.5, p.z, { n: 8, m: 6, c: WH }); }
    P.pool(-214, -829.4, 6, 0xffc070, 0.5); W.spots.push({ x: -214.5, y: 4, z: -829.4, c: 0xffc880, i: 22, d: 20 });
  }
  { // name board under three little roofs, on the lawn corner
    const a = frame(-213.3, -834.4, 1.05);
    for (const s of [-1, 1]) K.box(M.plaster, 0.26, 3.3, 0.26, s * 1.3, 0, 0, { P: a.Pm, c: WH, r: 0.04 });
    for (const f of [0, PI]) { const Pf = M4(0, 0, 0, f, a.Pm); K.quad(FL, 2.3, 0.86, 0, 2.55, 0.07, { P: Pf, uv: U.watSign }); K.quad(FM, 2.2, 0.8, 0, 1.6, 0.06, { P: Pf, uv: U.watSub }); }
    K.box(M.paint, 2.4, 1.9, 0.1, 0, 1.15, 0, { P: a.Pm, c: 0x7a2018 });
    [[3.3, 3.3], [2.3, 3.95], [1.4, 4.5]].forEach(([s, y]) => { B.hip(M4(0, y, 0, 0, a.Pm), s * 0.8, s * 0.5, 0.45, 0.25, M.tile, 0x8f8a84); K.box(M.paint, s * 0.5, 0.3, s * 0.3, 0, y - 0.3, 0, { P: a.Pm, c: 0xd8a890 }); });
    K.cone(M.gold, 0.07, 0.5, 0, 4.95, 0, { P: a.Pm, n: 5 }); col(a.x, a.z, 2.8, 0.4, a.face);
  }

  /* ---------- lawn furniture: zebu statues, well, trees, tyre stall, market tables ---------- */
  for (const [x, z, ry] of [[-212.6, -838.4, 0.5], [-210.5, -839.4, 0.2]]) {
    const Pm = M4(x, 0, z, ry), G = 0x9a9a98;
    K.box(M.plaster, 0.55, 0.62, 1.5, 0, 0.72, 0, { P: Pm, c: G, r: 0.2 }); K.sph(M.plaster, 0.26, 0, 1.42, 0.45, { P: Pm, n: 7, m: 5, c: G }); K.box(M.plaster, 0.3, 0.5, 0.5, 0, 1.2, 0.95, { P: Pm, c: G, r: 0.12, rx: 0.5 });
    for (const sx of [-0.18, 0.18]) for (const sz of [-0.55, 0.55]) K.box(M.plaster, 0.13, 0.74, 0.13, sx, 0, sz, { P: Pm, c: 0x3a3a3c }); for (const s of [-1, 1]) K.cone(M.plaster, 0.04, 0.3, s * 0.13, 1.62, 1.1, { P: Pm, n: 4, rz: -s * 0.5, c: 0xe8e4d8 });
    col(x, z, 0.7, 1.6, ry);
  }
  { const x = -209.8, z = -844.4; K.cyl(M.brick, 0.95, 1.0, 0.75, x, 0, z, { n: 12, open: true, c: 0xb8846a }); K.cyl(M.paint, 0.86, 0.86, 0.5, x, 0.02, z, { n: 12, c: 0x2a2620 }); col(x, z, 1.9, 1.9, 0); }
  P.tree(-214.4, -840.8, 1.75, { kind: 'rain', c: 0x4f8a3e }); P.tree(-221.6, -844.6, 1.4, { c: 0x5c8540 }); P.tree(-222.3, -838.5, 1.2, { c: 0x557c3c, nocol: true });
  P.palm(-221.6, -851.2, 6.2); P.palm(-215.6, -850.6, 5.4); P.palm(-218.6, -848.4, 4.2, { nocol: true });
  // Norfolk pine by the bend
  { const x = -217.6, z = -853.2; K.cyl(M.bark, 0.1, 0.2, 13, x, 0, z, { n: 6, c: 0x7a6a58 }); for (let i = 0; i < 9; i++) { const y = 3.2 + i * 1.15, r = 1.9 - i * 0.19; K.nc(() => K.cone(M.leaf, r, 1.0, x, y, z, { n: 8, c: i % 2 ? 0x3f6a44 : 0x4a7a4a })); } col(x, z, 0.5, 0.5, 0); }
  P.tyres(-213.4, -850.3, 4); P.tyres(-212.6, -849.6, 3); P.tyres(-214.4, -849.6, 2); P.scooter(-214.6, -851.2, 2.2, 0x1c1c20);
  for (const [x, z, ry, c] of [[-222.6, -854.3, 0.05, 0xc8322a], [-220.2, -853.0, 0.25, 0x8a6a48], [-225.6, -854.0, 0, 0x8a6a48]]) { const Pm = M4(x, 0, z, ry); K.nc(() => { K.box(M.teak, 1.9, 0.07, 1.0, 0, 0.62, 0, { P: Pm, c: 0x9a7a58 }); for (const sx of [-0.85, 0.85]) for (const sz of [-0.4, 0.4]) K.box(M.teak, 0.07, 0.62, 0.07, sx, 0, sz, { P: Pm, c: 0x7a5a40 }); if (c === 0xc8322a) { K.box(M.fabric, 1.0, 0.03, 1.04, -0.45, 0.7, 0, { P: Pm, c }); K.box(M.fabric, 0.9, 0.03, 1.04, 0.5, 0.7, 0, { P: Pm, c: 0x7fb8a8 }); } else for (let i = 0; i < 5; i++) K.sph(M.paint, 0.11, rnd(-0.7, 0.7), 0.75, rnd(-0.3, 0.3), { P: Pm, n: 6, m: 4, c: [0x6fae4a, 0xe8c23a, 0xd8502e][i % 3] }); }); col(x, z, 1.9, 1.0, ry); }
  P.umbrella(-220.4, -852.6, 0xf0c020, 1.5); P.umbrella(-219.2, -851.6, 0x3f9a4a, 1.3); P.scooter(-227.3, -854.5, 1.3, 0x2452a0);
  // sugar palms along the south side of the access road + the two at the bend
  for (const [x, z, hh] of [[-198.8, -826.2, 7.5], [-203.6, -826.0, 8.2], [-208.4, -826.3, 7.2], [-212.8, -826.1, 7.8], [-195.9, -823.6, 7.6], [-191.6, -822.8, 6.6]]) { P.palm(x, z, hh); K.cyl(M.bark, 0.3, 0.36, hh * 0.55, x, 0, z, { n: 7, c: 0x6a5a4c }); }
  P.tyres(-195.2, -823.2, 1);

  W.zone(-262, -857, -216, -818);
  return [{ name: 'Wat Suan Hom', thai: 'วัดสวนหอม', x: -226, z: -842, r: 22 }];
}
