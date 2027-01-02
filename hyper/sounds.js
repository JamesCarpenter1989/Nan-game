// The sounds of Nan round the rider: insects at night, birds and cicadas by day, someone sweeping in the village, coffee being made at the cafes, and every moving vehicle with its own engine.
// All recordings are real (hyper/CREDITS.txt), cut in the workshop by sound/game.py. It uses the engine's audio context, so the one Sound switch in Settings counts for everything.
const B = new URL('../assets/sound/nan/', import.meta.url).href, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const TICK = 0.05, FAR = 95;
// what a vehicle sounds like: running, standing with its engine on, how high, how loud
const KIND = { commuter: ['scooter', 'idle', 1, 1], retro: ['scooter', 'idle', 1.08, 0.95], delivery: ['bike', 'idle', 1, 0.95], pickup: ['truck', 'carhum', 1, 1.1], sedan: ['car', 'carhum', 1, 0.75], hatch: ['car', 'carhum', 1.07, 0.75] };
// the big roads, where the birds and insects are further off
const ROADS = [[[-60, -370], [-148, -414], [-236, -458]], [[74, -611], [74, -380], [-3, -300], [-60, -370]]], SWEEP = [[-247, -1120], [-82, -1193], [-240, -990]], COUNTERS = [[-146.9, -1582.4], [-146.5, -1565.6]], HH = [10, 19.5, -1.2, 6.3]; // HH: the smaller cafe, in the measure of the bigger one's floor plan
const toWay = (x, z) => { let d = 1e9; for (const w of ROADS) for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t)); } return d; };

// how loud each thing around you is, 0 to 1, for an hour and a place. Plain sums, so that the workshop can test them alone
export function around(h, x, z, v = 0) {
  const green = 0.45 + 0.55 * soft(15, 80, toWay(x, z)), slow = 1 - 0.5 * soft(3, 16, v), q = green * slow; let sweep = 0; const late = soft(15.3, 16, h) * (1 - soft(18, 18.6, h));
  if (late) for (const [a, b] of SWEEP) sweep = Math.max(sweep, soft(48, 7, Math.hypot(x - a, z - b)) * late);
  return { night: 0.55 * q * (1 - soft(5.2, 6.2, h) * (1 - soft(17.5, 18.9, h))), orchard: 0.6 * q * soft(5.2, 6.2, h) * (1 - 0.55 * soft(9.5, 11.5, h)) * (1 - soft(17.7, 18.8, h)), cicada: 0.17 * q * soft(8.5, 10, h) * (1 - soft(16.5, 18, h)), sweep: 0.6 * sweep * slow, cafe: soft(7, 7.6, h) * (1 - soft(20, 20.8, h)) };
}

export function createSounds({ ctx, street, people, engine, state }) {
  let L = null, out = null, air = null, ac = null, t = 0, next = { bulbul: 12, myna: 30 }, list = null; const buf = {}, beds = {}, V = [], S = { x: 0, z: 0, v: 0, hour: 12, foot: false }, D = { x: 0, y: 0, z: 0 };
  const get = (k) => (buf[k] ||= (async () => { const r = await fetch(B + k + '.mp3'); if (!r.ok) throw new Error(k + ' ' + r.status); const a = await r.arrayBuffer(), O = window.OfflineAudioContext; return (O ? new O(1, 1, 32000) : ac).decodeAudioData(a); })().catch((e) => { console.warn('sound', e); setTimeout(() => { delete buf[k]; }, 3e4); return null; }));
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, to = (p, v, s = 0.12) => p.setTargetAtTime(v, ac.currentTime, s);
  function play(b, k, dest, rate = 1) { const s = ac.createBufferSource(); s.buffer = b; const l = list[k]; if (l.b) { s.loop = true; s.loopStart = l.a; s.loopEnd = l.b; } s.playbackRate.value = rate; s.connect(dest); s.start(ac.currentTime, l.b ? l.a + Math.random() * (l.b - l.a) : 0); return s; }
  const end = (s) => { try { s.stop(); } catch (e) { /* never started */ } s.disconnect(); };
  function open() { ac = engine.context; if (!ac) return false; out = gain(0, ac.destination); air = ac.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 16000; air.Q.value = 0.4; air.connect(out); L = { pan: !!ac.createStereoPanner }; fetch(B + 'list.json').then((r) => r.json()).then((j) => { list = j; }, (e) => console.warn('sound', e)); return true; }

  // a bed is fetched when it is first heard, and let go of (several MB each) when its hour or its place is over
  function bed(k, v, dest, cut) {
    let b = beds[k]; if (!b) { if (v < 0.004) return; b = beds[k] = { f: ac.createBiquadFilter(), g: gain(0, dest), s: null, off: 0 }; b.f.type = 'lowpass'; b.f.frequency.value = cut || 16000; b.f.connect(b.g); get(k).then((q) => { if (beds[k] !== b) return; if (q) b.s = play(q, k, b.f); else setTimeout(() => { if (beds[k] === b) { b.g.disconnect(); delete beds[k]; } }, 31e3); }); }
    if (Math.abs((b.v ?? -1) - v) > 0.002) { b.v = v; to(b.g.gain, v, 0.5); } if (cut && Math.abs(b.c - cut) > 50 || cut && b.c === undefined) { b.c = cut; to(b.f.frequency, cut, 0.25); }
    b.off = v < 0.004 ? b.off + TICK : 0; if (b.off > 15 && b.s) { end(b.s); b.g.disconnect(); delete beds[k]; delete buf[k]; }
  }
  // one bird somewhere near, now and then
  function bird(k, v) { if (v < 0.05) return; get(k).then((q) => { if (!q || ac.state !== 'running') return; const g = gain(v, air); let d = g; if (L.pan) { const p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.4 - 0.7; p.connect(g); d = p; } const s = play(q, k, d); s.onended = () => { g.disconnect(); delete buf[k]; }; }); }

  function vehicles(cam, head) { // louder as it comes near, its pitch falling as it goes by, duller far off
    const cars = people?.on ? people.cars : null, T = people?.T?.V; for (let i = 0; i < (people?.cars.length || 0); i++) { const c = T[i], k = KIND[people.cars[i].c.k]; if (!k) continue; let o = V[i]; const dx = c.x - cam.x, dz = c.z - cam.z, e = cars && c.on ? Math.hypot(dx, dz, 1.5) : 1e9, near = e < FAR;
      if (!o) { if (!near) continue; o = V[i] = { g: gain(0, out), f: ac.createBiquadFilter(), p: L.pan ? ac.createStereoPanner() : null, run: null, idle: null, e, off: 0 }; o.f.type = 'lowpass'; if (o.p) { o.f.connect(o.p); o.p.connect(o.g); } else o.f.connect(o.g); o.gr = gain(0, o.f); o.gi = gain(0, o.f); Promise.all([get(k[0]), get(k[1])]).then(([a, b]) => { if (V[i] !== o) return; if (a) o.run = play(a, k[0], o.gr, k[2]); if (b) o.idle = play(b, k[1], o.gi, k[2]); }); }
      o.off = near ? 0 : o.off + TICK; if (o.off > 1) { if (o.run) end(o.run); if (o.idle) end(o.idle); o.g.disconnect(); V[i] = null; continue; }
      const v = Math.abs(c.v), come = near && o.e < 1e8 ? clamp((e - o.e) / TICK, -40, 40) : 0; o.dv = (o.dv || 0) + (come - (o.dv || 0)) * 0.25; o.e = e; const dop = 343 / (343 + o.dv), w = soft(0.3, 2.8, v), fade = c.fade ?? 1;
      to(o.g.gain, near ? k[3] * 1.15 * Math.min(1, Math.pow(4 / Math.max(e, 4), 1.15)) * soft(FAR, FAR * 0.6, e) * fade : 0, 0.08); to(o.f.frequency, 900 + 13000 * Math.exp(-Math.max(0, e - 4) / 22), 0.1); if (o.p) to(o.p.pan, near ? clamp((dx * Math.cos(head) - dz * Math.sin(head)) / e, -1, 1) * 0.8 : 0, 0.08);
      to(o.gr.gain, Math.sqrt(w) * (0.7 + 0.3 * soft(3, 11, v)), 0.15); to(o.gi.gain, Math.sqrt(1 - w) * 0.5, 0.15); if (o.run) to(o.run.playbackRate, k[2] * (0.78 + 0.03 * Math.min(v, 14)) * dop, 0.08); if (o.idle) to(o.idle.playbackRate, k[2] * (1 + 0.1 * w) * dop, 0.1); } }

  const inside = (x, z) => { for (const W of street.walks || []) { const c = Math.cos(W.a), s = Math.sin(W.a), a = c * (x - W.o[0]) - s * (z - W.o[1]), b = s * (x - W.o[0]) + c * (z - W.o[1]), I = W.inside; if (a > I[0] && a < I[1] && b > I[2] && b < I[3]) return W.o[1] < -1150 ? 2 : 1; if (W.o[1] < -1150 && a > HH[0] && a < HH[1] && b > HH[2] && b < HH[3]) return 2; } return 0; }; // 1 his house, 2 a cafe: open to the garden, so it keeps less out
  function update(dt) {
    if (!engine.running || (t += dt) < TICK) return; t = Math.min(t - TICK, TICK); if (!ac && !open()) return; if (!list || ac.state !== 'running') return; state(S); const m = engine.muted ? 0 : 1; if (L.m !== m) { L.m = m; to(out.gain, m, m ? 0.6 : 0.05); }
    const e = ctx.camera.matrixWorld.elements; D.x = e[12]; D.z = e[14]; const head = Math.atan2(e[8], e[10]), A = around(S.hour, S.x, S.z, S.v), room = S.foot ? inside(S.x, S.z) : 0, k = room === 1 ? 0.45 : room === 2 ? 0.65 : 1, cut = room === 1 ? 1500 : room === 2 ? 5000 : 16000; if (L.cut !== cut) { L.cut = cut; to(air.frequency, cut, 0.2); }
    bed('night', A.night * k, air); bed('orchard', A.orchard * k, air); bed('cicada', A.cicada * k, air); bed('sweep', A.sweep * k, air);
    let d = 1e9; for (const [x, z] of COUNTERS) d = Math.min(d, Math.hypot(S.x - x, S.z - z)); bed('cafe', d < 32 ? A.cafe * (room === 2 ? 0.95 : 0.55) * Math.min(1, 4 / Math.max(d, 4)) * soft(32, 20, d) : 0, out, room === 2 ? 16000 : 2600);
    for (const b in next) if ((next[b] -= TICK) < 0) { next[b] = 55 + Math.random() * 70; if (!(b === 'bulbul' && S.hour > 11 && S.hour < 15)) bird(b, A.orchard * (b === 'myna' ? 0.9 : 0.7) * k); }
    vehicles(D, head);
  }
  return { update, beds, V, get out() { return out; }, get ready() { return !!list; } };
}
