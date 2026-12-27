// His walk. Feet are planted in the world and stay there until they lift, so they never slide; every step looks up the ground it will
// land on first, so kerbs, slopes and stairs are climbed one real step at a time. Body, hips and arms follow the feet.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sm = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function createGait({ ground, legs = 0.905, hip0 = 0.985 }) { // ground(x, z, yFrom) -> { y, x?, z?, stair? } : height there, and a better spot on the tread if there is one
  const HALF = 0.092, SPLAY = 0.11, g = { ph: 0, a: 0, lean: 0.02, hip: hip0, side: 0, up: 0, turn: 0, nod: 0, L: {}, R: {} }; // what the poser wants, in the group's own space
  const F = { L: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, air: false }, R: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, air: false } }; let body = 0, bodyV = 0, settle = true, stair = 0, lastYaw = 0, px = 0, pz = 0, vx = 0, vz = 0, onStep = null;
  const spot = (s, x, z, yaw) => { const d = s === 'L' ? -HALF : HALF; return [x + Math.cos(yaw) * d, z - Math.sin(yaw) * d]; };
  const api = { g, feet: F, get body() { return body; }, get stair() { return stair; }, set onStep(f) { onStep = f; },
    take(s, x, y, z, yaw) { Object.assign(F[s], { x, y, z, yaw, pitch: 0, air: false }); },
    reset(x, y, z, yaw) { for (const s of ['L', 'R']) { const [a, b] = spot(s, x, z, yaw), h = ground(a, b, y).y; Object.assign(F[s], { x: a, y: h, z: b, yaw, pitch: 0, air: false }); } body = y; bodyV = 0; g.a = 0; g.ph = 0; settle = true; lastYaw = yaw; px = x; pz = z; vx = vz = 0; },
    update(dt, x, y, z, yaw, want) { // where the body is now; want = how fast he means to go
      if (dt <= 0) return g; const ivx = (x - px) / dt, ivz = (z - pz) / dt, kv = 1 - Math.exp(-dt * 14); vx += (ivx - vx) * kv; vz += (ivz - vz) * kv; px = x; pz = z; const v = Math.hypot(vx, vz), yr = wrap(yaw - lastYaw) / dt; lastYaw = yaw;
      // is there anything to do? moving, or a foot left behind
      let far = 0; for (const s of ['L', 'R']) { const [a, b] = spot(s, x, z, yaw); far = Math.max(far, Math.hypot(F[s].x - a, F[s].z - b) / 0.10, Math.abs(wrap(F[s].yaw - yaw)) / 0.50); }
      const going = v > 0.12 || want > 0.05; if (settle && (going || far > 1)) { settle = false; const [a, b] = spot('L', x, z, yaw), [c, d] = spot('R', x, z, yaw); g.ph = Math.hypot(F.L.x - a, F.L.z - b) > Math.hypot(F.R.x - c, F.R.z - d) ? ST + 0.001 : ST - 0.499; if (going) { const m = Math.cos(yaw), n = -Math.sin(yaw), side = vx * m + vz * n; g.ph = side < -0.05 ? ST + 0.001 : ST - 0.499; } if (g.ph < 0) g.ph += 1; }
      const L = stair ? 0.65 : clamp(0.72 + 0.50 * v, 0.62, 1.75), T = v > 0.12 ? clamp(L / v, 0.78, 1.5) : 0.95; const amp = going ? clamp(0.30 + v * 0.58, 0, 1.08) : 0; g.a += ((settle ? 0 : amp) - g.a) * (1 - Math.exp(-dt * (amp > g.a ? 7 : 5))); g.turn += (clamp(yr * 0.28, -1, 1) - g.turn) * (1 - Math.exp(-dt * 6));
      if (!settle) { const p0 = g.ph; g.ph += dt / T; if (g.ph >= 1) g.ph -= 1; void p0; }
      let climb = 0;
      for (const s of ['L', 'R']) { const f = F[s]; let u = g.ph + (s === 'L' ? 0 : 0.5); if (u >= 1) u -= 1;
        if (settle || u < ST) { // planted
          if (f.air) { f.air = false; f.x = f.tx; f.y = f.ty; f.z = f.tz; f.yaw = f.tyaw; onStep?.(s, f, v); }
          const k = u / ST, up = f.rise || 0; const strike = up > 0.08 ? 0.02 : up < -0.08 ? -0.32 : 0.30, off = -0.72 * clamp(v / 1.25, 0.25, 1.05) * (stair ? 0.75 : 1); f.pitch = settle ? f.pitch * Math.exp(-dt * 14) : k < 0.16 ? strike * (1 - sm(k / 0.16)) * g.a : k > 0.60 ? off * Math.pow((k - 0.60) / 0.40, 1.7) * Math.min(1, g.a * 1.3) : 0;
        } else {
          if (!f.air) { f.air = true; f.sx = f.x; f.sy = f.y; f.sz = f.z; f.syaw = f.yaw; f.sp = f.pitch; f.tx = f.x; f.ty = f.y; f.tz = f.z; }
          const k = (u - ST) / (1 - ST), left = (1 - u) * T, lead = left + ST * T * 0.46; const [a, b] = spot(s, x + vx * lead, z + vz * lead, yaw + yr * left * 0.6);
          if (k < 0.86) { const q = ground(a, b, y); f.tx = q.x ?? a; f.tz = q.z ?? b; f.ty = q.y; f.st = !!q.stair; f.tyaw = yaw + yr * left * 0.6 + (s === 'L' ? SPLAY : -SPLAY); }
          const d = f.ty - f.sy; f.rise = d; climb += d; const e = mix(k, sm(k), 0.72), ey = d > 0 ? sm(k * 1.55) : sm((k - 0.26) / 0.70), h = 0.035 + 0.055 * clamp(v, 0, 1.4) + (d > 0.08 ? 0.05 : d < -0.08 ? -0.03 : 0);
          f.x = mix(f.sx, f.tx, e); f.z = mix(f.sz, f.tz, e); f.y = f.sy + d * ey + h * Math.sin(Math.PI * Math.pow(k, 0.8)); f.yaw = f.syaw + wrap(f.tyaw - f.syaw) * sm(k);
          const land = d > 0.08 ? 0.05 : d < -0.08 ? -0.34 : 0.28 * clamp(v / 1.2, 0.2, 1); f.pitch = k < 0.45 ? mix(f.sp, 0.04, sm(k / 0.45)) : mix(0.04, land * g.a, sm((k - 0.45) / 0.55)); } }
      if (!settle && !going && !F.L.air && !F.R.air) { let ok = true; for (const s of ['L', 'R']) { const [a, b] = spot(s, x, z, yaw); if (Math.hypot(F[s].x - a, F[s].z - b) > 0.075 || Math.abs(wrap(F[s].yaw - yaw)) > 0.32) ok = false; } if (ok) settle = true; }
      stair = F.L.st || F.R.st ? 1 : 0;
      // the body rides on the feet: on stairs it rises smoothly between treads
      const goal = Math.min(F.L.air ? mix(F.L.sy, F.L.ty, 0.5) : F.L.y, F.R.air ? mix(F.R.sy, F.R.ty, 0.5) : F.R.y) * 0.6 + Math.max(F.L.air ? F.L.ty : F.L.y, F.R.air ? F.R.ty : F.R.y) * 0.4, w = 9; bodyV += ((goal - body) * w * w - 2 * w * bodyV) * dt; body += bodyV * dt; if (Math.abs(goal - body) > 0.9) { body = goal; bodyV = 0; }
      const up = clamp(climb * 4, -1, 1); g.up += (Math.abs(up) - g.up) * (1 - Math.exp(-dt * 6)); const lean = 0.012 + 0.045 * g.a + (up > 0 ? 0.13 * up : 0.02 * up); g.lean += (lean - g.lean) * (1 - Math.exp(-dt * 5)); g.nod += (-0.22 * g.up - g.nod) * (1 - Math.exp(-dt * 4));
      let h = hip0 - 0.006 * g.a - 0.014 * g.a * Math.cos(g.ph * 4 * Math.PI - 0.5) - 0.02 * g.up; const c = Math.cos(yaw), n = Math.sin(yaw);
      for (const s of ['L', 'R']) { const f = F[s], o = g[s], dx = f.x - x, dz = f.z - z; o.x = c * dx - n * dz; o.z = n * dx + c * dz; o.y = f.y - body; o.yaw = wrap(f.yaw - yaw); o.pitch = f.pitch; o.air = f.air;
        if (!f.air) { const lift = f.pitch < 0 ? 0.115 * Math.sin(-f.pitch) : 0, back = f.pitch < 0 ? 0.05 * -f.pitch : 0, r = Math.hypot(o.x - (s === 'L' ? -HALF : HALF), Math.max(0, Math.abs(o.z) - back)), top = o.y + lift + 0.10 + Math.sqrt(Math.max(0.05, legs * legs - r * r)); if (top < h) h = top; } } // never stretch a planted leg
      g.hip += (h - g.hip) * (1 - Math.exp(-dt * 30)); return g; } };
  const ST = 0.61; return api;
}
