// Riding controls and read-outs, as chosen by James: steering fan and gear peg on the left, throttle bars and brake pedal on the right,
// revs as a fan over the speed. Each piece is its own small SVG; only marks that change are touched, so it costs next to nothing per frame.
const NS = 'http://www.w3.org/2000/svg', C = '#fffaf0', A = '#ffb54a', R = '#ff5a45', G = '#7be08f', K = '#120e0a', PI = Math.PI, cos = Math.cos, sin = Math.sin;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LABEL = ['N', '1', '2', '3', '4', '5'], COLUMN = [5, 4, 3, 2, 0, 1]; // top to bottom, as on the pedal

export function createControls({ onTouch } = {}) {
  const root = document.createElement('div'); root.id = 'ctl'; document.body.appendChild(root);
  const el = (p, t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const put = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.setAttribute(k, v); } };
  const piece = (id, x0, y0, w, h) => { const s = el(root, 'svg', { id, viewBox: `${x0} ${y0} ${w} ${h}`, width: w, height: h }); return s; };
  // a mark with a soft dark edge: readable on pale concrete and on dark road
  const mark = (p, d, w) => { const g = el(p, 'g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); const h = el(g, 'path', { d, stroke: K, 'stroke-opacity': 0.3, 'stroke-width': w + 3 }), m = el(g, 'path', { d, stroke: C, 'stroke-width': w }); g.set = (c, o) => { put(m, 'stroke', c); put(m, 'stroke-opacity', o); put(h, 'stroke-opacity', +(0.3 * o).toFixed(3)); }; return g; };
  const text = (p, x, y, size, a = 'middle', w = 600) => el(p, 'text', { x, y, 'font-size': size, 'font-weight': w, 'text-anchor': a, fill: C, stroke: K, 'stroke-opacity': 0.42, 'stroke-width': size > 18 ? 3 : 2.4, 'stroke-linejoin': 'round', 'paint-order': 'stroke' });
  const say = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
  const ray = (r, a, l) => `M${(r - l / 2) * cos(a)} ${(r - l / 2) * sin(a)}L${(r + l / 2) * cos(a)} ${(r + l / 2) * sin(a)}`;

  // ---------- speed and revs ----------
  const sS = piece('cSpeed', -74, -74, 148, 86), revs = []; for (let i = 0; i < 15; i++) revs.push(mark(sS, ray(62, -PI / 2 + (i - 7) * 0.135, 9), 4.6));
  const num = text(sS, 0, -14, 36), unit = text(sS, 0, 3, 10.5); say(unit, 'km/h');
  // ---------- steering ----------
  const sT = piece('cSteer', -68, -92, 136, 62), fan = []; for (let i = -6; i <= 6; i++) fan.push(mark(sT, ray(74, -PI / 2 + i * 0.125, i ? 9 + Math.abs(i) * 1.5 : 20), 5));
  // ---------- gears ----------
  const sG = piece('cGear', -34, -64, 92, 128), yOf = (g) => (COLUMN.indexOf(g) - 2.5) * 20;
  const dots = COLUMN.map((g) => { const c = el(sG, 'circle', { cx: 0, cy: yOf(g), r: 2.9, fill: g ? C : G, stroke: K, 'stroke-opacity': 0.35, 'stroke-width': 2, 'paint-order': 'stroke' }); c.g = g; return c; });
  const peg = el(sG, 'g', {}); el(peg, 'rect', { x: -21, y: -7.5, width: 42, height: 15, rx: 7.5, fill: C, 'fill-opacity': 0.94, stroke: K, 'stroke-opacity': 0.3, 'stroke-width': 3, 'paint-order': 'stroke' });
  for (let i = -2; i <= 2; i++) el(peg, 'path', { d: `M${i * 6.3} -4.2v8.4`, stroke: K, 'stroke-opacity': 0.6, 'stroke-width': 1.5, 'stroke-linecap': 'round' });
  const gNum = text(peg, 38, 8, 23, 'middle', 700);
  // ---------- throttle ----------
  const sR = piece('cThr', -40, -54, 80, 118), bars = []; for (let i = 0; i < 9; i++) { const f = i / 8, w = 18 + 14 * f; bars.push(mark(sR, `M${-w} ${-46 + f * 92}q${w} 8 ${2 * w} 0`, 5)); }
  // ---------- brake ----------
  const sB = piece('cBrake', -64, -30, 102, 50), arm = mark(sB, 'M-29 0C-46 0 -50 -6 -54 -20', 4), knob = el(sB, 'circle', { cx: -54, cy: -20, r: 5, fill: C }), padBack = el(sB, 'rect', { x: -29, y: -13, width: 60, height: 26, rx: 7, fill: K, 'fill-opacity': 0.3 }), padFill = el(sB, 'rect', { x: -29, y: -13, width: 60, height: 26, rx: 7, fill: R, 'fill-opacity': 0 }), pad = el(sB, 'rect', { x: -29, y: -13, width: 60, height: 26, rx: 7, fill: 'none', stroke: C, 'stroke-width': 2.4 });
  for (let i = 0; i < 4; i++) el(sB, 'path', { d: `M${1 + (i - 1.5) * 12} -5.5v11`, stroke: C, 'stroke-width': 2.6, 'stroke-linecap': 'round' });

  // ---------- where your thumbs go: areas much larger than the drawings ----------
  const zone = (id) => { const z = document.createElement('div'); z.id = id; z.className = 'zone'; root.appendChild(z); return z; };
  const zS = zone('zSteer'), zG = zone('zGear'), zR = zone('zThr'), zB = zone('zBrake');
  const hints = {}; let seen = {}; try { seen = JSON.parse(localStorage.getItem('nan.ctl') || '{}') || {}; } catch (e) { /* no storage: the labels just come back */ }
  for (const [id, z, t] of [['steer', zS, 'Steer: slide left or right'], ['gear', zG, 'Gears: swipe down for 1st'], ['thr', zR, 'Throttle: pull down'], ['brake', zB, 'Brake']]) { const h = document.createElement('div'); h.className = 'hint'; h.id = 'h_' + id; h.textContent = t; root.appendChild(h); hints[id] = h; if (seen[id]) h.classList.add('off'); }
  const used = (id) => { if (seen[id]) return; seen[id] = 1; hints[id].classList.add('off'); try { localStorage.setItem('nan.ctl', JSON.stringify(seen)); } catch (e) { /* fine */ } };
  const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch (e) { /* fine */ } };

  const st = { thr: 0, thrHeld: false, brake: 0, steer: 0, steerHeld: false, gearHeld: false };
  let shiftFn = () => 'end', hold = 0, nudge = 0, dim = 0, last = '';
  // dir +1 = up a gear. Refusals are shown on the peg itself: it kicks and stays where it is.
  function doShift(dir) { const r = shiftFn(dir, st.thr > 0.06 || st.keyThr); last = r; if (r === 'ok') { buzz(14); used('gear'); } else { nudge = -dir * 7; buzz([8, 30, 8]); if (r === 'clutch') dim = 0.7; } return r; }
  const track = (z, down, move, up) => {
    let id = null; const end = (e) => { if (e && e.pointerId !== id) return; id = null; up(); };
    z.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch (x) { /* synthetic pointer */ } e.preventDefault(); onTouch?.(); down(e); });
    z.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); }); z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end); z.addEventListener('lostpointercapture', end); z.addEventListener('contextmenu', (e) => e.preventDefault()); ends.push(() => { if (id !== null) { id = null; up(); } });
  };
  const ends = []; let x0 = 0, y0 = 0, gy = 0, clicks = 0;
  const STEER = 62, TWIST = 112, CLICK = 18; // thumb travel in px: full lock, full throttle, a gear change
  track(zS, (e) => { x0 = e.clientX; st.steerHeld = true; st.steer = 0; }, (e) => {
    let d = e.clientX - x0; if (Math.abs(d) > STEER) { x0 = e.clientX - Math.sign(d) * STEER; d = Math.sign(d) * STEER; } // past full lock the centre follows, so turning back answers at once
    st.steer = Math.abs(d) < 3 ? 0 : d / STEER; if (Math.abs(d) > 20) used('steer');
  }, () => { st.steerHeld = false; hold = 0.45; });
  track(zG, (e) => { gy = e.clientY; clicks = 0; st.gearHeld = true; }, (e) => { const d = gy - e.clientY; if (!clicks && Math.abs(d) >= CLICK) { clicks = 1; doShift(Math.sign(d)); } } /* one swipe, one gear: lift off before the next */, () => { st.gearHeld = false; });
  track(zR, (e) => { y0 = e.clientY; st.thrHeld = true; st.thr = 0; }, (e) => { const d = e.clientY - y0; if (d < 0) y0 = e.clientY; if (d > TWIST) y0 = e.clientY - TWIST; st.thr = clamp((d - 4) / (TWIST - 4), 0, 1); if (st.thr > 0.3) used('thr'); }, () => { st.thrHeld = false; st.thr = 0; });
  track(zB, () => { st.brake = 1; used('brake'); }, () => {}, () => { st.brake = 0; });
  const release = () => { for (const f of ends) f(); st.brake = st.thr = 0; }; addEventListener('blur', release); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });

  // Between lifting off the steering and reaching the gear peg the bike holds its line, then straightens gently.
  function read(dt, keys, out) {
    if (!st.steerHeld && st.steer) { if (st.gearHeld && hold > 0) hold -= dt * 0.55; else hold -= dt * 2.4; if (hold <= 0) { st.steer *= Math.exp(-dt * 9); if (Math.abs(st.steer) < 0.02) st.steer = 0; } }
    const k = (...a) => a.some((x) => keys[x]); st.keyThr = k('w', 'arrowup');
    out.throttle = st.keyThr ? 1 : st.thr; out.brake = k('s', 'arrowdown', ' ') ? 1 : st.brake; out.steer = k('a', 'arrowleft') ? -1 : k('d', 'arrowright') ? 1 : st.steer; if (out.brake) out.throttle = 0; return out;
  }
  let pegY = yOf(0), shown = '';
  function draw(dt, p, speed, inp) {
    const r = clamp((p.rpm || 0) / (p.tune?.full || 9000), 0, 1); for (let i = 0; i < 15; i++) { const on = (i + 0.5) / 15 < r, red = i > 12; revs[i].set(red ? R : on ? A : C, on ? 1 : red ? 0.6 : 0.4); }
    say(num, String(Math.round(Math.abs(speed) * 3.6)));
    const s = inp.steer, e = Math.abs(s); for (let i = -6; i <= 6; i++) fan[i + 6].set(C, i === 0 || (i * s > 0 && (Math.abs(i) - 0.5) / 6 < e) ? 1 : 0.4);
    for (let i = 0; i < 9; i++) { const on = (i + 0.5) / 9 < inp.throttle; bars[i].set(on ? A : C, on ? 1 : 0.45); }
    const b = inp.brake > 0 ? Math.max(0.3, p.brk || 0) : 0, c = b ? R : C; put(pad, 'stroke', c); put(knob, 'fill', c); arm.set(c, 0.95); put(padFill, 'fill-opacity', +(b * 0.75).toFixed(2));
    const g = p.gear ?? 1, y = yOf(g); nudge *= Math.exp(-dt * 13); pegY += (y - pegY) * (1 - Math.exp(-dt * 26)); put(peg, 'transform', `translate(0 ${(pegY + nudge).toFixed(1)})`); dim = Math.max(0, dim - dt);
    if (shown !== g) { shown = g; say(gNum, LABEL[g]); put(gNum, 'fill', g ? C : G); for (const d of dots) put(d, 'visibility', d.g === g || !d.g ? 'hidden' : 'visible') /* no dot for neutral: one can't shift back to it */; }
    const o = dim > 0 ? 0.55 : 1; if (sG._o !== o) { sG._o = o; sG.style.opacity = o; }
  }
  addEventListener('keydown', (e) => { if (e.repeat) return; const q = e.key.toLowerCase(); if (q === 'e' || q === 'shift') doShift(1); if (q === 'q' || q === 'control') doShift(-1); });
  return { root, st, read, draw, release, buzz, shift: doShift, setShift: (f) => { shiftFn = f; }, get last() { return last; } };
}
