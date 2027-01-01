// On foot: the view moves into his own eyes, then he gets off the bike. Left stick walks (forwards, back, sidestep), a swipe anywhere else looks round. Works in the street and inside the house.
import { createGait } from '../src/player2/gait.js';
import { nearBoxes } from '../src/core/near.js';
const R = 0.18, EYE = 1.62, UP = 0.45, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (dt, k) => 1 - Math.exp(-dt * k);
export function createWalk({ ctx, street, keys, rider, bike, scene, onRide, rest = () => ({ d: 4.8, h: 1.9, look: 1.15 }) }) {
  const boxes = nearBoxes(ctx.colliders);
  const PLACES = street.walks || [street.walk].filter(Boolean); let W = PLACES[0], ca = W ? Math.cos(W.a) : 1, sa = W ? Math.sin(W.a) : 0; const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: -0.05, eye: 0, bob: 0, v: 0, face: 0 }, mv = { x: 0, y: 0 }, vel = { x: 0, z: 0 }; let turnY = 0, turnP = 0; // what is left to turn, from the swipes
  const loc = (x, z) => { const a = x - W.o[0], b = z - W.o[1]; return [ca * a - sa * b, sa * a + ca * b]; }, wld = (x, z) => [W.o[0] + ca * x + sa * z, W.o[1] - sa * x + ca * z];
  const inBox = (I, a, b, g = 0) => a > I[0] - g && a < I[1] + g && b > I[2] - g && b < I[3] + g;
  const low = () => W ? Math.max(...W.floors.filter((f) => f[4] < W.ramps[0][4] + 0.3 && inBox(W.inside, f[0] + 0.3, f[2] + 0.3)).map((f) => f[3])) - 0.02 : 0;
  let LOW = low();
  function near(x, z) { // more than one place to walk into (his house, the cafes): the rules of the nearest one count
    if (PLACES.length < 2) return; let K = W, d = 1e9; for (const q of PLACES) { const e = Math.hypot(x - q.o[0], z - q.o[1]); if (e < d) { d = e; K = q; } } if (K === W) return; for (const t of doors) t.g.rotation.y = 0;
    W = K; ca = Math.cos(W.a); sa = Math.sin(W.a); LOW = low(); TR = W.treads || TR0; Y0 = W.y0 || 0; doors = all.filter((t) => !t.W || t.W === W); doorAt = doors.map((t) => loc(t.g.position.x, t.g.position.z)[0]); swing = 0; W.open = false; }
  function floor(x, z, y) { // the highest thing he can step on from where he stands
    let h = ctx.heightAt(x, z); if (x > -262 && z < (x > -30 ? -372 : -690) && street.floorAt) h = Math.max(h, street.floorAt(x, z, y + UP)); if (!W) return h; const [a, b] = loc(x, z), top = y + UP; const under = y < W.ramps[0][4] + 1.2 && b > LOW; if (h > top || (inBox(W.inside, a, b) && !under)) h = -99; // indoors the garden's own ground does not count (the lower floor stops short of the upper one: past its doors it is garden)
    for (const f of W.floors) if (inBox(f, a, b) && f[4] <= top && f[4] > h) h = f[4];
    for (const f of W.ramps) if (inBox(f, a, b)) { const q = f[4] + (f[5] - f[4]) * (a - f[0]) / (f[1] - f[0]); if (q <= top + 0.1 && q > h) h = q; }
    return h; }
  // where a foot can land: on the stairs that is the middle of a real tread
  const TR0 = { p: 0.325, c: 0.17, h: 0.245, t: 0.02 }; let TR = W?.treads || TR0;
  function tread(x, z, y) { if (W) { const [a, b] = loc(x, z); for (const f of W.ramps) if (a > f[0] - 0.02 && a < f[1] && b > f[2] && b < f[3]) { const i = Math.floor((f[1] - a) / TR.p), n = Math.round((f[1] - f[0]) / TR.p), hy = f[5] - TR.h * (i + 1) + TR.t; if (i >= n || Math.abs(hy - y) > 0.95) break; const c = f[1] - TR.c - i * TR.p, dir = Math.sin(p.face) * -ca - Math.cos(p.face) * -sa, q = wld(c - Math.sign(dir || 1) * 0.02, b); return { y: hy, x: q[0], z: q[1], stair: 1 }; } }
    const h = floor(x, z, y); return { y: h < -90 ? y : h }; }
  let Y0 = W?.y0 || 0; const gait = createGait({ ground: tread });
  const out = (o, x0, x1, z0, z1) => { // push a circle out of a box
    const cx = clamp(o[0], x0, x1), cz = clamp(o[1], z0, z1), dx = o[0] - cx, dz = o[1] - cz, d = Math.hypot(dx, dz);
    if (d >= R) return; if (d > 1e-5) { o[0] = cx + dx / d * R; o[1] = cz + dz / d * R; return; }
    const l = o[0] - x0, r = x1 - o[0], u = o[1] - z0, w = z1 - o[1], m = Math.min(l, r, u, w); if (m === l) o[0] = x0 - R; else if (m === r) o[0] = x1 + R; else if (m === u) o[1] = z0 - R; else o[1] = z1 + R; };
  function solve() {
    if (W) { const q = loc(p.x, p.z); for (let k = 0; k < 2; k++) for (const w of W.walls) if (p.y + 1.7 > w[4] && p.y + 0.25 < w[5]) out(q, w[0], w[1], w[2], w[3]); if (!W.open) { const d = W.door; if (p.y > Y0 - 1) out(q, d[0] - 0.95, d[0] + 0.95, d[1] - 0.05, d[1] + 0.05); } [p.x, p.z] = wld(q[0], q[1]); }
    for (const c of boxes(p.x, p.z)) { if (c.bikeOnly || Math.abs(c.x - p.x) > 40 || Math.abs(c.z - p.z) > 40) continue; const a = Math.cos(c.ry || 0), b = Math.sin(c.ry || 0), dx = p.x - c.x, dz = p.z - c.z, q = [a * dx - b * dz, b * dx + a * dz], q0 = q[0], q1 = q[1]; out(q, -c.hw, c.hw, -c.hd, c.hd); if (q[0] !== q0 || q[1] !== q1) { p.x = c.x + a * q[0] + b * q[1]; p.z = c.z - b * q[0] + a * q[1]; } }
    { const s = bike.state, c = Math.cos(s.heading), n = Math.sin(s.heading), dx = p.x - s.x, dz = p.z - s.z; if (Math.abs(p.y - ctx.heightAt(s.x, s.z)) < 1) { const q = [c * dx - n * dz, n * dx + c * dz], a = q[0], b = q[1]; out(q, -0.10, 0.10, -0.62, 0.95); if (q[0] !== a || q[1] !== b) { p.x = s.x + c * q[0] + n * q[1]; p.z = s.z - n * q[0] + c * q[1]; } } } // his own bike
    street.bounds.solve ? street.bounds.solve(p, 0.6) : (p.x = clamp(p.x, street.bounds.minX, street.bounds.maxX), p.z = clamp(p.z, street.bounds.minZ, street.bounds.maxZ)); }
  // ---------- thumbs ----------
  const pad = document.createElement('div'); pad.id = 'walk'; pad.innerHTML = '<svg class="dial" id="goRing" viewBox="-80 -80 160 160" width="160" height="160"></svg><button id="onBike" class="go">Get on</button>'; document.body.append(pad);
  // the dial, as James chose it: the steering fan bent into a circle, his two footprints stepping inside it
  const C = '#fffaf0', A = '#ffb54a', dialE = pad.querySelector('#goRing'), svg = (p, t, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const ticks = Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, l = i % 6 ? 10 : 16, s = Math.sin(a), c = -Math.cos(a), d = `M${((62 - l / 2) * s).toFixed(1)} ${((62 - l / 2) * c).toFixed(1)}L${((62 + l / 2) * s).toFixed(1)} ${((62 + l / 2) * c).toFixed(1)}`, g = svg(dialE, 'g', { fill: 'none', 'stroke-linecap': 'round', stroke: C }); svg(g, 'path', { d, stroke: '#120e0a', 'stroke-opacity': 0.3, 'stroke-width': 7.6 }); svg(g, 'path', { d, 'stroke-width': 4.6 }); return { g, a, rest: i % 6 ? 0.45 : 0.95, on: null }; });
  const shoe = (m) => { const g = svg(dialE, 'g', { fill: C, stroke: '#120e0a', 'stroke-opacity': 0.35, 'stroke-width': 2.6, 'paint-order': 'stroke' }), q = svg(g, 'g', { transform: `scale(${m * 1.25} 1.25)` }); svg(q, 'path', { d: 'M-7.5 -13C-7.5 -24 8 -25 8.5 -13C9 -5 6 -2 5.5 3H-4.5C-5 -3 -7.5 -6 -7.5 -13Z' }); svg(q, 'path', { d: 'M-4.5 8H5.5C6.5 18 -5 18 -4.5 8Z' }); return g; }, shoes = [shoe(-1), shoe(1)]; let dialK = 0, dialX = 0, dialY = 0, lit = null;
  function drawDial(dt) {
    const [x, y, q] = dead(mv, 0.10), g = 1 - Math.exp(-dt * 14), a = Math.atan2(x, -y); dialK += (Math.min(1, p.v / 1.3) - dialK) * g; dialX += (x * q - dialX) * g; dialY += (y * q - dialY) * g;
    for (const t of ticks) { const d = Math.abs(wrap(t.a - a)), on = q > 0 && d < 0.30 + 0.42 * q, s = on ? 'on' : q ? 'dim' : 'rest'; if (t.on === s) continue; t.on = s; t.g.setAttribute('stroke', on ? A : C); t.g.style.opacity = on ? 1 : q ? 0.4 : t.rest; }
    const go = q > 0; if (lit !== go) { lit = go; for (const s of shoes) s.setAttribute('fill', go ? A : C); }
    const turn = dialX * 52, step = Math.sin(p.bob * Math.PI * 2) * 9 * dialK, back = dialY > 0 ? -1 : 1; // feet step in time with his real stride; walking backwards the toes still point ahead
    for (let i = 0; i < 2; i++) { const tr = `translate(${(dialX * 9).toFixed(1)} ${(dialY * 9).toFixed(1)}) rotate(${turn.toFixed(1)}) translate(${i ? 13 : -13} ${(4 + (i ? step : -step) * back).toFixed(1)}) rotate(${i ? 6 : -6})`; if (shoes[i]._t !== tr) shoes[i].setAttribute('transform', shoes[i]._t = tr); }
  }
  const on = pad.querySelector('#onBike'), stick = (ring, out) => { let t = null; const size = 52; return { get id() { return t?.id; },
    down(e) { t = { id: e.pointerId, x: e.clientX, y: e.clientY }; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; ring.style.right = 'auto'; ring.classList.add('held'); },
    move(e) { const dx = e.clientX - t.x, dy = e.clientY - t.y, d = Math.hypot(dx, dy), k = Math.min(1, d / size) / (d || 1); out.x = dx * k; out.y = dy * k; if (d > size * 1.5) { const q = (d - size * 1.5) / d; t.x += dx * q; t.y += dy * q; } }, // a thumb that wanders off drags the stick's middle along, so it always answers at once
    up() { t = null; out.x = out.y = 0; ring.classList.remove('held'); ring.style.left = ring.style.top = ring.style.right = ''; } }; };
  const goS = stick(pad.querySelector('#goRing'), mv), eyesOn = new Map(), drop = () => { goS.up(); eyesOn.clear(); };
  pad.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (goS.id === undefined && e.clientX < Math.min(innerWidth * 0.48, 260) && e.clientY > innerHeight - Math.min(innerHeight * 0.6, 330)) goS.down(e); else eyesOn.set(e.pointerId, [e.clientX, e.clientY]); }); // the corner by the stick walks, everywhere else looks
  pad.addEventListener('pointermove', (e) => { if (goS.id === e.pointerId) goS.move(e); const o = eyesOn.get(e.pointerId); if (!o) return; const k = 0.0062 * LOOK[look]; turnY -= (e.clientX - o[0]) * k; turnP -= (e.clientY - o[1]) * k * 0.8; o[0] = e.clientX; o[1] = e.clientY; });
  const lift = (e) => { if (goS.id === e.pointerId) goS.up(); eyesOn.delete(e.pointerId); }; pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift); addEventListener('blur', drop);
  // the middle of a stick does nothing, and it grows evenly from there in every direction
  const dead = (o, lo) => { const m = Math.hypot(o.x, o.y); if (m < lo) return [0, 0, 0]; const k = Math.min(1, (m - lo) / (0.97 - lo)); return [o.x / m, o.y / m, k]; };
  // ---------- the two choices in Settings ----------
  const saved = (k, v) => { try { if (v === undefined) return localStorage.getItem('nan.' + k); localStorage.setItem('nan.' + k, v); } catch (e) { return null; } }, LOOK = { Slow: 0.65, Normal: 1, Fast: 1.5 }; let look = LOOK[saved('look')] ? saved('look') : 'Normal', nod = saved('nod') !== 'Off';
  { const a = document.getElementById('lookBtn'), b = document.getElementById('nodBtn'), show = () => { if (a) a.textContent = look; if (b) { b.textContent = nod ? 'On' : 'Off'; b.classList.toggle('sel', nod); } }; if (a) a.onclick = () => { const n = Object.keys(LOOK); look = n[(n.indexOf(look) + 1) % n.length]; saved('look', look); show(); }; if (b) b.onclick = () => { nod = !nod; saved('nod', nod ? 'On' : 'Off'); show(); }; show(); }
  // ---------- the front doors swing open when he comes near ----------
  let swing = 0; const all = street.doors || []; let doors = all.filter((t) => !t.W || t.W === W);
  function doorsTick(dt) { if (!W || !doors.length) return; const q = loc(p.x, p.z), near = p.y > Y0 - 1 && Math.hypot(q[0] - W.door[0], q[1] - W.door[1]) < 2.1; swing += ((near ? 1 : 0) - swing) * ease(dt, 3.2); W.open = swing > 0.55; for (const d of doors) d.g.rotation.y = d.d * swing * 1.75; }
  let doorAt = W ? doors.map((d) => loc(d.g.position.x, d.g.position.z)[0]) : [];
  // ---------- the camera behind him never goes through a wall, a floor or the ground ----------
  function blocked(x, y, z, y0) {
    if (y < ctx.heightAt(x, z) + 0.22 && !(W && inBox(W.inside, ...loc(x, z)))) return true;
    if (W) { const [a, b] = loc(x, z), g = 0.13; for (const w of W.walls) if (y > w[4] - 0.05 && y < w[5] + 0.08 && a > w[0] - g && a < w[1] + g && b > w[2] - g && b < w[3] + g) return true;
      if (inBox(W.inside, a, b, 0.1)) { const F = W.ramps[0]?.[5] ?? 0.34; if (y > F + 2.30) return true; const well = W.ramps.some((f) => inBox(f, a, b, -0.05)); if (!well && y0 < F - 0.2 && y > F - 0.42) return true; if (!well && y0 > F && y < F + 0.15) return true; if (y < W.ramps[0][4] + 0.12) return true; }
      if (!W.open && y0 > Y0 - 1 && Math.abs(a - W.door[0]) < 1.05 && Math.abs(b - W.door[1]) < 0.16) return true;
      if (swing > 0.05 && y0 > Y0 - 1) for (const q of doorAt) if (Math.abs(a - q) < 0.24 && b > W.door[1] - 0.05 && b < W.door[1] + 1.05) return true; } // the open leaves
    for (const c of boxes(x, z)) { if (c.bikeOnly || c.hw * c.hd < 0.8 || Math.abs(c.x - x) > 30 || Math.abs(c.z - z) > 30) continue; const a = Math.cos(c.ry || 0), b = Math.sin(c.ry || 0), dx = x - c.x, dz = z - c.z; if (Math.abs(a * dx - b * dz) < c.hw + 0.12 && Math.abs(b * dx + a * dz) < c.hd + 0.12 && (c.hw * c.hd > 6 || y < 1.6)) return true; }
    return false; }
  let sway = 0, act = null, actT = 0, full = 0, shot = null, lie = null; // act: 'off' | 'go' (the last step to the bike) | 'on'; actT: the time in the movement off the bike, which runs backwards when he gets on
  const IN = 0.7, OUT = 3.4, gr = rider?.group, onOff = () => act === 'off' || act === 'on'; // the view is on its way into his eyes before the movement starts, and stays with it a moment after
  const api = { p, active: false, wld, loc, floor, gait, get busy() { return !!act; }, get parked() { return !(act === 'off' && actT < 0.40) && !(act === 'on' && actT < 0.55); }, mv, T: () => actT, get eyes() { return !onOff(); },
    start(x, z, yaw, y) { near(x, z); api.active = true; act = null; shot = null; vel.x = vel.z = turnY = turnP = full = 0; p.x = x; p.z = z; p.yaw = p.face = yaw; p.pitch = -0.06; p.y = floor(x, z, y ?? ctx.heightAt(x, z) + 0.3); p.eye = p.y + EYE; p.v = 0; gait.reset(x, p.y, z, yaw); if (gr) { rider.setPose('stand'); scene.add(gr); } document.body.classList.add('walking'); place(0); },
    off() { const s = bike.state; near(s.x, s.z); const q = spot(); rider.gloved?.(true); api.start(q.x, q.z, s.heading, q.y + 0.3); act = 'off'; actT = -IN; lay(); },
    on() { if (act) return; act = 'go'; actT = 0; vel.x = vel.z = turnY = turnP = 0; },
    stop() { api.active = false; act = null; shot = null; drop(); rider?.gloved?.(false); rider?.eyesOnly?.(false); if (gr) gr.shadowOnly = false; document.body.classList.remove('walking'); },
    update(dt) {
      const b = bike.state; near(p.x, p.z); doorsTick(dt); drawDial(dt);
      if (onOff()) { const T = rider.poser.OFFT, was = actT; actT += act === 'off' ? dt : -dt * 1.1; if ((was - 0.45) * (actT - 0.45) < 0) bike.sound?.stand?.(); turnY = turnP = 0; if (act === 'off' && actT < 0.4 && Math.abs(b.speed) > 0.01) { const q = spot(); p.x = q.x; p.z = q.z; lay(); } // still rolling out the last centimetres
        const g = gait.update(dt, p.x, p.y, p.z, p.face, 0); if (actT < T) { gr.position.set(b.x, ctx.heightAt(b.x, b.z), b.z); gr.rotation.set(0, b.heading, 0); lie.up = gait.body - gr.position.y; lie.pitch = bike.slope || 0; rider.update(dt, { speed: 0, off: actT, lie, gait: g }); } else { gr.position.set(p.x, gait.body, p.z); gr.rotation.set(0, p.face, 0); rider.update(dt, { speed: 0, gait: g }); }
        if (act === 'on' && actT <= -IN) { act = null; onRide(); } else if (act === 'off' && actT >= OUT) { act = null; shot = null; rider.gloved?.(false); rider.eyesOnly?.(false); gr.shadowOnly = true; }
        return; }
      const st = dead(mv, 0.10); let ix = st[0] * st[2] + (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), iy = st[1] * st[2] + (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0), m = Math.min(1, Math.hypot(ix, iy)), dir = m > 0.05 ? Math.atan2(-ix, -iy) + p.yaw : p.face;
      if (act === 'go') { // to the left side of the bike, then the leg goes over
        const c = Math.cos(b.heading), n = Math.sin(b.heading), { x: tx, z: tz } = spot(), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); actT += dt; if (d < 0.10 || actT > 4) { p.x += dx * ease(dt, 10); p.z += dz * ease(dt, 10); m = 0; dir = p.face; if (Math.abs(wrap(b.heading - p.face)) < 0.08 && d < 0.04 || actT > 5) { act = 'on'; actT = Math.min(OUT, rider.poser.OFFT); p.x = tx; p.z = tz; p.face = b.heading; shot = null; lay(); rider.gloved?.(true); } } else { let gx = tx, gz = tz; const q = c * (p.x - b.x) - n * (p.z - b.z), w = n * (p.x - b.x) + c * (p.z - b.z); if (q > -0.25) { const e = w < 0.2 ? -1.35 : 1.6; gx = b.x + c * (q > 0.2 && Math.abs(w) < Math.abs(e) - 0.2 ? 0.7 : -0.6) + n * e; gz = b.z - n * (q > 0.2 && Math.abs(w) < Math.abs(e) - 0.2 ? 0.7 : -0.6) + c * e; } dir = Math.atan2(-(gx - p.x), -(gz - p.z)); m = clamp(d * 1.4, 0.35, 0.7); } }
      { // a swipe turns his head by as much as the thumb moved, softened over a few hundredths of a second, with a short glide after a flick
        if (act) { turnY = turnP = 0; p.pitch += (-0.42 - p.pitch) * ease(dt, 2.5); } const k = ease(dt, 26), dy = turnY * k, dp = turnP * k; turnY -= dy; turnP -= dp; p.yaw = wrap(p.yaw + dy); p.pitch = clamp(p.pitch + dp, -1.3, 1.25); }
      const onStair = tread(p.x, p.z, p.y).stair, indoors = W && inBox(W.inside, ...loc(p.x, p.z), 0.3); let want = 0;
      if (act) { // the last step to the bike: he sidesteps to it and only turns to face the way it points, so the view never spins
        want = m > 0.05 ? 0.45 + 1.05 * m : 0; const g = ease(dt, want ? 6 : 10), e = wrap(b.heading - p.yaw); p.yaw = wrap(p.yaw + clamp(e * ease(dt, 4), -dt * 2.2, dt * 2.2)); p.face = p.yaw; vel.x += (-Math.sin(dir) * want - vel.x) * g; vel.z += (-Math.cos(dir) * want - vel.z) * g; p.v = Math.hypot(vel.x, vel.z);
      } else { // in his eyes: straight where the thumb points; a stroll with a light thumb, brisk with a full one, a longer stride after a few steps in the open
        const fast = -iy > 0.9 && !indoors && !onStair; full = clamp(full + (fast ? dt / 1.6 : -dt * 2), 0, 1); const top = onStair ? 1.05 : (indoors ? 1.55 : 1.8) + 0.7 * full + (keys.shift ? 1.2 : 0); want = m > 0.02 ? (0.35 + (top - 0.35) * m) : 0;
        const k = m > 0.02 ? want / Math.hypot(ix, iy) : 0, f = -iy * k * (iy > 0 ? 0.72 : 1), r = ix * k * 0.86, sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), tx = cs * r - sn * f, tz = -sn * r - cs * f, g = ease(dt, m > 0.02 ? 7.5 : 11); vel.x += (tx - vel.x) * g; vel.z += (tz - vel.z) * g; p.face = p.yaw; if (!m && Math.hypot(vel.x, vel.z) < 0.02) vel.x = vel.z = 0; }
      const x0 = p.x, z0 = p.z, sp = Math.hypot(vel.x, vel.z);
      if (sp > 0.005) { const n = Math.max(1, Math.ceil(sp * dt / 0.06)), ax = vel.x * dt / n, az = vel.z * dt / n, go = (x, z) => { const ox = p.x, oz = p.z; p.x += x; p.z += z; solve(); const h = floor(p.x, p.z, p.y); if (h > p.y + UP + 0.12 || h < p.y - 1.1) { p.x = ox; p.z = oz; return false; } p.y = h; return true; };
        for (let i = 0; i < n; i++) if (!go(ax, az)) { if (!go(ax, 0)) go(0, az); } // at an edge he slides along it instead of stopping dead
        if (dt > 1e-4 && !act) { const rx = (p.x - x0) / dt, rz = (p.z - z0) / dt, r = Math.hypot(rx, rz); if (r < sp) { vel.x = rx; vel.z = rz; } } } // pushing on a wall is standing still
      const gone = Math.hypot(p.x - x0, p.z - z0); if (!act) p.v = dt > 1e-4 ? Math.min(sp, gone / dt) : 0;
      place(dt, want); p.bob = (p.bob + gone / (onStair ? 0.65 : 1.05 + 0.28 * Math.min(2.5, p.v))) % 1; sway += (Math.min(1, p.v / 1.4) - sway) * ease(dt, 7); p.eye += (p.y + EYE - p.eye) * ease(dt, 10);
      on.classList.toggle('on', !act && Math.hypot(b.x - p.x, b.z - p.z) < 2.6 && Math.abs(p.y - ctx.heightAt(b.x, b.z)) < 1);
    },
    view(cam, dt = 0.016) { if (gr) gr.visible = true; if (onOff()) return climb(cam, dt);
      // his eyes: one small dip a step, a little sway over each stride, softer than a real head so it never makes you seasick
      const h = nod ? sway : 0, w = p.bob * Math.PI * 2, sw = Math.sin(w) * 0.011 * h, ex = p.x + Math.cos(p.yaw) * sw, ey = p.eye - (0.5 + 0.5 * Math.cos(w * 2)) * 0.022 * h, ez = p.z - Math.sin(p.yaw) * sw, roll = -Math.sin(w) * 0.0022 * h;
      if (gr) gr.shadowOnly = true; lens(cam, EYES()); cam.position.set(ex, ey, ez); cam.rotation.set(p.pitch, p.yaw, roll, 'YXZ'); },
    onBike(f) { on.onclick = f; } };
  // ---------- on and off the bike, through his eyes ----------
  const EYES = () => (innerWidth > innerHeight ? 58 : 76), lens = (cam, f) => { if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } }, mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
  function spot() { // where he stands beside the bike: on its left, a little further along if a wall is in the way
    const s = bike.state, c = Math.cos(s.heading), n = Math.sin(s.heading), o = rider.poser.OFF, was = [p.x, p.y, p.z], y = ctx.heightAt(s.x, s.z); p.x = s.x + c * o.x + n * o.z; p.z = s.z - n * o.x + c * o.z; p.y = y; solve(); const r = { x: p.x, z: p.z, y }; [p.x, p.y, p.z] = was; return r; }
  function lay() { // the ground under each place a foot will stand, and his feet for when he is off
    const s = bike.state, c = Math.cos(s.heading), n = Math.sin(s.heading), y = ctx.heightAt(s.x, s.z), o = rider.poser.OFF, S = rider.poser.SPOTS || { L: [], R: [] }, at = (x, z) => [s.x + c * x + n * z, s.z - n * x + c * z], [ox, oz] = at(o.x, o.z), wx = p.x - ox, wz = p.z - oz; lie = { dx: c * wx - n * wz, dz: n * wx + c * wz, pitch: 0, up: p.y - y };
    const h = (q, moved) => { const [x, z] = at(q[0] + (moved ? lie.dx : 0), q[1] + (moved ? lie.dz : 0)); return clamp(floor(x, z, y + 0.1) - y, -0.3, 0.3); }; lie.gL = S.L.map((q, i) => h(q, i > 0)); lie.gR = S.R.map((q, i) => h(q, i > 0));
    const put = (f, q, w) => { const [x, z] = at(q[0] + lie.dx, q[1] + lie.dz); gait.take(f, x, tread(x, z, p.y).y, z, s.heading + w); }; if (S.L.length) { put('L', S.L[1], 0.18); put('R', S.R[2], -0.10); } }
  // where he looks, on the movement's own clock: down at the stand, up along the bars while the leg goes over, a last glance at the bike, then ahead (getting on he simply keeps his eyes on the bike). [time, up or down, left or right]
  const LOOKS = [[-0.7, -0.10, 0], [-0.1, -0.42, 0.10], [0.45, -1.02, 0.42], [0.85, -1.02, 0.46], [1.35, -0.66, 0.02], [1.85, -0.72, -0.38], [2.25, -0.66, -0.34], [2.95, -0.10, 0], [9, -0.06, 0]];
  function climb(cam, dt) { // everything in the bike's space: x right, z back
    const b = bike.state, t = actT, g0 = ctx.heightAt(b.x, b.z), c = Math.cos(b.heading), n = Math.sin(b.heading), P = rider.poser, T = P.OFFT, own = (x, y, z) => { const dx = x - b.x, dz = z - b.z; return [c * dx - n * dz, y - g0, n * dx + c * dz]; }, world = (v) => [b.x + c * v[0] + n * v[2], g0 + v[1], b.z - n * v[0] + c * v[2]];
    const stood = own(p.x, p.y + EYE, p.z), i = P.ix.head, v = P.P[i].clone().set(0, 0.075, -0.085).applyQuaternion(P.Q[i]).add(P.P[i]), first = !shot;
    if (first) { cam.rotation.reorder('YXZ'); const L = rest(), q = cam.position; shot = act === 'off' ? { from: own(q.x, q.y, q.z), pitch: cam.rotation.x, yaw: wrap(cam.rotation.y - b.heading), fov: cam.fov } : { from: [0, L.h, L.d], pitch: Math.atan2(L.look - L.h, L.d + 2.5), yaw: 0, fov: 58 }; // from behind the bike, and back to there
      shot.eye = t >= T ? [...stood] : [v.x, v.y, v.z]; shot.side = [1, -1, 0].find((s) => !s || ![0.35, 0.5, 0.65, 0.8].some((k) => { const f = shot.from, e = shot.eye, q = world([mix(f[0], e[0], k) - s * 0.42 * Math.sin(Math.PI * k), mix(f[1], e[1], k), mix(f[2], e[2], k)]); return blocked(...q, g0 + 1.4); })); } // past his left shoulder, or the right one if a wall is there
    const tl = act === 'on' ? Math.min(t, 2.25) : t; let j = 0; while (j < LOOKS.length - 2 && tl > LOOKS[j + 1][0]) j++; const A = LOOKS[j], B = LOOKS[j + 1], u0 = clamp((tl - A[0]) / (B[0] - A[0]), 0, 1), u = u0 * u0 * (3 - 2 * u0), lp = mix(A[1], B[1], u), ly = mix(A[2], B[2], u);
    const G = ease(dt, 11), W = ease(dt, 9), E = shot.eye, to = t >= T ? stood : [v.x, v.y, v.z]; for (let q = 0; q < 3; q++) E[q] += (to[q] - E[q]) * G; if (first) { shot.p = act === 'on' ? lp : shot.pitch; shot.y = act === 'on' ? ly : shot.yaw; } shot.p += (lp - shot.p) * W; shot.y += (ly - shot.y) * W;
    const k = soft((t + IN) / 1.05), end = soft((t - 2.7) / 0.6), arc = Math.sin(Math.PI * k), F = shot.from, at = [0, 1, 2].map((q) => mix(F[q], mix(E[q], stood[q], end), k)); at[0] -= 0.42 * shot.side * arc; at[1] += 0.10 * arc;
    const pose = [...at, mix(shot.pitch, shot.p, k), mix(shot.yaw, shot.y, k), mix(shot.fov, EYES(), k)]; // whatever is left between this and where the view was melts away, so it never jumps
    if (first) { const q = own(cam.position.x, cam.position.y, cam.position.z); shot.gap = [q[0] - pose[0], q[1] - pose[1], q[2] - pose[2], cam.rotation.x - pose[3], wrap(cam.rotation.y - b.heading - pose[4]), cam.fov - pose[5]]; } else for (let q = 0; q < 6; q++) shot.gap[q] *= 1 - ease(dt, 6); for (let q = 0; q < 6; q++) pose[q] += shot.gap[q];
    cam.position.set(...world(pose)); cam.rotation.set(pose[3], b.heading + pose[4], 0, 'YXZ'); lens(cam, pose[5]); rider.eyesOnly?.(k > 0.97); if (gr) gr.shadowOnly = !shot.side && k > 0.7 && k <= 0.97; if (act === 'off') { p.yaw = wrap(b.heading + pose[4]); p.pitch = pose[3]; } }
  function place(dt, want = 0) { const g = gait.update(dt, p.x, p.y, p.z, p.face, want); if (!gr) return; gr.position.set(p.x, gait.body, p.z); gr.rotation.set(0, p.face, 0); if (dt) rider.update(dt, { speed: p.v * 0.4, gait: g }); }
  return api;
}
