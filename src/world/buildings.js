// Roofs, facades and the generic house / shophouse generator.
import * as THREE from 'three';
import { M4, metricUV } from './kit.js';

const PI = Math.PI;

export function makeBuildings(W) {
  const { K, M, FA, SG, CUT, DC, R, rnd, pick, col } = W;
  const B = {};

  function roofUV(g, mat, vs = 1) {
    const [su, sv] = mat.userData.uv || [mat.userData.s || 1, mat.userData.s || 1];
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / su, vs * p.getZ(i) / sv); return g;
  }
  // gable roof: ridge along local x (length L), span Wd along z, rise H, overhang ov. Origin at wall-top centre.
  B.gable = (Pm, L, Wd, H, ov, mat, c, endMat, endC, o = {}) => {
    const a = Math.atan2(H, Wd / 2), run = Wd / 2 + ov, sl = run / Math.cos(a), ox = o.ovx == null ? ov : o.ovx;
    for (const s of [1, -1]) {
      K.add(roofUV(new THREE.BoxGeometry(L + ox * 2, 0.09, sl), mat, -s), mat, M4(0, H - run * Math.tan(a) / 2, s * run / 2, 0, Pm, s * a), c);
      if (L > 2 && !K.isFar) K.add(new THREE.BoxGeometry(L + ox * 2 + 0.02, 0.17, 0.035), M.paint, M4(0, H - run * Math.tan(a) - 0.06, s * (run + 0.01), 0, Pm), o.fascia == null ? 0x8a8478 : o.fascia);
      if (o.barge != null) for (const e of [1, -1]) K.add(new THREE.BoxGeometry(0.06, o.bargeW || 0.2, sl + 0.05), M.paint, M4(e * (L / 2 + ox), H - run * Math.tan(a) / 2 + 0.02, s * run / 2, 0, Pm, s * a), o.barge);
    }
    if (!K.isFar) K.add(new THREE.BoxGeometry(L + ox * 2 + 0.04, 0.09, 0.24), M.paint, M4(0, H + 0.02, 0, 0, Pm), o.ridge == null ? 0x6a625a : o.ridge);
    if (endMat) for (const e of [1, -1]) {
      const x = e * L / 2, v = e > 0 ? [x, 0, Wd / 2, x, 0, -Wd / 2, x, H, 0] : [x, 0, -Wd / 2, x, 0, Wd / 2, x, H, 0];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const s = endMat.userData.s || 1;
      g.setAttribute('uv', new THREE.Float32BufferAttribute([v[2] / s, 0, v[5] / s, 0, 0, H / s], 2)); g.computeVertexNormals();
      K.add(g, endMat, Pm, endC);
    }
  };
  // hip roof: footprint L (x) by Wd (z)
  B.hip = (Pm, L, Wd, H, ov, mat, c) => {
    const ex = L / 2 + ov, ez = Wd / 2 + ov, ye = -ov * H / (Math.min(L, Wd) / 2), rl = Math.max(0, (L - Wd) / 2), rz = Math.max(0, (Wd - L) / 2);
    const [su, sv] = mat.userData.uv || [1, 1], pos = [], uv = [];
    const A = [-ex, ye, ez], Bp = [ex, ye, ez], C = [ex, ye, -ez], D = [-ex, ye, -ez];
    const R1 = [-rl, H, rz], R2 = [rl, H, rz], R3 = [rl, H, -rz], R4 = [-rl, H, -rz];
    const face = (pts, axis) => { // axis 0: u along x, slope in z; 1: u along z, slope in x
      const base = pts[0];
      for (const p of pts) { pos.push(p[0], p[1], p[2]); const run = axis ? Math.abs(p[0] - base[0]) : Math.abs(p[2] - base[2]); uv.push((axis ? p[2] : p[0]) / su, Math.hypot(run, p[1] - base[1]) / sv); }
    };
    face([A, Bp, R2], 0); face([A, R2, R1], 0); face([C, D, R4], 0); face([C, R4, R3], 0);
    face([Bp, C, R3], 1); if (rz) face([Bp, R3, R2], 1); face([D, A, R1], 1); if (rz) face([D, R1, R4], 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    K.add(g, mat, Pm, c);
    if (rl && !K.isFar) K.add(new THREE.BoxGeometry(rl * 2 + 0.2, 0.09, 0.22), M.paint, M4(0, H + 0.02, 0, 0, Pm), 0x6a625a);
    if (L > 2.5 && !K.isFar) { for (const s of [1, -1]) { K.add(new THREE.BoxGeometry(ex * 2 + 0.04, 0.17, 0.04), M.paint, M4(0, ye - 0.07, s * ez, 0, Pm), 0x8a8478); K.add(new THREE.BoxGeometry(0.04, 0.17, ez * 2), M.paint, M4(s * ex, ye - 0.07, 0, 0, Pm), 0x8a8478); } }
  };
  // lean-to: from the wall line (local z=0) out to +z, dropping
  B.awning = (Pm, w, dep, drop, mat, c, o = {}) => {
    const a = Math.atan2(drop, dep), sl = Math.hypot(dep, drop);
    K.add(roofUV(new THREE.BoxGeometry(w, 0.04, sl), mat, -1), mat, M4(0, -drop / 2, dep / 2, 0, Pm, a), c);
    if (o.posts) for (let i = 0; i <= o.posts; i++) K.box(M.metal, 0.05, o.postH - drop, 0.05, -w / 2 + 0.1 + i * (w - 0.2) / o.posts, -o.postH, dep - 0.1, { P: Pm, c: o.pc || 0x8a8c8e });
    else if (o.brackets !== false) for (const s of [-1, 1]) K.add(new THREE.BoxGeometry(0.04, 0.04, sl), M.metal, M4(s * (w / 2 - 0.15), -drop / 2 - 0.25, dep / 2, 0, Pm, a + 0.3), 0x7a7c7e);
  };

  /* ---------- facade openings ---------- */
  const BIG = { shopOpen: 1, foldGate: 1, roller: 1, glassFront: 1, teakOpen: 1 };
  const LIT = { shopOpen: [0xffe0b0, 0.8], glassFront: [0xe8f0ff, 0.8], teakOpen: [0xffb060, 0.55] };
  // one opening on a face frame Pf (facing +z at distance fd). cx = centre along face, y0 = floor level
  B.opening = (Pf, cell, cx, y0, fd, bw, sh, o = {}) => {
    const trim = o.trim == null ? 0xe8e2d4 : o.trim;
    if (BIG[cell]) {
      const w = Math.min(bw - 0.35, o.maxW || 4.4), h = Math.min(2.75, sh - 0.45);
      K.quad(M.fac, w, h, cx, y0 + 0.04 + h / 2, fd + 0.025, { P: Pf, uv: FA[cell] });
      if (LIT[cell] && W.spill) { const p = new THREE.Vector3(cx, 0, fd + 1.6).applyMatrix4(Pf); W.spill(p.x, p.z, Math.atan2(Pf.elements[8], Pf.elements[10]), w, 2.6, LIT[cell][0], LIT[cell][1]); }
    } else if (cell === 'door' || cell === 'watDoor') {
      const w = cell === 'door' ? 1.0 : 1.9, h = cell === 'door' ? 2.15 : 2.9;
      K.quad(M.fac, w, h, cx, y0 + 0.04 + h / 2, fd + 0.025, { P: Pf, uv: FA[cell] });
      if (!o.nosill) K.box(M.conc, w + 0.3, 0.12, 0.4, cx, y0, fd + 0.2, { P: Pf, c: 0xc8c2b4 });
    } else if (cell === 'ac') {
      K.box(M.paint, 0.82, 0.58, 0.3, cx, y0 + 2.0, fd + 0.17, { P: Pf, c: 0xdedcd4 }); K.quad(M.fac, 0.8, 0.56, cx, y0 + 2.29, fd + 0.33, { P: Pf, uv: FA.ac });
    } else if (cell === 'meter') {
      K.quad(M.fac, 0.75, 0.75, cx, y0 + 1.6, fd + 0.02, { P: Pf, uv: FA.meter, c: o.wc });
    } else if (cell === 'vent') {
      K.quad(M.fac, 1.2, 1.2, cx, y0 + 1.7, fd + 0.02, { P: Pf, uv: FA.vent });
    } else if (cell) {
      const small = cell === 'louvre', w = small ? 0.75 : (o.ww || 1.15), h = small ? 0.6 : (o.wh || 1.35), y = y0 + (small ? 1.75 : 0.95);
      K.quad(M.fac, w, h, cx, y + h / 2, fd + (o.nosill ? 0.03 : 0.065), { P: Pf, uv: FA[cell] });
      if (!o.nosill) { K.box(o.frameMat || M.plaster, w + 0.14, h + 0.14, 0.06, cx, y - 0.07, fd, { P: Pf, c: trim }); if (!small && o.streak !== false && R() < W.wear.wallDecals) K.quad(M.decal, w + 0.2, rnd(0.6, 1.1), cx, y - 0.6, fd + 0.012, { P: Pf, uv: DC[o.rusty ? 'rust' : 'streak'], c: 0xffffff }); }
      if (!small && !o.nosill) { K.box(M.plaster, w + 0.22, 0.07, 0.14, cx, y - 0.07, fd + 0.07, { P: Pf, c: trim }); if (o.hood) K.box(M.plaster, w + 0.3, 0.06, 0.28, cx, y + h + 0.04, fd + 0.14, { P: Pf, c: trim }); }
    }
  };
  B.row = (Pf, fw, fd, y0, items, sh, o = {}) => { const n = items.length, bw = fw / n; items.forEach((it, i) => { if (it) B.opening(Pf, it, -fw / 2 + bw * (i + 0.5), y0, fd, bw, sh, o); }); };
  B.sign = (Pm, id, x, y, z, w, o = {}) => {
    const r = SG[id], h = o.h || w * (r[3] - r[1]) / (r[2] - r[0]);
    if (o.board !== false) K.box(M.paint, w + 0.1, h + 0.1, 0.05, x, y - h / 2 - 0.05, z - 0.03, { P: Pm, ry: o.ry, c: o.bc == null ? 0x3a3a3a : o.bc });
    K.quad(o.lit ? M.signLit : M.sign, w, h, x, y, z + 0.005, { P: Pm, ry: o.ry, uv: r });
    return h;
  };

  /* ---------- generic building ---------- */
  B.house = (o) => {
    const { x, z, ry = 0, w, d, fl = 2 } = o, gh = o.gh || 3.4, fh = o.fh || 3.2, H = gh + (fl - 1) * fh, Pm = M4(x, 0, z, ry);
    const wm = M[o.wall || 'plaster'], wc = o.c == null ? 0xf0e6d6 : o.c, um = M[o.up || o.wall || 'plaster'], uc = o.c2 == null ? wc : o.c2, j = o.jetty || 0;
    const trim = o.trim == null ? 0xece6d8 : o.trim;
    if (o.stilts) { for (let i = 0; i <= 3; i++) for (let k = 0; k <= 2; k++) K.cyl(M.teak, 0.13, 0.15, gh, -w / 2 + 0.3 + i * (w - 0.6) / 3, 0, -d / 2 + 0.3 + k * (d - 0.6) / 2, { n: 7, P: Pm, c: 0x6a4630 }); K.box(M.teak, w, 0.22, d, 0, gh - 0.22, 0, { P: Pm, c: 0x6a4630 }); }
    else if (o.far) K.box(wm, w, gh, d, 0, 0, 0, { P: Pm, c: wc }); else K.wall(wm, w, gh, d, 0, 0, 0, { P: Pm, c: wc });
    if (fl > 1) { K.box(um, w + j * 2, (fl - 1) * fh, d + j * 2, 0, gh, 0, { P: Pm, c: uc, r: o.far ? 0 : 0.07 }); if (o.band !== false && !o.stilts && !o.far) K.box(M.plaster, w + j * 2 + 0.08, 0.12, d + j * 2 + 0.08, 0, gh - 0.06, 0, { P: Pm, c: trim }); }
    const faces = [[0, w, d / 2], [PI / 2, d, w / 2], [PI, w, d / 2], [-PI / 2, d, w / 2]];
    const F = o.front || {}, far = o.far, lit = o.lit == null ? 0.4 : o.lit;
    const upWin = () => (o.upWin || (um === M.teak ? ['shutter', 'shutter', 'shutterOpen'] : ['glass', 'glass', 'glassLit', 'shutter']));
    const pw = () => { const a = upWin(); let c = a[(R() * a.length) | 0]; if (c === 'glass' && R() < lit) c = 'glassLit'; return c; };
    faces.forEach(([fr, fw, fd], fi) => {
      if ((fi === 1 && o.attR) || (fi === 3 && o.attL) || (fi === 2 && o.attB)) return;
      const Pf = M4(0, 0, 0, fr, Pm);
      for (let f = 0; f < fl; f++) {
        const y0 = f ? gh + (f - 1) * fh : 0, sh = f ? fh : gh, jj = f ? j : 0;
        let items;
        if (fi === 0) items = f ? (F.u || null) : (F.g || null);
        if (fi === 0 && f === 0 && o.stilts) continue;
        if (!items) {
          const n = Math.max(1, Math.round(fw / (fi === 0 ? 2.3 : 3.1)));
          items = [];
          for (let i = 0; i < n; i++) {
            if (f === 0 && o.stilts) { items.push(null); continue; }
            if (far && fi !== 0 && R() < 0.72) { items.push(null); continue; }
            if (f === 0) items.push(fi === 0 ? (i === (n >> 1) ? 'door' : pw()) : fi === 2 ? pick(['door', 'louvre', null, 'vent']) : pick([pw(), null, 'louvre', 'meter', pw()]));
            else items.push(fi === 0 ? pw() : pick([pw(), pw(), null, far ? null : 'ac']));
          }
        }
        B.row(Pf, fw, fd + jj, y0, items, sh, { trim, wc: f ? uc : wc, hood: o.hood && !far, nosill: far, streak: (f ? um : wm) === M.plaster });
        if (!far && f === 0 && wm === M.plaster && !o.stilts) { const nD = Math.max(1, Math.round(fw / 4)); for (let i = 0; i < nD; i++) { const k = R() / Math.max(0.05, W.wear.wallDecals * 1.4); if (k < 0.7) K.quad(M.decal, rnd(1.6, 3.2), rnd(0.6, 1.3), rnd(-fw / 2 + 1, fw / 2 - 1), 0.5, fd + 0.012, { P: Pf, uv: DC.damp }); else if (k < 0.78 && fi !== 0) K.quad(M.decal, rnd(0.7, 1.4), rnd(0.5, 1), rnd(-fw / 2 + 1, fw / 2 - 1), rnd(0.6, 2.4), fd + 0.012, { P: Pf, uv: DC.peel }); } }
      }
    });
    // roof
    const rf = o.roof || { k: 'gable' }, rm = M[rf.m || 'corr'], rc = rf.c == null ? 0xb0b4b8 : rf.c, rh = rf.h || (rf.k === 'hip' ? 1.8 : 1.6), ov = rf.ov == null ? 0.5 : rf.ov, Wt = w + j * 2, Dt = d + j * 2;
    if (rf.k === 'gable') B.gable(M4(0, H, 0, 0, Pm), Wt, Dt, rh, ov, rm, rc, um, uc, { barge: rf.barge });
    else if (rf.k === 'gableF') B.gable(M4(0, H, 0, PI / 2, Pm), Dt, Wt, rh, ov, rm, rc, um, uc, { barge: rf.barge });
    else if (rf.k === 'hip') B.hip(M4(0, H, 0, 0, Pm), Wt, Dt, rh, ov + 0.2, rm, rc);
    else if (rf.k === 'mono') { K.add(roofUV(new THREE.BoxGeometry(Wt + ov * 2, 0.06, Math.hypot(Dt + ov * 2, rh)), rm, 1), rm, M4(0, H + rh / 2 + 0.05, 0, 0, Pm, -Math.atan2(rh, Dt + ov * 2)), rc); K.box(um, Wt, rh, 0.14, 0, H, -Dt / 2 + 0.07, { P: Pm, c: uc }); }
    else { // flat with parapet
      const ph = rf.ph || 0.6;
      const pr = far ? 0 : 0.045; K.box(wm, Wt, ph, 0.18, 0, H, Dt / 2 - 0.09, { P: Pm, c: uc, r: pr }); K.box(wm, Wt, ph, 0.18, 0, H, -Dt / 2 + 0.09, { P: Pm, c: uc, r: pr }); K.box(wm, 0.18, ph, Dt - 0.3, Wt / 2 - 0.09, H, 0, { P: Pm, c: uc, r: pr }); K.box(wm, 0.18, ph, Dt - 0.3, -Wt / 2 + 0.09, H, 0, { P: Pm, c: uc, r: pr });
      if (!far) K.box(M.plaster, Wt + 0.12, 0.07, 0.24, 0, H + ph, Dt / 2 - 0.08, { P: Pm, c: trim });
      if (!far && R() < 0.7) { K.cyl(M.metal, 0.5, 0.5, 1.3, rnd(-Wt / 4, Wt / 4), H + 0.35, -Dt / 4, { n: 10, P: Pm, c: 0xc8ccd0 }); K.box(M.metal, 1.1, 0.35, 1.1, 0, H, -Dt / 4, { P: Pm, c: 0x7a7c7e }); }
    }
    if (o.awn) { const a = o.awn, dep = a.dep || 1.7, y = a.y || gh - 0.3; B.awning(M4(0, y, d / 2 + j, 0, Pm), a.w || w, dep, a.drop == null ? 0.4 : a.drop, a.m === 'fabric' ? M.paint : M[a.m || 'corr'], a.c == null ? 0xa8acb0 : a.c, a.posts ? { posts: a.posts, postH: y } : {}); }
    if (o.balc && fl > 1) { K.box(M.conc, w, 0.12, 1.0, 0, gh - 0.02, d / 2 + 0.5, { P: Pm, c: 0xd8d2c4 }); K.quad(M.cut, w, 0.9, 0, gh + 0.55, d / 2 + 0.98, { P: Pm, uv: [CUT.rail[0], CUT.rail[1], CUT.rail[0] + (CUT.rail[2] - CUT.rail[0]) * Math.min(1, w / 4), CUT.rail[3]], c: o.balc === true ? 0xe8e4d8 : o.balc }); }
    if (o.sign) { const s = o.sign; B.sign(Pm, s.id, s.x || 0, s.y || gh - 0.1, d / 2 + j + (s.out || 0.06), s.w || Math.min(w * 0.8, 4), { lit: s.lit }); }
    if (o.collide !== false) col(x, z, w, d, ry);
    return { Pm, H, gh, w, d };
  };

  // random filler house / shophouse facing its local +z
  const PAST = [0xefe6d6, 0xf2e2b8, 0xd9e6d8, 0xf0cdb4, 0xd8dee2, 0xe8d9c4, 0xf4f0e8, 0xe9c9a3, 0xcfe0e6, 0xf0d8a0, 0xe6bfa8, 0xdcd6c6];
  const CORRC = [0xb4b8bc, 0xa06448, 0x7a8ea4, 0x9a9488, 0x8a5a44, 0xb0a898, 0x6e8a70];
  const TILEC = [0xffffff, 0xe8c8b8, 0xb8c0d0, 0xd0a090, 0xc8d0b8];
  B.filler = (x, z, ry, w, d, o = {}) => {
    const k = o.kind || pick(['shop', 'shop', 'conc', 'conc', 'teak', 'bung']);
    const far = o.far, base = { x, z, ry, w, d, far, lit: 0.45 };
    if (k === 'shop') {
      const fl = R() < 0.25 ? 3 : 2, n = Math.max(1, Math.round(w / 4));
      return B.house(Object.assign(base, { fl, c: pick(PAST), front: { g: Array.from({ length: n }, () => pick(['foldGate', 'roller', 'shopOpen', 'foldGate', 'glassFront'])) }, roof: R() < 0.5 ? { k: 'flat' } : { k: 'gable', m: 'corr', c: pick(CORRC), h: 1.3 }, awn: R() < 0.6 ? { m: R() < 0.6 ? 'corr' : 'fabric', c: pick([0xa8acb0, 0x9a5a3e, 0x3a6ab0, 0x2f7a4a, 0xc8402a, 0xb0a898]) } : null, balc: R() < 0.35, sign: !far && R() < 0.6 ? { id: pick(['mart', 'food', 'laundry', 'barber', 'coffee', 'moto', 'ice']), y: 3.95, w: Math.min(w * 0.7, 3.6), lit: R() < 0.5 } : null }, o));
    }
    if (k === 'conc') return B.house(Object.assign(base, { fl: R() < 0.7 ? 2 : 1, c: pick(PAST), hood: true, roof: R() < 0.6 ? { k: 'hip', m: 'tile', c: pick(TILEC), h: 1.9 } : { k: 'gable', m: 'tile', c: pick(TILEC), h: 1.8 }, awn: R() < 0.4 ? { m: 'corr', c: pick(CORRC), w: w * 0.6, dep: 2.4, posts: 1 } : null }, o));
    if (k === 'teak') return B.house(Object.assign(base, { fl: 2, c: pick([0xe8e0d0, 0xd8d0c0, 0xc8b8a0]), up: 'teak', c2: pick([0x8a6040, 0x9a6a48, 0x6a4630, 0xa87a54]), jetty: 0.15, trim: 0x6a4630, roof: { k: R() < 0.5 ? 'gable' : 'gableF', m: 'corr', c: pick(CORRC), h: 1.9, ov: 0.7 }, awn: R() < 0.5 ? { m: 'corr', c: pick(CORRC), dep: 1.6 } : null }, o));
    return B.house(Object.assign(base, { fl: 1, c: pick(PAST), roof: { k: 'gable', m: R() < 0.5 ? 'corr' : 'tile', c: R() < 0.5 ? pick(CORRC) : 0xffffff, h: 1.5, ov: 0.7 } }, o));
  };

  /* ---------- Lanna viharn (long axis local z, front at +z) ---------- */
  B.viharn = (x, z, w, len, h, ry) => {
    const Pm = M4(x, 0, z, ry), TR = 0x1f6e66, TILE = 0xf0d8c0;
    K.wall(M.plaster, w + 1.6, 1.0, len + 2.4, 0, 0, 0, { P: Pm, c: 0xf2ede2, g: 0.3 });
    K.wall(M.plaster, w, h, len, 0, 1, 0, { P: Pm, c: 0xfaf6ec, g: 0.12 });
    K.box(M.gold, w + 0.1, 0.18, len + 0.1, 0, 1.0, 0, { P: Pm }); K.box(M.paint, w + 0.12, 0.3, len + 0.12, 0, h + 0.7, 0, { P: Pm, c: 0x7a1f1a });
    for (const s of [-1, 1]) { const Pf = M4(0, 0, 0, s * PI / 2, Pm); B.row(Pf, len - 3, w / 2, 1.3, ['watWin', 'watWin', 'watWin', 'watWin', 'watWin'], 4, { ww: 1.1, wh: 2.0, trim: 0xc99a2e }); }
    B.opening(M4(0, 0, 0, 0, Pm), 'watDoor', 0, 1.0, len / 2, 3, 4);
    // steps + naga balustrades
    for (let i = 0; i < 4; i++) K.box(M.conc, 3.6, 0.25, 0.4, 0, i * 0.25, len / 2 + 2.9 - i * 0.4, { P: Pm, c: 0xe8e2d4 });
    for (const s of [-1, 1]) {
      const pts = [[0.45, len / 2 + 4.3], [0.8, len / 2 + 3.2], [1.3, len / 2 + 2.2], [1.7, len / 2 + 1.3]].map(([y, zz]) => new THREE.Vector3(s * 2.0, y, zz));
      K.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.24, 7), M.paint, Pm, 0x6f9a3a);
      K.sph(M.paint, 0.36, s * 2.0, 0.85, len / 2 + 4.5, { P: Pm, n: 8, m: 6, sc: [1, 1.2, 1.4], c: 0x6f9a3a }); K.cone(M.gold, 0.26, 1.0, s * 2.0, 1.1, len / 2 + 4.35, { P: Pm, n: 5, rx: -0.3 });
    }
    // three-tier roof (ridge along local z)
    const tier = (L, Wd, Hh, y, zc, ends) => {
      const Pr = M4(0, y, zc, PI / 2, Pm);
      B.gable(Pr, L, Wd, Hh, 0.5, M.tile, TILE, M.paint, 0xc99a2e, { ovx: 0.25, barge: TR, bargeW: 0.3, ridge: TR });
      const a = Math.atan2(Hh, Wd / 2);
      for (const e of ends) { const zz = zc + e * (L / 2 + 0.3); K.cone(M.gold, 0.13, 1.3, 0, y + Hh + 0.1, zz, { P: Pm, n: 5, rx: e * 0.6 }); for (const s of [-1, 1]) K.cone(M.gold, 0.1, 0.8, s * (Wd / 2 + 0.45), y - 0.3, zz, { P: Pm, n: 5, rz: -s * (PI / 2 - a) - s * 0.5 }); }
    };
    tier(len * 0.5, w + 1.6, h * 0.82, h + 1.9, 0, [1, -1]);
    tier(len * 0.27, w + 1.2, h * 0.72, h + 1.2, len * 0.37, [1]); tier(len * 0.27, w + 1.2, h * 0.72, h + 1.2, -len * 0.37, [-1]);
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(len + 0.8, 0.06, 2.6); roofUV(g, M.tile, -1); K.add(g, M.tile, M4(s * (w / 2 + 1.0), h + 0.75, 0, s * PI / 2, Pm, 0.42), TILE); for (let i = 0; i < 6; i++) K.cyl(M.plaster, 0.16, 0.18, h - 0.6, s * (w / 2 + 1.7), 1.0, -len / 2 + 0.8 + i * (len - 1.6) / 5, { P: Pm, n: 8, c: 0xfaf6ec }); }
    col(x, z, w + 1.6, len + 2.4, ry);
  };
  B.roofUV = roofUV;
  return B;
}
