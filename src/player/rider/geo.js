// Skinned geometry builder: lofts of rings with bone weights, UV regions inside an atlas.
import * as THREE from 'three';
import { lerp } from './util.js';

export class Geo {
  constructor() { this.p = []; this.uv = []; this.si = []; this.sw = []; this.fl = []; this.idx = []; }
  get count() { return this.p.length / 3; }
  v(p, u, v, w, fl = 0) {
    const i = this.p.length / 3; this.p.push(p[0], p[1], p[2]); this.uv.push(u, v);
    const a = [0, 0, 0, 0], b = [0, 0, 0, 0]; let s = 0;
    for (let k = 0; k < Math.min(4, w.length); k++) { a[k] = w[k][0]; b[k] = w[k][1]; s += w[k][1]; }
    for (let k = 0; k < 4; k++) b[k] /= s || 1;
    this.si.push(...a); this.sw.push(...b); this.fl.push(fl); return i;
  }
  // rings: [{c:[x,y,z], rx, rz, v, w, ux?, uz?, n?, t0?, t1?, shape?(t), fl?}]
  // t runs 0..1 around: 0 = back (+uz), .25 = +ux (his right), .5 = front (-uz), .75 = -ux
  loft(rings, o = {}) {
    const seg = o.seg || 16, reg = o.region || [0, 0, 1, 1], rot = o.rot || 0, rows = [];
    for (const r of rings) {
      const row = [], t0 = r.t0 ?? o.t0 ?? 0, t1 = r.t1 ?? o.t1 ?? 1, n = r.n ?? o.n ?? 2, ux = r.ux || o.ux || [1, 0, 0], uz = r.uz || o.uz || [0, 0, 1];
      for (let k = 0; k <= seg; k++) {
        const t = t0 + (t1 - t0) * k / seg, a = Math.PI / 2 - 2 * Math.PI * t + rot, ca = Math.cos(a), sa = Math.sin(a);
        const m = r.shape ? r.shape(t) : 1;
        const ex = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n) * r.rx * m, ez = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n) * r.rz * m;
        const p = [r.c[0] + ux[0] * ex + uz[0] * ez, r.c[1] + ux[1] * ex + uz[1] * ez, r.c[2] + ux[2] * ex + uz[2] * ez];
        if (o.post) o.post(p, t, r);
        const tu = o.uFn ? o.uFn(t) : o.mirrorU ? 1 - t : t;
        let w = typeof r.w === 'function' ? r.w(p, t) : r.w; if (o.wfn) w = o.wfn(p, t, w);
        row.push(this.v(p, lerp(reg[0], reg[2], tu), lerp(reg[1], reg[3], typeof r.v === 'function' ? r.v(t) : r.v), w, typeof r.fl === 'function' ? r.fl(t) : (r.fl || 0)));
      }
      rows.push(row);
    }
    // orientation: make faces point away from the ring centres
    let flip = o.flip;
    if (flip === undefined) {
      const j = Math.max(0, Math.floor((rows.length - 1) / 2) - (rows.length > 2 ? 0 : 0)), k = Math.floor(seg / 3);
      const A = this.pt(rows[j][k]), B = this.pt(rows[j][k + 1]), C = this.pt(rows[Math.min(j + 1, rows.length - 1)][k]);
      const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
      const cc = rings[j].c; flip = nx * (A[0] - cc[0]) + ny * (A[1] - cc[1]) + nz * (A[2] - cc[2]) < 0;
    }
    const tri = (a, b, c) => { if (flip) this.idx.push(a, c, b); else this.idx.push(a, b, c); };
    for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < seg; k++) { const a = rows[j][k], b = rows[j][k + 1], c = rows[j + 1][k], d = rows[j + 1][k + 1]; tri(a, b, c); tri(b, d, c); }
    const cap = (row, r, end) => { const u = this.uv[row[0] * 2], v = this.uv[row[0] * 2 + 1]; const w = typeof r.w === 'function' ? r.w(r.c, 0) : r.w; const ci = this.v(r.capC || r.c, u, v, o.wfn ? o.wfn(r.c, 0, w) : w, 0); for (let k = 0; k < seg; k++) end ? tri(row[k], row[k + 1], ci) : tri(row[k + 1], row[k], ci); };
    if (o.capStart) cap(rows[0], rings[0], false);
    if (o.capEnd) cap(rows[rows.length - 1], rings[rings.length - 1], true);
    return rows;
  }
  // open-fronted loft: each ring's `gap` (in t units) is left open around the front (t = 0.5); built as two halves so UVs stay continuous
  loftOpen(rings, o = {}) {
    const seg = Math.max(2, Math.round((o.seg || 16) / 2));
    this.loft(rings.map((r) => ({ ...r, t0: 0, t1: 0.5 - (r.gap ?? o.gap ?? 0) })), { ...o, seg });
    this.loft(rings.map((r) => ({ ...r, t0: 0.5 + (r.gap ?? o.gap ?? 0), t1: 1 })), { ...o, seg });
  }
  pt(i) { return [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]; }
  // duplicate vertices [v0, count) mirrored in X with remapped bones, and their triangles (from index i0)
  mirror(v0, i0, boneMap) {
    const v1 = this.count, i1 = this.idx.length, off = v1 - v0;
    for (let i = v0; i < v1; i++) {
      this.p.push(-this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); this.uv.push(this.uv[i * 2], this.uv[i * 2 + 1]); this.fl.push(this.fl[i]);
      for (let k = 0; k < 4; k++) { const b = this.si[i * 4 + k]; this.si.push(boneMap[b] ?? b); this.sw.push(this.sw[i * 4 + k]); }
    }
    for (let i = i0; i < i1; i += 3) this.idx.push(this.idx[i] + off, this.idx[i + 2] + off, this.idx[i + 1] + off);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setAttribute('flut', new THREE.Float32BufferAttribute(this.fl, 1));
    g.setIndex(this.idx); g.computeVertexNormals();
    // weld normals of coincident vertices (UV seams)
    const n = g.attributes.normal.array, map = new Map(), P = this.p;
    for (let i = 0; i < this.count; i++) { const k = Math.round(P[i * 3] * 5000) + ',' + Math.round(P[i * 3 + 1] * 5000) + ',' + Math.round(P[i * 3 + 2] * 5000); let e = map.get(k); if (!e) map.set(k, e = [0, 0, 0, []]); e[0] += n[i * 3]; e[1] += n[i * 3 + 1]; e[2] += n[i * 3 + 2]; e[3].push(i); }
    for (const e of map.values()) if (e[3].length > 1) { const l = Math.hypot(e[0], e[1], e[2]) || 1; for (const i of e[3]) { n[i * 3] = e[0] / l; n[i * 3 + 1] = e[1] / l; n[i * 3 + 2] = e[2] / l; } }
    return g;
  }
}
