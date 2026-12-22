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

export function makeKit() {
  const buckets = new Map();
  let far = 0;
  const K = {
    setFar(f) { far = f ? 1 : 0; },
    add(geo, mat, M, c) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (M) g.applyMatrix4(M);
      const n = g.attributes.position.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      let col = g.attributes.color;
      if (!col) { col = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3); g.setAttribute('color', col); }
      if (c != null) { _c.set(c); const a = col.array; for (let i = 0; i < a.length; i += 3) { a[i] *= _c.r; a[i + 1] *= _c.g; a[i + 2] *= _c.b; } }
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
      g.morphAttributes = {};
      const key = mat.uuid + ':' + (mat.userData.cast === false ? 1 : far);
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { mat, far: mat.userData.cast === false ? 1 : far, list: [] });
      b.list.push(g);
    },
    // box with base at y
    box(mat, w, h, d, x, y, z, o = {}) {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
      metricUV(g, o.s || mat.userData.s || 1, o.sw);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c);
    },
    // box wall with darker grime band at its base and a faint one under the top
    wall(mat, w, h, d, x, y, z, o = {}) {
      const g = new THREE.BoxGeometry(w, h, d, 1, 3, 1); const p = g.attributes.position;
      const yb = Math.min(0.75, h * 0.3), yt = Math.max(h - 0.5, h * 0.8);
      for (let i = 0; i < p.count; i++) { const yy = p.getY(i) + h / 2; const k = Math.round(yy / (h / 3)); p.setY(i, k === 0 ? 0 : k === 1 ? yb : k === 2 ? yt : h); }
      g.computeVertexNormals(); metricUV(g, o.s || mat.userData.s || 1, o.sw);
      const gr = o.g == null ? 0.38 : o.g;
      shade(g, (px, py) => py < 0.01 ? 1 - gr : py > h - 0.01 ? 0.9 : 1);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c);
    },
    cyl(mat, rt, rb, h, x, y, z, o = {}) {
      const g = new THREE.CylinderGeometry(rt, rb, h, o.n || 8, 1, !!o.open); g.translate(0, h / 2, 0);
      if (mat.userData.s) { const uv = g.attributes.uv; const s = mat.userData.s; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(6.283 * Math.max(rt, rb) / s)), uv.getY(i) * h / s); }
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c);
    },
    sph(mat, r, x, y, z, o = {}) {
      const g = new THREE.SphereGeometry(r, o.n || 10, o.m || 7, 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI);
      if (o.sc) g.scale(o.sc[0], o.sc[1], o.sc[2]);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c);
    },
    cone(mat, r, h, x, y, z, o = {}) {
      const g = new THREE.ConeGeometry(r, h, o.n || 8); g.translate(0, h / 2, 0);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c);
    },
    // vertical quad facing local +z, centred at x,y,z. o.uv = atlas rect, else metric
    quad(mat, w, h, x, y, z, o = {}) {
      const g = new THREE.PlaneGeometry(w, h, o.sx || 1, o.sy || 1);
      if (o.uv) rectUV(g, o.uv); else if (o.rep) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * o.rep[0], uv.getY(i) * o.rep[1]); } else metricUV(g, o.s || mat.userData.s || 1);
      K.add(g, mat, M4(x, y, z, o.ry, o.P, o.rx, o.rz), o.c);
    },
    // horizontal quad, world-aligned metric UVs (or atlas rect)
    flat(mat, x0, z0, x1, z1, y, o = {}) {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      if (o.uv) rectUV(g, o.uv); else { const s = o.s || mat.userData.s || 1, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); }
      K.add(g, mat, o.P || null, o.c);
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
      K.add(g, mat, o.P ? m.premultiply(o.P) : m, o.c);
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
      K.add(g, mat, null, c);
    },
    finish(scene) {
      const meshes = [];
      for (const b of buckets.values()) {
        const mg = mergeGeometries(b.list, false); if (!mg) { console.warn('merge failed', b.mat.name); continue; }
        b.list.forEach((g) => g.dispose());
        const m = new THREE.Mesh(mg, b.mat); m.name = 'street:' + (b.mat.name || '?') + (b.far ? ':far' : '');
        m.castShadow = !b.far && !b.mat.transparent; m.receiveShadow = b.mat.userData.recv !== false && !b.mat.isMeshBasicMaterial;
        m.matrixAutoUpdate = false; if (b.mat.userData.order) m.renderOrder = b.mat.userData.order;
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
