// Kawasaki W175, modelled after James's own bike. Same interface as src/player/bike.js; physics and sound are imported from there.
// Geometry carries its own colour / finish / occlusion / wear / dust per vertex; fine grain comes from one tiling height texture.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createPhysics, TUNE as TUNE0 } from '../player/bike/physics.js';
import { createRide, RIDE } from './ride.js';
import { createEngineSound } from './sound.js';

const V3 = THREE.Vector3, V = (x, y, z) => new V3(x, y, z), clamp = THREE.MathUtils.clamp;
const IDLE = { throttle: 0, brake: 0, steer: 0 };

const VERT_PARS = /* glsl */`#include <common>
  attribute vec4 aCol, aMat, aFx; varying vec4 vCol, vMat, vFx; varying vec2 vUvM; varying vec3 vPo;
  uniform vec3 uSlide;
  #ifdef CABLES
    attribute float aSteer; uniform vec3 uPiv, uAx; uniform float uSteer;
    vec3 aRot(vec3 p, float a) { float c = cos(a), s = sin(a); return p * c + cross(uAx, p) * s + uAx * dot(uAx, p) * (1.0 - c); }
  #endif`;
const VERT = /* glsl */`#include <begin_vertex>
  vCol = vec4(aCol.rgb * aCol.rgb, aCol.a); vMat = aMat; vFx = aFx; vUvM = uv; vPo = position;
  transformed += uSlide * aFx.w;
  #ifdef CABLES
    if (aSteer > 0.0) transformed = uPiv + aRot(transformed - uPiv, uSteer * aSteer);
  #endif`;
const FRAG_PARS = /* glsl */`#include <common>
  varying vec4 vCol, vMat, vFx; varying vec2 vUvM; varying vec3 vPo; uniform sampler2D tDet, tSmu; uniform float uSpin;
  vec4 dMask; float dAmp, dH, bAo; vec3 smu;
  #ifdef TYRE
    uniform sampler2D tTyre; vec4 tyr;
  #endif
  vec3 bumpN(vec3 sp, vec3 n, vec2 dh, float fd) { vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * n - g); }
  float specOcc(float nv, float ao, float r) { return clamp(pow(nv + ao, exp2(-16.0 * r - 1.0)) - 1.0 + ao, 0.0, 1.0); }`;
const FRAG_MAP = /* glsl */`
  float dk = floor(vMat.z * 3.0 + 0.5); dMask = vec4(dk < 0.5, dk > 0.5 && dk < 1.5, dk > 1.5 && dk < 2.5, dk > 2.5);
  dAmp = dot(dMask, vec4(3.4e-5, 6.0e-5, 3.2e-6, 2.6e-6)) * vMat.w; dH = dot(texture2D(tDet, vUvM * 10.0), dMask);
  smu = texture2D(tSmu, vUvM * 2.3).rgb; bAo = vCol.a;
  vec3 bc = vCol.rgb; float isM = vMat.y;
  { // exhaust heat: straw, then bronze and a breath of blue nearest the port
    float h = vFx.z * (0.75 + 0.5 * smu.r); vec3 tint = mix(vec3(1.0), vec3(0.95, 0.76, 0.52), smoothstep(0.05, 0.38, h)); tint = mix(tint, vec3(0.62, 0.42, 0.34), smoothstep(0.38, 0.72, h)); tint = mix(tint, vec3(0.36, 0.38, 0.50), smoothstep(0.80, 1.1, h)); bc *= mix(vec3(1.0), tint, isM); }
  float wr = vFx.x * smoothstep(0.35, 0.75, smu.b * 0.7 + smu.r * 0.45); bc = mix(bc, vec3(0.20, 0.195, 0.185), wr * 0.55);
  float du = vFx.y; du = clamp(du * (0.25 + 1.5 * smoothstep(0.3, 0.8, smu.r)) * (0.75 + 0.5 * smu.b), 0.0, 1.0) * 0.62;
  #ifdef USE_CLEARCOAT
    du = vFx.y * (0.55 + 0.35 * smu.b) * 0.5;
  #endif
  #ifdef TYRE
    tyr = texture2D(tTyre, vUvM); tyr = mix(tyr, vec4(0.5, 0.5, 0.72, 0.62), uSpin); bAo *= tyr.b; float side = smoothstep(0.16, 0.30, abs(vUvM.y - 0.5)); bc = mix(vec3(0.0165), vec3(0.0095), side); bc = mix(bc, vec3(0.034, 0.0325, 0.030), tyr.a * 0.8); du = (0.07 + 0.13 * side * smu.r) * (0.4 + 0.6 * (1.0 - tyr.b));
  #endif
  #ifdef USE_MAP
    bc = texture2D(map, vUvM).rgb;
  #endif
  bc = mix(bc, vec3(0.190, 0.158, 0.122) * (0.7 + 0.6 * smu.b), du); diffuseColor.rgb = bc;`;
const FRAG_ROUGH = /* glsl */`float roughnessFactor = vMat.x;
  #ifdef TYRE
    roughnessFactor = mix(0.88, 0.60, smoothstep(0.2, 0.32, abs(vUvM.y - 0.5))); roughnessFactor = mix(roughnessFactor, 0.72, tyr.a);
  #endif
  roughnessFactor *= 1.0 + (smu.r - 0.5) * 0.55 * (1.0 - vMat.x) + (dH - 0.5) * 0.5 * dMask.z * vMat.w; roughnessFactor += smu.g * 0.10 * (1.0 - vMat.x) * step(vMat.x, 0.6); roughnessFactor = clamp(mix(roughnessFactor, 0.92, du), 0.02, 1.0);`;
const FRAG_NORMAL = /* glsl */`
  #ifdef TYRE
    { vec2 q0 = dFdx(vUvM), q1 = dFdy(vUvM); vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), n0 = normal, a = cross(e1, n0), b = cross(n0, e0), T = a * q0.x + b * q1.x, B = a * q0.y + b * q1.y; float d = max(dot(T, T), dot(B, B)), sc = d == 0.0 ? 0.0 : inversesqrt(d); vec2 xy = tyr.xy * 2.0 - 1.0; T *= inversesqrt(max(dot(T, T), 1e-20)); B *= inversesqrt(max(dot(B, B), 1e-20)); normal = normalize(T * xy.x * faceDirection + B * xy.y * faceDirection + n0 * sqrt(max(1.0 - dot(xy, xy), 0.04))); }
  #else
    if (dAmp > 0.0) { vec2 ux = dFdx(vUvM) * 10.0, uy = dFdy(vUvM) * 10.0; float k = dAmp * 6.0; vec2 dh = vec2(dot(texture2D(tDet, vUvM * 10.0 + ux), dMask) - dH, dot(texture2D(tDet, vUvM * 10.0 + uy), dMask) - dH) * k; vec3 bn = bumpN(-vViewPosition, normal, dh, faceDirection);
      #ifdef USE_CLEARCOAT
        ccN = bn;
      #else
        normal = bn;
      #endif
    }
  #endif`;
const FRAG_LIGHT = /* glsl */`#include <lights_fragment_maps>
  { float nv = saturate(dot(geometryNormal, geometryViewDir)); float so = specOcc(nv, bAo, material.roughness); irradiance *= bAo; radiance *= mix(so, 1.0, 0.06 + 0.22 * material.metalness);
    #ifdef USE_CLEARCOAT
      clearcoatRadiance *= mix(specOcc(nv, bAo, 0.05), 1.0, 0.10);
    #endif
  }`;

function patch(m, U, defs = {}, extra) {
  m.defines = { ...(m.defines || {}), ...defs };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <begin_vertex>', VERT);
    let f = s.fragmentShader.replace('#include <common>', FRAG_PARS).replace('#include <map_fragment>', FRAG_MAP).replace('#include <roughnessmap_fragment>', FRAG_ROUGH)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y * (1.0 - du);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n vec3 ccN = nonPerturbedNormal;').replace('#include <normal_fragment_maps>', FRAG_NORMAL)
      .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\n vec3 clearcoatNormal = ccN;\n #endif').replace('#include <clearcoat_normal_fragment_maps>', '')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n #ifdef USE_CLEARCOAT\n material.clearcoatRoughness = clamp(0.022 + smu.g * 0.05 + max(smu.r - 0.55, 0.0) * 0.08 + du * 1.4, 0.02, 1.0); material.clearcoat *= 1.0 - du * 0.7;\n #endif')
      .replace('#include <lights_fragment_maps>', FRAG_LIGHT);
    if (extra) f = extra(f, s) || f;
    s.fragmentShader = f;
  };
  const key = 'bike2-' + m.type + Object.keys(defs).join('') + (extra ? extra.key : '');
  m.customProgramCacheKey = () => key;
  return m;
}

export async function loadBike(ctx, o = {}) {
  const { renderer, scene } = ctx, base = o.base || new URL('../../assets/bike2/', import.meta.url).href;
  await MeshoptDecoder.ready;
  const ktx = new KTX2Loader().setTranscoderPath(new URL('../../vendor/addons/libs/basis/', import.meta.url).href).detectSupport(renderer);
  const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const tex = async (n, srgb, wrap = true) => { const t = await ktx.loadAsync(base + n + '.ktx2'); t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
  const [J, buf, tDet, tSmu, tTyre, tDial] = await Promise.all([fetch(base + 'bike.json').then((r) => r.json()), fetch(base + 'bike.bin').then((r) => r.arrayBuffer()), tex('detail'), tex('smudge'), tex('tyre'), tex('dial', true, false)]);
  const tContact = await new THREE.TextureLoader().loadAsync(base + 'contact.png');
  ktx.dispose(); const B = new Uint8Array(buf);

  /* ---------- geometry ---------- */
  const geo = {};
  for (const e of J.meshes) {
    const g = new THREE.BufferGeometry(), n = e.n2, dec = (k, s, A) => { const out = new Uint8Array(n * s); MeshoptDecoder.decodeVertexBuffer(out, n, s, B.subarray(e[k][0], e[k][0] + e[k][1])); return new A(out.buffer); };
    const q = dec('pos', 8, Uint16Array), P = new Float32Array(n * 3), S = new Uint8Array(n); let any = false;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = e.lo[k] + q[i * 4 + k] * e.sc; if ((S[i] = q[i * 4 + 3] / 257)) any = true; }
    const uq = dec('uv', 4, Uint16Array), UV = new Float32Array(n * 2); for (let i = 0; i < n; i++) { UV[i * 2] = e.ul[0] + uq[i * 2] * e.us[0]; UV[i * 2 + 1] = e.ul[1] + uq[i * 2 + 1] * e.us[1]; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(dec('nrm', 8, Int16Array), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
    for (const [k, a] of [['col', 'aCol'], ['mat', 'aMat'], ['fx', 'aFx']]) g.setAttribute(a, new THREE.BufferAttribute(dec(k, 4, Uint8Array), 4, true));
    if (any) g.setAttribute('aSteer', new THREE.BufferAttribute(S, 1, true));
    const ix = new Uint8Array(e.i * 4); MeshoptDecoder.decodeIndexBuffer(ix, e.i, 4, B.subarray(...[e.idx[0], e.idx[0] + e.idx[1]])); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix.buffer), 1)); g.computeBoundingSphere(); geo[e.name] = g;
  }

  /* ---------- materials ---------- */
  const mats = [], reg = (m) => (mats.push(m), m), U0 = () => ({ tDet: { value: tDet }, tSmu: { value: tSmu }, uSlide: { value: V(0, 0, 0) }, uSpin: { value: 0 } });
  const std = (U, defs, extra, p = {}) => reg(patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, ...p }), U, defs, extra));
  const paint = (U) => reg(patch(new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 0.25 }), U));
  const piv = V(...J.piv), rake = J.rake, ax = V(0, Math.cos(rake), Math.sin(rake));
  const Ub = { ...U0(), uPiv: { value: piv }, uAx: { value: ax }, uSteer: { value: 0 } }, Uf = U0(), Uw = U0(), Ut = { ...U0(), tTyre: { value: tTyre } }, Us = U0();
  const uTail = { value: 0 }, uAmb = { value: 0 }, uHead = { value: 0 };
  const mBody = std(Ub, { CABLES: '' }), mBodyP = paint(U0()), mFront = std(Uf), mFrontP = paint(Uf), mWheel = std(Uw), mTyre = std(Ut, { TYRE: '' }), mSpoke = std(Us), mSwing = std(U0());
  const lit = (f, s) => { s.uniforms.uTail = uTail; s.uniforms.uAmb = uAmb; return f.replace('#include <common>', '#include <common>').replace('uniform float uSpin;', 'uniform float uSpin, uTail, uAmb;')
    // moulded optics seen through the coloured lens, plus the lamp itself
    .replace('#include <emissivemap_fragment>', /* glsl */`{ vec2 q = vPo.xy; float red = step(vCol.g, 0.06); float ribs = 0.78 + 0.22 * sin(vPo.x * 1500.0) * sin(vPo.y * 1500.0); vec2 c = red > 0.5 ? vec2(0.0, uLampY) : vec2(0.0); float r = length((q - c) * vec2(1.0, 1.25)); float rg = 0.88 + 0.12 * sin(r * 760.0) * smoothstep(0.012, 0.022, r);
      float lens = red * step(uLampY - 0.0555, vPo.y); diffuseColor.rgb *= mix(ribs, rg, lens) * mix(1.0, 0.55 + 0.75 * exp(-r * r * 900.0), lens); totalEmissiveRadiance += vCol.rgb * lens * uTail * (0.16 + 2.6 * exp(-r * r * 2600.0) + 0.5 * exp(-r * r * 320.0)) * rg + vCol.rgb * (0.05 + 0.10 * (1.0 - vNdV())) * (1.0 - 0.6 * lens); }`)
    .replace('void main() {', 'float vNdV() { return saturate(dot(normalize(vNormal), normalize(vViewPosition))); }\n#define uLampY ' + (J.lampY || 0.7265).toFixed(4) + '\nvoid main() {'); }; lit.key = 'lens';
  const mLens = reg(patch(new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.03 }), U0(), {}, lit));
  const mDial = std(U0(), {}, null, { map: tDial, emissive: 0xfff0d0, emissiveMap: tDial, emissiveIntensity: 0 }), mNeedle = std(U0()), mChain = std(U0());
  // clear glass: only reflections and a faint body, plus the headlamp glow
  const gls = (f, s) => { s.uniforms.uHead = uHead; return f.replace('uniform float uSpin;', 'uniform float uSpin, uHead;')
    .replace('#include <normal_fragment_begin>', /* glsl */`#include <normal_fragment_begin>
      float hl = step(vPo.z, uSplit); { vec2 q = (vUvM - 0.5) * 2.0; float a = abs(q.y) < 0.42 ? cos(q.x * 58.0) * 0.30 : cos(q.x * 40.0) * 0.22; vec3 rx = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); normal = normalize(normal + rx * a * hl); }`)
    .replace('#include <opaque_fragment>', /* glsl */`
      { vec2 q = (vUvM - 0.5) * 2.0; float r = length(q); vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float a = mix(0.015, 0.16 + 0.10 * abs(sin(q.x * 58.0)), hl); vec3 em = vec3(1.0, 0.90, 0.72) * uHead * hl * (1.2 + 9.0 * exp(-r * r * 9.0)) * (0.7 + 0.3 * cos(q.x * 58.0)); outgoingLight = sp + em + vec3(0.42) * a * reflectedLight.indirectDiffuse; diffuseColor.a = clamp(a + max(max(sp.r, sp.g), sp.b) * 0.35 + uHead * hl * 0.8, 0.0, 1.0); }
      gl_FragColor = vec4(outgoingLight, diffuseColor.a);`)
    .replace('void main() {', '#define uSplit ' + (J.splitZ || -0.21).toFixed(3) + '\nvoid main() {'); }; gls.key = 'glass';
  const mGlass = std(U0(), {}, gls, { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mBlur = reg(new THREE.MeshStandardMaterial({ color: 0x6e6e6c, roughness: 0.55, metalness: 0.5, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  mBlur.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = length(position.yz);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying float vR;').replace('#include <map_fragment>', 'diffuseColor.a *= clamp(0.0058 / vR, 0.0, 0.11);'); };

  /* ---------- assembly ---------- */
  const group = new THREE.Group(); group.name = 'bike'; group.rotation.order = 'YXZ';
  const mesh = (n, m, cast = true) => { const x = new THREE.Mesh(geo[n], m); x.name = 'bike:' + n; x.castShadow = cast; x.receiveShadow = true; return x; };
  const sprung = new THREE.Group(); group.add(sprung);
  sprung.add(mesh('body', mBody), mesh('bodyP', mBodyP), mesh('tail', mLens, false));
  { // number plate (invented number, น่าน province): 220 x 172 mm pressed aluminium hung from the bracket bolts
    const w = 0.110, h = 0.086, r = 0.011, sh = new THREE.Shape(); sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.absarc(w - r, -h + r, r, -Math.PI / 2, 0); sh.lineTo(w, h - r); sh.absarc(w - r, h - r, r, 0, Math.PI / 2); sh.lineTo(-w + r, h); sh.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w, -h + r); sh.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0009, bevelEnabled: false, curveSegments: 8 }), q = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / (2 * w) + 0.5, q.getY(i) / (2 * h) + 0.5);
    const L = new THREE.TextureLoader(), [c, b] = await Promise.all([L.loadAsync(base + 'plate.webp'), L.loadAsync(base + 'plate_h.webp')]); c.colorSpace = THREE.SRGBColorSpace; c.anisotropy = b.anisotropy = aniso;
    const back = reg(new THREE.MeshStandardMaterial({ color: 0x9a9c9c, roughness: 0.5, metalness: 0.9 })), face = reg(new THREE.MeshStandardMaterial({ map: c, bumpMap: b, bumpScale: 1.6, roughness: 0.42, metalness: 0.05 })), G = [];
    const nz = g.attributes.normal, P3 = g.attributes.position; g.clearGroups(); for (let i = 0; i < P3.count; i += 3) { const k = nz.getZ(i) > 0.5 ? 1 : 0; if (G.length && G[G.length - 1][2] === k) G[G.length - 1][1] += 3; else G.push([i, 3, k]); } for (const x of G) g.addGroup(...x);
    const m = new THREE.Mesh(g, [back, face]), piv2 = new THREE.Group(); m.name = 'bike:plate'; m.castShadow = m.receiveShadow = true; m.position.set(0, 0.022 - h, 0.0014); piv2.add(m); piv2.position.set(0, 0.592, 0.953); piv2.rotation.x = -Math.atan(0.55) - 0.06; sprung.add(piv2);
  }
  const steerG = new THREE.Group(); steerG.position.copy(piv); sprung.add(steerG);
  const qRake = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), rake), qS = new THREE.Quaternion(), Y = V(0, 1, 0); steerG.quaternion.copy(qRake);
  const glass = mesh('glassF', mGlass, false); glass.renderOrder = 6; glass.receiveShadow = false;
  steerG.add(mesh('front', mFront), mesh('frontP', mFrontP), mesh('lensF', mLens, false), mesh('dial', mDial, false), glass);
  const inv = new THREE.Matrix4().compose(piv, qRake, V(1, 1, 1)).invert(), toSteer = (v) => v.clone().applyMatrix4(inv);
  const needleG = new THREE.Group(); needleG.position.copy(toSteer(V(...J.dial))); { const w = V(0, 0.8, 0.6), u = V(1, 0, 0), v = w.clone().cross(u).normalize(); needleG.quaternion.setFromRotationMatrix(inv.clone().setPosition(0, 0, 0).multiply(new THREE.Matrix4().makeBasis(u, v, w))); }
  const needle = mesh('needle', mNeedle, false); needleG.add(needle); steerG.add(needleG);
  const wheel = (q) => { const w = new THREE.Group(), sp = mesh('spoke' + q, mSpoke, false), bl = mesh('blur' + q, mBlur, false); bl.visible = false; bl.renderOrder = 5; bl.receiveShadow = false; w.add(mesh('wheel' + q, mWheel), mesh('tyre' + q, mTyre), sp, bl); w.userData = { sp, bl }; return w; };
  const wheelF = wheel('F'), wheelR = wheel('R'), wF0 = toSteer(V(0, J.rF, J.zF)); wheelF.position.copy(wF0); steerG.add(wheelF); wheelR.position.set(0, J.rR, J.zR); group.add(wheelR);
  const sw = V(...J.sw), swing = mesh('swing', mSwing); swing.position.copy(sw); sprung.add(swing);
  const stand = mesh('stand', mSwing); stand.position.set(...J.stand); sprung.add(stand);
  // chain: one period of links repeated round the sprockets
  const N = Math.round(J.chainL / 0.0254), cp = J.chain, cs = [0]; for (let i = 0; i < cp.length; i++) { const a = cp[i], b = cp[(i + 1) % cp.length]; cs.push(cs[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const chain = new THREE.InstancedMesh(geo.chain, mChain, N); chain.name = 'bike:chain'; chain.receiveShadow = true; chain.frustumCulled = false; chain.position.set(-0.0565, 0, 0).sub(V(0, sw.y, sw.z)); swing.add(chain);
  const at = (s) => { const L = J.chainL; s = ((s % L) + L) % L; let a = 0, b = cs.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (cs[m] <= s) a = m; else b = m; } const t = (s - cs[a]) / (cs[a + 1] - cs[a]), p = cp[a], q = cp[(a + 1) % cp.length]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  const mtx = new THREE.Matrix4(); let chainS = 0, chainDrawn = NaN;
  function setChain() {
    if (Math.abs(chainS - chainDrawn) < 1e-5) return; chainDrawn = chainS; const p = J.chainL / N, ph = ((chainS % p) + p) % p;
    for (let i = 0; i < N; i++) { const s = i * p + ph + p * 0.25, a = at(s - p * 0.25), b = at(s + p * 0.25), dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), c = dz / l, q = dy / l, m = at(s); mtx.set(1, 0, 0, 0, 0, c, q, m[1], 0, -q, c, m[0], 0, 0, 0, 1); chain.setMatrixAt(i, mtx); }
    chain.instanceMatrix.needsUpdate = true;
  }

  // sky light the bike keeps off the road, baked; the sun's own shadow comes from the shadow map
  const cg = new THREE.PlaneGeometry(1.4, 2.8).rotateX(-Math.PI / 2), contact = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: tContact, transparent: true, depthWrite: false, opacity: 0.68, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); contact.name = 'bike:contact'; contact.renderOrder = 3; contact.position.y = 0.006;
  const flat = new THREE.Group(); flat.add(contact); group.add(flat);

  /* ---------- lights ---------- */
  const hl = V(...(J.headlight || [0, 0.8495, -0.645]));
// halogen low beam (about 3000 K, inverse-square): a long flat hot spot plus the wide spill that pools in front of the wheel.
  // No cookie texture: the road material already uses nearly every texture unit a phone allows.
  const street = o.street; let lamp = null, lampAim = null, lampL = null, lampCd = 0; const lp = new THREE.Vector3(), ld = new THREE.Vector3(); // the street's own paint works out the beam (hyper/world.js): two real spot lights would cost every pixel of the picture
  const beam = (cd, ang, far, reach, fall = 2) => { const l = new THREE.SpotLight(0xffd3a1, 0, reach, ang, 1, fall); l.castShadow = false; l.visible = false; l.position.copy(toSteer(hl.clone().setZ(hl.z - 0.06))); l.target.position.copy(toSteer(V(0, 0, hl.z - far))); if (street?.head) { steerG.add(l.target); lampAim ||= l.target; if (!lamp) { lamp = new THREE.Object3D(); lamp.position.copy(l.position); steerG.add(lamp); lampL = l; } } else steerG.add(l, l.target); ctx.night.light(l, cd); lampCd ||= cd; return l; };
  beam(98, 0.46, 40, 70, 1.25); beam(110, 0.92, 5, 24);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 16; i++) r.addColorStop(i / 16, `rgba(255,255,255,${(0.75 * Math.pow(1 - i / 16, 3.6)).toFixed(4)})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glow = (color, size, pos, parent) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); s.scale.setScalar(size); s.position.copy(pos); s.visible = false; parent.add(s); return s; };
  const gH = glow(0xffe2b0, 0.55, toSteer(hl.clone().setZ(hl.z - 0.03)), steerG), gT = glow(0xff2a14, 0.34, V(0, J.lampY || 0.7265, 1.03), sprung);

  /* ---------- state, physics, sound ---------- */
  const state = { x: 0, z: 0, heading: 0, speed: 0, lean: 0, steer: 0 }, geared = !!o.ride, TUNE = geared ? RIDE : TUNE0, phys = geared ? createRide(state) : createPhysics(state), engine = createEngineSound();
  let time = 0, pitch = 0, bob = 0, bobV = 0, park = 0, parked = false, brake = 0, kmh = 0;
  const ground = { y: 0, slope: 0, pitch: 0 }, WB = J.zR - J.zF, ax2 = V(0, 0, 0), ax3 = V(0, 0, 0), eul = new THREE.Euler();
  const qFold = new THREE.Quaternion().setFromUnitVectors(V(-0.124, -0.150, -0.042).normalize(), V(-0.03, 0.0, 1).normalize());
  const shockL = V(0, 0.352 - sw.y, 0.606 - sw.z), swing0 = Math.atan2(J.rR - sw.y, J.zR - sw.z);
  function feel(dt) {
    const hAt = ctx.heightAt; if (!hAt) { ground.y = ground.slope = ground.pitch = 0; return; }
    const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading), hF = hAt(state.x - fx * J.zF, state.z - fz * J.zF), hR = hAt(state.x - fx * J.zR, state.z - fz * J.zR);
    ground.y = (hF + hR) / 2; ground.slope = (hF - hR) / WB; const a = Math.atan(ground.slope); ground.pitch = dt > 0 ? ground.pitch + (a - ground.pitch) * (1 - Math.exp(-dt * 12)) : a;
  }
  /* ---------- a light probe that travels with the bike ----------
     The street is captured from where the bike is, one cube face per frame, then blurred for the materials: seven light frames
     every few metres instead of one heavy one. Until the first is ready the street's own capture (or the sky) is used. */
  const wantProbe = !!street && !o.low, FACE = [], shown = []; let cubeRT = null, pmrem = null, face = -1, tickP = 0, cap = null, live = -1, first = 0; const store = [null, null], at0 = V(0, 0, 0), eye = V(0, 0, 0);
  const preNow = () => street?.sky?.S?.pre ?? 1, hourNow = () => ctx.env.hour ?? 0;
  function startProbe() {
    if (!cubeRT) {
      cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false }); pmrem = new THREE.PMREMGenerator(renderer);
      const D = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]]; // same faces as THREE.CubeCamera
      for (const d of D) { const c = new THREE.PerspectiveCamera(-90, 1, 0.2, 700); c.up.set(d[3], d[4], d[5]); c.lookAt(d[0], d[1], d[2]); FACE.push(c); }
    }
    eye.set(state.x, ground.y + 0.95, state.z); for (const c of FACE) { c.position.copy(eye); c.updateMatrixWorld(true); }
    cap = { x: state.x, z: state.z, hour: hourNow(), pre: preNow() }; face = 0;
  }
  // A new capture never replaces the old one in a single frame (the whole bike would blink): the two are faded into the map the bike uses.
  let mixRT = null, mixM = null, mixPre = 1, fade = 1, from = -1;
  function blend(dt) {
    if (live < 0 || (fade >= 1 && mixRT)) return; const B = store[live], A = from >= 0 ? store[from] : B; fade = from < 0 ? 1 : Math.min(1, fade + dt / 0.45);
    if (!mixRT) { // same layout as the captures: a cube with one blur level per mip
      mixRT = pmrem._allocateTarget(); const G = pmrem._ggxMaterial; mixM = G.clone(); mixM.name = 'probeBlend'; mixM.uniforms = { a: { value: null }, b: { value: null }, k: { value: new THREE.Vector2() }, lod: { value: 0 } };
      mixM.fragmentShader = 'varying vec3 vWorldDirection; uniform samplerCube a, b; uniform vec2 k; uniform float lod; void main() { vec3 d = normalize(vWorldDirection); gl_FragColor = vec4(textureLod(a, d, lod).rgb * k.x + textureLod(b, d, lod).rgb * k.y, 1.0); }';
    }
    const u = mixM.uniforms, e = fade * fade * (3 - 2 * fade), p = mixPre = preNow(); u.a.value = A.rt.texture; u.b.value = B.rt.texture; u.k.value.set((1 - e) * p / A.cap.pre, e * p / B.cap.pre);
    const au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate; renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
    for (let l = 0; l < mixRT.texture.mipmaps.length; l++) { u.lod.value = l; pmrem._cubeMapGenerator.render(mixRT, l, mixM); }
    renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu;
  }
  function stepProbe() { // called once a frame, before the picture is drawn
    if (!wantProbe || (ctx.env.quality && ctx.env.quality !== 'high')) return;
    if (face < 0) {
      if (first++ < 3 || fade < 1) return; const c = live < 0 ? null : store[live].cap;
      if (!c || Math.hypot(state.x - c.x, state.z - c.z) > 45 || Math.abs(hourNow() - c.hour) > 0.5 || Math.abs(Math.log(preNow() / c.pre)) > 0.3) startProbe(); return;
    }
    if (tickP++ % 5) return; // one side of the reflection every third frame, so no frame has to carry much extra
    const rt = renderer.getRenderTarget(), cf = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel(), au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate;
    if (face < 6) { // bike and rider stay out of their own reflections; hide the meshes only, so the lights (and shader programs) stay put
      shown.length = 0; group.traverse((q) => { if ((q.isMesh || q.isSprite) && q.visible) { shown.push(q); q.visible = false; } }); for (const q of street.small || []) if (q.visible) { shown.push(q); q.visible = false; }
      const was = cap.pre; cap.pre = preNow(); if (Math.abs(was / cap.pre - 1) > 0.05) face = 0; // the clock jumped mid-capture: start the set again
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(cubeRT, face); renderer.render(scene, street.probeCam ? street.probeCam(FACE[face]) : FACE[face]);
      renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu; for (const q of shown) q.visible = true; face++;
    } else {
      const k = live === 0 ? 1 : 0, S = (store[k] ||= { rt: null, cap: null }); S.rt = pmrem.fromCubemap(cubeRT.texture, S.rt); S.cap = cap; from = live; live = k; fade = from < 0 ? 1 : 0; face = -1;
    }
    renderer.setRenderTarget(rt, cf, mip);
  }
  if (wantProbe) ctx.onUpdate((dt) => { stepProbe(); blend(dt); });
  let envNow = null;
  function syncEnv() { // everything on the bike is lit by the scene: its own probe, else the street's capture, else the sky
    const own = live >= 0 && mixRT ? store[live] : null, far = own ? null : (o.env && o.env()) || null, e = own ? mixRT.texture : far;
    if (e !== envNow) { const flip = !e !== !envNow; envNow = e; for (const m of mats) { m.envMap = e; if (flip) m.needsUpdate = true; } }
    const k = own ? preNow() / mixPre : far ? street?.mats?.carpaint?.envMapIntensity ?? 1 : 1; for (const m of mats) m.envMapIntensity = k;
  }
  function sync(dt) {
    syncEnv(); time += dt; const v = state.speed, av = Math.abs(v), n = ctx.env.night || 0; feel(dt);
    park += ((parked && av < 0.15 ? 1 : 0) - park) * (dt > 0 ? 1 - Math.exp(-dt * 5) : 1);
    const lean = state.lean - park * 0.125, steer = state.steer - park * 0.32;
    group.position.set(state.x, ground.y, state.z); group.rotation.set(ground.pitch, state.heading + (state.slip || 0), -lean); flat.rotation.z = lean;
    qS.setFromAxisAngle(Y, -steer); steerG.quaternion.copy(qRake).multiply(qS); Ub.uSteer.value = -steer;
    wheelF.rotation.x = (wheelF.rotation.x - v * dt / J.rF) % (Math.PI * 2); wheelR.rotation.x = (wheelR.rotation.x - v * dt / J.rR) % (Math.PI * 2);
    chainS += v * dt / J.rR * 0.0789; setChain();
    // squat, dive, road and engine life
    const pT = Math.max(-0.042, Math.min(0.036, phys.accel * 0.0040)); pitch += (pT - pitch) * (1 - Math.exp(-dt * 7));
    const rough = Math.min(1, av / 9), target = -Math.abs(pitch) * 0.2 + Math.sin(time * 12.7) * Math.sin(time * 7.1 + 1) * 0.0028 * rough - phys.hit * 0.012;
    bobV += ((target - bob) * 160 - bobV * 15) * dt; bob += bobV * dt;
    const shake = Math.sin(time * engine.rpm / 120 * Math.PI * 2) * 0.0006 * (1 - rough * 0.7) * (1 - park);
    sprung.position.set(shake * 0.6, bob + shake, 0); sprung.rotation.x = pitch;
    // front: legs, mudguard and wheel slide on the fork so the tyre stays on the road
    const dy = (bob - J.zF * pitch) / Math.cos(rake); Uf.uSlide.value.set(0, -dy, 0); wheelF.position.copy(wF0); wheelF.position.y -= dy;
    // rear: the arm aims at the axle, the shocks follow it
    ax2.set(0, J.rR - bob, J.zR).applyEuler(eul.set(-pitch, 0, 0)); const a = -(Math.atan2(ax2.y - sw.y, ax2.z - sw.z) - swing0); swing.rotation.x = a; ax3.copy(shockL).applyEuler(eul.set(a, 0, 0)).sub(shockL); Ub.uSlide.value.copy(ax3);
    // spokes melt into a disc
    const b = clamp((av - 3.2) / 5.5, 0, 1); mSpoke.opacity = 1 - b * 0.84; if (mSpoke.transparent !== b > 0) { mSpoke.transparent = b > 0; mSpoke.needsUpdate = true; } mBlur.opacity = b; for (const w of [wheelF, wheelR]) { w.userData.bl.visible = b > 0;  } Ut.uSpin.value = clamp((av - 4) / 9, 0, 0.8);
    // instruments and lamps
    kmh += (av * 3.6 - kmh) * (dt > 0 ? 1 - Math.exp(-dt * 9) : 1); needle.rotation.z = -((kmh + Math.sin(time * 31) * 0.25 * rough - 70) / 140) * Math.PI * 1.5;
    brake += (((phys.brk > 0.08 && av > 0.05) || (phys.brk > 0.4) ? 1 : 0) - brake) * (1 - Math.exp(-dt * 25)); uTail.value = n * 1.6 + brake * (5.5 - n * 1.2); uHead.value = n; mDial.emissiveIntensity = n * 0.55;
    gH.material.opacity = 0.6 * n; gH.visible = n > 0.02; gT.material.opacity = Math.min(1, 0.26 * n + brake * (0.12 + 0.3 * n)); gT.visible = gT.material.opacity > 0.02;
    // side stand: folded back along the frame while riding
    stand.quaternion.identity().slerp(qFold, 1 - park);
  }
  function update(dt, input, bounds) { if (lamp) { lamp.getWorldPosition(lp); lampAim.getWorldPosition(ld).sub(lp).normalize(); street.head(lp, ld, group.visible ? lampL.intensity / lampCd : 0); }
    dt = Math.min(dt || 0, 0.05); parked = !!(input && input.park);
    if (dt > 0) {
      const n = Math.max(dt > 0.021 ? 2 : 1, Math.ceil(Math.abs(state.speed) * dt / 0.28)); // short steps, so a fast bike never jumps through a wall
      for (let i = 0; i < n; i++) phys.step(dt / n, input || IDLE, bounds, ctx.colliders);
      if (state.speed > 0.4 && ground.slope) state.speed = Math.max(0.4, Math.min(TUNE.topSpeed * 1.06, state.speed - 9.81 * 0.55 * ground.slope * dt));
      engine.update(dt, state.speed, phys.thr, geared ? phys : null);
    }
    sync(dt);
  }
  function place(x, z, heading = 0) { state.x = x; state.z = z; state.heading = heading; state.speed = 0; state.lean = 0; state.steer = 0; phys.accel = 0; phys.reversing = false; phys.revT = 0; phys.reset?.(); sync(0); }
  sync(0);
  return {
    group, state, update, place,
    anchors: { seat: V(0, 0.785, 0.38), gripL: V(-0.32, 1.02, -0.258), gripR: V(0.32, 1.02, -0.258), pegL: V(-0.24, 0.31, 0.075), pegR: V(0.24, 0.31, 0.075), gloves: V(0, 0.8425, 0.60) },
    sound: { start: () => engine.start(), stop: () => engine.stop(), mute: (v) => engine.mute(v), stand: () => engine.stand() },
    tune: TUNE, physics: phys, engine, materials: mats, tris: J.tris, probe: () => ({ face, live, cap: live >= 0 ? store[live].cap : null }), setPark: (k) => { parked = k > 0.5; park = k; },
  };
}
