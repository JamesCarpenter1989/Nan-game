// Light stand-ins that cast the shadows: same vertices, far fewer triangles, on layer 1 so only the shadow camera draws them.
import * as THREE from 'three';
import { MeshoptSimplifier as Z } from '../../vendor/addons/libs/meshopt_simplifier.module.js';
const cache = new WeakMap();
export async function lightShadows(root, { min = 1500, keep = 0.09, err = 0.012 } = {}) {
  await Z.ready; const list = []; root.traverse((m) => { if (m.isMesh && m.castShadow && !m.userData.shadowLod && m.geometry.index && m.geometry.index.array && m.geometry.index.count > min * 3) list.push(m); });
  for (const m of list) {
    const g = m.geometry, p = g.attributes.position; if (!p.array || p.isInterleavedBufferAttribute) continue; let pg = cache.get(g);
    if (!pg) {
      const P = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
      const src = new Uint32Array(g.index.array); let ix; try { ix = Z.simplifySloppy(src, P, 3, null, Math.floor(src.length * keep / 3) * 3, 1)[0]; const a = Z.simplify(src, P, 3, Math.floor(src.length * keep / 3) * 3, err, ['ErrorAbsolute', 'Prune'])[0]; if (a.length < src.length * 0.7 && a.length > 30) ix = a; } catch (e) { console.warn('shadow lod', m.name, e); continue; }
      if (ix.length < 30) continue; pg = new THREE.BufferGeometry(); for (const k in g.attributes) pg.setAttribute(k, g.attributes[k]); pg.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); for (const k in g.morphAttributes) pg.morphAttributes[k] = g.morphAttributes[k]; pg.morphTargetsRelative = g.morphTargetsRelative; pg.boundingSphere = g.boundingSphere; pg.boundingBox = g.boundingBox; cache.set(g, pg);
    }
    const q = m.isSkinnedMesh ? new THREE.SkinnedMesh(pg, m.material) : new THREE.Mesh(pg, m.material); if (m.isSkinnedMesh) q.bind(m.skeleton, m.bindMatrix);
    if (m.morphTargetInfluences) q.morphTargetInfluences = m.morphTargetInfluences; // same array: moves with the real one
    q.customDepthMaterial = m.customDepthMaterial; q.frustumCulled = m.frustumCulled; q.castShadow = true; q.receiveShadow = false; q.layers.set(1); q.userData.shadowLod = true; q.name = m.name + ':shadow'; m.castShadow = false; m.userData.shadowLod = true; m.add(q);
  }
}

/* While riding the camera is metres away: the bike, hair and clothes switch to leaner index lists on the same vertices (shape within about a
   millimetre, seams and normals respected). In the wardrobe the full models come back. */
const lean = new WeakMap();
export async function rideDetail(root, on, { min = 2500, ratio = 0.12, err = 0.0032 } = {}) {
  await Z.ready; const list = []; root.traverse((m) => { if (m.isMesh && !(m.layers.mask === 2) && m.geometry.index && (m.userData.fullGeo || m.geometry.index.count > min * 3)) list.push(m); });
  for (const m of list) {
    const full = m.userData.fullGeo ||= m.geometry; if (!on) { m.geometry = full; continue; } let g = lean.get(full);
    if (!g) {
      const p = full.attributes.position, nr = full.attributes.normal, uv = full.attributes.uv, src = full.index.array; if (!p.array || !src) continue; const N = p.count, P = new Float32Array(N * 3), A = new Float32Array(N * 5);
      for (let i = 0; i < N; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); if (nr) { A[i * 5] = nr.getX(i); A[i * 5 + 1] = nr.getY(i); A[i * 5 + 2] = nr.getZ(i); } if (uv) { A[i * 5 + 3] = uv.getX(i); A[i * 5 + 4] = uv.getY(i); } }
      const S = new Uint32Array(src), ix = Z.simplifyWithAttributes(S, P, 3, A, 5, [0.0025, 0.0025, 0.0025, 0.02, 0.02], null, Math.floor(S.length * ratio / 3) * 3, err, ['ErrorAbsolute'])[0];
      g = new THREE.BufferGeometry(); for (const k in full.attributes) g.setAttribute(k, full.attributes[k]); for (const k in full.morphAttributes) g.morphAttributes[k] = full.morphAttributes[k]; g.morphTargetsRelative = full.morphTargetsRelative; g.userData = full.userData; g.boundingSphere = full.boundingSphere; g.boundingBox = full.boundingBox; g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); lean.set(full, g);
    }
    m.geometry = g;
  }
}
