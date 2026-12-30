// James's skeleton: rest pose is the A-pose the body was built in, every bone's rest rotation is identity.
// Poses are written as model-space rotations per bone; analytic IK puts hands and feet on whatever targets they are given.
// Used by the game and, offline, by the cloth simulation, so the clothes are draped over exactly the poses shown.
export function createPoser(THREE, rig) {
  const V3 = THREE.Vector3, Qt = THREE.Quaternion, M4 = THREE.Matrix4, V = (x = 0, y = 0, z = 0) => new V3(x, y, z);
  const N = rig.bones.length, ix = {}, rest = [], tail = [], parent = [];
  rig.bones.forEach((b, i) => { ix[b.name] = i; rest.push(V(...b.pos)); tail.push(V(...b.tail)); parent.push(b.parent); });
  const Q = rest.map(() => new Qt()), P = rest.map((p) => p.clone()), set = new Uint8Array(N);
  const kids = rest.map(() => []); parent.forEach((p, i) => { if (p >= 0) kids[p].push(i); });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const m = new M4(), a = V(), b = V(), c = V(), d = V(), e = V(), q = new Qt(), q2 = new Qt();
  // forward pass: a bone without its own rotation follows its parent
  function pos(i) { const p = parent[i]; if (p >= 0) P[i].copy(rest[i]).sub(rest[p]).applyQuaternion(Q[p]).add(P[p]); return P[i]; }
  const rot = (n, quat) => { const i = ix[n]; pos(i); Q[i].copy(quat); set[i] = 1; };
  const follow = (i) => { const p = parent[i]; if (!set[i]) { pos(i); if (p >= 0) Q[i].copy(Q[p]); } };
  const eul = (x, y, z, o = 'YXZ') => new Qt().setFromEuler(new THREE.Euler(x, y, z, o));
  const mul = (x, y) => x.clone().multiply(y);
  // rotation that carries the frame (dir0, pole0) onto (dir1, pole1)
  const frame = (dir, pole) => { const x = dir.clone().normalize(), y = pole.clone().addScaledVector(x, -pole.dot(x)).normalize(), z = V().crossVectors(x, y); return new Qt().setFromRotationMatrix(new M4().makeBasis(x, y, z)); };
  const align = (d0, p0, d1, p1) => frame(d1, p1).multiply(frame(d0, p0).invert());
  const R = (n) => rest[ix[n]];
  const limb = {}; for (const s of ['L', 'R']) {
    const S = R('upperarm01.' + s), E = R('lowerarm01.' + s), H = R('wrist.' + s), hp = R('upperleg01.' + s), k = R('lowerleg01.' + s), an = R('foot.' + s);
    const u = E.clone().sub(S), f = H.clone().sub(E), ax = V().crossVectors(u, f).normalize();                 // elbow hinge
    const k3 = R('finger3-1.' + s), k2 = R('finger2-1.' + s), k5 = R('finger5-1.' + s), fw = k3.clone().sub(H).normalize(), ac = k5.clone().sub(k2).normalize();
    limb[s] = { l1: u.length(), l2: f.length(), u, f, elbow: V().crossVectors(ax, u).normalize().negate(), g1: k.clone().sub(hp).length(), g2: an.clone().sub(k).length(), th: k.clone().sub(hp), sh: an.clone().sub(k),
      fw, ac, pn: V().crossVectors(fw, ac).multiplyScalar(s === 'L' ? -1 : 1).normalize(), knuck: k3.clone().sub(H) };
  }
  function ik(from, target, l1, l2, pole) {
    d.subVectors(target, from); const dist = clamp(d.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.9995); d.normalize();
    const cA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), sA = Math.sqrt(1 - cA * cA);
    const pl = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); const mid = from.clone().addScaledVector(d, l1 * cA).addScaledVector(pl, l1 * sA), end = from.clone().addScaledVector(d, dist); return { mid, end, pl };
  }
  // hand: wrist target, orientation given as (finger direction, palm normal)
  function arm(s, wrist, pole, handQ) {
    const L = limb[s], S = pos(ix['upperarm01.' + s]).clone(), r = ik(S, wrist, L.l1, L.l2, pole);
    const qu = align(L.u, L.elbow, r.mid.clone().sub(S), r.pl), qf = align(L.f, L.elbow, r.end.clone().sub(r.mid), r.pl);
    rot('upperarm01.' + s, qu); rot('upperarm02.' + s, qu);
    // forearm twist: share the wrist's roll along the forearm
    const ax = r.end.clone().sub(r.mid).normalize(), rel = mul(handQ, qf.clone().invert()), pr = V(rel.x, rel.y, rel.z).dot(ax), tw = new Qt(ax.x * pr, ax.y * pr, ax.z * pr, rel.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
    const part = (k) => new Qt().slerp(tw, k).multiply(qf);
    rot('lowerarm01.' + s, part(0.25)); rot('lowerarm02.' + s, part(0.7)); rot('wrist.' + s, handQ);
  }
  function fingers(s, curl, spread, thumb) { // curl: [j1,j2,j3] or one triple per finger, radians about the knuckle line
    const L = limb[s], hq = Q[ix['wrist.' + s]], sg = s === 'L' ? 1 : -1;
    for (let f = 2; f <= 5; f++) { const cu = Array.isArray(curl[0]) ? curl[f - 2] : curl; let acc = 0;
      const fd = R(`finger${f}-2.${s}`).clone().sub(R(`finger${f}-1.${s}`)).normalize(), ax = V().crossVectors(fd, L.pn).normalize();
      for (let j = 1; j <= 3; j++) { acc += cu[j - 1]; const l = new Qt().setFromAxisAngle(L.pn, sg * spread * (f - 3.4)).multiply(q.setFromAxisAngle(ax, acc)); rot(`finger${f}-${j}.${s}`, mul(hq, l)); } }
    const t0 = R('finger1-1.' + s), td = R('finger1-3.' + s).clone().sub(t0).normalize(); let t = 0;
    for (let j = 1; j <= 3; j++) { t += thumb[j - 1]; const bendAx = V().crossVectors(td, L.ac.clone().multiplyScalar(0.55).add(L.pn)).normalize(); const l = new Qt().setFromAxisAngle(L.fw, sg * thumb[3]).multiply(q.setFromAxisAngle(bendAx, t)); rot(`finger1-${j}.${s}`, mul(hq, l)); }
  }
  function leg(s, ankle, pole, footQ, toe = 0) {
    const L = limb[s], S = pos(ix['upperleg01.' + s]).clone(), r = ik(S, ankle, L.g1, L.g2, pole), fwd = V(0, 0, -1);
    const qt = align(L.th, fwd, r.mid.clone().sub(S), r.pl), qs = align(L.sh, fwd, r.end.clone().sub(r.mid), r.pl);
    const hq = Q[ix['pelvis.' + s]]; rot('upperleg01.' + s, new Qt().slerpQuaternions(hq, qt, 0.86)); // the first segment eases the groin
    // keep the second segment exactly on the solved line
    const i2 = ix['upperleg02.' + s]; pos(i2); const kneeR = R('lowerleg01.' + s); const q02 = align(kneeR.clone().sub(rest[i2]), fwd, r.mid.clone().sub(P[i2]), r.pl); rot('upperleg02.' + s, q02);
    rot('lowerleg01.' + s, qs); const i4 = ix['lowerleg02.' + s]; pos(i4); rot('lowerleg02.' + s, qs); rot('foot.' + s, footQ); rot('toe.' + s, mul(footQ, eul(toe, 0, 0)));
  }
  const torso = (hipPos, qh, sp, neck, head, sh) => { // sp: rotation spread over the spine; neck/head: absolute looks
    P[0].copy(hipPos); Q[0].copy(qh); set[0] = 1; const names = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'], w = [0.12, 0.3, 0.55, 0.82, 1];
    names.forEach((n, i) => rot(n, new Qt().slerpQuaternions(qh, sp, w[i])));
    ['neck01', 'neck02', 'neck03'].forEach((n, i) => rot(n, new Qt().slerpQuaternions(sp, head, neck[i]))); rot('head', head);
    for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1; rot('clavicle.' + s, mul(sp, eul(0, g * sh[0], g * sh[1]))); rot('shoulder01.' + s, mul(sp, eul(0, g * sh[0] * 1.2, g * sh[1] * 1.2))); rot('pelvis.' + s, qh); }
  };
  const handQ = (s, fw, pn) => align(limb[s].fw, limb[s].pn, fw, pn);
  const Z = V(0, 0, -1), SOLE = 0.03; // sole thickness of the boots
  // ---- the two poses. st: {t, breath, look, lean, speed01, foot (0 on the pegs .. 1 left foot down)}
  function stand(st) {
    set.fill(0); const br = st.breath, sw = Math.sin(st.t * 0.37), sw2 = Math.sin(st.t * 0.23 + 1);
    const hip = V(0.014 + sw * 0.005, R('root').y + SOLE - 0.006, R('root').z);
    const qh = eul(0.0, 0.03 + sw * 0.01, 0.028 + sw * 0.006), sp = eul(-0.015 + br * 0.008, 0.02, -0.018 - sw * 0.004), hd = eul(0.015 + sw2 * 0.02 + (st.pitch || 0), (st.look || 0) + sw2 * 0.05, 0.02);
    torso(hip, qh, sp, [0.25, 0.5, 0.75], hd, [0.0, 0.075 + br * 0.006]);
    leg('R', V(0.105, R('foot.R').y + SOLE, 0.012), V(0.12, 0, -1), eul(0, -0.12, 0)); leg('L', V(-0.150, R('foot.L').y + SOLE, -0.045), V(-0.32, 0, -1), eul(0, 0.26, 0));
    for (const s of ['L', 'R']) { const g = s === 'L' ? -1 : 1, S = pos(ix['upperarm01.' + s]); const fw = V(-g * 0.04, -1, -0.10).normalize(), pn = V(-g, 0.0, 0.18);
      arm(s, V(S.x + g * (0.083 + br * 0.002), S.y - 0.502, S.z - (s === 'L' ? 0.055 : 0.03) + sw * 0.004), V(g * 0.35, 0, 1), handQ(s, fw, pn)); fingers(s, [[0.12, 0.35, 0.2], [0.2, 0.42, 0.22], [0.26, 0.46, 0.25], [0.3, 0.48, 0.28]], 0.02, [0.05, 0.12, 0.1, 0.1]); }
    rest.forEach((_, i) => follow(i));
  }
  // ---- walking. g: { ph (0..1, left heel lands at 0), a (0 still .. 1 full stride), run, lean, hip (height, group space), side, L/R: { x, y, z (ground point under the ankle, group space), yaw, pitch, air } , look, breath }
  const ftV = V(), ftP = V(), mix = (x, y, k) => x + (y - x) * k;
  function walk(st, g) {
    set.fill(0); const w = g.ph * Math.PI * 2, A = g.a, I = 1 - A, br = st.breath || 0, sw = Math.sin(st.t * 0.37), c1 = Math.cos(w), up = g.up || 0;
    const hip = V(-0.024 * A * Math.cos(w - 1.9) + I * (0.010 + sw * 0.005) + (g.side || 0), g.hip, R('root').z + 0.01 * A);
    const yaw = -0.105 * A * c1, roll = 0.038 * A * Math.cos(w - 1.75) + I * 0.022, lk = st.look || 0, tn = g.turn || 0;
    const qh = eul(-0.03 * A - g.lean * 0.4, yaw, roll), sp = eul(-g.lean + br * 0.008, -yaw * 1.15 + tn * 0.10, -roll * 0.75 - tn * 0.05), hd = eul((st.pitch || 0) - 0.02 * A + (g.nod || 0), lk * (0.5 + 0.5 * I) + tn * 0.34, -tn * 0.03);
    torso(hip, qh, sp, [0.22, 0.45, 0.72], hd, [0.0, 0.07 + br * 0.006]);
    for (const s of ['L', 'R']) {
      const x = s === 'L' ? -1 : 1, F = g[s], an = R('foot.' + s), toeZ = R('toe.' + s).z - an.z, fq = eul(F.pitch, F.yaw, 0), piv = F.pitch < 0 ? toeZ : 0.055; // heel up: he rolls over the ball of the foot; toes up: over the heel
      ftV.set(0, an.y + SOLE, -piv).applyQuaternion(fq); ftP.set(0, 0, piv).applyAxisAngle(V(0, 1, 0), F.yaw); const tgt = V(F.x + ftP.x + ftV.x, F.y + ftV.y, F.z + ftP.z + ftV.z);
      leg(s, tgt, V(x * 0.10 - Math.sin(F.yaw) * 0.7, 0.1, -Math.cos(F.yaw)), fq, F.pitch < 0 ? -F.pitch * (F.air ? 0.45 : 0.92) : 0);
      // arms swing against the legs, from the shoulder first and the elbow a moment later
      const S = pos(ix['upperarm01.' + s]), sg = s === 'R' ? 1 : -1, al = A * (0.02 + sg * 0.27 * c1) * (1 - 0.35 * up) + I * 0.04, fl = A * (0.20 + 0.14 * Math.max(0, sg * Math.cos(w - 0.35))) + I * 0.10, l1 = limb[s].l1, l2 = limb[s].l2, b2 = al + fl;
      const wr = V(S.x + x * mix(0.082, 0.070 - 0.02 * Math.max(0, sg * c1), A), S.y - (l1 * Math.cos(al) + l2 * Math.cos(b2)) * 0.985, S.z - (l1 * Math.sin(al) + l2 * Math.sin(b2)) * 0.985);
      const fw = V(-x * 0.05, -Math.cos(b2 - 0.02), -Math.sin(b2 - 0.02)).normalize(), pn = V(-x, 0, 0.18);
      arm(s, wr, V(x * 0.30, 0, 1), handQ(s, fw, pn)); fingers(s, [[0.30, 0.56, 0.32], [0.38, 0.62, 0.35], [0.44, 0.66, 0.37], [0.48, 0.68, 0.38]], -0.03, [0.14, 0.24, 0.2, 0.3]);
    }
    rest.forEach((_, i) => follow(i));
  }
  // ---- off the bike, in its own space but upright; played backwards he gets on. t in seconds, 0 sitting with the left foot down .. OFFT standing on its left.
  // Right foot down, left heel pushes the side stand out, the bike settles on it, weight over the left leg, right leg back and over the seat, hands last.
  // E: how the ground and the bike lie. gL, gR: height of the ground (against the middle of the bike) at each place a foot stands; up: where he ends; pitch: the bike's slope; dx, dz: moved aside by a wall
  const OFF = { x: -0.47, z: 0.10 }, OFFT = 3.0, SPOTS = { L: [[-0.36, 0.105], [-0.50, 0.085]], R: [[0.345, 0.11], [-0.345, 0.30], [-0.325, 0.085]] }, SX = V(1, 0, 0);
  const smo = (x, p, q) => { x = clamp((x - p) / (q - p), 0, 1); return x * x * (3 - 2 * x); };
  const key = (T, t) => { if (t <= T[0][0]) return T[0].slice(1); const n = T.length; if (t >= T[n - 1][0]) return T[n - 1].slice(1); let i = 0; while (t > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, o = []; const sl = (j, c) => { if (j <= 0 || j >= n - 1) return 0; const p = (T[j][c] - T[j - 1][c]) / (T[j][0] - T[j - 1][0]), q = (T[j + 1][c] - T[j][c]) / (T[j + 1][0] - T[j][0]); return p * q <= 0 ? 0 : 2 * p * q / (p + q); }; for (let c = 1; c < a.length; c++) o.push(a[c] * (2 * u ** 3 - 3 * u * u + 1) + sl(i, c) * h * (u ** 3 - 2 * u * u + u) + b[c] * (3 * u * u - 2 * u ** 3) + sl(i + 1, c) * h * (u ** 3 - u * u)); return o; }; // passes every point, never overshoots
  const A0 = 0.105, // ankle height with the sole flat
    HIP = [[0, 0, 0.867, 0.432], [0.35, 0.015, 0.862, 0.430], [0.75, 0.0, 0.868, 0.425], [1.05, -0.09, 0.90, 0.40], [1.35, -0.235, 0.955, 0.33], [1.75, -0.335, 0.965, 0.25], [2.15, -0.44, 0.935, 0.20], [2.55, -0.468, 0.972, 0.165], [3.0, -0.47, 0.985, 0.161]],
    //          forward  side   twist   pelvis: pitch roll yaw   head: pitch yaw
    TOR = [[0, 0.22, 0, 0, 0.16, 0, 0, -0.03, 0], [0.35, 0.20, 0.03, 0.05, 0.12, 0.02, 0, -0.26, 0.30], [0.75, 0.22, 0.02, 0.07, 0.10, 0.02, 0, -0.34, 0.42], [1.05, 0.34, 0.03, 0.05, -0.05, 0.03, 0.03, -0.22, 0.25], [1.40, 0.50, 0.06, 0.02, -0.30, 0.12, -0.08, -0.16, 0.05], [1.75, 0.52, 0.05, -0.04, -0.34, 0.16, -0.16, -0.20, -0.18], [2.15, 0.30, 0.0, -0.05, -0.12, 0.02, -0.06, -0.24, -0.12], [2.55, 0.09, 0, 0, -0.01, 0, 0, -0.06, 0.02], [3.0, 0.015, 0, 0, 0, 0.022, 0, 0, 0]],
    //         x y z pitch yaw
    FL = [[0, -0.36, A0, 0.105, 0, 0.23], [0.18, -0.36, A0, 0.105, -0.10, 0.23], [0.42, -0.275, 0.215, 0.225, -0.22, 0.10], [0.66, -0.315, 0.165, -0.02, 0.12, 0.12], [0.80, -0.38, 0.15, -0.01, 0.10, 0.18], [0.98, -0.50, A0, 0.085, 0, 0.20], [3.0, -0.50, A0, 0.085, 0, 0.18]],
    FR = [[0, 0.252, 0.435, 0.137, -0.06, -0.13], [0.26, 0.345, A0, 0.110, 0, -0.20], [1.02, 0.345, A0, 0.110, 0, -0.20], [1.18, 0.345, 0.185, 0.175, -0.55, -0.20], [1.38, 0.30, 0.62, 0.62, -0.95, -0.25], [1.58, 0.11, 1.03, 0.99, -1.15, -0.20], [1.74, -0.13, 1.03, 0.97, -1.10, -0.10], [1.92, -0.32, 0.66, 0.74, -0.80, -0.06], [2.14, -0.345, 0.150, 0.36, -0.32, -0.08], [2.24, -0.345, A0, 0.30, 0, -0.10], [2.36, -0.345, A0, 0.30, -0.02, -0.10], [2.62, -0.335, 0.165, 0.16, -0.16, -0.10], [2.82, -0.325, A0, 0.085, 0, -0.10], [3.0, -0.325, A0, 0.085, 0, -0.10]];
  const slerpQ = new Qt();
  function off(an, st, t, E) {
    set.fill(0); const br = st.breath || 0, H = key(HIP, t), B = key(TOR, t), up = smo(t, 2.2, 3.0), I = up;
    const qh = eul(B[3], B[5], B[4]), sp = eul(-B[0] + br * 0.008, B[2], B[1]), hd = eul(B[6], B[7], 0);
    const side = smo(t, 0.95, 2.1), sit = 1 - smo(t, 0.95, 1.6), tilt = an.seat0.clone().applyAxisAngle(SX, E.pitch).sub(an.seat0).multiplyScalar(sit);
    const gy = { L: mix(E.gL[0], E.gL[1], smo(t, 0.45, 0.95)), R: mix(mix(E.gR[0] * smo(t, 0, 0.26), E.gR[1], smo(t, 1.1, 2.0)), E.gR[2], smo(t, 2.4, 2.8)) }, mv = { L: smo(t, 0.6, 0.98), R: smo(t, 1.6, 2.1) };
    const hip = V(H[0] + tilt.x + E.dx * side, H[1] + tilt.y + E.up * (1 - sit), H[2] + tilt.z + E.dz * side), lf = key(FL, t), so = R('upperleg01.L').clone().sub(R('root')).applyQuaternion(qh).add(hip), mx = lf[0] + E.dx * mv.L - so.x, mz = lf[2] + E.dz * mv.L - so.z, far = (limb.L.g1 + limb.L.g2) * 0.992;
    hip.y -= Math.max(0, so.y - (lf[1] + gy.L + Math.sqrt(Math.max(0.05, far * far - mx * mx - mz * mz)))) * smo(t, 0.6, 0.98); // where the ground falls away to the left he sinks until his foot is down
    torso(hip, qh, sp, [0.22, 0.45, 0.72], hd, [-0.10 * (1 - up), 0.03 + 0.04 * up]);
    for (const [s, T, x] of [['L', FL, -1], ['R', FR, 1]]) { const f = key(T, t), fq = eul(f[3], f[4], 0), air = s === 'R' ? smo(t, 1.1, 1.4) * (1 - smo(t, 1.8, 2.1)) : 0; const knee = V(x * mix(0.30, 0.10, up) + 0.15 * air, mix(0.1, -0.5, air), -1); leg(s, V(f[0] + E.dx * mv[s], f[1] + gy[s], f[2] + E.dz * mv[s]), knee, fq, f[3] < -0.2 ? 0.25 * air : 0); }
    for (const s of ['L', 'R']) { const x = s === 'L' ? -1 : 1, S = pos(ix['upperarm01.' + s]).clone(), G = gripWrist(s, an['grip' + s], 0);
      // where each hand is: grip, then (right) the tank for balance, then hanging
      const hang = V(S.x + x * 0.082, S.y - 0.505, S.z - 0.045), hq = handQ(s, V(-x * 0.05, -1, -0.12).normalize(), V(-x, 0, 0.18)), w = G.w.clone(), Qh = G.hq.clone(); let open = 0;
      if (s === 'R') { const a = smo(t, 1.45, 1.80), c = smo(t, 2.20, 2.75), tank = an.tank.clone(); w.lerp(tank, a); w.y += 0.07 * Math.sin(Math.PI * a); Qh.slerp(handQ('R', V(-0.35, -0.12, -1).normalize(), V(-0.15, -1, 0.1).normalize()), a); w.lerp(hang, c); w.x += 0.05 * Math.sin(Math.PI * c); Qh.slerp(hq, c); open = Math.max(a * 0.85, c); }
      else { const c = smo(t, 2.25, 2.85); w.lerp(hang, c); w.x -= 0.07 * Math.sin(Math.PI * c); w.z += 0.03 * Math.sin(Math.PI * c); Qh.slerp(hq, c); open = c; }
      arm(s, w, V(x * mix(0.75, 0.3, I), mix(-0.75, 0, I), mix(0.35, 1, I)), Qh); const f = (a, b) => mix(a, b, open); fingers(s, [[f(0.62, 0.30), f(1.12, 0.56), f(0.62, 0.32)], [f(0.78, 0.38), f(1.22, 0.62), f(0.75, 0.35)], [f(0.86, 0.44), f(1.25, 0.66), f(0.75, 0.37)], [f(0.92, 0.48), f(1.2, 0.68), f(0.7, 0.38)]], 0, [f(0.30, 0.14), f(0.55, 0.24), f(0.6, 0.2), f(0.85, 0.3)]); }
    rest.forEach((_, i) => follow(i));
  }
  // melt from one pose to another: keep() remembers, meld(k) mixes what is there now with what was kept (k 1 = all new)
  const KQ = rest.map(() => new Qt()), KP = V(); const keep = (dx = 0, dy = 0, dz = 0, turn = null) => { Q.forEach((q0, i) => { KQ[i].copy(q0); if (turn) KQ[i].premultiply(turn); }); KP.copy(P[0]); if (turn) KP.applyQuaternion(turn); KP.x += dx; KP.y += dy; KP.z += dz; }, meld = (k) => { Q.forEach((q0, i) => q0.copy(slerpQ.slerpQuaternions(KQ[i], q0, k))); P[0].lerpVectors(KP, P[0], k); for (let i = 1; i < N; i++) pos(i); };
  const STEP = 0.9, grip = {}, XAX = V(1, 0, 0); let leanA = 0.22;
  // where the wrist must be so that the palm sits on the grip
  function gripWrist(s, g, twist = 0) { // twist: the throttle hand rolls the grip back, knuckles up and wrist down
    const x = s === 'L' ? -1 : 1, fw = V(-x * 0.17, -0.16, -1).normalize(), pn = V(0, -1, 0.12); if (twist) for (const v of [fw, pn]) v.applyAxisAngle(XAX, twist); const hq = handQ(s, fw, pn), L = limb[s];
    const off = L.knuck.clone().multiplyScalar(0.86).addScaledVector(L.pn, 0.0345).applyQuaternion(hq); return { hq, w: g.clone().sub(off) };
  }
  const rideTorso = (an, st, lean) => {
    const hip = V(an.seat.x, an.seat.y + 0.082 + (st.breath || 0) * 0.0012, an.seat.z + 0.052), lk = st.look || 0, ln = st.lean || 0;
    const qh = eul(0.16 - lean * 0.25, -lk * 0.03, -ln * 0.12), sp = eul(-lean + (st.breath || 0) * 0.007, -lk * 0.10, ln * 0.10), hd = eul(-0.03 + (st.pitch || 0), -lk * 0.55, ln * 0.55);
    torso(hip, qh, sp, [0.22, 0.45, 0.72], hd, [-0.10, 0.03]);
  };
  function solveLean(an) { // lean until the arms reach the bars with an easy bend
    let lo = 0.02, hi = 0.7; const g = gripWrist('R', an.gripR).w, L = limb.R;
    for (let i = 0; i < 16; i++) { leanA = (lo + hi) / 2; set.fill(0); rideTorso(an, { breath: 0 }, leanA); const D = pos(ix['upperarm01.R']).distanceTo(g); if (D > (L.l1 + L.l2) * 0.915) lo = leanA; else hi = leanA; }
    return leanA;
  }
  function ride(an, st) {
    set.fill(0); rideTorso(an, st, leanA + (st.speed01 || 0) * 0.05);
    for (const s of ['L', 'R']) { const g = s === 'L' ? -1 : 1, G = gripWrist(s, an['grip' + s], s === 'R' ? (st.twist || 0) * 0.5 : 0);
      arm(s, G.w, V(g * 0.75, -0.75, 0.35), G.hq); fingers(s, [[0.62, 1.12, 0.62], [0.78, 1.22, 0.75], [0.86, 1.25, 0.75], [0.92, 1.2, 0.7]], 0.0, [0.30, 0.55, 0.6, 0.85]);
      const pg = an['peg' + s], f = s === 'L' ? st.foot || 0 : 0; // the ball of the foot rides just ahead of the peg
      const on = V(pg.x + g * 0.012, pg.y + 0.02 + SOLE + R('foot.' + s).y, pg.z + 0.062), dn = V(g * 0.36, R('foot.' + s).y + SOLE + (st.ground || 0), pg.z + 0.03), tg = on.lerp(dn, f); tg.y += Math.sin(Math.PI * f) * 0.05; let heel = 0; const wk = st.walk || 0;
      if (wk > 0.001) { // walking it backwards: one foot planted and pushing while the bike rolls over it, the other swings back for the next step
        let u = (st.walkPh || 0) + (s === 'L' ? 0 : 0.5); u -= Math.floor(u); const half = STEP / 4, plant = u < 0.5, k = plant ? u * 2 : (u - 0.5) * 2, e = plant ? k : k * k * (3 - 2 * k), z = pg.z + 0.13 + (plant ? half - 2 * half * k : -half + 2 * half * e);
        heel = plant ? -0.10 + 0.34 * Math.max(0, 0.35 - k) : -0.30 * Math.sin(Math.PI * k); tg.lerp(d.set(g * (0.335 + (plant ? 0 : 0.03 * Math.sin(Math.PI * k))), R('foot.' + s).y + SOLE + (st.ground || 0) + (plant ? 0 : 0.075 * Math.sin(Math.PI * k)), z), wk); }
           leg(s, tg, V(g * (0.14 + f * 0.25), 0.25, -1), eul(-0.06 * (1 - f) + (s === 'L' ? (st.shift || 0) * 0.26 * (1 - f) : -(st.brake || 0) * 0.15) * (1 - wk) + heel * wk, -g * (0.13 + 0.1 * f), 0)); }
    rest.forEach((_, i) => follow(i));
  }
  return { N, ix, rest, parent, P, Q, stand, walk, off, OFFT, SPOTS, keep, meld, OFF, ride, solveLean, get lean() { return leanA; }, limb };
}
