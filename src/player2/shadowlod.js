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

// only the points the lean shape uses, in the order it uses them: the phone reads a fifth of the data for the same picture
function pack(g, ix, only) {
  const N = g.attributes.position.count, map = new Int32Array(N).fill(-1), used = []; const id = new Uint32Array(ix.length); for (let i = 0; i < ix.length; i++) { let v = map[ix[i]]; if (v < 0) { v = map[ix[i]] = used.length; used.push(ix[i]); } id[i] = v; }
  const cut = (a) => { const n = a.itemSize, A = new (a.array.constructor)(used.length * n), S = a.array; for (let i = 0; i < used.length; i++) for (let k = 0; k < n; k++) A[i * n + k] = S[used[i] * n + k]; const b = new THREE.BufferAttribute(A, n, a.normalized); b.gpuType = a.gpuType; return b; };
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) if (!only || only.includes(k)) o.setAttribute(k, cut(g.attributes[k])); if (!only) for (const k in g.morphAttributes) o.morphAttributes[k] = g.morphAttributes[k].map(cut); o.morphTargetsRelative = g.morphTargetsRelative;
  o.userData = g.userData; o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; o.setIndex(new THREE.BufferAttribute(used.length < 65536 ? new Uint16Array(id) : id, 1)); return o;
}

/* While riding the camera is metres away: the bike, hair and clothes switch to leaner index lists on the same vertices (shape within about a
   millimetre, seams and normals respected). In the wardrobe the full models come back. */
const lean = new WeakMap(), HAIR = /^(locks|beard|edge)$/;
export async function rideDetail(root, on, { min = 2500, ratio = 0.12, err = 0.0045 } = {}) {
  await Z.ready; const list = []; root.traverse((m) => { if (m.isMesh && !(m.layers.mask === 2) && m.geometry.index && (m.userData.fullGeo || m.geometry.index.count > min * 3)) list.push(m); });
  for (const m of list) {
    const full = m.userData.fullGeo ||= m.geometry; if (!on) { m.geometry = full; continue; } let g = lean.get(full);
    if (!g) {
      const p = full.attributes.position, nr = full.attributes.normal, uv = full.attributes.uv, src = full.index.array; if (!p.array || !src) continue; const N = p.count, P = new Float32Array(N * 3), A = new Float32Array(N * 5);
      for (let i = 0; i < N; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); if (nr) { A[i * 5] = nr.getX(i); A[i * 5 + 1] = nr.getY(i); A[i * 5 + 2] = nr.getZ(i); } if (uv) { A[i * 5 + 3] = uv.getX(i); A[i * 5 + 4] = uv.getY(i); } }
      const S = new Uint32Array(src), ix = Z.simplifyWithAttributes(S, P, 3, A, 5, [0.0025, 0.0025, 0.0025, 0.02, 0.02], null, Math.floor(S.length * ratio / 3) * 3, HAIR.test(m.name) ? 0.04 : m.name === 'bike:front' ? 0.0005 : err, ['ErrorAbsolute'])[0]; // the clock and lamps are right under his eyes when he gets off and on: at 4.5 mm the round clock had eight corners
g = Object.values(full.attributes).some((q) => q.isInterleavedBufferAttribute) ? full : pack(full, ix); lean.set(full, g);
    }
    m.geometry = g;
  }
}

/* From behind, at riding distance: what the camera cannot see is not drawn at all, and he and the bike cast their shadow from one plain shape each
   (one for his body, one for every part of the bike that moves by itself) instead of from fifty. */
const FACE = /^(lashes|tear|mouth|brows|hoop|eye[LR])$/, UNSEEN = /^(belt_buckle|t?button[sh]|loops|lining[LR]|thread[LR]|silver[LR]|lace[LR]|bind[LR])$/, plainM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const bodies = new Map(), parts = new WeakMap();
function join(list, skin, headIx) { // one shape from many; what hangs on the head bone is tied to it
  let nv = 0, ni = 0; for (const m of list) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; } const P = new Float32Array(nv * 3), I = new Uint32Array(ni), J = skin && new Uint16Array(nv * 4), W = skin && new Float32Array(nv * 4); let v = 0, q = 0; const t = new THREE.Vector3(), d = new THREE.Vector3();
  for (const m of list) { const g = m.geometry, p = g.attributes.position, n = p.count, a = g.attributes.skinIndex, w = g.attributes.skinWeight, mo = g.morphAttributes.position, inf = m.morphTargetInfluences;
    for (let i = 0; i < n; i++) { t.fromBufferAttribute(p, i); if (mo && inf) for (let k = 0; k < mo.length; k++) if (inf[k]) t.addScaledVector(d.fromBufferAttribute(mo[k], i), inf[k]); t.toArray(P, (v + i) * 3); if (skin) for (let k = 0; k < 4; k++) { J[(v + i) * 4 + k] = a ? a.getComponent(i, k) : k ? 0 : headIx; W[(v + i) * 4 + k] = a ? w.getComponent(i, k) : k ? 0 : 1; } }
    if (g.index) { for (let i = 0; i < g.index.count; i++) I[q++] = v + g.index.getX(i); } else for (let i = 0; i < n; i++) I[q++] = v + i; v += n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (skin) { g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
  const goal = skin ? 27000 : 9000, ix = I.length > goal ? Z.simplify(I, P, 3, goal, 0.02, ['ErrorAbsolute', 'Prune'])[0] : I; g.setIndex(new THREE.BufferAttribute(ix, 1)); const o = pack(g, ix); o.computeBoundingSphere(); return o;
}
export async function slim(bike, rider, on, pose) {
  await Z.ready; const seen = (m) => { for (let q = m; q && q !== bike.parent; q = q.parent) if (!q.visible) return false; return true; }, all = []; for (const r of [bike, rider]) r.traverse((m) => { if (m.isMesh && !m.userData.one) all.push(m); });
  for (const m of new Set(all)) { m.userData.mask ??= m.layers.mask; m.layers.mask = m.userData.mask; m.userData.cast ??= m.castShadow; m.castShadow = m.userData.cast; if (on && (UNSEEN.test(m.name) || (pose === 'ride' && FACE.test(m.name)))) m.layers.mask = 0; /* getting on and off, his face can be seen */ }
  for (const b of bodies.values()) b.visible = false; for (const r of [bike, rider]) r.traverse((m) => { if (m.userData.one) m.visible = false; }); if (!on) return;
  const cast = [...new Set(all)].filter((m) => m.castShadow && seen(m)), man = cast.filter((m) => m.isSkinnedMesh || under(m, rider)), rest = cast.filter((m) => !man.includes(m) && !Array.isArray(m.material)), first = man.find((m) => m.isSkinnedMesh);
  const one = (g, skin) => { const q = skin ? new THREE.SkinnedMesh(g, plainM) : new THREE.Mesh(g, plainM); q.userData.one = q.userData.nearShadow = true; q.name = 'shade'; q.castShadow = true; q.receiveShadow = false; q.frustumCulled = false; q.layers.set(1); return q; };
  if (first) { const key = pose + man.map((m) => m.geometry.uuid).join(''); let b = bodies.get(key); if (!b) { const S = first.skeleton, host = (m) => (m.parent.isMesh ? m.parent.parent : m.parent), list = man.filter((m) => m.isSkinnedMesh || S.bones.includes(host(m))), hung = list.find((m) => !m.isSkinnedMesh); b = one(join(list, true, hung ? S.bones.indexOf(host(hung)) : 0), true); b.userData.list = list; first.parent.isMesh ? first.parent.parent.add(b) : first.parent.add(b); b.bind(S, first.bindMatrix); bodies.set(key, b); } b.visible = true; for (const m of b.userData.list) m.castShadow = false; }
  const by = new Map(); for (const m of rest) { const own = m.userData.shadowLod && m.parent.isMesh ? m.parent.parent : m.parent, k = own.uuid + ':' + (m.userData.shadowLod && m.parent.isMesh ? m.parent : m).matrix.elements.map((x) => x.toFixed(5)).join(); (by.get(k) || by.set(k, []).get(k)).push(m); }
  for (const L of by.values()) { if (L.length < 2) continue; const h = L[0].userData.shadowLod && L[0].parent.isMesh ? L[0].parent : L[0]; let b = parts.get(h); if (!b) { b = one(join(L, false)); b.userData.list = L; b.name = 'shade:' + h.name; h.add(b); parts.set(h, b); } b.visible = true; for (const m of b.userData.list) m.castShadow = false; }
}
const under = (m, r) => { for (let q = m; q; q = q.parent) if (q === r) return true; return false; };
