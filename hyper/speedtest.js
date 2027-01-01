// The speed test (Settings). A screen never shows more pictures than its own rate, so counting pictures a second cannot tell what is heavy. Here pictures are made without
// waiting for the screen: the next one starts as soon as the graphics chip is no more than two behind, and each is timed when the chip has finished it.
// (The first version waited for the chip after every single picture. The phone took all that waiting for an easy life and turned itself down: it said 34 a second where he was getting 63.)
// Each part of the scene is left out in turn, three rounds, always between two goes with everything on, so warming up or one hiccup cannot spoil a line.
// o: { renderer, frame, counter(), parts: [[name, off, on]], pause(), resume(), show(text) }. Nothing it switches off stays off.
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), mid = (a) => { const q = a.filter((x) => !Number.isNaN(x)).sort((x, y) => x - y), n = q.length >> 1; return !q.length ? NaN : q.length & 1 ? q[n] : (q[n - 1] + q[n]) / 2; };
export async function speedTest(o) {
  const gl = o.renderer.getContext(), ch = new MessageChannel(), next = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
  // 1. as he rides: what the screen does and how many pictures he really gets
  o.show('Speed test\n\nKeep still…'); await wait(600); const ticks = [], c0 = o.counter(), t0 = performance.now(); let last = 0;
  await new Promise((r) => { const f = (t) => { if (last) ticks.push(t - last); last = t; if (performance.now() - t0 > 2400) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const fps = (o.counter() - c0) * 1000 / (performance.now() - t0), good = ticks.filter((d) => d > 3).sort((a, b) => a - b), hz = good.length ? 1000 / good[good.length >> 3] : 60;
  // 2. flat out
  ch.port1.start?.(); let hidden = document.hidden; const seen = () => { if (document.hidden) hidden = true; }; document.addEventListener('visibilitychange', seen); o.pause(); let clock = performance.now(), off = null;
  // the chip's own time for a picture, where the browser tells (one picture in three is asked, so asking does not become the load)
  const X = gl.getExtension('EXT_disjoint_timer_query_webgl2'), chip = async (qs) => { if (!qs.length) return NaN; const got = []; for (let i = 0; i < 60 && qs.length; i++) { while (qs.length && gl.getQueryParameter(qs[0], gl.QUERY_RESULT_AVAILABLE)) { const q = qs.shift(); got.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); } if (qs.length) await wait(4); } qs.forEach((q) => gl.deleteQuery(q)); return got.length && !gl.getParameter(X.GPU_DISJOINT_EXT) ? mid(got) : NaN; };
  // n pictures timed, after 3 that are not: [ms a picture, of that our own code, the chip's time]
  const batch = async (n) => { const W = 3, open = [], at = [], qs = []; let made = 0, js = 0; if (X) gl.getParameter(X.GPU_DISJOINT_EXT); const look = () => { while (open.length && gl.getSyncParameter(open[0], gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(open.shift()); at.push(performance.now()); } };
    while (at.length < W + n) { look(); if (made < W + n && open.length < 2) { const ask = X && made >= W && (made - W) % 3 === 0; if (ask) { const q = gl.createQuery(); gl.beginQuery(X.TIME_ELAPSED_EXT, q); qs.push(q); } const b = performance.now(); o.frame(clock += 16.7); if (made >= W) js += performance.now() - b; if (ask) gl.endQuery(X.TIME_ELAPSED_EXT); made++; open.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush(); } await next(); if (gl.isContextLost()) throw new Error('graphics lost'); }
    return [(at[W + n - 1] - at[W - 1]) / n, js / n, await chip(qs), W + n]; };
  try {
    const guess = (await batch(3))[0], n = guess < 25 ? 24 : guess < 60 ? 12 : guess < 250 ? 4 : 2, rounds = guess < 250 ? 3 : 1; // 24: the shade is renewed over 12 pictures, so a go sees all of it
    if (guess < 250) for (const t = performance.now(); performance.now() - t < 2500;) await batch(12); // until the phone has settled
    const all = [], cost = o.parts.map(() => []), base = [];
    for (let r = 0; r < rounds; r++) for (let k = 0; k < o.parts.length; k++) { if (hidden) return null; o.show('Speed test\n\nKeep still… ' + Math.round((r * o.parts.length + k) / (rounds * o.parts.length) * 100) + '%'); await wait(16);
      const a = await batch(n); off = o.parts[k][2]; o.parts[k][1](); const b = await batch(n); off(); off = null; all.push(a); base.push([r, k]); cost[k].push(b); }
    all.push(await batch(n)); const L = o.parts.length, res = o.parts.map((p, k) => { const d = [0, 1, 2].map((w) => mid(cost[k].map((b, r) => (all[r * L + k][w] + all[r * L + k + 1][w]) / 2 - b[w]))); return { name: p[0], ms: d[0], js: d[1], chip: d[2], left: mid(cost[k].map((b) => b[0])) }; });
    let split = null; if (o.split && !hidden) { o.show('Speed test\n\nKeep still… 100%'); await wait(16); split = await where([...o.split, ['Other', o, 'frame']], gl, () => batch(n), (q) => { off = q; }); off = null; }
    const jump = all.slice(1).map((a, i) => Math.abs(a[0] - all[i][0])); return { fps, hz, total: mid(all.map((a) => a[0])), js: mid(all.map((a) => a[1])), chip: mid(all.map((a) => a[2])), noise: mid(jump) / 2, first: mid(all.slice(0, 4).map((a) => a[0])), end: mid(all.slice(-4).map((a) => a[0])), res, n, rounds, split };
  } finally { off?.(); document.removeEventListener('visibilitychange', seen); o.resume(); }
}
// Where our own code goes, with everything on. parts: [[name, object, method]]: each is timed with what it calls, less the other parts in it.
// Then the browser's graphics orders, all timed together. Last a fixed sum that has nothing to do with the game: how fast this phone's processor runs right now.
async function where(parts, gl, go, undo) {
  const sum = {}, stack = [], back = [], now = () => performance.now(), wrap = (ob, k, f) => { const own = Object.hasOwn(ob, k), was = ob[k]; ob[k] = f(was); back.push(() => { if (own) ob[k] = was; else delete ob[k]; }); }, all = () => { while (back.length) back.pop()(); }; undo(all);
  for (const [name, ob, k] of parts) if (typeof ob?.[k] === 'function') { sum[name] ||= 0; wrap(ob, k, (was) => function (...a) { const t = now(), q = { in: 0 }; stack.push(q); try { return was.apply(this, a); } finally { const d = now() - t; stack.pop(); sum[name] += d - q.in; if (stack.length) stack[stack.length - 1].in += d; } }); }
  const N = (await go())[3]; all();
  const C = [0, 0], one = (ob, k) => wrap(ob, k, (was) => (...a) => { const t = now(), r = was.apply(ob, a); C[1] += now() - t; C[0]++; return r; });
  for (const k in gl) if (typeof gl[k] === 'function' && !/^(getSyncParameter|fenceSync|deleteSync|flush|isContextLost|.*Query.*)$/.test(k)) one(gl, k); const M = gl.getExtension('WEBGL_multi_draw'); if (M) one(M, 'multiDrawElementsWEBGL');
  await go(); all();
  // what the number of orders costs, apart from what they draw: every street order is sent once more, for a single triangle that is there already
  let more = NaN, extra = 0; if (M) { const was = await go(), first = new Int32Array(1), three = new Int32Array([3]); let at = null; wrap(gl, 'bindVertexArray', (f) => (v) => { at = v; f.call(gl, v); });
    wrap(M, 'multiDrawElementsWEBGL', (f) => (m, c, co, t, o, oo, n) => { f.call(M, m, c, co, t, o, oo, n); first[0] = o[oo]; if (!(c[co] >= 3)) return; gl.bindVertexArray(null); gl.bindVertexArray(at); f.call(M, m, three, 0, t, first, 0, 1); extra++; }); const now2 = await go(); all(); const then = await go(); more = now2[0] - (was[0] + then[0]) / 2; extra /= N; }
  const work = () => { let x = 1; const t = now(); for (let i = 0; i < 2e6; i++) x = (x * 1.0000001 + i % 7) % 1000; return [now() - t, x]; }; const fast = mid(Array.from({ length: 12 }, () => work()[0]));
  return { parts: Object.entries(sum).map(([k, v]) => [k, v / N]), gl: C[1] / N, n: C[0] / N, more, extra, fast };
}
export function report(R, extra) { // ms: how much sooner a picture is ready without that part. The second number: how much of our own code goes with it. The third, where the browser tells: how much of the graphics chip's own time
  const has = R.chip > 0, c = (v) => (Number.isNaN(v) ? '     ?' : v.toFixed(1).padStart(6));
  const f = (v, w = 5) => v.toFixed(1).padStart(w), z = (v) => (Math.abs(v) < Math.max(0.05, R.noise * 1.5) ? '    -' : f(v)), big = Math.max(1, ...R.res.filter((q) => !q.bare).map((q) => q.ms)), bar = (q) => (q.ms < R.noise * 1.5 ? '' : '█'.repeat(Math.max(0, Math.round(q.ms / big * 7)))), row = (q) => q.name.padEnd(15) + z(q.ms) + f(q.js, 6) + (has ? c(q.chip) : '  ' + bar(q));
  const bare = R.res.filter((q) => q.bare), rest = R.res.filter((q) => !q.bare).sort((a, b) => b.ms - a.ms), rate = (v) => String(Math.round(v)).padStart(6) + ' a second';
  const split = ({ split: S }) => (!S ? '' : '\n\nOur code         ms\n' + S.parts.map(([k, v]) => k.padEnd(15) + f(v)).join('\n') + '\nOf it orders   ' + f(S.gl) + ', ' + Math.round(S.n) + (S.extra ? '\n' + (Math.round(S.extra) + ' more').padEnd(15) + f(S.more) : '') + '\nFixed sum      ' + f(S.fast));
  return 'Speed test\n\nOne picture    ' + f(R.total, 6) + ' ms\nof it our code ' + f(R.js, 6) + ' ms\n' + (has ? 'the chip itself' + f(R.chip, 6) + ' ms\n' : '') + (Math.round(R.hz) + ' Hz allows').padEnd(15) + f(1000 / R.hz, 6) + ' ms\nYou see        ' + rate(R.fps) + '\nIt could do    ' + rate(1000 / R.total) + '\n\nLeft out, saves   ms  code' + (has ? '  chip' : '') + '\n' + rest.map(row).join('\n') + '\n' + bare.map((q) => 'All the rest'.padEnd(15) + f(q.left) + f(R.js - q.js, 6) + (has ? c(R.chip - q.chip) : '')).join('') + split(R) + (R.ride ? '\n' + R.ride : '') + '\n\n' + extra + '\n±' + R.noise.toFixed(1) + ', start ' + R.first.toFixed(1) + ', end ' + R.end.toFixed(1) + '\n\nTake a screenshot, then tap to close';
}
