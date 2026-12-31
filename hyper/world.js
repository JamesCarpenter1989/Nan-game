// Loads the baked street (geometry, textures, light) and dresses it in materials that respond to the game's sky, sun and hour.
import { createPlants } from './plants.js';
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { createPacker } from './multi.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createSky } from './sky.js';
import { createPipeline } from './pipeline.js';
import { createCars } from './cars.js';
import { dressPaint } from './carpaint.js';

/* ---------- sun shadows whose edge widens with the distance to whatever casts them (the sun is a disc, not a point) ---------- */
{ const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', a = 'float getSunShadow(';
  if (!C[k].includes('sunSoft(')) C[k] = C[k].replace(a, /* glsl */`
    #if defined( SHADOWMAP_TYPE_PCF )
    float sunSoft( sampler2DShadow sm, float soft, float bias, mat4 M, vec4 wp, float tile ) {
      vec4 q = M * wp; q.xyz /= q.w; if ( q.z > 1.0 || q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 ) return 1.0;
      vec2 k = vec2( length( vec3( M[0][0], M[1][0], M[2][0] ) ), length( vec3( M[0][1], M[1][1], M[2][1] ) ) ); float kz = length( vec3( M[0][2], M[1][2], M[2][2] ) ); q.z += bias;
      vec2 ts = vec2( textureSize( sm, 0 ) ), tx = 1.0 / ts; float tw = ts.y / ts.x; /* tiles are square: their number follows from the picture's shape, never written down twice */ vec2 lo = vec2( tile * tw, 0.0 ) + tx * 2.0, hi = vec2( ( tile + 1.0 ) * tw, 1.0 ) - tx * 2.0; if ( q.x < lo.x || q.x > hi.x ) return 1.0; float phi = 0.7, tanA = 0.0047 * soft;
      // how far away is the thing in the way? ask the depth map at growing distances
      float d = 0.0, prev = 0.0, occ0 = 0.0; for ( int i = 0; i < 4; i ++ ) { float D = i == 0 ? 0.25 : i == 1 ? 1.6 : i == 2 ? 5.0 : 11.0; vec2 r = max( D * tanA * 1.8 * k, tx * 2.4 ); float o = 0.0;
        for ( int j = 0; j < 5; j ++ ) o += 1.0 - texture( sm, vec3( clamp( q.xy + vogelDiskSample( j, 5, phi + float( i ) ) * r, lo, hi ), q.z - D * kz ) ); o /= 5.0; d += o * ( D - prev ); prev = D; occ0 += o; }
      if ( occ0 < 0.001 ) return 1.0; if ( occ0 > 3.999 ) return 0.0;
      vec2 r = max( min( d, 14.0 ) * tanA * k, tx * 2.1 ); float s = 0.0; int n = int( clamp( max( r.x / tx.x, r.y / tx.y ) * 2.6, 14.0, 28.0 ) ); for ( int j = 0; j < 28; j ++ ) { if ( j >= n ) break; s += texture( sm, vec3( clamp( q.xy + vogelDiskSample( j, n, phi ) * r, lo, hi ), q.z - max( r.x / k.x, 0.0 ) * 0.25 * kz ) ); } return s / float( n ); }
    #endif
    ` + a).replace(/float cascadeShadow = getShadow\([\s\S]*?shadowWorldPosition\s*\);/, `float cascadeShadow = 1.0;
          #if defined( SHADOWMAP_TYPE_PCF )
            cascadeShadow = mix( 1.0, sunSoft( shadowMap, sunLightShadow.shadowRadius, sunLightShadow.shadowBias, sunShadowMatrix[ cascadeOffset + i ], shadowWorldPosition, cascade.w ), sunLightShadow.shadowIntensity );
          #endif`);
  if (!C[k].includes('cascadeShadow = 1.0')) console.warn('hyper: soft shadow patch missed'); }

/* ---------- edges: the picture is smoothed (4 samples a pixel) before the camera squeezes sky and shade into one range, so a bright sky used to swallow a thin
   dark wire and a single sunlit sample lit a whole pixel. While the main picture is drawn (fogNear says so) every material writes c / (1 + max c); pipeline.js undoes it. ---------- */
{ const C = THREE.ShaderChunk; if (!C.fog_fragment.includes('8.5e4')) C.fog_fragment = '#ifdef USE_FOG\n if ( fogNear > 8.5e4 ) { vec3 sq_ = clamp( gl_FragColor.rgb, 0.0, 6e4 ); gl_FragColor.rgb = sq_ / ( 1.0 + max( sq_.r, max( sq_.g, sq_.b ) ) ); } else {\n' + C.fog_fragment.replace('#ifdef USE_FOG', '').replace(/#endif\s*$/, '') + '\n }\n#endif\n'; }

const V3 = THREE.Vector3, C3 = THREE.Color, clamp = THREE.MathUtils.clamp;
const LEAF = (m) => m.startsWith('leaf_');

export async function loadWorld(ctx, env, o) {
  const { scene, renderer } = ctx, T0 = performance.now();
  const J = await (await fetch(o.base + 'scene.json')).json();
  // The street is baked in pieces. Piece 0 is the station corner; the next one carries Mahawong Road on to the west and replaces the plain stand-in houses that used to close it off.
  const TB = o.texBase || o.base; // where the shared textures and vehicles live
  const B2 = J.alone ? null : new URLSearchParams(location.search).get('piece') === '0' ? null : o.base2 || o.base + 'mw/', J2 = B2 ? await fetch(B2 + 'scene.json').then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  // piece 3 goes past the junction and up Montien Road to Local Bean
  const B3 = J2 && new URLSearchParams(location.search).get('piece') !== '1' ? o.base3 || o.base + 'm2/' : null, J3 = B3 ? await fetch(B3 + 'scene.json').then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  if (J3) for (const e of J3.meshes) if (e.mat === 'signs2') e.mat = 'signs3'; // each stretch has its own printed signs
  // piece 4 turns left at the junction and follows Ropmueang Road to the corner shop
  const B4 = J3 && new URLSearchParams(location.search).get('piece') !== '2' ? o.base4 || o.base + 'm3/' : null, J4 = B4 ? await fetch(B4 + 'scene.json').then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  if (J4) for (const e of J4.meshes) if (e.mat === 'signs2') e.mat = 'signs4';
  // piece 5 is the road home: north round the bend, up to the crossroads and along the lane. His own house, garden and wood stand at the end of it
  const B5 = J4 && new URLSearchParams(location.search).get('piece') !== '3' ? o.base5 || o.base + 'm4/' : null, J5 = B5 ? await fetch(B5 + 'scene.json').then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  if (J5) for (const e of J5.meshes) if (e.mat === 'signs2') e.mat = 'signs5';
  // the side streets: what you see through every gap on the way, a part for each stretch. They bring geometry and light only, no ground of their own. sD is a road to ride: the lane past his drive to the crossroads with the corner shop and the laundry
  const JS = J5 && new URLSearchParams(location.search).get('side') !== '0' ? await Promise.all(['sA', 'sB', 'sC', 'sD', 'sE'].map(async (n) => { const b = o.base + n + '/', j = await fetch(b + 'scene.json').then((r) => (r.ok ? r.json() : null)).catch(() => null); if (j) for (const e of j.meshes) if (e.mat === 'signs2') e.mat = n === 'sA' ? 'signs8' : n === 'sD' ? 'signs9' : n === 'sE' ? 'signs10' : 'signs6'; return j && [j, b]; })) : [];
  const inBoxes = (B, x, z, y = 0) => { for (const b of B || []) if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && !(b.length > 4 && y > b[4])) return true; return false; }, oldWire = (x, z) => x > -10.4 && x < 7.5 && Math.abs((x + 10.95) * 0.5057 - (z + 351.9) * 0.8627) < 1.5; // the wires that hung from the old corner pole
  const sideOf = (K) => (K === J || K === J2 ? JS[0] : K === J3 || K === J4 ? JS[1] : K === J5 ? JS[2] : null)?.[0], cutOut = (S, x, z, y = 0) => { if (JE && S === JS[0]?.[0] && inBoxes(JE.cut, x, z, y)) return true; for (const b of S.cut) if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && !(b.length > 4 && y > b[4])) return true; return false; }, treeOut = (S, x, z) => { for (const b of S.tcut || []) if (x > b[0] - 4.5 && x < b[1] + 4.5 && z > b[2] - 4.5 && z < b[3] + 4.5) return true; return false; };
  const BH = J5 ? o.baseH || o.base + 'hs/' : null, JH = BH ? await fetch(BH + 'scene.json').then((r) => (r.ok ? r.json() : null)).catch(() => null) : null, H = J.alone ? J : JH; // H = his house, wherever it is
  // the edge of his land, and how the ground levels out towards it
  const LAND = [[-424.5, -728.2], [-415, -730], [-394, -734.3], [-373, -739], [-349, -750.5], [-318, -765], [-300, -773], [-288, -748], [-283, -722], [-302, -689], [-336, -670], [-352, -669], [-380, -676], [-412, -681], [-427, -698], [-428, -716]];
  const landD = (x, z) => { let d = 1e9, inn = false; for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) { const [a, b] = LAND[i], [c, e] = LAND[j], vx = c - a, vz = e - b, t = Math.max(0, Math.min(1, ((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz))), q = Math.hypot(x - a - vx * t, z - b - vz * t); if (q < d) d = q; if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) inn = !inn; } return inn ? d : -d; }; // metres inside (+) or outside (-)
  const LAWN = [[-359.5, -743.77], [-360.5, -743.6], [-361, -743.4], [-363, -742.65], [-366, -741.55], [-370, -740.25], [-374, -739.05], [-376.01, -738.5]]; // edge of the slabs along his lawn, west of the drive
  const DIRT = [[-458, -653.8], [-463, -651.2], [-484, -644], [-491, -640.6], [-512, -632.2], [-530, -624.5], [-545, -617]]; // the dirt lane, its concrete is 1.9 m to each side
  const beside = (L, x, z) => { let b = 1e9, r = null; for (let i = 0; i < L.length - 1; i++) { const [x0, z0] = L[i], vx = L[i + 1][0] - x0, vz = L[i + 1][1] - z0, l = Math.hypot(vx, vz), t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / (l * l))), dx = x - x0 - vx * t, dz = z - z0 - vz * t, d = Math.hypot(dx, dz); if (d < b) { b = d; r = [d * Math.sign(vx * dz - vz * dx), vx / l, vz / l]; } } return r; }; // metres to one side (+ is the house's side of the lane) and which way the line runs
  const level = (d) => { const k = Math.max(0, Math.min(1, d / 13)); return k * k * (3 - 2 * k); };
  // the river terrace: Mahawong climbs 3 m on its way to the lane, and his house stands up there
  const HL = J5?.hill, hillAt = (x, z) => { if (!HL) return 0; const a = (x - HL.x0) / HL.c, b = (z - HL.z0) / HL.c; if (!(a >= 0 && b >= 0 && a < HL.nx - 1 && b < HL.nz - 1)) return 0; const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * HL.nx + i, D = HL.d; return ((D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + HL.nx] * (1 - u) + D[k + HL.nx + 1] * u) * v) / 1000; };
  const HY = JH ? hillAt(JH.walk.o[0], JH.walk.o[1]) : 0; if (JH) { const W = JH.walk; W.y0 = HY; for (const f of W.floors) f[4] += HY; for (const f of [...W.ramps, ...W.walls]) { f[4] += HY; f[5] += HY; } }
  const wild = (x, z, d) => x > -345 && z > -736 && (z > -669 || x > -283) && d > -80, gridE = (K, x, z) => gridH(K, Math.max(K.ground[0] + 1, Math.min(K.ground[1] - 1, x)), Math.max(K.ground[2] + 1, Math.min(K.ground[3] - 1, z))); // nobody has built behind and beside his land: his wood carries on there
  const landY = (x, z, d) => { const k = level(d), h = hillAt(x, z); return h + (HY - h) * k; }; // level round the house, following the terrace at the edge
  const onLand = (x, z) => !!JH && x > -430 && x < -281 && z > -775 && z < -667 && landD(x, z) > 0;
  const gridH = (K, x, z) => { const G = K.hg, fx = (x - K.ground[0]) / G.c - 0.5, fz = (z - K.ground[2]) / G.c - 0.5; if (!(fx >= 0 && fz >= 0 && fx < G.nx - 1 && fz < G.nz - 1)) return 0; const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * G.nx + i, D = G.d; return ((D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + G.nx] * (1 - u) + D[k + G.nx + 1] * u) * v) / 100; };
  // the east side of the Phakong crossing: Mahawong runs straight on there
  const BE = J5 && new URLSearchParams(location.search).get('east') !== '0' ? o.base + 'm5/' : null, JE = BE ? await fetch(BE + 'scene.json').then((r) => (r.ok ? r.json() : null)).catch(() => null) : null; if (JE) for (const e of JE.meshes) if (e.mat === 'signs2') e.mat = 'signs7';
  const more = [[J2, B2], [J3, B3], [J4, B4], [J5, B5], [JE, BE]].filter((q) => q[0]);
  const along = (x, z) => -0.8862 * (x + 42.8) - 0.4633 * (z + 359.3), across = (x, z) => -0.4633 * (x + 42.8) + 0.8862 * (z + 359.3), drift = (q) => -1.3 + Math.max(0, q - 10) * 0.0148; // Mahawong Road: metres along it, metres across it, its true middle
  const old = (x, z, w = 47) => J2 && along(x, z) > 19.6 && Math.abs(across(x, z)) < w, old2 = (x, z) => { if (!J3) return false; const q = along(x, z), v = across(x, z); return q > (v > 0 ? 207.5 : 217) && Math.abs(v) < 90; }, old3 = (x, z) => along(x, z) > 218.3 && across(x, z) < -8, rop = (x, z) => [(x + 323) * -0.6605 + (z + 501.4) * 0.7508, (x + 323) * -0.7508 + (z + 501.4) * -0.6605], /* Ropmueang: metres from the junction, metres right of its middle */ far4 = (x, z) => x < -322.5 && z < -345, m2b4 = (x, z) => { const [a, b] = rop(x, z); return a > 16.6 && b < -5; }, wire4 = (x, z) => rop(x, z)[1] > 1.2 && x < -316, road5 = (x, z) => (x < -343.8 && z < -523) || (x < -366.6 && z < -519.9) || (x < -340 && z < -538.5) || (x > -337.6 && x < -333 && z < -541.8) || z < -546, wood5 = (x, z) => (x < -344 && z < -526) || (x < -370 && z < -517) || z < -546, line5 = (x, z) => z < -516 && x < -325, inG = (g, x, z) => x > g[0] && x < g[1] && z > g[2] && z < g[3];
  const cutBy = (a) => [0, 1, 2, 3, 4].map((i) => (a[i] ? new THREE.Vector4(a[i].ground[0] + 0.05, a[i].ground[1] - 0.05, a[i].ground[2] + 0.05, a[i].ground[3] - 0.05) : new THREE.Vector4(1, 0, 1, 0))); // where the next pieces have their own ground
  const sky = await createSky(ctx, env, o.sky || './hyper/assets/', o.low), S = sky.S, probe = new Uint8Array(await (await fetch(o.base + 'probe.bin')).arrayBuffer());
  await MeshoptDecoder.ready; try { MeshoptDecoder.useWorkers(4); } catch (e) { /* no workers: it unpacks here instead */ }
  const aniso = Math.min(o.low ? 4 : 16, renderer.capabilities.getMaxAnisotropy());

  /* ---------- shared uniforms: everything baked is relative and scaled here by the hour ---------- */
  const U = { uHP: { value: new V3() }, uHD: { value: new V3(0, 0, -1) }, uHI: { value: 0 },
    uSky: { value: new C3() }, uSun: { value: new C3() }, uSunW: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 }, uSpec: { value: 1 }, uPxl: { value: 0.001 },
    uSkyZ: { value: S.lobZ }, uSkyW: { value: S.lobW }, uSkyE: { value: S.lobE }, uSW: { value: new THREE.Vector4() }, uSW5: { value: 0 }, uHole: { value: [0, 1].map((i) => new THREE.Vector4(...(J.holes?.[i] || [1, 0, 1, 0]))) }, uLa: { value: 0 }, uLb: { value: 0 }, uSign: { value: 0 }, uDamp: { value: 0 }, uGLD: { value: null }, uLP: { value: Array.from({ length: 10 }, () => new V3()) }, uLC: { value: Array.from({ length: 10 }, () => new V3()) },
    uGL0: { value: null }, uGL1: { value: null }, uGL2: { value: null }, uGL3: { value: null }, uGR: { value: new THREE.Vector4(...J.ground) }, uCut: { value: cutBy([J2, J3, J4, J5, JE]) }, uTurn: { value: 0 }, uLand: { value: LAND.map((q) => new THREE.Vector2(...q)) }, uLandOn: { value: JH ? 1 : 0 }, uBo: { value: 1 }, uHouse: { value: new THREE.Vector4(...(H ? [...H.walk.o, Math.cos(H.walk.a), Math.sin(H.walk.a)] : [0, 0, 1, 0])) }, uWho: { value: new THREE.Vector4(0, 0, 0, -1) }, uIn: { value: new THREE.Vector4(...(H?.walk.inside || [1, 0, 1, 0])) },
  };

  o.light?.(U); // the bike and the rider only need the light to begin: they load while the streets are being built
  /* ---------- textures ---------- */
  const ktx = new KTX2Loader().setTranscoderPath(new URL('../vendor/addons/libs/basis/', import.meta.url).href).detectSupport(renderer);
  const tl = new THREE.TextureLoader(), texCache = {};
  let done = 0, total = 1; const step = () => { done++; o.progress?.(Math.min(1, done / total)); };
  const tex = (name, srgb, clampUV) => texCache[name] ||= (async () => {
    total++;
    const t = o.dev ? await tl.loadAsync(TB + 'tex/' + name + (/^(signs[023456789]?|chain|leaf_.*)_c$/.test(name) ? '.png' : '.jpg')) : await ktx.loadAsync(TB + 'tex/' + name + '.ktx2');
    if (o.dev) t.flipY = false;
    t.wrapS = t.wrapT = clampUV ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; step(); return t;
  })();
  // big pictures are unpacked away from the main thread and handed to the graphics chip one by one, then let go: all of them at once used to freeze the start for seconds
  let picsOpen = 0; const picsWait = [], unpackPic = async (url, ready) => { if (picsOpen >= 4) await new Promise((r) => picsWait.push(r)); else picsOpen++; try { return await (async () => { if (typeof createImageBitmap !== 'function') throw new Error('none'); const pic = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(pic); t.flipY = false; ready(t); t.needsUpdate = true; renderer.initTexture(t); t.image = { width: pic.width, height: pic.height }; pic.close(); t.source.dataReady = false; return t; })().catch(async (e) => { console.warn('picture', url, e); const t = await tl.loadAsync(url); t.flipY = false; ready(t); t.needsUpdate = true; return t; }); } finally { const w = picsWait.shift(); if (w) w(); else picsOpen--; } }; // four at a time: unpacked they are up to 64 MB each
  const flat = (t) => { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.anisotropy = 1; }, sun = /gl_sun/; // the light for other hours stays packed until its hour comes
  const maskPic = async (b0) => { total++; const t = await unpackPic(b0 + 'mask.webp', (q) => { q.generateMipmaps = true; q.minFilter = THREE.LinearMipmapLinearFilter; q.magFilter = THREE.LinearFilter; q.anisotropy = aniso; }); step(); return t; };
  const plain = async (name, b0 = o.base) => { total++; let t; if (sun.test(name)) { t = await tl.loadAsync(b0 + name); t.flipY = false; flat(t); } else t = await unpackPic(b0 + name, flat); step(); return t; };

  /* ---------- shader patch ---------- */
  const PARS = /* glsl */`
    uniform vec3 uSky, uSun; uniform float uSunW, uNight, uSpec, uSign, uHI; uniform vec3 uHP, uHD; uniform vec3 uMean; uniform float uCon;
    varying vec3 vW; varying vec4 vAux; varying vec3 vTint; varying float vWire;
    float sq(float x) { return x * x; }`;
  const LIT = /* glsl */`
    { // baked light for the hour: bkD = sky and sun bounce, bkL = lamps
      irradiance = bkD + bkL; float amt = dot(bkD, vec3(0.333)) / max(dot(uSky, vec3(0.333)), 1e-4);
      float so = clamp(pow(bkVis + 0.05, 0.75) * 1.05, 0.0, 1.0); so = max(mix(so, 1.0, 0.05), min(amt * 0.8, 0.5));
      #ifdef LOCALENV
        so = 1.0;
      #endif
      radiance = radiance * so * uSpec + bkL * 0.14; if (!(radiance.r + radiance.g + radiance.b < 1e4)) radiance = vec3(0.0);
    if (uHI > 0.0) { vec3 hL = uHP - vW; float hd = dot(hL, hL); if (hd < 4900.0) { hd = sqrt(hd); hL /= hd; float hc = dot(-hL, uHD); if (hc > 0.605) { float hN = dot(normal, (viewMatrix * vec4(hL, 0.0)).xyz);
      #ifdef LEAFY
        hN = abs(hN) * 0.8 + 0.1;
      #endif
      hN = saturate(hN); float w1 = 1.0 - pow(hd / 70.0, 4.0), w2 = max(1.0 - pow(hd / 24.0, 4.0), 0.0); irradiance += vec3(1.0, 0.651, 0.356) * uHI * hN * (98.0 * pow(hd, -1.25) * w1 * w1 * smoothstep(0.896, 1.0, hc) + 110.0 / (hd * hd + 0.05) * w2 * w2 * smoothstep(0.605, 1.0, hc)); } } } // his headlight, worked out only where it shines
    }`;
  /* Leaves have a paint of their own. A leaf is a few dots wide, yet each of its dots used to be worked out like a car door: bumps, reflections, ten looks at the shadow
     picture. Now all light is worked out once for each corner of a leaf (sky, lamps, sun with its shadow, sun shining through, a waxy glint, the headlight) and a dot only looks up its colour. */
  const oldLeaf = o.low || new URLSearchParams(location.search).get('leaf') === 'old', noShadow = new THREE.DepthTexture(1, 1); noShadow.compareFunction = THREE.LessEqualCompare; noShadow.type = THREE.UnsignedIntType; noShadow.minFilter = noShadow.magFilter = THREE.LinearFilter; noShadow.needsUpdate = true;
  const LU = { uLM: { value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()] }, uLC4: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, tLS: { value: noShadow }, uLK: { value: new V3() }, uLKC: { value: new V3() }, uLB: { value: 0 } };
  function leafLight() { const l = env.sunCascades, s = l?.shadow; if (!s) return; for (let i = 0; i < 3; i++) { LU.uLM.value[i] = s.getMatrix(i); LU.uLC4.value[i] = s._cascadeData[i]; } LU.tLS.value = s.map?.depthTexture || noShadow; LU.uLB.value = s.bias; LU.uLK.value.copy(l.position).normalize(); LU.uLKC.value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity); }
  const LEAF_V = /* glsl */`
    { vec3 N = normalize(normal), Vd = normalize(cameraPosition - vW); vec3 bk = max(vDay, 0.0) + uSky * 0.012, bl = max(vLamp, 0.0) * mix(0.12, 1.0, clamp(aux.w, 0.0, 1.0));
      float sh = 1.0, dl = dot(N, uLK); float vd = -(viewMatrix * vec4(vW, 1.0)).z; int c = vd < uLC4[0].z ? 0 : 1; if (vd < uLC4[1].y) { vec4 q = uLM[c] * vec4(vW + N * 0.045, 1.0); q.z += uLB; if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 && q.z <= 1.0) sh = textureLod(tLS, vec3(q.xy, q.z), 0.0); if (c == 0 && sh > 0.0) { q = uLM[2] * vec4(vW + N * 0.07, 1.0); q.z += uLB; vec4 b = uLC4[2]; if (q.x > b.x && q.y > b.y && q.x < b.z && q.y < b.w && q.z <= 1.0) sh *= textureLod(tLS, vec3(q.xy, q.z), 0.0); } }
      vec3 hl = vec3(0.0); if (uHI > 0.0) { vec3 h = uHP - vW; float hd = dot(h, h); if (hd < 4900.0) { hd = sqrt(hd); h /= hd; float hc = dot(-h, uHD); if (hc > 0.605) { float hN = abs(dot(N, h)) * 0.8 + 0.1, w1 = 1.0 - pow(hd / 70.0, 4.0), w2 = max(1.0 - pow(hd / 24.0, 4.0), 0.0); hl = vec3(1.0, 0.651, 0.356) * uHI * hN * (98.0 * pow(hd, -1.25) * w1 * w1 * smoothstep(0.896, 1.0, hc) + 110.0 / (hd * hd + 0.05) * w2 * w2 * smoothstep(0.605, 1.0, hc)); } } }
      vec3 K = uLKC * sh, base = bk + bl + hl, thr = vec3(0.95, 1.20, 0.34) * 0.62; float lw = aux.y * (1.0 - smoothstep(0.02, 0.55, vW.y)) * 0.5; vTn = mix(vTint, vTint * vec3(0.52, 0.47, 0.36), lw) * 0.31831;
      vLF = base + K * (saturate(dl) + saturate(-dl * 0.85 + 0.18) * thr); vLR = base + K * (saturate(-dl) + saturate(dl * 0.85 + 0.18) * thr);
      vec3 H = normalize(uLK + Vd); float r = clamp(uRough * aux.x * 2.0, 0.04, 1.0), a2 = r * r * r * r, nh = dot(N, H), lh = dot(uLK, H), d = nh * nh * (a2 - 1.0) + 1.00001; vSp = K * (abs(dl) * step(0.0, dl * dot(N, Vd)) * 0.04 * 0.31831 * min(a2 / (max(0.1, lh * lh) * (r + 0.5) * 4.0 * d * d), 40.0)) + (bk + bl) * 0.012; }`;
  function leafPaint(m, rough) { const before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); Object.assign(s.uniforms, LU, { uRough: { value: rough } });
      s.vertexShader = s.vertexShader.replace('varying vec3 vW, vTint, vDay, vLamp; varying vec4 vAux; varying float vVis;', 'vec3 vW, vTint, vDay, vLamp; vec4 vAux; float vVis; varying vec3 vTn, vLF, vLR, vSp; uniform mat4 uLM[3]; uniform vec4 uLC4[3]; uniform highp sampler2DShadow tLS; uniform vec3 uLK, uLKC, uSky, uHP, uHD; uniform float uLB, uHI, uRough;').replace('varying float vWire;', '').replace('#include <project_vertex>', LEAF_V + '\n#include <project_vertex>');
      s.fragmentShader = s.fragmentShader0.replace('#include <common>', '#include <common>\nvarying vec3 vTn, vLF, vLR, vSp;').replace('#include <map_fragment>', '{ vec4 tx = texture2D(map, vMapUv); diffuseColor = vec4(tx.rgb * vTn, tx.a); }').replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', 'vec3 outgoingLight = diffuseColor.rgb * (gl_FrontFacing ? vLF : vLR) + vSp;'); };
    const key = m.customProgramCacheKey; m.customProgramCacheKey = () => key() + 'lite'; }
  function patch(m, kind, mat) {
    m.onBeforeCompile = (s) => { s.fragmentShader0 = s.fragmentShader;
      Object.assign(s.uniforms, U, { uMean: { value: new V3(...(mat.mean || [1, 1, 1])) }, uCon: { value: mat.con ?? 1 } });
      s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
        attribute vec4 tint, aux, b0, b1, b2, b3, b4; varying vec3 vW, vTint, vDay, vLamp; varying vec4 vAux; varying float vVis; uniform float uBo, uTime, uSW5, uLa, uLb, uPxl; varying float vWire; uniform vec4 uSW, uHouse, uIn; uniform vec3 uSkyZ, uSkyW, uSkyE, uSun;`)
        .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        vTint = tint.rgb * tint.rgb; vAux = aux; vVis = b0.a;
        vDay = b0.rgb * b0.rgb * 1.5 * (uSkyZ * b3.a + uSkyW * b4.a + uSkyE * max(0.0, 1.0 - b3.a - b4.a)) + (dot(b1 * b1, uSW) + b2.r * b2.r * uSW5) * b2.gba * b2.gba * uSun;
        #ifdef LEAFY
          { vec3 v0 = b0.rgb * b0.rgb * 1.5; vDay = vDay * 1.35 + 0.16 * exp(-5.0 * dot(v0, vec3(0.333))) * (0.5 * uSkyZ + 0.25 * uSkyW + 0.25 * uSkyE + 0.03 * uSun); } // leaves pass light on: deep shade is dark green, never black
        #endif
        float uBx = 1.0;
        #ifdef SHADE
          { vec2 hq = (modelMatrix * vec4(transformed, 1.0)).xz - uHouse.xy; hq = vec2(uHouse.z * hq.x - uHouse.w * hq.y, uHouse.w * hq.x + uHouse.z * hq.y); float ou = 1.0 - step(uIn.x, hq.x) * step(hq.x, uIn.y) * step(uIn.z, hq.y) * step(hq.y, uIn.w); ou *= 1.0 - smoothstep(52.0, 66.0, length(hq * vec2(0.86, 1.0) + vec2(6.0, 0.0))); uBx = mix(1.0, uBo, step(uIn.x - 6.0, hq.x) * step(hq.x, uIn.y + 6.0) * step(uIn.z - 6.0, hq.y) * step(hq.y, uIn.w + 6.0)); vec3 v0 = b0.rgb * b0.rgb * 1.5; vDay += ou * 0.20 * exp(-4.0 * dot(v0, vec3(0.333))) * (0.5 * uSkyZ + 0.25 * uSkyW + 0.25 * uSkyE + 0.035 * uSun) * vec3(1.03, 1.02, 0.86);
            /* just inside his front door hardly any daylight was worked out, and by day the eye is set for the garden: door and hall were black */ float hall = smoothstep(0.7, 1.7, hq.x) * (1.0 - smoothstep(4.0, 4.8, hq.x)) * smoothstep(-4.6, -3.9, hq.y) * (1.0 - smoothstep(-1.6, -0.6, hq.y)) * step(${(HY + 0.2).toFixed(2)}, (modelMatrix * vec4(transformed, 1.0)).y); hall *= clamp((uBo - 1.0) / 1.6, 0.0, 1.0); /* nothing at night, once the lamps are on */ vDay += hall * exp(-4.0 * dot(v0, vec3(0.333))) * dot(0.5 * uSkyZ + 0.25 * uSkyW + 0.25 * uSkyE + 0.035 * uSun, vec3(0.25, 0.6, 0.15)) * vec3(1.08, 1.0, 0.86); }
        #endif
        vLamp = (b3.rgb * b3.rgb * uLa * uBx + b4.rgb * b4.rgb * uLb) * 8.0;
        vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #ifdef WIRE // never thinner than a pixel and a half: widen it and let it fade by the same amount, so far wires turn soft grey and never break up
          { float px = uPxl * length(cameraPosition - vW), r = 0.011, w = max(r, px * 1.05); transformed += normal * (w - r) / length(modelMatrix[0].xyz); vWire = clamp(r / w * 1.15, 0.0, 1.0); }
        #endif
        { float w = aux.z * 0.09; float ph = dot(vW.xz, vec2(0.7, 0.9)); vec3 d = vec3(sin(uTime * 1.3 + ph) + 0.4 * sin(uTime * 3.7 + ph * 3.1), 0.25 * sin(uTime * 2.1 + ph * 2.0), cos(uTime * 1.1 + ph * 1.3)) * w; transformed += d / length(modelMatrix[0].xyz); }`);
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + (kind === 'ground' ? GROUND_PARS : ' varying vec3 vDay, vLamp; varying float vVis;'));
      if (kind === 'ground') f = f.replace('#include <map_fragment>', GROUND_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', GROUND_NORMAL).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + GROUND_LIGHT + LIT);
      else {
        f = f.replace('#include <clipping_planes_pars_fragment>', /* glsl */`#include <clipping_planes_pars_fragment>
          #ifdef BREAK
            float bn(vec2 p) { vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 4375.85); return mix(mix(h.x, h.y, q.x), mix(h.z, h.w, q.x), q.y); }
            vec4 brk(sampler2D t, vec2 u) { float a = bn(vW.xz * 0.83) * 0.65 + bn(vW.xz * 2.1 + 7.0) * 0.35, b = bn(vW.xz * 0.61 + 31.0) * 0.6 + bn(vW.xz * 1.7 + 13.0) * 0.4; return mix(mix(texture2D(t, u), texture2D(t, u * 0.71 + vec2(0.37, 0.61)), smoothstep(0.42, 0.58, a)), texture2D(t, u * 1.27 + vec2(0.13, 0.29)), smoothstep(0.52, 0.66, b)); }
          #endif`).replace('#include <map_fragment>', /* glsl */`
          #ifdef USE_MAP
            #ifdef BREAK
              vec4 tx = brk(map, vMapUv); { float g1 = bn(vW.xz * 0.19), g2 = bn(vW.xz * 0.47 + 5.0); tx.rgb *= mix(vec3(0.80, 0.78, 0.74), vec3(1.14, 1.10, 1.02), g1 * 0.6 + g2 * 0.4); }
            #else
              vec4 tx = texture2D(map, vMapUv);
            #endif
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
          #ifdef WIRE
            diffuseColor.a = vWire;
          #endif
          { float lw = vAux.y * (1.0 - smoothstep(0.02, 0.55, vW.y));
            #if defined(USE_MAP) && !defined(LEAFY)
              float nz = dot(texture2D(map, vW.xz * 0.21 + vW.y * vec2(0.13, 0.4)).rgb, vec3(0.333)) / dot(uMean, vec3(0.333)); lw *= smoothstep(0.75, 1.25, nz + (0.3 - vW.y) * 0.9);
            #endif
            diffuseColor.rgb = max(diffuseColor.rgb, 0.0); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.52, 0.47, 0.36) + vec3(0.012, 0.010, 0.006), lw * 0.5); }`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uSign * clamp(1.0 - vAux.w, 0.0, 1.0);')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * vAux.x * 2.0, 0.04, 1.0);')
          .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n vec3 bkD = max(vDay, 0.0) + uSky * 0.012, bkL = max(vLamp, 0.0); float bkVis = clamp(vVis, 0.0, 1.0); bkL *= mix(0.12, 1.0, clamp(vAux.w, 0.0, 1.0));\n #ifdef USE_ROUGHNESSMAP\n { float mao = mix(1.0, texelRoughness.r, 0.85); bkD *= mao; bkVis *= mao; }\n #endif\n' + LIT);
        if (m.defines?.BREAK !== undefined) f = f.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vNormalMapUv \)/g, 'brk( normalMap, vNormalMapUv )'));
        if (kind === 'line') f = f.replace('#include <alphatest_fragment>', /* glsl */`{ float wr = dot(texture2D(map, vMapUv * 1.7).rgb, vec3(0.333)) / dot(uMean, vec3(0.333)); float wm = dot(texture2D(map, vW.xz * 0.07).rgb, vec3(0.333)) / dot(uMean, vec3(0.333)); if (wr + (wm - 1.0) * 1.2 < 0.50 + vAux.y * 0.50) discard; }`);
        if (kind === 'leaf') f = f.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/, 'float dl = dot( geometryNormal, directLight.direction ); float dotNL = saturate( dl ); vec3 irradiance = dotNL * directLight.color; reflectedLight.directDiffuse += saturate( - dl * 0.85 + 0.18 ) * directLight.color * BRDF_Lambert( material.diffuseColor * vec3( 0.95, 1.20, 0.34 ) ) * 0.62;'));
      }
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'hyper-' + kind + (m.defines?.MACRO ? 'm' : '') + (m.defines?.LOCALENV ? 'l' : '') + (m.defines?.WIRE ? 'w' : '') + (m.defines?.SHADE ? 's' : '') + (m.defines?.BREAK ? 'b' : '');
    return m;
  }

  /* ---------- ground: asphalt, concrete and soil (all three road tiles computed from scratch, matched to Mahawong Road and Phakong) blended by a painted mask, lit by its own light map ---------- */
  const GROUND_PARS = /* glsl */`
    uniform sampler2D tMask, rC, rT, rW, tS, tSn, uGL0, uGL1, uGL2, uGL3, uGLD; uniform vec4 uGR; uniform vec3 uSkyZ, uSkyW, uSkyE, uLP[10], uLC[10]; uniform vec4 uHole[2], uCut[5]; uniform vec2 uLand[16]; uniform float uLandOn; uniform float uDamp, uTurn; float gDamp;
    uniform vec3 mS; float gRough; vec3 gN; float gIn;
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 tileAt(sampler2D t, vec2 u, vec2 o) { return textureGrad(t, u + o, dFdx(u), dFdy(u)).rgb; }`;
  const GROUND_MAP = /* glsl */`
    vec2 gp = vW.xz; if (uLandOn > 0.5 && gp.x > -430.0 && gp.x < -281.0 && gp.y > -775.0 && gp.y < -667.0) { bool ln = false; for (int i = 0; i < 16; i++) { vec2 a = uLand[i], b = uLand[(i + 15) % 16]; if ((a.y > gp.y) != (b.y > gp.y) && gp.x < (b.x - a.x) * (gp.y - a.y) / (b.y - a.y) + a.x) ln = !ln; } if (ln) discard; }
    for (int i = 0; i < 5; i++) if (gp.x > uCut[i].x && gp.x < uCut[i].y && gp.y > uCut[i].z && gp.y < uCut[i].w) discard; for (int i = 0; i < 2; i++) if (gp.x > uHole[i].x && gp.x < uHole[i].y && gp.y > uHole[i].z && gp.y < uHole[i].w) discard; vec2 guv = (gp - uGR.xz) / (uGR.yw - uGR.xz); gIn = step(0.0, guv.x) * step(guv.x, 1.0) * step(0.0, guv.y) * step(guv.y, 1.0);
    vec4 mk = mix(vec4(0.0, 1.0, 0.0, 0.5), texture2D(tMask, clamp(guv, 0.0, 1.0)), gIn);
    vec3 s1 = texture2D(tS, gp / 2.1).rgb;
    // slabs: along Mahawong Road, or square to the forecourt
    vec2 q = gp - vec2(-42.8, -359.3), sd = vec2(-0.8862, -0.4633), vd = vec2(-0.4633, 0.8862); vec2 rp = vec2(dot(q, sd), dot(q, vd)); if (uTurn > 2.5) { q = gp - vec2(-411.0, -640.0); sd = vec2(-0.605, -0.796); vd = vec2(0.796, -0.605); rp = vec2(dot(q, sd), dot(q, vd) - 1.4); } else if (uTurn > 1.5) { q = gp - vec2(-323.0, -501.4); sd = vec2(-0.6605, 0.7508); vd = vec2(-0.7508, -0.6605); rp = vec2(dot(q, sd), dot(q, vd) - 1.4); } else rp.y -= uTurn * max(rp.x - 10.0, 0.0) * 0.0148;
    float onR = step(-6.5, rp.y) * step(rp.y, 3.75) * step(-24.0, rp.x), road = onR; onR = max(onR, uTurn); vec2 ax = onR > 0.5 ? sd : vec2(0.0, 1.0), ay = onR > 0.5 ? vd : vec2(1.0, 0.0); vec2 lp = onR > 0.5 ? rp : gp.yx;
    vec2 cell = onR > 0.5 ? vec2(floor((rp.x + 24.0) / 5.0), road < 0.5 ? floor(rp.y / 4.4) + 9.0 : rp.y < -2.9 ? 0.0 : rp.y < 0.15 ? 1.0 : 2.0) : vec2(floor((gp.y + 336.0) / 5.2), floor((gp.x + 45.0) / 4.6)) + 40.0;
    float id = h21(cell + 0.37), id2 = h21(cell + 7.13);
    vec3 w1 = texture2D(rW, lp / 14.0).rgb - 0.5, w2 = texture2D(rW, lp.yx / 37.0 + 0.3).rgb - 0.5;
    vec2 cu = lp / 2.4; vec3 ct = tileAt(rC, cu, vec2(id, id2)), tt = texture2D(rT, gp / 1.3).rgb;
    // wheels polish two soft bands in each lane: broad and faint, no tyre marks
    float lane = road * (exp(-pow((rp.y + 5.0) / 0.55, 2.0)) + exp(-pow((rp.y + 3.4) / 0.5, 2.0)) + exp(-pow((rp.y + 0.55) / 0.5, 2.0)) + exp(-pow((rp.y - 0.95) / 0.5, 2.0)));
    float tone = (ct.r - 0.5) * 2.0;
    float k = 1.0 + tone * 1.05 + (id - 0.5) * 0.16 + w1.r * 0.62 + w2.g * 0.43 + w1.b * road * 0.13 - lane * (0.6 + w1.g) * 0.12 + (mk.a - 0.5) * 0.35;
    vec3 conc = mix(vec3(0.0700,0.0600,0.0470), vec3(0.3450,0.3000,0.2380), clamp(k * 0.5, 0.0, 1.0));
    conc *= mix(vec3(1.0), vec3(1.03, 1.0, 0.95), clamp((id2 - 0.5) * 2.0, -1.0, 1.0));
    float tk = 1.0 + (tt.r - 0.5) * 2.0 * 0.95 + w1.r * 0.35 + w2.g * 0.3 + (mk.a - 0.5) * 0.4; vec3 asph = vec3(0.0520,0.0525,0.0540) * max(tk, 0.15);
    float eC = smoothstep(0.40, 0.60, mk.r + (tt.r - 0.5) * 0.35), eS = step(0.02, mk.g) * smoothstep(0.38, 0.62, mk.g + (dot(s1, vec3(0.333)) / dot(mS, vec3(0.333)) - 1.0) * 0.22);
    vec3 gc = mix(asph, conc, eC); { float gv = smoothstep(0.75, 1.2, dot(texture2D(tS, gp / 37.0).rgb, vec3(0.333)) / dot(mS, vec3(0.333))); gc = mix(gc, s1 * mix(mix(vec3(0.30, 0.56, 0.20), vec3(0.62, 0.72, 0.42), gv), vec3(0.95, 0.95, 0.9), gIn), eS); } gc *= mix(vec3(1.0), vec3(0.50, 0.48, 0.46), mk.b);
    vec3 ns = texture2D(tSn, gp / 2.1).xyz * 2.0 - 1.0; vec2 cs = (ct.gb * 2.0 - 1.0) * 0.90, ts = (tt.gb * 2.0 - 1.0) * 0.80; vec2 cw = ax * cs.x + ay * cs.y;
    gN = normalize(mix(vec3(mix(ts, cw, eC), 1.0), ns, eS));
    float rc = 0.5 + tone; gRough = clamp(mix(mix(0.80 + (tt.r - 0.5) * 0.25, 0.84 - lane * 0.10 - tone * 0.08, eC), 0.95, eS) - mk.b * 0.3, 0.2, 1.0);
    { float w = smoothstep(0.62, 0.26, mk.a + w1.r * 0.25 + w1.g * 0.35 + tone * 0.22) * 0.6; gDamp = uDamp * w * (1.0 - eS); gRough = mix(gRough, 0.34, gDamp); gc *= 1.0 - 0.42 * gDamp; gN.xy *= 1.0 - 0.8 * gDamp; }
    diffuseColor.rgb = gc;`;
  const GROUND_NORMAL = /* glsl */`{ vec3 wn = normalize(vec3(gN.x, gN.z, gN.y)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`;
  const GROUND_LIGHT = /* glsl */`
    vec2 lu = clamp(guv, 0.001, 0.999); vec3 q0 = texture2D(uGL0, lu).rgb, q1 = texture2D(uGL1, lu).rgb, q2 = texture2D(uGL2, lu).rgb, q3 = texture2D(uGL3, lu).rgb, qd = texture2D(uGLD, lu).rgb;
    vec3 bk0 = mix(vec3(0.95), q0 * q0 * 1.5, gIn), bkD = bk0 * mix(uSky, uSkyZ * qd.g + uSkyW * qd.b + uSkyE * max(0.0, 1.0 - qd.g - qd.b), gIn) + mix(q1 * q1, q2 * q2, uSunW) * uSun * gIn, bkL = q3 * q3 * 4.0 * uNight * gIn; float bkVis = mix(1.0, qd.r, gIn); bkD += 0.22 * exp(-3.0 * dot(bkD, vec3(0.333))) * (0.6 * uSkyZ + 0.2 * uSkyW + 0.2 * uSkyE + 0.05 * uSun) * vec3(1.06, 1.0, 0.9) * gIn; // walls and trees along the street throw some light back into the shade
    { // the lamps mirrored in the slab: long soft glints, sharp where it is damp or polished
      vec3 V = normalize(cameraPosition - vW), Nw = normalize(vec3(gN.x, gN.z, gN.y)); Nw = normalize(mix(vec3(0.0, 1.0, 0.0), Nw, 0.5)); float a = max(gRough * gRough, 0.03), a2 = a * a, nv = max(dot(Nw, V), 0.02);
      for (int i = 0; i < 5; i++) { vec3 l = uLP[i] - vW; float d2 = dot(l, l); l *= inversesqrt(d2); vec3 h = normalize(l + V); float nl = max(dot(Nw, l), 0.0), nh = max(dot(Nw, h), 0.0), q = nh * nh * (a2 - 1.0) + 1.0; float D = a2 / (3.14159 * q * q), F = 0.04 + 0.96 * pow(1.0 - max(dot(h, V), 0.0), 5.0), G = 0.5 / mix(2.0 * nl * nv, nl + nv, a);
        reflectedLight.directSpecular += uLC[i] / (d2 + 0.3) * min(D * F * G * nl, 40.0) * smoothstep(0.0, 0.02, dot(bkL, vec3(0.333))) * gIn; } }`;

  /* ---------- materials ---------- */
  const mats = {}, loads = [];
  const emissive = { bulb: [0xffb060, 9, 0.25], lampw: [0xe8f0ff, 7, 0.25], paper: [0xffb040, 1.2, 0.02] };
  function material(name) {
    if (mats[name]) return mats[name];
    const leaf = LEAF(name), d = J.mats[name] || J2?.mats[name] || (name === 'signs3' && { ...J3.mats.signs2, set: 'signs3' }) || (name === 'signs4' && { ...J4.mats.signs2, set: 'signs4' }) || (name === 'signs5' && { ...J5.mats.signs2, set: 'signs5' }) || J3?.mats[name] || J4?.mats[name] || J5?.mats[name] || H?.mats[name] || (name === 'signs7' && { ...JE.mats.signs2, set: 'signs7' }) || JE?.mats[name] || (/^signs([689]|10)$/.test(name) && { ...(JS.find((q) => q)[0].mats.signs2), set: name }) || JS.reduce((a, q) => a || q?.[0].mats[name], null) || { set: name, con: 1, nor: 0.8, rough: 1, metal: 0 }, t = J.tex[d.set] || J2?.tex[d.set] || (d.set === 'signs3' && J3.tex.signs2) || (d.set === 'signs4' && J4.tex.signs2) || (d.set === 'signs5' && J5.tex.signs2) || J3?.tex[d.set] || J4?.tex[d.set] || J5?.tex[d.set] || H?.tex[d.set] || (d.set === 'signs7' && JE.tex.signs2) || JE?.tex[d.set] || (/^signs([689]|10)$/.test(d.set) && JS.find((q) => q)[0].tex.signs2) || JS.reduce((a, q) => a || q?.[0].tex[d.set], null) || {};
    const car = !o.low && (name === 'carpaint' || name === 'carglass'), lite = leaf && !oldLeaf, m = lite ? new THREE.MeshBasicMaterial() : new (car ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ roughness: d.rough, metalness: d.metal, envMapIntensity: 1 });
    m.shadowSide = THREE.DoubleSide; m.name = name; if (name === 'mud') m.roughness *= 1.6; /* dry earth: its picture made it shine like snow under a low moon */ m.defines = lite ? {} : { STANDARD: '' }; if (H) m.defines.SHADE = ''; if (car) Object.assign(m.defines, { PHYSICAL: '', BAKED: '' });
    if (d.set) {
      const signs = d.set === 'signs' || d.set === 'signs2' || d.set === 'signs3' || d.set === 'signs4' || d.set === 'signs5' || d.set === 'signs6' || d.set === 'signs8' || d.set === 'signs9' || d.set === 'signs0' || d.set === 'signs10' || d.set === 'signs7' || d.set === 'chain';
      if (!signs && !leaf) m.defines.MACRO = ''; if (H && /^(mud|grass|soil)/.test(name)) m.defines.BREAK = '';
      if (leaf) m.defines.LEAFY = '';
      loads.push(tex(d.set + '_c', true).then((x) => { m.map = x; m.needsUpdate = true; }));
      if (!signs && !o.low && !lite) loads.push(tex(d.set + '_n').then((x) => { m.normalMap = x; m.normalScale.set(d.nor, d.nor); m.needsUpdate = true; }));
      if (!signs && !leaf) loads.push(tex(d.set + '_o').then((x) => { m.roughnessMap = x; m.needsUpdate = true; }));
      if (signs || leaf) { m.alphaTest = leaf ? 0.38 : 0.5; m.side = leaf || d.set === 'chain' ? THREE.DoubleSide : THREE.FrontSide; if (!o.low) m.alphaToCoverage = true; }
    }
    if (['carpaint', 'carglass', 'glass', 'chrome', 'tilew'].includes(name)) m.defines.LOCALENV = '';
    if (name === 'glass') { m.transparent = true; m.opacity = 0.42; m.roughness = 0.06; m.depthWrite = false; }
    if (name === 'crack') { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.transparent = true; m.opacity = 0.72; m.depthWrite = false; }
    if (name === 'line') { m.polygonOffset = true; m.polygonOffsetFactor = -2; }
    if (['signs', 'chain', 'paper', 'food'].includes(name) || /^signs/.test(d.set)) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; } // printed faces always win over the board behind
    if (name === 'rope' && !o.low) { m.transparent = true; m.depthWrite = false; m.defines.WIRE = ''; }
    if (emissive[name]) { const [c, n, b] = emissive[name]; m.emissive = new C3(c); ctx.night.mat(m, n, b); const it = ctx.night.items.at(-1); it.own = n; it.house = name === 'bulb'; }
    patch(m, leaf ? 'leaf' : name === 'line' ? 'line' : 'std', { mean: t.mean, con: d.con }); if (lite) leafPaint(m, d.rough); if (car) dressPaint(m, name);
    return (mats[name] = m);
  }

  /* ---------- geometry ---------- */
  const pieces = [[J, o.base], ...more, ...(JH ? [[JH, BH]] : []), ...JS.filter((q) => q)];
  const root = new THREE.Group(); root.name = 'hyper'; scene.add(root); scene.updateMatrix(); scene.matrixAutoUpdate = root.matrixAutoUpdate = false; // neither ever moves; left on, three works out the place of every one of the 2,000 things below them again for each picture
  const SZ = { pos: [8, 4, Uint16Array, 0], nrm: [4, 4, Int8Array, 1], uv: [4, 2, Uint16Array, 0], tint: [4, 4, Uint8Array, 1], aux: [4, 4, Uint8Array, 1], b0: [4, 4, Uint8Array, 1], b1: [4, 4, Uint8Array, 1], b2: [4, 4, Uint8Array, 1], b3: [4, 4, Uint8Array, 1], b4: [4, 4, Uint8Array, 1] };
  const NAME = { pos: 'position', nrm: 'normal' };
  const newCars = !o.low && new URLSearchParams(location.search).get('cars') !== '1'; let probeFn = null; const parked = newCars ? await createCars(TB, { pic: unpackPic, head: U, renderer, bikes: new URLSearchParams(location.search).get('bikes') !== '1', probeAt: (...a) => probeFn(...a), extra: (J.alone ? J.cars || [] : []).concat(more.flatMap((q) => (q[0].cars || []).filter((c) => !(sideOf(q[0]) && cutOut(sideOf(q[0]), c.p[0], c.p[2])))).concat(JS.flatMap((q) => q?.[0].cars || []))), keep: J.alone ? () => false : J2 ? (x, z) => !old(x, z) : null }) : null;
  let tris = 0; const small = [], crowns = []; const free = function () { this.array = null; }; // the GPU has it: give the memory back
  // a street is two loads: its bones (buildings, road, trees) and its small life (plants, cracks, bulbs), which only counts close by. They come and go as he rides, so the phone never holds the whole town
  const isFine = (e) => (LEAF(e.mat) || ['crack', 'leafstem', 'paper', 'bulb'].includes(e.mat) || e.sc < 5e-6) && e.mat !== 'rope' && e.zone !== 'far' && e.zone !== 'trees';
  const hills = [], standins = []; let part = null; // the simple houses that close the view until the next street is there
  const LODS = []; // everything with lighter shapes for further away: mesh, its shapes (0 near, 1 from about 14 m, 2 from about 60 m), where it stands
  let plantsOf = null; // plants from the library: hyper/plants.js
  async function unpack(e, B, pc) { if (e.inst) return plantsOf(pc, e); const d = {}, cut = (q) => B.subarray(q[0], q[0] + q[1]), job = []; for (const k in SZ) job.push(MeshoptDecoder.decodeGltfBufferAsync(e.n2, SZ[k][0], cut(e[k]), 'ATTRIBUTES').then((q) => { d[k] = q; }));
    for (const [k, q, n] of [['idx', e.idx, e.i], ['sh', e.sh, e.si], ['l1', e.l1, e.l1?.[2]], ['l2', e.l2, e.l2?.[2]]]) if (q) job.push(MeshoptDecoder.decodeGltfBufferAsync(n, 4, cut(q), 'TRIANGLES').then((x) => { d[k] = new Uint32Array(x.buffer); })); if (e.f) job.push(unpack(e.f, B).then((x) => { d.f = x; })); await Promise.all(job); return d; }
  // the hole left for his house in the garden was 1.4 m deeper than the lower floor: outside the garden doors one looked down into nothing. The soil and the grass carry on from their straight edge (4.0) to the wall (2.66), with the light they have at the edge
  function underDeck(e, dec) {
    const [ox, oz] = H.walk.o, c = Math.cos(H.walk.a), s = Math.sin(H.walk.a), Z0 = 4.0, Z1 = 2.66, p = new Uint16Array(dec.pos.buffer, dec.pos.byteOffset, e.n2 * 4), edge = [];
    for (let i = 0; i < e.n2; i++) { const x = e.lo[0] + p[i * 4] * e.sc - ox, z = e.lo[2] + p[i * 4 + 2] * e.sc - oz, u = c * x - s * z; if (Math.abs(s * x + c * z - Z0) < 0.02 && u > -8.8 && u < 6.7) edge.push([u, i]); }
    if (edge.length < 2) return e; edge.sort((a, b) => a[0] - b[0]); const n = e.n2, m = edge.length, step = Z1 - Z0, add = [];
    for (const k in SZ) { const w = SZ[k][0], a = dec[k], b = new Uint8Array((n + m) * w); b.set(new Uint8Array(a.buffer, a.byteOffset, n * w)); edge.forEach(([, i], j) => b.copyWithin((n + j) * w, i * w, (i + 1) * w)); dec[k] = b; }
    const q = new Uint16Array(dec.pos.buffer), t = new Uint16Array(dec.uv.buffer), dv = step / (e.mat === 'mud' ? 2 : 2.2) / e.us[1], cl = (v) => Math.max(0, Math.min(65535, Math.round(v)));
    for (let j = 0; j < m; j++) { const i = n + j; q[i * 4] = cl(q[i * 4] + s * step / e.sc); q[i * 4 + 2] = cl(q[i * 4 + 2] + c * step / e.sc); t[i * 2 + 1] = cl(t[i * 2 + 1] + dv); if (j && edge[j][0] - edge[j - 1][0] > 1e-3) add.push(edge[j - 1][1], edge[j][1], i, edge[j - 1][1], i, i - 1); }
    for (const k of ['idx', 'l1', 'l2']) if (dec[k]) { const a = new Uint32Array(dec[k].length + add.length); a.set(dec[k]); a.set(add, dec[k].length); dec[k] = a; } return { ...e, n: n + m, n2: n + m, i: dec.idx.length };
  }
  function addMesh(pc, e, dec, bag) {
    if (o.low && ['leaf_weed', 'leaf_grass', 'leaf_periwinkle', 'rope'].includes(e.mat) && e.zone !== 'street') return;
    if (e.tree && !e.far) e = { ...e, far: e.detail ? 1 : 2 };
    if (e.f && !e.far) { // a tree crown: the full leaves near by, and from about 30 m a quarter as many, each larger. The far one also throws the shadow
      const { f, ...own } = e, a = addMesh(pc, { ...own, far: 1 }, dec, bag), b = addMesh(pc, { ...own, ...f, far: 2, sh: undefined }, dec.f, bag); if (a && b) { b.visible = false; LODS.push({ mesh: a, far: b, g: [], at: 0, r: a.geometry.boundingSphere.radius * e.sc, c: a.geometry.boundingSphere.center.clone().multiplyScalar(e.sc).add(a.position) }); } return a; }
    if (pc[0] === H && e.zone === 'hsg' && (e.mat === 'mud' || e.mat === 'grass')) e = underDeck(e, dec); // before anything is lifted or cut
    const g = new THREE.BufferGeometry();
    for (const k in SZ) {
      const [st, it, A, norm] = SZ[k], out = dec[k];
      const at = new THREE.BufferAttribute(new A(out.buffer), it, !!norm); if (k !== 'pos' && k !== 'uv') at.onUpload(free); g.setAttribute(NAME[k] || k, at);
    }
    g.setIndex(new THREE.BufferAttribute(dec.idx, 1)); const far = [dec.l1, dec.l2];
    if (pc[0] === JH) { // only what stands on his land comes along (the wood all round it was made for the house on its own); the slope runs out level at the edge
      const p = g.attributes.position.array, a = g.index.array, lf = LEAF(e.mat) || e.mat === 'bark' || e.mat === 'leafstem', n = e.n2, X = new Float32Array(n), Z = new Float32Array(n), Dn = new Float32Array(n), out = []; let lift = 0;
      for (let i = 0; i < n; i++) { const x = X[i] = e.lo[0] + p[i * 4] * e.sc, z = Z[i] = e.lo[2] + p[i * 4 + 2] * e.sc; Dn[i] = x > -440 && x < -200 && z > -785 && z < -590 ? landD(x, z) : -99; }
      const drive = (x, z) => x > -354 && x < -346 && z > -752.5 && z < -720;
      // where the drive meets the road: the drive ends just under the road's straight edge and climbs from there, the soil stays under both. It used to stick up through the slabs in black slits
      const mouth = e.zone === 'hsg' && ['conc', 'mud', 'grass'].includes(e.mat) && e.lo[0] < -345 && e.lo[0] + e.sc * 65535 > -376 && e.lo[2] < -738 ? (x, z) => { if (x < -376 || x > -345 || z < -754 || z > -737) return 1e9; if (x < -359.5) { if (e.mat === 'conc') return 1e9; let i = 1; while (x < LAWN[i][0]) i++; const [a, b] = LAWN[i - 1], [c, d] = LAWN[i], q = (z - b - (d - b) * (x - a) / (c - a)) * 0.9; return hillAt(x, z) + 0.005 + 0.07 * Math.max(0, q - 0.2) + 1.3 * clamp(q * 2.5 - 0.25, 0, 1); } /* west of the drive the lawn ends where the slabs do; it stood a metre into the road in steps, with a wedge of soil between */ if (z > -742) return 1e9; const q = ((x + 356.4) * 0.606 + z + 745.65) * 0.855; return hillAt(x, z) + 0.005 + 0.07 * Math.max(0, q - 0.2) + 0.3 * Math.max(0, -355.2 - x, x + 347.4) * clamp(q * 2.5 - 0.25, 0, 1); } : null;
      const laneOld = e.zone === 'hsg' && e.mat === 'conc', T4 = g.attributes.tint.array;
      const hem = e.zone === 'hsg' && (e.mat === 'grass' || e.mat === 'mud'); // his lawn tucks in under the road's verge: cut at the line, it left a saw-tooth gap
      const keepL = (a, out) => { for (let i = 0; i < a.length; i += 3) { const u = a[i], v = a[i + 1], w = a[i + 2], d = Math.min(Dn[u], Dn[v], Dn[w]), x = (X[u] + X[v] + X[w]) / 3, z = (Z[u] + Z[v] + Z[w]) / 3, y = e.lo[1] + p[u * 4 + 1] * e.sc; if (e.zone === 'hsg' && (e.mat === 'conc' || e.mat === 'concf') && x < -357.5 && Math.abs((x + 394) * 0.21 + (z + 737.3) * 0.977) < 5) continue; /* crumbs of the lane his land was first made with */ if (laneOld && T4[u * 4] - T4[u * 4 + 2] < 24) continue; /* the plain lane his land was first made with lies where the real road is: its torn edge stood in the mouth of the drive. The drive itself is browner */ if (e.zone === 'veg' && z > -752 && z < -725 && Math.abs(x - (z < -744 ? -350 + (z + 744) * 0.25 : z < -736 ? -348.6 - (z + 736) * -0.175 : -347.7 + (z + 729.5) * -0.13)) < 2.7 + Math.max(0, Math.min(1, (-739 - z) / 8)) * 1.6) continue; /* nothing grows on the drive */ if (d > (hem ? -1.6 : 0) || (['far', 'trees', 'veg'].includes(e.zone) && wild(x, z, d)) || (lf && d > -3 && y > 2.5) || (e.zone !== 'far' && drive(x, z) && z > -748) || (e.zone === 'hsg' && e.mat === 'conc' && x > -357.5 && x < -343 && z > -755 && z < -744)) out.push(u, v, w); } return out; }; keepL(a, out); for (let i = 0; i < 2; i++) if (far[i]) far[i] = new Uint32Array(keepL(far[i], []));
      if (!out.length) { g.dispose(); return; } let whole = out.length === a.length; if (!whole) g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); const dy = new Float32Array(n), used = new Uint8Array(n); for (const q of out) used[q] = 1; lift = 1e9; let top = -1e9; for (let i = 0; i < n; i++) if (used[i]) { const d = Dn[i]; dy[i] = landY(X[i], Z[i], d) - (hem && d < 0 ? Math.min(0.4, -d * 0.45) : hem && d < 5 ? -0.035 * Math.min(1, d / 0.3) * Math.min(1, 5 - d) : 0) + (d < 0 && wild(X[i], Z[i], d) ? -gridE(JH, X[i], Z[i]) : d < 13 ? (level(d) - 1) * gridH(JH, X[i], Z[i]) : 0); if (mouth) { const y = e.lo[1] + p[i * 4 + 1] * e.sc, c = mouth(X[i], Z[i]) + (e.mat === 'conc' ? 0 : e.mat === 'grass' ? -0.035 : -0.05); if (y + dy[i] > c) dy[i] = c - y; } if (dy[i] < lift) lift = dy[i]; if (dy[i] > top) top = dy[i]; }
      e = { ...e, lo: [e.lo[0], e.lo[1] + lift, e.lo[2]] }; if (top - lift > 1e-4) for (let i = 0; i < n; i++) if (used[i]) p[i * 4 + 1] = Math.max(0, Math.min(65535, Math.round(p[i * 4 + 1] + (dy[i] - lift) / e.sc))); e = { ...e, i: out.length, ...(whole ? {} : { sh: undefined }) };
    }
    if (e.zone === 'sdC' && e.mat === 'mud' && e.lo[0] < -458 && e.lo[2] + e.sc * 65535 > -660) { // the soil along the dirt lane: its edges went in and out every 2.5 m, now they run straight, the inner one just under the concrete
      const p = g.attributes.position.array, put = (v, k) => Math.max(0, Math.min(65535, Math.round((v - e.lo[k]) / e.sc))); for (let i = 0; i < e.n2; i++) { const x = e.lo[0] + p[i * 4] * e.sc, z = e.lo[2] + p[i * 4 + 2] * e.sc; if (x > -458 || x < -545 || z < -656 || z > -614) continue; const q = beside(DIRT, x, z), d = q[0], to = d > -2.75 && d < -0.9 ? -1.7 : d > 2.5 && d < 3.3 ? 2.9 : d; if (to === d) continue;
        const k = to - d, X1 = x - q[2] * k, Z1 = z + q[1] * k; p[i * 4] = put(X1, 0); p[i * 4 + 2] = put(Z1, 2); p[i * 4 + 1] = put(e.lo[1] + p[i * 4 + 1] * e.sc + hillAt(X1, Z1) - hillAt(x, z), 1); } }
    const stand = J2 && pc[0] === J && e.lo[0] < -58 && e.mat !== 'hill' && ['far', 'street', 'ground', 'cars', 'trees'].includes(e.zone);
    const stand2_ = J3 && pc[0] === J2 && e.lo[0] < -190 && (e.zone === 'far' ? old2 : e.zone === 'mwD' && old3) || (J4 && pc[0] === J3 && e.lo[0] < -315 && (e.zone === 'far' ? far4 : e.zone === 'm2B' ? m2b4 : e.mat === 'rope' && wire4)) || (J4 && pc[0] === J4 && !LEAF(e.mat) && e.mat !== 'bark' && ((x, z) => rop(x, z)[0] > 258)), s5 = J5 && pc[0] === J4 && e.lo[2] < -510 && (e.zone === 'm3A' ? (e.mat === 'grass' ? (x, z) => x < -353 || z < -546 : ['kerb', 'tile'].includes(e.mat) ? road5 : (x, z) => road5(x, z) && !(x > -346.2 && x < -340 && z > -538)) : ['trees', 'far', 'veg'].includes(e.zone) ? wood5 : e.zone === 'street' && line5), owner = pc[0] === J2 ? 2 : s5 ? 4 : 3, stand3 = stand2_ && s5 ? (x, z) => stand2_(x, z) || s5(x, z) : stand2_ || s5, SS = sideOf(pc[0]), woody = LEAF(e.mat) || e.mat === 'bark' || e.mat === 'leafstem', sideCut = SS && e.zone !== 'ground' && e.mat !== 'hill' && [...SS.cut, ...(woody ? SS.tcut || [] : [])].some((b) => e.lo[0] < b[1] && e.lo[2] < b[3] && e.lo[0] + e.sc * 65535 > b[0] && e.lo[2] + e.sc * 65535 > b[2]) ? (x, z, y) => cutOut(SS, x, z, y) || (woody && treeOut(SS, x, z)) : null, eastB = JE && (pc[0] === J ? JE.cut : pc[0] === JS[0]?.[0] ? JE.cut2 : null), eastCut = eastB && e.zone !== 'far0' && e.mat !== 'hill' && (e.mat === 'rope' && pc[0] === J || eastB.some((b) => e.lo[0] < b[1] && e.lo[2] < b[3] && e.lo[0] + e.sc * 65535 > b[0] && e.lo[2] + e.sc * 65535 > b[2])) ? (x, z) => inBoxes(eastB, x, z) || (pc[0] !== J && (LEAF(e.mat) || e.mat === 'bark') && x > 24 && x < 64 && z > -311 && z < -277) || (e.mat === 'rope' && pc[0] === J && e.zone === 'street' && oldWire(x, z)) : null, eastAt = eastCut ? pieces.findIndex((q) => q[0] === JE) : -1, sideAt = sideCut ? pieces.findIndex((q) => q[0] === SS) : -1, stand2 = stand3;
    // no tree may stand in a road: the backdrop trees of Ropmueang Road used to stand in the middle of Montien Road, and one crown hung down into the lane home
    const off = (L, x, z) => { let b = 1e9; for (let i = 0; i < L.length - 1; i++) { const x0 = L[i][0], z0 = L[i][1], vx = L[i + 1][0] - x0, vz = L[i + 1][1] - z0, t = clamp(((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz), 0, 1); b = Math.min(b, Math.hypot(x - x0 - vx * t, z - z0 - vz * t)); } return b; };
    const clear = woody && J3?.side && pc[0] === J4 && e.lo[0] + e.sc * 65535 > -325 && ['far', 'trees'].includes(e.zone) ? (x, z) => x > -326 && off(J3.side.line, x, z) < 14 : woody && J5 && pc[0] === J5 && ['far', 'trees'].includes(e.zone) && e.lo[2] < -560 ? (x, z, y) => y < hillAt(x, z) + 3.6 && off(J5.path.line, x, z) < 3.4 : null;
    const cull = clear || stand || stand2 || sideCut || eastCut || (parked && e.zone === 'cars') ? (a) => { const p = g.attributes.position.array, out = [], rest = [], rest2 = [], rest3 = [], k3 = e.sc / 3, farZ = e.zone === 'far' ? 72 : 47; for (let i = 0; i < a.length; i += 3) { const i0 = a[i] * 4, i1 = a[i + 1] * 4, i2 = a[i + 2] * 4, v0 = e.lo[0] + (p[i0] + p[i1] + p[i2]) * k3, v1 = e.lo[1] + (p[i0 + 1] + p[i1 + 1] + p[i2 + 1]) * k3, v2 = e.lo[2] + (p[i0 + 2] + p[i1 + 2] + p[i2 + 2]) * k3, to = (clear && clear(v0, v2, v1)) || (stand && old(v0, v2, farZ)) || (parked && e.zone === 'cars' && parked.inside(v0, v1, v2)) ? null : stand2 && stand2(v0, v2) ? rest : eastCut && eastCut(v0, v2) ? rest3 : sideCut && sideCut(v0, v2, v1) ? rest2 : out; if (to) to.push(a[i], a[i + 1], a[i + 2]); } part = [[rest, owner], [rest2, sideAt], [rest3, eastAt]].filter((q) => q[0].length).map((q) => [new Uint32Array(q[0]), q[1]]); return new Uint32Array(out); } : null; // the hand-made cars leave their place to the real ones
    if (pc[0] === H && !['plaster', 'wood2', 'bark', 'clay', 'concf', 'brick', 'glass', 'dark'].includes(e.mat) && (e.zone === 'hsg' || e.zone === 'hs' || e.zone === 'veg')) { // no garden inside the house: the slope and its fallen leaves used to run through the stair well
      const p = g.attributes.position.array, a = g.index.array, out = [], [ox, oz] = H.walk.o, c = Math.cos(H.walk.a), n = Math.sin(H.walk.a), I = H.walk.inside, R = H.walk.ramps[0], soil = e.zone === 'hsg' && e.mat !== 'conc';
      // the soil ends at the outside of the walls: a triangle that reached indoors came through the wall of the stairs, so its indoor corners are drawn back to the wall. Leaves that were laid on the front deck also lay across the hall and in the air over the stairs
      const E = [I[0] + 0.05, I[1] - 0.05, R[2] - 0.01, 2.65], inn = new Uint8Array(soil ? e.n2 : 0); if (soil) for (let i = 0; i < e.n2; i++) { const x = e.lo[0] + p[i * 4] * e.sc - ox, z = e.lo[2] + p[i * 4 + 2] * e.sc - oz, u = c * x - n * z, v = n * x + c * z; if (!(u > E[0] && u < E[1] && v > E[2] && v < E[3])) continue; inn[i] = 1; const q = [u - E[0], E[1] - u, v - E[2], E[3] - v], k = q.indexOf(Math.min(...q)), u1 = k < 2 ? E[k] : u, v1 = k > 1 ? E[k] : v, put = (j, w) => { p[i * 4 + j] = Math.max(0, Math.min(65535, Math.round((w - e.lo[j]) / e.sc))); }; put(0, ox + c * u1 + n * v1); put(2, oz - n * u1 + c * v1); }
      const litter = (u, v, y) => e.mat === 'food' && u > I[0] && u < I[1] && v > I[2] && v < R[3] + 0.4 && y > -0.2 && y < R[5] - (pc[0] === JH ? HY : 0) + 0.08;
      const keepH = (a, out) => { for (let i = 0; i < a.length; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += p[a[i + k] * 4]; y += p[a[i + k] * 4 + 1]; z += p[a[i + k] * 4 + 2]; } x = e.lo[0] + x / 3 * e.sc - ox; y = e.lo[1] + y / 3 * e.sc - (pc[0] === JH ? HY : 0); z = e.lo[2] + z / 3 * e.sc - oz; const u = c * x - n * z, v = n * x + c * z; if (soil ? inn[a[i]] && inn[a[i + 1]] && inn[a[i + 2]] : litter(u, v, y) || u > R[0] && u < R[1] && v > I[2] && v < R[3] && (e.mat === 'teak' ? y > -0.1 && y < 0.09 : y > -0.16 && y < 0.16)) continue; out.push(a[i], a[i + 1], a[i + 2]); } return out; }; keepH(a, out); for (let i = 0; i < 2; i++) if (far[i]) far[i] = new Uint32Array(keepH(far[i], []));
      if (out.length < a.length) { if (!out.length) { g.dispose(); return; } g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); } }
    let rest = null; if (cull) { const k = cull(g.index.array); if (part.length) rest = part; if (!k.length && !rest) { g.dispose(); return; } g.setIndex(new THREE.BufferAttribute(k, 1)); }
    { const rest0 = part; if (cull) for (let i = 0; i < 2; i++) if (far[i]) far[i] = cull(far[i]); part = rest0; }
    // positions / uvs are quantised: fold the scale into the mesh matrix and a texture transform
    const m = material(e.mat === 'paper' && e.zone === 'ikim' ? 'food' : e.mat), mesh = new THREE.Mesh(g, m); mesh.position.set(...e.lo); mesh.scale.setScalar(e.sc);
    if (J2 && e.mat === 'hill' && pc[0] === J) { mesh.scale.multiplyScalar(3.6); mesh.position.set((e.lo[0] + 28) * 3.6, e.lo[1] * 3.6, (e.lo[2] + 328) * 3.6); mesh.frustumCulled = false; hills.push([mesh, mesh.position.x, mesh.position.z]); } // the mountains are a backdrop: a ring that stays more than 430 m from the eye wherever you ride, so no road can ever run into them
    const src = g.attributes.uv, uv = new Float32Array(e.n2 * 2); for (let i = 0; i < e.n2; i++) { uv[i * 2] = e.ul[0] + src.array[i * 2] * e.us[0]; uv[i * 2 + 1] = e.ul[1] + src.array[i * 2 + 1] * e.us[1]; }
    { const at = new THREE.BufferAttribute(uv, 2); at.onUpload(free); g.setAttribute('uv', at); }
    g.computeBoundingSphere(); g.attributes.position.onUpload(free); g.index.onUpload(free); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = e.mat + ':' + e.zone;
    mesh.castShadow = !['glass', 'crack', 'line', 'tile', 'bulb', 'lampw', 'rope', 'leaf_weed', 'leaf_grass', 'leaf_periwinkle', 'food', 'paper', 'crack', 'brick'].includes(e.mat) && (e.zone !== 'far' || !!e.sh || (pc[0] === H && LEAF(e.mat))) && !(e.zone === 'veg' && ['leaf_shrub3', 'leaf_calathea', 'leaf_fern', 'leaf_anthurium'].includes(e.mat)) && !(e.zone === 'ground' && e.mat !== 'kerb') && !(e.zone === 'hsg' && e.mat === 'conc'); if (e.far === 1 || ((pc[0] === JS[3]?.[0] || pc[0] === JS[4]?.[0]) && ['conc', 'mud', 'grass'].includes(e.mat))) mesh.castShadow = false; /* flat sheets lying a centimetre under a road drew arcs on it from 16 m on */ /* the drive throws no shadow: its plainer shape lay above it in places and left a striped dark patch */ mesh.receiveShadow = true; if (['metal', 'dark', 'plastic', 'chrome', 'paper', 'clay', 'leafstem', 'line'].includes(e.mat) || (LEAF(e.mat) && e.zone === 'veg')) mesh.userData.nearShadow = true; // too small to throw a shadow you could see from further off
    if (e.mat === 'crack') mesh.renderOrder = 1; if (e.mat === 'line') mesh.renderOrder = 2; if (e.mat === 'glass') mesh.renderOrder = 5;
    if (LEAF(e.mat) || ['rope', 'crack', 'leafstem', 'paper', 'bulb'].includes(e.mat) || e.sc < 5e-6) { if (e.zone !== 'far' && e.zone !== 'trees' && !e.far) small.push(mesh); }
    if (mesh.castShadow && !o.low && (e.sh || LEAF(e.mat))) { // the shadow map gets a far lighter shape on the same vertices
      const sg = new THREE.BufferGeometry(); for (const k in g.attributes) sg.setAttribute(k, g.attributes[k]); sg.boundingSphere = g.boundingSphere;
      if (e.sh) { const at = new THREE.BufferAttribute(cull ? cull(dec.sh) : dec.sh, 1); at.onUpload(free); sg.setIndex(at); } else { sg.setIndex(g.index); if (e.far !== 2) sg.setDrawRange(0, Math.floor(e.i / (e.zone === 'far' ? 9 : 6)) * 3); }
      const sm = new THREE.Mesh(sg, m); sm.position.copy(mesh.position); sm.scale.copy(mesh.scale); sm.updateMatrix(); sm.matrixAutoUpdate = false; sm.castShadow = true; sm.userData.nearShadow = mesh.userData.nearShadow; sm.layers.set(1); sm.name = mesh.name + ':shadow'; root.add(sm); bag.push(sm); mesh.castShadow = false; mesh.userData.light = true; }
    const shapes = [g, null, null]; if (e.mat !== 'hill') for (let i = 0; i < 2; i++) if (far[i] && far[i].length) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.boundingSphere = g.boundingSphere; const at = new THREE.BufferAttribute(far[i], 1); at.onUpload(free); h.setIndex(at); shapes[i + 1] = h; }
    const where = { r: g.boundingSphere.radius * e.sc, c: g.boundingSphere.center.clone().multiplyScalar(e.sc).add(mesh.position) }; if (shapes[1] || shapes[2]) LODS.push({ mesh, g: shapes, at: 0, ...where });
    if (LEAF(e.mat) && e.far !== 2) crowns.push({ mesh, ...where });
    if (rest && e.far !== 1 && !e.detail) for (const [ix2, own] of rest) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(ix2, 1)); h.boundingSphere = g.boundingSphere; const q = new THREE.Mesh(h, m); q.position.copy(mesh.position); q.scale.copy(mesh.scale); q.updateMatrix(); q.matrixAutoUpdate = false; q.name = mesh.name + ':standin'; q.receiveShadow = true; q.userData.owner = own; q.visible = !LIVE[own]?.core; root.add(q); bag.push(q); standins.push(q); }
    if (e.mat === 'hill') bag = []; // the hills are always there
    root.add(mesh); bag.push(mesh); tris += e.i / 3; return mesh;
  }
  const doors = (H?.walk.doors || []).map((d) => { const g = new THREE.Group(); g.position.set(d.h[0], 0, d.h[1]); root.add(g); return { g, d: d.d, z: d.z }; }), hang = (bag) => { for (const d of doors) for (const m of bag) if (m.name.includes(':' + d.z)) { m.position.x -= d.g.position.x; m.position.z -= d.g.position.z; m.updateMatrix(); d.g.add(m); } }; // the front doors turn on their hinges
  // full detail lives in 24 m squares of its own (hyper/split.mjs) and comes only when he is close; the street's body stands in until then
  await Promise.all(pieces.map(async (pc) => { pc.near = []; pc.links = new Map(); if (o.low || !pc[0].split) return; const q = await fetch(pc[1] + 'near.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), dir = pc[1].split('/').at(-2), sg = { sA: 'signs8', sB: 'signs6', sC: 'signs6', sD: 'signs9', sE: 'signs10', m5: 'signs7', m2: 'signs3', m3: 'signs4', m4: 'signs5' }[dir]; if (sg) for (const c of q) for (const e of c.m) if (e.mat === 'signs2') e.mat = sg; pc.near = q.map((c) => ({ pc, r: c.r, f: c.f, want: c.m, bag: null })); }));
  pieces.forEach((pc, k) => pc[0].meshes.forEach((e, i) => { e.id = k * 2048 + i; })); // every thing has a number, for the list of what can be seen from where (hyper/assets/seen.bin)
  const LIVE = pieces.map((pc) => ({ pc, core: null, fine: null })), at0 = o.at || [-46, -362]; let busy = false;
  const span = (K, x, z) => { const g = K === JH ? [-428, -283, -773, -669] : K.ground; return Math.hypot(Math.max(g[0] - x, 0, x - g[1]), Math.max(g[2] - z, 0, z - g[3])); };
  const held = new Map(), bin = (pc, f) => { const k = pc[1] + f, q = held.get(k); if (q) { held.delete(k); return q; } return bin0(pc, f); }, ahead1 = (pc, f) => { const k = pc[1] + f; if (f && !held.has(k)) { const q = bin0(pc, f); q.catch(() => {}); held.set(k, q); } }; // during the start the next file is already on its way while this one is being built
  const bin0 = async (pc, f) => { const r = await fetch(pc[1] + f + (pc[0].z ? '.z' : '')); if (!r.ok) throw new Error('missing ' + f); return pc[0].z ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : r.arrayBuffer(); }; // the geometry travels squeezed
  plantsOf = createPlants({ base: TB + 'lib/', bin: bin0, unpack });
  // ---- merging: what addMesh made goes into the street's shared buffers, one mesh per paint
  // the twin of a paint that can be half there: a fine pattern of dots, the other shape of the same thing filling exactly the dots this one leaves out
  const twins = new Map(), fader = (m) => { if (o.low || !renderer.getContext().getExtension('WEBGL_multi_draw')) return null; let v = twins.get(m); if (v) return v; v = m.clone(); v.name = m.name; v.defines = { ...m.defines, FADE: '' }; v.extensions = { multiDraw: true };
    v.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.uniforms.uFa = { value: new Float32Array(64) }; s.vertexShader = s.vertexShader.replace('#include <common>', 'uniform float uFa[64]; flat out float vFa;\n#include <common>').replace('#include <begin_vertex>', 'vFa = uFa[gl_DrawID];\n#include <begin_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', 'flat in float vFa;\n#include <common>').replace('#include <clipping_planes_fragment>', '{ float dn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); if (vFa > 0.0 ? dn >= vFa : dn < -vFa) discard; }\n#include <clipping_planes_fragment>'); };
    v.customProgramCacheKey = () => m.customProgramCacheKey() + 'f'; twins.set(m, v); return v; };
  const see = { seen: null, seenV: 0, lean: new URLSearchParams(location.search).has('pvs'), probing: false, fresh: false, start: true, now: 0, near: 15, low: 0.45, far: 18, fader, slice: () => { const s = env.sunCascades.shadow; return s.full ? [0, 1] : [s.step, s.slices]; }, wideCam: () => env.sunCascades?.shadow.getCamera(1), leafCam: () => env.sunCascades?.shadow.getCamera(2), leafSlice: () => { const s = env.sunCascades.shadow; return s.leafFull ? [0, 1] : [s.leafStep, s.leafSlices]; }, owned: (i) => !!LIVE[i]?.core && performance.now() - LIVE[i].since > 1500 }, packer = createPacker(renderer, see); let packed = 0;
  const paint = (e) => material(e.mat === 'paper' && e.zone === 'ikim' ? 'food' : e.mat), ORDER = { crack: 1, line: 2, glass: 5 };
  const single = (e) => e.mat === 'hill' || doors.some((d) => (':' + e.zone).includes(':' + d.z));
  function pack(K, e, made) { // made: the meshes of one entry. True when they are all in
    const b = K.book(paint(e), ORDER[e.mat] || 0), sets = new Map(); if (!b) return false; b.name ||= e.mat + ':' + e.zone; const L = LODS.filter((q) => made.includes(q.mesh)), side = new Map();
    const setOf = (g) => { const k = g.attributes.position; let q = sets.get(k); if (!q) sets.set(k, q = { g, lists: [], key: [], m: made.find((m) => m.geometry.attributes.position === k) }); return q; }, add = (g, ix, count) => { const q = setOf(g), a = count < ix.length ? ix.subarray(0, count) : ix, i = q.key.findIndex((k) => k[0] === ix && k[1] <= count && k[1] === a.length); if (i >= 0) return [q, i]; q.key.push([ix, a.length]); q.lists.push(a); return [q, q.lists.length - 1]; };
    const parts = [], cast = [], ball = (m) => { const c = m.geometry.boundingSphere.center, k = m.scale.x; return { x: c.x * k + m.position.x, y: c.y * k + m.position.y, z: c.z * k + m.position.z, r: m.geometry.boundingSphere.radius * k, d: 0 }; }, pair = L.find((q) => q.far);
    for (const m of made) { const g = m.geometry, ix = g.index.array, all = ix.length, n = Math.min(all, g.drawRange.count === Infinity ? all : g.drawRange.count);
      if (m.name.endsWith(':shadow')) { if (n && !e.detail) { let a; if (n < all) a = { sub: add(g, ix, all), n }; else a = { sub: add(g, ix, all), n: all }; cast.push({ ...ball(m), nearOnly: !!m.userData.nearShadow, a }); } continue; }
      if (pair && m === pair.far) continue; const q = { ...ball(m), id: e.detail || m.name.endsWith(':standin') ? -1 : e.id ?? -1, owner: m.name.endsWith(':standin') ? m.userData.owner : -1, small: small.includes(m), leaf: LEAF(e.mat) && !(e.tree && !e.detail) && !m.name.endsWith(':standin'), at: 0, link: null, detail: !!e.detail, tree: !!e.tree, a: null, l1: null, l2: null, far: null };
      if (!all) continue; q.a = { sub: add(g, ix, all), n: all }; if (pair && m === pair.mesh) { const h = pair.far.geometry; if (h.index.array.length) q.far = { sub: add(h, h.index.array, h.index.array.length), n: h.index.array.length }; } else { const l = L.find((x) => x.mesh === m); if (l) for (const [k, h] of [['l1', l.g[1]], ['l2', l.g[2]]]) if (h) q[k] = { sub: add(h, h.index.array, h.index.array.length), n: h.index.array.length }; }
      if (e.k && q.owner < 0) { const T = e.links; let l = T.get(e.k); if (!l) T.set(e.k, l = { body: null, on: false }); q.link = l; if (!e.detail) l.body = q; }
      parts.push(q); if (m.castShadow && !e.detail) cast.push({ ...ball(m), nearOnly: !!m.userData.nearShadow, a: q.l1 || q.a, w: q.l2 }); }
    const V = [...sets.values()]; if (b.v + V.reduce((a, q) => a + q.g.attributes.position.count, 0) > b.V || b.i + V.reduce((a, q) => a + q.lists.reduce((x, l) => x + l.length, 0), 0) > b.I) return false;
    for (const q of V) q.at = K.put(b, q.g, q.m.position.toArray(), q.m.scale.x, q.lists); const fix = (a) => (a ? [a.sub[0].at[a.sub[1]][0], a.n] : null); for (const q of parts) { q.a = fix(q.a); q.l1 = fix(q.l1); q.l2 = fix(q.l2); q.far = fix(q.far); } for (const q of cast) { q.a = fix(q.a); q.w = fix(q.w); } b.parts.push(...parts); b.cast.push(...cast);
    const gone = new Set(made); for (const m of made) m.removeFromParent(); for (const T of [small, standins]) for (let i = T.length; i--;) if (gone.has(T[i])) T.splice(i, 1); for (const T of [LODS, crowns]) for (let i = T.length; i--;) if (gone.has(T[i].mesh)) T.splice(i, 1); return true; }
  const beat = (n) => new Promise((r) => { const t = () => (--n > 0 ? requestAnimationFrame(t) : r()); requestAnimationFrame(t); }); // let the picture draw in between
  async function bring(L, tier, calm) { const bag = []; let load = 0, tb = 0; const K = packer.begin(); try { const pc = L.pc, want = pc[0].meshes.filter((e) => isFine(e) === (tier === 'fine') && !(J2 && pc[0] === J && e.mat === 'hill')), files = pc[0].files.map((f, i) => i).filter((i) => want.some((e) => e.file === i));
    if (!o.low) for (const e of want) if (!single(e)) K.want(paint(e), ORDER[e.mat] || 0, e.n2 + (e.f?.n2 || 0), e.i + (e.l1?.[2] || 0) + (e.l2?.[2] || 0) + (e.si || 0) + (e.f?.i || 0));
    for (const [n, i] of files.entries()) { const list = want.filter((e) => e.file === i); if (!calm) for (const j of files.slice(n + 1, n + 3)) ahead1(pc, pc[0].files[j]); const B = new Uint8Array(await bin(pc, pc[0].files[i])), ready = []; let nx = 0; const ahead = calm ? 6 : 24; // unpacked by the background workers, a few pieces ahead
      for (const e of list) { while (ready.length < ahead && nx < list.length) ready.push(unpack(list[nx++], B, pc)); const dec = await ready.shift(); if (calm && (load + e.i > 210000 || performance.now() - tb > 5)) { await beat(1); load = 0; tb = performance.now(); } load += e.i; const made = []; addMesh(pc, e, dec, made); if (o.low || single(e) || !made.length || !pack(K, e.k ? { ...e, links: pc.links } : e, made)) bag.push(...made); } /* as many small pieces per picture as fit in a few milliseconds */ if (!calm) step(); } const merged = K.finish(); for (let i = 0; i < merged.length; i++) { root.add(merged[i]); bag.push(merged[i]); if (calm && i % 5 === 4) await beat(1); } packed++; L[tier] = bag; if (tier === 'core') L.since = calm ? performance.now() : -1e9; if (pc[0] === H) hang(bag); for (const q of standins) q.visible = !LIVE[q.userData.owner]?.core;
    } catch (e) { K.abandon(); L[tier] = bag; drop(L, tier); throw e; } } // a street that did not arrive whole is taken away again and asked for once more
  async function bringNear(c, calm) { const K = packer.begin(), bag = []; let load = 0, tb = 0; try { const want = c.want.map((e) => ({ ...e, detail: 1, links: c.pc.links })); for (const e of want) K.want(paint(e), ORDER[e.mat] || 0, e.n2, e.i);
    const B = c.f && new Uint8Array(await bin(c.pc, c.f)), ready = []; let nx = 0; for (const e of want) { while (ready.length < (calm ? 5 : 24) && nx < want.length) ready.push(unpack(want[nx++], B, c.pc)); const dec = await ready.shift(); if (calm && (load + e.n2 > 50000 || performance.now() - tb > 3)) { await beat(1); load = 0; tb = performance.now(); } load += e.n2; const made = []; addMesh(c.pc, e, dec, made); if (made.length && !pack(K, e, made)) { for (const m of made) { m.removeFromParent(); m.geometry.dispose(); } } }
    const merged = K.finish(); for (let i = 0; i < merged.length; i++) { root.add(merged[i]); bag.push(merged[i]); merged[i].userData.parts?.forEach((q) => { if (q.link) q.link.on = true; }); if (calm && i % 6 === 5) await beat(1); } c.bag = bag;
  } catch (e) { K.abandon(); c.bag = bag; dropNear(c); throw e; } }
  function dropNear(c) { for (const m of c.bag || []) { m.userData.parts?.forEach((q) => { if (q.link) q.link.on = false; }); m.removeFromParent(); m.geometry.dispose(); } c.bag = null; }
  const SQ = [27, 38], gap = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[1]), Math.max(r[2] - z, 0, z - r[3])); let busyN = false;
  async function followNear(x, z, calm) { if (busyN || ALL) return; busyN = true; try { const k = calm ? 0.4 : 0, X = x + ax * k, Z = z + az * k; for (;;) { let best = null, bd = SQ[0]; for (const L of LIVE) { if (SOLO && !SOLO.includes(String(LIVE.indexOf(L)))) continue; for (const c of L.pc.near) { const d = Math.min(gap(c.r, x, z), gap(c.r, X, Z)); if (c.bag) { if (d > SQ[1]) dropNear(c); } else if (L.core && d < bd) { bd = d; best = c; } } } if (!best) return; if (!calm) { let n = 0; for (const L of LIVE) if (L.core) for (const c of L.pc.near) if (c !== best && !c.bag && n < 2 && gap(c.r, x, z) < SQ[0]) { n++; ahead1(c.pc, c.f); } } await bringNear(best, calm); if (calm) return; } } finally { busyN = false; } }
  function drop(L, tier) { const gone = new Set(L[tier]); for (const m of gone) { m.removeFromParent(); m.geometry.dispose(); } for (let i = small.length; i--;) if (gone.has(small[i])) small.splice(i, 1); for (let i = LODS.length; i--;) if (gone.has(LODS[i].mesh)) { for (const h of LODS[i].g) h?.dispose(); LODS.splice(i, 1); } for (let i = crowns.length; i--;) if (gone.has(crowns[i].mesh)) crowns.splice(i, 1); L[tier] = null; for (const q of standins) q.visible = !LIVE[q.userData.owner]?.core; }
  const SOLO = new URLSearchParams(location.search).get('solo'); // for tests on a small computer
  // what can be seen from where: worked out beforehand for a point every 6 m of every road (tools: hyper/pvs.py). Away from the roads everything counts as in view
  const SEEN = o.low || J.alone || new URLSearchParams(location.search).get('pvs') !== null ? null : await fetch(o.base + 'seen.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null), seenAt = (() => { if (!SEEN) return () => null; const [n, bits] = new Uint32Array(SEEN, 0, 2), P = new Float32Array(SEEN, 8, n * 2), W = bits / 32, B = new Uint32Array(SEEN, 8 + n * 8, n * W), out = new Uint32Array(W), bytes = new Uint8Array(out.buffer); let lx = 1e9, lz = 1e9, on = null;
    const f = (x, z) => { if ((x - lx) ** 2 + (z - lz) ** 2 < 4) return on; lx = x; lz = z; f.v++; out.fill(0); let best = 1e9; for (let i = 0; i < n; i++) { const d = (P[i * 2] - x) ** 2 + (P[i * 2 + 1] - z) ** 2; if (d < best) best = d; if (d < 180) for (let k = 0, j = i * W; k < W; k++) out[k] |= B[j + k]; } return (on = best < 49 ? bytes : null); }; f.v = 0; return f; })(); let lastAt = 0;
  const ALL = new URLSearchParams(location.search).has('pvs'), REACH = { core: ALL ? [1e9, 1e9] : [250, 290], fine: ALL ? [1e9, 1e9] : [34, 48] }; // a street is there long before you can make it out
  let fx = null, fz = 0, ax = 0, az = 0; const isSide = (L) => JS.some((k, i) => i < 3 && k && k[0] === L.pc[0]);
  async function follow(x, z, calm) { if (fx !== null) { const dx = x - fx, dz = z - fz, l = Math.hypot(dx, dz); if (l < 40) { const k = l > 0.5 ? Math.min(70, l * 9) / l : 0; ax += (dx * k - ax) * 0.5; az += (dz * k - az) * 0.5; } else ax = az = 0; } fx = x; fz = z; if (busy) return; busy = true; try {
    const X = x + ax, Z = z + az; // also where he will be in about six seconds
    const near = (L) => Math.min(span(L.pc[0], x, z), span(L.pc[0], X, Z)) * (isSide(L) ? 2 : 1), turn = (L) => near(L) + (isSide(L) ? 45 : 0); // roads you can ride come first
    for (const L of LIVE) for (const t of ['fine', 'core']) if (L[t] && near(L) > REACH[t][1]) drop(L, t);
    for (const t of ['core', 'fine']) for (const L of [...LIVE].sort((a, b) => turn(a) - turn(b))) if (!L[t] && (!SOLO || SOLO.includes(String(LIVE.indexOf(L)))) && near(L) < REACH[t][0]) { await bring(L, t, calm); if (calm) return; } } finally { busy = false; } }
  for (const [K] of pieces) for (const e of K.meshes) material(e.mat === 'paper' && e.zone === 'ikim' ? 'food' : e.mat); // every paint is ready before its street arrives
  if (J2) for (const e of J.meshes) if (e.mat === 'hill') addMesh(pieces[0], e, await unpack(e, new Uint8Array(await bin(pieces[0], J.files[e.file]))), []); // the mountains first, wherever the ride starts
  const GLN = ['sky', 'dir', 'la', 'lb', 'sun0', 'sun1', 'sun2', 'sun3', 'sun4'], groundPics = new Map([o.base, ...more.map((q) => q[1])].map((b0) => [b0, [maskPic(b0), ...GLN.map((n) => plain('gl_' + n + '.webp', b0))]])); for (const l of groundPics.values()) for (const q of l) q.catch(() => {}); // on their way while the streets are being built
  total += 6; await follow(at0[0], at0[1], false); await followNear(at0[0], at0[1], false);
  if (!o.low) { // fetch what comes next quietly, nearest first, so it is on the phone when he gets to it
    const had = new Set(), quiet = async () => { let w = { x: at0[0], z: at0[1] }; try { w = o.who?.() || w; } catch (e) { /* the game is still starting */ } let best = null, bd = 1e9; for (const L of LIVE) { if (!L.core) { const d = span(L.pc[0], w.x, w.z); for (const f of L.pc[0].files) if (!had.has(L.pc[1] + f) && d < 450 && d < bd) { bd = d; best = [L.pc, f]; } } for (const c of L.pc.near) if (c.f && !c.bag && !had.has(L.pc[1] + c.f)) { const d = gap(c.r, w.x, w.z) * 1.6; if (d < 400 && d < bd) { bd = d; best = [L.pc, c.f]; } } }
      if (best && !busy && !busyN) { had.add(best[0][1] + best[1]); await fetch(best[0][1] + best[1] + (best[0][0].z ? '.z' : '')).then((r) => r.arrayBuffer()).catch(() => null); } setTimeout(quiet, best ? 400 : 5000); }; setTimeout(quiet, 6000); }

  // ground plane
  const gm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); gm.name = 'ground'; gm.map = null;
  const [mask, gSky, gDir, gLa, gLb, s0, s1, s2, s3, s4, rC, rT, rW, S1, Sn] = await Promise.all([...groundPics.get(o.base), tex('road_brush'), tex('road_tar'), tex('road_wide'), tex('mud_c', true), tex('mud_n')]);
  const gSun = [s0, s1, s2, s3, s4]; U.uGL0.value = gSky; U.uGLD.value = gDir; U.uGL1.value = s1; U.uGL2.value = s3;
  // house lamps and street lamps are separate bakes, mixed into one map when their switch-on changes
  const lampRT = new THREE.WebGLRenderTarget(gLa.image.width, gLa.image.height, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); U.uGL3.value = lampRT.texture;
  const lampM = new THREE.ShaderMaterial({ uniforms: { a: { value: gLa }, b: { value: gLb }, k: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D a, b; uniform vec2 k; varying vec2 v; void main() { vec3 x = texture2D(a, v).rgb, y = texture2D(b, v).rgb; gl_FragColor = vec4(sqrt(clamp((x * x * k.x + y * y * k.y) * 2.0, 0.0, 1.0)), 1.0); }', depthTest: false, depthWrite: false, toneMapped: false });
  const lampS = new THREE.Scene(), lampQ = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lampM), lampC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); lampQ.frustumCulled = false; lampS.add(lampQ); let lampK = '';
  // the second piece has its own light maps; the hour drives both, and the rider reads whichever piece he is on
  const UR = { ...U }, PX = []; for (const k of ['uGL0', 'uGL1', 'uGL2', 'uGL3', 'uGLD', 'uGR']) UR[k] = { value: U[k].value };
  for (const [K, b0] of more) { const [mk2, ...g2] = await Promise.all(groundPics.get(b0));
    const rt = lampRT.clone(); rt.setSize(g2[2].image.width, g2[2].image.height); PX.push({ J: K, mask: mk2, sun: g2.slice(4), la: g2[2], lb: g2[3], rt, u: { uGL0: { value: g2[0] }, uGLD: { value: g2[1] }, uGL1: { value: g2[5] }, uGL2: { value: g2[7] }, uGL3: { value: rt.texture }, uGR: { value: new THREE.Vector4(...K.ground) }, uCut: { value: cutBy(K === J2 ? [J3, J4, J5] : K === J3 ? [J4, J5] : K === J4 ? [J5] : []) }, uTurn: { value: K === J5 ? 3 : K === J4 ? 2 : 1 } } }); }
  const pieceAt = (x, z) => { for (let i = PX.length - 1; i >= 0; i--) if (inG(PX[i].J.ground, x, z)) return i + 1; return 0; }; let urOn = null; // 0 = the station corner
  const J6 = JS[3]?.[0], J7 = JS[4]?.[0], at7 = (x, z) => !!J7 && z < -690 && x > -246, at6 = (x, z) => !!J6 && z < -726 && x < -180 && !at7(x, z) && !pieceAt(x, z); // sD has no ground map of its own, but its own light for him and the bike
  const capAt = () => (onLand(UR.x || 0, UR.z || 0) ? 9 : at7(UR.x || 0, UR.z || 0) ? (UR.x < -150 ? 10 : UR.x < 0 ? 11 : UR.x < 88 ? 12 : 13) : at6(UR.x || 0, UR.z || 0) ? 8 : pieceAt(UR.x || 0, UR.z || 0));
  function rideMaps(x, z) { const on = pieceAt(x, z), g = on ? PX[on - 1].u : U; for (const k of ['uGL0', 'uGL1', 'uGL2', 'uGL3', 'uGLD', 'uGR']) UR[k].value = g[k].value; urOn = on; }
  function mixLamps() { const n = U.uNight.value, x = U.uLa.value / n, y = U.uLb.value / n, k = x.toFixed(2) + y.toFixed(2); if (k === lampK) return; lampK = k; lampM.uniforms.k.value.set(x, y); const t = renderer.getRenderTarget(); for (const [A, B, R] of [[gLa, gLb, lampRT], ...PX.map((q) => [q.la, q.lb, q.rt])]) { lampM.uniforms.a.value = A; lampM.uniforms.b.value = B; renderer.setRenderTarget(R); renderer.render(lampS, lampC); } renderer.setRenderTarget(t); }
  const mean = (n) => ({ value: new V3(...J.tex[n].mean) });
  patch(gm, 'ground', {}); const obc = gm.onBeforeCompile;
  gm.onBeforeCompile = (s) => { obc(s); Object.assign(s.uniforms, { tMask: { value: mask }, rC: { value: rC }, rT: { value: rT }, rW: { value: rW }, tS: { value: S1 }, tSn: { value: Sn }, mS: mean('mud') }); };
  const gg = new THREE.PlaneGeometry(1400, 1400, HL ? 175 : 60, HL ? 175 : 60); gg.rotateX(-Math.PI / 2); gg.translate(-30, 0, -330); if (HL) { const q = gg.attributes.position; for (let i = 0; i < q.count; i++) { const h = hillAt(q.getX(i), q.getZ(i)); q.setY(i, h - Math.min(0.06, h * 0.5)); } }
  { const n = gg.attributes.position.count, z = () => new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true); for (const k of ['tint', 'aux', 'b0', 'b1', 'b2', 'b3', 'b4']) gg.setAttribute(k, z()); }
  const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.name = 'ground'; ground.renderOrder = 0.9; /* after the houses: what they hide is never worked out */ if (!J.alone) root.add(ground); // the house stands on real, sloping ground of its own
  let plain0 = null; if (J2 && !J.alone) { const g0 = new THREE.PlaneGeometry(4000, 4000, 24, 24); g0.rotateX(-Math.PI / 2); const n0 = g0.attributes.position.count; for (const k of ['tint', 'aux', 'b0', 'b1', 'b2', 'b3', 'b4']) g0.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(n0 * 4).fill(128), 4, true)); plain0 = new THREE.Mesh(g0, gm); plain0.name = 'ground:plain'; plain0.renderOrder = 0.95; plain0.matrixAutoUpdate = false; plain0.frustumCulled = false; root.add(plain0); } // open land from the edge of the town to the foot of the mountains
  for (const P2 of PX) { const gm2 = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); gm2.name = 'ground2'; patch(gm2, 'ground', {}); const ob2 = gm2.onBeforeCompile; gm2.onBeforeCompile = (s) => { ob2(s); Object.assign(s.uniforms, { tMask: { value: P2.mask }, rC: { value: rC }, rT: { value: rT }, rW: { value: rW }, tS: { value: S1 }, tSn: { value: Sn }, mS: mean('mud') }, P2.u); };
    const [a, b, c, d] = P2.J.ground, fineG = P2.J === J5 && HL, g2 = new THREE.PlaneGeometry(b - a, d - c, fineG ? Math.round(b - a) : 18, fineG ? Math.round(d - c) : 16); g2.rotateX(-Math.PI / 2); g2.translate((a + b) / 2, 0, (c + d) / 2); if (fineG) { const q = g2.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, hillAt(q.getX(i), q.getZ(i))); } const n = g2.attributes.position.count; for (const k of ['tint', 'aux', 'b0', 'b1', 'b2', 'b3', 'b4']) g2.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true)); const q = new THREE.Mesh(g2, gm2); q.receiveShadow = true; q.name = 'ground2'; q.renderOrder = 0.9; root.add(q); }
  await Promise.all(loads);

  /* ---------- bike collision + ride height ---------- */
  const COLS = J.col.filter(([x, z]) => !old(x, z) && !(sideOf(J) && cutOut(sideOf(J), x, z))).concat(more.flatMap((q) => ((q[0] === J3 && J4 ? (q[0].col || []).filter(([x, z]) => !m2b4(x, z)) : q[0] === J4 && J5 ? (q[0].col || []).filter(([x, z]) => !road5(x, z)) : q[0].col) || []).filter(([x, z]) => !(sideOf(q[0]) && cutOut(sideOf(q[0]), x, z)))));
  for (const [x, z, w, d, ry] of parked ? parked.solids(COLS) : COLS) ctx.colliders.push({ x, z, hw: w / 2, hd: d / 2, ry, bikeOnly: !!J.alone }); for (const q of JS) for (const [x, z, w, d, ry] of q?.[0].col || []) if (!(JE && q === JS[0] && inBoxes(JE.cut2, x, z))) ctx.colliders.push({ x, z, hw: w / 2, hd: d / 2, ry }); for (const [x, z, w, d, ry] of JH?.col || []) if (onLand(x, z)) ctx.colliders.push({ x, z, hw: w / 2, hd: d / 2, ry, bikeOnly: true });
  // raised floors along the temple lane (temple steps, porches, cafe): he walks up onto them, the bike rides only up the ramps
  const FLO = (JS[4]?.[0].floors || []).map((q) => { const X = q.map((p) => p[0]), Z = q.map((p) => p[1]); return { q, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), ramp: Math.max(...q.map((p) => p[2])) - Math.min(...q.map((p) => p[2])) > 0.02 }; });
  const floorAt = (x, z, top, only) => { let h = -99; for (const f of FLO) { if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1 || (only && !f.ramp)) continue; const q = f.q; for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { const [ax, az, ah] = q[i], [bx, bz, bh] = q[j], [cx, cz, ch] = q[k], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; const y = u * ah + v * bh + (1 - u - v) * ch; if (y <= top && y > h) h = y; } } return h; };
  for (const { q, ramp } of FLO) if (!ramp && q[0][2] - hillAt(q[0][0], q[0][1]) > 0.14) { const [a, b, c, d] = q, ry = -Math.atan2(b[1] - a[1], b[0] - a[0]); ctx.colliders.push({ x: (a[0] + b[0] + c[0] + d[0]) / 4, z: (a[1] + b[1] + c[1] + d[1]) / 4, hw: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, hd: Math.hypot(d[0] - a[0], d[1] - a[1]) / 2, ry, bikeOnly: true }); }
  const flat0 = (x, z) => { if (onLand(x, z)) { const d = landD(x, z); return gridH(JH, x, z) * level(d) + landY(x, z, d); } const at = pieceAt(x, z), K = at ? PX[at - 1].J : J, H = K.hg;
    const fx = (x - K.ground[0]) / H.c - 0.5, fz = (z - K.ground[2]) / H.c - 0.5; if (!(fx >= 0 && fz >= 0 && fx < H.nx - 1 && fz < H.nz - 1)) return hillAt(x, z);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * H.nx + i, D = H.d; return ((D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + H.nx] * (1 - u) + D[k + H.nx + 1] * u) * v) / 100;
  };
  ctx.heightAt = !FLO.length ? flat0 : (x, z) => { const h = flat0(x, z); return x > -262 && z < -690 ? Math.max(h, floorAt(x, z, h + 0.6, true)) : h; };
  /* ---------- reflections of the street itself for car paint, glass and glazed tiles ---------- */
  const SHINY = ['carpaint', 'carglass', 'glass', 'chrome', 'tilew'].map((k) => mats[k]).filter(Boolean).concat(parked ? parked.mats : []), NOPROBE = []; // NOPROBE: groups that move about and must not be caught in the street's reflections
  let capP2 = 0, cube = null, pm = null, capHour = -99, capFace = -1, capPreN = 1, capK = 0; const envRTs = [null, null];
  const FAR_SKIP = small, hideForProbe = (v) => { see.probing = v; for (const m of FAR_SKIP) m.visible = !v && !m.userData.off; };
  let capTick = 0, capStop = 0, lightProbe = false; const probeCam = (c) => { if (lightProbe) { c.layers.set(1); c.layers.enable(2); } return c; };
  function capture() {
    if (o.low) return; if (capFace < 0) { capFace = 0; capPreN = S.pre; capHour = ctx.env.hour; } while (capFace >= 0) capStep();
  }
  function capStep() {
    if (o.low) return; cube ||= new THREE.CubeCamera(0.3, 700, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false })); pm ||= new THREE.PMREMGenerator(renderer);
    const vis = SHINY.map((m) => m.visible), au = renderer.shadowMap.autoUpdate; SHINY.forEach((m) => { m.visible = false; }); const was = NOPROBE.map((g) => g.visible); for (const g of NOPROBE) g.visible = false;
    if (capFace === 0) capP2 = capAt(); if (JE && capP2 === PX.findIndex((q) => q.J === JE) + 1) cube.position.set(JE.cap[0], 1.7, JE.cap[1]); else if (capP2 === 9) cube.position.set(JH.cap[0], 1.7 + HY, JH.cap[1]); else if (capP2 === 8) cube.position.set(-293, 4.1, -822); else if (capP2 > 9) { const q = [[-203, -843], [-72, -811.5], [33, -818.5], [116, -777]][capP2 - 10]; cube.position.set(q[0], hillAt(q[0], q[1]) + 1.7, q[1]); } /* four stops along the temple lane */ else if (capP2 === 4) cube.position.set(J5.cap[0], 1.7, J5.cap[1]); else if (capP2 === 3) cube.position.set(J4.cap[0], 1.7, J4.cap[1]); else if (capP2 === 2) cube.position.set(J3.cap[0], 1.7, J3.cap[1]); else if (capP2) cube.position.set(-150, 1.7, -413); else if (J.alone) cube.position.set(J.cap[0], 1.7, J.cap[1]); else cube.position.set(-27.5, 1.7, -314.5); if (capFace < 6) { if (cube.coordinateSystem !== renderer.coordinateSystem) { cube.coordinateSystem = renderer.coordinateSystem; cube.updateCoordinateSystem(); } cube.updateMatrixWorld(true); const rt0 = renderer.getRenderTarget(), sm = renderer.shadowMap, nu = sm.needsUpdate, sc = env.sunCascades?.shadow, su = sc?.needsUpdate; sm.autoUpdate = false; sm.needsUpdate = false; hideForProbe(true); renderer.setRenderTarget(cube.renderTarget, capFace); renderer.render(scene, probeCam(cube.children[capFace])); hideForProbe(false); renderer.setRenderTarget(rt0); sm.needsUpdate = nu; if (sc) sc.needsUpdate = su; capFace++; }
    renderer.shadowMap.autoUpdate = au; SHINY.forEach((m, i) => { m.visible = vis[i]; }); NOPROBE.forEach((g, i) => { g.visible = was[i]; }); if (capFace < 6 || capStop++ === 0) return; capStop = 0;
    capK ^= 1; const rt = envRTs[capK] = pm.fromCubemap(cube.renderTarget.texture, envRTs[capK]); capFace = -1; capPre = capPreN; for (const m of SHINY) { if (!m.envMap) m.needsUpdate = true; m.envMap = rt.texture; }
  }
  let tFollow = 0, tNear = 0;
  /* ---------- light + look for the hour ---------- */
  renderer.toneMapping = THREE.AgXToneMapping;
  if (env.sunCascades && !o.low) { const s = env.sunCascades.shadow; s.mapSize.set(2048, 2048); s.camera.layers.enable(1); s.splitDistance = 16; s.normalBias = 0.045; if (s.map) { s.map.dispose(); s.map = null; } }
  const pipe = o.low ? null : createPipeline(renderer, sky.noise), envRender = env.render, PR6 = J6 && [J6.probe, new Uint8Array(await (await fetch(JS[3][1] + 'probe.bin')).arrayBuffer())], PR7 = J7 && [J7.probe, new Uint8Array(await (await fetch(JS[4][1] + 'probe.bin')).arrayBuffer())], PRH = JH && [JH.probe, new Uint8Array(await (await fetch(BH + 'probe.bin')).arrayBuffer())], PR = [[J.probe, probe], ...await Promise.all(more.map(async ([K, b0]) => [K.probe, new Uint8Array(await (await fetch(b0 + 'probe.bin')).arrayBuffer())]))], lamps = (J.lamps || []).filter((l) => !old(l[0], l[2])).concat(more.flatMap((q) => (q[0].lamps || []).filter((l) => !(sideOf(q[0]) && cutOut(sideOf(q[0]), l[0], l[2]))))).concat(JS.flatMap((q) => (q?.[0].lamps || []).filter((l) => !(JE && q === JS[0] && inBoxes(JE.cut2, l[0], l[2]))))).map((l) => ({ p: new V3(l[0], l[1], l[2]), c: new V3(l[3], l[4], l[5]), g: l[6], cone: l[7] }));
  const L = { main: (on) => { scene.fog.near = on ? 9e4 : 8e4; sky.dome.uniforms.uMain.value = on ? 1 : 0; }, key: S.key, keyC: S.keyC, amb: new V3(), hor: S.hor, lp: U.uLP.value.map(() => new V3()), lc: U.uLC.value.map(() => new V3()), wb: S.wb, shad: new V3(), mist: 0, haze: 0, time: 0, halo: 0, punch: 1, ao: 0.5, bloom: 0.2, threshold: 1.5, vignette: 0.2, contrast: 0.46, saturation: 1.13, warmth: 0.5, shadow: env.sunCascades?.shadow };
  // light reaching a point 1 m above the ground, from the baked probes: six directions of irradiance
  const F6 = Array.from({ length: 6 }, () => new V3()), sq = (v, k) => (v / 255) ** 2 * k;
  function probeAt(x, z, out, y) { const home = J.alone || onLand(x, z), [P, probe] = !J.alone && home ? PRH : at7(x, z) ? PR7 : at6(x, z) ? PR6 : PR[pieceAt(x, z)], lv = P.lv && y < HY - 1.2 ? P.nx * P.nz : 0;
    const fx = clamp((x - P.x0) / P.c - 0.5, 0, P.nx - 1.001), fz = clamp((z - P.z0) / P.c - 0.5, 0, P.nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, W = U.uSW.value, w = [W.x, W.y, W.z, W.w, U.uSW5.value]; for (const q of out) q.set(0, 0, 0); let vis = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const k = (b ? v : 1 - v) * (a ? u : 1 - u), n = (lv + (j + b) * P.nx + i + a) * 6; if (k < 1e-4) continue;
      for (let f = 0; f < 6; f++) { const o = (n + f) * 20, z_ = sq(probe[o + 4], 1), w_ = sq(probe[o + 5], 1), e_ = Math.max(0, 1 - z_ - w_), t = out[f]; if (f === 2) vis += k * sq(probe[o + 3], 1); let b_ = 0; for (let m = 0; m < 5; m++) b_ += sq(probe[o + 6 + m], 1) * w[m];
        for (let c = 0; c < 3; c++) { const g = c === 0 ? 'x' : c === 1 ? 'y' : 'z'; t[g] += k * (sq(probe[o + c], 1.5) * (S.lobZ[g] * z_ + S.lobW[g] * w_ + S.lobE[g] * e_) + b_ * sq(probe[o + 11 + c], 1) * U.uSun.value[c === 0 ? 'r' : c === 1 ? 'g' : 'b'] + sq(probe[o + 14 + c], 8) * U.uLa.value + sq(probe[o + 17 + c], 8) * U.uLb.value); } } }
    if (home) { const [a, b, c, s] = U.uHouse.value.toArray(), X = c * (x - a) - s * (z - b), Z = s * (x - a) + c * (z - b), I = U.uIn.value; if (!(X > I.x && X < I.y && Z > I.z && Z < I.w)) for (let f = 0; f < 6; f++) { const t = out[f], g = 0.32 * [0.8, 0.8, 1, 0.45, 0.8, 0.8][f] * Math.exp(-4 * lm(t) / Math.max(lm(S.sky), 1e-4)); t.x += g * (S.sky.x + 0.035 * U.uSun.value.r); t.y += g * (S.sky.y + 0.035 * U.uSun.value.g) * 0.99; t.z += g * (S.sky.z + 0.035 * U.uSun.value.b) * 0.86; } }
    return vis;
  }
  const F6n = F6.map((v) => v.clone()), f6at = new V3(1e9, 0, 0);
  const lm = (v) => v.x * 0.25 + v.y * 0.6 + v.z * 0.15, foc = new V3(), cp = new V3(), whoL = new V3(), SH = J.sunh || [6.9, 8.8, 12.4, 16, 17.9]; let whoV = 0, adapt = 1, ver = -1, preEnv = 1, envSeen = null, fr = 0, wantCap = false, T = 0, capPre = 1, nearT = 0;
  probeFn = probeAt; if (parked) root.add(parked.group);
  function solveHour() { // everything that only changes with the clock
    ver = S.version; const h = ctx.env.hour, el = S.sunEl; let i = 0; while (i < 3 && h > SH[i + 1]) i++; const f = clamp((h - SH[i]) / (SH[i + 1] - SH[i]), 0, 1), sunUp = clamp((el + 1.5) / 3, 0, 1), w = [0, 0, 0, 0, 0]; w[i] = 1 - f; w[i + 1] += f;
    if (el > -2.5) U.uSun.value.setRGB(S.sunE.x, S.sunE.y, S.sunE.z); else U.uSun.value.setRGB(S.keyC.x, S.keyC.y, S.keyC.z); const kk = el > -2.5 ? sunUp : 0.35; // moon: borrow a little generic bounce
    U.uSW.value.set(w[0] * kk, w[1] * kk, w[2] * kk, w[3] * kk); U.uSW5.value = w[4] * kk; U.uGL1.value = gSun[i]; U.uGL2.value = gSun[i + 1]; for (const q of PX) { q.u.uGL1.value = q.sun[i]; q.u.uGL2.value = q.sun[i + 1]; } U.uSunW.value = f;
    U.uSky.value.setRGB(S.sky.x, S.sky.y, S.sky.z); U.uLa.value = S.lampA; U.uBo.value = 1 + 1.6 * (1 - S.on); U.uLb.value = S.lampB; // at home the lamps stay on under the trees
     U.uNight.value = Math.max(0.12 + 0.88 * S.night, 0.001); U.uSign.value = 0.62 * S.on * (0.5 + 0.5 * S.night); U.uSpec.value = 1; mixLamps(); rideMaps(UR.x || 0, UR.z || 0); parked?.light();
    U.uDamp.value = clamp(0.30 * S.night + 0.75 * S.mist + 0.55 * (ctx.env.weather?.rain || 0), 0, 1);
    const m = Math.max(S.keyC.x, S.keyC.y, S.keyC.z, 1e-5); for (const l of [env.sun, env.sunCascades]) if (l) { l.color.setRGB(S.keyC.x / m, S.keyC.y / m, S.keyC.z / m); l.intensity = m; }
    if (env.sunCascades) { env.sunCascades.position.copy(S.key); env.sunCascades.updateMatrixWorld(); env.sunCascades.shadow.radius = S.soft * 0.67; }
    L.amb.copy(S.sky).multiplyScalar(0.55).addScaledVector(S.lobE, 0.2).addScaledVector(S.lobW, 0.2).multiplyScalar(0.98 / Math.PI).addScaledVector(S.sunE, 0.024); { const g = lm(L.amb); L.amb.lerp(foc.set(g * 1.05, g, g * 0.92), 0.55 * S.day); } L.mist = S.mist; L.haze = S.haze; L.halo = 0.0006 * (1 - 0.8 * S.night) + 0.0040 * S.mist;
    L.threshold = 1.35 - 0.35 * S.night; L.bloom = 0.17 + 0.20 * S.night + 0.10 * S.mist; L.contrast = 0.60 - 0.12 * S.mist - 0.04 * S.night; L.saturation = 1.20 + 0.06 * S.night; L.shad.set(-0.010, -0.001, 0.016).multiplyScalar(1 - 0.3 * S.night); L.warmth = 0.8 * (1 - 0.6 * S.night); L.punch = 1 + 0.24 * S.clear; L.saturation += 0.05 * S.clear;
    for (const it of ctx.night.items) if (it.kind === 'mat' && it.own) it.m.emissiveIntensity = it.own * (it.house ? 0.10 + 0.90 * S.on : 0.06 + 0.94 * S.on);
  }
  // the lamps that matter from here: for glints on the ground (the first 5) and halos in the air (10). Which lamps those are is looked up every 8 pictures;
  // one that drops out dims away before the next one comes up in its place: swapping them in one go made the whole night sky jump in brightness
  const lampSet = (P, C) => { const at = P.map(() => ({ l: null, w: 0 })), n = at.length; let want = []; return { held: (l) => at.some((q) => q.l === l), aim: (list) => { want = list.slice(0, n); }, step: (dt, now) => {
    if (now) at.forEach((q) => { if (!want.includes(q.l)) q.l = null; });
    at.forEach((q, i) => { const on = q.l && want.includes(q.l); q.w = clamp(q.w + (on ? dt : -dt) / 0.3, 0, 1); if (!on && (now || q.w <= 0)) { q.l = want.find((l) => !at.some((o) => o.l === l)) || null; q.w = 0; } if (now && q.l) q.w = 1;
      if (q.l) { P[i].copy(q.l.p); C[i].copy(q.l.c).multiplyScalar((q.l.g ? U.uLb.value : U.uLa.value) * q.w * q.w * (3 - 2 * q.w)); } else C[i].set(0, 0, 0); }); } }; };
  const glints = lampSet(U.uLP.value.slice(0, 5), U.uLC.value.slice(0, 5)), halos = lampSet(L.lp, L.lc), lampAt = new V3(1e9, 0, 0);
  function nearLamps() {
    ctx.camera.getWorldPosition(cp); const jump = lampAt.distanceToSquared(cp) > 400; lampAt.copy(cp);
    if (jump || (fr & 7) === 0) { for (const l of lamps) l.s = (l.g ? U.uLb.value : U.uLa.value) * (l.c.x + l.c.y + l.c.z) / (l.p.distanceToSquared(cp) + 60); const top = [...lamps].sort((a, b) => b.s - a.s).slice(0, 16); for (const q of [glints, halos]) { const v = (l) => l.s * (q.held(l) ? 1.08 : 1); q.aim([...top].sort((a, b) => v(b) - v(a))); } }
    glints.step(dT, jump); halos.step(dT, jump);
  }
  function grade() { { const p = ctx.camera.position; for (const [m, x, z] of hills) { m.position.x = x + p.x; m.position.z = z + p.z; m.updateMatrix(); } if (plain0) { plain0.position.set(p.x, -0.7, p.z); plain0.updateMatrix(); } }
    if (S.version !== ver || env.sun.intensity !== lastI) { solveHour(); lastI = env.sun.intensity; } const hi = ctx.env.quality === 'high', b = ctx.camera.position;
    if (Math.abs(ctx.env.hour - capHour) > 0.9 || (capFace < 0 && capHour > 0 && capAt() !== capP2)) wantCap = true;
    parked?.update(ctx.camera); if (hi && env.sunCascades) { const s = env.sunCascades.shadow; s.autoUpdate = false; s.needsUpdate = !noShade; // every frame: a shadow that lags the bike by one frame flashes on and off
      if (sunNow.dot(S.key) < 0.9995) sunNow.copy(S.key); else sunNow.lerp(S.key, 1 - Math.exp(-dT * 1.6)).normalize(); env.sunCascades.position.copy(sunNow); env.sunCascades.updateMatrixWorld(); s.follow.set(b.x, 0, b.z);
      // the wide part of the shadow picture is always being renewed, a twelfth at a time; all at once only after a jump in place or time
      ctx.camera.getWorldDirection(wd); if (wp.distanceToSquared(b) > 900 || wk.dot(sunNow) < 0.999) s.full = true; wp.copy(b); wk.copy(sunNow); } nearLamps(); fr++;
    // the rider and anything else lit by the scene's own lights: ambient from the probes where the camera is looking
    if (performance.now() - tNear > 260) { tNear = performance.now(); followNear(o.who ? o.who().x : UR.x || at0[0], o.who ? o.who().z : UR.z || at0[1], true).catch((e) => console.warn('detail', e)); }
    if (performance.now() - tFollow > 700) { tFollow = performance.now(); follow(o.who ? o.who().x : UR.x || at0[0], o.who ? o.who().z : UR.z || at0[1], true).catch((e) => console.warn('street', e)); }
    ctx.camera.getWorldDirection(foc).setY(0).normalize().multiplyScalar(J.alone || onLand(b.x, b.z) ? 0.2 : 3.5).add(b); UR.x = foc.x; UR.z = foc.z; if (PX.length && pieceAt(foc.x, foc.z) !== urOn) rideMaps(foc.x, foc.z); const quick = fr < 4 || foc.distanceToSquared(f6at) > 400, vis = probeAt(foc.x, foc.z, F6n, b.y), soft = quick ? 1 : 1 - Math.exp(-dT * 2.2); f6at.copy(foc); for (let i = 0; i < 6; i++) F6[i].lerp(F6n[i], soft); const up = lm(F6[2]), here = up + 0.5 * vis * lm(S.keyC) * Math.max(S.key.y, 0.1), open = lm(S.sky) + 0.5 * lm(S.keyC) * Math.max(S.key.y, 0.1);
    { const k = [0.17, 0.17, 0.38, 0.08, 0.17, 0.17]; whoL.set(0, 0, 0); for (let i = 0; i < 6; i++) whoL.addScaledVector(F6[i], k[i] / 1.14); whoV += (vis - whoV) * soft; U.uWho.value.set(whoL.x, whoL.y, whoL.z, clamp(whoV, 0, 1)); } // one eased light for him and the bike
    env.hemi.intensity = 1; const eI = scene.environmentIntensity = hi || o.low ? S.pre / preEnv : 1; env.hemi.color.setRGB(Math.max(F6[2].x * 1.05 - S.sky.x * 0.55 * eI, F6[2].x * 0.1), Math.max(F6[2].y * 1.05 - S.sky.y * 0.55 * eI, F6[2].y * 0.1), Math.max(F6[2].z * 1.05 - S.sky.z * 0.55 * eI, F6[2].z * 0.1)); env.hemi.groundColor.setRGB(F6[3].x, F6[3].y, F6[3].z);
    // eyes open up in the shade and close down in the glare, slowly and only part of the way
    const want = clamp(Math.pow(Math.max(here, 1e-4) / Math.max(open, 1e-4), -0.22), 0.86, 1.42); adapt += (want - adapt) * Math.min(1, dT * 1.6 + (fr < 4 ? 1 : 0)); renderer.toneMappingExposure = (1.12 - 0.07 * S.clear) * adapt;
    if (scene.environment !== envSeen) { envSeen = scene.environment; preEnv = S.pre; }
    for (const m of SHINY) if (m.envMap) m.envMapIntensity = S.pre / capPre;
    if (hi) { scene.fog.near = 8e4; scene.fog.far = 1e5; } else { const k = S.mist; scene.fog.color.setRGB(S.avg.x, S.avg.y, S.avg.z).lerp(col.setRGB(L.amb.x * 1.6, L.amb.y * 1.6, L.amb.z * 1.6), k * 0.8); scene.fog.near = 30 - 24 * k; scene.fog.far = 1500 - 1220 * k; }
  }
  let noShade = false; const wp = new V3(1e9, 0, 0), wd = new V3(), wv = new V3(), wk = new V3(); let wn = 0, wm = 0; const col = new C3(), sunNow = new V3(0, 1, 0); let lastI = -1, dT = 0.016;
  ctx.onUpdate((dt) => { dT = dt; T += dt; L.time = U.uTime.value = T; sky.update(dt); if (wantCap && capFace < 0) { wantCap = false; if (capHour < 0) capture(); else { capFace = 0; capPreN = S.pre; capHour = ctx.env.hour; } } else if (capFace >= 0 && (capTick++ % 5 === 0)) capStep(); });
  // speed guard: a little less sharpness first (buffers for each size are kept, so it does not freeze), then thinner far leaves
  const perf = { fps: 0, worst: 0, level: 0, scale: renderer.getPixelRatio(), auto: !new URLSearchParams(location.search).has('full') };
  { let last = 0, n = 0, acc = 0, mx = 0, warm = 0, bad = 0, good = 0, tick = 0;
    const thin = (all) => { const p = ctx.camera.position, near = see.near, low = see.low; /* the distances never change while riding: a speed saver that moved them made whole trees jump */ for (const q of LODS) { const d = Math.hypot(p.x - q.c.x, p.y - q.c.y, p.z - q.c.z) - q.r, k = all ? 0 : d > (q.at === 2 ? 56 : 62) ? 2 : d > (q.at ? 12 : 14) ? 1 : 0; if (q.far) { const v = !all && d > (q.at ? 26 : 30); if (v !== !!q.at) { q.at = v ? 1 : 0; q.mesh.visible = !v; q.far.visible = v; } continue; } if (k !== q.at) { q.at = k; q.mesh.geometry = q.g[k] || q.g[k - 1] || q.g[0]; } } for (const m of small) { if (m.material.name === 'rope') continue; const b = m.geometry.boundingSphere, k = m.scale.x, e = m.matrix.elements; const q = Math.hypot(p.x - (b.center.x * k + e[12]), p.z - (b.center.z * k + e[14])) - b.radius * k; m.userData.off = !all && q > 70; m.visible = !m.userData.off; } for (const c of crowns) { const d = Math.max(0, Math.hypot(p.x - c.c.x, p.y - c.c.y, p.z - c.c.z) - c.r), k = all ? 1 : clamp(1 - (d - near) / 45, low, 1); const g = c.mesh.geometry; g.setDrawRange(0, Math.floor(g.index.count * k / 3) * 3); } };
    env.render = (sc, cam) => { if (sc && sc.isCamera) { cam = sc; sc = scene; } if (tick++ % 4 === 0) thin(false);
      leafLight(); see.now = performance.now(); { const p = (cam || ctx.camera).position; const was = lastAt; see.seen = seenAt(p.x, p.z); if (seenAt.v !== was) { lastAt = seenAt.v; see.seenV++; } } if (!pipe || ctx.env.quality !== 'high') envRender(sc, cam); else { renderer.info.reset(); { const c = cam || ctx.camera; U.uPxl.value = 2 * Math.tan(c.fov * Math.PI / 360) / (renderer.domElement.height * pipe.k); } pipe.render(sc || scene, cam || ctx.camera, L); }
      const now = performance.now(), d = now - last; last = now; if (d > 2500 || document.hidden) return; n++; acc += d; mx = Math.max(mx, d); warm += d;
      if (acc >= 1000) { perf.fps = n * 1000 / acc; perf.worst = mx; acc = n = mx = 0;
        if (perf.auto && warm > 3000) { bad = perf.fps < (perf.aim || 60) - 4 ? bad + 1 : 0; good = perf.fps > (perf.aim || 60) - 2 ? good + 1 : 0; if (bad >= 2 && perf.ease?.()) bad = good = 0; else if (good >= 6) perf.rise?.(); } } }; }
  // everything the ride will need goes to the GPU now, behind the loading screen, not the first time it comes into view
  async function warmUp(cam) {
    scene.traverse((q) => { if (!q.userData.light && !q.userData.shadowLod && !(q.layers.mask & 2)) q.layers.enable(2); }); lightProbe = true; // reflections use the light shapes too
    for (const k in texCache) renderer.initTexture(await texCache[k]);
    const seen = [], shown = []; scene.traverse((q) => { if (q.isMesh || q.isPoints || q.isSprite) { if (q.frustumCulled) { seen.push(q); q.frustumCulled = false; } } });
    await Promise.all(loads); for (const [m, v] of twins) { v.map = m.map; v.normalMap = m.normalMap; v.normalScale?.copy(m.normalScale); v.roughnessMap = m.roughnessMap; v.needsUpdate = true; } // the twins were cut before the pictures had arrived
    const kit = new THREE.Group(), tri = new THREE.BufferGeometry(); { const f = new THREE.BufferAttribute(new Float32Array(9), 3); tri.setAttribute('position', f); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2)); tri.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(12), 4, true)); for (const k of ['tint', 'aux', 'b0', 'b1', 'b2', 'b3', 'b4']) tri.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(12), 4, true)); }
    if (!o.low) for (const k in mats) for (const m of [mats[k], fader(mats[k])]) if (m) { const q = new THREE.Mesh(tri, m); q.receiveShadow = true; q.frustumCulled = false; kit.add(q); } scene.add(kit); // every paint, and its half-there twin, is made ready now: the first one met on the road used to stop the picture
    try { await renderer.compileAsync(scene, cam); } catch (e) { console.warn(e); } scene.remove(kit); tri.dispose();
    const s = env.sunCascades?.shadow; if (s) { s.autoUpdate = false; s.needsUpdate = true; } grade(); const rs = renderer.getPixelRatio(); renderer.setPixelRatio(0.25); renderer.setSize(innerWidth, innerHeight, false); env.render(scene, cam); renderer.setPixelRatio(rs); renderer.setSize(innerWidth, innerHeight, false);
    for (const q of seen) q.frustumCulled = true; see.start = false;
  }
  sky.update(0.016); solveHour();
  console.info('hyper: ' + Math.round(tris / 1000) + 'k triangles, ' + J.meshes.length + ' meshes, ' + Math.round(performance.now() - T0) + ' ms');
  const R0 = J.bounds || { minX: -88, maxX: 24, minZ: -396, maxZ: -262 }, sEnd3 = J3 ? along(...J3.end) : 0, sEnd2 = J2 ? along(...J2.end) : 0, P6 = JS[3]?.[0].path, P7 = JS[4]?.[0].path, WAYS = J5 ? [P6 ? [...J5.path.line, ...P6.line] : J5.path.line, ...(P6 ? [P7 ? [...P6.east, ...P7.line] : P6.east, P6.west, P6.north] : []), ...(P7 ? [P7.phakong, P7.north, ...(P7.more || [])] : [])] : [], bounds = !J2 ? R0 : { ...R0, solve(s, m) { if (J5 && (LIVE[4].core || at7(s.x, s.z) || LIVE.find((q) => q.pc[0] === JH)?.core) && s.z < -526) { // the road home, then his own land
      if (JH && onLand(s.x, s.z)) return null; let b = 1e9, bx = 0, bz = 0; for (const L5 of WAYS) for (let i = 0; i < L5.length - 1; i++) { const [x0, z0] = L5[i], vx = L5[i + 1][0] - x0, vz = L5[i + 1][1] - z0, t = clamp(((s.x - x0) * vx + (s.z - z0) * vz) / (vx * vx + vz * vz), 0, 1), e = Math.hypot(s.x - x0 - vx * t, s.z - z0 - vz * t); if (e < b) { b = e; bx = x0 + vx * t; bz = z0 + vz * t; } }
      const w = J5.path.w - m; if (b < w) return null; if (JH && landD(s.x, s.z) > -3 - m) { let q = 1e9, px = 0, pz = 0; for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) { const [x0, z0] = LAND[i], vx = LAND[j][0] - x0, vz = LAND[j][1] - z0, t = clamp(((s.x - x0) * vx + (s.z - z0) * vz) / (vx * vx + vz * vz), 0, 1), e = Math.hypot(s.x - x0 - vx * t, s.z - z0 - vz * t); if (e < q) { q = e; px = x0 + vx * t; pz = z0 + vz * t; } } const nx = (px - s.x) / (q || 1), nz = (pz - s.z) / (q || 1); s.x = px + nx * 0.05; s.z = pz + nz * 0.05; return { x: nx, z: nz }; }
      const nx = (bx - s.x) / b, nz = (bz - s.z) / b; s.x = bx - nx * w; s.z = bz - nz * w; return { x: nx, z: nz }; }
    const S4 = J4 && LIVE[3].core ? J4.strip : null; if (S4) { const [a, b] = rop(s.x, s.z); if (a > 20 && Math.abs(b) < S4.w + 10) { const A = Math.min(a, S4.b - m), B = clamp(b, m - S4.w, S4.w - m); if (A === a && B === b) return null; s.x += S4.u[0] * (A - a) + S4.n[0] * (B - b); s.z += S4.u[1] * (A - a) + S4.n[1] * (B - b); const k = A < a ? -1 : 0, j = A < a ? 0 : Math.sign(B - b); return { x: S4.u[0] * k + S4.n[0] * j, z: S4.u[1] * k + S4.n[1] * j }; } } const sEnd = S4 ? along(-323, -501.4) + (J5 && LIVE[4].core ? 60 : 36) : J3 && LIVE[2].core ? sEnd3 : sEnd2; // the ride area: the old square, and a strip along Mahawong Road
    const SD = J3?.side; if (SD && across(s.x, s.z) - drift(along(s.x, s.z)) > 9 && s.x < -245) { // up Montien Road: a strip that follows its bends
      let b = 1e9, c = null; for (const p of SD.line) { const e = Math.hypot(p[0] - s.x, p[1] - s.z); if (e < b) { b = e; c = p; } }
      if (b < SD.w + 6) { let n = null; if (s.z > SD.end - m) { s.z = SD.end - m; n = { x: 0, z: -1 }; } if (b > SD.w - m && s.z < c[1] + 6) { const k = (SD.w - m) / b, nx = (c[0] - s.x) / b, nz = (c[1] - s.z) / b; s.x = c[0] - nx * b * k; s.z = c[1] - nz * b * k; n = { x: nx, z: nz }; } return n; } }
    const q = along(s.x, s.z); if (q > 19) { let n = null; const v = across(s.x, s.z), push = (dq, dv) => { s.x += -0.8862 * dq - 0.4633 * dv; s.z += -0.4633 * dq + 0.8862 * dv; }; if (q > sEnd - m) { push(sEnd - m - q, 0); n = { x: 0.8862, z: 0.4633 }; } const w = v - drift(q), L = 45 - m; if (Math.abs(w) > L) { push(0, Math.sign(w) * L - w); n = { x: 0.4633 * Math.sign(w), z: -0.8862 * Math.sign(w) }; } return n; }
    if (JE && LIVE.find((q) => q.pc[0] === JE)?.core && s.x > 9) { const a = s.x + 42.8, b = s.z + 359.3, q = a * 0.8862 + b * 0.4633, v = -a * 0.4633 + b * 0.8862, V = clamp(v, -9 + m, 6.2 - m), Q = Math.min(q, 125 - m); if (V !== v || Q !== q) { const dv = V - v, dq = Q - q; s.x += dq * 0.8862 - dv * 0.4633; s.z += dq * 0.4633 + dv * 0.8862; return { x: dq ? -0.8862 : -0.4633 * Math.sign(dv), z: dq ? -0.4633 : 0.8862 * Math.sign(dv) }; } return null; }
    if (s.x < R0.minX + m) { s.x = R0.minX + m; return { x: 1, z: 0 }; } if (s.x > R0.maxX - m) { s.x = R0.maxX - m; return { x: -1, z: 0 }; } if (s.z < R0.minZ + m) { s.z = R0.minZ + m; return { x: 0, z: 1 }; } if (s.z > R0.maxZ - m) { s.z = R0.maxZ - m; return { x: 0, z: -1 }; } return null; } };
  let aaN = 4; const hid = [], noCast = []; let headOn = true; const head = (p, d, n) => { U.uHP.value.copy(p); U.uHD.value.copy(d); U.uHI.value = headOn && n > 0.02 ? n : 0; }, test = { head: (on) => { headOn = on; }, samples: (n, back) => { pipe.samples = back ? aaN : n; pipe.dispose(); }, shadows: (on) => { noShade = !on; }, leafShade: (on) => { if (on) for (const q of noCast.splice(0)) q.castShadow = true; else root.traverse((q) => { if (q.userData.leaf && q.castShadow) { q.castShadow = false; noCast.push(q); } }); }, clouds: (on) => { sky.hold = !on; },
    show: () => { for (const [q, m] of hid) q.layers.mask = m; hid.length = 0; },
    hide: (what) => { const side = new Set(LIVE.filter(isSide).flatMap((L) => (L.core || []).concat(L.fine || []))), pick = (q) => { const n = q.name || ''; return what === 'all' ? true : what === 'ground' ? n.startsWith('ground') : what === 'leaf' ? n.startsWith('leaf') : what === 'car' ? n.startsWith('car:') : what === 'side' ? side.has(q) : /^(metal|plastic|dark|chrome|paper|signs|rope|clay|food|paint|bulb|lampw|line|crack|leafstem)/.test(n); }; root.traverse((q) => { if (q.isMesh && pick(q)) { hid.push([q, q.layers.mask]); q.layers.mask = 0; } }); } };
  const settle = () => { if (parked) { const G = parked.group, cells = new Map(); // by 40 m squares, each with a ball round it: a square out of view is passed over in one go, not thing by thing
    for (const q of [...G.children]) { const k = Math.round(q.position.x / 40) + ',' + Math.round(q.position.z / 40); let c = cells.get(k); if (!c) { cells.set(k, c = new THREE.Group()); c.name = 'square'; c.matrixAutoUpdate = false; G.add(c); } c.add(q); }
    G.updateMatrixWorld(true); const ball = new THREE.Sphere(); for (const c of cells.values()) { const all = new THREE.Sphere(); c.traverse((q) => { if (!q.isMesh) return; const g = q.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); all.union(ball.copy(g.boundingSphere).applyMatrix4(q.matrixWorld)); }); all.radius += 0.05; c.hull = all; } parked.group.updateMatrixWorld = () => {}; } }; // parked for good: call it once everything that hangs on the cars (their shadow shapes) is there
  return { settle, traffic: parked && { cars: parked, head: U, shiny: SHINY, noProbe: NOPROBE }, get capPre() { return capPre; }, live: LIVE, see, head, test, aa: (n) => { if (pipe && n !== pipe.samples) { pipe.samples = aaN = n; pipe.dispose(); } }, coming: (x, z) => LIVE.some((L) => !L.core && !isSide(L) && span(L.pc[0], x, z) < 30), redo: () => { wn = 99; wp.set(1e9, 0, 0); }, walk: H?.walk, floorAt, doors, home: H?.spawn, alone: !!J.alone, spawn: { x: -46.5, z: -362.6, heading: 1.1 - Math.PI, ...(J.spawn || {}) }, bounds, pois: (J.pois || []).concat(more.flatMap((q) => q[0].pois || [])).concat(JH?.pois || []), grade, uniforms: UR, mats, root, capture, sky, look: L, probeAt, pipe, perf, warmUp, small, crowns, probeCam };
}
