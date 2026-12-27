// On foot: get off the bike and look around, seen through his own eyes. Left thumb walks, right thumb looks. Works in the street and inside the house.
const R = 0.22, EYE = 1.66, UP = 0.45, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function createWalk({ ctx, street, keys }) {
  const W = street.walk, ca = W ? Math.cos(W.a) : 1, sa = W ? Math.sin(W.a) : 0, p = { x: 0, y: 0, z: 0, yaw: 0, pitch: -0.05, eye: 0, bob: 0, v: 0 }, mv = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  const loc = (x, z) => { const a = x - W.o[0], b = z - W.o[1]; return [ca * a - sa * b, sa * a + ca * b]; }, wld = (x, z) => [W.o[0] + ca * x + sa * z, W.o[1] - sa * x + ca * z];
  function floor(x, z, y) { // the highest thing he can step on from where he stands
    let h = ctx.heightAt(x, z); if (!W) return h; const [a, b] = loc(x, z), top = y + UP, I = W.inside; if (h > top || (a > I[0] && a < I[1] && b > I[2] && b < I[3])) h = -99; // indoors the garden's own ground does not count
    for (const f of W.floors) if (a > f[0] && a < f[1] && b > f[2] && b < f[3] && f[4] <= top && f[4] > h) h = f[4];
    for (const f of W.ramps) if (a > f[0] && a < f[1] && b > f[2] && b < f[3]) { const q = f[4] + (f[5] - f[4]) * (a - f[0]) / (f[1] - f[0]); if (q <= top + 0.1 && q > h) h = q; }
    return h; }
  const out = (o, x0, x1, z0, z1) => { // push a circle out of a box
    const cx = clamp(o[0], x0, x1), cz = clamp(o[1], z0, z1), dx = o[0] - cx, dz = o[1] - cz, d = Math.hypot(dx, dz);
    if (d >= R) return; if (d > 1e-5) { o[0] = cx + dx / d * R; o[1] = cz + dz / d * R; return; }
    const l = o[0] - x0, r = x1 - o[0], u = o[1] - z0, w = z1 - o[1], m = Math.min(l, r, u, w); if (m === l) o[0] = x0 - R; else if (m === r) o[0] = x1 + R; else if (m === u) o[1] = z0 - R; else o[1] = z1 + R; };
  function solve() {
    if (W) { const q = loc(p.x, p.z); for (let k = 0; k < 2; k++) for (const w of W.walls) if (p.y + 1.7 > w[4] && p.y + 0.25 < w[5]) out(q, w[0], w[1], w[2], w[3]); if (!W.open) { const d = W.door; if (p.y > -1) out(q, d[0] - 0.95, d[0] + 0.95, d[1] - 0.05, d[1] + 0.05); } [p.x, p.z] = wld(q[0], q[1]); }
    for (const c of ctx.colliders) { if (c.bikeOnly || Math.abs(c.x - p.x) > 40 || Math.abs(c.z - p.z) > 40) continue; const a = Math.cos(c.ry || 0), b = Math.sin(c.ry || 0), dx = p.x - c.x, dz = p.z - c.z, q = [a * dx - b * dz, b * dx + a * dz], q0 = q[0], q1 = q[1]; out(q, -c.hw, c.hw, -c.hd, c.hd); if (q[0] !== q0 || q[1] !== q1) { p.x = c.x + a * q[0] + b * q[1]; p.z = c.z - b * q[0] + a * q[1]; } }
    street.bounds.solve ? street.bounds.solve(p, 0.6) : (p.x = clamp(p.x, street.bounds.minX, street.bounds.maxX), p.z = clamp(p.z, street.bounds.minZ, street.bounds.maxZ)); }
  // ---------- thumbs ----------
  const pad = document.createElement('div'); pad.id = 'walk'; pad.innerHTML = '<div class="ring"><i></i></div><button id="onBike" class="go">Get on</button>'; document.body.append(pad);
  const ring = pad.firstChild, dot = ring.firstChild, on = pad.lastChild; let L = null, Rr = null;
  pad.addEventListener('pointerdown', (e) => { if (e.target === on) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (e.clientX < innerWidth * 0.45 && !L) { L = { id: e.pointerId, x: e.clientX, y: e.clientY }; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; ring.classList.add('held'); } else if (!Rr) Rr = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  pad.addEventListener('pointermove', (e) => { if (L && e.pointerId === L.id) { const dx = e.clientX - L.x, dy = e.clientY - L.y, d = Math.hypot(dx, dy), k = Math.min(1, d / 52) / (d || 1); mv.x = dx * k; mv.y = dy * k; dot.style.transform = `translate(${mv.x * 40}px,${mv.y * 40}px)`; } else if (Rr && e.pointerId === Rr.id) { p.yaw -= (e.clientX - Rr.x) * 0.0052; p.pitch = clamp(p.pitch - (e.clientY - Rr.y) * 0.0042, -1.25, 1.2); Rr.x = e.clientX; Rr.y = e.clientY; } });
  const lift = (e) => { if (L && e.pointerId === L.id) { L = null; mv.x = mv.y = 0; dot.style.transform = ''; ring.classList.remove('held'); ring.style.left = ring.style.top = ''; } if (Rr && e.pointerId === Rr.id) Rr = null; }; pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  // ---------- the front doors swing open when he comes near ----------
  let swing = 0; const doors = street.doors || [];
  function doorsTick(dt) { if (!W || !doors.length) return; const q = loc(p.x, p.z), near = p.y > -1 && Math.hypot(q[0] - W.door[0], q[1] - W.door[1]) < 2.1; swing += ((near ? 1 : 0) - swing) * (1 - Math.exp(-dt * 3.2)); W.open = swing > 0.55; for (const d of doors) d.g.rotation.y = d.d * swing * 1.75; }
  const api = { p, active: false, wld, loc, floor,
    start(x, z, yaw, y) { api.active = true; p.x = x; p.z = z; p.yaw = yaw; p.pitch = -0.04; p.y = floor(x, z, y ?? ctx.heightAt(x, z) + 0.3); p.eye = p.y + EYE; p.v = 0; document.body.classList.add('walking'); },
    stop() { api.active = false; mv.x = mv.y = 0; L = Rr = null; document.body.classList.remove('walking'); },
    update(dt, bike) {
      let ix = mv.x + (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), iy = mv.y + (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
      const m = Math.min(1, l), sp = (keys.shift ? 3.4 : 1.1 + 1.0 * m) * m; p.v += (sp - p.v) * (1 - Math.exp(-dt * 9)); if (l > 0.02) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = p.v * dt / Math.max(l > 1 ? 1 : l, 1e-3); let dx = (ix * c + iy * s) * k, dz = (-ix * s + iy * c) * k; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12)); for (let i = 0; i < n; i++) { const ox = p.x, oz = p.z; p.x += dx / n; p.z += dz / n; solve(); const h = floor(p.x, p.z, p.y); if (h > p.y + UP + 0.12 || h < -90) { p.x = ox; p.z = oz; } else p.y = h; } }
      doorsTick(dt); p.bob += p.v * dt * 4.6; p.eye += (p.y + EYE - p.eye) * (1 - Math.exp(-dt * 12));
      const b = bike.state; on.classList.toggle('on', Math.hypot(b.x - p.x, b.z - p.z) < 2.6 && Math.abs(p.y - ctx.heightAt(b.x, b.z)) < 1);
    },
    view(cam) { const s = Math.min(1, p.v / 1.6); cam.position.set(p.x + Math.cos(p.yaw) * Math.sin(p.bob * 0.5) * 0.012 * s, p.eye + Math.sin(p.bob) * 0.016 * s, p.z - Math.sin(p.yaw) * Math.sin(p.bob * 0.5) * 0.012 * s); cam.rotation.set(p.pitch, p.yaw, 0, 'YXZ'); },
    onBike(f) { on.onclick = f; } };
  return api;
}
