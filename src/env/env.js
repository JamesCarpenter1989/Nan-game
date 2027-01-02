// Nan — lighting, sky, day–night cycle, morning mist.
// Owns: tone mapping/exposure, sky dome (gradient + sun + moon + clouds, one draw call),
// stars, sun/moon DirectionalLight with one shadow map, hemisphere light, fog,
// scene.environment (PMREM of the sky), mist billboards + light shafts (one draw call).
import * as THREE from 'three';
import { lowerSun } from './midday.js';
import { SunLight } from './sunshadow.js';
import { createPost } from './post.js';
import { SKY_VERT, SKY_FRAG, STAR_VERT, STAR_FRAG, MIST_VERT, MIST_FRAG } from './shaders.js';

// r155+ lights are physical; the mockup was tuned with legacy lights (x PI).
const SUN_K = 2.55, HEMI_K = 2.3;
// round 2: more contrast — brighter sun, less flat fill on clear days
const SUN_BOOST = 0.22, HEMI_CUT = 0.2, ENV_CUT = 0.22;

// h, sun colour, sun I, hemi sky, hemi ground, hemi I, sky top, sky horizon, fog, exposure, night
const KEYS = [
  [0.0, 0x000000, 0, 0x2a3460, 0x0e0c12, 0.11, 0x060918, 0x161c38, 0x0e1222, 1.0, 1],
  [4.7, 0x000000, 0, 0x2a3460, 0x0e0c12, 0.11, 0x060918, 0x161c38, 0x0e1222, 1.0, 1],
  [5.5, 0xff9a60, 0, 0x5a6a90, 0x2a2a30, 0.15, 0x141c3c, 0xb8705a, 0x4e4660, 1.15, 0.9],
  [6.5, 0xffb070, 1.3, 0xdccfc4, 0x6a5a48, 0.30, 0x7f9fd0, 0xffcc96, 0xeccb9c, 1.05, 0.15],
  [8.5, 0xffe0b6, 2.4, 0xf0e6d4, 0x806a4c, 0.44, 0x6a94d0, 0xebdcc4, 0xe4d6be, 0.97, 0],
  [13.0, 0xffdcb0, 2.6, 0xf2e2c8, 0x846c4c, 0.40, 0x5a8bd0, 0xe8d6ba, 0xe2d2b6, 0.95, 0],
  [16.5, 0xffd49c, 2.4, 0xf6e0be, 0x7a6046, 0.41, 0x6c92c4, 0xf2cfa0, 0xeccea6, 1.03, 0],
  [17.7, 0xffc27a, 2.2, 0xffe0b4, 0x6a5038, 0.38, 0x6f93c2, 0xffb266, 0xf0c090, 1.05, 0],
  [18.4, 0xff7a40, 1.0, 0xc09690, 0x4a3438, 0.30, 0x4a5a8e, 0xff8a50, 0xc8857a, 1.10, 0.3],
  [19.1, 0xff6a40, 0, 0x5a6aa0, 0x2a2430, 0.22, 0x1c2a5a, 0x6e6ea6, 0x464a6c, 1.20, 0.75],
  [20.5, 0x000000, 0, 0x2a3460, 0x0e0c12, 0.11, 0x060918, 0x161c38, 0x0e1222, 1.0, 1],
  [24.0, 0x000000, 0, 0x2a3460, 0x0e0c12, 0.11, 0x060918, 0x161c38, 0x0e1222, 1.0, 1],
].map((k) => k.map((v, i) => ([1, 3, 4, 6, 7, 8].includes(i) ? new THREE.Color(v) : v)));

const SUNRISE = 6.2, SUNSET = 18.6;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// tileable 2-channel fbm noise for clouds and mist wisps
function noiseTexture(size = 256) {
  let seed = 1337; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const data = new Uint8Array(size * size * 4);
  for (let ch = 0; ch < 2; ch++) {
    const acc = new Float32Array(size * size); let amp = 1, tot = 0;
    for (let p = 4; p <= 64; p *= 2) {
      const lat = new Float32Array(p * p); for (let i = 0; i < p * p; i++) lat[i] = rnd();
      const s = p / size;
      for (let y = 0; y < size; y++) {
        const fy = y * s, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ya = (y0 % p) * p, yb = ((y0 + 1) % p) * p;
        for (let x = 0; x < size; x++) {
          const fx = x * s, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % p, xb = (x0 + 1) % p;
          const a = lat[ya + xa] + (lat[ya + xb] - lat[ya + xa]) * sx, b = lat[yb + xa] + (lat[yb + xb] - lat[yb + xa]) * sx;
          acc[y * size + x] += (a + (b - a) * sy) * amp;
        }
      }
      tot += amp; amp *= 0.52;
    }
    for (let i = 0; i < size * size; i++) data[i * 4 + ch] = Math.round(clamp01(acc[i] / tot) * 255);
  }
  for (let i = 0; i < size * size; i++) { data[i * 4 + 2] = 0; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export function createEnvironment(ctx) {
  const { scene, renderer, camera, isMobile } = ctx;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xf2e2c8, 0x846c4c, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdcb2, 1);
  const SH_EXT = 40, SH_DIST = 140, SH_SIZE = isMobile ? 1024 : 2048;
  sun.castShadow = true;
  sun.shadow.mapSize.set(SH_SIZE, SH_SIZE);
  const sc = sun.shadow.camera; sc.left = -SH_EXT; sc.right = SH_EXT; sc.top = SH_EXT; sc.bottom = -SH_EXT; sc.near = 1; sc.far = SH_DIST * 2; sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = isMobile ? 0.07 : 0.04; sun.shadow.radius = 2.5;
  scene.add(sun); scene.add(sun.target);
  // 'high' quality: two-cascade sun (crisp ~18 m near cascade + soft far cascade out to 130 m)
  const sunC = new SunLight(0xffdcb2, 1);
  sunC.castShadow = true; sunC.shadow.mapSize.set(2048, 2048);
  sunC.shadow.camera.near = 0.5; sunC.shadow.camera.far = 130; sunC.shadow.splitDistance = 18;
  sunC.shadow.bias = -0.00012; sunC.shadow.normalBias = 0.03; sunC.shadow.radius = 1.6;
  sunC.visible = false; scene.add(sunC);

  scene.fog = new THREE.Fog(0xe2d2b6, 80, 1050);
  scene.background = new THREE.Color(0xe2d2b6);

  // ---------- sky dome ----------
  const noise = noiseTexture(256);
  const U = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunVis: { value: 1 },
    uMoonDir: { value: new THREE.Vector3(0.45, 0.5, -0.74).normalize() }, uNight: { value: 0 },
    uNoise: { value: noise }, uWind: { value: new THREE.Vector2() },
    uCover: { value: new THREE.Vector2(0.58, 0.9) }, // x: density threshold, y: opacity
    uCloudLit: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() },
    uMist: { value: 0 }, uEnv: { value: 0 },
  };
  const skyGeo = new THREE.SphereGeometry(1, 32, 20);
  const skyMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
  const sky = new THREE.Mesh(skyGeo, skyMat); sky.frustumCulled = false; sky.renderOrder = 1000; sky.name = 'env:sky';
  sky.matrixAutoUpdate = false; scene.add(sky);

  // environment scene: the same sky, captured into a PMREM for reflections + IBL
  const envScene = new THREE.Scene(); const envSky = new THREE.Mesh(skyGeo, skyMat); envSky.frustumCulled = false; envScene.add(envSky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null, envHour = -99, envDirty = true, envCool = 0;
  function rebuildEnv() {
    U.uEnv.value = 1;
    const rt = pmrem.fromScene(envScene, 0.035, 0.1, 10);
    U.uEnv.value = 0;
    scene.environment = rt.texture;
    if (envRT) envRT.dispose();
    envRT = rt; envHour = hour; envDirty = false; envCool = 0.35;
  }

  // ---------- stars ----------
  const N_STARS = isMobile ? 700 : 1100;
  const sp = new Float32Array(N_STARS * 3), sa = new Float32Array(N_STARS * 2);
  { let s = 99; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < N_STARS; i++) {
      const a = r() * 6.2832, e = Math.asin(r() * 0.97 + 0.02), ce = Math.cos(e);
      sp[i * 3] = Math.cos(a) * ce; sp[i * 3 + 1] = Math.sin(e); sp[i * 3 + 2] = Math.sin(a) * ce;
      const m = Math.pow(r(), 5); sa[i * 2] = 1.1 + m * 2.4; sa[i * 2 + 1] = r();
    } }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); starGeo.setAttribute('aS', new THREE.BufferAttribute(sa, 2));
  const SU = { uOp: { value: 0 }, uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } };
  const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({ uniforms: SU, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  stars.frustumCulled = false; stars.renderOrder = 1001; stars.visible = false; stars.name = 'env:stars'; scene.add(stars);

  // ---------- mist billboards + light shafts (one instanced draw call) ----------
  const NEAR_R = 230, SHAFT_R = 80;
  const nNear = isMobile ? 22 : 30, nFar = isMobile ? 26 : 36, nShaft = isMobile ? 8 : 12, nInst = nNear + nFar + nShaft;
  const iC = new Float32Array(nInst * 3), iS = new Float32Array(nInst * 4);
  { let s = 4242; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const rr = (a, b) => a + (b - a) * r(); let i = 0;
    for (let k = 0; k < nFar; k++, i++) { // drawn first (furthest): bands on the hills
      const a = r() * 6.2832, d = rr(330, 680), w = rr(240, 440);
      iC.set([Math.cos(a) * d, rr(8, 58), Math.sin(a) * d], i * 3); iS.set([w, w * rr(0.12, 0.2), 1, r()], i * 4);
    }
    for (let k = 0; k < nNear; k++, i++) { // low layers clinging to the ground
      const w = rr(60, 120);
      iC.set([rr(-NEAR_R, NEAR_R), rr(1.6, 6.5), rr(-NEAR_R, NEAR_R)], i * 3); iS.set([w, w * rr(0.1, 0.16), 0, r()], i * 4);
    }
    for (let k = 0; k < nShaft; k++, i++) {
      iC.set([rr(-SHAFT_R, SHAFT_R), 0, rr(-SHAFT_R, SHAFT_R)], i * 3); iS.set([rr(1.6, 4.5), rr(12, 24), 2, r()], i * 4);
    } }
  const mistGeo = new THREE.InstancedBufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  mistGeo.setIndex([0, 1, 2, 0, 2, 3]);
  mistGeo.setAttribute('iC', new THREE.InstancedBufferAttribute(iC, 3)); mistGeo.setAttribute('iS', new THREE.InstancedBufferAttribute(iS, 4));
  mistGeo.instanceCount = nInst;
  const MU = {
    uFocus: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
    uCol: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uNoise: { value: noise },
    uOpNear: { value: 0 }, uOpFar: { value: 0 }, uGlow: { value: 0 }, uShaft: { value: 0 },
    uR: { value: new THREE.Vector2(NEAR_R, SHAFT_R) },
  };
  const mistMesh = new THREE.Mesh(mistGeo, new THREE.ShaderMaterial({
    uniforms: MU, vertexShader: MIST_VERT, fragmentShader: MIST_FRAG, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  }));
  mistMesh.frustumCulled = false; mistMesh.renderOrder = 900; mistMesh.visible = false; mistMesh.name = 'env:mist'; scene.add(mistMesh);

  // ---------- soft vignette (DOM overlay: free on the GPU) ----------
  let vig = null;
  if (renderer.domElement.parentNode) {
    vig = document.createElement('div');
    vig.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse 85% 85% at 50% 46%,rgba(30,14,4,0) 52%,rgba(30,14,4,.34) 100%)';
    renderer.domElement.after(vig);
  }

  // ---------- state ----------
  const PP = { ao: 0.9, bloom: 0.2, threshold: 1.4, vignette: 0.3, contrast: 0.3, saturation: 1.12, warmth: 1 };
  let hour = 9, night = 0, mist = 0, time = 0, mistiness = 1, lastApplied = -1, dirty = true;
  const weather = { overcast: 0, rain: 0 };
  const sunDir = new THREE.Vector3(), lightDir = new THREE.Vector3(), moonDir = U.uMoonDir.value;
  const cSun = new THREE.Color(), cTop = new THREE.Color(), cHor = new THREE.Color(), cFog = new THREE.Color(), cMist = new THREE.Color(), cT = new THREE.Color();
  const OVC_TOP = new THREE.Color(0x9a9c9e), OVC_HOR = new THREE.Color(0xc9c3b8), OVC_SUN = new THREE.Color(0xf0e2d0), OVC_HEMI = new THREE.Color(0xd6d2cc);
  const MIST_BASE = new THREE.Color(0xe4dccd), WHITE = new THREE.Color(0xffffff), MOON_COL = new THREE.Color(0x8aa4d8), GOLD = new THREE.Color(0xffc582);
  let sunVis = 1, lowSun = 0;

  function apply(h) {
    h = ((h % 24) + 24) % 24;
    let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = clamp01((h - A[0]) / (B[0] - A[0]));
    const L = (k) => A[k] + (B[k] - A[k]) * t;
    const ov = weather.overcast, rain = weather.rain;
    night = L(10);
    const dayK = 1 - night;

    // Sun path for 18.8°N in December: rises ESE, culminates 48° up in the south, sets WSW.
    const th = Math.PI * (h - SUNRISE) / (SUNSET - SUNRISE), sn = Math.sin(th);
    lowerSun(sunDir.set(Math.cos(th) * 0.906, sn * 0.74, 0.42 + sn * 0.25).normalize(), h);
    sunVis = sstep(-0.012, 0.075, sunDir.y);
    lowSun = sunVis * (1 - sstep(0.2, 0.5, sunDir.y));

    mist = (h < 2.5 || h > 10.2 ? 0 : h < 5 ? (h - 2.5) / 2.5 : h < 7.4 ? 1 : 1 - (h - 7.4) / 2.8) * mistiness;
    const mistE = mist * mist * (3 - 2 * mist) * 0.35 + mist * 0.65;

    // colours
    cSun.copy(A[1]).lerp(B[1], t).lerp(OVC_SUN, ov * 0.7);
    cTop.copy(A[6]).lerp(B[6], t); cHor.copy(A[7]).lerp(B[7], t); cFog.copy(A[8]).lerp(B[8], t);
    const lum = 0.25 + 0.75 * dayK; // overcast greys follow the time of day
    cTop.lerp(cT.copy(OVC_TOP).multiplyScalar(lum * (0.35 + 0.65 * dayK)), ov * 0.85);
    cHor.lerp(cT.copy(OVC_HOR).multiplyScalar(lum * (0.3 + 0.7 * dayK)), ov * 0.7);
    cFog.lerp(cT.copy(OVC_HOR).multiplyScalar(lum * (0.3 + 0.7 * dayK)), ov * 0.6);
    // mist: warm grey-cream, golden when the sun is low
    cMist.copy(MIST_BASE).lerp(GOLD, lowSun * 0.62 * (1 - ov)).multiplyScalar(1 - night * 0.84);
    cFog.lerp(cMist, mistE * 0.82); cHor.lerp(cMist, mistE * 0.55);

    // main light: sun by day, moon at night (one light, one shadow map)
    const moonK = sstep(0.45, 0.92, night);
    if (sunVis > 0.001) {
      lightDir.copy(sunDir); if (lightDir.y < 0.2) { lightDir.y = 0.2; lightDir.normalize(); } // keep shadows a pleasing length
      sun.color.copy(cSun);
      sun.intensity = L(2) * SUN_K * sunVis * (1 - mistE * 0.32) * (1 - ov * 0.78);
    } else {
      lightDir.copy(moonDir); sun.color.copy(MOON_COL);
      sun.intensity = 0.8 * moonK * (1 - ov * 0.6);
    }
    sun.intensity *= 1 + SUN_BOOST * dayK;
    sun.shadow.autoUpdate = sun.intensity > 0.002;
    sun.shadow.radius = 2.5 + ov * 3 + mistE * 1.5;
    sunC.color.copy(sun.color); sunC.intensity = sun.intensity; sunC.position.copy(lightDir); sunC.updateMatrixWorld();
    sunC.shadow.autoUpdate = sun.shadow.autoUpdate; sunC.shadow.radius = 1.6 + ov * 3 + mistE * 1.2;

    hemi.color.copy(A[3]).lerp(B[3], t).lerp(cT.copy(OVC_HEMI).multiplyScalar(lum), ov * 0.6);
    hemi.groundColor.copy(A[4]).lerp(B[4], t);
    const flat = Math.max(ov, mistE * 0.6); // clear days get a stronger sun-vs-shade ratio
    hemi.intensity = (L(5) + mistE * 0.08 * dayK) * HEMI_K * (1 + ov * 0.45 * dayK) * (1 - HEMI_CUT * dayK * (1 - flat));
    scene.environmentIntensity = (0.55 + 0.25 * ov) * (1 - night * 0.35) * (1 - ENV_CUT * dayK * (1 - flat));
    // post look
    PP.bloom = 0.16 + 0.62 * night + 0.1 * mistE * dayK; PP.threshold = 1.5 - 0.62 * night;
    PP.ao = 0.9 - 0.25 * night; PP.contrast = 0.3 - 0.1 * night - 0.08 * mistE; PP.saturation = 1.12; PP.warmth = 1 - 0.5 * night; PP.vignette = 0.3;

    const fogT = clamp01(mistE + rain * 0.35);
    scene.fog.near = 70 - fogT * 60; scene.fog.far = (1050 - fogT * 810) * (1 - ov * 0.22);
    scene.fog.color.copy(cFog); scene.background.copy(cFog);
    renderer.toneMappingExposure = L(9) * (1 - ov * 0.06);

    // sky
    U.uTop.value.copy(cTop); U.uHor.value.copy(cHor); U.uFog.value.copy(cFog);
    U.uSunDir.value.copy(sunDir); U.uSunCol.value.copy(cSun).lerp(WHITE, 0.3); U.uSunVis.value = (1 - ov * 0.9) * (1 - mistE * 0.45);
    U.uNight.value = night * (1 - ov * 0.8); U.uMist.value = mistE;
    U.uCover.value.set(0.58 - ov * 0.5, 0.9 + ov * 0.1);
    // clouds lit by the time of day: sun-coloured tops, sky-coloured undersides
    const cl = U.uCloudLit.value, cs = U.uCloudShade.value;
    cl.copy(cSun).lerp(WHITE, 0.55 - lowSun * 0.35).multiplyScalar(0.2 + 0.85 * sstep(-0.12, 0.2, sunDir.y));
    cl.lerp(cT.copy(cHor).multiplyScalar(1.1), 0.25 + 0.5 * ov).lerp(cT.set(0x1a2038), night * 0.9);
    cs.copy(cTop).lerp(cHor, 0.6).multiplyScalar(0.8 - ov * 0.12).lerp(cT.set(0x0b0f1e), night * 0.9);
    cs.lerp(cT.copy(cSun).multiplyScalar(0.55), lowSun * 0.3);

    stars.visible = night > 0.42 && ov < 0.9; SU.uOp.value = Math.max(0, night - 0.4) * 1.6 * (1 - ov) * (1 - mistE * 0.6);

    // mist layers
    mistMesh.visible = mist > 0.01;
    MU.uCol.value.copy(cMist); MU.uSunCol.value.copy(cSun); MU.uSun.value.copy(sunVis > 0.001 ? sunDir : moonDir);
    MU.uOpNear.value = mistE * 0.42; MU.uOpFar.value = mistE * 0.62;
    MU.uGlow.value = lowSun * 0.9 * (1 - ov) * sstep(0, 1.5, L(2));
    MU.uShaft.value = mistE * sunVis * (1 - sstep(0.3, 0.62, sunDir.y)) * sstep(0.04, 0.16, sunDir.y) * (1 - ov) * 0.16;

    hour = h;
    ctx.env.hour = h; ctx.env.night = night; ctx.env.mist = mist; ctx.env.sunDir.copy(lightDir);
    ctx.env.weather = weather;
    ctx.night.apply(night);

    const fast = h < 7.5 || h > 17.2 && h < 20.6;
    let dh = Math.abs(h - envHour); if (dh > 12) dh = 24 - dh;
    if (dh >= (fast ? 0.1 : 0.25)) envDirty = true;
    lastApplied = h; dirty = false;
  }

  // ---------- shadow camera follows the focus, snapped to the texel grid ----------
  const vR = new THREE.Vector3(), vU = new THREE.Vector3(), vC = new THREE.Vector3(), vF = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function followShadow(focus) {
    // centre the shadow box a little ahead of the player, where the camera is looking
    camera.getWorldDirection(vF); vF.y = 0; const l = vF.length();
    vC.copy(focus); if (l > 0.01) vC.addScaledVector(vF, (SH_EXT * 0.5) / l);
    vR.crossVectors(UP, lightDir).normalize(); vU.crossVectors(lightDir, vR);
    const tex = (2 * SH_EXT) / SH_SIZE;
    const px = Math.round(vC.dot(vR) / tex) * tex, py = Math.round(vC.dot(vU) / tex) * tex, pz = vC.dot(lightDir);
    vC.set(0, 0, 0).addScaledVector(vR, px).addScaledVector(vU, py).addScaledVector(lightDir, pz);
    sun.target.position.copy(vC); sun.position.copy(vC).addScaledVector(lightDir, SH_DIST);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  }

  // ---------- quality + rendering ----------
  const post = createPost(renderer);
  const QS = new URLSearchParams(location.search).get('q');
  let quality = 'low', autoQ = !QS, fpsT = 0, fpsN = 0, slow = 0, lastT = 0, warm = 0;
  renderer.info.autoReset = false; // so ?debug counts every pass of the frame
  function setQuality(q, manual = true) {
    q = q === 'high' && post.supported ? 'high' : 'low';
    if (manual) autoQ = false;
    if (q === quality) return quality;
    quality = q; const hi = q === 'high';
    sunC.visible = hi; sun.visible = !hi;
    if (vig) vig.style.display = hi ? 'none' : '';
    if (!hi) post.dispose();
    ctx.env.quality = q;
    return q;
  }
  function render(sc, cam) {
    if (sc && sc.isCamera) { cam = sc; sc = scene; }
    sc = sc || scene; cam = cam || camera;
    renderer.info.reset();
    if (quality === 'high') post.render(sc, cam, PP);
    else { renderer.setRenderTarget(null); renderer.render(sc, cam); }
    // auto fallback: drop to low if the frame rate stays under ~35 fps for 4 s
    const now = performance.now(), d = now - lastT; lastT = now;
    if (autoQ && quality === 'high' && d < 2500 && !document.hidden) {
      warm += d;
      if (warm > 6000) {
        fpsT += d; fpsN++;
        if (fpsT >= 1000) { slow = fpsN * 1000 / fpsT < 35 ? slow + 1 : 0; fpsT = fpsN = 0; if (slow >= 4) setQuality('low', false); }
      }
    }
  }

  const api = {
    render, setQuality, get quality() { return quality; }, sunCascades: sunC, postParams: PP,
    setHour(h) { if (h !== lastApplied || dirty) apply(h); },
    update(dt, focus) {
      time += dt;
      if (dirty) apply(hour);
      const f = focus || camera.position;
      followShadow(f);
      sky.matrix.makeTranslation(camera.position.x, camera.position.y, camera.position.z); sky.matrixWorldNeedsUpdate = true;
      U.uWind.value.set(time * 0.0016, time * 0.0007);
      SU.uTime.value = time;
      MU.uTime.value = time; MU.uFocus.value.copy(f);
      envCool -= dt;
      if (envDirty && envCool <= 0) rebuildEnv();
    },
    // Weather hook. overcast 0..1: flatter, cooler-grey, cloudier. rain 0..1: stub (only tightens the haze for now).
    setWeather(w = {}) {
      if (w.overcast != null) weather.overcast = clamp01(w.overcast);
      if (w.rain != null) weather.rain = clamp01(w.rain);
      dirty = true; envDirty = true;
    },
    // 0..1 scale on the morning mist (1 = the usual misty Nan morning, 0 = a clear one)
    setMistiness(m) { mistiness = clamp01(m); dirty = true; envDirty = true; },
    get hour() { return hour; }, get night() { return night; }, get mist() { return mist; },
    get weather() { return weather; }, sun, hemi,
    dispose() { if (envRT) envRT.dispose(); pmrem.dispose(); post.dispose(); if (vig) vig.remove(); },
  };
  setQuality(QS === 'low' ? 'low' : 'high', false);
  apply(ctx.env.hour ?? 9);
  return api;
}
