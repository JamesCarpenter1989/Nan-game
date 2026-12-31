// The camera: HDR scene -> contact shading -> air (haze, mist with real light shafts, halos round lamps) -> glow -> exposure, film curve, grade.
import * as THREE from 'three';
const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const DEPTH = /* glsl */`
#include <packing>
uniform sampler2D tDepth; uniform vec4 uProj; varying vec2 vUv;
float vz(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uProj.z, uProj.w); }`;
const AO = DEPTH + /* glsl */`
uniform vec2 uTexel; uniform float uPx;
vec3 vp(vec2 uv) { float z = vz(uv); return vec3((uv * 2.0 - 1.0) * uProj.xy * z, -z); }
void main() {
  float z = vz(vUv); if (z > 90.0) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; } vec3 p = vp(vUv);
  vec3 a1 = vp(vUv + vec2(uTexel.x, 0.0)) - p, a0 = p - vp(vUv - vec2(uTexel.x, 0.0)), b1 = vp(vUv + vec2(0.0, uTexel.y)) - p, b0 = p - vp(vUv - vec2(0.0, uTexel.y));
  vec3 n = normalize(cross(abs(a1.z) < abs(a0.z) ? a1 : a0, abs(b1.z) < abs(b0.z) ? b1 : b0));
  float rp = clamp(0.9 * uPx / z, 2.5, 48.0), rw = rp * z / uPx, phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, o = 0.0;
  for (int i = 0; i < 12; i++) { float f = float(i), r = sqrt((f + 0.5) / 12.0) * rp, a = phi + f * 2.3999632; vec3 v = vp(vUv + vec2(cos(a), sin(a)) * r * uTexel) - p; float d2 = dot(v, v); o += max(0.0, dot(n, v) * inversesqrt(d2 + 1e-5) - 0.13) * max(0.0, 1.0 - d2 / (rw * rw * 1.6)); }
  gl_FragColor = vec4(mix(clamp(1.0 - o * 0.24, 0.0, 1.0), 1.0, smoothstep(45.0, 90.0, z)), 0.0, 0.0, 1.0); }`;
const NL = 10;
const AIR = /* glsl */`
precision highp sampler2DShadow; precision highp sampler3D;` + DEPTH + /* glsl */`
uniform mat4 uInv, uSM[3]; uniform vec4 uSC[3]; uniform sampler2DShadow tShadow; uniform sampler3D tN3; uniform vec3 uCam, uFwd, uKey, uKeyC, uAmb, uHor[8], uLP[${NL}], uLC[${NL}]; uniform float uMist, uHaze, uTime, uShOn, uG;
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (12.56637 * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
float sh(vec3 p, float vd) { if (uShOn < 0.5) return 1.0; int i = vd < uSC[0].y ? 0 : 1; if (vd > uSC[1].y) return 1.0; vec4 q = uSM[i] * vec4(p, 1.0); float t0 = uSC[i].w / 4.0; if (q.x < t0 || q.y < 0.0 || q.x > t0 + 0.25 || q.y > 1.0 || q.z > 1.0) return 1.0; float s = texture(tShadow, vec3(q.xy, q.z)); if (i == 0) { q = uSM[2] * vec4(p, 1.0); vec4 b = uSC[2]; if (q.x > b.x && q.y > b.y && q.x < b.z && q.y < b.w && q.z <= 1.0) s *= texture(tShadow, vec3(q.xy, q.z)); } return s; }
float mden(vec3 p) { float n = texture(tN3, vec3(p.x + uTime * 0.35, p.y * 2.6, p.z + uTime * 0.12) / 74.0).r, m = texture(tN3, vec3(p.x + uTime * 0.6, p.y * 3.0, p.z) / 23.0).r; float w = clamp(0.35 + 1.25 * n * n + 0.4 * (m - 0.5), 0.0, 2.0); return w * (exp(-max(p.y, 0.0) / 3.2) * 0.75 + exp(-max(p.y, 0.0) / 14.0) * 0.42); }
void main() {
  vec4 w4 = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize(w4.xyz / w4.w - uCam); float raw = texture2D(tDepth, vUv).x, cs = dot(rd, uFwd), z = vz(vUv), t = z / cs; bool sky = raw > 0.9999995; /* on foot the near plane is so close that the far mountains come to 0.99999 */ if (sky) t = 1500.0;
  float c = dot(rd, uKey); vec3 I = vec3(0.0); float T = 1.0;
  if (uMist > 0.004) { // morning mist: march through it so trees, roofs and posts throw shafts
    float ph = mix(hg(c, 0.76), hg(c, 0.12), 0.42), sg = 0.0165 * uMist, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), tm = min(t, 420.0), t0 = 0.0; const int N = 18;
    for (int i = 0; i < N; i++) { float f1 = (float(i) + 1.0) / float(N), t1 = tm * f1 * f1 * mix(0.12, 1.0, f1), dt = t1 - t0, tt = t0 + dt * j; vec3 p = uCam + rd * tt; float d = sg * mden(p); float a = 1.0 - exp(-d * dt); float s = tt * cs < 110.0 ? sh(p, tt * cs) : 0.8; I += T * a * (uAmb * (0.75 + 0.25 * exp(-max(p.y, 0.0) / 9.0)) + uKeyC * ph * s * exp(-max(uMist * 0.35, 0.0))); T *= 1.0 - a; t0 = t1; } }
  // clean-air haze, thicker near the ground, taking the colour of the sky low down in that direction
  if (!sky) { float hz = uHaze * (1.0 + 0.6 * exp(-max(uCam.y, 0.0) / 60.0)); vec3 tr = exp(-vec3(0.80, 1.0, 1.26) * hz * t); float a = fract(atan(rd.z, rd.x) / 6.2831853) * 8.0; int i0 = int(a) % 8, i1 = (i0 + 1) % 8; vec3 L = mix(uHor[i0], uHor[i1], fract(a)); L += uKeyC * hg(c, 0.76) * 0.10; I += T * (vec3(1.0) - tr) * L; T *= dot(tr, vec3(0.3, 0.5, 0.2)); }
  // light scattered on its way from each lamp to the eye (closed form)
  if (uG > 0.0) for (int i = 0; i < ${NL}; i++) { vec3 q = uCam - uLP[i]; float b = dot(rd, q), cc = max(dot(q, q) - b * b, 0.004), s = inversesqrt(cc), tt = min(t, 120.0); float k = s * (atan((tt + b) * s) - atan(b * s)); I += T * uLC[i] * k * uG; }
  gl_FragColor = vec4(I, T); }`;
const UNSQ = /* glsl */`vec3 unsq(vec3 c) { float m = max(c.r, max(c.g, c.b)); return m < 0.97 ? c / (1.0 - m) : c / m * (32.33 + (m - 0.97) * 700.0); } // back to real light (world.js squeezes it while drawing)
`;
const PRE = /* glsl */`uniform sampler2D tSrc; uniform vec2 uTexel; uniform vec2 uThr; varying vec2 vUv;
${UNSQ}vec3 pick(vec2 uv) { vec3 c = texture2D(tSrc, uv).rgb; c = min(unsq(c) * uThr.y, vec3(28.0)); float b = max(c.r, max(c.g, c.b)), k = uThr.x * 0.6, s = clamp(b - uThr.x + k, 0.0, 2.0 * k); s = s * s / (4.0 * k + 1e-4); return c * max(s, b - uThr.x) / max(b, 1e-4); }
void main() { vec3 a = pick(vUv + uTexel * vec2(-0.5)), b = pick(vUv + uTexel * vec2(0.5, -0.5)), c = pick(vUv + uTexel * vec2(-0.5, 0.5)), d = pick(vUv + uTexel * vec2(0.5)); vec4 w = 1.0 / (1.0 + vec4(max(a.r, max(a.g, a.b)), max(b.r, max(b.g, b.b)), max(c.r, max(c.g, c.b)), max(d.r, max(d.g, d.b)))); gl_FragColor = vec4((a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.0)), 1.0); }`;
const DOWN = /* glsl */`uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main() { vec3 c = texture2D(tSrc, vUv).rgb * 4.0; c += texture2D(tSrc, vUv - uTexel).rgb + texture2D(tSrc, vUv + uTexel).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb; gl_FragColor = vec4(c * 0.125, 1.0); }`;
const UP = /* glsl */`uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uK; varying vec2 vUv;
void main() { vec3 c = vec3(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(tSrc, vUv + vec2(x, y) * uTexel).rgb * float((2 - abs(x)) * (2 - abs(y))); gl_FragColor = vec4(c * (uK / 16.0), 1.0); }`;
const FINAL = DEPTH + /* glsl */`
#include <tonemapping_pars_fragment>
${UNSQ}uniform sampler2D tScene, tAO, tAir, tBloom; uniform vec2 uHT; uniform vec4 uFx; uniform vec4 uGrade; uniform vec3 uWB, uShad;
void main() {
  vec3 c = texture2D(tScene, vUv).rgb; c = unsq(c); float z0 = vz(vUv), ws = 0.0, ao = 0.0; vec4 air = vec4(0.0);
  for (int i = 0; i < 4; i++) { vec2 o = (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * uHT; float w = 1.0 / (0.02 + abs(vz(vUv + o) - z0) / (0.03 * z0 + 0.02)); ao += texture2D(tAO, vUv + o).r * w; air += texture2D(tAir, vUv + o) * w; ws += w; }
  ao /= ws; air /= ws; c *= mix(vec3(1.0), pow(vec3(ao), vec3(1.0, 1.08, 1.14)), uFx.x); c = c * air.a + air.rgb;
  c += texture2D(tBloom, vUv).rgb * uFx.y; c *= uWB;
  { float y = max(dot(c, vec3(0.2627, 0.678, 0.0593)), 1e-5), k = 0.20 * pow(y / 0.20, uGrade.w) / y; c = mix(c * k, 0.20 * pow(max(c, 1e-5) / 0.20, vec3(uGrade.w)), 0.4); } // daylight contrast, in light rather than in picture values: deep shade, bright sun
  c = sRGBTransferOETF(vec4(AgXToneMapping(c), 1.0)).rgb; float l = dot(c, vec3(0.2627, 0.678, 0.0593)); c = mix(c, c * c * (3.0 - 2.0 * c), uGrade.x); l = dot(c, vec3(0.2627, 0.678, 0.0593)); c = max(mix(vec3(l), c, uGrade.y), 0.0);
  c += uGrade.z * vec3(0.028, 0.008, -0.030) * smoothstep(0.35, 1.0, l) + uShad * (1.0 - smoothstep(0.0, 0.42, l)) * smoothstep(0.0, 0.06, l);
  vec2 q = (vUv - vec2(0.5, 0.46)) * vec2(min(uFx.w, 1.9) / 1.9 * 1.25 + 0.2, 1.25); c *= 1.0 - uFx.z * smoothstep(0.40, 1.08, length(q));
  gl_FragColor = vec4(c, 1.0); }`;

// Last look at the finished picture: finds the steps left along edges and blends across them (after T. Lottes' FXAA). Grain goes on afterwards.
const EDGE = /* glsl */`uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
float lu(vec2 uv) { return dot(textureLod(tSrc, uv, 0.0).rgb, vec3(0.30, 0.59, 0.11)); }
void main() {
  vec2 t = uTexel; vec3 c = textureLod(tSrc, vUv, 0.0).rgb; float m = dot(c, vec3(0.30, 0.59, 0.11)), n = lu(vUv + vec2(0.0, t.y)), s = lu(vUv - vec2(0.0, t.y)), e = lu(vUv + vec2(t.x, 0.0)), w = lu(vUv - vec2(t.x, 0.0)), hi = max(m, max(max(n, s), max(e, w))), lo = min(m, min(min(n, s), min(e, w))), rg = hi - lo;
  if (rg > max(0.028, hi * 0.10)) {
    float ne = lu(vUv + t), nw = lu(vUv + vec2(-t.x, t.y)), se = lu(vUv + vec2(t.x, -t.y)), sw = lu(vUv - t);
    float av = (2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0, sb = clamp(abs(av - m) / rg, 0.0, 1.0); sb = sb * sb * (3.0 - 2.0 * sb); sb = sb * sb * 0.62;
    bool h = abs(nw + sw - 2.0 * w) + 2.0 * abs(n + s - 2.0 * m) + abs(ne + se - 2.0 * e) < abs(nw + ne - 2.0 * n) + 2.0 * abs(w + e - 2.0 * m) + abs(sw + se - 2.0 * s) ? false : true; // h: the edge runs sideways
    float a = h ? s : w, b = h ? n : e, ga = abs(a - m), gb = abs(b - m), st = h ? t.y : t.x, g = max(ga, gb) * 0.25, lm; if (ga >= gb) { st = -st; lm = (a + m) * 0.5; } else lm = (b + m) * 0.5;
    vec2 p = vUv; if (h) p.y += st * 0.5; else p.x += st * 0.5; vec2 d = h ? vec2(t.x, 0.0) : vec2(0.0, t.y), p1 = p, p2 = p; float l1 = 0.0, l2 = 0.0; bool d1 = false, d2 = false;
    for (int i = 0; i < 10; i++) { float k = i < 4 ? 1.0 : i < 7 ? 2.0 : 4.0; if (!d1) { p1 -= d * k; l1 = lu(p1) - lm; d1 = abs(l1) >= g; } if (!d2) { p2 += d * k; l2 = lu(p2) - lm; d2 = abs(l2) >= g; } if (d1 && d2) break; }
    float q1 = h ? vUv.x - p1.x : vUv.y - p1.y, q2 = h ? p2.x - vUv.x : p2.y - vUv.y; bool f = q1 < q2; float o = (((f ? l1 : l2) < 0.0) != (m - lm < 0.0)) ? 0.5 - min(q1, q2) / (q1 + q2) : 0.0; o = max(o, sb);
    vec2 u = vUv; if (h) u.y += o * st; else u.x += o * st; c = textureLod(tSrc, u, 0.0).rgb; }
  gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0, 1.0); }`;

export function createPipeline(renderer, noise3) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri, null); quad.frustumCulled = false; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mk = (f, u, x = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, ...x }), v2 = () => new THREE.Vector2(), v3 = () => new THREE.Vector3(), v4 = () => new THREE.Vector4();
  const mAO = mk(AO, { tDepth: null, uTexel: v2(), uProj: v4(), uPx: 1 }), mPre = mk(PRE, { tSrc: null, uTexel: v2(), uThr: v2() }), mDown = mk(DOWN, { tSrc: null, uTexel: v2() }), mUp = mk(UP, { tSrc: null, uTexel: v2(), uK: 1 }, { blending: THREE.AdditiveBlending, transparent: true });
  const mAir = mk(AIR, { tDepth: null, uProj: v4(), uInv: new THREE.Matrix4(), uSM: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()], uSC: [v4(), v4(), v4()], tShadow: null, tN3: noise3, uCam: v3(), uFwd: v3(), uKey: v3(), uKeyC: v3(), uAmb: v3(), uHor: Array.from({ length: 8 }, v3), uLP: Array.from({ length: NL }, v3), uLC: Array.from({ length: NL }, v3), uMist: 0, uHaze: 0.0004, uTime: 0, uShOn: 0, uG: 0 });
  const mFin = mk(FINAL, { tScene: null, tDepth: null, tAO: null, tAir: null, tBloom: null, uHT: v2(), uProj: v4(), uFx: v4(), uGrade: v4(), uWB: new THREE.Vector3(1, 1, 1), uShad: v3() }, {});
  const mEdge = mk(EDGE, { tSrc: null, uTexel: v2() });
  let R = null, W = 0, H = 0; const size = v2(), LV = 6, dummy = new THREE.DepthTexture(1, 1); dummy.compareFunction = THREE.LessEqualCompare; dummy.type = THREE.UnsignedIntType; dummy.minFilter = dummy.magFilter = THREE.LinearFilter; dummy.needsUpdate = true;
  // one set of buffers for each picture size, kept once made: changing size costs nothing, so it can be done while riding
  const sets = new Map(); let fullW = 0, fullH = 0; function dispose() { for (const R of sets.values()) { R.s.depthTexture.dispose(); R.s.dispose(); R.ao.dispose(); R.air.dispose(); R.o.dispose(); R.b.forEach((x) => x.dispose()); } sets.clear(); R = null; }
  function resize(w, h) { W = w; H = h; const key = w + 'x' + h; R = sets.get(key); if (R) return; const depth = new THREE.DepthTexture(w, h); depth.type = THREE.UnsignedIntType; depth.minFilter = depth.magFilter = THREE.NearestFilter; const F = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1);
    R = { s: new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: api.samples, depthTexture: depth }), ao: new THREE.WebGLRenderTarget(hw, hh, { depthBuffer: false }), air: new THREE.WebGLRenderTarget(hw, hh, F), o: new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), b: [] }; for (let i = 0, a = hw, b = hh; i < LV; i++, a = Math.max(2, a >> 1), b = Math.max(2, b >> 1)) R.b.push(new THREE.WebGLRenderTarget(a, b, F)); sets.set(key, R); }
  const pass = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(quad, cam); }, set = (m, o) => { for (const k in o) m.uniforms[k].value = o[k]; };
  function render(scene, camera, L) {
    renderer.getDrawingBufferSize(size); if (size.x !== fullW || size.y !== fullH) { dispose(); fullW = size.x; fullH = size.y; } if (api.k < 0.995) size.set(Math.round(size.x * api.k / 2) * 2, Math.round(size.y * api.k / 2) * 2); if (size.x !== W || size.y !== H || !R) resize(size.x, size.y); const ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(R.s); L.main?.(true); renderer.render(scene, camera); L.main?.(false);
    const pm = camera.projectionMatrix.elements, pr = [1 / pm[0], 1 / pm[5], camera.near, camera.far]; for (const m of [mAO, mAir, mFin]) { m.uniforms.tDepth.value = R.s.depthTexture; m.uniforms.uProj.value.set(...pr); }
    mAO.uniforms.uTexel.value.set(1 / R.ao.width, 1 / R.ao.height); mAO.uniforms.uPx.value = pm[5] * 0.5 * R.ao.height; pass(mAO, R.ao);
    const a = mAir.uniforms, sh = L.shadow, dt = sh && sh.map && sh.map.depthTexture; a.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); a.uCam.value.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(a.uFwd.value); a.uShOn.value = dt ? 1 : 0; a.tShadow.value = dt || dummy; if (dt) for (let i = 0; i < 3; i++) { a.uSM.value[i].copy(sh.getMatrix(i)); a.uSC.value[i].copy(sh._cascadeData[i]); }
    a.uKey.value.copy(L.key); a.uKeyC.value.copy(L.keyC); a.uAmb.value.copy(L.amb); for (let i = 0; i < 8; i++) a.uHor.value[i].copy(L.hor[i]); a.uMist.value = L.mist; a.uHaze.value = L.haze; a.uTime.value = L.time; a.uG.value = L.halo; for (let i = 0; i < NL; i++) { a.uLP.value[i].copy(L.lp[i]); a.uLC.value[i].copy(L.lc[i]); } pass(mAir, R.air);
    mPre.uniforms.tSrc.value = R.s.texture; mPre.uniforms.uTexel.value.set(1 / W, 1 / H); mPre.uniforms.uThr.value.set(L.threshold, renderer.toneMappingExposure); pass(mPre, R.b[0]);
    for (let i = 1; i < LV; i++) { mDown.uniforms.tSrc.value = R.b[i - 1].texture; mDown.uniforms.uTexel.value.set(1 / R.b[i - 1].width, 1 / R.b[i - 1].height); pass(mDown, R.b[i]); }
    renderer.autoClear = false; for (let i = LV - 1; i > 0; i--) { mUp.uniforms.tSrc.value = R.b[i].texture; mUp.uniforms.uTexel.value.set(1 / R.b[i].width, 1 / R.b[i].height); mUp.uniforms.uK.value = i === LV - 1 ? 1.2 : 1; pass(mUp, R.b[i - 1]); } renderer.autoClear = true;
    set(mFin, { tScene: R.s.texture, tAO: R.ao.texture, tAir: R.air.texture, tBloom: R.b[0].texture }); const f = mFin.uniforms; f.uHT.value.set(1 / R.ao.width, 1 / R.ao.height); f.uFx.value.set(L.ao, L.bloom / LV / renderer.toneMappingExposure, L.vignette, W / H); f.uGrade.value.set(L.contrast, L.saturation, L.warmth, L.punch); f.uWB.value.copy(L.wb); f.uShad.value.copy(L.shad); pass(mFin, R.o); set(mEdge, { tSrc: R.o.texture }); mEdge.uniforms.uTexel.value.set(1 / W, 1 / H); pass(mEdge, null); renderer.autoClear = ac;
  }
  const api = { render, dispose, NL, samples: 4, k: 1 }; return api;
}
