// James — the player character. A MakeHuman (CC0) body solved to his own photos, clothes draped in simulation over the two
// poses he is seen in, strand hair and beard. Everything heavy is baked; this file loads it, poses it and keeps it alive.
// loadRider(ctx) -> Promise<rider>; createRider(ctx) -> the same rider at once, invisible until its first outfit is in.
// rider: { group, outfits, setOutfit(id), setPose('stand'|'ride'), attachTo(bike), update(dt, {speed, steer, lean}), ready }
import { lightShadows } from './shadowlod.js';
import { splitRightLeg } from './seat.js';
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createPoser } from './pose.js';
import { skinMaterial, eyeMaterial, hairMaterial, clothMaterial, plainMaterial, AMB, AMB_SKIN, STREET, useStreet } from './materials.js';

export const OUTFITS = [
  ['denim', 'Denim & olive'], ['doubledenim', 'Double denim'], ['sage', 'Sage & whites'],
].map(([id, name]) => ({ id, name }));
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const BASE = new URL('../../assets/rider2/', import.meta.url).href;
const VER = '?v=20261226g'; // change with every new head, hair or outfit
const TYPES = { u16: Uint16Array, u8: Uint8Array, i8: Int8Array, i16: Int16Array };

export function createRider(ctx, opt = {}) {
  const q = new URLSearchParams(location.search), base = opt.base || q.get('r2base') || BASE, dev = opt.dev ?? !!q.get('r2base');
  const group = new THREE.Group(); group.name = 'rider'; group.visible = false;
  const U = { t: { value: 0 }, hair: { value: 0 }, cloth: { value: 0 }, ride: { value: 0 } };
  useStreet(opt.street);
  if (opt.ambient) { AMB.value.fromArray(opt.ambient); AMB_SKIN.value.fromArray(opt.ambientSkin || opt.ambient); }
  const aniso = Math.min(ctx.isMobile ? 8 : 16, ctx.renderer.capabilities.getMaxAnisotropy());

  /* ---------- loading ---------- */
  let ktx = null; const tl = new THREE.TextureLoader(), texC = {};
  const tex = (name, srgb, rep) => texC[name] ||= (async () => {
    let t; if (dev) { t = await tl.loadAsync(base + name + (/_a$/.test(name) ? '.png' : '.jpg')); t.flipY = false; } else { ktx ||= new KTX2Loader().setTranscoderPath(new URL('../../vendor/addons/libs/basis/', import.meta.url).href).detectSupport(ctx.renderer); t = await ktx.loadAsync(base + name + '.ktx2' + VER); }
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = aniso; if (!dev) t.onUpdate = () => { t.onUpdate = null; for (const m of t.mipmaps || []) m.data = null; }; /* the graphics chip has it */ t.needsUpdate = true; return t;
  })();
  async function pack(name) {
    // the two files belong together: after an update a phone can still hold one old half, so check they match and fetch both afresh if not
    const get = (o) => Promise.all([fetch(base + name + '.json' + VER, o).then((r) => { if (!r.ok) throw new Error('rider2: ' + name + ' ' + r.status); return r.json(); }), fetch(base + name + '.bin' + VER, o).then((r) => { if (!r.ok) throw new Error('rider2: ' + name + ' ' + r.status); return r.arrayBuffer(); }), MeshoptDecoder.ready]);
    const whole = ([j, b]) => j.meshes.reduce((n, m) => Math.max(n, m.idx[0] + m.idx[1], ...Object.values(m.attrs).map((x) => x[0] + x[1])), 0) === b.byteLength;
    let got = await get(); if (!dev && !whole(got)) got = await get({ cache: 'reload' }); const [J, buf] = got;
    const B = new Uint8Array(buf), out = {};
    for (const e of J.meshes) {
      const g = new THREE.BufferGeometry(), n = e.n2, mp = [], mn = [], names = [];
      const dec = ([o, l, st, ty, nm, it]) => { const u = new Uint8Array(n * st); MeshoptDecoder.decodeVertexBuffer(u, n, st, B.subarray(o, o + l)); return [new TYPES[ty](u.buffer), st / TYPES[ty].BYTES_PER_ELEMENT, it, nm]; };
      for (const k in e.attrs) {
        const [a, w, it, nm] = dec(e.attrs[k]);
        if (k === 'position' || k === 'uv') { const f = new Float32Array(n * it); for (let i = 0; i < n; i++) for (let c = 0; c < it; c++) f[i * it + c] = k === 'uv' ? e.ul[c] + a[i * w + c] / 65535 * e.us[c] : e.lo[c] + a[i * w + c] / 65535 * e.sc; g.setAttribute(k, new THREE.BufferAttribute(f, it)); }
        else if (/^m[pn]_/.test(k)) { const r = k[1] === 'p' ? e.morphs.find((x) => x[0] === k.slice(3))[1] / 32767 : 2 / 127, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) f[i * 3 + c] = a[i * w + c] * r; if (k[1] === 'p') { mp.push(new THREE.BufferAttribute(f, 3)); names.push(k.slice(3)); } else mn.push(new THREE.BufferAttribute(f, 3)); }
        else g.setAttribute(k, new THREE.BufferAttribute(a, w, nm));
      }
      if (mp.length) { g.morphAttributes.position = mp; g.morphAttributes.normal = mn; g.morphTargetsRelative = true; }
      const ix = new Uint8Array(e.i * 4); MeshoptDecoder.decodeIndexBuffer(ix, e.i, 4, B.subarray(e.idx[0], e.idx[0] + e.idx[1])); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix.buffer), 1));
      g.userData = { e, names }; out[e.name] = g;
    }
    return out;
  }

  /* ---------- skeleton ---------- */
  let P = null, bones = null, skeleton = null, head = null, pose = 'stand', bike = null, dirtyLean = true;
  const bindM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
  function buildSkeleton(rig) {
    P = createPoser(THREE, rig); bones = rig.bones.map((b, i) => { const o = new THREE.Bone(); o.name = b.name; o.position.copy(P.rest[i]); if (b.parent >= 0) o.position.sub(P.rest[b.parent]); return o; });
    rig.bones.forEach((b, i) => { if (b.parent >= 0) bones[b.parent].add(bones[i]); else group.add(bones[i]); }); group.updateMatrixWorld(true);
    skeleton = new THREE.Skeleton(bones, P.rest.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z))); head = bones[P.ix.head];
  }
  function applyPose() { for (let i = 0; i < P.N; i++) { const b = bones[i], p = P.parent[i]; if (p < 0) { b.position.copy(P.P[i]); b.quaternion.copy(P.Q[i]); } else b.quaternion.copy(tmpQ.copy(P.Q[p]).invert().multiply(P.Q[i])); } }
  const morphs = { blinkL: [], blinkR: [], ride: [], rideL: [], rideR: [] };
  function add(geo, mat, parent = group) {
    const sk = !!geo.attributes.skinIndex, m = sk ? new THREE.SkinnedMesh(geo, mat) : new THREE.Mesh(geo, mat); m.name = geo.userData.e.name; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
    if (sk) { parent.add(m); m.bind(skeleton, bindM); } else parent.add(m);
    geo.userData.names.forEach((n, i) => morphs[n]?.push([m, i])); return m;
  }
  const setMorph = (n, v) => { for (const [m, i] of morphs[n]) m.morphTargetInfluences[i] = v; };

  /* ---------- head, hands ---------- */
  const eyes = [], mats = {};
  const headLocal = (mesh) => { mesh.position.copy(P.rest[P.ix.head]).negate(); head.add(mesh); return mesh; };
  async function buildBody() {
    const [rig, H, fc, fn, fo, ir, sc] = await Promise.all([fetch(base + 'rig.json' + VER).then((r) => r.json()), pack('head'), tex('face_c', true), tex('face_n'), tex('face_o'), tex('iris', true), tex('sclera', true)]);
    buildSkeleton(rig); mats.skin = skinMaterial({ c: fc, n: fn, o: fo }, { eye: rig.eyeL });
    add(H.skin, mats.skin); const mo = add(H.mouth, plainMaterial({ color: 0x43201c, roughness: 0.6, side: THREE.DoubleSide })); mo.castShadow = false;
    const em = eyeMaterial(ir, sc); for (const k of ['eyeL', 'eyeR']) { const m = new THREE.Mesh(H[k], em); m.name = k; m.position.set(...rig[k]).sub(P.rest[P.ix.head]); m.receiveShadow = true; head.add(m); eyes.push(m); }
    const la = add(H.lashes, plainMaterial({ color: 0x080504, roughness: 1, envMapIntensity: 0.12, side: THREE.DoubleSide })); la.castShadow = false;
    const te = add(H.tear, new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.14, transparent: true, opacity: 0.35, depthWrite: false })); te.castShadow = false; te.receiveShadow = true; te.renderOrder = 3;
    add(H.hoop, plainMaterial({ color: 0xd9d9dc, metalness: 1, roughness: 0.2 })).castShadow = false;
    const extra = await Promise.all([pack('hair').catch(() => null), tex('hair_a').catch(() => null), tex('beard_a').catch(() => null), pack('hands').catch(() => null), tex('hand_c', true).catch(() => null), tex('hand_n').catch(() => null), tex('hand_o').catch(() => null)]);
    const [HR, ha, ba, HD, hc, hn, ho] = extra;
    if (HR) for (const k in HR) { const e = HR[k].userData.e, m = headLocal(new THREE.Mesh(HR[k], hairMaterial(e.hair?.beard ? ba : ha, U, e.hair || {}))); m.castShadow = e.shadow !== false; m.receiveShadow = true; m.frustumCulled = false; m.name = k; if (e.order) m.renderOrder = e.order; }
    if (HD) for (const k in HD) add(HD[k], mats.hand ||= skinMaterial({ c: hc, n: hn, o: ho }, { normal: 0.9 }));
  }

  /* ---------- gloves: on his hands when he rides, lying on the seat when he has got off ---------- */
  const worn = [], rest = new THREE.Group(); rest.name = 'gloves'; rest.visible = false; const seatV = new THREE.Vector3();
  async function buildGloves() {
    const [G, c, n, o] = await Promise.all([pack('gloves'), tex('glove_c', true), tex('glove_n'), tex('glove_o'), body]); mats.glove = clothMaterial({ c, n, o }, U, G.gloveL.userData.e.mat);
    for (const k of ['gloveL', 'gloveR']) worn.push(add(G[k], mats.glove)); mats.gloveRest = clothMaterial({ c, n, o }, { ...U, ride: { value: 0 }, cloth: { value: 0 } }, G.gloveL.userData.e.mat);
    for (const k of ['restA', 'restB']) { add(G[k], mats.gloveRest, rest).frustumCulled = true; } showGloves();
  }
  let keepOn = false; const gloved = (on) => { if (keepOn !== on) { keepOn = on; showGloves(); } }; // they stay on while he gets off
  const HEAD = /^(skin|mouth|lashes|tear|hoop|tee_rib)$/, eyesOnly = (on) => { if (!head) return; for (const m of head.children) if (m.isMesh) m.visible = !on; for (const m of group.children) if (HEAD.test(m.name)) m.visible = !on; }; // seen through his own eyes: all of him but his head
  function showGloves() {
    const on = pose === 'ride' || keepOn; for (const m of worn) m.visible = on; rest.visible = !on && !!bike && !!mats.gloveRest; if (!bike) return;
    if (rest.parent !== bike.group) bike.group.add(rest); const a = bike.anchors; if (a.gloves) rest.position.copy(a.gloves); else rest.position.copy(seatV.copy(a.seat)).add(new THREE.Vector3(0, 0.0575, 0.22));
  }

  /* ---------- outfits: loaded on demand, the old one stays on until the new one is complete ---------- */
  const cache = {}; let cur = null, want = null;
  async function buildOutfit(id) {
    const G = await pack('outfit_' + id); await body; splitRightLeg(G, P.ix); const list = [], hide = G[Object.keys(G)[0]].userData.e.hide || [];
    for (const k in G) {
      const e = G[k].userData.e, M = e.mat, t = {}; await Promise.all([M.c && tex(M.c, true, M.rep).then((x) => { t.c = x; }), M.n && tex(M.n, false, M.rep).then((x) => { t.n = x; }), M.o && tex(M.o, false, M.rep).then((x) => { t.o = x; }), M.w && tex(M.w, false, true).then((x) => { t.w = x; })]);
      const mat = M.plain ? plainMaterial({ color: new THREE.Color(...M.plain), roughness: M.rough ?? 0.5, metalness: M.metal ?? 0, side: M.double ? THREE.DoubleSide : THREE.FrontSide }) : clothMaterial(t, U, M);
      const m = add(G[k], mat); m.visible = false; m.userData.pose = e.pose; list.push(m);
    }
    if (!opt.low) await lightShadows(group);
    return { id, list, hide };
  }
  const getOutfit = (id) => cache[id] ||= buildOutfit(id).catch((e) => { console.warn('rider2 outfit', id, e); delete cache[id]; return null; });
  function show(o) { cur = o; for (const k in cache) cache[k].then((x) => { if (x) for (const m of x.list) m.visible = x === cur && (!m.userData.pose || m.userData.pose === pose); }); U.ride.value = pose === 'ride' ? 1 : 0; setMorph('ride', U.ride.value); setMorph('rideL', pose === 'ride' ? 1 - foot * 0.85 : 0); setMorph('rideR', pose === 'ride' ? 1 : 0); }
  async function setOutfit(id) { want = opt.any || OUTFITS.some((o) => o.id === id) ? id : OUTFITS[0].id; await body; const o = await getOutfit(want) || await getOutfit(OUTFITS[0].id); if (o && (want === id || !cur)) show(o); return o; }

  /* ---------- life ---------- */
  let T = 0, spd = 0, look = 0, leanS = 0, steerS = 0, foot = 1, blinkT = 1.5, blink = 0, sacT = 0, sx = 0, sy = 0, ex = 0, ey = 0, fov = 0;
  const st = {};
  function setPose(m) { pose = m === 'ride' ? 'ride' : 'stand'; dirtyLean = true; if (cur) show(cur); showGloves(); }
  function attachTo(bk) { bike = bk; bk.group.add(group); group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); group.scale.setScalar(1); dirtyLean = true; showGloves(); }
  function update(dt, s = {}) { if (STREET.on) group.getWorldPosition(STREET.uPos.value);
    T += dt; const k = 1 - Math.exp(-dt * 5); spd = lerp(spd, Math.abs(s.speed || 0), k); steerS = lerp(steerS, s.steer || 0, k); leanS = lerp(leanS, clamp(s.lean || 0, -0.7, 0.7), k);
    st.walk = s.walk || 0; st.walkPh = s.walkPh || 0; const wantLook = st.walk > 0.3 ? 0.8 : clamp((s.steer || 0) * 1.5 + (s.lean || 0) * 0.7, -0.85, 0.85); look = lerp(look, wantLook, 1 - Math.exp(-dt * 3.4));
    U.t.value = T; const w = clamp(spd / 14, 0, 1.2); U.hair.value = 0.0008 + w * 0.010; U.cloth.value = 0.0002 + w * 0.0042;
    if (!P) return;
    const slow = spd < 0.45 ? 1 : 0; foot = lerp(foot, slow, 1 - Math.exp(-dt * (slow ? 6 : 8)));
    st.t = T; st.breath = Math.sin(T * 1.45) * 0.75 + Math.sin(T * 1.45 * 2 + 0.6) * 0.12; st.look = look; st.lean = leanS; st.speed01 = clamp(spd / 16, 0, 1); st.foot = foot; st.twist = lerp(st.twist || 0, s.throttle || 0, 1 - Math.exp(-dt * 16)); st.shift = lerp(st.shift || 0, s.shift || 0, 1 - Math.exp(-dt * 22)); st.brake = lerp(st.brake || 0, s.brake || 0, 1 - Math.exp(-dt * 12)); st.pitch = Math.sin(T * 0.31) * 0.012; if (pose === 'ride') { setMorph('rideL', 1 - Math.max(foot, st.walk) * 0.85); setMorph('rideR', 1 - st.walk * 0.85); }
    if (pose === 'ride' && bike) { if (dirtyLean) { P.solveLean(bike.anchors); dirtyLean = false; } P.ride(bike.anchors, st); }
    else if (s.off !== undefined && bike) { // getting off, or on: s.off is the time in that movement, s.lie how the ground lies
      if (dirtyLean) { P.solveLean(bike.anchors); dirtyLean = false; } const t = clamp(s.off, 0, P.OFFT), S = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, r = 1 - S(1.05, 1.9), an = bike.anchorsNow(), first = t < 0.25, last = t > P.OFFT - 0.4; st.ground = 0;
      if (first) { st.foot = 1; P.ride(bike.anchors, st); P.keep(0, 0, 0, an.tilt); st.foot = foot; } else if (last) { st.look = 0; P.walk(st, s.gait); P.keep(P.OFF.x + s.lie.dx, s.lie.up, P.OFF.z + s.lie.dz); }
      P.off(an, st, t, s.lie); if (first) P.meld(t / 0.25); else if (last) P.meld(1 - S(P.OFFT - 0.4, P.OFFT));
      U.ride.value = r; setMorph('ride', r); setMorph('rideL', r * 0.15); setMorph('rideR', r * (1 - 0.85 * S(0, 0.25))); } // the clothes let go of their riding shape while the leg goes over
    else if (s.gait) { st.look = Math.sin(T * 0.21) * 0.14 + Math.sin(T * 0.53) * 0.05; P.walk(st, s.gait); }
    else { st.look = Math.sin(T * 0.21) * 0.16 + Math.sin(T * 0.53) * 0.05; P.stand(st); }
    applyPose();
    // blink, sometimes twice; the eyes flick ahead of the head and settle
    blinkT -= dt; if (blinkT < 0) { blink = 1; blinkT = Math.random() < 0.18 ? 0.28 : 2.2 + Math.random() * 3.8; }
    let c = 0; if (blink > 0) { blink = Math.max(0, blink - dt / 0.19); const x = 1 - blink; c = x < 0.34 ? x / 0.34 : 1 - (x - 0.34) / 0.66; c = c * c * (3 - 2 * c); } if (opt.noBlink) c = 0; setMorph('blinkL', c); setMorph('blinkR', c);
    sacT -= dt; if (sacT < 0) { sacT = 0.5 + Math.random() * 1.9; sx = (Math.random() - 0.5) * 0.14; sy = (Math.random() - 0.5) * 0.07; }
    const e2 = 1 - Math.exp(-dt * 22); ex = lerp(ex, clamp((wantLook - look) * 0.9, -0.45, 0.45) + sx, e2); ey = lerp(ey, sy - (pose === 'ride' ? 0.03 : 0), e2); if (opt.noBlink) ex = ey = 0; for (const e of eyes) e.rotation.set(ey, -ex, 0, 'YXZ');
  }
  const body = buildBody(); body.catch((e) => console.error('rider2', e)); const gloves = buildGloves().catch((e) => console.warn('rider2 gloves', e));
  const ready = (async () => { await body; await gloves; if (opt.outfit !== null) await setOutfit(want || opt.outfit || OUTFITS[0].id); update(0, {}); group.visible = true; return api; })();
  const api = { gloved, eyesOnly, group, outfits: OUTFITS.map((o) => ({ ...o })), setOutfit, setPose, attachTo, update, ready, mats, eyes, parkedGloves: rest, get poser() { return P; }, get bones() { return bones; }, get outfit() { return cur?.id; } };
  return api;
}
export const loadRider = (ctx, opt) => createRider(ctx, opt).ready;
