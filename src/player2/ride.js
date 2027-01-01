// Geared motorbike with the engine of a big British twin (figures of a Triumph Bonneville T120: 105 Nm at 3500, 80 PS at 6550): five gears, neutral only from starting up until the first gear goes in, first again by itself at every stop, a clutch that follows your thumb, revs that belong to the road.
// No three.js here, so it runs in Node for tests. Conventions as in player/bike/physics.js: heading 0 faces -Z, steer/lean positive = right.
import { createContact } from '../player/bike/physics.js';

export const RIDE = {
  wheelbase: 1.32, mass: 300,
  ratio: [0, 596, 400, 306, 250, 213],       // engine rpm per m/s of road speed; 0 is neutral. Shorter than the real bike in every gear, so it tops out at 120 km/h
  pull: 0.51, hold: 0.64,                    // share of the engine that reaches the road, driving and on a shut throttle
  idle: 950, limit: 7200, over: 7700, red: 6500, full: 7600,      // the limiter cuts at `limit`; a downshift that would pass `over` is refused
  torque: 105, peak: 3500, grip: 9.2,               // Nm at the crank
  drag: 0.42, roll: 50,                      // N per (m/s)^2, N
  brake: 8.2, steerMax: 0.62, latAccel: 7.0, leanMax: 0.62,
  reverseSpeed: 1.6, reverseDelay: 0.4, stride: 1.36, // m of road for a step with each foot
  rBody: 0.55, rFront: 0.42, frontOffset: 0.62, top: 33.33, topSpeed: 33.33,
};
const ORDER = [1, 0, 2, 3, 4, 5], LUG = [1, 1, 0.85, 0.62, 0.42, 0.28], RAD = Math.PI / 30, G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-dt * rate), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

export function createRide(state) {
  const T = RIDE;
  const p = {
    thr: 0, brk: 0, accel: 0, yawRate: 0, hit: 0, into: 0, reversing: false, revT: 0,
    gear: 0, rpm: T.idle, load: 0, shiftT: 0, shiftDir: 0, stun: 0, wob: 0, skid: 0, slip: 0, clock: 0, cut: false, auto: false, crashed: 0, walk: 0, walkPh: 0,
    step, shift, reset, tune: T,
  };
  let lowSteer = 0, lean = 0, leanV = 0, side = 1, prevHit = 0, rolled = false;
  const contact = createContact(state, p, T);

  // Change gear by one place on the pedal. Returns 'ok', or why not: 'clutch' (throttle still open), 'fast' (would over-rev), 'end'.
  function shift(dir, open) {
    const v = Math.abs(state.speed); let i = ORDER.indexOf(p.gear) + dir;
    if (ORDER[i] === 0) i += dir;                     // once in gear there is no way back to neutral: only getting off brings it (see settle)
    if (i < 0 || i >= ORDER.length) return 'end';
    if (open) return 'clutch';
    const g = ORDER[i]; if (g && v * T.ratio[g] > T.over) return 'fast';
    p.gear = g; p.shiftT = 0.2; p.shiftDir = dir; return 'ok';
  }
  // Every stop puts it back in first; on its stand, with the rider off, it goes to neutral, ready to be started again.
  function settle(parked) {
    if (Math.abs(state.speed) > 0.05) { rolled = true; return; } if (state.speed !== 0) return;
    if (parked) { p.gear = 0; rolled = false; } else if (rolled) { rolled = false; if (p.gear !== 1) { p.gear = 1; p.shiftT = 0.2; p.shiftDir = -1; } }
  }
  function reset() { rolled = false; p.thr = p.brk = p.accel = p.revT = p.stun = p.wob = p.skid = p.slip = p.shiftT = p.yawRate = 0; p.reversing = false; lowSteer = lean = leanV = 0; }

  const pull = (rpm) => { const x = rpm / T.peak - 1; return T.torque * Math.max(0, x < 0 ? 1 - 0.5 * x * x : 1 - 0.23 * Math.pow(x, 1.6)); };

  function step(dt, input, bounds, colliders) {
    if (!(dt > 0)) return;
    p.clock += dt; p.stun = Math.max(0, p.stun - dt); p.shiftT = Math.max(0, p.shiftT - dt); p.crashed = Math.max(0, p.crashed - dt);
    const bIn = clamp(+input.brake || 0, 0, 1), sIn = clamp(+input.steer || 0, -1, 1);
    const tIn = p.stun > 0 ? 0 : clamp(+input.throttle || 0, 0, 1);
    let v = state.speed; const v0 = v;
    if (p.auto && !input.park) { // for tests, and for anyone who asks for an automatic
      if (p.gear === 0) shift(-1, false); const r = Math.abs(v) * T.ratio[p.gear];
      if (p.shiftT <= 0) { if (r > 5600 && p.gear < 5) shift(1, false); else if (r < 1900 && p.gear > 1) shift(-1, false); }
    }
    // ---------- your hand and foot ----------
    p.thr += (tIn - p.thr) * ease(tIn > p.thr ? 14 : 20, dt); if (p.thr < 0.002) p.thr = 0;
    if (bIn > 0) { const first = 0.32 * bIn; if (p.brk < first) p.brk += (first - p.brk) * ease(26, dt); p.brk = Math.min(bIn, p.brk + dt * 1.35 * bIn); } // the longer you hold it, the harder it bites
    else p.brk += (0 - p.brk) * ease(16, dt);
    // ---------- engine and gearbox ----------
    const R = T.ratio[p.gear], road = Math.abs(v) * R, joined = R > 0 && p.shiftT <= 0 && !p.reversing && v >= 0;
    if (p.rpm > T.limit) p.cut = true; else if (p.rpm < T.limit - 220) p.cut = false;
    let F = 0;
    const burn = p.cut ? 0 : p.thr;
    if (joined) {
      const bite = 1500 + 1700 * p.thr, slipping = p.thr > 0.02 && road < bite;             // the clutch slips until the road catches the engine
      const rpm = slipping ? bite : Math.max(T.idle, road);
      const l0 = LUG[p.gear], lug = clamp(l0 + (1 - l0) * road / 1900, 0, 1);                    // too high a gear: it only drags itself along
      F = Math.min(burn * pull(rpm) * T.pull * lug * R * RAD, T.grip * T.mass) - (1 - burn) * (9 + 15 * road / 7000) * T.hold * R * RAD * smooth(950, 1900, road); // the back tyre can only take so much
      p.rpm += (rpm - p.rpm) * ease(slipping ? 9 : 26, dt);
    } else if (R > 0 && p.shiftT > 0) p.rpm += (Math.max(T.idle, road) - p.rpm) * ease(15, dt);
    else { const want = T.idle + p.thr * (T.limit + 350 - T.idle), k = p.cut ? -9000 : 0; p.rpm += (want - p.rpm) * ease(want > p.rpm ? 4.2 : 2.6, dt) + k * dt; }
    p.rpm = clamp(p.rpm, 800, 7900); p.load = burn * (p.shiftT > 0 ? 0 : 1);
    // ---------- along the road ----------
    if (v >= 0 && !p.reversing) {
      const lock = p.brk > 0.93 && v > 4; p.skid += ((lock ? 1 : 0) - p.skid) * ease(lock ? 5 : 9, dt);
      let a = F / T.mass; const drag = (T.roll + T.drag * v * v) / T.mass + p.brk * T.brake * (1 - 0.14 * p.skid);
      if (v > 0 || a > drag) a -= drag; else a = 0;
      v = clamp(v + a * dt, 0, T.top);
      if (v < 0.03 && bIn > 0.5 && tIn < 0.05 && input.park !== true) { p.revT += dt; if (p.revT > T.reverseDelay) p.reversing = true; } else p.revT = 0; // stopped and still holding: paddle it back
    } else {
      p.skid = 0; p.brk = 0; const want = bIn > 0.3 && tIn < 0.05 && input.park !== true ? -T.reverseSpeed * bIn * (1 + 0.22 * Math.cos(p.walkPh * 4 * Math.PI)) : 0, // each push of a foot gives a little surge
        rate = want < v ? 2.4 : 5;
      v += clamp(want - v, -rate * dt, rate * dt); if (want === 0 && v > -0.02) { v = 0; p.reversing = false; p.revT = 0; }
    }
    p.walk += ((p.reversing ? 1 : 0) - p.walk) * ease(p.reversing ? 7 : 5, dt); p.walkPh += Math.abs(Math.min(v, 0)) * dt / T.stride;
    state.speed = v; p.accel += ((v - v0) / dt - p.accel) * ease(9, dt);
    // ---------- steering: bars at walking pace, lean once it is rolling ----------
    const av = Math.abs(v), shaped = Math.sign(sIn) * Math.pow(Math.abs(sIn), 1.3), w = smooth(3, 7.5, av);
    const tanMax = Math.min(Math.tan(T.steerMax), T.latAccel * T.wheelbase / Math.max(av * av, 0.01));
    lowSteer += (Math.atan(tanMax) * shaped - lowSteer) * ease(8, dt);
    const yawLow = v / T.wheelbase * Math.tan(lowSteer), om = 7.2 - 2.6 * clamp(av / 24, 0, 1);
    const want = mix(Math.atan(v * yawLow / G), T.leanMax * shaped, w);
    leanV += (om * om * (want - lean) - 2 * 0.92 * om * leanV) * dt; lean = clamp(lean + leanV * dt, -0.68, 0.68);
    p.yawRate = mix(yawLow, G * Math.tan(lean) / Math.max(av, 2), w); state.heading = wrap(state.heading - p.yawRate * dt);
    // a locked back wheel steps out; a knock shakes the bars
    if (Math.abs(lean) > 0.05) side = Math.sign(lean); p.slip += (p.skid * side * (0.07 + 0.05 * Math.sin(p.clock * 5.3)) - p.slip) * ease(6, dt); state.slip = p.slip;
    p.wob *= Math.exp(-dt * 2.6); const wv = p.wob < 0.01 ? 0 : p.wob;
    state.lean = lean + p.walk * 0.03 * Math.sin(p.walkPh * 2 * Math.PI) + wv * 0.17 * Math.sin(p.clock * 12.5);
    state.steer = mix(lowSteer, Math.atan(T.wheelbase * p.yawRate / Math.max(av, 2)) - leanV * 0.035 + p.slip * 0.8, w) + wv * 0.3 * Math.sin(p.clock * 15 + 1);
    state.x -= Math.sin(state.heading) * v * dt; state.z -= Math.cos(state.heading) * v * dt;
    // ---------- bumping into things: wobble and stop ----------
    contact(dt, sIn, bounds, colliders);
    if (p.into > 2.2 && (p.into > 5 || p.into > 0.45 * Math.abs(v)) && prevHit < 0.5) // a square hit; a scrape along a wall only shakes you
    { state.speed = 0; p.wob = Math.max(p.wob, clamp(p.into / 6, 0.45, 1)); p.stun = 0.75; p.crashed = 0.3; leanV *= 0.2; prevHit = 1; }
    else if (p.into > 0.7) p.wob = Math.max(p.wob, p.into * 0.12);
    prevHit = Math.max(0, prevHit - dt * 2);
    settle(input.park === true);
  }
  return p;
}
