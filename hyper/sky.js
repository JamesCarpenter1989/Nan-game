// Sky and light for the hour: a precomputed physical atmosphere (sky.bin), ray-marched clouds painted into a panorama a slice at a time,
// and from the same data the colour and strength of the sun, moon, sky fill and exposure. Everything is "pre-exposed": the values handed
// out already include the eye's slow adaptation, so the renderer's own exposure stays near 1.
import * as THREE from 'three';
import { midday, lowerSun } from '../src/env/midday.js';
const V3 = THREE.Vector3, C3 = THREE.Color, clamp = THREE.MathUtils.clamp, PI = Math.PI;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lum = (c) => c[0] * 0.25 + c[1] * 0.6 + c[2] * 0.15;
const SUNI = 7.4, MOONI = 0.145, EXB = 1.12;   // sun above the air; a bright moon as the night-adapted eye would meet it
const EXMAX = 7.0;

const PANO_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const PANO_FRAG = /* glsl */`
precision highp sampler3D;
varying vec2 vUv;
uniform sampler3D tLut, tN3; uniform float uS, uM, uSunI, uMoonI, uCov, uOv, uAc, uCi, uT, uGlow, uCloudAmb, uSoftC; uniform vec3 uSunD, uMoonD, uC1, uC2, uAmbZ, uOvL, uKeyD, uMist;
const float PI_ = 3.14159265;
vec3 atm(vec3 d, vec3 s, float sl) { float el = max(asin(clamp(d.y, -1.0, 1.0)), 0.0); float v = sqrt(el / (0.5 * PI_)); float ra = acos(clamp(dot(normalize(d.xz + 1e-5), normalize(s.xz)), -1.0, 1.0)) / PI_;
  return texture(tLut, vec3((ra * 32.0 + 0.5) / 33.0, (v * 47.0 + 0.5) / 48.0, sl)).rgb; }
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (4.0 * PI_ * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
uniform float uN; // steps through the cloud: few while the clock is being dragged, many for the finished sky
// cubic B-spline over the noise grid (8 fetches): round billows, where plain filtering shows the grid as square steps
vec2 sm3(vec3 p) { p = p * 96.0 - 0.5; vec3 i = floor(p), f = p - i, g = 1.0 - f, w0 = g * g * g / 6.0, w1 = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), w2 = 2.0 / 3.0 - 0.5 * g * g * (2.0 - g), w3 = f * f * f / 6.0, s0 = w0 + w1, s1 = w2 + w3, a = (i - 0.5 + w1 / s0) / 96.0, b = (i + 1.5 + w3 / s1) / 96.0;
  vec2 x0 = mix(mix(texture(tN3, vec3(b.x, a.y, a.z)).rg, texture(tN3, a).rg, s0.x), mix(texture(tN3, vec3(b.x, b.y, a.z)).rg, texture(tN3, vec3(a.x, b.y, a.z)).rg, s0.x), 1.0 - s0.y);
  vec2 x1 = mix(mix(texture(tN3, vec3(b.x, a.y, b.z)).rg, texture(tN3, vec3(a.x, a.y, b.z)).rg, s0.x), mix(texture(tN3, b).rg, texture(tN3, vec3(a.x, b.y, b.z)).rg, s0.x), 1.0 - s0.y); return (mix(x1, x0, s0.z) - 0.47) * 1.28 + 0.47; }
vec2 det(vec3 p) { return uN < 40.0 ? (texture(tN3, p).rg - 0.47) * 1.28 + 0.47 : sm3(p); }
const float B0 = 1.15, B1 = 2.75;
float dens(vec3 p, bool fine) { float h = (p.y - B0) / (B1 - B0); if (h < 0.0 || h > 1.0) return 0.0;
  vec3 q = vec3(p.x, p.y * 1.1, p.z) / 11.0 + vec3(uT * 0.00036, 0.0, uT * 0.00016); float big = texture(tN3, vec3(p.x, 0.0, p.z) / 53.0 + 0.37).r;
  float cov = uCov * mix(0.35, 1.65, big); float n = fine ? sm3(q).r : det(q).r; float b = clamp((n - (1.0 - cov)) / max(cov, 0.05), 0.0, 1.0);
  b *= smoothstep(0.0, 0.10, h) * smoothstep(1.0, 0.30 + 0.4 * b, h); if (b <= 0.0) return 0.0;
  if (fine) { float e = det(p / 2.6 + vec3(0.0, uT * 0.0005, 0.0)).g * 0.40 + det(p / 0.95 + 0.3).g * 0.32 + det(p.zxy / 0.36 + 0.7).g * 0.18 + det(p.yzx / 0.15 + 0.2).g * 0.10; e = clamp((e - 0.5) * 1.35 + 0.52, 0.0, 1.0); b = clamp(b - (1.0 - b * 0.85) * e * mix(0.92, 1.05, uSoftC), 0.0, 1.0); b *= b * (3.0 - 2.0 * b) * 0.5 + 0.5; } return b; }
void main() {
  float el = vUv.y * vUv.y * 0.5 * PI_, az = vUv.x * 2.0 * PI_; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el));
  vec3 col = atm(d, uSunD, uS) * uSunI + atm(d, uMoonD, uM) * uMoonI * vec3(0.50, 0.77, 1.55); float A = 1.0;
  col += uGlow * vec3(1.0, 0.60, 0.30) * exp(-el * 5.5) * (0.75 + 0.25 * cos(az - 2.2));
  float cs = dot(d, uKeyD);
  // high thin cloud: streaks of ice, and rows of small altocumulus
  { vec2 w = d.xz / (d.y + 0.045); vec2 c = w * 7.5; vec2 wp = vec2(texture(tN3, vec3(c * 0.012, 0.2)).r, texture(tN3, vec3(c * 0.012, 0.7)).r) - 0.5;
    vec2 r = vec2(c.x * 0.94 + c.y * 0.34, -c.x * 0.34 + c.y * 0.94) + wp * 2.4; float s1 = texture(tN3, vec3(r.x * 0.011, r.y * 0.052, 0.13)).r, s2 = texture(tN3, vec3(r.x * 0.05, r.y * 0.21, 0.55)).r; float ma = texture(tN3, vec3(c * 0.0075, 0.9)).r;
    float s3 = texture(tN3, vec3(r.x * 0.12, r.y * 0.33, 0.8)).g; float ci = smoothstep(0.50, 1.15, s1 * 0.50 + s2 * 0.34 + s3 * 0.22 + (ma - 0.5) * 0.75) * uCi;
    vec2 a = w * 4.2 + wp * 2.2; float cell = texture(tN3, vec3(a * 0.105, 0.31)).g, big = texture(tN3, vec3(a * 0.021, 0.45)).r; float ac = smoothstep(0.55, 0.95, big + (cell - 0.5) * 0.55) * smoothstep(0.22, 0.62, cell) * uAc;
    float fade = smoothstep(0.012, 0.16, d.y); vec3 L = uC2 * (0.105 + hg(cs, 0.72) * 0.85 + hg(cs, 0.0)) + uAmbZ * 0.55;
    float al = clamp(ci * 0.55 + ac * 0.62, 0.0, 0.85) * fade; vec3 Lac = uC2 * (0.13 + hg(cs, 0.6) * 0.6) * (0.55 + 0.45 * smoothstep(0.7, 0.3, cell)) + uAmbZ * 0.6; L = mix(L, Lac, clamp(ac / (ci + ac + 1e-3), 0.0, 1.0)); col = mix(col, L, al); A *= 1.0 - al * 0.85; }
  // cumulus
  if (d.y > 0.02 && uCov > 0.005) {
    // long strides through clear air, short ones inside a cloud: even slices would show as level lines across it
    float t0 = B0 / d.y, t1 = min(B1 / d.y, t0 + 9.0), ds = (t1 - t0) / (uN * 0.5), df = min(ds, (uN < 40.0 ? 0.045 : 0.026) + 0.0042 * t0), T = 1.0; vec3 S = vec3(0.0); vec2 px = gl_FragCoord.xy; float j = fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715)))), j2 = fract(j + 0.61803399 * mod(px.x + 2.0 * px.y, 5.0)); float tw = 0.0, ww = 0.0;
    float ph = mix(hg(cs, 0.62), hg(cs, -0.18), 0.35) + 0.035; float t = t0 + ds * j, lo = t0; bool inside = false; int gap = 0;
    for (int i = 0; i < int(uN * 4.0); i++) { if (t > t1) break; vec3 p = d * t;
      if (!inside) { if (dens(p, false) > 0.0) { inside = true; gap = 0; t = max(t - ds, lo) + df * j2; } else t += ds; continue; }
      float r = dens(p, true), dt = df; t += df; lo = t; if (r <= 0.002) { if (++gap > 7) inside = false; continue; } gap = 0;
      float tl = 0.0; for (int k = 1; k <= 4; k++) { float s = 0.055 * float(k * k); tl += dens(p + uKeyD * s * (0.85 + 0.3 * j), false) * 0.055 * float(2 * k - 1); }
      float h = (p.y - B0) / (B1 - B0), ex = r * mix(19.0, 6.0, uSoftC); float sh = exp(-tl * 15.0) * 0.78 + exp(-tl * 3.4) * 0.22; vec3 L = uC1 * mix(ph * 2.6, ph * 1.4 + 0.16 * (1.0 - h) + 0.03, uSoftC) * sh * (1.0 - 0.55 * exp(-ex * 0.22)) + uAmbZ * (mix(0.30, 0.62, uSoftC) + 0.45 * h) + uGlow * vec3(1.0, 0.6, 0.32) * 0.35 * (1.0 - h);
      float a = 1.0 - exp(-ex * dt); S += T * a * L; tw += (t - df) * T * a; ww += T * a; T *= 1.0 - a; if (T < 0.02) break; }
    if (ww > 0.001) { float far = exp(-(tw / ww) / 26.0) * smoothstep(0.02, 0.10, d.y); col = mix(col, S + col * T, far); A *= mix(1.0, T, far); }
  }
  if (uOv > 0.001) { vec2 w = d.xz / (d.y + 0.11); float n = texture(tN3, vec3(w * 0.10 + uT * 0.0008, 0.25)).r * 0.6 + texture(tN3, vec3(w * 0.33, 0.6)).r * 0.27 + texture(tN3, vec3(w * 0.9, 0.1)).r * 0.13;
    vec3 g = uOvL * (1.0 + 2.0 * d.y) / 2.4 * mix(1.0, 0.62 + 0.76 * n, smoothstep(0.0, 0.25, d.y)); col = mix(col, g, uOv); A *= 1.0 - uOv; }
  col = mix(col, uMist, 0.0);
  gl_FragColor = vec4(max(col, 0.0), A);
}`;
const DOME_FRAG = /* glsl */`
uniform sampler2D tPano, tPanoB; uniform float uFade; uniform vec3 uDiscS, uDiscM, uSunDir, uMoonDir, uGroundC; uniform float uEnv, uMain; varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir); float el = asin(clamp(d.y, -1.0, 1.0)); vec2 uv = vec2(fract(atan(d.z, d.x) / 6.2831853), sqrt(max(el, 0.0) / 1.5707963));
  vec2 pt = 0.75 / vec2(textureSize(tPano, 0)); vec2 pu = vec2(uv.x, max(uv.y, 0.012)); vec4 p = vec4(0.0); for (int i = 0; i < 4; i++) { vec2 q = pu + pt * (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0); p += mix(textureLod(tPanoB, q, 0.0), textureLod(tPano, q, 0.0), uFade) * 0.25; } vec3 col = p.rgb; { float l = dot(col, vec3(0.25, 0.6, 0.15)); col *= 1.0 / (1.0 + 0.55 * max(l - 0.75, 0.0)); } // the film's shoulder near the sun keeps its colour
  if (uEnv > 0.5) col = mix(col, uGroundC, smoothstep(0.0, -0.06, d.y)); else col = mix(col, col * 0.85, smoothstep(0.0, -0.3, d.y));
  if (uEnv < 0.5) {
    float sd = dot(d, uSunDir); col += uDiscS * p.a * (smoothstep(0.999962, 0.999974, sd) * 26.0 + pow(max(sd, 0.0), 2600.0) * 0.8) * step(-0.01, d.y);
    vec3 mu = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0))), mv = cross(mu, uMoonDir); vec2 q = vec2(dot(d, mu), dot(d, mv)) / 0.0068; float r = length(q); float md = dot(d, uMoonDir);
    if (md > 0.0) { float nz = sin(q.x * 3.1 + 1.0) * sin(q.y * 2.3) * 0.5 + sin(q.x * 6.7 + q.y * 5.0) * 0.25; float face = smoothstep(1.0, 0.94, r) * (0.86 - 0.22 * smoothstep(-0.1, 0.5, nz)) * (0.8 + 0.2 * sqrt(max(0.0, 1.0 - r * r))); col += uDiscM * p.a * (face * 1.6 + exp(-r * 0.55) * 0.10 + exp(-r * 0.10) * 0.022); }
    col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.006 * (col + 0.02);
  }
  col = max(col, 0.0); if (uMain > 0.5) col /= 1.0 + max(col.r, max(col.g, col.b)); gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export async function createSky(ctx, env, base, low) {
  const { renderer, scene } = ctx;
  const [J, B, N] = await Promise.all([fetch(base + 'sky.json').then((r) => r.json()), fetch(base + 'sky.bin').then((r) => r.arrayBuffer()), fetch(base + 'noise3.bin').then((r) => r.arrayBuffer())]);
  const tab = J.tab, nS = tab.length, nE = J.nel, nA = J.naz, H = new Uint16Array(B), F = new Float32Array(H.length); for (let i = 0; i < H.length; i++) F[i] = THREE.DataUtils.fromHalfFloat(H[i]);
  const lutT = new THREE.Data3DTexture(H, nA, nE, nS); lutT.format = THREE.RGBAFormat; lutT.type = THREE.HalfFloatType; lutT.minFilter = lutT.magFilter = THREE.LinearFilter; lutT.unpackAlignment = 1; lutT.needsUpdate = true;
  const n3 = new THREE.Data3DTexture(new Uint8Array(N), 96, 96, 96); n3.format = THREE.RGFormat; n3.type = THREE.UnsignedByteType; n3.minFilter = n3.magFilter = THREE.LinearFilter; n3.wrapS = n3.wrapT = n3.wrapR = THREE.RepeatWrapping; n3.unpackAlignment = 1; n3.needsUpdate = true;
  const slice = (e) => { e = clamp(e, tab[0].e, tab[nS - 1].e); let i = 0; while (i < nS - 2 && e > tab[i + 1].e) i++; return i + (e - tab[i].e) / (tab[i + 1].e - tab[i].e); };
  const T3 = (k, s) => { const i = Math.min(s | 0, nS - 2), f = s - i; return tab[i][k].map((v, c) => v * (1 - f) + tab[i + 1][k][c] * f); };
  const look = (s, el, ra, o) => { const i = Math.min(s | 0, nS - 2), f = s - i, y = Math.sqrt(clamp(el, 0, PI / 2) / (PI / 2)) * (nE - 1), x = ra / PI * (nA - 1), y0 = Math.min(y | 0, nE - 2), x0 = Math.min(x | 0, nA - 2), fy = y - y0, fx = x - x0;
    for (let c = 0; c < 3; c++) { let v = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let e = 0; e < 2; e++) v += F[(((i + a) * nE + y0 + b) * nA + x0 + e) * 4 + c] * (a ? f : 1 - f) * (b ? fy : 1 - fy) * (e ? fx : 1 - fx); o[c] = v; } return o; };

  /* ---------- panorama ---------- */
  const PW = low ? 1536 : 4608, PH = low ? 384 : 1152, WIDE = low ? 192 : 12, THIN = low ? 192 : 4; // the hidden sky is painted this many dots at a time: wide while the light is changing (dawn, dusk), thin when only the clouds drift
  const mkRT = () => new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
  const rts = [mkRT(), mkRT(), mkRT()]; let front = 0, last = 0, fade = 1, whole = false, at = PW, wide = WIDE, painted = false;
  const PU = { tLut: { value: lutT }, tN3: { value: n3 }, uS: { value: 0 }, uM: { value: 0 }, uSunI: { value: 0 }, uMoonI: { value: 0 }, uCov: { value: 0.2 }, uOv: { value: 0 }, uAc: { value: 0 }, uCi: { value: 0 }, uT: { value: 0 }, uGlow: { value: 0 }, uCloudAmb: { value: 0 }, uSoftC: { value: 0 }, uN: { value: 40 },
    uSunD: { value: new V3() }, uMoonD: { value: new V3() }, uKeyD: { value: new V3() }, uC1: { value: new V3() }, uC2: { value: new V3() }, uAmbZ: { value: new V3() }, uOvL: { value: new V3() }, uMist: { value: new V3() } };
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: PU, vertexShader: PANO_VERT, fragmentShader: PANO_FRAG, depthTest: false, depthWrite: false, toneMapped: false })); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function paint(w) { // the next w dots of the hidden panorama; shown when complete
    const hid = [0, 1, 2].find((i) => i !== front && i !== last), rt = rts[hid], prev = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; w = Math.min(w, PW - at);
    rt.scissorTest = true; rt.scissor.set(at, 0, w, PH); renderer.setRenderTarget(rt); renderer.render(qs, qc); at += w;
    renderer.setRenderTarget(prev); renderer.autoClear = ac; if (at >= PW) { last = whole ? hid : front; front = hid; fade = whole ? 1 : 0; dome.uniforms.tPano.value = rts[front].texture; dome.uniforms.tPanoB.value = rts[last].texture; dome.uniforms.uFade.value = fade; S.pano.value = rts[front].texture; painted = true; }
  }

  /* ---------- the dome takes over the sky material of src/env, so reflections use the same sky ---------- */
  const skyMesh = scene.getObjectByName('env:sky'), dome = skyMesh.material;
  Object.assign(dome.uniforms, { uMain: { value: 0 }, tPano: { value: null }, tPanoB: { value: null }, uFade: { value: 1 }, uDiscS: { value: new V3() }, uDiscM: { value: new V3() }, uGroundC: { value: new V3() }, uMoonDir: { value: PU.uMoonD.value }, uSunDir: { value: PU.uSunD.value } });
  dome.fragmentShader = DOME_FRAG; dome.needsUpdate = true;
  const mist = scene.getObjectByName('env:mist');

  /* ---------- state for the hour ---------- */
  const S = { tune: 1, clear: 0, pre: 1, sunE: new V3(), key: new V3(0, 1, 0), keyC: new V3(), sky: new V3(), lobZ: new V3(), lobW: new V3(), lobE: new V3(), hor: Array.from({ length: 8 }, () => new V3()), sunEl: 0, night: 0, mist: 0, wb: new V3(1, 1, 1), lampA: 0, lampB: 0, pano: { value: null }, avg: new V3(), day: 1, haze: 0, sunDir: PU.uSunD.value, version: 0, soft: 1.6 };
  S.moonDir = PU.uMoonD.value.set(0.45, 0.5, -0.74).normalize();
  const tmp = [0, 0, 0], tm2 = [0, 0, 0], DIRS = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 24; j++) { const u = (i + 0.5) / 10, el = Math.asin(Math.sqrt(u)), az = (j + 0.5) / 24 * 2 * PI - PI; DIRS.push([el, az, Math.sin(el), Math.cos(az)]); } // cosine-distributed
  let holdH = -99, lastH = -99, lastOv = -1, time = 0, preCap = 1;
  const relAz = (a, b) => { let d = Math.abs(a - b) % (2 * PI); return d > PI ? 2 * PI - d : d; };
  function solve(h) {
    const ov = ctx.env.weather ? ctx.env.weather.overcast : 0, th = PI * (h - 6.2) / 12.4, sn = Math.sin(th);
    S.sunDir.set(Math.cos(th) * 0.906, sn * 0.74, 0.42 + sn * 0.25); if (h < 4 || h > 20.8) S.sunDir.set(-0.5, -0.8, 0.3); lowerSun(S.sunDir.normalize(), h); const el = Math.asin(S.sunDir.y) * 180 / PI, sl = slice(el), mel = Math.asin(S.moonDir.y) * 180 / PI, ms = slice(mel); S.sunEl = el;
    const mk = ss(-3, -10, el), sAz = Math.atan2(S.sunDir.z, S.sunDir.x), mAz = Math.atan2(S.moonDir.z, S.moonDir.x), m = ctx.env.mist, mE = m * m * (3 - 2 * m) * 0.35 + m * 0.65; S.mist = Math.pow(mE, 1.35) * (1 - (0.88 + 0.12 * S.tune) * ss(7.5, 9.0, h)) * (1 - ov * 0.3); S.night = ss(3, -6, el); S.day = 1 - S.night;
    // moonlight, tinted the way the dark-adapted eye takes it
    const MT = [0.50, 0.77, 1.55], sunT = T3('g', sl), moonT = T3('g', ms); const tw = Math.exp(0.80 * clamp(-el - 0.4, 0, 4.7)), twc = Math.pow(tw, 0.45), SK = SUNI * tw; // twilight: our eyes hold on to the last light far longer than one exposure can
    const sE = sunT.map((v) => v * SUNI), mI = MOONI * mk * (1 - 0.75 * ov);
    const z = [0, 0, 0], w = [0, 0, 0], e = [0, 0, 0], tot = [0, 0, 0]; let wz = 0, ww = 0, we = 0;
    for (const [ele, az, sy, cx] of DIRS) { look(sl, ele, relAz(az, sAz), tmp); look(ms, ele, relAz(az, mAz), tm2); let q = clamp((sy - 0.22) / 0.5, 0, 1); q = q * q * (3 - 2 * q); const a = (1 - q) * (0.5 - 0.5 * cx), b = (1 - q) * (0.5 + 0.5 * cx); wz += q; ww += a; we += b;
      for (let c = 0; c < 3; c++) { const L = Math.min(tmp[c], 0.35) * SK + tm2[c] * mI * MT[c]; z[c] += L * q; w[c] += L * a; e[c] += L * b; tot[c] += L / DIRS.length; } }
    // overcast: a bright grey lid, brighter overhead, a touch warm
    const Eall = sE.map((v, c) => v * Math.max(sn * 0.8, 0) + tot[c] * PI + mI * MT[c] * 0.35), eo = lum(Eall) * 0.30, OV = [1.03 * eo / PI, 1.0 * eo / PI, 0.955 * eo / PI], g = (v, k, c) => v * (1 - ov) + OV[c] * k * ov;
    const Z = z.map((v, c) => g(v / wz * PI * 1.12, PI * 1.28, c)), We = w.map((v, c) => g(v / ww * PI, PI * 0.72, c)), Ea = e.map((v, c) => g(v / we * PI, PI * 0.72, c)), sky = tot.map((v, c) => g(v * PI, PI, c));
    const cloudSun = (1 - 0.965 * ov) * (1 - 0.30 * S.mist), sun = sE.map((v) => v * cloudSun);
    // slow adaptation of the eye: a partial one, so dusk still feels darker than noon
    const Eg = lum(sun) * Math.max(sn, 0.03) * 0.8 + lum(sky), ex = Math.min(EXMAX, 1.30 * Math.pow(2.9 / Math.max(Eg, 1e-4), 0.74)) * (1 - 0.10 * S.mist) * (1 - 0.14 * ss(1, 5, el) * ss(14, 8, el)); const pre = S.pre = ex / EXB;
    S.sunE.fromArray(sun).multiplyScalar(pre); S.clear = S.tune * ss(9, 24, el) * (1 - S.mist) * (1 - ov) * S.day; const fill = 1.42 + 0.10 * S.mist - 0.27 * S.clear, soft = 0.38 * S.day; for (const q of [Z, We, Ea, sky]) { const g_ = lum(q); q[0] += (g_ * 1.05 - q[0]) * soft; q[1] += (g_ - q[1]) * soft; q[2] += (g_ * 0.90 - q[2]) * soft; } // haze and nearby walls take the edge off the blue
    S.lobZ.fromArray(Z).multiplyScalar(pre * fill); S.lobW.fromArray(We).multiplyScalar(pre * fill); S.lobE.fromArray(Ea).multiplyScalar(pre * fill); S.sky.fromArray(sky).multiplyScalar(pre * fill); const dusk = 1 + 1.15 * ss(6, 0.5, el) * ss(-8, -4, el); for (const q of [S.lobZ, S.lobW, S.lobE, S.sky]) q.multiplyScalar(dusk);
    S.moonE = MT.map((v, c) => v * moonT[c] * mI * pre * 1.15);
    if (el > -2.5) { S.key.copy(S.sunDir); S.keyC.copy(S.sunE); } else { S.key.copy(S.moonDir); S.keyC.fromArray(S.moonE); } if (S.key.y < 0.055) { S.key.y = 0.055; S.key.normalize(); }
    const on = ss(4, -2.5, el), dim = 1 - ov; S.lampA = 0.165 * pre * (1.45 - 0.15 * on); S.lampB = 0.27 * pre * Math.max(on, 0); S.on = on;
    S.haze = (0.00030 - 0.00008 * S.night + 0.0002 * ov) * 1.0; S.soft = 1.5 + 3.0 * S.mist + 9 * ov;
    for (let i = 0; i < 8; i++) { const az = i / 8 * 2 * PI; for (const [k, a] of [[0.07, 0.6], [0.2, 0.4]]) { look(sl, k, relAz(az, sAz), tmp); look(ms, k, relAz(az, mAz), tm2); const o = S.hor[i]; if (a === 0.6) o.set(0, 0, 0); o.x += a * (tmp[0] * SK + tm2[0] * mI * MT[0]); o.y += a * (tmp[1] * SK + tm2[1] * mI * MT[1]); o.z += a * (tmp[2] * SK + tm2[2] * mI * MT[2]); }
      const gl = 0.0018 * S.night * on; S.hor[i].x += gl; S.hor[i].y += gl * 0.6; S.hor[i].z += gl * 0.3; S.hor[i].set(g(S.hor[i].x, 0.62, 0), g(S.hor[i].y, 0.62, 1), g(S.hor[i].z, 0.62, 2)).multiplyScalar(pre); }
    S.avg.set(0, 0, 0); for (const q of S.hor) S.avg.addScaledVector(q, 1 / 8);
    // camera white balance leans a third of the way to the light, and a hair to the warm side
    const ill = [0, 1, 2].map((c) => sun[c] * Math.max(sn, 0.03) * 0.8 + sky[c]), li = lum(ill) + 1e-6, kW = (0.10 + 0.14 * ss(8, 25, el)) * (1 - 0.9 * S.night); S.wb.set(...ill.map((v) => Math.pow(Math.max(v / li, 0.05), -kW))); S.wb.multiply(new V3(1.06 - 0.10 * S.night, 1.0, 0.915 + 0.165 * S.night)); { const g_ = Math.max(ss(0, 5, el) * ss(26, 9, el), 0.45 * midday(h)); S.wb.multiply(new V3(1 + 0.085 * g_, 1, 1 - 0.13 * g_)); } S.wb.multiplyScalar(1 / lum(S.wb.toArray()));
    // clouds of the hour: clear at dawn, small cumulus by late morning, altocumulus and cirrus to catch the sunset
    const P = PU, c1 = T3('c1', sl), c2 = T3('c2', sl), mc = moonT.map((v, c) => v * mI * MT[c]); P.uS.value = (sl + 0.5) / nS; P.uM.value = (ms + 0.5) / nS; P.uSunI.value = SK * pre; P.uMoonI.value = mI * pre; P.uOv.value = ov; P.uGlow.value = 0.0032 * S.night * pre * on;
    P.uSoftC.value = ss(16, 5, el) * (1 - S.night * ss(-5, -9, el)); P.uCov.value = (0.05 + 0.13 * ss(8.2, 11, h) + 0.05 * ss(12, 15.5, h) - 0.09 * ss(17.2, 19.5, h)) * (1 - S.mist * 0.7); P.uCi.value = 0.34 + 0.28 * ss(16, 17.8, h) - 0.50 * ss(18.9, 19.8, h) + 0.15 * ss(7.6, 6.2, h); P.uAc.value = 0.12 + 0.68 * ss(16, 17.7, h) - 0.45 * ss(19, 20.2, h) + 0.25 * ss(8, 6.4, h);
    P.uC1.value.set(...c1.map((v, c) => (v * SUNI * twc + mc[c]) * pre)); P.uC2.value.set(...c2.map((v, c) => (v * SUNI * twc + mc[c]) * pre)); P.uAmbZ.value.set(...tot.map((v) => v * pre)); P.uOvL.value.set(...OV.map((v) => v * pre)); P.uKeyD.value.copy(el > -6 ? S.sunDir : S.moonDir);
    const U = dome.uniforms; U.uDiscS.value.set(...sunT.map((v) => v * SUNI * pre * (1 - ov))); U.uDiscM.value.set(...MT.map((v) => v * 0.30 * mk * (1 - ov) * (0.4 + 0.6 * pre / 6))); U.uGroundC.value.set(...[0.21, 0.185, 0.15].map((a, c) => a / PI * (sun[c] * Math.max(sn, 0) * 0.7 + sky[c] * 0.8 + mc[c] * 0.4) * pre + (c === 0 ? 0.03 : c === 1 ? 0.018 : 0.008) * on));
    S.version++;
  }
  function update(dt) {
    time += dt; const h = ctx.env.hour, ov = ctx.env.weather ? ctx.env.weather.overcast : 0; PU.uT.value = time + 400; if (mist) mist.visible = false;
    if (Math.abs(h - lastH) > 0.004 || (h === holdH && h !== lastH) || ov !== lastOv) { const jump = !painted || Math.abs(h - lastH) > 0.06 || Math.abs(ov - lastOv) > 0.05; solve(h); lastH = h; lastOv = ov; if (jump) { at = 0; PU.uN.value = low ? 28 : 30; whole = true; paint(PW); whole = false; } }
    wide = S.sunEl > -12 && S.sunEl < 14 || ov > 0 ? WIDE : THIN; if (sky.hold) wide = 0; if (fade < 1) { fade = Math.min(1, fade + wide / (PW - WIDE * 2)); dome.uniforms.uFade.value = fade; } // each finished sky melts into the next, just in time for the one after
    holdH = h; if (at >= PW) at = 0; PU.uN.value = low ? 30 : 52; if (wide) paint(wide);
  }
  const sky = { hold: false, dome,  S, update, dome, lut: look, noise: n3 }; return sky;
}
