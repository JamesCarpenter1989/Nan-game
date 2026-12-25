// Geared motorbike: five gears with neutral between first and second, a clutch that follows your thumb, revs that belong to the road.
// No three.js here, so it runs in Node for tests. Conventions as in player/bike/physics.js: heading 0 faces -Z, steer/lean positive = right.
import { createContact } from '../player/bike/physics.js';

export const RIDE = {
  wheelbase: 1.32, mass: 205,
  ratio: [0, 840, 520, 389, 318, 268],       // engine rpm per m/s of road speed; 0 is neutral
  idle: 1350, limit: 8800, over: 9400,       // the limiter cuts at `limit`; a downshift that would pass `over` is refused
  torque: 13.2, peak: 6000,                  // Nm at the crank
  drag: 0.35, roll: 38,                      // N per (m/s)^2, N
  brake: 8.2, steerMax: 0.62, latAccel: 7.0, leanMax: 0.62,
  reverseSpeed: 1.3, reverseDelay: 0.4,
  rBody: 0.55, rFront: 0.42, frontOffset: 0.62, top: 31.5, topSpeed: 31.5,
};
const ORDER = [1, 0, 2, 3, 4, 5], LUG = [1, 1, 0.68, 0.44, 0.28, 0.18], RAD = Math.PI / 30, G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-dt * rate), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

export function createRide(state) {
  const T = RIDE;
  const p = {
    thr: 0, brk: 0, accel: 0, yawRate: 0, hit: 0, into: 0, reversing: false, revT: 0,
    gear: 0, rpm: T.idle, load: 0, shiftT: 0, shiftDir: 0, stun: 0, wob: 0, skid: 0, slip: 0, clock: 0, cut: false, auto: false, crashed: 0,
    step, shift, reset, tune: T,
  };
  let lowSteer = 0, lean = 0, leanV = 0, side = 1, prevHit = 0;
  const contact = createContact(state, p, T);

  // Change gear by one place on the pedal. Returns 'ok', or why not: 'clutch' (throttle still open), 'fast' (would over-rev), 'end'.
  function shift(dir, open) {
    const v = Math.abs(state.speed); let i = ORDER.indexOf(p.gear) + dir;
    if (ORDER[i] === 0 && v > 1.5) i += dir;          // on the move a full push goes straight past neutral
    if (i < 0 || i >= ORDER.length) return 'end';
    if (open) return 'clutch';
    const g = ORDER[i]; if (g && v * T.ratio[g] > T.over) return 'fast';
    p.gear = g; p.shiftT = 0.2; p.shiftDir = dir; return 'ok';
  }
  function reset() { p.thr = p.brk = p.accel = p.revT = p.stun = p.wob = p.skid = p.slip = p.shiftT = p.yawRate = 0; p.reversing = false; lowSteer = lean = leanV = 0; }

  const pull = (rpm) => { const x = rpm / T.peak - 1; return T.torque * Math.max(0, 1 - (x < 0 ? 0.42 : 0.9) * x * x); };

  function step(dt, input, bounds, colliders) {
    if (!(dt > 0)) return;
    p.clock += dt; p.stun = Math.max(0, p.stun - dt); p.shiftT = Math.max(0, p.shiftT - dt); p.crashed = Math.max(0, p.crashed - dt);
    const bIn = clamp(+input.brake || 0, 0, 1), sIn = clamp(+input.steer || 0, -1, 1);
    const tIn = p.stun > 0 ? 0 : clamp(+input.throttle || 0, 0, 1);
    let v = state.speed; const v0 = v;
    if (p.auto && !input.park) { // for tests, and for anyone who asks for an automatic
      if (p.gear === 0) shift(-1, false); const r = Math.abs(v) * T.ratio[p.gear];
      if (p.shiftT <= 0) { if (r > 7000 && p.gear < 5) shift(1, false); else if (r < 2600 && p.gear > 1) shift(-1, false); }
    }
    // ---------- your hand and foot ----------
    p.thr += (tIn - p.thr) * ease(tIn > p.thr ? 14 : 20, dt); if (p.thr < 0.002) p.thr = 0;
    if (bIn > 0) { const first = 0.32 * bIn; if (p.brk < first) p.brk += (first - p.brk) * ease(26, dt); p.brk = Math.min(bIn, p.brk + dt * 1.35 * bIn); } // the longer you hold it, the harder it bites
    else p.brk += (0 - p.brk) * ease(16, dt);
    // ---------- engine and gearbox ----------
    const R = T.ratio[p.gear], road = Math.abs(v) * R, joined = R > 0 && p.shiftT <= 0 && !p.reversing && v >= 0;
    if (p.rpm > T.limit) p.cut = true; else if (p.rpm < T.limit - 260) p.cut = false;
    let F = 0;
    const burn = p.cut ? 0 : p.thr;
    if (joined) {
      const bite = 1900 + 1900 * p.thr, slipping = p.thr > 0.02 && road < bite;             // the clutch slips until the road catches the engine
      const rpm = slipping ? bite : Math.max(T.idle, road);
      const l0 = LUG[p.gear], lug = clamp(l0 + (1 - l0) * road / 2700, 0, 1);                    // too high a gear: it only drags itself along
      F = burn * pull(rpm) * lug * R * RAD - (1 - burn) * (1.6 + 5.2 * road / 8500) * R * RAD * smooth(1300, 2300, road);
      p.rpm += (rpm - p.rpm) * ease(slipping ? 9 : 26, dt);
    } else if (R > 0 && p.shiftT > 0) p.rpm += (Math.max(T.idle, road) - p.rpm) * ease(15, dt);
    else { const want = T.idle + p.thr * (T.limit + 350 - T.idle), k = p.cut ? -9000 : 0; p.rpm += (want - p.rpm) * ease(want > p.rpm ? 5 : 3, dt) + k * dt; }
    p.rpm = clamp(p.rpm, 1150, 9600); p.load = burn * (p.shiftT > 0 ? 0 : 1);
    // ---------- along the road ----------
    if (v >= 0 && !p.reversing) {
      const lock = p.brk > 0.93 && v > 4; p.skid += ((lock ? 1 : 0) - p.skid) * ease(lock ? 5 : 9, dt);
      let a = F / T.mass; const drag = (T.roll + T.drag * v * v) / T.mass + p.brk * T.brake * (1 - 0.14 * p.skid);
      if (v > 0 || a > drag) a -= drag; else a = 0;
      v = clamp(v + a * dt, 0, T.top);
      if (v < 0.03 && bIn > 0.5 && tIn < 0.05 && input.park !== true) { p.revT += dt; if (p.revT > T.reverseDelay) p.reversing = true; } else p.revT = 0; // stopped and still holding: paddle it back
    } else {
      p.skid = 0; const want = bIn > 0.3 && tIn < 0.05 && input.park !== true ? -T.reverseSpeed * bIn : 0, rate = want < v ? 1.6 : 5;
      v += clamp(want - v, -rate * dt, rate * dt); if (want === 0 && v > -0.02) { v = 0; p.reversing = false; p.revT = 0; }
    }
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
    state.lean = lean + wv * 0.17 * Math.sin(p.clock * 12.5);
    state.steer = mix(lowSteer, Math.atan(T.wheelbase * p.yawRate / Math.max(av, 2)) - leanV * 0.035 + p.slip * 0.8, w) + wv * 0.3 * Math.sin(p.clock * 15 + 1);
    state.x -= Math.sin(state.heading) * v * dt; state.z -= Math.cos(state.heading) * v * dt;
    // ---------- bumping into things: wobble and stop ----------
    contact(dt, sIn, bounds, colliders);
    if (p.into > 2.2 && (p.into > 5 || p.into > 0.45 * Math.abs(v)) && prevHit < 0.5) // a square hit; a scrape along a wall only shakes you
    { state.speed = 0; p.wob = Math.max(p.wob, clamp(p.into / 6, 0.45, 1)); p.stun = 0.75; p.crashed = 0.3; leanV *= 0.2; prevHit = 1; }
    else if (p.into > 0.7) p.wob = Math.max(p.wob, p.into * 0.12);
    prevHit = Math.max(0, prevHit - dt * 2);
  }
  return p;
}
