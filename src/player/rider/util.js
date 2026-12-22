// Small maths / canvas helpers shared by the rider modules.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smax = (a, b, k = 0.5) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + k * k));

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// piecewise-linear table lookup: tab = [[x, v0, v1...], ...] sorted by x (ascending). Smooth (cosine) blend.
export function table(tab, x, col = 1, smooth = true) {
  if (x <= tab[0][0]) return tab[0][col];
  const n = tab.length; if (x >= tab[n - 1][0]) return tab[n - 1][col];
  let i = 1; while (tab[i][0] < x) i++;
  let t = (x - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]);
  if (smooth) t = t * t * (3 - 2 * t);
  return lerp(tab[i - 1][col], tab[i][col], t);
}
// Catmull-Rom through table points (C1 smooth, no flats at the knots)
export function spline(tab, x, col = 1) {
  const n = tab.length;
  if (x <= tab[0][0]) return tab[0][col]; if (x >= tab[n - 1][0]) return tab[n - 1][col];
  let i = 1; while (tab[i][0] < x) i++;
  const p0 = tab[Math.max(0, i - 2)], p1 = tab[i - 1], p2 = tab[i], p3 = tab[Math.min(n - 1, i + 1)];
  const h = p2[0] - p1[0], t = (x - p1[0]) / h;
  const m1 = (p2[col] - p0[col]) / (p2[0] - p0[0]) * h, m2 = (p3[col] - p1[col]) / (p3[0] - p1[0]) * h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[col] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[col] + (t3 - t2) * m2;
}

export function makeCanvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Tileable value-noise canvas (grey, alpha 255), used as an overlay for mottling / grain.
export function noiseCanvas(size, cells, seed, contrast = 1) {
  const R = rng(seed), g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = R();
  const c = makeCanvas(size), x = c.getContext('2d'), im = x.createImageData(size, size), d = im.data;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const fx = i / size * cells, fy = j / size * cells, ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells], cc = g[((iy + 1) % cells) * cells + ix], dd = g[((iy + 1) % cells) * cells + (ix + 1) % cells];
    let v = lerp(lerp(a, b, tx), lerp(cc, dd, tx), ty); v = clamp(0.5 + (v - 0.5) * contrast);
    const o = (j * size + i) * 4; d[o] = d[o + 1] = d[o + 2] = v * 255; d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
// per-pixel white noise canvas
export function grainCanvas(size, seed, lo = 0, hi = 255) {
  const R = rng(seed), c = makeCanvas(size), x = c.getContext('2d'), im = x.createImageData(size, size), d = im.data;
  for (let i = 0; i < size * size; i++) { const v = lo + (hi - lo) * R(); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
export function overlay(ctx, src, mode, alpha, scale = 1, x0 = 0, y0 = 0, w = ctx.canvas.width, h = ctx.canvas.height) {
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha;
  const sw = src.width * scale, sh = src.height * scale;
  for (let y = y0 - (y0 % sh); y < y0 + h; y += sh) for (let x = x0 - (x0 % sw); x < x0 + w; x += sw) ctx.drawImage(src, x, y, sw, sh);
  ctx.restore();
}
export const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
export function hex(h, a = 1, mul = 1) { return rgb(clamp(((h >> 16) & 255) * mul, 0, 255), clamp(((h >> 8) & 255) * mul, 0, 255), clamp((h & 255) * mul, 0, 255), a); }
