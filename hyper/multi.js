// One order per material: everything a street has in one paint lives in one set of buffers and goes to the graphics chip in a single call,
// as a list of the pieces that are in view, each at the detail its distance needs. (Hundreds of separate meshes cost a phone far more time than their triangles do.)
import * as THREE from 'three';
const NAMES = [['position', 3, 4, 'FLOAT', false], ['normal', 4, 1, 'BYTE', true], ['uv', 2, 4, 'FLOAT', false], ...['tint', 'aux', 'b0', 'b1', 'b2', 'b3', 'b4'].map((n) => [n, 4, 1, 'UNSIGNED_BYTE', true])];
export function createPacker(renderer, S) { // S: live settings { probing, near, low, wideCam(), owned(i) }
  const gl = renderer.getContext(), P = new THREE.Matrix4(), F = new THREE.Frustum(), cams = new WeakMap(), can = !!gl.getExtension('WEBGL_multi_draw');
  const desk = gl.createVertexArray(), onDesk = (fn) => { const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(desk); fn(); gl.bindVertexArray(was); }; // index lists may only ever be bound as such; doing it on our own array object leaves three's alone
  function planes(cam) { // the edges of the view, worked out once per picture
    const id = renderer.info.render.frame; let c = cams.get(cam); if (!c) cams.set(cam, c = { id: -1, p: new Float64Array(24), x: 0, y: 0, z: 0 }); if (c.id === id && !S.fresh) return c; c.id = id;
    F.setFromProjectionMatrix(P.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); for (let i = 0; i < 6; i++) { const q = F.planes[i]; c.p[i * 4] = q.normal.x; c.p[i * 4 + 1] = q.normal.y; c.p[i * 4 + 2] = q.normal.z; c.p[i * 4 + 3] = q.constant; } const e = cam.matrixWorld.elements; c.x = e[12]; c.y = e[13]; c.z = e[14]; return c; }
  const inView = (p, q) => { for (let i = 0; i < 24; i += 4) if (p[i] * q.x + p[i + 1] * q.y + p[i + 2] * q.z + p[i + 3] < -q.r) return false; return true; };
  function begin() { // the buffers of one street load
    const books = new Map(), out = [];
    const want = (mat, order, verts, index) => { const k = mat.uuid + order; let b = books.get(k); if (!b) books.set(k, b = { mat, order, V: 0, I: 0, v: 0, i: 0, buf: null, parts: [], cast: [], mesh: null }); b.V += verts; b.I += index; };
    function open(b) { const mk = (bytes) => { const x = gl.createBuffer(); gl.bindBuffer(gl.COPY_WRITE_BUFFER, x); gl.bufferData(gl.COPY_WRITE_BUFFER, bytes, gl.STATIC_DRAW); return x; }; b.buf = NAMES.map(([, n, s]) => mk(b.V * n * s)); b.ix = gl.createBuffer(); onDesk(() => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ix); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.I * 4, gl.STATIC_DRAW); }); }
    // take meshes that share one vertex list; `lists` are index lists on it. Returns false when it does not fit
    function put(b, g, lo, sc, lists) { const A = g.attributes, n = A.position.count, need = lists.reduce((a, q) => a + q.length, 0); if (!b || b.v + n > b.V || b.i + need > b.I) return null; if (!b.buf) open(b);
      const p = A.position.array, X = new Float32Array(n * 3); for (let i = 0, j = 0, k = 0; i < n; i++, j += 3, k += 4) { X[j] = lo[0] + p[k] * sc; X[j + 1] = lo[1] + p[k + 1] * sc; X[j + 2] = lo[2] + p[k + 2] * sc; }
      NAMES.forEach(([name, m, s], i) => { gl.bindBuffer(gl.COPY_WRITE_BUFFER, b.buf[i]); gl.bufferSubData(gl.COPY_WRITE_BUFFER, b.v * m * s, i ? A[name].array : X); });
      const all = new Uint32Array(need), at = []; let o = 0; for (const q of lists) { at.push([(b.i + o) * 4, q.length]); for (let i = 0; i < q.length; i++) all[o + i] = q[i] + b.v; o += q.length; } if (need) onDesk(() => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ix); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, b.i * 4, all); }); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); b.v += n; b.i += need; return at; }
    function finish() { for (const b of books.values()) if (b.buf && (b.parts.length || b.cast.length)) out.push(build(b)); return out; }
    function abandon() { for (const b of books.values()) if (b.buf && !b.mesh) { b.buf.forEach((x) => gl.deleteBuffer(x)); gl.deleteBuffer(b.ix); } }
    return { want, put, finish, abandon, book: (mat, order) => books.get(mat.uuid + order) };
  }
  let turn = 0;
  function build(b) { const g = new THREE.BufferGeometry(); NAMES.forEach(([name, n, s, t, norm], i) => g.setAttribute(name, new THREE.GLBufferAttribute(b.buf[i], gl[t], n, s, b.V, norm))); g.setIndex(new THREE.GLBufferAttribute(b.ix, gl.UNSIGNED_INT, 1, 4, b.I)); g.addEventListener('dispose', () => { b.buf.forEach((x) => gl.deleteBuffer(x)); gl.deleteBuffer(b.ix); }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = b.mesh = new THREE.Mesh(g, b.mat), parts = b.parts, cast = b.cast, N = Math.max(parts.length, cast.length), M = m.multi = { s: new Int32Array(N), c: new Int32Array(N), n: 0 }, phase = turn++ % 24; let tick = 0;
    m.name = b.name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = b.order; m.receiveShadow = true; m.castShadow = cast.length > 0; m.layers.enable(2); m.userData.packed = true; m.userData.parts = parts; m.userData.light = true;
    m.onBeforeRender = (r, sc, cam) => { const c = planes(cam), p = c.p, probe = S.probing || !(cam.layers.mask & 1); let n = 0; const s = M.s, k = M.c;
      if (probe && cast.length) { for (let i = 0; i < cast.length; i++) { const q = cast[i]; if (q.nearOnly || !inView(p, q)) continue; const a = q.w || q.a; s[n] = a[0]; k[n++] = a[1]; } M.n = n; return; } // reflections use the light shapes
      if (!probe && (tick++ % 24) === phase) parts.sort((u, v) => u.d - v.d); // nearest first: what stands behind it is skipped early
      for (let i = 0; i < parts.length; i++) { const q = parts[i]; if (q.owner >= 0 && S.owned(q.owner)) continue; const o = q.detail && q.link && q.link.body || q, d = q.d = Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z) - o.r;
        if (q.link) { const close = !probe && d < (q.tree ? S.far : 14); if (q.detail ? !close : close && q.link.on) continue; } else if (q.detail && (probe || d > 14)) continue; // near by the full detail, else the body: never both
        if (!inView(p, q)) continue;
        if (q.small && (probe || d > 70)) continue; let a = q.a; if (probe) a = q.far || q.l2 || q.l1 || a; else if (q.far) { if (d > (q.at ? S.far - 4 : S.far)) { a = q.far; q.at = 1; } else q.at = 0; } else if (d > (q.at === 2 ? 56 : 62)) { a = q.l2 || q.l1 || a; q.at = 2; } else if (d > (q.at ? 12 : 14)) { a = q.l1 || a; q.at = 1; } else q.at = 0;
        let num = a[1]; if (q.leaf && a !== q.far) { const t = 1 - (Math.max(0, d) - S.near) / 45; num = Math.floor(num * Math.max(S.low, Math.min(1, t)) / 3) * 3; } if (num) { s[n] = a[0]; k[n++] = num; } } M.n = n; };
    m.onBeforeShadow = (r, ob, cam, sh) => { const c = planes(sh), p = c.p, wide = sh === S.wideCam(), s = M.s, k = M.c; let n = 0; for (let i = 0; i < cast.length; i++) { const q = cast[i]; if ((wide && q.nearOnly) || !inView(p, q)) continue; const a = (wide && q.w) || q.a; s[n] = a[0]; k[n++] = a[1]; } M.n = n; };
    return m; }
  return { begin, can };
}
