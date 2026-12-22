// node src/player/bike/physics.test.mjs
import { createPhysics, TUNE } from './physics.js';
const dt = 1 / 60, out = [];
const ok = (name, cond, info) => { out.push(`${cond ? 'PASS' : 'FAIL'}  ${name}  ${info}`); if (!cond) process.exitCode = 1; };
const mk = () => { const s = { x: 0, z: 0, heading: 0, speed: 0, lean: 0, steer: 0 }; return [s, createPhysics(s)]; };
const run = (p, inp, secs, bounds, cols, each) => { for (let i = 0; i < secs / dt; i++) { p.step(dt, inp, bounds, cols); each && each(i); } };

{ // top speed and acceleration
  const [s, p] = mk(), inp = { throttle: 1, brake: 0, steer: 0 }; let t10 = 0;
  run(p, inp, 30, null, null, (i) => { if (!t10 && s.speed >= 10) t10 = i * dt; });
  ok('top speed', s.speed > 21 && s.speed <= 22.01, `${s.speed.toFixed(2)} m/s, 0-10 m/s in ${t10.toFixed(1)} s`);
  // braking
  const z0 = s.z; inp.throttle = 0; inp.brake = 1; let t = 0; while (s.speed > 0 && t < 10) { p.step(dt, inp, null, null); t += dt; }
  ok('braking from top speed', t < 3 && Math.abs(s.z - z0) < 30, `${t.toFixed(2)} s, ${Math.abs(s.z - z0).toFixed(1)} m`);
  // reverse after holding the brake
  run(p, inp, 2.5); ok('reverse creep', s.speed < -1 && s.speed >= -TUNE.reverseSpeed - 1e-6, `${s.speed.toFixed(2)} m/s`);
  inp.brake = 0; run(p, inp, 1); ok('reverse stops on release', s.speed === 0, `${s.speed}`);
}
{ // a parked caller passing a fresh object each frame must not creep
  const [s, p] = mk(); for (let i = 0; i < 300; i++) p.step(dt, { throttle: 0, brake: 1, steer: 0 }, null, null);
  ok('parked (fresh input objects) stays put', s.speed === 0 && s.z === 0, `speed ${s.speed}`);
}
const circle = (thr, secs, hold) => { // steady-state turning radius at a held speed
  const [s, p] = mk(), inp = { throttle: thr, brake: 0, steer: 1 }; let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, lean = 0;
  run(p, { throttle: thr, brake: 0, steer: 0 }, hold);
  run(p, inp, secs, null, null, (i) => { if (i > 120) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z); lean = Math.max(lean, s.lean); } });
  return { d: Math.max(maxX - minX, maxZ - minZ), v: s.speed, lean, steer: s.steer, yaw: p.yawRate };
};
{ const c = circle(0.12, 25, 0); ok('walking-pace turning circle', c.d < 5.5, `diameter ${c.d.toFixed(2)} m at ${c.v.toFixed(1)} m/s, bars ${c.steer.toFixed(2)} rad`); }
{ const c = circle(0.42, 30, 6); ok('mid-speed corner', c.lean > 0.3 && c.lean <= 0.4501, `v ${c.v.toFixed(1)} m/s, diameter ${c.d.toFixed(1)} m, lean ${c.lean.toFixed(2)}, yaw ${c.yaw.toFixed(2)} rad/s`); }
{ const c = circle(1, 40, 25); ok('top-speed corner', c.lean <= 0.4501 && c.yaw < 0.5, `v ${c.v.toFixed(1)} m/s, diameter ${c.d.toFixed(0)} m, lean ${c.lean.toFixed(2)}, yaw ${c.yaw.toFixed(2)} rad/s`); }
{ // head-on into a wall: stops at the surface, never penetrates, no jitter
  const [s, p] = mk(), wall = [{ x: 0, z: -20, hw: 10, hd: 1, ry: 0 }], inp = { throttle: 1, brake: 0, steer: 0 };
  let minZ = 1e9, jit = 0, last = null;
  run(p, inp, 8, null, wall, (i) => { minZ = Math.min(minZ, s.z); if (i > 400) { if (last !== null) jit = Math.max(jit, Math.abs(s.z - last)); last = s.z; } });
  const stop = -19 + TUNE.rFront + TUNE.frontOffset;
  ok('head-on wall', Math.abs(s.z - stop) < 0.01 && minZ > stop - 0.01 && jit < 0.004 && s.speed < 0.2, `rest z ${s.z.toFixed(3)} (surface ${stop.toFixed(3)}), deepest ${minZ.toFixed(3)}, jitter ${(jit * 1000).toFixed(2)} mm`);
  inp.throttle = 0; inp.brake = 1; run(p, inp, 3, null, wall); ok('reverse out of dead end', s.z > stop + 1.5, `backed off ${(s.z - stop).toFixed(2)} m`);
}
{ // glancing hit on a rotated box: slides along, keeps most speed, ends outside
  const [s, p] = mk(), box = [{ x: 3.2, z: -30, hw: 2, hd: 14, ry: 0.25 }], inp = { throttle: 0.6, brake: 0, steer: 0 };
  let pen = 0;
  const inside = (cx, cz, r) => { const b = box[0], c = Math.cos(b.ry), sn = Math.sin(b.ry), dx = cx - b.x, dz = cz - b.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    const qx = Math.max(-b.hw, Math.min(b.hw, lx)), qz = Math.max(-b.hd, Math.min(b.hd, lz)); return r - Math.hypot(lx - qx, lz - qz); };
  let vmin = 99, hitAt = -1;
  run(p, inp, 9, null, box, (i) => { pen = Math.max(pen, inside(s.x, s.z, TUNE.rBody), inside(s.x - Math.sin(s.heading) * TUNE.frontOffset, s.z - Math.cos(s.heading) * TUNE.frontOffset, TUNE.rFront)); if (p.hit > 0 && hitAt < 0) hitAt = i; if (hitAt >= 0) vmin = Math.min(vmin, s.speed); });
  ok('glancing wall slide', pen < 1e-3 && hitAt >= 0 && vmin > 3 && s.z < -35, `max penetration ${(pen * 1000).toFixed(2)} mm, min speed ${vmin.toFixed(1)} m/s, heading ${s.heading.toFixed(2)} rad, z ${s.z.toFixed(1)}`);
}
{ // bounds clamp
  const [s, p] = mk(), b = { minX: -5, maxX: 5, minZ: -12, maxZ: 5 };
  run(p, { throttle: 1, brake: 0, steer: 0 }, 6, b, null);
  ok('bounds', s.z >= b.minZ + TUNE.rBody - 1e-9 && s.speed < 0.3, `z ${s.z.toFixed(2)}, speed ${s.speed.toFixed(2)}`);
}
console.log(out.join('\n'));
