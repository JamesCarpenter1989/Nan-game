// The speed test (Settings). A screen never shows more pictures than its own rate, so counting pictures a second cannot tell what is heavy. Here pictures are made without
// waiting for the screen: the next one starts as soon as the graphics chip is no more than two behind, and each is timed when the chip has finished it.
// (The first version waited for the chip after every single picture. The phone took all that waiting for an easy life and turned itself down: it said 34 a second where he was getting 63.)
// Each part of the scene is left out in turn, three rounds, always between two goes with everything on, so warming up or one hiccup cannot spoil a line.
// o: { renderer, frame, counter(), parts: [[name, off, on]], pause(), resume(), show(text) }. Nothing it switches off stays off.
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), mid = (a) => { const q = [...a].sort((x, y) => x - y), n = q.length >> 1; return q.length & 1 ? q[n] : (q[n - 1] + q[n]) / 2; };
export async function speedTest(o) {
  const gl = o.renderer.getContext(), ch = new MessageChannel(), next = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
  // 1. as he rides: what the screen does and how many pictures he really gets
  o.show('Speed test\n\nKeep still…'); await wait(600); const ticks = [], c0 = o.counter(), t0 = performance.now(); let last = 0;
  await new Promise((r) => { const f = (t) => { if (last) ticks.push(t - last); last = t; if (performance.now() - t0 > 2400) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const fps = (o.counter() - c0) * 1000 / (performance.now() - t0), good = ticks.filter((d) => d > 3).sort((a, b) => a - b), hz = good.length ? 1000 / good[good.length >> 3] : 60;
  // 2. flat out
  ch.port1.start?.(); let hidden = document.hidden; const seen = () => { if (document.hidden) hidden = true; }; document.addEventListener('visibilitychange', seen); o.pause(); let clock = performance.now(), off = null;
  // n pictures timed, after 3 that are not: [ms a picture, of that our own code]
  const batch = async (n) => { const W = 3, open = [], at = []; let made = 0, js = 0; const look = () => { while (open.length && gl.getSyncParameter(open[0], gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(open.shift()); at.push(performance.now()); } };
    while (at.length < W + n) { look(); if (made < W + n && open.length < 2) { const b = performance.now(); o.frame(clock += 16.7); if (made >= W) js += performance.now() - b; made++; open.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush(); } await next(); if (gl.isContextLost()) throw new Error('graphics lost'); }
    return [(at[W + n - 1] - at[W - 1]) / n, js / n]; };
  try {
    const guess = (await batch(3))[0], n = guess < 25 ? 24 : guess < 60 ? 12 : guess < 250 ? 4 : 2, rounds = guess < 250 ? 3 : 1; // 24: the shade is renewed over 12 pictures, so a go sees all of it
    if (guess < 250) for (const t = performance.now(); performance.now() - t < 2500;) await batch(12); // until the phone has settled
    const all = [], cost = o.parts.map(() => []), base = [];
    for (let r = 0; r < rounds; r++) for (let k = 0; k < o.parts.length; k++) { if (hidden) return null; o.show('Speed test\n\nKeep still… ' + Math.round((r * o.parts.length + k) / (rounds * o.parts.length) * 100) + '%'); await wait(16);
      const a = await batch(n); off = o.parts[k][2]; o.parts[k][1](); const b = await batch(n); off(); off = null; all.push(a); base.push([r, k]); cost[k].push(b); }
    all.push(await batch(n)); const L = o.parts.length, res = o.parts.map((p, k) => { const d = [0, 1].map((w) => mid(cost[k].map((b, r) => (all[r * L + k][w] + all[r * L + k + 1][w]) / 2 - b[w]))); return { name: p[0], ms: d[0], js: d[1], left: mid(cost[k].map((b) => b[0])) }; });
    const jump = all.slice(1).map((a, i) => Math.abs(a[0] - all[i][0])); return { fps, hz, total: mid(all.map((a) => a[0])), js: mid(all.map((a) => a[1])), noise: mid(jump) / 2, first: mid(all.slice(0, 4).map((a) => a[0])), end: mid(all.slice(-4).map((a) => a[0])), res, n, rounds };
  } finally { off?.(); document.removeEventListener('visibilitychange', seen); o.resume(); }
}
export function report(R, extra) { // ms: how much sooner a picture is ready without that part. The second number: how much of our own code goes with it
  const f = (v, w = 5) => v.toFixed(1).padStart(w), z = (v) => (Math.abs(v) < Math.max(0.05, R.noise * 1.5) ? '    -' : f(v)), big = Math.max(1, ...R.res.filter((q) => !q.bare).map((q) => q.ms)), bar = (q) => (q.ms < R.noise * 1.5 ? '' : '█'.repeat(Math.max(0, Math.round(q.ms / big * 7)))), row = (q) => q.name.padEnd(15) + z(q.ms) + f(q.js, 6) + '  ' + bar(q);
  const bare = R.res.filter((q) => q.bare), rest = R.res.filter((q) => !q.bare).sort((a, b) => b.ms - a.ms), rate = (v) => String(Math.round(v)).padStart(6) + ' a second';
  return 'Speed test\n\nOne picture    ' + f(R.total, 6) + ' ms\nof it our code ' + f(R.js, 6) + ' ms\n' + (Math.round(R.hz) + ' Hz allows').padEnd(15) + f(1000 / R.hz, 6) + ' ms\nYou see        ' + rate(R.fps) + '\nIt could do    ' + rate(1000 / R.total) + '\n\nLeft out, saves   ms  code\n' + rest.map(row).join('\n') + '\n' + bare.map((q) => 'All the rest'.padEnd(15) + f(q.left) + f(R.js - q.js, 6)).join('') + '\n\n' + extra + '\n±' + R.noise.toFixed(1) + ', start ' + R.first.toFixed(1) + ', end ' + R.end.toFixed(1) + '\n\nTake a screenshot, then tap to close';
}
