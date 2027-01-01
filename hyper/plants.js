// The plant library: every kind of tree and plant is stored once (assets/lib) and used again everywhere. A street only says which one stands where, how it is turned, its size, tint and light
// (`inst` in its scene.json and near.json, plants.bin). Here the full shapes are made of that, in a worker, leaf for leaf, in the same form as stored ones: nothing after this knows the difference.
// Made by hyper/plib.py, final_lib.sh and place.mjs in the workshop.
// Older streets were made with fewer leaves (kept so on purpose): k of 100 whole leaves are left out, always the same ones, never half a leaf. A plant of four crowns or fewer keeps them: a banana has three crowns, and losing one left a bare stem. Also used by place.mjs, which counts with it
export const thin = (d, n, k, mat) => {
  const P = d.pos, par = new Int32Array(n), at = new Map(), num = new Map(), map = new Int32Array(n).fill(-1), src = [], r = {}; for (let i = 0; i < n; i++) par[i] = i; const find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < n; i++) { const q = P[i * 4] * 4294967296 + P[i * 4 + 1] * 65536 + P[i * 4 + 2], s = at.get(q); if (s === undefined) at.set(q, i); else par[find(i)] = find(s); } for (let i = 0; i < d.idx.length; i += 3) { const a = find(d.idx[i]); par[find(d.idx[i + 1])] = a; par[find(d.idx[i + 2])] = a; }
  let few = 0; if (mat === 'leaf_frond' && d.idx.length > 600) for (let i = 0; i < n && few < 5; i++) if (find(i) === i) few++; const stays = (v) => { if (few && few < 5 && !(few === 3 && d.idx.length === 972) /* a frangipani's outer tufts, no crowns */) return true; const c = find(v); let q = num.get(c); if (q === undefined) { const h = Math.imul(num.size + 1, 1597334677) >>> 0; num.set(c, q = ((h ^ (h >>> 15)) >>> 0) / 4294967296 >= k); } return q; };
  for (const l of ['idx', 'l1', 'l2', 'sh']) if (d[l]) { const o = []; for (let i = 0; i < d[l].length; i += 3) if (stays(d[l][i])) for (let j = 0; j < 3; j++) { const v = d[l][i + j]; if (map[v] < 0) { map[v] = src.length; src.push(v); } o.push(map[v]); } r[l] = new Uint32Array(o); }
  for (const a in d) if (!r[a] && d[a]?.length) { const s = Math.round(d[a].length / n), o = new d[a].constructor(src.length * s); for (let i = 0; i < src.length; i++) for (let j = 0; j < s; j++) o[i * s + j] = d[a][src[i] * s + j]; r[a] = o; } return { d: r, n: src.length }; };
const WORK = (thin) => {
  const LIB = new Map(), LEAN = new Map(), REC = 716; // bytes per plant: 9 numbers, 20 largest values, 15 x 20 parts
  const shape = (e, t) => { const k = (e.near ? 'n' : 'b') + t, T = LIB.get(k); if (!e.th) return T; let q = LEAN.get(k + '|' + e.th); if (!q) { const { d, n } = thin(T.d, T.e.n2, e.th, e.mat); LEAN.set(k + '|' + e.th, q = { ...T, d, e: { ...T.e, n2: n } }); } return q; };
  onmessage = ({ data: q }) => {
    if (q.lib) { LIB.set(q.lib, q); return; }
    const { e, id } = q, n = e.n2, pos = new Uint16Array(n * 4), nrm = new Int8Array(n * 4), uv = new Uint16Array(n * 2), out = {}; for (const k of ['tint', 'aux', 'b0', 'b1', 'b2', 'b3', 'b4']) out[k] = new Uint8Array(n * 4);
    const { tint, aux, b0, b1, b2, b3, b4 } = out, idx = new Uint32Array(e.i), l1 = e.l1 && new Uint32Array(e.l1[2]), l2 = e.l2 && new Uint32Array(e.l2[2]), sh = e.sh && new Uint32Array(e.si); let o = 0, oi = 0, o1 = 0, o2 = 0, os = 0;
    const F = new Float32Array(q.rec), H = new Int16Array(q.rec), L = new Float32Array(20), W = new Float32Array(300), h = new Float32Array(15), byte = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : v + 0.5), enc = (v, s) => byte(Math.sqrt(v > 0 ? v / s : 0) * 255);
    // trees throw their shade with the first sixth of the list (world.js): put the first sixth of every tree there, or only the first tree of a group has a shadow
    const shade = e.tree && e.mat.startsWith('leaf_'); let os6 = 0; if (shade) for (const [t] of e.inst) oi += Math.floor(shape(e, t).d.idx.length / 18) * 3;
    e.inst.forEach(([t], w) => {
      const T = shape(e, t), E = T.e, d = T.d, R = w * REC / 4, px = F[R + 1], py = F[R + 2], pz = F[R + 3], s = F[R + 5], c = Math.cos(F[R + 4]), z_ = Math.sin(F[R + 4]), tr = Math.sqrt(F[R + 6]), tg = Math.sqrt(F[R + 7]), tb = Math.sqrt(F[R + 8]), [x0, y0, z0, x1, y1, z1] = T.box, [sx, sz] = T.spot, m = E.n2;
      for (let k = 0; k < 300; k++) W[k] = H[w * REC / 2 + 58 + k] / 32512 * F[R + 9 + k % 20];
      for (let i = 0; i < m; i++) { const a = i * 4, r = o + i, b = r * 4, x = E.lo[0] + d.pos[a] * E.sc - sx, y = E.lo[1] + d.pos[a + 1] * E.sc, z = E.lo[2] + d.pos[a + 2] * E.sc - sz;
        pos[b] = Math.max(0, Math.min(65535, (px + s * (c * x + z_ * z) - e.lo[0]) / e.sc + 0.5)); pos[b + 1] = Math.max(0, Math.min(65535, (py + s * y - e.lo[1]) / e.sc + 0.5)); pos[b + 2] = Math.max(0, Math.min(65535, (pz + s * (c * z - z_ * x) - e.lo[2]) / e.sc + 0.5));
        const nx = d.nrm[a], ny = d.nrm[a + 1], nz = d.nrm[a + 2]; nrm[b] = Math.round(c * nx + z_ * nz); nrm[b + 1] = ny; nrm[b + 2] = Math.round(c * nz - z_ * nx);
        for (let k = 0; k < 2; k++) uv[r * 2 + k] = Math.max(0, Math.min(65535, (E.ul[k] + d.uv[i * 2 + k] * E.us[k] - e.ul[k]) / e.us[k] + 0.5));
        tint[b] = byte(d.tint[a] * tr); tint[b + 1] = byte(d.tint[a + 1] * tg); tint[b + 2] = byte(d.tint[a + 2] * tb); for (let k = 0; k < 4; k++) aux[b + k] = d.aux[a + k];
        // light: a smooth correction (12 corners of a box round the plant, and which way the leaf faces) times what this leaf gets in the open
        const u = Math.min(1, Math.max(0, (x - x0) / (x1 - x0 || 1))), v = Math.min(1, Math.max(0, (z - z0) / (z1 - z0 || 1))), g = Math.min(2, Math.max(0, (y - y0) / (y1 - y0 || 1) * 2)), f = g < 1 ? 0 : 1, gf = g - f; h.fill(0);
        for (let k = 0; k < 2; k++) { const y_ = k ? gf : 1 - gf, j = (f + k) * 4; h[j] = (1 - u) * (1 - v) * y_; h[j + 1] = (1 - u) * v * y_; h[j + 2] = u * (1 - v) * y_; h[j + 3] = u * v * y_; } h[12] = nx / 254; h[13] = ny / 254; h[14] = nz / 254;
        for (let k = 0; k < 20; k++) { let t2 = h[12] * W[240 + k] + h[13] * W[260 + k] + h[14] * W[280 + k]; for (let j = f * 4; j < f * 4 + 8; j++) t2 += h[j] * W[j * 20 + k]; L[k] = t2 > 0 ? t2 : 0; }
        const B = (q8, sc) => { const v2 = q8 / 255; const l = v2 * v2 * sc; return l > 0.004 ? l : 0.004; }, vis = Math.max(d.b0[a + 3] / 255, 0.004), lam = vis + 0.03;
        b0[b] = enc(L[0] * B(d.b0[a], 1.5), 1.5); b0[b + 1] = enc(L[1] * B(d.b0[a + 1], 1.5), 1.5); b0[b + 2] = enc(L[2] * B(d.b0[a + 2], 1.5), 1.5); b0[b + 3] = byte(L[3] * vis * 255);
        for (let k = 0; k < 4; k++) b1[b + k] = enc(L[6 + k] * B(d.b1[a + k], 1), 1); b2[b] = enc(L[10] * B(d.b2[a], 1), 1); const mx = Math.max(L[11], L[12], L[13], 1e-3); for (let k = 0; k < 3; k++) b2[b + 1 + k] = enc(L[11 + k] / mx, 1);
        for (let k = 0; k < 3; k++) { b3[b + k] = enc(L[14 + k] * lam, 8); b4[b + k] = enc(L[17 + k] * lam, 8); } b3[b + 3] = byte(L[4] * Math.max(d.b3[a + 3] / 255, 0.004) * 255); b4[b + 3] = byte(L[5] * 255); }
      const put = (to, at, from, cnt) => { for (let i = 0; i < cnt; i++) to[at + i] = from[i] + o; return at + cnt; }, A = d.l1 || d.idx, B2 = d.l2 || A; { const n6 = shade ? Math.floor(d.idx.length / 18) * 3 : 0; for (let i = 0; i < n6; i++) idx[os6 + i] = d.idx[i] + o; os6 += n6; oi = put(idx, oi, n6 ? d.idx.subarray(n6) : d.idx, d.idx.length - n6); } if (l1) o1 = put(l1, o1, A, A.length); if (l2) o2 = put(l2, o2, B2, B2.length);
      if (sh) os = d.sh ? put(sh, os, d.sh, d.sh.length) : put(sh, os, d.idx, e.mat.startsWith('leaf_') ? Math.floor(d.idx.length / 18) * 3 : d.idx.length); o += m; });
    const u8 = (a) => new Uint8Array(a.buffer), r = { pos: u8(pos), nrm: u8(nrm), uv: u8(uv), ...out, idx, ...(l1 ? { l1 } : {}), ...(l2 ? { l2 } : {}), ...(sh ? { sh } : {}) }; postMessage({ id, r }, Object.values(r).map((a) => a.buffer));
  };
};
export function createPlants({ base, bin, unpack }) {
  let lib = null, W = null; const jobs = new Map(), sent = new Map(), places = new Map(); let id = 0;
  const open = () => lib ||= (async () => { const [J, N] = await Promise.all(['scene.json', 'near.json'].map((f) => fetch(base + f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }))), pc = [J, base], box = J.box;
    W = new Worker(URL.createObjectURL(new Blob(['(' + WORK + ')(' + thin + ')'], { type: 'text/javascript' }))); W.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); j(data.r); }; return { J, pc, box, near: N.flatMap((c) => c.m.map((e) => [e, c.f])), files: new Map() }; })().catch((e) => { lib = null; throw e; });
  const file = (L, f) => { let q = L.files.get(f); if (!q) { L.files.set(f, q = bin(L.pc, f).then((b) => new Uint8Array(b))); q.catch(() => L.files.delete(f)); } return q; };
  const send = (L, k) => { let q = sent.get(k); if (!q) { sent.set(k, q = (async () => { const n = +k.slice(1), [e, f] = k[0] === 'n' ? L.near[n] : [L.J.meshes[n], L.J.files[L.J.meshes[n].file]], d = await unpack(e, await file(L, f)), z = +e.zone.slice(1); if (k[0] === 'n') L.files.delete(f); d.pos = new Uint16Array(d.pos.buffer, d.pos.byteOffset, e.n2 * 4); d.uv = new Uint16Array(d.uv.buffer, d.uv.byteOffset, e.n2 * 2); d.nrm = new Int8Array(d.nrm.buffer, d.nrm.byteOffset, e.n2 * 4); W.postMessage({ lib: k, e: { n2: e.n2, lo: e.lo, sc: e.sc, ul: e.ul, us: e.us }, d, box: L.box[z], spot: L.J.spots[z] }); })()); q.catch(() => sent.delete(k)); } return q; };
  return async (pc, e) => { const L = await open(); let p = places.get(pc[1]); if (!p) { places.set(pc[1], p = bin(pc, 'plants.bin')); p.catch(() => places.delete(pc[1])); } p = await p; await Promise.all(e.inst.map(([t]) => send(L, (e.near ? 'n' : 'b') + t)));
    const rec = new Uint8Array(e.inst.length * 716), src = new Uint8Array(p); e.inst.forEach(([, n], i) => rec.set(src.subarray(n * 716, n * 716 + 716), i * 716)); return new Promise((ok) => { jobs.set(++id, ok); W.postMessage({ id, e, rec: rec.buffer }, [rec.buffer]); }); };
}
