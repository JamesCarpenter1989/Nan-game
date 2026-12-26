// The riding shape assumes a bent right knee. It is split off as its own shape (rideR) so it can relax when the right foot goes down.
import * as THREE from 'three';
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, morphOf = (g, n) => g.userData.names.indexOf(n);

export function splitRightLeg(G, ix) {
  const R = new Set(['upperleg01.R', 'upperleg02.R', 'lowerleg01.R', 'lowerleg02.R', 'foot.R'].map((n) => ix[n]));
  for (const k in G) { const g = G[k], i = morphOf(g, 'ride'), si = g.attributes.skinIndex, sw = g.attributes.skinWeight; if (i < 0 || !si || morphOf(g, 'rideL') < 0) continue; const N = si.count;
    const mp = g.morphAttributes.position, mn = g.morphAttributes.normal, a = mp[i].array, b = mn[i].array, a2 = new Float32Array(N * 3), b2 = new Float32Array(N * 3); let any = 0;
    for (let v = 0; v < N; v++) { let w = 0; for (let c = 0; c < 4; c++) if (R.has(si.getComponent(v, c))) w += sw.getComponent(v, c); const y = g.attributes.position.getY(v); w *= 1 - smooth(0.74, 0.90, y); if (w < 0.004) continue; any++; for (let c = v * 3; c < v * 3 + 3; c++) { a2[c] = a[c] * w; a[c] -= a2[c]; b2[c] = b[c] * w; b[c] -= b2[c]; } }
    if (any) { mp.push(new THREE.BufferAttribute(a2, 3)); mn.push(new THREE.BufferAttribute(b2, 3)); g.userData.names.push('rideR'); } }
}
