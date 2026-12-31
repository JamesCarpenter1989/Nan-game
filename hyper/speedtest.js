// The speed test (Settings). A screen never shows more pictures than its own rate, so counting pictures a second cannot tell what is heavy. Here every picture is made
// straight after the last one, without waiting for the screen, and timed until the graphics chip has really finished it (reading one dot back makes it finish).
// Each part of the scene is left out in turn, three rounds, always between two goes with everything on, so warming up or one hiccup cannot spoil a line.
// o: { renderer, street, frame, size(), counter(), parts: [[name, off, on]], pause(), resume(), show(text) }. Nothing it switches off stays off.
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), mid = (a) => { const q = [...a].sort((x, y) => x - y), n = q.length >> 1; return q.length & 1 ? q[n] : (q[n - 1] + q[n]) / 2; };
export async function speedTest(o) {
  const gl = o.renderer.getContext(), dot = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
  // 1. as he rides: what the screen does and how many pictures he really gets
  o.show('Speed test\n\nKeep still…'); await wait(600); const ticks = [], c0 = o.counter(), t0 = performance.now(); let last = 0;
  await new Promise((r) => { const f = (t) => { if (last) ticks.push(t - last); last = t; if (performance.now() - t0 > 2400) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const fps = (o.counter() - c0) * 1000 / (performance.now() - t0), good = ticks.filter((d) => d > 3).sort((a, b) => a - b), hz = good.length ? 1000 / good[good.length >> 3] : 60;
  // 2. flat out
  let hidden = document.hidden; const seen = () => { if (document.hidden) hidden = true; }; document.addEventListener('visibilitychange', seen); o.pause(); let clock = performance.now(), off = null;
  const one = () => o.frame(clock += 16.7), batch = (n) => { one(); one(); done(); let js = 0; const a = performance.now(); for (let i = 0; i < n; i++) { const b = performance.now(); one(); js += performance.now() - b; done(); } return [(performance.now() - a) / n, js / n]; };
  try {
    batch(1); const guess = batch(2)[0], n = guess < 30 ? 12 : guess < 80 ? 6 : guess < 250 ? 2 : 1, rounds = guess < 250 ? 3 : 1; // 12: the shade is renewed over 12 pictures, so a go sees all of it
    const all = [], cost = o.parts.map(() => []), base = [];
    for (let r = 0; r < rounds; r++) for (let k = 0; k < o.parts.length; k++) { if (hidden) return null; o.show('Speed test\n\nKeep still… ' + Math.round((r * o.parts.length + k) / (rounds * o.parts.length) * 100) + '%'); await wait(16);
      const a = batch(n); off = o.parts[k][2]; o.parts[k][1](); const b = batch(n); off(); off = null; all.push(a); base.push([r, k]); cost[k].push(b); }
    all.push(batch(n)); const L = o.parts.length, res = o.parts.map((p, k) => { const d = [0, 1].map((w) => mid(cost[k].map((b, r) => (all[r * L + k][w] + all[r * L + k + 1][w]) / 2 - b[w]))); return { name: p[0], ms: d[0], js: d[1], left: mid(cost[k].map((b) => b[0])) }; });
    let flat = 0; { one(); done(); const a = performance.now(), m = n * 2; for (let i = 0; i < m; i++) one(); done(); flat = m * 1000 / (performance.now() - a); } // as many as it can when code and graphics chip work side by side
    const jump = all.slice(1).map((a, i) => Math.abs(a[0] - all[i][0])); return { fps, hz, total: mid(all.map((a) => a[0])), js: mid(all.map((a) => a[1])), flat, noise: mid(jump) / 2, first: mid(all.slice(0, 4).map((a) => a[0])), end: mid(all.slice(-4).map((a) => a[0])), res, n, rounds };
  } finally { off?.(); document.removeEventListener('visibilitychange', seen); o.resume(); }
}
export function report(R, extra) {
  const f = (v, w = 5) => v.toFixed(1).padStart(w), big = Math.max(1, ...R.res.filter((q) => !q.bare).map((q) => q.ms)), row = (q) => q.name.padEnd(16) + (Math.abs(q.ms) < Math.max(0.1, R.noise) ? '    0' : f(q.ms)) + '  ' + '█'.repeat(Math.max(0, Math.round(q.ms / big * 9)));
  const bare = R.res.filter((q) => q.bare), rest = R.res.filter((q) => !q.bare).sort((a, b) => b.ms - a.ms);
  return 'Speed test\n\nOne picture    ' + f(R.total, 6) + ' ms\n' + (Math.round(R.hz) + ' Hz allows').padEnd(15) + f(1000 / R.hz, 6) + ' ms\nYou see        ' + String(Math.round(R.fps)).padStart(6) + ' a second\nIt could do    ' + String(Math.round(R.flat)).padStart(6) + ' a second\n\nWhat each part costs, ms\n' + rest.map(row).join('\n') + '\n' + bare.map((q) => 'All the rest'.padEnd(16) + f(q.left)).join('') + '\n\n' + extra + '\ncode ' + R.js.toFixed(1) + ', ±' + R.noise.toFixed(1) + ', start ' + R.first.toFixed(1) + ', end ' + R.end.toFixed(1) + '\n\nTake a screenshot, then tap to close';
}
