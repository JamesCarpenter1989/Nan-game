// Loads the baked street (geometry, textures, light) and dresses it in materials that respond to the game's sky, sun and hour.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const V3 = THREE.Vector3, C3 = THREE.Color, clamp = THREE.MathUtils.clamp;
const LEAF = (m) => m.startsWith('leaf_');

export async function loadWorld(ctx, env, o) {
  const { scene, renderer } = ctx, T0 = performance.now();
  const J = await (await fetch(o.base + 'scene.json')).json();
  await MeshoptDecoder.ready;
  const aniso = Math.min(o.low ? 4 : 16, renderer.capabilities.getMaxAnisotropy());

  /* ---------- shared uniforms: everything baked is relative and scaled here by the hour ---------- */
  const U = {
    uSky: { value: new C3() }, uSun: { value: new C3() }, uSunW: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 }, uSpec: { value: 1 },
    uGL0: { value: null }, uGL1: { value: null }, uGL2: { value: null }, uGL3: { value: null }, uGR: { value: new THREE.Vector4(...J.ground) },
  };

  /* ---------- textures ---------- */
  const ktx = new KTX2Loader().setTranscoderPath(new URL('../vendor/addons/libs/basis/', import.meta.url).href).detectSupport(renderer);
  const tl = new THREE.TextureLoader(), texCache = {};
  let done = 0, total = 1; const step = () => { done++; o.progress?.(Math.min(1, done / total)); };
  const tex = (name, srgb, clampUV) => texCache[name] ||= (async () => {
    total++;
    const t = o.dev ? await tl.loadAsync(o.base + 'tex/' + name + (/^(signs|chain|leaf_.*)_c$/.test(name) ? '.png' : '.jpg')) : await ktx.loadAsync(o.base + 'tex/' + name + '.ktx2');
    if (o.dev) t.flipY = false;
    t.wrapS = t.wrapT = clampUV ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; step(); return t;
  })();
  const plain = async (name) => { total++; const t = await tl.loadAsync(o.base + name); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.anisotropy = 1; step(); return t; };

  /* ---------- shader patch ---------- */
  const PARS = /* glsl */`
    uniform vec3 uSky, uSun; uniform float uSunW, uNight, uSpec; uniform vec3 uMean; uniform float uCon;
    varying vec3 vW; varying vec4 vAux; varying vec3 vTint;
    float sq(float x) { return x * x; }`;
  const LIT = /* glsl */`
    { // baked light: sky (with bounce), sun bounce for the hour, lamps
      vec3 bl = bk0 * uSky + mix(bk1, bk2, uSunW) * uSun + bk3 * uNight;
      irradiance = bl;
      float so = clamp(pow(bkVis + 0.05, 0.75) * 1.05, 0.0, 1.0); so = mix(so, 1.0, 0.12);
      #ifdef LOCALENV
        so = 1.0;
      #endif
      radiance = radiance * so * uSpec + bk3 * uNight * 0.12; if (!(radiance.r + radiance.g + radiance.b < 1e4)) radiance = vec3(0.0);
    }`;
  function patch(m, kind, mat) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, { uMean: { value: new V3(...(mat.mean || [1, 1, 1])) }, uCon: { value: mat.con ?? 1 } });
      s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
        attribute vec4 tint, aux, b0, b1, b2, b3; varying vec3 vW, vTint, vB0, vB1, vB2, vB3; varying vec4 vAux; varying float vVis; uniform float uTime;`)
        .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        vTint = tint.rgb * tint.rgb; vAux = aux; vB0 = b0.rgb * b0.rgb * 1.5; vVis = b0.a; vB1 = b1.rgb * b1.rgb; vB2 = b2.rgb * b2.rgb; vB3 = b3.rgb * b3.rgb * 4.0;
        vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        { float w = aux.z * 0.09; float ph = dot(vW.xz, vec2(0.7, 0.9)); vec3 d = vec3(sin(uTime * 1.3 + ph) + 0.4 * sin(uTime * 3.7 + ph * 3.1), 0.25 * sin(uTime * 2.1 + ph * 2.0), cos(uTime * 1.1 + ph * 1.3)) * w; transformed += d / length(modelMatrix[0].xyz); }`);
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + (kind === 'ground' ? GROUND_PARS : ' varying vec3 vB0, vB1, vB2, vB3; varying float vVis;'));
      if (kind === 'ground') f = f.replace('#include <map_fragment>', GROUND_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', GROUND_NORMAL).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + GROUND_LIGHT + LIT);
      else {
        f = f.replace('#include <map_fragment>', /* glsl */`
          #ifdef USE_MAP
            vec4 tx = texture2D(map, vMapUv);
            #ifdef LEAFY
              diffuseColor.rgb = tx.rgb * vTint; diffuseColor.a = tx.a;
            #else
              vec3 tc = mix(uMean, tx.rgb, uCon) / uMean;
              #ifdef MACRO
                vec3 mc = texture2D(map, vMapUv * 0.137 + 0.31).rgb / uMean; tc *= mix(1.0, dot(mc, vec3(0.333)), 0.35);
              #endif
              diffuseColor.rgb = max(tc * vTint, 0.0); diffuseColor.a = tx.a;
            #endif
          #else
            diffuseColor.rgb = vTint;
          #endif
          { float lw = vAux.y * (1.0 - smoothstep(0.02, 0.55, vW.y));
            #if defined(USE_MAP) && !defined(LEAFY)
              float nz = dot(texture2D(map, vW.xz * 0.21 + vW.y * vec2(0.13, 0.4)).rgb, vec3(0.333)) / dot(uMean, vec3(0.333)); lw *= smoothstep(0.75, 1.25, nz + (0.3 - vW.y) * 0.9);
            #endif
            diffuseColor.rgb = max(diffuseColor.rgb, 0.0); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.52, 0.47, 0.36) + vec3(0.012, 0.010, 0.006), lw * 0.5); }`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uNight * clamp(1.0 - vAux.w, 0.0, 1.0) * 0.55;')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * vAux.x * 2.0, 0.04, 1.0);')
          .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n vec3 bk0 = max(vB0, 0.0), bk1 = max(vB1, 0.0), bk2 = max(vB2, 0.0), bk3 = max(vB3, 0.0); float bkVis = clamp(vVis, 0.0, 1.0); bk3 *= mix(0.12, 1.0, clamp(vAux.w, 0.0, 1.0));\n #ifdef USE_ROUGHNESSMAP\n { float mao = mix(1.0, texelRoughness.r, 0.85); bk0 *= mao; bk1 *= mao; bkVis *= mao; }\n #endif\n' + LIT);
        if (kind === 'line') f = f.replace('#include <alphatest_fragment>', /* glsl */`{ float wr = dot(texture2D(map, vMapUv * 1.7).rgb, vec3(0.333)) / dot(uMean, vec3(0.333)); float wm = dot(texture2D(map, vW.xz * 0.07).rgb, vec3(0.333)) / dot(uMean, vec3(0.333)); if (wr + (wm - 1.0) * 1.2 < 0.50 + vAux.y * 0.50) discard; }`);
        if (kind === 'leaf') f = f.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/, 'float dl = dot( geometryNormal, directLight.direction ); float dotNL = saturate( dl ); vec3 irradiance = dotNL * directLight.color; reflectedLight.directDiffuse += saturate( - dl * 0.9 + 0.12 ) * directLight.color * BRDF_Lambert( material.diffuseColor * vec3( 1.05, 1.15, 0.42 ) ) * 0.62;'));
      }
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'hyper-' + kind + (m.defines?.MACRO ? 'm' : '') + (m.defines?.LOCALENV ? 'l' : '');
    return m;
  }

  /* ---------- ground: asphalt, concrete and soil blended by a painted mask, lit by its own light map ---------- */
  const GROUND_PARS = /* glsl */`
    uniform sampler2D tMask, tA, tAn, tAo, tC, tCn, tCo, tS, tSn, uGL0, uGL1, uGL2, uGL3; uniform vec4 uGR; uniform vec3 mA, mC, mS; float gRough; vec3 gN; float gIn;
    vec2 rot(vec2 p) { return vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8); }`;
  const GROUND_MAP = /* glsl */`
    vec2 gp = vW.xz; vec2 guv = (gp - uGR.xz) / (uGR.yw - uGR.xz); gIn = step(0.0, guv.x) * step(guv.x, 1.0) * step(0.0, guv.y) * step(guv.y, 1.0);
    vec4 mk = mix(vec4(0.0, 1.0, 0.0, 0.5), texture2D(tMask, clamp(guv, 0.0, 1.0)), gIn);
    vec2 ua = gp / 1.7, ub = rot(gp) / 5.3, uc = gp.yx / 2.9, ud = rot(gp) / 9.1;
    vec3 a1 = texture2D(tA, ua).rgb, a2 = texture2D(tA, ub).rgb, c1 = texture2D(tC, uc).rgb, c2 = texture2D(tC, ud).rgb, s1 = texture2D(tS, gp / 2.1).rgb;
    float la = dot(a1, vec3(0.333)) / dot(mA, vec3(0.333)), lb = dot(a2, vec3(0.333)) / dot(mA, vec3(0.333)), lc = dot(c1, vec3(0.333)) / dot(mC, vec3(0.333)), ld = dot(c2, vec3(0.333)) / dot(mC, vec3(0.333));
    // new asphalt: dark binder with pale chips; concrete: worn cream skin over darker aggregate
    vec3 asph = vec3(0.046, 0.0452, 0.0448) * (0.35 + 0.65 * pow(la, 1.6)) * mix(1.0, lb, 0.5) * (1.0 + (mk.a - 0.5) * 1.2);
    float skin = smoothstep(0.42, 0.60, mk.a + (ld - 1.0) * 0.55 + (lc - 1.0) * 0.30);
    vec3 conc = mix(vec3(0.232, 0.202, 0.163), vec3(0.302, 0.264, 0.212), skin) * mix(1.0, lc, 0.8) * mix(1.0, ld, 0.5) * (1.0 + (mk.a - 0.5) * 0.5);
    float eC = smoothstep(0.42, 0.58, mk.r + (la - 1.0) * 0.35), eS = step(0.02, mk.g) * smoothstep(0.38, 0.62, mk.g + (dot(s1, vec3(0.333)) / dot(mS, vec3(0.333)) - 1.0) * 0.22);
    vec3 gc = mix(asph, conc, eC); gc = mix(gc, s1 * mix(vec3(0.42, 0.62, 0.40), vec3(0.95, 0.95, 0.9), gIn), eS); gc *= mix(vec3(1.0), vec3(0.42, 0.40, 0.38), mk.b);
    vec3 na = texture2D(tAn, ua).xyz * 2.0 - 1.0, nc = texture2D(tCn, uc).xyz * 2.0 - 1.0, ns = texture2D(tSn, gp / 2.1).xyz * 2.0 - 1.0; nc = vec3(nc.y, nc.x, nc.z);
    gN = normalize(mix(mix(na * vec3(1.3, 1.3, 1.0), nc * vec3(0.38, 0.38, 1.0), eC), ns, eS));
    float ra = texture2D(tAo, ua).g, rc = texture2D(tCo, uc).g; gRough = clamp(mix(mix(0.62 + 0.3 * ra, 0.55 + 0.4 * rc, eC), 0.95, eS) - mk.b * 0.35, 0.2, 1.0);
    diffuseColor.rgb = gc;`;
  const GROUND_NORMAL = /* glsl */`{ vec3 wn = normalize(vec3(gN.x, gN.z, gN.y)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`;
  const GROUND_LIGHT = /* glsl */`
    vec2 lu = clamp(guv, 0.001, 0.999); vec3 q0 = texture2D(uGL0, lu).rgb, q1 = texture2D(uGL1, lu).rgb, q2 = texture2D(uGL2, lu).rgb, q3 = texture2D(uGL3, lu).rgb;
    vec3 bk0 = mix(vec3(0.95), q0 * q0 * 1.5, gIn), bk1 = q1 * q1 * gIn, bk2 = q2 * q2 * gIn, bk3 = q3 * q3 * 4.0 * gIn; float bkVis = dot(bk0, vec3(0.333));`;

  /* ---------- materials ---------- */
  const mats = {}, loads = [];
  const emissive = { bulb: [0xffb060, 9, 0.25], lampw: [0xe8f0ff, 7, 0.25], paper: [0xffb040, 1.2, 0.02] };
  function material(name) {
    if (mats[name]) return mats[name];
    const leaf = LEAF(name), d = J.mats[name] || { set: name, con: 1, nor: 0.8, rough: 1, metal: 0 }, t = J.tex[d.set] || {};
    const m = new THREE.MeshStandardMaterial({ roughness: d.rough, metalness: d.metal, envMapIntensity: 1 });
    m.name = name; m.defines = { STANDARD: '' };
    if (d.set) {
      const signs = d.set === 'signs' || d.set === 'chain';
      if (!signs && !leaf) m.defines.MACRO = '';
      if (leaf) m.defines.LEAFY = '';
      loads.push(tex(d.set + '_c', true).then((x) => { m.map = x; m.needsUpdate = true; }));
      if (!signs && !o.low) loads.push(tex(d.set + '_n').then((x) => { m.normalMap = x; m.normalScale.set(d.nor, d.nor); m.needsUpdate = true; }));
      if (!signs && !leaf) loads.push(tex(d.set + '_o').then((x) => { m.roughnessMap = x; m.needsUpdate = true; }));
      if (signs || leaf) { m.alphaTest = leaf ? 0.38 : 0.5; m.side = leaf || d.set === 'chain' ? THREE.DoubleSide : THREE.FrontSide; if (!o.low) m.alphaToCoverage = true; }
    }
    if (['carpaint', 'carglass', 'glass', 'chrome', 'tilew'].includes(name)) m.defines.LOCALENV = '';
    if (name === 'glass') { m.transparent = true; m.opacity = 0.42; m.roughness = 0.06; m.depthWrite = false; }
    if (name === 'crack') { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.transparent = true; m.opacity = 0.72; m.depthWrite = false; }
    if (name === 'line') { m.polygonOffset = true; m.polygonOffsetFactor = -2; }
    if (emissive[name]) { const [c, n, b] = emissive[name]; m.emissive = new C3(c); ctx.night.mat(m, n, b); }
    patch(m, leaf ? 'leaf' : name === 'line' ? 'line' : 'std', { mean: t.mean, con: d.con });
    return (mats[name] = m);
  }

  /* ---------- geometry ---------- */
  const bufs = await Promise.all(J.files.map(async (f) => { total++; const b = new Uint8Array(await (await fetch(o.base + f)).arrayBuffer()); step(); return b; }));
  const root = new THREE.Group(); root.name = 'hyper'; scene.add(root);
  const SZ = { pos: [8, 4, Uint16Array, 0], nrm: [4, 4, Int8Array, 1], uv: [4, 2, Uint16Array, 0], tint: [4, 4, Uint8Array, 1], aux: [4, 4, Uint8Array, 1], b0: [4, 4, Uint8Array, 1], b1: [4, 4, Uint8Array, 1], b2: [4, 4, Uint8Array, 1], b3: [4, 4, Uint8Array, 1] };
  const NAME = { pos: 'position', nrm: 'normal' };
  let tris = 0; const free = function () { this.array = null; }; // the GPU has it: give the memory back
  for (const e of J.meshes) {
    if (o.low && ['leaf_weed', 'leaf_grass', 'leaf_periwinkle', 'rope'].includes(e.mat) && e.zone !== 'street') continue;
    const B = bufs[e.file], g = new THREE.BufferGeometry();
    for (const k in SZ) {
      const [st, it, A, norm] = SZ[k], out = new Uint8Array(e.n2 * st); MeshoptDecoder.decodeVertexBuffer(out, e.n2, st, B.subarray(e[k][0], e[k][0] + e[k][1]));
      const at = new THREE.BufferAttribute(new A(out.buffer), it, !!norm); if (k !== 'pos' && k !== 'uv') at.onUpload(free); g.setAttribute(NAME[k] || k, at);
    }
    const ix = new Uint8Array(e.i * 4); MeshoptDecoder.decodeIndexBuffer(ix, e.i, 4, B.subarray(e.idx[0], e.idx[0] + e.idx[1])); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix.buffer), 1));
    // positions / uvs are quantised: fold the scale into the mesh matrix and a texture transform
    const m = material(e.mat), mesh = new THREE.Mesh(g, m); mesh.position.set(...e.lo); mesh.scale.setScalar(e.sc);
    const src = g.attributes.uv, uv = new Float32Array(e.n2 * 2); for (let i = 0; i < e.n2; i++) { uv[i * 2] = e.ul[0] + src.array[i * 2] * e.us[0]; uv[i * 2 + 1] = e.ul[1] + src.array[i * 2 + 1] * e.us[1]; }
    { const at = new THREE.BufferAttribute(uv, 2); at.onUpload(free); g.setAttribute('uv', at); }
    g.computeBoundingSphere(); g.attributes.position.onUpload(free); g.index.onUpload(free); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = e.mat + ':' + e.zone;
    mesh.castShadow = !['glass', 'crack', 'line', 'tile', 'bulb', 'lampw', 'rope', 'leaf_weed', 'leaf_grass', 'leaf_periwinkle', 'food', 'paper', 'crack', 'brick'].includes(e.mat) && e.zone !== 'far' && !(e.zone === 'veg' && ['leaf_shrub3', 'leaf_calathea', 'leaf_fern', 'leaf_anthurium'].includes(e.mat)) && !(e.zone === 'ground' && e.mat !== 'kerb'); mesh.receiveShadow = true;
    if (e.mat === 'crack') mesh.renderOrder = 1; if (e.mat === 'line') mesh.renderOrder = 2; if (e.mat === 'glass') mesh.renderOrder = 5;
    root.add(mesh); tris += e.i / 3;
  }
  bufs.length = 0;

  // ground plane
  const gm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); gm.name = 'ground'; gm.map = null;
  const [mask, l0, l1, l2, l3, A, An, Ao, C, Cn, Co, S1, Sn] = await Promise.all([plain('mask.webp'), plain('glm0.png'), plain('glm1.png'), plain('glm2.png'), plain('glm3.png'), tex('asphalt_c', true), tex('asphalt_n'), tex('asphalt_o'), tex('asphalt_c', true), tex('concf_n'), tex('concf_o'), tex('mud_c', true), tex('mud_n')]);
  mask.generateMipmaps = true; mask.minFilter = THREE.LinearMipmapLinearFilter; mask.anisotropy = aniso; mask.needsUpdate = true;
  U.uGL0.value = l0; U.uGL1.value = l1; U.uGL2.value = l2; U.uGL3.value = l3;
  const mean = (n) => ({ value: new V3(...J.tex[n].mean) });
  patch(gm, 'ground', {}); const obc = gm.onBeforeCompile;
  gm.onBeforeCompile = (s) => { obc(s); Object.assign(s.uniforms, { tMask: { value: mask }, tA: { value: A }, tAn: { value: An }, tAo: { value: Ao }, tC: { value: C }, tCn: { value: Cn }, tCo: { value: Co }, tS: { value: S1 }, tSn: { value: Sn }, mA: mean('asphalt'), mC: mean('asphalt'), mS: mean('mud') }); };
  const gg = new THREE.PlaneGeometry(1400, 1400, 60, 60); gg.rotateX(-Math.PI / 2); gg.translate(-30, 0, -330);
  { const n = gg.attributes.position.count, z = () => new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true); for (const k of ['tint', 'aux', 'b0', 'b1', 'b2', 'b3']) gg.setAttribute(k, z()); }
  const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.name = 'ground'; root.add(ground);
  await Promise.all(loads);

  /* ---------- bike collision + ride height ---------- */
  for (const [x, z, w, d, ry] of J.col) ctx.colliders.push({ x, z, hw: w / 2, hd: d / 2, ry });
  const H = J.hg; ctx.heightAt = (x, z) => {
    const fx = (x - J.ground[0]) / H.c - 0.5, fz = (z - J.ground[2]) / H.c - 0.5; if (!(fx >= 0 && fz >= 0 && fx < H.nx - 1 && fz < H.nz - 1)) return 0;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * H.nx + i, D = H.d; return ((D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + H.nx] * (1 - u) + D[k + H.nx + 1] * u) * v) / 100;
  };
  /* ---------- reflections of the street itself for car paint, glass and glazed tiles ---------- */
  const SHINY = ['carpaint', 'carglass', 'glass', 'chrome', 'tilew'].map((k) => mats[k]).filter(Boolean);
  let cube = null, pm = null, envRT = null, capHour = -99;
  function capture() {
    if (o.low) return; cube ||= new THREE.CubeCamera(0.3, 700, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false })); pm ||= new THREE.PMREMGenerator(renderer);
    const vis = SHINY.map((m) => m.visible), au = renderer.shadowMap.autoUpdate; SHINY.forEach((m) => { m.visible = false; });
    cube.position.set(-27.5, 1.7, -314.5); cube.update(renderer, scene); renderer.shadowMap.autoUpdate = au; SHINY.forEach((m, i) => { m.visible = vis[i]; });
    const rt = pm.fromCubemap(cube.renderTarget.texture); for (const m of SHINY) { if (!m.envMap) m.needsUpdate = true; m.envMap = rt.texture; } envRT?.dispose(); envRT = rt; capHour = ctx.env.hour;
  }
  /* ---------- light + look for the hour ---------- */
  renderer.toneMapping = THREE.AgXToneMapping;
  if (env.sunCascades && !o.low) { const s = env.sunCascades.shadow; s.mapSize.set(4096, 4096); s.splitDistance = 16; s.radius = 1.3; s.normalBias = 0.02; if (s.map) { s.map.dispose(); s.map = null; } }
  const col = new C3(); let sunSet = -1, fr = 0, wantCap = false;
  function grade() {
    if (ctx.env.quality === 'high') { if (sunSet !== ctx.env.hour) { sunSet = ctx.env.hour; env.sunCascades.intensity = env.sun.intensity * (0.66 + 0.34 * ctx.env.night); } }
    const n = ctx.env.night, h = ctx.env.hour, P = env.postParams, sun = env.sun;
    U.uSky.value.copy(env.hemi.color).multiplyScalar(env.hemi.intensity * (3.4 + 0.3 * (1 - n))); U.uSky.value.add(col.copy(scene.fog.color).multiplyScalar(0.95 * (1 - n)));
    U.uSun.value.copy(sun.color).multiplyScalar(sun.intensity * (n > 0.6 ? 0.4 : 1)); U.uSunW.value = clamp((h - 9.5) / 6.5, 0, 1); U.uNight.value = n;
    if (Math.abs(ctx.env.hour - capHour) > 0.6) wantCap = true;
    if (ctx.env.quality === 'high' && env.sunCascades) { const s = env.sunCascades.shadow; s.autoUpdate = false; s.needsUpdate = (fr++ & 1) === 0 && env.sun.intensity > 0.002; }
    for (const m of SHINY) if (m.envMap) m.envMapIntensity = 1;
    P.ao = 0.45; P.contrast = 0.52; P.saturation = 1.17; P.warmth = 0.45; P.vignette = 0.2;
    renderer.toneMappingExposure = (1.12 + 0.06 * n);
  }
  const time = { t: 0 }; ctx.onUpdate((dt) => { time.t += dt; U.uTime.value = time.t; if (wantCap) { wantCap = false; capture(); } });
  console.info('hyper: ' + Math.round(tris / 1000) + 'k triangles, ' + J.meshes.length + ' meshes, ' + Math.round(performance.now() - T0) + ' ms');
  return { spawn: { x: -46.5, z: -362.6, heading: 1.1 - Math.PI, ...(J.spawn || {}) }, bounds: J.bounds || { minX: -88, maxX: 24, minZ: -396, maxZ: -262 }, pois: J.pois || [], grade, uniforms: U, mats, root, capture };
}
