// Car paint and car glass. A coloured base coat with a little metal in it sits under a hard clear coat, so you see two reflections: a broad one from
// the paint and a sharp one from the lacquer. The panels are never quite flat, dust settles on what faces the sky, road dirt climbs from the sills.
import * as THREE from 'three';
const NOISE = /* glsl */`
  float chash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float cnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(chash(i), chash(i + vec3(1, 0, 0)), f.x), mix(chash(i + vec3(0, 1, 0)), chash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(chash(i + vec3(0, 0, 1)), chash(i + vec3(1, 0, 1)), f.x), mix(chash(i + vec3(0, 1, 1)), chash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float cfbm(vec3 p) { return cnoise(p) * 0.5 + cnoise(p * 2.03 + 7.1) * 0.25 + cnoise(p * 4.1 + 3.7) * 0.125 + cnoise(p * 8.3) * 0.0625; }
  varying vec3 vCP; varying vec3 vCN; float cDust, cGrime;`;
export function dressPaint(m, kind) {
  const glass = kind === 'carglass', prev = m.onBeforeCompile;
  Object.assign(m, glass ? { roughness: 0.05, metalness: 0, clearcoat: 0, ior: 1.52 } : { roughness: 0.42, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.045 });
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCP; varying vec3 vCN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCP = (modelMatrix * vec4(position, 1.0)).xyz; vCN = normalize(mat3(modelMatrix) * normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        { vec3 q = vCP; float far = clamp(length(vViewPosition) / 26.0, 0.0, 1.0), up = clamp(vCN.y, 0.0, 1.0), h = q.y, big = cfbm(q * 1.7), fine = mix(cfbm(q * vec3(17.0, 11.0, 17.0)), 0.47, far), run = cnoise(vec3(q.x * 26.0, q.y * 1.3, q.z * 26.0));
          cDust = clamp((0.10 + 0.55 * up * up) * smoothstep(0.18, 0.70, big + 0.25 * fine) + 0.05 * run * (1.0 - up), 0.0, 0.6);
          cGrime = (1.0 - smoothstep(0.16, 0.62, h + (big - 0.5) * 0.35)) * (0.45 + 0.75 * fine) * (1.0 - 0.6 * up);
          float d = ${glass ? 'cDust * 0.35' : 'cDust * 0.55'}, g = clamp(cGrime, 0.0, 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.295, 0.235), d * 0.55); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.165, 0.125), g * 0.75); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + ' + (glass ? 'cDust * 0.35 + cGrime * 0.3' : 'cDust * 0.35 + cGrime * 0.5') + ', 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - clamp(cDust + cGrime, 0.0, 1.0);')
      .replace('#include <clearcoat_normal_fragment_maps>', /* glsl */`#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
        { // pressed steel: long shallow waves, plus the fine orange peel of sprayed lacquer
          vec3 q = vCP; float e = 0.05, a = cnoise(q * 3.1), k = 1.0 - clamp(length(vViewPosition) / 14.0, 0.0, 1.0); vec3 gr = vec3(cnoise((q + vec3(e, 0, 0)) * 3.1) - a, cnoise((q + vec3(0, e, 0)) * 3.1) - a, cnoise((q + vec3(0, 0, e)) * 3.1) - a) * 0.055;
          float b = cnoise(q * 210.0); gr += (vec3(cnoise(q * 210.0 + vec3(0.6, 0, 0)), cnoise(q * 210.0 + vec3(0, 0.6, 0)), cnoise(q * 210.0 + vec3(0, 0, 0.6))) - b) * 0.012 * k * k;
          clearcoatNormal = normalize(clearcoatNormal - mat3(viewMatrix) * gr); }
        #endif`)
      .replace('#include <lights_fragment_end>', '#if defined( BAKED ) && defined( USE_CLEARCOAT )\n clearcoatRadiance *= mix(0.25, 1.0, bkVis);\n #endif\n#include <lights_fragment_end>')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n #ifdef USE_CLEARCOAT\n material.clearcoat *= 1.0 - 0.85 * clamp(cGrime * 1.1 + cDust * 0.55, 0.0, 1.0); material.clearcoatRoughness = clamp(material.clearcoatRoughness + cDust * 0.22 + cGrime * 0.4, 0.03, 1.0);\n #endif');
  };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'cp-' + kind + (key ? key.call(m) : ''); return m;
}
