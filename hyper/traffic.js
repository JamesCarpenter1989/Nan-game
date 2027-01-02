// The rules of the road: where every moving car and motorbike is, how fast it goes, and what it does about you. No drawing here, so it can be tested on its own (nan-game-workshop, people/).
// Lanes come from people/roads.py: every metre a point, with the free room to its left and right. s: metres along the lane. off: metres to the left of it.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// The lanes are kept in whole centimetres, a point every metre: that alone swings the heading by half a degree at every point, and a vehicle that follows it turns and leans in steps.
// So the points are evened out (a blur of `w` metres, then twice what it took away given back, so that bends keep their place) and the line between them is a curve whose bend never jumps.
const even = (a, w) => { const n = a.length, m = Math.ceil(w * 3), g = []; let sum = 0; for (let j = -m; j <= m; j++) { const q = Math.exp(-j * j / (2 * w * w)); g.push(q); sum += q; } const at = (b, i) => i < 0 ? 2 * b[0] - b[-i] : i >= n ? 2 * b[n - 1] - b[2 * n - 2 - i] : b[i]; const blur = (b) => b.map((_, i) => { let v = 0; for (let j = -m; j <= m; j++) v += at(b, i + j) * g[j + m]; return v / sum; }); const src = Float64Array.from(a); let out = blur(src); for (let t = 0; t < 2; t++) { const rest = blur(src.map((v, i) => v - out[i])); out = out.map((v, i) => v + rest[i]); } return Float32Array.from(out); };
const curve = (a, i, t) => { const n = a.length, b = a[i], c = a[i + 1], p = i > 0 ? a[i - 1] : 2 * b - c, q = i + 2 < n ? a[i + 2] : 2 * c - b, u = 1 - t; return (u * u * u * p + (3 * t * t * t - 6 * t * t + 4) * b + (3 * u * u * u - 6 * u * u + 4) * c + t * t * t * q) / 6; };
const along = (a, i, t) => { const n = a.length, b = a[i], c = a[i + 1], p = i > 0 ? a[i - 1] : 2 * b - c, q = i + 2 < n ? a[i + 2] : 2 * c - b, u = 1 - t; return (-u * u * p + (3 * t * t - 4 * t) * b + (-3 * u * u + 4 * u) * c + t * t * q) / 2; };
// where lanes cross or join: only one of a pair may be inside at a time
const ZONES = [{ x: -4, z: -342, r: 12, not: (a, b) => a.startsWith('phak') !== b.startsWith('phak') }, { x: -326, z: -499, r: 12, not: (a, b) => (a === 'ropm_town') !== (b === 'ropm_town') && a !== 'town_ropm' && b !== 'town_ropm' }, { x: -383, z: -586, r: 11, not: (a, b) => (a === 'hill_town') !== (b === 'hill_town') && a !== 'town_hill' && b !== 'town_hill' }];
export function createLanes(J) {
  return Object.entries(J).map(([name, { v, who, p }]) => {
    const n = p.length / 4, L = { name, who, n, len: n - 1, x: new Float32Array(n), z: new Float32Array(n), l: new Float32Array(n), r: new Float32Array(n), v: new Float32Array(n), k: new Float32Array(n), nx: new Float32Array(n), nz: new Float32Array(n), zones: [] };
    for (let i = 0; i < n; i++) { L.x[i] = p[i * 4] / 100; L.z[i] = p[i * 4 + 1] / 100; L.l[i] = p[i * 4 + 2] / 10; L.r[i] = p[i * 4 + 3] / 10; } L.x = even(L.x, 1.8); L.z = even(L.z, 1.8);
    const h = (i, w) => { const a = Math.max(0, i - w), b = Math.min(n - 1, i + w); return Math.atan2(L.x[a] - L.x[b], L.z[a] - L.z[b]); };
    for (let i = 0; i < n; i++) L.k[i] = wrap(h(Math.min(n - 1, i + 2), 2) - h(Math.max(0, i - 2), 2)) / 4; // bend, + to the left
    for (let i = 0; i < n; i++) { const a = h(i, 1); L.nx[i] = -Math.cos(a); L.nz[i] = Math.sin(a); } // to the left
    for (let i = 0; i < n; i++) L.v[i] = Math.min(v, Math.sqrt(2.3 / Math.max(1e-3, Math.abs(L.k[i])))); for (let i = n - 2; i >= 0; i--) L.v[i] = Math.min(L.v[i], Math.sqrt(L.v[i + 1] ** 2 + 2.6)); // slow down in time for the bend
    ZONES.forEach((Z, q) => { let a = -1, b = -1; for (let i = 0; i < n; i++) if (Math.hypot(L.x[i] - Z.x, L.z[i] - Z.z) < Z.r) { if (a < 0) a = i; b = i; } if (a >= 0) L.zones.push({ q, a, b }); });
    L.at = (s, off, o) => { s = clamp(s, 0, L.len); const i = Math.min(n - 2, s | 0), t = s - i; o.x = curve(L.x, i, t) + curve(L.nx, i, t) * off; o.z = curve(L.z, i, t) + curve(L.nz, i, t) * off; o.h = Math.atan2(-along(L.x, i, t), -along(L.z, i, t)); return o; };
    L.get = (a, s) => { s = clamp(s, 0, L.len); const i = Math.min(n - 2, s | 0); return a[i] + (a[i + 1] - a[i]) * (s - i); };
    return L; });
}
// cars: [{ hw, hl, b }] half width, half length, two wheels. people: [{ x, z, r }]
export function createTraffic(lanes, cars, { people = [], rnd = Math.random } = {}) {
  const A = { x: 0, z: 0, h: 0 }, B = { x: 0, z: 0, h: 0 }, hold = ZONES.map(() => []), V = cars.map((c, id) => ({ id, ...c, on: false, wait: id * 0.7, L: null, s: 0, off: 0, slope: 0, curl: 0, rev: 0, rest: 0, backed: 0, aim: 0, v: 0, x: 0, z: 0, h: 0, lean: 0, tilt: 0, bend: 0, steer: 0, still: 0, plan: 0, dist: 0, fade: 0, why: '' }));
  const pose = (c, first) => { const L = c.L, w = c.hl * 0.62; L.at(c.s + w, c.off + c.slope * w, A); L.at(c.s - w, c.off - c.slope * w, B); c.x = (A.x + B.x) / 2; c.z = (A.z + B.z) / 2; const h = Math.atan2(B.x - A.x, B.z - A.z); c.h = first ? h : c.h + wrap(h - c.h) * c.ease; };
  const boxes = []; let nb = 0; const box = (x, z, h, hw, hl, vx, vz, who, id) => { const b = boxes[nb] ||= {}; nb++; b.x = x; b.z = z; b.s = Math.sin(h); b.c = Math.cos(h); b.hw = hw; b.hl = hl; b.vx = vx; b.vz = vz; b.who = who; b.id = id; };
  const away = (b, x, z) => { const dx = x - b.x, dz = z - b.z, a = Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.hw), l = Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.hl); return Math.hypot(a, l); };
  const P = { x: 0, z: 0, h: 0 };
  // going over to `aim` metres beside the lane: the wheel is turned in and back again, never snapped. g: { off, slope (metres aside per metre), curl (how fast slope changes) }, over `go` metres at speed v
  const swing = (g, aim, v, b, go) => { const K = clamp(Math.min((b ? 2.6 : 2) / (v * v + 0.01), 1 / (v + 0.01)), 0.02, 0.9), lim = v < 3 ? 0.55 : b ? 0.3 : 0.2, e = aim - g.off, a = Math.abs(e), G0 = Math.min(0.6, 1.3 * Math.sqrt(K)), to = Math.sign(e) * Math.min(lim, a * G0, Math.sqrt(0.9 * K * a)), c = clamp((to - g.slope) * 3.2 * G0, -K, K); g.curl += (c - g.curl) * (1 - Math.exp(-go / (0.25 + v * 0.09))); g.slope += g.curl * go; g.off += g.slope * go; return g; }, S = { off: 0, slope: 0, curl: 0 };
  // how far he can go along the lane, easing over to `aim` metres left of it, before something is in the way
  function clear(c, aim, far, from, skip) {
    let best = far, hit = null, done = 0; S.off = c.off; S.slope = c.slope; S.curl = c.curl;
    for (let d = from; d < far; d += 0.7) { while (done < d) { swing(S, aim, c.v, c.b, 0.35); done += 0.35; } const o = S.off; c.L.at(c.s + d, o, P);
      for (let i = 0; i < nb; i++) { const b = boxes[i]; if (b.id === c.id || (skip && skip(b))) continue; if (Math.abs(b.x - P.x) + Math.abs(b.z - P.z) > 9) continue; if (away(b, P.x, P.z) < c.hw + (b.who === 'car' ? 0.25 : 0.4)) { best = d; hit = b; break; } } if (hit) break; }
    clear.hit = hit; return best; }
  // the last word: nothing ever drives into anything
  const near = (c, b, x, z, h) => { const s = Math.sin(h), k = Math.cos(h); let m = 1e9; for (const u of [-1, 0, 1]) for (const w of [-1, -0.5, 0, 0.5, 1]) m = Math.min(m, away(b, x + u * c.hw * k + w * c.hl * s, z - u * c.hw * s + w * c.hl * k)); return m; };
  const blocked = (c, x0, z0) => { for (let i = 0; i < nb; i++) { const b = boxes[i]; if (b.id === c.id || Math.abs(b.x - c.x) + Math.abs(b.z - c.z) > 8) continue; const d = near(c, b, c.x, c.z, c.h); if (d < 0.12 && d < near(c, b, x0, z0, c.h)) return true; } return false; };
  const room = (c, aim, a, b, g = 0.3) => { const L = c.L; for (let s = Math.max(0, a); s < Math.min(L.len, b); s += 1) if (aim + c.hw + g > L.get(L.l, s) || c.hw + g - aim > L.get(L.r, s)) return false; return true; };
  // and if he goes over to `aim` from here: do his nose and his tail stay on the road for the next `far` metres?
  const fits = (c, aim, far, g) => { const L = c.L, top = c.hl; S.off = c.off; S.slope = c.slope; S.curl = c.curl; for (let d = 0; d < far; d += 0.5) { const s = c.s + top + d, o = S.off + S.slope * top; if (s >= L.len) break; if (o + c.hw + g > L.get(L.l, s) || c.hw + g - o > L.get(L.r, s)) return false; if (g > 0.15) { const t = s - top * 2, u = S.off - S.slope * top; if (u + c.hw + g > L.get(L.l, t) || c.hw + g - u > L.get(L.r, t)) return false; } swing(S, aim, c.v, c.b, 0.5); } return true; };
  const slow = (b) => b.who !== 'car' && Math.hypot(b.vx, b.vz) < 1.6;
  function drive(c, dt, me) {
    if (c.rev > 0) return back(c, dt); c.rest -= dt; if (c.still > 6 && !me.foot && me.v < 0.3 && c.rest < 0 && c.s > c.hl + 4 && near(c, boxes[0], c.x, c.z, c.h) < 0.9 && -(me.x - c.x) * Math.sin(c.h) - (me.z - c.z) * Math.cos(c.h) > c.hl * 0.6 && !behind(c)) { c.rev = 1.8; c.backed = 0; return; }
    const L = c.L, top = c.hl, far = 18 + c.v * c.v / 4.4 + top; let want = L.get(L.v, c.s) * c.pace, need = 0; c.why = '';
    if ((c.plan -= dt) <= 0) { c.plan = 0.2; // is there a way round somebody who is standing in the road?
      const back = Math.abs(c.off) > 0.05 || c.aim ? -top - 1.2 : 0; const d0 = clear(c, 0, 34, back), h = clear.hit;
      if (!h || !slow(h)) { if (!h || d0 > top + 5) c.aim = 0; } else if (d0 > 26 || (c.aim && d0 > top + 4 && !room(c, c.aim, c.s, c.s + 8 + c.v))) c.aim = 0; else if (d0 < 23) { const now = clear(c, c.aim, 26, c.aim ? 0 : 0); if (!(c.aim && now > 24)) { // measured across the lane from the one in the way
          L.at(c.s, 0, P); let bs = c.s, bd = 1e9; for (let s = Math.max(0, c.s - 6); s < Math.min(L.len, c.s + 40); s += 0.5) { L.at(s, 0, P); const e = Math.hypot(P.x - h.x, P.z - h.z); if (e < bd) { bd = e; bs = s; } } L.at(bs, 0, P); const lat = (h.x - P.x) * -Math.cos(P.h) + (h.z - P.z) * Math.sin(P.h), hr = P.h, wide = Math.abs(h.hw * (Math.cos(hr) * h.c + Math.sin(hr) * h.s)) + Math.abs(h.hl * Math.sin(hr) * h.c - h.hl * Math.cos(hr) * h.s), g = wide + c.hw + 0.55; let pick = null;
          for (const o of [lat + g, lat - g].sort((a, b) => Math.abs(a) - Math.abs(b))) { if (!room(c, o, c.s, bs + 11 + Math.abs(o) * 5 + Math.hypot(h.vx, h.vz) * 8) || !fits(c, o, 16, 0.2)) continue; if (clear(c, o, bs - c.s + top + 3, 0) < bs - c.s + top + 2.2) continue;
            if (o < -0.6 || o > 2.5) { let busy = false; for (const q of V) if (q !== c && q.on && Math.cos(q.h - hr) < 0.3) { const dx = q.x - c.x, dz = q.z - c.z, f = -dx * Math.sin(hr) - dz * Math.cos(hr), a = Math.abs(dx * Math.cos(hr) - dz * Math.sin(hr)); if (f > -4 && f < 55 + (bs - c.s) * 2 && a < 9) busy = true; } if (me.v > 3) { const dx = me.x - c.x, dz = me.z - c.z; if (h.who !== 'me' && -dx * Math.sin(hr) - dz * Math.cos(hr) > 0 && Math.hypot(dx, dz) < 45) busy = true; } if (busy) continue; }
            pick = o; break; }
          c.aim = pick === null ? (Math.abs(c.off) > 0.3 && c.v > 0.5 ? c.aim : 0) : pick; } } }
    let d = clear(c, c.aim, far, top * 0.4), h = clear.hit;
    if (h && Math.abs(c.aim) < Math.abs(c.off) - 0.2) { const d2 = clear(c, c.off, far, top * 0.4); if (d2 > d + 0.5 && room(c, c.off, c.s, c.s + top + 6 + c.v * 1.8, 0.12)) { c.aim = c.off; d = d2; h = clear.hit; } } // too early to go back in: stay out a little longer instead of braking
    if (h) { const mine = c.h, vo = Math.max(0, -h.vx * Math.sin(mine) - h.vz * Math.cos(mine)), to = -(h.vx * -Math.sin(mine) + h.vz * -Math.cos(mine)), behind = h.who === 'me' && !me.foot && Math.cos(c.h - me.h) > 0.3 /* he is seen from behind: whoever waits for him waits behind that view, not in it */, gap = d - top - (h.who === 'car' ? 1.4 : behind ? 5.6 : c.b ? 1.7 : 3.0) - Math.max(0, to) * 0.9; want = Math.min(want, gap > 0 ? Math.sqrt(vo * vo + 2 * 2.2 * gap) : Math.max(0, vo + gap * 1.2)); c.why = h.who; if (gap < -0.6 && vo < 0.3) want = 0; const close = c.v - vo + Math.max(0, to); need = close > 0.05 ? close * close / (2 * Math.max(0.05, d - top - 0.7)) : 0; }
    if (Math.abs(c.off) > 0.3 && !fits(c, c.aim, 1 + c.v * c.v / 5, 0.12)) { want = 0; c.why = 'room'; }
    for (const { q, a, b } of L.zones) { const Z = hold[q], i = Z.indexOf(c), de = a - c.s - top; if (c.s - top > b) { if (i >= 0) Z.splice(i, 1); continue; } if (i >= 0) continue; if (de < 6 + c.v * c.v / 4 + 2) { if (!Z.some((o) => ZONES[q].not(o.L.name, L.name))) Z.push(c); else { want = Math.min(want, Math.sqrt(4.4 * Math.max(0, de - 0.5))); c.why = 'turn'; } } }
    if (c.b && want < 0.4 && c.v < 0.4) want = 0;
    const was = c.v, up = Math.abs(c.aim) > Math.abs(c.off) + 0.3 ? 0.4 : c.b ? 2.0 : 1.5, dv = (need > 2.5 ? -Math.min(9, need * 1.15) : clamp((want - c.v) * 2.2, -7.5, up)) * dt; c.v = Math.max(0, c.v + dv); if (want === 0 && c.v < 0.12) c.v = 0; c.acc = (c.v - was) / Math.max(dt, 1e-3); c.still = c.v < 0.05 ? c.still + dt : 0;
    if (Math.abs(c.aim - c.off) > 0.2 && c.v > 0) { const home = Math.abs(c.aim) < Math.abs(c.off); clear(c, c.off, 1.5, -top - 0.6, home ? null : slow); if (clear.hit && (home || clear.hit.who === 'car')) c.aim = c.off; } // somebody alongside: stay out until they are past
    const go = c.v * dt, off0 = c.off; swing(c, c.aim, c.v, c.b, go); c.s += go / clamp(1 - L.get(L.k, c.s) * c.off, 0.5, 2); c.dist += go; c.ease = 1 - Math.exp(-go / 0.45 - 1e-4); const h0 = c.h, x0 = c.x, z0 = c.z; pose(c); if (go > 0 && blocked(c, x0, z0)) { c.x = x0; c.z = z0; c.h = h0; c.s -= go / clamp(1 - L.get(L.k, c.s) * c.off, 0.5, 2); c.off = off0; c.v = 0; return; } if (go > 1e-3) c.bend = wrap(c.h - h0) / go; else if (c.v < 0.05) c.bend = 0; /* standing: the wheels come straight again. Turned far in, the tyres of the car models show their gaps */ c.steer += (clamp(c.bend * c.hl * 1.25, -0.5, 0.5) - c.steer) * (1 - Math.exp(-dt * 6));
    if (c.b) { const q = c.v * 0.25, k = c.bend + L.get(L.k, c.s + q) - L.get(L.k, c.s), to = clamp(Math.atan(c.v * c.v * k / 9.81), -0.5, 0.5), W = 7; /* a rider starts to lean just before the bend, and the lean has weight: it swings over and settles, and never jerks */ let left = dt; while (left > 1e-6) { const e = Math.min(left, 1 / 60); c.tilt += ((to - c.lean) * W * W - 2 * W * c.tilt) * e; c.lean += c.tilt * e; left -= e; } } }
  // nose to nose with somebody who does not move: after a while he backs up a little, along the way he came, and then there is room to go round
  const behind = (c) => { const x = c.x + Math.sin(c.h) * 0.9, z = c.z + Math.cos(c.h) * 0.9; for (let i = 0; i < nb; i++) { const b = boxes[i]; if (b.id === c.id || Math.abs(b.x - x) + Math.abs(b.z - z) > 9) continue; const d = near(c, b, x, z, c.h); if (d < 0.7 && d < near(c, b, c.x, c.z, c.h)) return true; } return false; };
  function back(c, dt) {
    const left = c.rev, want = behind(c) || left <= 0 ? 0 : Math.min(0.9, Math.sqrt(1.2 * left) + 0.05); c.v += clamp(-want - c.v, -0.7 * dt, 1.2 * dt); const go = c.v * dt; c.rev += go; c.backed += dt; c.acc = 0; c.why = 'back'; c.s += go; c.ease = 1 - Math.exp(go / 0.45); pose(c); c.bend = 0; c.steer -= c.steer * (1 - Math.exp(-dt * 6));
    if ((want === 0 && c.v > -0.02) || c.backed > 6) { c.v = 0; c.rev = 0; c.still = 0; c.plan = 0; c.rest = 9; }
  }
  const dropHold = (c) => { for (const Z of hold) { const i = Z.indexOf(c); if (i >= 0) Z.splice(i, 1); } };
  // somewhere out of sight, not too near and not too far, with nobody about
  function enter(c, me, seen, first) {
    for (let t = 0; t < 14; t++) { const L = lanes[rnd() * lanes.length | 0]; if (L.who === 'b' && !c.b) continue; if (V.filter((q) => q.on && q.L === L).length >= 2) continue; const s = 6 + rnd() * (L.len - 40); L.at(s, 0, P); const e = Math.hypot(P.x - me.x, P.z - me.z); if (e < (first ? 28 : 75) || e > 230 || (!first && seen(P.x, P.z, e))) continue;
      const to = Math.cos(Math.atan2(P.x - me.x, P.z - me.z) - P.h); if (to < 0.1 && rnd() < 0.7) continue; // most of them are on their way towards you
      if (V.some((q) => q.on && Math.hypot(q.x - P.x, q.z - P.z) < 30) || L.zones.some((q) => s > q.a - 12 && s < q.b + 8)) continue;
      Object.assign(c, { on: true, L, s, off: 0, aim: 0, slope: 0, curl: 0, rev: 0, rest: 0, backed: 0, v: L.get(L.v, s) * 0.8, still: 0, lean: 0, tilt: 0, bend: 0, steer: 0, acc: 0, pace: 0.86 + rnd() * 0.2, gone: false }); pose(c, true); return true; }
    return false; }
  // me: { x, z, h, v, foot, bike: { x, z, h } | null }, seen(x, z, distance): could you see something appear there?
  function step(dt, me, seen) {
    nb = 0; if (me.foot) { box(me.x, me.z, 0, 0.28, 0.28, me.vx || 0, me.vz || 0, 'me', -1); if (me.bike) box(me.bike.x, me.bike.z, me.bike.h, 0.42, 1.05, 0, 0, 'bike', -2); } else box(me.x, me.z, me.h, 0.42, 1.05, -Math.sin(me.h) * me.v, -Math.cos(me.h) * me.v, 'me', -1);
    for (const p of people) box(p.x, p.z, 0, 0.25, 0.25, p.vx || 0, p.vz || 0, 'person', -3); for (const c of V) if (c.on) box(c.x, c.z, c.h, c.hw, c.hl, -Math.sin(c.h) * c.v, -Math.cos(c.h) * c.v, 'car', c.id);
    for (const c of V) { if (!c.on) { if ((c.wait -= dt) <= 0) { c.wait = enter(c, me, seen, false) ? 0 : 1; } continue; }
      drive(c, dt, me); const e = Math.hypot(c.x - me.x, c.z - me.z); if (c.s > c.L.len - c.hl - 1.5) c.gone = true; if (e > 265 || (c.still > 25 && c.why !== 'me' && e > 14) || (e > 120 && c.still > 20 && !seen(c.x, c.z, e))) c.gone = true;
      if (c.gone && c.fade <= 0) { c.on = false; dropHold(c); c.wait = 2 + rnd() * 6; } } }
  return { V, step, boxes: () => boxes.slice(0, nb), start(me) { for (const c of V) { c.on = false; dropHold(c); enter(c, me, () => false, true); } }, clear() { for (const c of V) { c.on = false; c.wait = c.id; dropHold(c); } }, away };
}
