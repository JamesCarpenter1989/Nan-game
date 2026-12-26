// Two repairs to the draped clothes, done once as an outfit loads.
// 1. The cloth simulation let the seat of the trousers (and the backs of longer jackets) sink in along the middle. Real cloth spans from one side
//    to the other, so every row across the seat is lifted to a line between its two high points, standing and riding, with the layers kept apart.
// 2. The riding shape assumes a bent right knee. It is split off as its own shape (rideR) so it can relax when the right foot goes down.
import * as THREE from 'three';
const TR = ['trousers', 'belt', 'loops', 'tparts', 'tbuttons', 'tbuttonh'], TOP = ['jacket', 'shirtout', 'jparts', 'jbuttons', 'jbuttonh', 'bind_all'];
const C = 0.005, X0 = -0.20, NX = 81, Y0 = 0.76, NY = 90, smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function surface(geos, shape) { // how far back the cloth reaches, on a 5 mm grid
  const Z = new Float32Array(NX * NY).fill(-1);
  for (const g of geos) { const p = shape(g); for (let i = 0; i < p.length; i += 3) { const x = (p[i] - X0) / C, y = (p[i + 1] - Y0) / C, z = p[i + 2]; if (z < 0.0) continue; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = Math.round(x) + a, v = Math.round(y) + b; if (u < 0 || v < 0 || u >= NX || v >= NY || Math.hypot(u - x, v - y) > 1.3) continue; const k = v * NX + u; if (z > Z[k]) Z[k] = z; } } }
  return Z;
}
function span(Z) { // each row: the tight line over its high points
  const H = Z.slice(), st = []; for (let v = 0; v < NY; v++) { st.length = 0; const o = v * NX; for (let u = 0; u < NX; u++) { const z = Z[o + u]; if (z < 0) continue; while (st.length > 1) { const a = st[st.length - 2], b = st[st.length - 1]; if ((Z[o + b] - Z[o + a]) * (u - a) <= (z - Z[o + a]) * (b - a)) st.pop(); else break; } st.push(u); }
    for (let i = 0; i + 1 < st.length; i++) for (let u = st[i]; u < st[i + 1]; u++) H[o + u] = Z[o + st[i]] + (Z[o + st[i + 1]] - Z[o + st[i]]) * (u - st[i]) / (st[i + 1] - st[i]); } return H;
}
const filter = (A, r, f) => { const t = new Float32Array(A.length), o = new Float32Array(A.length); for (let v = 0; v < NY; v++) for (let u = 0; u < NX; u++) { let m = A[v * NX + u]; for (let k = -r; k <= r; k++) { const q = u + k; if (q >= 0 && q < NX && A[v * NX + q] > -1) m = m < 0 ? A[v * NX + q] : f(m, A[v * NX + q]); } t[v * NX + u] = m; } for (let v = 0; v < NY; v++) for (let u = 0; u < NX; u++) { let m = t[v * NX + u]; for (let k = -r; k <= r; k++) { const q = v + k; if (q >= 0 && q < NY && t[q * NX + u] > -1) m = m < 0 ? t[q * NX + u] : f(m, t[q * NX + u]); } o[v * NX + u] = m; } return o; };
function blurY(D, n) { for (let q = 0; q < n; q++) { const o = D.slice(); for (let v = 1; v < NY - 1; v++) for (let u = 0; u < NX; u++) { const k = v * NX + u; D[k] = (o[k] * 2 + o[k - NX] + o[k + NX]) / 4; } } return D; }
function blur(D, n) { for (let q = 0; q < n; q++) { const o = D.slice(); for (let v = 1; v < NY - 1; v++) for (let u = 1; u < NX - 1; u++) { const k = v * NX + u; D[k] = (o[k] * 4 + (o[k - 1] + o[k + 1] + o[k - NX] + o[k + NX]) * 2 + o[k - NX - 1] + o[k - NX + 1] + o[k + NX - 1] + o[k + NX + 1]) / 16; } } return D; }
const at = (D, x, y) => { x = Math.max(0, Math.min(NX - 1.001, (x - X0) / C)); y = Math.max(0, Math.min(NY - 1.001, (y - Y0) / C)); const u = x | 0, v = y | 0, a = x - u, b = y - v, k = v * NX + u; return (D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + NX] * (1 - a) + D[k + NX + 1] * a) * b; };

const morphOf = (g, n) => g.userData.names.indexOf(n);
const POSE = [(g) => g.attributes.position.array, (g) => { const i = morphOf(g, 'ride'), p = g.attributes.position.array; if (i < 0) return p; const d = g.morphAttributes.position[i].array, o = new Float32Array(p.length); for (let k = 0; k < p.length; k++) o[k] = p[k] + d[k]; return o; }];

export function fixSeat(G) {
  const low = TR.map((n) => G[n]).filter(Boolean), top = TOP.map((n) => G[n]).filter(Boolean); if (!G.trousers) return;
  const lift = []; // [stand, ride] x {set, D, Z}
  POSE.forEach((shape, sit) => {
    const Z = surface([G.trousers], shape), H = span(Z), D = new Float32Array(NX * NY); let v0 = 0; while (v0 < NY - 1 && Z[v0 * NX + (NX >> 1)] < 0.02) v0++;
    for (let v = 0; v < NY; v++) { const y = v * C, w = 0.94 * (sit ? smooth(v0 * C, v0 * C + 0.04, y) : smooth(v0 * C + 0.012, v0 * C + 0.062, y)) * (1 - smooth(0.975, 1.012, Y0 + y)); // the waistband stays snug to the back
      for (let u = 0; u < NX; u++) { const k = v * NX + u; D[k] = Z[k] > -1 ? Math.min(0.05, (H[k] - Z[k]) * w) : 0; } } blurY(D, 5);
    const out = [[low, D, Z]];
    if (top.length) {
      const full = surface(low, shape), J = surface([G.jacket], shape), HJ = filter(filter(span(J), 8, Math.max), 8, Math.min), E = new Float32Array(NX * NY);
      for (let v = 0; v < NY; v++) { const w = 1 - smooth(1.09, 1.17, Y0 + v * C); for (let u = 0; u < NX; u++) { const k = v * NX + u; if (J[k] < 0) continue; let t = Math.max(HJ[k], J[k]); if (full[k] > 0) t = Math.max(t, full[k] + D[k] + 0.006); const x = Math.abs(X0 + u * C); E[k] = Math.min(0.06, (t - J[k]) * w * (1 - smooth(0.11, 0.155, x))); } }
      out.push([top, blur(E, 2), J]);
    }
    lift.push(out);
  });
  for (let s = 0; s < lift[0].length; s++) for (const g of lift[0][s][0]) {
    const pos = g.attributes.position.array, n0 = g.attributes.normal, N = pos.length / 3, nn = new Float32Array(N * 3), i = morphOf(g, 'ride'), dp = i >= 0 ? g.morphAttributes.position[i].array : null, dn = i >= 0 ? g.morphAttributes.normal[i].array : null, q = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < N; k++) { const n = [n0.getX(k), n0.getY(k), n0.getZ(k)], P = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], add = [0, 0], nrm = [n, null];
      if (dn) nrm[1] = [n[0] + dn[k * 3], n[1] + dn[k * 3 + 1], n[2] + dn[k * 3 + 2]];
      for (let a = 0; a < 2; a++) { if (a && !dp) continue; const [, D, Z] = lift[a][s], x = P[0] + (a ? dp[k * 3] : 0), y = P[1] + (a ? dp[k * 3 + 1] : 0), z = P[2] + (a ? dp[k * 3 + 2] : 0); if (Math.abs(x) > 0.195 || y < Y0 || y > Y0 + (NY - 2) * C || z < 0) continue;
        const zs = at(Z, x, y), pit = s === 1 && Math.abs(x) < 0.14 && z < zs - 0.006 && z > zs - 0.05 ? zs - 0.002 - z : 0, w = pit ? 1 : smooth(-0.045, -0.014, z - zs); if (!w) continue; // pit: jacket cloth that snagged on a belt loop
        if (pit) { const m = nrm[a]; m[0] = -(at(Z, x + C, y) - at(Z, x - C, y)) / (2 * C); m[1] = -(at(Z, x, y + C) - at(Z, x, y - C)) / (2 * C); m[2] = 1; } add[a] = pit + at(D, x, y) * w; const m = nrm[a]; const gx = (at(D, x + C, y) - at(D, x - C, y)) / (2 * C), gy = (at(D, x, y + C) - at(D, x, y - C)) / (2 * C); m[0] -= m[2] * gx * w; m[1] -= m[2] * gy * w; const l = Math.hypot(...m) || 1; m[0] /= l; m[1] /= l; m[2] /= l; }
      pos[k * 3 + 2] += add[0]; nn.set(nrm[0], k * 3); if (dp) { dp[k * 3 + 2] += add[1] - add[0]; for (let c = 0; c < 3; c++) dn[k * 3 + c] = nrm[1][c] - nrm[0][c]; } }
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  }
}

export function splitRightLeg(G, ix) {
  const R = new Set(['upperleg01.R', 'upperleg02.R', 'lowerleg01.R', 'lowerleg02.R', 'foot.R'].map((n) => ix[n]));
  for (const k in G) { const g = G[k], i = morphOf(g, 'ride'), si = g.attributes.skinIndex, sw = g.attributes.skinWeight; if (i < 0 || !si || morphOf(g, 'rideL') < 0) continue; const N = si.count;
    const mp = g.morphAttributes.position, mn = g.morphAttributes.normal, a = mp[i].array, b = mn[i].array, a2 = new Float32Array(N * 3), b2 = new Float32Array(N * 3); let any = 0;
    for (let v = 0; v < N; v++) { let w = 0; for (let c = 0; c < 4; c++) if (R.has(si.getComponent(v, c))) w += sw.getComponent(v, c); const y = g.attributes.position.getY(v); w *= 1 - smooth(0.74, 0.90, y); if (w < 0.004) continue; any++; for (let c = v * 3; c < v * 3 + 3; c++) { a2[c] = a[c] * w; a[c] -= a2[c]; b2[c] = b[c] * w; b[c] -= b2[c]; } }
    if (any) { mp.push(new THREE.BufferAttribute(a2, 3)); mn.push(new THREE.BufferAttribute(b2, 3)); g.userData.names.push('rideR'); } }
}
