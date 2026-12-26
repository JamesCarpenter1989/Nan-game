// Parked cars. Four real models (Mint, CC0), each loaded once and drawn wherever it is parked. The colour map holds everything but the paint, already weighted (add paint x tint); the second map says
// where the paint is (red), how rough (green) and how metallic (blue), so every car can have its own colour. Light comes from the street's baked probes.
import * as THREE from 'three';
import { MeshoptSimplifier as Z } from '../vendor/addons/libs/meshopt_simplifier.module.js';
const NOISE = /* glsl */`float chash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(chash(i), chash(i + vec3(1, 0, 0)), f.x), mix(chash(i + vec3(0, 1, 0)), chash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(chash(i + vec3(0, 0, 1)), chash(i + vec3(1, 0, 1)), f.x), mix(chash(i + vec3(0, 1, 1)), chash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
export async function createCars(base, { probeAt, renderer }) {
  const [J, buf] = await Promise.all([fetch(base + 'cars.json').then((r) => r.json()), fetch(base + 'cars.bin').then((r) => r.arrayBuffer())]), tl = new THREE.TextureLoader(), group = new THREE.Group(), mats = [], cars = [], M = {}; group.name = 'cars'; await Z.ready;
  const tex = async (n, srgb) => { const t = await tl.loadAsync(base + n); t.flipY = false; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  await Promise.all(Object.entries(J.models).map(async ([k, e]) => {
    const [c, m] = await Promise.all([tex(`car_${k}_c.webp`, true), tex(`car_${k}_m.webp`)]), at = (T, q, n, norm) => new THREE.BufferAttribute(new T(buf, q[0], q[1]), n, norm);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', at(Uint16Array, e.pos, 4)); g.setAttribute('normal', at(Int8Array, e.nrm, 4, true)); g.setAttribute('uv', at(Uint16Array, e.uv, 2, true)); g.setAttribute('ao', at(Uint8Array, e.ao, 4, true)); const idx = new Uint32Array(new Uint16Array(buf, e.idx[0], e.idx[1])); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const P = new Float32Array(e.n * 3); for (let i = 0; i < e.n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = g.attributes.position.array[i * 4 + j] * e.sc;
    const slim = (r, err) => { const s = new THREE.BufferGeometry(); for (const a in g.attributes) s.setAttribute(a, g.attributes[a]); s.boundingSphere = g.boundingSphere; s.setIndex(new THREE.BufferAttribute(Z.simplify(idx, P, 3, Math.floor(e.idx[1] * r / 3) * 3, err, ['ErrorAbsolute'])[0], 1)); return s; };
    M[k] = { g, far: slim(0.3, 0.012), sh: slim(0.12, 0.03), c, m, e };
  }));
  const VS = (s) => s.replace('#include <common>', '#include <common>\nattribute vec4 ao; varying vec2 vAo; varying vec3 vCP, vCN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAo = ao.xy; vCP = (modelMatrix * vec4(position, 1.0)).xyz; vCN = normalize(mat3(modelMatrix) * normal);');
  for (const q of J.place) {
    const d = M[q.k], u = { uTint: { value: new THREE.Vector3(...q.c) }, uAmb: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uDirt: { value: 0.5 + 0.5 * Math.abs(Math.sin(q.p[0] * 7.3 + q.p[2])) } };
    const m = new THREE.MeshPhysicalMaterial({ map: d.c, metalnessMap: d.m, roughnessMap: d.m, metalness: 1, roughness: 1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1 }); m.shadowSide = THREE.DoubleSide; m.name = 'car';
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = VS(s.vertexShader);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint, uAmb[6]; uniform float uDirt; varying vec2 vAo; varying vec3 vCP, vCN; float cPaint, cDirt;\n' + NOISE)
        .replace('#include <map_fragment>', /* glsl */`{ vec3 t = texture2D(map, vMapUv).rgb; cPaint = texture2D(roughnessMap, vMapUv).r; float up = max(vCN.y, 0.0), n = cnoise(vCP * 2.1) * 0.6 + cnoise(vCP * 9.0) * 0.4;
          diffuseColor.rgb = t + uTint * 0.9 * cPaint; cDirt = clamp((1.0 - smoothstep(0.12, 0.48, vCP.y + (n - 0.5) * 0.25)) * 0.50 * (0.5 + n) + up * up * 0.045 * n, 0.0, 0.6) * uDirt; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.21, 0.19, 0.165), cDirt); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + cDirt * 0.5, 0.04, 1.0);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - cDirt;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat = cPaint * (1.0 - cDirt * 0.9);')
        .replace('#include <lights_fragment_maps>', /* glsl */`#include <lights_fragment_maps>
          { vec3 N = inverseTransformDirection(normal, viewMatrix), n2 = N * N; float sky = vAo.x, gnd = vAo.y; irradiance = n2.x * (N.x > 0.0 ? uAmb[0] : uAmb[1]) * mix(gnd, sky, 0.6) + n2.y * (N.y > 0.0 ? uAmb[2] * sky : uAmb[3] * gnd) + n2.z * (N.z > 0.0 ? uAmb[4] : uAmb[5]) * mix(gnd, sky, 0.6);
            vec3 R = reflect(-geometryViewDir, normal); float ry = inverseTransformDirection(R, viewMatrix).y, so = clamp(mix(gnd, sky, smoothstep(-0.25, 0.25, ry)) * 1.25, 0.0, 1.0); radiance *= so; clearcoatRadiance *= so; }`);
    }; m.customProgramCacheKey = () => 'realcar';
    const lod = new THREE.Group(), mk = (g, layer) => { const x = new THREE.Mesh(g, m); x.position.set(...d.e.lo); x.scale.setScalar(d.e.sc); x.receiveShadow = true; if (layer) { x.layers.set(1); x.castShadow = true; } lod.add(x); return x; }; lod.position.set(...q.p); lod.rotation.y = q.h + Math.PI;
    const near = mk(d.g), sh = mk(d.sh, 1); near.name = 'car:' + q.k; sh.name = 'car:shadow'; near.userData.light = true; lod.updateMatrixWorld(true); lod.traverse((o) => { o.matrixAutoUpdate = false; }); group.add(lod); mats.push(m); cars.push({ q, d, u, m, near });
  }
  const F = Array.from({ length: 6 }, () => new THREE.Vector3()), lum = (v) => v.x * 0.25 + v.y * 0.6 + v.z * 0.15;
  function light() { // the probe grid was baked with cars standing there, so ask around the car, not inside it, and trust the open sides
    for (const { q, u } of cars) { const s = Math.sin(q.h), c = Math.cos(q.h), L = q.L / 2 + 1.3, got = []; for (const [a, b] of [[1.9, 0], [-1.9, 0], [0, L], [0, -L]]) { probeAt(q.p[0] + c * a + s * b, q.p[2] - s * a + c * b, F); got.push([lum(F[2]), F.map((v) => v.clone())]); } got.sort((a, b) => b[0] - a[0]);
      for (let f = 0; f < 6; f++) u.uAmb.value[f].copy(got[0][1][f]).add(got[1][1][f]).multiplyScalar(0.5); } }
  let t = 0; const update = (cam) => { if (t++ % 10) return; for (const c of cars) { const g = Math.hypot(cam.position.x - c.q.p[0], cam.position.z - c.q.p[2]) > (c.near.geometry === c.d.g ? 34 : 30) ? c.d.far : c.d.g; if (c.near.geometry !== g) c.near.geometry = g; } };
  const inside = (x, y, z) => y < 2.1 && J.place.some((q) => { const dx = x - q.p[0], dz = z - q.p[2]; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return false; const s = Math.sin(q.h), c = Math.cos(q.h); return Math.abs(dx * c - dz * s) < 1.12 && Math.abs(dx * s + dz * c) < q.L / 2 + 0.25; }); // where the old hand-made cars stood
  return { group, mats, light, update, inside, count: cars.length };
}
