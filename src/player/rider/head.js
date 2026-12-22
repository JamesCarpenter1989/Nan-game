// Head geometry: sculpted skin mesh (+ears), eyeballs, hair strand cards, beard fibre shells, earring.
import * as THREE from 'three';
import { clamp, lerp, sstep, rng } from './util.js';
import { Y0, EYE, DEG, U, V, baseR, basePoint, sculpt, eyeLids, hairline, beardDensity } from './headshape.js';

export const HEAD_ORIGIN = [0, 1.678, 0.012];     // head-space origin in bind-pose rider space (metres)
// head space (cm, +Z front, +X his left) -> rider bind space (m, -Z front, -X his left)
export const toWorld = (p, o = [0, 0, 0]) => [-p[0] * 0.01 + HEAD_ORIGIN[0] - o[0], p[1] * 0.01 + HEAD_ORIGIN[1] - o[1], -p[2] * 0.01 + HEAD_ORIGIN[2] - o[2]];

function distribute(n, a, b, dens) {
  const M = 3000, cum = [0]; for (let i = 0; i < M; i++) cum.push(cum[i] + dens(a + (b - a) * (i + 0.5) / M));
  const out = []; let k = 0;
  for (let i = 0; i <= n; i++) { const tg = cum[M] * i / n; while (k < M - 1 && cum[k + 1] < tg) k++; out.push(a + (b - a) * (k + clamp((tg - cum[k]) / (cum[k + 1] - cum[k]))) / M); }
  out[0] = a; out[n] = b; return out;
}
const g1 = (x, c, s) => Math.exp(-(((x - c) / s) ** 2));

export function buildSkin(bones) {
  const NC = 96, NR = 78, NCAP = 11;
  const half = distribute(NC / 2, 0, 180, (t) => 0.34 + 1.6 * g1(t, 0, 55) + 3.4 * g1(t, 19.5, 8) + 2.2 * g1(t, 0, 7) + 0.7 * g1(t, 86, 12));
  const ths = []; for (let i = NC / 2; i > 0; i--) ths.push(-half[i] * DEG); for (let i = 0; i <= NC / 2; i++) ths.push(half[i] * DEG);
  const ys = []; for (let j = 0; j < NCAP; j++) ys.push(3 + 8.2 * Math.sin((90 - 1.5 - j * 88.5 / NCAP) * DEG));
  const low = distribute(NR, -3, 23.5, (t) => { const y = -t; return (y < -13 ? 0.42 : 1) + 4.6 * g1(y, 0.08, 0.7) + 1.2 * g1(y, 1.7, 0.8) + 2.3 * g1(y, -4.75, 0.75) + 3.0 * g1(y, -7.5, 0.9) + 1.5 * g1(y, -13, 1.1); });
  for (const t of low) ys.push(-t);
  const W = NC + 1, H = ys.length, pos = [], uv = [], dens = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const th = ths[i], y = ys[j]; const p = sculpt(basePoint(th, y));
    let u = i === 0 ? 0 : i === NC ? 1 : U(Math.atan2(p[0], p[2]));
    // eye opening: snap the nearest row onto the lid margins, push the inside back into a pocket
    const lid = p[2] > 4 ? eyeLids(Math.abs(p[0])) : null;
    if (lid) {
      const [yl, yu] = lid, d = 0.058;
      if (Math.abs(p[1] - yu) < d) p[1] = yu; else if (Math.abs(p[1] - yl) < d) p[1] = yl;
      else if (p[1] < yu && p[1] > yl) p[2] -= 0.8;
    }
    pos.push(p[0], p[1], p[2]); uv.push(u, V(p[1]));
    dens.push(beardDensity(Math.abs(Math.atan2(p[0], p[2])) / DEG, p[1]));
  }
  const idx = [];
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < NC; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const nHead = pos.length / 3;
  addEar(pos, uv, idx, 1); addEar(pos, uv, idx, -1);
  // normals in head space
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nor = g.attributes.normal.array;
  for (let j = 0; j < H; j++) { const a = (j * W) * 3, b = (j * W + NC) * 3; for (let k = 0; k < 3; k++) { const m = nor[a + k] + nor[b + k]; nor[a + k] = nor[b + k] = m; } const l = Math.hypot(nor[a], nor[a + 1], nor[a + 2]) || 1; for (let k = 0; k < 3; k++) { nor[a + k] /= l; nor[b + k] /= l; } }
  g.dispose();
  // world-space skinned geometry
  const n = pos.length / 3, wp = new Float32Array(n * 3), wn = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], w = toWorld(p); wp.set(w, i * 3);
    wn[i * 3] = -nor[i * 3]; wn[i * 3 + 1] = nor[i * 3 + 1]; wn[i * 3 + 2] = -nor[i * 3 + 2];
    const wh = sstep(-16, -11.5, p[1] + 0.25 * p[2]), wc = (1 - wh) * sstep(-15.5, -21, p[1]);
    si.set([bones.head, bones.neck, bones.chest, 0], i * 4); sw.set([wh, 1 - wh - wc, wc, 0], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(wp, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(wn, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(idx);
  return { geo, head: { pos, nor, uv, idx, dens, nHead, W, H } };
}

// ---------------- ears ----------------
function addEar(pos, uv, idx, side) {
  const NA = 30, NRr = 7, base = pos.length / 3, tl = 11 * DEG;
  const C = [6.9, -0.95, -1.4], F = [0, Math.sin(tl), Math.cos(tl)], Uv = [0, Math.cos(tl), -Math.sin(tl)];
  const bump = (r, c, w) => Math.exp(-(((r - c) / w) ** 2));
  const put = (f, u, o) => { pos.push(side * (C[0] + o), C[1] + F[1] * f + Uv[1] * u, C[2] + F[2] * f + Uv[2] * u); uv.push(0.09 + f / 4.6 * 0.14, 0.9325 + u / 7 * 0.115); };
  const f0 = 0.3, u0 = -0.15;
  for (let k = 0; k < NA; k++) {
    const aD = k * 360 / NA, a = aD * DEG, ca = Math.cos(a), sa = Math.sin(a);
    const Hh = ca >= 0 ? 3.05 : 3.25, Wd = (sa >= 0 ? 1.85 : 1.38) * (1 + 0.2 * ca);
    const of = -sa * Wd, ou = ca * Hh;
    const lb = Math.exp(-(((aD - 180) / 30) ** 2));
    let hel = aD < 200 ? 1 : aD < 232 ? 1 - (aD - 200) / 32 : aD < 292 ? 0 : Math.min(1, (aD - 292) / 36); hel *= 1 - 0.85 * lb;
    const ah = Math.exp(-(((aD - 95) / 62) ** 4));
    for (let m = 0; m <= NRr; m++) {
      const rho = 0.1 + 0.9 * m / NRr, f = lerp(f0, of, rho), u = lerp(u0, ou, rho);
      const fN = clamp((1.45 - f) / 3.3);
      let o = 0.1 + 0.98 * Math.pow(fN, 1.15);
      o += hel * 0.3 * bump(rho, 0.9, 0.1) - hel * 0.13 * bump(rho, 0.71, 0.08) - (rho > 0.97 ? 0.2 * hel : 0);
      o += 0.26 * ah * bump(rho, 0.52, 0.1);
      o -= 0.85 * (1 - lb * 0.7) * clamp(1 - (rho / 0.44) ** 2);
      o += 0.38 * Math.exp(-(((aD - 268) / 24) ** 2)) * bump(rho, 0.8, 0.2) + 0.1 * lb;
      put(f, u, o);
    }
    put(lerp(f0, of, 0.62) - 0.25, lerp(u0, ou, 0.62), -0.5);   // back wall ring (inside the head)
  }
  const R = NRr + 2, v = (k, m) => base + ((k + NA) % NA) * R + m;
  const tri = (a, b, c) => { if (side > 0) idx.push(a, b, c); else idx.push(a, c, b); };
  for (let k = 0; k < NA; k++) for (let m = 0; m < NRr + 1; m++) { const a = v(k, m), b = v(k + 1, m), c = v(k, m + 1), d = v(k + 1, m + 1); tri(a, b, c); tri(b, d, c); }
  const cI = pos.length / 3; put(f0, u0, 0.1 - 0.75 + 1.2 * Math.pow(clamp((1.45 - f0) / 3.3), 1.15));
  for (let k = 0; k < NA; k++) tri(cI, v(k + 1, 0), v(k, 0));
}

// ---------------- eyes ----------------
export function buildEyes(origin) {
  const pos = [], uv = [], nor = [], idx = [], NA = 20, NRr = 7;
  for (const s of [1, -1]) {
    const base = pos.length / 3, yaw = s * 3.5 * DEG, cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (let m = 0; m <= NRr; m++) for (let k = 0; k < NA; k++) {
      const al = m / NRr * 80 * DEG, a = k / NA * Math.PI * 2;
      let x = Math.sin(al) * Math.cos(a), y = Math.sin(al) * Math.sin(a), z = Math.cos(al);
      const u = 0.5 + x * 0.5, v = 0.5 + y * 0.5;
      const xr = x * cy + z * sy, zr = -x * sy + z * cy;
      const w = toWorld([s * EYE.x + xr * EYE.r, EYE.y + y * EYE.r, EYE.z + zr * EYE.r], origin);
      pos.push(...w); nor.push(-xr, y, -zr); uv.push(s > 0 ? u : 1 - u, v);
    }
    for (let m = 0; m < NRr; m++) for (let k = 0; k < NA; k++) { const a = base + m * NA + k, b = base + m * NA + (k + 1) % NA, c = a + NA, d = b + NA; idx.push(a, c, b, b, c, d); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

// ---------------- hair: strand cards along a swept-back flow field ----------------
const HC = [0, 1.5, -0.5];
function skullPoint(d) {
  let a = 0, b = 16;
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2, x = HC[0] + d[0] * m, y = HC[1] + d[1] * m, z = HC[2] + d[2] * m; if (y < 11.15 && Math.hypot(x, z) < baseR(Math.atan2(x, z), y)) a = m; else b = m; }
  return [HC[0] + d[0] * a, HC[1] + d[1] * a, HC[2] + d[2] * a];
}
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const rad = (p) => norm([p[0] - HC[0], p[1] - HC[1], p[2] - HC[2]]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function buildHair(origin, seed = 7) {
  const R = rng(seed), pos = [], nor = [], uv = [], col = [], flut = [], idx = [];
  const seeds = [];
  const fib = (M, rot, layer) => { for (let i = 0; i < M; i++) { const y = 1 - 2 * (i + 0.5) / M, r = Math.sqrt(1 - y * y), a = i * 2.39996 + rot; const p = skullPoint(norm([r * Math.cos(a) + (R() - 0.5) * 0.08, y + (R() - 0.5) * 0.08, r * Math.sin(a)])); const ad = Math.abs(Math.atan2(p[0], p[2])) / DEG; if (p[1] > hairline(ad) + 0.4) seeds.push({ p, layer }); } };
  fib(560, 0.3, 0); fib(430, 1.7, 1);
  for (let i = 0; i < 160; i++) { const ad = (i + 0.5) / 160 * 156 - 78 + (R() - 0.5) * 1.5, th = ad * DEG, y = hairline(Math.abs(ad)) + 0.3 + R() * 0.55 + 0.2 * Math.sin(ad * 0.37 + 1.3); const r = baseR(th, y); seeds.push({ p: skullPoint(rad([r * Math.sin(th), y, r * Math.cos(th)])), layer: 2 }); }
  // feathered front edge: fine, sparse strands starting at slightly irregular heights around the hairline
  for (let i = 0; i < 230; i++) { const ad = (i + 0.5) / 230 * 150 - 75 + (R() - 0.5) * 2, th = ad * DEG, y = hairline(Math.abs(ad)) - 0.22 + R() * 0.6 + 0.16 * Math.sin(ad * 0.37 + 1.3) + 0.1 * Math.sin(ad * 1.1); const r = baseR(th, y); seeds.push({ p: skullPoint(rad([r * Math.sin(th), y, r * Math.cos(th)])), layer: 3 }); }
  for (let i = 0; i < 26; i++) { const ad = 110 + (i + 0.5) / 26 * 140, a2 = ad > 180 ? ad - 360 : ad, th = a2 * DEG, y = hairline(Math.abs(a2)) + 0.8 + R() * 1.5; const r = baseR(th, y); seeds.push({ p: skullPoint(rad([r * Math.sin(th), y, r * Math.cos(th)])), layer: 2 }); }
  const STEP = 1.1;
  for (const sd of seeds) {
    let p = sd.p; const pts = [];
    const frontTop = p[1] > 4.5 && p[2] > -3;
    const L = sd.layer === 3 ? 3.5 + R() * 4 : sd.layer === 2 ? (p[2] > 0 ? 9 + R() * 4 : 5 + R() * 2) : frontTop ? 8.5 + R() * 4.5 : 5.5 + R() * 4;
    const wob = (R() - 0.5) * 0.14;
    let s = 0;
    for (let it = 0; it < 16; it++) {
      const n = rad(p); pts.push({ p, n, s });
      if (s >= L) break;
      const gy = lerp(0.14, -1.15, sstep(1, -6, p[2]));
      let d = [wob, gy, -sstep(-9.5, -4, p[2])];
      const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d = norm([d[0] - n[0] * k, d[1] - n[1] * k, d[2] - n[2] * k]);
      const q = skullPoint(rad([p[0] + d[0] * STEP, p[1] + d[1] * STEP, p[2] + d[2] * STEP]));
      const ad = Math.abs(Math.atan2(q[0], q[2])) / DEG, hl = hairline(ad);
      if (ad > 106 ? q[1] < hl - 1.1 : (ad > 58 && q[1] < hl + 0.25)) break;
      s += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q;
    }
    if (pts.length < 3) continue;
    const sEnd = pts[pts.length - 1].s, base = pos.length / 3;
    const variant = sd.layer === 3 ? 2 + Math.floor(R() * 2) : sd.layer === 0 ? (R() < 0.5 ? 0 : 1) : sd.layer === 1 ? Math.floor(R() * 3) : (R() < 0.65 ? Math.floor(R() * 2) : 2 + Math.floor(R() * 2));
    const width = sd.layer === 3 ? 1.0 + R() * 0.5 : sd.layer === 0 ? 2.6 : sd.layer === 1 ? 1.9 : 1.5, lift = sd.layer === 3 ? -0.05 : sd.layer === 0 ? 0 : sd.layer === 1 ? 0.07 + R() * 0.13 : 0.03 + R() * 0.1;
    const tint = (sd.layer === 0 ? 0.62 : sd.layer === 3 ? 1.0 : 0.86) + R() * 0.2;
    const back = pts[pts.length - 1].p[2] < -6 && pts[pts.length - 1].p[1] < 0;
    for (let i = 0; i < pts.length; i++) {
      const { p: q, n, s: si } = pts[i];
      const ft = sstep(4, 9, q[1]) * sstep(-4, 5, q[2]), side = sstep(5.3, 7, Math.abs(q[0])) * sstep(7, 4.5, q[1]);
      let Vv = (0.75 + 1.55 * ft) * lerp(1, 0.22, side); if (q[2] < -6) Vv = Math.max(Vv, lerp(0.45, 1.05, sstep(-5, 1, q[1])));
      const e = sstep(0, 2.3, si);
      let h = 0.1 + (Vv + lift * lerp(1, 0.12, side)) * lerp(e, 1, side * 0.8);
      if (back) { const rem = sEnd - si; if (rem < 2.4) h += 0.3 * (1 - rem / 2.4) ** 2; } else h -= (lift + 0.25) * sstep(0.7, 1, si / sEnd);
      const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(pts.length - 1, i + 1)].p;
      const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), bi = norm(cross(n, t));
      const c = [q[0] + n[0] * h, q[1] + n[1] * h, q[2] + n[2] * h], w = width * 0.5 * (0.8 + 0.2 * e);
      const cc = tint * (0.7 + 0.3 * e), fl = sstep(0.25, 1, si / sEnd) * (back ? 1 : 0.55);
      for (const sgn of [-1, 1]) {
        const tl = sgn > 0 ? 0.04 : 0;
        const P = toWorld([c[0] + bi[0] * w * sgn + n[0] * tl, c[1] + bi[1] * w * sgn + n[1] * tl, c[2] + bi[2] * w * sgn + n[2] * tl], origin);
        pos.push(...P); const nn = norm([n[0] + bi[0] * 0.25 * sgn, n[1] + bi[1] * 0.25 * sgn, n[2] + bi[2] * 0.25 * sgn]); nor.push(-nn[0], nn[1], -nn[2]);
        uv.push(variant * 0.25 + (sgn < 0 ? 0.015 : 0.235), si / sEnd); col.push(cc, cc, cc); flut.push(fl);
      }
      if (i > 0) { const a2 = base + (i - 1) * 2; idx.push(a2, a2 + 1, a2 + 2, a2 + 1, a2 + 3, a2 + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('flut', new THREE.Float32BufferAttribute(flut, 1)); g.setIndex(idx);
  return g;
}

// ---------------- beard: short fibre shells grown off the head mesh ----------------
export function buildBeard(head, origin, layers = 2) {
  const { pos, nor, uv, idx, dens, nHead } = head, map = new Int32Array(nHead).fill(-1), vs = [];
  const tris = [];
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (a >= nHead || b >= nHead || c >= nHead) continue; if (Math.max(dens[a], dens[b], dens[c]) < 0.12) continue; for (const v of [a, b, c]) if (map[v] < 0) { map[v] = vs.length; vs.push(v); } tris.push(map[a], map[b], map[c]); }
  const n = vs.length, P = [], N = [], T = [], T1 = [], Cc = [], I = [];
  for (let l = 1; l <= layers; l++) {
    const off = l * 0.06, al = 1 - (l - 1) / layers * 0.6;
    for (const v of vs) {
      const p = [pos[v * 3] + nor[v * 3] * off, pos[v * 3 + 1] + nor[v * 3 + 1] * off - l * 0.04, pos[v * 3 + 2] + nor[v * 3 + 2] * off + l * 0.006];
      P.push(...toWorld(p, origin)); N.push(-nor[v * 3], nor[v * 3 + 1], -nor[v * 3 + 2]); T.push(uv[v * 2], uv[v * 2 + 1]); T1.push(uv[v * 2] * 33.3, uv[v * 2 + 1] * 34.4);
      const sh = 0.82 + 0.14 * l / layers; Cc.push(sh, sh, sh, clamp(dens[v] * 0.8) * al);
    }
    const o = (l - 1) * n; for (let i = 0; i < tris.length; i++) I.push(tris[i] + o);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(T1, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 4)); g.setIndex(I);
  return g;
}

// upper eyelids for blinking: two spherical caps hidden under the brow skin, rotated down about the eye line
export function buildLids(origin) {
  const pos = [], nor = [], col = [], idx = [], NL = 12, NP = 6, r = 1.262, lin = (c) => Math.pow(c / 255, 2.2);
  for (const s of [1, -1]) { const base = pos.length / 3;
    for (let j = 0; j <= NP; j++) for (let i = 0; i <= NL; i++) {
      const lam = (i / NL * 2 - 1) * 72 * DEG, phi = (24 + j / NP * 70) * DEG;
      const d = [Math.sin(lam), Math.cos(lam) * Math.sin(phi), Math.cos(lam) * Math.cos(phi)];
      pos.push(-(s * EYE.x + d[0] * r) * 0.01, d[1] * r * 0.01, -d[2] * r * 0.01); nor.push(-d[0], d[1], -d[2]);
      const k = j === 0 ? 0.3 : j === 1 ? 0.82 : 1; col.push(lin(196) * k, lin(148) * k, lin(126) * k);
    }
    for (let j = 0; j < NP; j++) for (let i = 0; i < NL; i++) { const a = base + j * (NL + 1) + i, b = a + 1, c = a + NL + 1, d = c + 1; if (s > 0) idx.push(a, b, c, b, d, c); else idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return { geo: g, pivot: toWorld([0, EYE.y, EYE.z], origin) };
}

export function buildEarring(origin) {
  const g = new THREE.TorusGeometry(0.0052, 0.00075, 6, 18);
  g.rotateY(Math.PI / 2 - 0.25);
  const w = toWorld([7.1, -4.45, -1.0], origin); g.translate(w[0], w[1], w[2]);
  return g;
}
