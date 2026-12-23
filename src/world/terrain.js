// Terrain height field. The town is flat (y = 0) except where features say otherwise:
//   profile(pts, knots, o) - a height profile that follows a road: knots are [distance along pts, height],
//                            interpolated smoothly (monotone cubic); full height within o.flat metres of the
//                            line, easing out to nothing over the next o.fade metres.
//   mound(x, z, r, h)      - a smooth radial bump added on top.
// Where several profiles reach the same spot the nearest one wins (steep inverse-distance blend), so a road
// rides on its own profile and a profile of zeros pins a road flat next to a hill.
// bake() samples everything into a grid; heightAt() is then a bilinear lookup (cheap enough to call per
// vertex while building and every frame for the bike). Outside the grid the height is 0.

let current = null;
export function heightAt(x, z) { return current ? current.h(x, z) : 0; }

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// monotone cubic (Fritsch-Carlson) through [s, h] knots
function pchip(knots) {
  const n = knots.length, xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]), d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]), w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1]); m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  return (s) => {
    if (s <= xs[0]) return ys[0]; if (s >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (s > xs[i + 1]) i++;
    const hh = xs[i + 1] - xs[i], t = (s - xs[i]) / hh, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * hh * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * hh * m[i + 1];
  };
}

export function makeTerrain() {
  const profiles = [], mounds = [];
  let grid = null, gx0 = 0, gz0 = 0, nx = 0, nz = 0, cell = 2, inv = 0.5;
  const B = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  const grow = (x, z, r) => { B.minX = Math.min(B.minX, x - r); B.maxX = Math.max(B.maxX, x + r); B.minZ = Math.min(B.minZ, z - r); B.maxZ = Math.max(B.maxZ, z + r); };

  function raw(x, z) {
    let num = 0, den = 0, wmax = 0;
    for (const f of profiles) {
      if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
      // every segment votes with the height at its own nearest point, weighted steeply towards the closest
      // one: on the road its own profile wins outright, and away from it the field stays continuous
      // (taking only the single nearest point would tear a step along the inside of every bend)
      for (const g of f.segs) {
        let t = ((x - g.ax) * g.dx + (z - g.az) * g.dz) * g.il2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = g.ax + g.dx * t - x, pz = g.az + g.dz * t - z, d2 = px * px + pz * pz;
        if (d2 >= f.reach2) continue;
        const d = Math.sqrt(d2), w = d <= f.flat ? 1 : smooth(1 - (d - f.flat) / f.fade), k = w / ((d2 + 1) * (d2 + 1));
        num += k * f.fn(g.s + g.l * t); den += k; if (w > wmax) wmax = w;
      }
    }
    let h = den > 0 ? num / den * wmax : 0;
    for (const m of mounds) { const d = Math.hypot(x - m.x, z - m.z); if (d < m.r) h += m.h * smooth(1 - d / m.r); }
    return h;
  }

  const T = {
    bounds: B,
    profile(pts, knots, o = {}) {
      const flat = o.flat == null ? 30 : o.flat, fade = o.fade == null ? 40 : o.fade, reach = flat + fade, segs = [], fn = pchip(knots);
      let s = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 1e-6) continue;
        segs.push({ ax, az, dx, dz, l, il2: 1 / (l * l), s });
        // the grid only has to cover the parts that are not at zero
        for (let k = 0; k <= 8; k++) { const t = k / 8; if (Math.abs(fn(s + l * t)) > 1e-3) grow(ax + dx * t, az + dz * t, reach + 4); }
        s += l; x0 = Math.min(x0, ax, bx); x1 = Math.max(x1, ax, bx); z0 = Math.min(z0, az, bz); z1 = Math.max(z1, az, bz);
      }
      profiles.push({ segs, fn, flat, fade, reach2: reach * reach, x0: x0 - reach, x1: x1 + reach, z0: z0 - reach, z1: z1 + reach });
      return T;
    },
    mound(x, z, r, h) { mounds.push({ x, z, r, h }); grow(x, z, r + 4); return T; },
    bake(c = 2) {
      cell = c; inv = 1 / c;
      if (B.minX > B.maxX) { grid = null; current = T; return T; }
      gx0 = Math.floor(B.minX / c) * c; gz0 = Math.floor(B.minZ / c) * c;
      nx = Math.ceil((B.maxX - gx0) / c) + 1; nz = Math.ceil((B.maxZ - gz0) / c) + 1;
      grid = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) grid[j * nx + i] = (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) ? 0 : raw(gx0 + i * c, gz0 + j * c);
      current = T; return T;
    },
    h(x, z) {
      if (!grid) return 0;
      const fx = (x - gx0) * inv, fz = (z - gz0) * inv;
      if (!(fx >= 0 && fz >= 0 && fx < nx - 1 && fz < nz - 1)) return 0;
      const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * nx + i;
      const a = grid[o], b = grid[o + 1], cc = grid[o + nx], d = grid[o + nx + 1];
      return (a + (b - a) * u) * (1 - v) + (cc + (d - cc) * u) * v;
    },
    // does an x/z box touch the part of the world that is not flat?
    hits(x0, z0, x1, z1) { return !!grid && x1 > B.minX && x0 < B.maxX && z1 > B.minZ && z0 < B.maxZ; },
  };
  return T;
}
