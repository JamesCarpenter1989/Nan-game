// On foot: he gets off the bike and walks, seen from behind (or through his own eyes). Left thumb walks, right thumb looks round. Works in the street and inside the house.
import { createGait } from '../src/player2/gait.js';
const R = 0.22, EYE = 1.62, UP = 0.45, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (dt, k) => 1 - Math.exp(-dt * k);
export function createWalk({ ctx, street, keys, rider, bike, scene, onRide }) {
  const W = street.walk, ca = W ? Math.cos(W.a) : 1, sa = W ? Math.sin(W.a) : 0, p = { x: 0, y: 0, z: 0, yaw: 0, pitch: -0.05, eye: 0, bob: 0, v: 0, face: 0 }, mv = { x: 0, y: 0 };
  const loc = (x, z) => { const a = x - W.o[0], b = z - W.o[1]; return [ca * a - sa * b, sa * a + ca * b]; }, wld = (x, z) => [W.o[0] + ca * x + sa * z, W.o[1] - sa * x + ca * z];
  const inBox = (I, a, b, g = 0) => a > I[0] - g && a < I[1] + g && b > I[2] - g && b < I[3] + g;
  function floor(x, z, y) { // the highest thing he can step on from where he stands
    let h = ctx.heightAt(x, z); if (!W) return h; const [a, b] = loc(x, z), top = y + UP; if (h > top || inBox(W.inside, a, b)) h = -99; // indoors the garden's own ground does not count
    for (const f of W.floors) if (inBox(f, a, b) && f[4] <= top && f[4] > h) h = f[4];
    for (const f of W.ramps) if (inBox(f, a, b)) { const q = f[4] + (f[5] - f[4]) * (a - f[0]) / (f[1] - f[0]); if (q <= top + 0.1 && q > h) h = q; }
    return h; }
  // where a foot can land: on the stairs that is the middle of a real tread
  const TR = W?.treads || { p: 0.325, c: 0.17, h: 0.245, t: 0.02 };
  function tread(x, z, y) { if (W) { const [a, b] = loc(x, z); for (const f of W.ramps) if (a > f[0] - 0.02 && a < f[1] && b > f[2] && b < f[3]) { const i = Math.floor((f[1] - a) / TR.p), n = Math.round((f[1] - f[0]) / TR.p), hy = f[5] - TR.h * (i + 1) + TR.t; if (i >= n || Math.abs(hy - y) > 0.95) break; const c = f[1] - TR.c - i * TR.p, dir = Math.sin(p.face) * -ca - Math.cos(p.face) * -sa, q = wld(c - Math.sign(dir || 1) * 0.02, b); return { y: hy, x: q[0], z: q[1], stair: 1 }; } }
    const h = floor(x, z, y); return { y: h < -90 ? y : h }; }
  const Y0 = W?.y0 || 0; const gait = createGait({ ground: tread });
  const out = (o, x0, x1, z0, z1) => { // push a circle out of a box
    const cx = clamp(o[0], x0, x1), cz = clamp(o[1], z0, z1), dx = o[0] - cx, dz = o[1] - cz, d = Math.hypot(dx, dz);
    if (d >= R) return; if (d > 1e-5) { o[0] = cx + dx / d * R; o[1] = cz + dz / d * R; return; }
    const l = o[0] - x0, r = x1 - o[0], u = o[1] - z0, w = z1 - o[1], m = Math.min(l, r, u, w); if (m === l) o[0] = x0 - R; else if (m === r) o[0] = x1 + R; else if (m === u) o[1] = z0 - R; else o[1] = z1 + R; };
  function solve() {
    if (W) { const q = loc(p.x, p.z); for (let k = 0; k < 2; k++) for (const w of W.walls) if (p.y + 1.7 > w[4] && p.y + 0.25 < w[5]) out(q, w[0], w[1], w[2], w[3]); if (!W.open) { const d = W.door; if (p.y > Y0 - 1) out(q, d[0] - 0.95, d[0] + 0.95, d[1] - 0.05, d[1] + 0.05); } [p.x, p.z] = wld(q[0], q[1]); }
    for (const c of ctx.colliders) { if (c.bikeOnly || Math.abs(c.x - p.x) > 40 || Math.abs(c.z - p.z) > 40) continue; const a = Math.cos(c.ry || 0), b = Math.sin(c.ry || 0), dx = p.x - c.x, dz = p.z - c.z, q = [a * dx - b * dz, b * dx + a * dz], q0 = q[0], q1 = q[1]; out(q, -c.hw, c.hw, -c.hd, c.hd); if (q[0] !== q0 || q[1] !== q1) { p.x = c.x + a * q[0] + b * q[1]; p.z = c.z - b * q[0] + a * q[1]; } }
    { const s = bike.state, c = Math.cos(s.heading), n = Math.sin(s.heading), dx = p.x - s.x, dz = p.z - s.z; if (Math.abs(p.y - ctx.heightAt(s.x, s.z)) < 1) { const q = [c * dx - n * dz, n * dx + c * dz], a = q[0], b = q[1]; out(q, -0.10, 0.10, -0.62, 0.95); if (q[0] !== a || q[1] !== b) { p.x = s.x + c * q[0] + n * q[1]; p.z = s.z - n * q[0] + c * q[1]; } } } // his own bike
    street.bounds.solve ? street.bounds.solve(p, 0.6) : (p.x = clamp(p.x, street.bounds.minX, street.bounds.maxX), p.z = clamp(p.z, street.bounds.minZ, street.bounds.maxZ)); }
  // ---------- thumbs ----------
  const pad = document.createElement('div'); pad.id = 'walk'; pad.innerHTML = '<div class="ring"><i></i></div><button id="eyeBtn" aria-label="Through my eyes"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16c4-6.4 8.300-9.500 13-9.500S25 9.600 29 16c-4 6.400-8.300 9.500-13 9.500S7 22.400 3 16Z"/><circle cx="16" cy="16" r="4.200"/></svg></button><button id="onBike" class="go">Get on</button>'; document.body.append(pad);
  const ring = pad.querySelector('.ring'), dot = ring.firstChild, on = pad.querySelector('#onBike'), eyeB = pad.querySelector('#eyeBtn'); let L = null, Rr = null, eyes = false, idle = 9;
  pad.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (e.clientX < innerWidth * 0.45 && !L) { L = { id: e.pointerId, x: e.clientX, y: e.clientY }; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; ring.classList.add('held'); } else if (!Rr) Rr = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  pad.addEventListener('pointermove', (e) => { if (L && e.pointerId === L.id) { const dx = e.clientX - L.x, dy = e.clientY - L.y, d = Math.hypot(dx, dy), k = Math.min(1, d / 52) / (d || 1); mv.x = dx * k; mv.y = dy * k; dot.style.transform = `translate(${mv.x * 40}px,${mv.y * 40}px)`; } else if (Rr && e.pointerId === Rr.id) { p.yaw -= (e.clientX - Rr.x) * 0.0056; p.pitch = clamp(p.pitch - (e.clientY - Rr.y) * 0.0042, eyes ? -1.25 : -0.95, eyes ? 1.2 : 0.55); Rr.x = e.clientX; Rr.y = e.clientY; idle = 0; } });
  const lift = (e) => { if (L && e.pointerId === L.id) { L = null; mv.x = mv.y = 0; dot.style.transform = ''; ring.classList.remove('held'); ring.style.left = ring.style.top = ''; } if (Rr && e.pointerId === Rr.id) Rr = null; }; pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  eyeB.onclick = () => { eyes = !eyes; eyeB.classList.toggle('sel', eyes); if (eyes) p.yaw = p.face; else p.pitch = clamp(p.pitch, -0.95, 0.55); };
  // ---------- the front doors swing open when he comes near ----------
  let swing = 0; const doors = street.doors || [];
  function doorsTick(dt) { if (!W || !doors.length) return; const q = loc(p.x, p.z), near = p.y > Y0 - 1 && Math.hypot(q[0] - W.door[0], q[1] - W.door[1]) < 2.1; swing += ((near ? 1 : 0) - swing) * ease(dt, 3.2); W.open = swing > 0.55; for (const d of doors) d.g.rotation.y = d.d * swing * 1.75; }
  const doorAt = W ? doors.map((d) => loc(d.g.position.x, d.g.position.z)[0]) : [];
  // ---------- the camera behind him never goes through a wall, a floor or the ground ----------
  function blocked(x, y, z, y0) {
    if (y < ctx.heightAt(x, z) + 0.22 && !(W && inBox(W.inside, ...loc(x, z)))) return true;
    if (W) { const [a, b] = loc(x, z), g = 0.13; for (const w of W.walls) if (y > w[4] - 0.05 && y < w[5] + 0.08 && a > w[0] - g && a < w[1] + g && b > w[2] - g && b < w[3] + g) return true;
      if (inBox(W.inside, a, b, 0.1)) { const F = W.ramps[0]?.[5] ?? 0.34; if (y > F + 2.30) return true; const well = W.ramps.some((f) => inBox(f, a, b, -0.05)); if (!well && y0 < F - 0.2 && y > F - 0.42) return true; if (!well && y0 > F && y < F + 0.15) return true; if (y < W.ramps[0][4] + 0.12) return true; }
      if (!W.open && y0 > Y0 - 1 && Math.abs(a - W.door[0]) < 1.05 && Math.abs(b - W.door[1]) < 0.16) return true;
      if (swing > 0.05 && y0 > Y0 - 1) for (const q of doorAt) if (Math.abs(a - q) < 0.24 && b > W.door[1] - 0.05 && b < W.door[1] + 1.05) return true; } // the open leaves
    for (const c of ctx.colliders) { if (c.bikeOnly || c.hw * c.hd < 0.8 || Math.abs(c.x - x) > 30 || Math.abs(c.z - z) > 30) continue; const a = Math.cos(c.ry || 0), b = Math.sin(c.ry || 0), dx = x - c.x, dz = z - c.z; if (Math.abs(a * dx - b * dz) < c.hw + 0.12 && Math.abs(b * dx + a * dz) < c.hd + 0.12 && (c.hw * c.hd > 6 || y < 1.6)) return true; }
    return false; }
  let dist = 2.8, side = 0.3, veer = 0, sk = 0, hy = 0, act = null, actT = 0; // act: 'off' | 'on' the bike
  const DUR = 1.75, gr = rider?.group, api = { p, active: false, wld, loc, floor, gait, get busy() { return !!act; }, get eyes() { return eyes; }, set eyes(v) { eyes = v; },
    start(x, z, yaw, y) { api.active = true; act = null; p.x = x; p.z = z; p.yaw = p.face = yaw; p.pitch = -0.12; p.y = floor(x, z, y ?? ctx.heightAt(x, z) + 0.3); p.eye = p.y + EYE; p.v = 0; hy = p.y; gait.reset(x, p.y, z, yaw); if (gr) { rider.setPose('stand'); scene.add(gr); } document.body.classList.add('walking'); place(0); },
    off() { // swing the leg over and stand beside it
      const s = bike.state, c = Math.cos(s.heading), n = Math.sin(s.heading), o = rider.poser.OFF; api.start(s.x + c * o.x + n * o.z, s.z - n * o.x + c * o.z, s.heading, ctx.heightAt(s.x, s.z) + 0.3); act = 'off'; actT = 0; dist = 4.2; },
    on() { if (act) return; act = 'go'; actT = 0; },
    stop() { api.active = false; act = null; mv.x = mv.y = 0; L = Rr = null; document.body.classList.remove('walking'); },
    update(dt) {
      const b = bike.state; idle += dt; doorsTick(dt);
      if (act === 'off' || act === 'on') { actT += dt / DUR; const k = act === 'off' ? Math.min(1, actT) : Math.max(0, 1 - actT); gr.position.set(b.x, ctx.heightAt(b.x, b.z), b.z); gr.rotation.set(0, b.heading, 0); rider.update(dt, { speed: 0, mount: k });
        if (actT >= 1) { if (act === 'on') { act = null; onRide(); return; } act = null; const g = Math.cos(b.heading), n = Math.sin(b.heading), put = (s, x, z, w) => { const X = b.x + g * x + n * z, Z = b.z - n * x + g * z; gait.take(s, X, tread(X, Z, p.y).y, Z, b.heading + w); }; put('L', -0.55, 0.10, 0.16); put('R', -0.38, 0.10, -0.12); }
        return; }
      let ix = mv.x + (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), iy = mv.y + (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0), m = Math.min(1, Math.hypot(ix, iy)), dir = m > 0.05 ? Math.atan2(-ix, -iy) + p.yaw : p.face;
      if (act === 'go') { // walk the last step to the left side of the bike, turn to face forwards, then swing the leg over
        const o = rider.poser.OFF, c = Math.cos(b.heading), n = Math.sin(b.heading), tx = b.x + c * o.x + n * o.z, tz = b.z - n * o.x + c * o.z, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); actT += dt; if (d < 0.10 || actT > 5) { p.x += dx * ease(dt, 10); p.z += dz * ease(dt, 10); p.face += wrap(b.heading - p.face) * ease(dt, 7); m = 0; dir = p.face; if (Math.abs(wrap(b.heading - p.face)) < 0.08 && d < 0.04 || actT > 6.5) { act = 'on'; actT = 0; p.x = tx; p.z = tz; } } else { let gx = tx, gz = tz; const q = c * (p.x - b.x) - n * (p.z - b.z), w = n * (p.x - b.x) + c * (p.z - b.z); if (q > -0.25) { const e = w < 0.2 ? -1.35 : 1.6; gx = b.x + c * (q > 0.2 && Math.abs(w) < Math.abs(e) - 0.2 ? 0.7 : -0.6) + n * e; gz = b.z - n * (q > 0.2 && Math.abs(w) < Math.abs(e) - 0.2 ? 0.7 : -0.6) + c * e; } dir = Math.atan2(-(gx - p.x), -(gz - p.z)); m = clamp(d * 1.4, 0.35, 0.7); } }
      // how fast: a stroll with a light thumb, brisk with a full one; careful on steps
      let want = m > 0.05 ? (keys.shift ? 2.2 : 0.55 + 1.15 * m) : 0; if (want) { const fx = -Math.sin(p.face), fz = -Math.cos(p.face), t = tread(p.x + fx * 0.30, p.z + fz * 0.30, p.y), here = tread(p.x, p.z, p.y); if (t.stair || here.stair) want = Math.min(want, 0.70); else if (Math.abs(t.y - here.y) > 0.13) want = Math.min(want, 1.0); }
      let mx, mz; if (eyes && !act) { p.face = p.yaw; p.v += (want - p.v) * ease(dt, 9); mx = -Math.sin(dir); mz = -Math.cos(dir); } else { const e = wrap(dir - p.face), al = Math.max(0, Math.cos(e)); if (m > 0.05) p.face += clamp(e * ease(dt, 7), -dt * 4.6, dt * 4.6); p.v += (want * (0.25 + 0.75 * al * al) * (Math.abs(e) > 1.9 ? 0 : 1) - p.v) * ease(dt, want > p.v ? 6 : 9); mx = -Math.sin(p.face); mz = -Math.cos(p.face); }
      if (p.v > 0.01) { const k = p.v * dt, n = Math.max(1, Math.ceil(k / 0.10)); for (let i = 0; i < n; i++) { const ox = p.x, oz = p.z; p.x += mx * k / n; p.z += mz * k / n; solve(); const h = floor(p.x, p.z, p.y); if (h > p.y + UP + 0.12 || h < p.y - 1.1) { p.x = ox; p.z = oz; } else p.y = h; } }
      if (!Rr && idle > 1.4 && m > 0.05 && !eyes) p.yaw += wrap(p.face - p.yaw) * ease(dt, 0.9 * Math.max(0, Math.cos(wrap(p.face - p.yaw) * 0.5) - 0.25)); // the camera drifts round behind him when he is left to walk
      place(dt, want); p.bob += p.v * dt * 4.6; p.eye += (gait.body + EYE - p.eye) * ease(dt, 12);
      on.classList.toggle('on', !act && Math.hypot(b.x - p.x, b.z - p.z) < 2.6 && Math.abs(p.y - ctx.heightAt(b.x, b.z)) < 1);
    },
    view(cam, dt = 0.016) {
      if (gr) gr.visible = true; const riding = act === 'off' || act === 'on', b = bike.state, bx = riding ? (b.x + p.x) / 2 : p.x, bz = riding ? (b.z + p.z) / 2 : p.z, by = gait.body; sk += ((!riding && gait.stair ? 1 : 0) - sk) * ease(dt, 2.6); hy += (by - hy) * ease(dt, 8);
      if (eyes && !riding) { if (gr) gr.visible = false; const s = Math.min(1, p.v / 1.6); cam.position.set(p.x + Math.cos(p.yaw) * Math.sin(p.bob * 0.5) * 0.012 * s, p.eye + Math.sin(p.bob) * 0.014 * s, p.z - Math.sin(p.yaw) * Math.sin(p.bob * 0.5) * 0.012 * s); cam.rotation.set(p.pitch, p.yaw, 0, 'YXZ'); return; }
      const inside = W && inBox(W.inside, ...loc(p.x, p.z), 0.2), want = riding ? 3.9 : (inside ? 2.05 : 3.0) * (1 - 0.28 * sk), ty = hy + 1.42 + 0.28 * sk, off = riding || sk > 0.4 ? 0 : inside ? 0.26 : 0.34, y0 = hy + 1.4, pt = p.pitch - 0.42 * sk, cp = Math.cos(pt), sp = Math.sin(pt);
      const reach = (w, o0) => { const sy = Math.sin(w), cy = Math.cos(w), x = bx + cy * o0, z = bz - sy * o0; let d = 0.25; for (; d < want; d += 0.09) if (blocked(x + sy * cp * d, ty - sp * d, z + cy * cp * d, y0)) return d - 0.12; return want; };
      let turn = 0, d = 0; for (const t of [0, 0.22, -0.22, 0.45, -0.45, 0.75, -0.75, 1.1, -1.1]) { const q = reach(p.yaw + t, t ? 0 : side); if (q > d + 0.12) { d = q; turn = t; } if (d > Math.min(want, 1.35)) break; } // in a tight spot it looks for a better angle by itself
      veer += (turn - veer) * ease(dt, 5); const yw = p.yaw + veer, sy = Math.sin(yw), cy = Math.cos(yw); let o = off; for (; o > 0.01; o -= 0.06) if (!blocked(bx + cy * o, ty, bz - sy * o, y0)) break; side += (Math.max(0, turn ? 0 : o) - side) * ease(dt, 8); const tx = bx + cy * side, tz = bz - sy * side; d = Math.max(d, 0.2); { const q = reach(yw, side); d = Math.min(want, Math.max(q, 0.2)); } d = clamp(d, 0.2, want); dist += (d - dist) * (d < dist ? ease(dt, 26) : ease(dt, 3)); if (dist > d + 0.15) dist = d + 0.15;
      if (gr && dist < 0.62) gr.visible = false; cam.position.set(tx + sy * cp * dist, ty - sp * dist + 0.04, tz + cy * cp * dist); cam.rotation.set(pt - 0.02, yw, 0, 'YXZ'); },
    onBike(f) { on.onclick = f; } };
  function place(dt, want = 0) { const g = gait.update(dt, p.x, p.y, p.z, p.face, want); if (!gr) return; gr.position.set(p.x, gait.body, p.z); gr.rotation.set(0, p.face, 0); if (dt) rider.update(dt, { speed: p.v * 0.4, gait: g }); }
  return api;
}
