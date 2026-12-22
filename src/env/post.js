// Nan — lean post pipeline for the 'high' quality setting (no EffectComposer):
//   scene -> HDR MSAA target (+depth)  ->  half-res depth-only AO  ->  half-res threshold + 5-level bloom
//   -> one composite pass: AO, bloom, ACES, colour grade, vignette, dither.
// MSAA is kept on the scene target, so no FXAA is needed.
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const AO_FRAG = /* glsl */`
#include <packing>
uniform sampler2D tDepth;
uniform vec2 uTexel;      // 1 / AO target size
uniform vec4 uProj;       // 1/P00, 1/P11, near, far
uniform vec3 uAO;         // radius (m), bias, intensity
uniform float uPxScale;   // P11 * 0.5 * AO height
varying vec2 vUv;
float viewZ(vec2 uv) { return perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uProj.z, uProj.w); }
vec3 viewPos(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2.0 - 1.0) * uProj.xy * -z, z); }
void main() {
  float d = texture2D(tDepth, vUv).x;
  if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 p = viewPos(vUv);
  float dist = -p.z;
  if (dist > 95.0) { gl_FragColor = vec4(1.0); return; }
  // normal from depth: pick the smaller of the two finite differences on each axis (clean at edges)
  vec3 px1 = viewPos(vUv + vec2(uTexel.x, 0.0)) - p, px0 = p - viewPos(vUv - vec2(uTexel.x, 0.0));
  vec3 py1 = viewPos(vUv + vec2(0.0, uTexel.y)) - p, py0 = p - viewPos(vUv - vec2(0.0, uTexel.y));
  vec3 dx = abs(px1.z) < abs(px0.z) ? px1 : px0, dy = abs(py1.z) < abs(py0.z) ? py1 : py0;
  vec3 n = normalize(cross(dx, dy));
  float rpx = clamp(uAO.x * uPxScale / dist, 2.5, 56.0);
  float rw = rpx * dist / uPxScale; // world radius actually used
  float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float occ = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / 8.0) * rpx, a = phi + fi * 2.3999632;
    vec3 v = viewPos(vUv + vec2(cos(a), sin(a)) * r * uTexel) - p;
    float d2 = dot(v, v);
    float w = max(0.0, 1.0 - d2 / (rw * rw * 1.6));
    occ += max(0.0, dot(n, v) * inversesqrt(d2 + 1e-5) - uAO.y) * w; // horizon-angle term with a grazing bias
  }
  float ao = clamp(1.0 - occ * uAO.z / 8.0, 0.0, 1.0);
  ao = mix(ao, 1.0, smoothstep(45.0, 95.0, dist));
  gl_FragColor = vec4(ao, ao, ao, 1.0);
}`;

const PRE_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel; uniform vec3 uThr; // threshold, knee, exposure
varying vec2 vUv;
vec3 pick(vec2 uv) {
  vec3 c = min(texture2D(tSrc, uv).rgb * uThr.z, vec3(24.0));
  float br = max(c.r, max(c.g, c.b));
  float s = clamp(br - uThr.x + uThr.y, 0.0, 2.0 * uThr.y); s = s * s / (4.0 * uThr.y + 1e-4);
  return c * max(s, br - uThr.x) / max(br, 1e-4);
}
void main() {
  vec3 c = pick(vUv + uTexel * vec2(-0.5, -0.5)) + pick(vUv + uTexel * vec2(0.5, -0.5)) + pick(vUv + uTexel * vec2(-0.5, 0.5)) + pick(vUv + uTexel * vec2(0.5, 0.5));
  gl_FragColor = vec4(c * 0.25, 1.0);
}`;

const DOWN_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c * 0.125, 1.0);
}`;

const UP_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uK;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, 0.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 0.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(0.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.0, 1.0)).rgb;
  c = c * 2.0 + texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb
            + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c = c + texture2D(tSrc, vUv).rgb * 4.0;
  gl_FragColor = vec4(c * (uK / 16.0), 1.0);
}`;

const FINAL_FRAG = /* glsl */`
#include <packing>
uniform sampler2D tScene, tDepth, tAO, tBloom;
uniform vec2 uAOTexel;
uniform vec4 uProj;     // -, -, near, far
uniform vec4 uFx;       // ao strength, bloom strength, vignette, aspect
uniform vec4 uGrade;    // contrast, saturation, warmth, lift
varying vec2 vUv;
float lz(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uProj.z, uProj.w); }
void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  // depth-aware 4-tap upsample/blur of the half-res AO
  if (uFx.x > 0.0) {
    float z0 = lz(vUv), ws = 0.0, ao = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 o = (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * uAOTexel * 1.0;
      float w = 1.0 / (0.02 + abs(lz(vUv + o) - z0) / (0.03 * z0 + 0.02));
      ao += texture2D(tAO, vUv + o).r * w; ws += w;
    }
    ao /= ws;
    c *= mix(vec3(1.0), pow(vec3(ao), vec3(1.0, 1.1, 1.18)), uFx.x); // slightly warm occlusion
    if (uGrade.w > 0.5) c = vec3(ao) * 0.6;
  }
  #ifdef TONE_MAPPING
    c += texture2D(tBloom, vUv).rgb * uFx.y / max(toneMappingExposure, 1e-3);
    c = toneMapping(c);
  #endif
  c = linearToOutputTexel(vec4(c, 1.0)).rgb;
  // grade (display space): gentle S-curve, saturation, warm highlights / cooler shadows
  float l = dot(c, vec3(0.2627, 0.678, 0.0593));
  vec3 s = c * c * (3.0 - 2.0 * c);
  c = mix(c, s, uGrade.x);
  l = dot(c, vec3(0.2627, 0.678, 0.0593));
  c = mix(vec3(l), c, uGrade.y);
  c += uGrade.z * (vec3(0.035, 0.008, -0.04) * smoothstep(0.35, 1.0, l) + vec3(-0.014, 0.0, 0.02) * (1.0 - smoothstep(0.0, 0.4, l)));
  vec2 q = (vUv - vec2(0.5, 0.46)) * vec2(min(uFx.w, 1.9) / 1.9 * 1.25 + 0.2, 1.25);
  c *= 1.0 - uFx.z * smoothstep(0.38, 1.05, length(q));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

export function createPost(renderer) {
  const gl = renderer.getContext();
  const supported = renderer.capabilities.isWebGL2 !== false && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri, null); quad.frustumCulled = false;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mk = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const V2 = () => ({ value: new THREE.Vector2() });

  const mAO = mk(AO_FRAG, { tDepth: { value: null }, uTexel: V2(), uProj: { value: new THREE.Vector4() }, uAO: { value: new THREE.Vector3(1.4, 0.13, 3.0) }, uPxScale: { value: 1 } });
  const mPre = mk(PRE_FRAG, { tSrc: { value: null }, uTexel: V2(), uThr: { value: new THREE.Vector3(1.2, 0.4, 1) } });
  const mDown = mk(DOWN_FRAG, { tSrc: { value: null }, uTexel: V2() });
  const mUp = mk(UP_FRAG, { tSrc: { value: null }, uTexel: V2(), uK: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
  const mFinal = mk(FINAL_FRAG, {
    tScene: { value: null }, tDepth: { value: null }, tAO: { value: null }, tBloom: { value: null },
    uAOTexel: V2(), uProj: { value: new THREE.Vector4() }, uFx: { value: new THREE.Vector4(0.8, 0.3, 0.3, 1.6) },
    uGrade: { value: new THREE.Vector4(0.3, 1.12, 1, 0) },
  }, { toneMapped: true });

  let rtScene = null, rtAO = null, bloom = [], W = 0, H = 0;
  const size = new THREE.Vector2();
  const LEVELS = 5;
  function resize(w, h) {
    W = w; H = h;
    dispose();
    const depth = new THREE.DepthTexture(w, h); depth.type = THREE.UnsignedIntType; depth.minFilter = depth.magFilter = THREE.NearestFilter;
    rtScene = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1);
    rtAO = new THREE.WebGLRenderTarget(hw, hh, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    bloom = [];
    for (let i = 0, bw = hw, bh = hh; i < LEVELS; i++, bw = Math.max(2, bw >> 1), bh = Math.max(2, bh >> 1)) {
      bloom.push(new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    }
  }
  function dispose() {
    if (rtScene) { rtScene.depthTexture.dispose(); rtScene.dispose(); rtAO.dispose(); bloom.forEach((b) => b.dispose()); }
    rtScene = null;
  }
  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quad, cam); }

  // P: { ao, bloom, threshold, vignette, contrast, saturation, warmth }
  function render(scene, camera, P) {
    renderer.getDrawingBufferSize(size);
    if (size.x !== W || size.y !== H || !rtScene) resize(size.x, size.y);
    const autoClear = renderer.autoClear;
    renderer.setRenderTarget(rtScene); renderer.autoClear = true;
    renderer.render(scene, camera);

    const pm = camera.projectionMatrix.elements;
    // AO (half res)
    if (P.ao > 0.01) {
      const u = mAO.uniforms; u.tDepth.value = rtScene.depthTexture; u.uTexel.value.set(1 / rtAO.width, 1 / rtAO.height);
      u.uProj.value.set(1 / pm[0], 1 / pm[5], camera.near, camera.far); u.uPxScale.value = pm[5] * 0.5 * rtAO.height;
      pass(mAO, rtAO);
    }
    // bloom
    const bOn = P.bloom > 0.005;
    if (bOn) {
      mPre.uniforms.tSrc.value = rtScene.texture; mPre.uniforms.uTexel.value.set(1 / W, 1 / H);
      mPre.uniforms.uThr.value.set(P.threshold, P.threshold * 0.5, renderer.toneMappingExposure);
      pass(mPre, bloom[0]);
      for (let i = 1; i < LEVELS; i++) {
        mDown.uniforms.tSrc.value = bloom[i - 1].texture; mDown.uniforms.uTexel.value.set(1 / bloom[i - 1].width, 1 / bloom[i - 1].height);
        pass(mDown, bloom[i]);
      }
      renderer.autoClear = false;
      for (let i = LEVELS - 1; i > 0; i--) {
        mUp.uniforms.tSrc.value = bloom[i].texture; mUp.uniforms.uTexel.value.set(1 / bloom[i].width, 1 / bloom[i].height);
        mUp.uniforms.uK.value = i === LEVELS - 1 ? 1.15 : 1.0;
        pass(mUp, bloom[i - 1]);
      }
      renderer.autoClear = true;
    }
    const u = mFinal.uniforms;
    u.tScene.value = rtScene.texture; u.tDepth.value = rtScene.depthTexture; u.tAO.value = rtAO.texture; u.tBloom.value = bloom[0].texture;
    u.uAOTexel.value.set(1 / rtAO.width, 1 / rtAO.height); u.uProj.value.set(0, 0, camera.near, camera.far);
    u.uFx.value.set(P.ao > 0.01 ? P.ao : 0, bOn ? P.bloom / LEVELS : 0, P.vignette, W / H);
    u.uGrade.value.set(P.contrast, P.saturation, P.warmth, P.debugAO ? 1 : 0);
    pass(mFinal, null);
    renderer.autoClear = autoClear;
  }
  return { supported, render, dispose };
}
