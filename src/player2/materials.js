// Materials for James: skin with soft scattering, wet eyes, strand hair, woven cloth. All sit on MeshStandardMaterial,
// so they take the scene's sun, sky, shadows, fog and tone mapping like everything else.
import * as THREE from 'three';
const C = THREE.ShaderChunk;
const sub = (s, a, b) => { if (!s.includes(a)) console.warn('rider2 shader: missing', String(a).slice(0, 60)); return s.replace(a, b); };
const DIRECT_HEAD = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;';
const DIFFUSE_LINE = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );';

// light from the surroundings: the street is baked brighter in the shade than the plain sky light gives, so the rider gets a lift to match
export const AMB = { value: new THREE.Vector3(1, 1, 1) }, AMB_SKIN = { value: new THREE.Vector3(1, 1, 1) };

// In the street the surroundings are baked: read the same sky, sun-bounce and lamp light the ground under him gets, for the hour, and spread it
// over the body by which way each surface faces (sky above, lit ground below). Without a street the scene's own ambient lights are used.
export const STREET = { on: false, u: {}, uPos: { value: new THREE.Vector3() } };
const NEED = ['uSky', 'uSun', 'uSunW', 'uNight', 'uGL0', 'uGL1', 'uGL2', 'uGL3', 'uGR'];
export function useStreet(u) { STREET.on = !!u && NEED.every((k) => u[k]) && !!u.uGL0.value; if (STREET.on) { for (const k of NEED) STREET.u[k] = u[k]; STREET.u.uGLD = u.uGLD || { value: null }; STREET.u.uWho = u.uWho || { value: new THREE.Vector4(0, 0, 0, -1) }; STREET.key = !!u.uGLD; } }
function streetLight(s) {
  if (!STREET.on) return; Object.assign(s.uniforms, STREET.u, { uPos: STREET.uPos });
  s.vertexShader = sub(sub(s.vertexShader, '#include <common>', `#include <common>
    uniform sampler2D uGL0, uGL1, uGL2, uGL3, uGLD; uniform vec4 uGR, uWho; uniform vec3 uPos, uSky, uSun; uniform float uSunW, uNight; varying vec3 vAmbS, vAmbB, vAmbL; varying float vKey;`), '#include <begin_vertex>', `#include <begin_vertex>
    { vec2 g = (uPos.xz - uGR.xz) / (uGR.yw - uGR.xz); float gi = step(0.0, g.x) * step(g.x, 1.0) * step(0.0, g.y) * step(g.y, 1.0); g = clamp(g, 0.001, 0.999);
      vec3 q0 = textureLod(uGL0, g, 1.0).rgb, q1 = textureLod(uGL1, g, 1.0).rgb, q2 = textureLod(uGL2, g, 1.0).rgb, q3 = textureLod(uGL3, g, 1.0).rgb;
      vAmbS = mix(vec3(0.95), min(q0 * q0 * 1.5, vec3(1.1)), gi) * uSky; vAmbB = mix(q1 * q1, q2 * q2, uSunW) * uSun * gi; vAmbL = q3 * q3 * 4.0 * uNight * gi; vKey = ${STREET.key ? 'mix(1.0, textureLod(uGLD, g, 2.0).r, gi)' : '0.8'}; if (uWho.w >= 0.0) { vAmbS = uWho.rgb; vAmbB = vec3(0.0); vAmbL = vec3(0.0); vKey = uWho.w; } }`);
  s.fragmentShader = sub(sub(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vAmbS, vAmbB, vAmbL; varying float vKey; uniform vec3 uSun; uniform float uNight;'), '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    { float up = inverseTransformDirection(geometryNormal, viewMatrix).y; float k = up * 0.5 + 0.5; vec3 gt = vec3(0.34, 0.31, 0.27); // warm concrete underfoot
      vec3 below = gt * (vAmbS + vAmbB + uSun * 0.5 * vKey * (1.0 - uNight) + vAmbL);
      irradiance = mix(below, vAmbS + vAmbB * 0.6, k) + vAmbB * 0.5 + vAmbL * mix(0.45, 1.0, k);
      radiance = radiance * mix(0.35, 1.0, k) + vAmbL * 0.12; if (!(radiance.r + radiance.g + radiance.b < 1e4)) radiance = vec3(0.0); }`);
}
export function skinMaterial(tex, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.9472, 0.8377, 0.7005), map: tex.c, normalMap: tex.n, roughnessMap: tex.o, roughness: 1, metalness: 0, envMapIntensity: 1 }); m.normalScale.set(o.normal ?? 0.8, o.normal ?? 0.8);
  m.onBeforeCompile = (s) => {
    s.uniforms.uAmb = AMB_SKIN; let f = s.fragmentShader;
    // a closing lid unfolds clean skin instead of the stretched crease: the only morphs on skin are the blinks
    s.vertexShader = sub(sub(s.vertexShader, '#include <common>', '#include <common>\nvarying float vLid, vEye; varying vec3 vFwd;'), '#include <morphtarget_vertex>', 'vLid = 0.0;\n#ifdef USE_MORPHTARGETS\n vec3 pre = transformed;\n#endif\n#include <morphtarget_vertex>\n#ifdef USE_MORPHTARGETS\n vLid = length(transformed - pre);\n#endif\n vFwd = vec3(0.0, 0.0, 1.0); vEye = 0.0;'+(o.eye ? `\n vEye = 1.0 - smoothstep(0.0135, 0.0185, distance(vec3(abs(position.x), position.yz), vec3(${o.eye.map((x, i) => (i ? x : Math.abs(x)).toFixed(5)).join(',')})));\n#ifdef USE_SKINNING\n vFwd = (modelViewMatrix * (bindMatrixInverse * ((getBoneMatrix(skinIndex.x) * skinWeight.x + getBoneMatrix(skinIndex.y) * skinWeight.y + getBoneMatrix(skinIndex.z) * skinWeight.z + getBoneMatrix(skinIndex.w) * skinWeight.w) * (bindMatrix * vec4(0.0, 0.0, -1.0, 0.0))))).xyz;\n#endif` : ''));
    f = sub(f, '#include <map_fragment>', '#include <map_fragment>\n float lid = smoothstep(0.0008, 0.0040, vLid); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.455, 0.208, 0.118), lid * 0.9);');
    f = sub(f, '#include <common>', '#include <common>\nvarying float vLid, vEye; varying vec3 vFwd; vec3 gGeoN; float gThick, gCav; uniform vec3 uAmb;');
    f = sub(f, '#include <normal_fragment_maps>', 'gGeoN = normal;\n#include <normal_fragment_maps>\n normal = normalize(mix(normal, gGeoN, lid * 0.85));');
    f = sub(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n { vec4 oo = texture2D(roughnessMap, vRoughnessMapUv); gThick = oo.b; gCav = mix(oo.r, 0.92, lid); roughnessFactor = mix(roughnessFactor, 0.5, lid); }');
    // red light travels furthest under the skin: blur its normal most and let it wrap past the terminator
    let P = sub(C.lights_physical_pars_fragment, DIRECT_HEAD, DIRECT_HEAD + `
      vec3 nR = normalize(mix(geometryNormal, gGeoN, 0.72)), nG = normalize(mix(geometryNormal, gGeoN, 0.38)); vec3 L0 = directLight.direction;
      vec3 raw = vec3(dot(nR, L0), dot(nG, L0), dot(geometryNormal, L0)); vec3 wrap = vec3(0.17, 0.075, 0.045) * (0.7 + 0.6 * gThick);
      vec3 sssN = saturate((raw + wrap) / ((1.0 + wrap) * (1.0 + wrap)));
      float thru = pow(saturate(dot(geometryViewDir, -normalize(L0 + gGeoN * 0.35))), 3.0) * smoothstep(0.55, 0.95, gThick) * 0.9;
      vec3 irrD = (sssN + thru * vec3(1.0, 0.22, 0.10)) * directLight.color;`);
    P = sub(P, DIFFUSE_LINE, 'reflectedLight.directDiffuse += irrD * diffuseBRDF * ( 1.0 - F );');
    f = sub(f, '#include <lights_physical_pars_fragment>', P);
    f = sub(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n float sunIn = 1.0;\n#if NUM_SUN_LIGHTS > 0\n sunIn = smoothstep(-0.05, 0.35, dot(normalize(vFwd), sunLights[0].direction));\n#elif NUM_DIR_LIGHTS > 0\n sunIn = smoothstep(-0.05, 0.35, dot(normalize(vFwd), directionalLights[0].direction));\n#endif\n sunIn = mix(1.0, sunIn, vEye); reflectedLight.directDiffuse *= sunIn; reflectedLight.directSpecular *= sunIn; vec3 cavC = pow(vec3(gCav), vec3(0.7, 1.05, 1.2)); reflectedLight.indirectDiffuse *= cavC * uAmb; reflectedLight.indirectSpecular *= gCav * gCav * 0.85; reflectedLight.directSpecular *= gCav;\n { \n   vec3 lw = vec3(0.30, 0.59, 0.11), own = diffuseColor.rgb / max(dot(diffuseColor.rgb, lw), 1e-3); own = mix(vec3(1.0), own, 0.76) * vec3(1.0, 0.99, 1.02);\n   vec3 iD = reflectedLight.indirectDiffuse, dD = reflectedLight.directDiffuse; reflectedLight.indirectDiffuse = mix(dot(iD, lw) * own, iD, 0.12); reflectedLight.directDiffuse = mix(dot(dD, lw) * own * vec3(1.03, 1.0, 0.96), dD, 0.15);' + (STREET.on ? '\n   /* a face keeps readable in shade and does not burn out in full sun, as a phone camera would expose it */ reflectedLight.indirectDiffuse *= 1.85; reflectedLight.directDiffuse *= 0.66; reflectedLight.directSpecular *= 0.7;' : '') + ' }');
    s.fragmentShader = f; streetLight(s);
  };
  m.customProgramCacheKey = () => 'r2-skin' + STREET.on + (o.eye ? 'e' : ''); return m;
}

export function eyeMaterial(iris, sclera) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.09, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uAmb = AMB; s.uniforms.tIris = { value: iris }; s.uniforms.tScl = { value: sclera };
    s.vertexShader = sub(sub(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 ao; varying vec3 vE, vEV, vFwd; varying float vAo;'), '#include <project_vertex>', '#include <project_vertex>\n vFwd = (modelViewMatrix * vec4(0.0, 0.0, -1.0, 0.0)).xyz; vE = position; vEV = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vAo = ao.x;');
    let f = sub(s.fragmentShader, '#include <common>', '#include <common>\nuniform sampler2D tIris, tScl; uniform vec3 uAmb; varying vec3 vE, vEV, vFwd; varying float vAo; float gAo;');
    f = sub(f, '#include <map_fragment>', `
      vec3 en = normalize(vE), ev = normalize(vEV - vE); float R = 0.0121, ri = 0.0055; float ang = length(en.xy); vec2 ip;
      { vec3 rd = refract(-ev, normalize(en + vec3(en.xy * 0.45, 0.0)), 1.0 / 1.336); float zp = -0.01035; float t = (zp - vE.z) / min(rd.z, 1e5); t = rd.z > 0.05 ? t : 0.0; ip = (vE + rd * max(t, 0.0)).xy / ri; }
      float rr = length(ip); vec3 irisC = texture2D(tIris, clamp(ip * vec2(0.5, -0.5) + 0.5, 0.004, 0.996)).rgb; irisC *= 1.0 - 0.45 * smoothstep(0.25, 1.0, ip.y * 0.6 + 0.35) ; 
      vec3 scl = texture2D(tScl, vE.xy / R * 0.46 + 0.5).rgb; float edge = smoothstep(0.420, 0.475, ang); if (vE.z > 0.0) edge = 1.0;
      diffuseColor.rgb = mix(irisC, scl, edge); gAo = mix(0.26, 1.0, vAo); diffuseColor.rgb *= mix(vec3(0.62, 0.38, 0.33), vec3(1.0), vAo) * mix(0.75, 1.0, vAo);`);
    f = sub(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(0.045, 0.16, edge);');
    f = sub(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n float sunIn = 1.0;\n#if NUM_SUN_LIGHTS > 0\n sunIn = smoothstep(-0.05, 0.35, dot(normalize(vFwd), sunLights[0].direction));\n#elif NUM_DIR_LIGHTS > 0\n sunIn = smoothstep(-0.05, 0.35, dot(normalize(vFwd), directionalLights[0].direction));\n#endif\n reflectedLight.directDiffuse *= gAo * sunIn; reflectedLight.directSpecular *= sunIn; reflectedLight.indirectDiffuse *= gAo * uAmb; reflectedLight.directSpecular *= smoothstep(0.15, 0.7, vAo); reflectedLight.indirectSpecular *= gAo * gAo * 0.7;' + (STREET.on ? '\n { vec3 lw = vec3(0.30, 0.59, 0.11), own = diffuseColor.rgb / max(dot(diffuseColor.rgb, lw), 1e-3); reflectedLight.indirectDiffuse = mix(dot(reflectedLight.indirectDiffuse, lw) * own, reflectedLight.indirectDiffuse, 0.2) * 1.85; reflectedLight.directDiffuse = mix(dot(reflectedLight.directDiffuse, lw) * own, reflectedLight.directDiffuse, 0.2) * 0.66; }' : ''));
    s.fragmentShader = f; streetLight(s);
  };
  m.customProgramCacheKey = () => 'r2-eye' + STREET.on; return m;
}

// Strand cards: two shifted highlights along the hair (Kajiya-Kay with a coloured second lobe), soft alpha edges, wind.
// attributes: tang (strand direction), hv (x root..tip, y random, z depth in the hair 0 = scalp, w = strand colour: grey amount)
export function hairMaterial(atlas, U, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, alphaTest: o.solid ? 0 : o.alphaTest ?? 0.32, alphaToCoverage: !o.solid, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uAmb: AMB, uT: U.t, uWind: U.hair, uCol: { value: new THREE.Color(...(o.color || [0.032, 0.0195, 0.0125])) }, uTip: { value: new THREE.Color(...(o.tip || [0.062, 0.037, 0.022])) }, uGrey: { value: new THREE.Color(...(o.grey || [0.36, 0.34, 0.32])) } });
    s.vertexShader = sub(sub(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 tang, hv; varying vec3 vTg; varying vec4 vH; uniform float uT, uWind;'), '#include <begin_vertex>', `#include <begin_vertex>
      vH = hv; vTg = normalMatrix * tang.xyz;
      { float k = hv.x * hv.x * hv.z * uWind; float ph = hv.y * 40.0 + position.x * 50.0; transformed += (normal * (0.6 + 0.6 * sin(uT * 19.0 + ph)) + tang.xyz * 0.15 + vec3(sin(uT * 13.0 + ph * 0.7), 0.0, 0.0) * 0.5) * k; }`);
    let f = sub(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vTg; varying vec4 vH; uniform vec3 uCol, uTip, uGrey, uAmb; float gRnd; vec3 gHair;');
    f = sub(f, '#include <map_fragment>', `vec4 tx = ${o.solid ? 'vec4(0.35 + 0.5 * vMapUv.x, 0.9, 0.0, 1.0)' : 'texture2D(map, vMapUv)'}; gRnd = tx.r; // r: strand shade, g: depth, a: coverage
      vec3 hc = mix(uCol, uTip, smoothstep(0.25, 1.0, vH.x) * 0.55 + (vH.y - 0.5) * 0.35); hc = mix(hc, uGrey, vH.w * smoothstep(0.35, 0.7, tx.g)); hc *= 0.55 + 0.9 * tx.r; ${STREET.on ? 'hc = mix(vec3(dot(hc, vec3(0.30, 0.59, 0.11))), hc, 0.60);' : ''} gHair = hc;
      diffuseColor.rgb = hc * mix(${(o.inner ?? 0.35).toFixed(2)}, 1.0, vH.z); { vec2 dq = max(abs(dFdx(vMapUv)), abs(dFdy(vMapUv))) * vec2(textureSize(map, 0)); diffuseColor.a = tx.a * (1.0 + ${(o.mip ?? 0.07).toFixed(2)} * clamp(log2(max(dq.x, dq.y)), 0.0, 5.0)); } // thin strands keep their weight when small on screen`);
    f = sub(f, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal = normalize(vNormal);\n#endif');
    let P = sub(C.lights_physical_pars_fragment, DIRECT_HEAD, DIRECT_HEAD + `
      vec3 T = normalize(vTg), H = normalize(directLight.direction + geometryViewDir); float shf = (gRnd - 0.5) * 0.22; vec3 T1 = normalize(T + geometryNormal * (shf - 0.10)), T2 = normalize(T + geometryNormal * (shf + 0.14));
      float th1 = dot(T1, H), th2 = dot(T2, H), s1 = sqrt(max(1.0 - th1 * th1, 0.0)), s2 = sqrt(max(1.0 - th2 * th2, 0.0)); float vis = smoothstep(-0.25, 0.55, dot(geometryNormal, directLight.direction)) * mix(0.25, 1.0, vH.z);
      vec3 hs = (vec3(0.017) * pow(s1, 120.0) + gHair * 0.26 * pow(s2, 30.0)) * directLight.color * vis * (0.35 + 1.1 * gRnd);
      float tl = dot(T, directLight.direction); vec3 irrD = directLight.color * sqrt(max(1.0 - tl * tl, 0.0)) * saturate(dot(geometryNormal, directLight.direction) * 0.75 + 0.25) * 0.62;`);
    P = sub(P, DIFFUSE_LINE, `reflectedLight.directDiffuse += irrD * diffuseBRDF; reflectedLight.directSpecular = reflectedLight.directSpecular * 0.04 + hs * ${(o.spec ?? 1).toFixed(2)};`);
    f = sub(f, '#include <lights_physical_pars_fragment>', P);
    f = sub(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectSpecular *= gHair * 3.2 * vH.z * vH.z; reflectedLight.indirectDiffuse *= mix(0.4, 1.0, vH.z) * uAmb;');
    s.fragmentShader = f; streetLight(s);
  };
  m.customProgramCacheKey = () => 'r2-hair' + (o.inner ?? '') + (o.spec ?? '') + (o.mip ?? '') + (o.solid ?? '') + STREET.on; return m;
}

// Cloth: baked colour/normal/roughness with a tiling weave on top; fibres catch light at the edge of the form.
// aux: x cloth motion weight, y occlusion, z free, w 1 = reverse side colour
export function clothMaterial(tex, U, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex.c, normalMap: tex.n, roughnessMap: tex.o || null, color: new THREE.Color(o.color ?? 0xffffff), roughness: o.rough ?? 1, metalness: o.metal ?? 0, side: THREE.DoubleSide, envMapIntensity: 0.9 });
  m.normalScale.set(o.normal ?? 1, o.normal ?? 1); const rep = o.weave || 0;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uAmb: AMB, uRide: U.ride, uT: U.t, uFlap: U.cloth, tWv: { value: tex.w || null }, uWv: { value: new THREE.Vector4(rep, o.weaveK ?? 1, o.fuzz ?? 0.25, o.weaveC ?? 0.5) }, uRev: { value: new THREE.Color(...(o.reverse || [1, 1, 1])) } });
    s.vertexShader = sub(sub(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aux; varying vec4 vAx; uniform float uT, uFlap;'), '#include <begin_vertex>', `#include <begin_vertex>
      vAx = aux; transformed += normal * (sin(uT * 23.0 + position.y * 31.0 + position.x * 17.0) * 0.55 + sin(uT * 37.0 + position.z * 43.0 - position.y * 19.0) * 0.45) * aux.x * uFlap;`);
    let f = sub(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vAx; uniform sampler2D tWv; uniform vec4 uWv; uniform vec3 uRev, uAmb; uniform float uRide; vec4 gW;');
    f = sub(f, '#include <map_fragment>', '#include <map_fragment>\n gW = uWv.x > 0.0 ? texture2D(tWv, vMapUv * uWv.x, 0.7) : vec4(0.5, 0.5, 0.5, 0.5); diffuseColor.rgb *= mix(vec3(1.0), uRev, vAx.w) * mix(1.0, gW.b * 2.0, uWv.w);');
    f = sub(f, '#include <normal_fragment_maps>', C.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy += (gW.rg * 2.0 - 1.0) * uWv.y; mapN = normalize(mapN);'));
    f = sub(f, '#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float fz = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0); vec3 amb = reflectedLight.indirectDiffuse; reflectedLight.indirectDiffuse += amb * fz * uWv.z * 2.0; reflectedLight.directDiffuse += reflectedLight.directDiffuse * fz * uWv.z; float oc = mix(vAx.y, vAx.z, uRide); reflectedLight.indirectDiffuse *= oc * uAmb; reflectedLight.indirectSpecular *= oc * oc; reflectedLight.directDiffuse *= mix(oc, 1.0, 0.6); }`);
    s.fragmentShader = f; streetLight(s);
  };
  m.customProgramCacheKey = () => 'r2-cloth' + STREET.on; return m;
}

// Buttons, buckles, soles, lashes: plain surfaces that still sit in the street's own light.
export function plainMaterial(p, Type = THREE.MeshStandardMaterial) { const m = new Type(p); m.onBeforeCompile = streetLight; m.customProgramCacheKey = () => 'r2-plain' + STREET.on; return m; }
