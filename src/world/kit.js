// Geometry batching kit for the street: everything static is added to per-material
// buckets (with per-vertex tint) and merged into one mesh per material at the end.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _c = new THREE.Color(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();

export function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Matrix: P * T(x,y,z) * R(YXZ)
export function M4(x = 0, y = 0, z = 0, ry = 0, P = null, rx = 0, rz = 0) {
  const m = new THREE.Matrix4(); _e.set(rx, ry, rz, 'YXZ');
  m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s);
  return P ? m.premultiply(P) : m;
}

// UVs in metres from local position, picked per face by dominant normal axis.
export function metricUV(g, s = 1, swap = false) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    if (swap) { const t = u; u = v; v = t; }
    uv.setXY(i, u / s, v / s);
  }
  return g;
}
// Map the default 0..1 UVs of a geometry into an atlas rect [u0,v0,u1,v1]
export function rectUV(g, r) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * uv.getX(i), r[1] + (r[3] - r[1]) * uv.getY(i));
  return g;
}
// Per-vertex brightness from a function of local position (grime, canopy shading)
export function shade(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal;
  const col = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) { const f = fn(p.getX(i), p.getY(i), p.getZ(i), n ? n.getY(i) : 0); col.setXYZ(i, f, f, f); }
  g.setAttribute('color', col); return g;
}

// Box with chamfered vertical edges and a bevelled top; flat faces keep flat normals and the
// chamfer strips interpolate between them, so corners read as rounded for very few triangles.
// Base at y=0. ys = extra row heights for vertex shading. No bottom cap.
export function softBox(w, h, d, r, s = 1, ys = []) {
  r = Math.min(r, w * 0.45, d * 0.45); const rt = Math.min(r, h * 0.3), a = w / 2, b = d / 2;
  const prof = [[a, -b + r, 1, 0], [a, b - r, 1, 0], [a - r, b, 0, 1], [-a + r, b, 0, 1], [-a, b - r, -1, 0], [-a, -b + r, -1, 0], [-a + r, -b, 0, -1], [a - r, -b, 0, -1]];
  const rows = [0, ...ys.filter((y) => y > 0.01 && y < h - rt - 0.01), h - rt], pos = [], nor = [], uv = [], idx = [];
  let per = 0; const cum = [0]; for (let i = 0; i < 8; i++) { const p = prof[i], q = prof[(i + 1) % 8]; per += Math.hypot(q[0] - p[0], q[1] - p[1]); cum.push(per); }
  const ring = (y, inset, up) => { const st = pos.length / 3; for (let i = 0; i <= 8; i++) { const p = prof[i % 8]; pos.push(p[0] - p[2] * inset, y, p[1] - p[3] * inset); if (up) nor.push(p[2] * 0.5, 0.86, p[3] * 0.5); else nor.push(p[2], 0, p[3]); uv.push(cum[i] / s, y / s); } return st; };
  const starts = rows.map((y) => ring(y, 0, false)); starts.push(ring(h, rt, true));
  for (let k = 0; k < starts.length - 1; k++) for (let i = 0; i < 8; i++) { const A = starts[k] + i, B = A + 1, D = starts[k + 1] + i, C = D + 1; idx.push(A, D, C, A, C, B); }
  const c0 = pos.length / 3; pos.push(0, h, 0); nor.push(0, 1, 0); uv.push(0, 0);
  const t0 = pos.length / 3; for (let i = 0; i < 8; i++) { const p = prof[i]; pos.push(p[0] - p[2] * rt, h, p[1] - p[3] * rt); nor.push(0, 1, 0); uv.push((p[0]) / s, (p[1]) / s); }
  for (let i = 0; i < 8; i++) idx.push(c0, t0 + (i + 1) % 8, t0 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}


// ---- terrain: put a finished world-space geometry on the height field (see terrain.js) ----
// 'drape' : every vertex is lifted by the ground under it (roads, pavements, kerbs, markings, ground),
//           splitting triangles where the ground curves so slopes stay smooth;
// 'shear' : the same for long thin upright things (boundary walls, cables);
// 'rigid' : the whole piece is lifted by the ground under its anchor (buildings and props stay level).
function splitForTerrain(g, T, force, tol) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, C = g.attributes.color.array, nT = P.length / 9;
  const vert = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1], C[i * 3], C[i * 3 + 1], C[i * 3 + 2]];
  const mid = (a, b) => { const m = new Array(11); for (let k = 0; k < 11; k++) m[k] = (a[k] + b[k]) / 2; return m; };
  const f2 = force * force;
  // a triangle is split when one of its sides is long, or the ground along a side is not a straight line
  // (any hairline mismatch between neighbours is under `tol` and always has the layer below behind it)
  const need = (a, b) => {
    const ax = a[0], az = a[2], dx = b[0] - ax, dz = b[2] - az, l2 = dx * dx + dz * dz;
    if (l2 < 0.5 || !T.hits(Math.min(ax, b[0]), Math.min(az, b[2]), Math.max(ax, b[0]), Math.max(az, b[2]))) return 0;
    if (l2 > f2) return l2;
    const ha = T.h(ax, az), hb = T.h(b[0], b[2]);
    for (let k = 1; k < 4; k++) { const t = k / 4; if (Math.abs(T.h(ax + dx * t, az + dz * t) - (ha + (hb - ha) * t)) > tol) return l2; }
    return 0;
  };
  const out = [], stack = []; let split = false;
  const len2 = (a, b) => (b[0] - a[0]) * (b[0] - a[0]) + (b[2] - a[2]) * (b[2] - a[2]);
  for (let t = 0; t < nT; t++) {
    stack.push([vert(t * 3), vert(t * 3 + 1), vert(t * 3 + 2)]);
    while (stack.length) {
      const [a, b, c] = stack.pop();
      if (!need(a, b) && !need(b, c) && !need(c, a)) { out.push(a, b, c); continue; }
      // always bisect the longest side, so triangles keep their shape however deep the split goes
      const e0 = len2(a, b), e1 = len2(b, c), e2 = len2(c, a);
      if (Math.max(e0, e1, e2) < 0.5) { out.push(a, b, c); continue; }
      split = true;
      if (e0 >= e1 && e0 >= e2) { const m = mid(a, b); stack.push([a, m, c], [m, b, c]); }
      else if (e1 >= e2) { const m = mid(b, c); stack.push([a, b, m], [a, m, c]); }
      else { const m = mid(c, a); stack.push([a, b, m], [m, b, c]); }
    }
  }
  if (!split) return g;
  const n = out.length, p = new Float32Array(n * 3), nn = new Float32Array(n * 3), u = new Float32Array(n * 2), cc = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const v = out[i]; p[i * 3] = v[0]; p[i * 3 + 1] = v[1]; p[i * 3 + 2] = v[2]; nn[i * 3] = v[3]; nn[i * 3 + 1] = v[4]; nn[i * 3 + 2] = v[5]; u[i * 2] = v[6]; u[i * 2 + 1] = v[7]; cc[i * 3] = v[8]; cc[i * 3 + 1] = v[9]; cc[i * 3 + 2] = v[10]; }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); o.setAttribute('uv', new THREE.BufferAttribute(u, 2)); o.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  g.dispose(); return o;
}
function settle(g, T, bb, mode, ax, az, tol) {
  if (!mode) mode = (bb.max.y - bb.min.y < 0.4 && bb.max.y < 0.6) ? 'drape' : 'rigid';
  if (mode === 'rigid') {
    const dy = ax == null ? T.h((bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2) : T.h(ax, az);
    if (dy) { const a = g.attributes.position.array; for (let i = 1; i < a.length; i += 3) a[i] += dy; }
    return g;
  }
  g = splitForTerrain(g, T, mode === 'drape' ? 8 : 6, tol || 0.004);
  const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 1] += T.h(a[i], a[i + 2]);
  return g;
}

export const CHUNK = 180, VIEW_NEAR = 420, VIEW_FAR = 300;
export function makeKit() {
  const buckets = new Map(), chunks = [];
  let far = 0;
  const K = {
    grime: 1, // multiplier on the dark band at the foot of walls (set from WEAR.wallBase)
    setFar(f) { far = f ? 1 : 0; },
    get isFar() { return far; },
    // run fn with shadow casting off (small clutter)
    nc(fn) { const o = far; far = 1; try { return fn(); } finally { far = o; } },
    terrain: null, // set by the street builder: the baked height field
    anchor: null,  // [x, z] while a prop / building is being built: all its solid parts settle together
    // run fn with every solid piece settling on the ground at x,z (keeps multi-part things in one piece on slopes)
    at(x, z, fn) { const o = K.anchor; K.anchor = [x, z]; try { return fn(); } finally { K.anchor = o; } },
    // P = parent frame of the piece (its origin is the anchor), mode = 'drape' | 'shear' | 'rigid' | 'none' (default: by shape)
    add(geo, mat, M, c, P, mode, tol) {
      let g = geo.index ? geo.toNonIndexed() : geo;
      if (M) g.applyMatrix4(M);
      const n = g.attributes.position.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      let col = g.attributes.color;
      if (!col) { col = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3); g.setAttribute('color', col); }
      if (c != null) { _c.set(c); const a = col.array; for (let i = 0; i < a.length; i += 3) { a[i] *= _c.r; a[i + 1] *= _c.g; a[i + 2] *= _c.b; } }
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
      g.morphAttributes = {};
      // spatial chunk (CHUNK m cells) so far-away parts can be culled; very large pieces go in one global chunk
      g.computeBoundingBox(); const bb = g.boundingBox, T = K.terrain;
      if (T && mode !== 'none' && T.hits(bb.min.x, bb.min.z, bb.max.x, bb.max.z)) {
        const an = K.anchor || (P ? [P.elements[12], P.elements[14]] : null);
        g = settle(g, T, bb, mode, an ? an[0] : null, an ? an[1] : null, tol);
      }
      const big = bb.max.x - bb.min.x > CHUNK * 1.5 || bb.max.z - bb.min.z > CHUNK * 1.5;
      const cx = big ? 'g' : Math.floor((bb.min.x + bb.max.x) / 2 / CHUNK), cz = big ? 'g' : Math.floor((bb.min.z + bb.max.z) / 2 / CHUNK);
      const key = mat.uuid + ':' + (mat.userData.cast === false ? 1 : far) + ':' + cx + ',' + cz;
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { mat, far: mat.userData.cast === false ? 1 : far, list: [], cell: big ? null : [(cx + 0.5) * CHUNK, (cz + 0.5) * CHUNK] });
      b.list.push(g);
    },
    // box with base at y
    box(mat, w, h, d, x, y, z, o = {}) {
      const md = o.mode || (!o.P && !K.anchor && h >= 0.4 && Math.max(w, d) > 6 && Math.min(w, d) < 0.8 ? 'shear' : undefined);
      if (o.r) { K.add(softBox(w, h, d, o.r, o.s || mat.userData.s || 1), mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c, o.P, md); return; }
      const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
      metricUV(g, o.s || mat.userData.s || 1, o.sw);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c, o.P, md);
    },
    // box wall with darker grime band at its base and a faint one under the top
    wall(mat, w, h, d, x, y, z, o = {}) {
      const gr = (o.g == null ? 0.38 : o.g) * K.grime, yb = Math.min(0.75, h * 0.3), r = o.r == null ? Math.min(0.08, Math.min(w, d) * 0.24) : o.r;
      const low = h < 1.7, g = softBox(w, h, d, Math.max(0.012, r), o.s || mat.userData.s || 1, low ? [] : [yb]);
      shade(g, (px, py) => py < 0.01 ? 1 - gr * (low ? 0.75 : 1) : py > h - 0.2 ? 0.95 : 1);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c, o.P, o.mode || (!o.P && !K.anchor && Math.max(w, d) > 6 && Math.min(w, d) < 0.8 ? 'shear' : undefined));
    },
    cyl(mat, rt, rb, h, x, y, z, o = {}) {
      const g = new THREE.CylinderGeometry(rt, rb, h, o.n || 8, 1, !!o.open); g.translate(0, h / 2, 0);
      if (mat.userData.s) { const uv = g.attributes.uv; const s = mat.userData.s; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(6.283 * Math.max(rt, rb) / s)), uv.getY(i) * h / s); }
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c, o.P, o.mode);
    },
    sph(mat, r, x, y, z, o = {}) {
      const g = new THREE.SphereGeometry(r, o.n || 10, o.m || 7, 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI);
      if (o.sc) g.scale(o.sc[0], o.sc[1], o.sc[2]);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c, o.P, o.mode);
    },
    cone(mat, r, h, x, y, z, o = {}) {
      const g = new THREE.ConeGeometry(r, h, o.n || 8); g.translate(0, h / 2, 0);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c, o.P, o.mode);
    },
    // vertical quad facing local +z, centred at x,y,z. o.uv = atlas rect, else metric
    quad(mat, w, h, x, y, z, o = {}) {
      const g = new THREE.PlaneGeometry(w, h, o.sx || 1, o.sy || 1);
      if (o.uv) rectUV(g, o.uv); else if (o.rep) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * o.rep[0], uv.getY(i) * o.rep[1]); } else metricUV(g, o.s || mat.userData.s || 1);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c, o.P, o.mode || (!o.P && !K.anchor && w > 6 ? 'shear' : undefined));
    },
    // horizontal quad, world-aligned metric UVs (or atlas rect)
    flat(mat, x0, z0, x1, z1, y, o = {}) {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      if (o.uv) rectUV(g, o.uv); else { const s = o.s || mat.userData.s || 1, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); }
      K.add(g, mat, o.P || null, o.c, null, o.mode, o.tol);
    },
    // flat decal quad centred at x,z rotated ry
    decal(mat, rect, x, z, w, d, ry = 0, y = 0.035, c) {
      const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); rectUV(g, rect);
      K.add(g, mat, M4(x, y, z, ry), c);
    },
    rod(mat, a, b, r, o = {}) {
      const d = new THREE.Vector3().subVectors(b, a), L = d.length();
      const g = new THREE.CylinderGeometry(o.r2 == null ? r : o.r2, r, L, o.n || 6, 1, true);
      const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), _s);
      K.add(g, mat, o.P ? m.premultiply(o.P) : m, o.c, o.P, o.P || K.anchor ? undefined : 'shear');
    },
    // sagging cable between two points (3-sided tube)
    cable(mat, a, b, sag, r = 0.02, segs = 7, c) {
      const pos = [], idx = [];
      const dir = new THREE.Vector3().subVectors(b, a).normalize();
      const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i <= segs; i++) {
        const t = i / segs, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t);
        for (let k = 0; k < 3; k++) { const an = k * 2.094; pos.push(x + side.x * Math.cos(an) * r, y + Math.sin(an) * r, z + side.z * Math.cos(an) * r); }
      }
      for (let i = 0; i < segs; i++) for (let k = 0; k < 3; k++) { const a0 = i * 3 + k, a1 = i * 3 + (k + 1) % 3, b0 = a0 + 3, b1 = a1 + 3; idx.push(a0, b0, a1, a1, b0, b1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      K.add(g, mat, null, c, null, 'shear');
    },
    // hide chunks beyond the view distance (call every few frames with the camera position)
    cull(x, z, near = VIEW_NEAR, farD = VIEW_FAR) {
      for (const c of chunks) { const d = Math.hypot(c.x - x, c.z - z) - CHUNK * 0.71; c.m.visible = d < (c.far ? farD : near); }
    },
    finish(scene) {
      const meshes = [];
      for (const b of buckets.values()) {
        const mg = mergeGeometries(b.list, false); if (!mg) { console.warn('merge failed', b.mat.name); continue; }
        b.list.forEach((g) => g.dispose());
        const m = new THREE.Mesh(mg, b.mat); m.name = 'street:' + (b.mat.name || '?') + (b.far ? ':far' : '');
        m.castShadow = !b.far && !b.mat.transparent; m.receiveShadow = b.mat.userData.recv !== false && !b.mat.isMeshBasicMaterial;
        m.matrixAutoUpdate = false; if (b.mat.userData.order) m.renderOrder = b.mat.userData.order;
        if (b.cell) chunks.push({ m, x: b.cell[0], z: b.cell[1], far: b.far });
        scene.add(m); meshes.push(m);
      }
      buckets.clear(); return meshes;
    },
  };
  return K;
}

// 2D oriented-box overlap (SAT). Boxes: {x,z,hw,hd,ry}
export function obbHit(a, b, pad = 0) {
  const ax = [[Math.cos(a.ry), -Math.sin(a.ry)], [Math.sin(a.ry), Math.cos(a.ry)]];
  const bx = [[Math.cos(b.ry), -Math.sin(b.ry)], [Math.sin(b.ry), Math.cos(b.ry)]];
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const [ux, uz] of [...ax, ...bx]) {
    const ra = Math.abs(ux * ax[0][0] + uz * ax[0][1]) * a.hw + Math.abs(ux * ax[1][0] + uz * ax[1][1]) * a.hd;
    const rb = Math.abs(ux * bx[0][0] + uz * bx[0][1]) * b.hw + Math.abs(ux * bx[1][0] + uz * bx[1][1]) * b.hd;
    if (Math.abs(dx * ux + dz * uz) > ra + rb + pad) return false;
  }
  return true;
}
