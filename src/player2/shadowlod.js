// Light stand-ins that cast the shadows: same vertices, far fewer triangles, on layer 1 so only the shadow camera draws them.
import * as THREE from 'three';
import { MeshoptSimplifier as Z } from '../../vendor/addons/libs/meshopt_simplifier.module.js';
const cache = new WeakMap();
export async function lightShadows(root, { min = 3000, keep = 0.14, err = 0.008 } = {}) {
  await Z.ready; const list = []; root.traverse((m) => { if (m.isMesh && m.castShadow && !m.userData.shadowLod && m.geometry.index && m.geometry.index.array && m.geometry.index.count > min * 3) list.push(m); });
  for (const m of list) {
    const g = m.geometry, p = g.attributes.position; if (!p.array || p.isInterleavedBufferAttribute) continue; let pg = cache.get(g);
    if (!pg) {
      const P = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
      const src = new Uint32Array(g.index.array); let ix; try { ix = Z.simplifySloppy(src, P, 3, null, Math.floor(src.length * keep / 3) * 3, 1)[0]; const a = Z.simplify(src, P, 3, Math.floor(src.length * keep / 3) * 3, err, ['ErrorAbsolute', 'Prune'])[0]; if (a.length < src.length * 0.4 && a.length > 30) ix = a; } catch (e) { console.warn('shadow lod', m.name, e); continue; }
      if (ix.length < 30) continue; pg = new THREE.BufferGeometry(); for (const k in g.attributes) pg.setAttribute(k, g.attributes[k]); pg.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); for (const k in g.morphAttributes) pg.morphAttributes[k] = g.morphAttributes[k]; pg.morphTargetsRelative = g.morphTargetsRelative; pg.boundingSphere = g.boundingSphere; pg.boundingBox = g.boundingBox; cache.set(g, pg);
    }
    const q = m.isSkinnedMesh ? new THREE.SkinnedMesh(pg, m.material) : new THREE.Mesh(pg, m.material); if (m.isSkinnedMesh) q.bind(m.skeleton, m.bindMatrix);
    if (m.morphTargetInfluences) q.morphTargetInfluences = m.morphTargetInfluences; // same array: moves with the real one
    q.customDepthMaterial = m.customDepthMaterial; q.frustumCulled = m.frustumCulled; q.castShadow = true; q.receiveShadow = false; q.layers.set(1); q.userData.shadowLod = true; q.name = m.name + ':shadow'; m.castShadow = false; m.userData.shadowLod = true; m.add(q);
  }
}
