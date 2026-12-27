// Arcade-but-believable motorbike physics. No three.js dependency (runs in Node for tests).
// Conventions: heading 0 faces -Z, forward = (-sin h, -cos h). steer/lean positive = to the rider's right.

export const TUNE = {
  wheelbase: 1.32,
  topSpeed: 22,        // m/s (clamp)
  accel: 5.6,          // m/s^2 at standstill, full throttle
  accelFade: 24.5,     // speed at which drive force would reach zero
  rollBase: 0.2, rollLin: 0.012,
  engineBrake: 0.9,
  brake: 10.5,         // m/s^2 at full brake
  steerMax: 0.62,      // rad at walking pace -> ~1.9 m turning radius
  latAccel: 7.0,       // m/s^2 cap on cornering (sets steer fall-off with speed)
  leanMax: 0.45,
  reverseSpeed: 1.5, reverseDelay: 0.45,
  rBody: 0.55, rFront: 0.42, frontOffset: 0.62,
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createPhysics(state) {
  const T = TUNE;
  const p = {
    thr: 0, brk: 0, accel: 0, yawRate: 0, revT: 0, reversing: false, hit: 0, lastInput: null, sameInput: 0,
    step,
  };

  const contact = createContact(state, p, T);

  function step(dt, input, bounds, colliders) {
    if (!(dt > 0)) return;
    const tIn = clamp(+input.throttle || 0, 0, 1), bIn = clamp(+input.brake || 0, 0, 1), sIn = clamp(+input.steer || 0, -1, 1);
    // A caller that holds the brake with a fresh object every frame (wardrobe/parked mode) must not creep backwards.
    p.sameInput = input === p.lastInput ? p.sameInput + 1 : 0; p.lastInput = input;
    const mayReverse = p.sameInput > 2 && input.park !== true;

    // --- longitudinal ---
    p.thr += (tIn - p.thr) * (1 - Math.exp(-dt * (tIn > p.thr ? 3.2 : 9)));
    p.brk += (bIn - p.brk) * (1 - Math.exp(-dt * 14));
    let v = state.speed; const v0 = v;
    if (v >= 0 && !p.reversing) {
      let a = p.thr * T.accel * Math.max(0, 1 - v / T.accelFade);
      const drag = T.rollBase + T.rollLin * v + T.engineBrake * (1 - p.thr) * Math.min(1, v / 2) + p.brk * T.brake;
      if (v > 0 || a > drag) a -= drag; else a = 0;
      v += a * dt;
      if (v < 0) v = 0;
      if (v > T.topSpeed) v = T.topSpeed;
      // hold brake at a standstill -> walk it backwards
      if (v < 0.03 && bIn > 0.5 && tIn < 0.05 && mayReverse) { p.revT += dt; if (p.revT > T.reverseDelay) p.reversing = true; }
      else p.revT = 0;
    } else {
      const want = (bIn > 0.3 && tIn < 0.05 && mayReverse) ? -T.reverseSpeed * bIn : 0;
      const rate = want < v ? 2.2 : 5;
      v += clamp(want - v, -rate * dt, rate * dt);
      if (want === 0 && v > -0.02) { v = 0; p.reversing = false; p.revT = 0; }
    }
    state.speed = v;
    p.accel += ((v - v0) / dt - p.accel) * (1 - Math.exp(-dt * 8));

    // --- steering: bicycle model with a speed-dependent lock ---
    const av = Math.abs(v);
    const tanMax = Math.min(Math.tan(T.steerMax), T.latAccel * T.wheelbase / Math.max(av * av, 0.01));
    const shaped = Math.sign(sIn) * Math.pow(Math.abs(sIn), 1.35);
    const target = Math.atan(tanMax) * shaped;
    const k = 9 - 4.5 * Math.min(1, av / T.topSpeed);
    state.steer += (target - state.steer) * (1 - Math.exp(-dt * k));
    p.yawRate = v / T.wheelbase * Math.tan(state.steer);
    state.heading = wrap(state.heading - p.yawRate * dt);

    const leanT = clamp(Math.atan(v * p.yawRate / 9.81) * 1.05, -T.leanMax, T.leanMax);
    state.lean += (leanT - state.lean) * (1 - Math.exp(-dt * 5.5));

    state.x -= Math.sin(state.heading) * v * dt;
    state.z -= Math.cos(state.heading) * v * dt;

    contact(dt, sIn, bounds, colliders);
  }
  return p;
}

// Contact with walls, cars and the edge of the world. Shared by this model and the geared one (src/player2/ride.js).
// p.hit 0..1 is how hard the bike was stopped this step; p.into is that speed in m/s (solid things only).
export function createContact(state, p, T) {
  // Push a circle out of an oriented box. Returns true on contact and writes the normal into nrm.
  const nrm = { x: 0, z: 0, d: 0 };
  function circleBox(cx, cz, r, b) {
    const dx = cx - b.x, dz = cz - b.z;
    const reach = b.hw + b.hd + r;
    if (dx > reach || dx < -reach || dz > reach || dz < -reach) return false;
    const c = Math.cos(b.ry || 0), s = Math.sin(b.ry || 0);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;      // world -> box local
    const qx = clamp(lx, -b.hw, b.hw), qz = clamp(lz, -b.hd, b.hd);
    let nx = lx - qx, nz = lz - qz, d2 = nx * nx + nz * nz, pen;
    if (d2 > r * r) return false;
    if (d2 > 1e-10) { const d = Math.sqrt(d2); nx /= d; nz /= d; pen = r - d; }
    else { // centre is inside the box: leave by the nearest face
      const ex = b.hw - Math.abs(lx), ez = b.hd - Math.abs(lz);
      if (ex < ez) { nx = lx < 0 ? -1 : 1; nz = 0; pen = ex + r; } else { nx = 0; nz = lz < 0 ? -1 : 1; pen = ez + r; }
    }
    nrm.x = nx * c + nz * s; nrm.z = -nx * s + nz * c; nrm.d = pen;   // box local -> world
    return true;
  }

  // Remove the velocity component going into a surface with outward normal (nx, nz).
  function absorb(nx, nz, front, dt, steerIn) {
    const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading);
    const fn = fx * nx + fz * nz;                 // < 0 : nose points into the wall
    const into = state.speed * fn;
    if (into < 0) {
      state.speed *= 1 - fn * fn;
      if (Math.abs(state.speed) < 0.25 && fn * fn > 0.6) state.speed = 0;
      p.hit = Math.max(p.hit, Math.min(1, -into / 4)); if (solid) p.into = Math.max(p.into || 0, -into);
    }
    if (state.speed >= 0 && fn < 0) {
      if (fn > -0.96) {
        // glancing: swing the nose along the wall so the bike slides instead of sticking
        const tx = fx - fn * nx, tz = fz - fn * nz;
        const dh = wrap(Math.atan2(-tx, -tz) - state.heading);
        const lim = (1.2 + Math.abs(state.speed) * 0.5 + p.thr * 2) * dt;
        state.heading += clamp(dh, -lim, lim);
      } else if (front && p.thr > 0.1 && Math.abs(steerIn) > 0.1) {
        // nose-on and pushing: let the rider paddle the front round
        state.heading -= steerIn * 1.4 * dt;
      }
    }
  }

  let solid = false;
  return function contact(dt, sIn, bounds, colliders) {
    // --- collisions ---
    p.hit = 0; p.into = 0; solid = true;
    if (colliders && colliders.length) {
      for (let it = 0; it < 3; it++) {
        let any = false;
        for (let i = 0; i < colliders.length; i++) {
          const b = colliders[i];
          if (circleBox(state.x, state.z, T.rBody, b)) {
            state.x += nrm.x * nrm.d; state.z += nrm.z * nrm.d; absorb(nrm.x, nrm.z, false, dt, sIn); any = true;
          }
          const fx = -Math.sin(state.heading) * T.frontOffset, fz = -Math.cos(state.heading) * T.frontOffset;
          if (circleBox(state.x + fx, state.z + fz, T.rFront, b)) {
            state.x += nrm.x * nrm.d; state.z += nrm.z * nrm.d; absorb(nrm.x, nrm.z, true, dt, sIn); any = true;
          }
        }
        if (!any) break;
      }
    }
    solid = false;
    // --- world bounds ---
    if (bounds && bounds.solve) { const n = bounds.solve(state, T.rBody); if (n) absorb(n.x, n.z, true, dt, sIn); }
    else if (bounds) {
      const m = T.rBody;
      if (state.x < bounds.minX + m) { state.x = bounds.minX + m; absorb(1, 0, true, dt, sIn); }
      else if (state.x > bounds.maxX - m) { state.x = bounds.maxX - m; absorb(-1, 0, true, dt, sIn); }
      if (state.z < bounds.minZ + m) { state.z = bounds.minZ + m; absorb(0, 1, true, dt, sIn); }
      else if (state.z > bounds.maxZ - m) { state.z = bounds.maxZ - m; absorb(0, -1, true, dt, sIn); }
    }
  };
}
