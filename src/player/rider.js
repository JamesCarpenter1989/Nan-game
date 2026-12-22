// James — the player character. Sculpted head, strand-card hair, fibre-shell beard, skinned body + garments.
// Contract: createRider(ctx) -> { group, outfits, setOutfit(id), setPose('stand'|'ride'), attachTo(bike), update(dt, {speed, steer, lean}) }
import * as THREE from 'three';
import { createSkeleton, BI, jpos } from './rider/skeleton.js';
import { buildSkin, buildEyes, buildHair, buildBeard, buildEarring, buildLids } from './rider/head.js';
import { paintFace, paintEye, paintHair, paintBeardShell, SKIN } from './rider/headtex.js';
import { buildTop, buildBottom, buildSkinParts } from './rider/body.js';
import { paintTop, paintBottom } from './rider/clothtex.js';
import { clamp, lerp, makeCanvas, noiseCanvas, overlay, rgb } from './rider/util.js';

const TEE = { kind: 'tee', color: 0xf1ede4, fabric: 'jersey' };
const OUTFITS = [
  { id: 'denim', name: 'Denim & olive', seed: 3,
    top: { kind: 'shirt', fabric: 'denim', color: 0x6c92c0, reverse: 0x9db9da, tucked: true, hem: 1.012, ease: 0.034, sleeveEase: 0.017, sleeves: 'rolled', collar: 'point', collarGap: 0.07, stitch: 0xe8dcc0, buttons: 0xd9cfbd, flut: 0.5 },
    inner: TEE, bottom: { color: 0x6f775c, fabric: 'twill', cargo: true, width: 1.04, hem: 0.1 }, beltColor: 0x5c3a24, shoes: 'lug', shoeColor: 0x5a3020 },
  { id: 'sage', name: 'Sage & whites', seed: 4,
    top: { kind: 'overshirt', fabric: 'twill', color: 0x97a98c, open: 0.028, openTop: 1.35, hem: 0.9, ease: 0.03, sleeveEase: 0.02, collar: 'point', leaf: 0.05, collarGap: 0.085, spread: 0.2, stitch: 0xb9c7ad, flut: 0.8 },
    inner: { kind: 'shirt', color: 0x6d94c8, fabric: 'twill' }, bottom: { color: 0xe6e3d9, fabric: 'twill', width: 1.03, hem: 0.095, stitch: 0xcfcabb }, beltColor: 0x1b1b1c, shoes: 'lug', shoeColor: 0x5a3020 },
  { id: 'vest', name: 'Quilted vest', seed: 5,
    top: { kind: 'vest', fabric: 'quilt', color: 0x5a6440, open: 0.03, openTop: 1.3, hem: 0.965, ease: 0.032, collar: 'none', sleeves: 'none', stitch: 0x3c4428, flut: 0.3 },
    inner: { kind: 'roll', color: 0xe8dfc8, fabric: 'knit' }, bottom: { color: 0xae8853, fabric: 'canvas', knee: true, width: 1.03, hem: 0.095, stitch: 0xd9b77c }, beltColor: 0x4a2e1c, shoes: 'lug', shoeColor: 0x5a3020 },
  { id: 'cardigan', name: 'Cardigan & chinos', seed: 6,
    top: { kind: 'cardigan', fabric: 'chunky', color: 0x5d6339, open: 0.036, openTop: 1.9, hem: 0.9, ease: 0.034, sleeveEase: 0.022, collar: 'shawl', cuff: 'rib', rib: 0x555b33, flut: 0.4 },
    inner: { kind: 'shirt', color: 0x3c5477, fabric: 'denim', buttons: 0xf2f0ea, metalBtn: true }, bottom: { color: 0xc0a87c, fabric: 'twill', width: 1.02, hem: 0.1, stitch: 0xa8926a }, beltColor: 0x2a1c14, shoes: 'lug', shoeColor: 0x6a3a22 },
  { id: 'rider', name: 'Black rider', seed: 7,
    top: { kind: 'rider', fabric: 'leather', color: 0x19191c, open: 0.034, openTop: 1.6, hem: 0.985, ease: 0.024, sleeveEase: 0.014, collar: 'point', leaf: 0.06, point: 0.075, spread: 0.3, collarGap: 0.1, hemTight: 0.008, stitch: 0x2a2a2e, flut: 0.25 },
    inner: TEE, bottom: { color: 0x1e2a44, fabric: 'denim', cuff: 0.045, reverse: 0x5b6a86, taper: 0.9, width: 0.96, hem: 0.15, stitch: 0xc98a3a }, beltColor: 0x161616, shoes: 'engineer', shoeColor: 0x141415 },
  { id: 'trucker', name: 'Denim trucker', seed: 8,
    top: { kind: 'trucker', fabric: 'denim', color: 0x2e4469, open: 0.016, openTop: 2.6, hem: 1.0, ease: 0.026, sleeveEase: 0.016, collar: 'point', collarGap: 0.08, leaf: 0.048, hemTight: 0.006, buttons: 0xb87a45, metalBtn: true, stitch: 0xb87a45, flut: 0.3 },
    inner: TEE, bandana: 0xb3261e, bottom: { color: 0x6c7450, fabric: 'twill', cargo: true, width: 1.12, hem: 0.085 }, beltColor: 0x4a2e1c, shoes: 'lug', shoeColor: 0x5a3020 },
  { id: 'anorak', name: 'Orange anorak', seed: 9,
    top: { kind: 'anorak', fabric: 'canvas', color: 0xc2561e, hem: 0.93, ease: 0.042, sleeveEase: 0.028, collar: 'hood', stitch: 0x8a3a12, buttons: 0xeeeae0, metalBtn: true, flut: 0.9 },
    inner: { kind: 'tee', color: 0x34342f, fabric: 'jersey' }, bottom: { color: 0x5f6a42, fabric: 'twill', cargo: true, width: 1.1, hem: 0.085 }, belt: false, shoes: 'lug', shoeColor: 0x5a3020 },
  { id: 'bomber', name: 'Suede bomber', seed: 10,
    top: { kind: 'bomber', fabric: 'suede', color: 0xa67646, rib: 0x7a5632, open: 0.03, openTop: 1.35, hem: 0.975, ease: 0.032, sleeveEase: 0.02, hemTight: 0.016, collar: 'rib', cuff: 'rib', stitch: 0x7a5632, flut: 0.3 },
    inner: { kind: 'tee', color: 0xe9e2cf, fabric: 'jersey' }, bottom: { color: 0xb0986a, fabric: 'camo', width: 1.05, hem: 0.125, stitch: 0x7a6a44 }, beltColor: 0x3a2416, shoes: 'loafer', shoeColor: 0x4a2a1a, sockColor: 0xe6dfcd },
];
const BLINK = -0.68;
const ROUGH = { leather: 0.42, suede: 1, quilt: 0.6 };

export function createRider(ctx) {
  const group = new THREE.Group(); group.name = 'rider';
  const { bones: B, skeleton } = createSkeleton(); group.add(B.root);
  const bindM = new THREE.Matrix4();
  const flutU = { uT: { value: 0 }, uHair: { value: 0 }, uCloth: { value: 0 } };
  const flutter = (mat, amp) => { mat.onBeforeCompile = (sh) => { sh.uniforms.uT = flutU.uT; sh.uniforms.uAmp = flutU[amp]; sh.vertexShader = 'attribute float flut;\nuniform float uT;\nuniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normal * ((sin(uT * 17.0 + position.y * 38.0 + position.x * 21.0) * 0.6 + sin(uT * 29.0 + position.z * 47.0) * 0.4) * flut * uAmp);'); }; return mat; };
  const skinned = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(skeleton, bindM); m.frustumCulled = false; m.castShadow = true; group.add(m); return m; };

  // ---------------- head ----------------
  const { geo: skinGeo, head } = buildSkin(BI);
  const ft = paintFace(512);                       // painted placeholder / fallback until the photo-based texture loads
  const skinMat = new THREE.MeshPhysicalMaterial({ map: ft.map, bumpMap: ft.bump, bumpScale: 0.6, roughness: 0.6, envMapIntensity: 0.7, specularIntensity: 0.55, sheen: 0.15, sheenColor: new THREE.Color(1, 0.5, 0.4), sheenRoughness: 0.5 });
  skinned(skinGeo, skinMat);
  const ho = jpos('head');
  const eyes = new THREE.Mesh(buildEyes(ho), new THREE.MeshStandardMaterial({ map: paintEye(), roughness: 0.1 })); B.head.add(eyes);
  const htx = paintHair();
  const hair = new THREE.Mesh(buildHair(ho), flutter(new THREE.MeshPhongMaterial({ map: htx.map, alphaMap: htx.alpha, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, specular: 0x30261c, shininess: 22 }), 'uHair')); B.head.add(hair);
  const btx = paintBeardShell(); btx.alpha.channel = 1;
  const beard = new THREE.Mesh(buildBeard(head, ho), new THREE.MeshLambertMaterial({ map: ft.map, alphaMap: btx.alpha, alphaTest: 0.42, vertexColors: true })); B.head.add(beard);
  const ring = new THREE.Mesh(buildEarring(ho), new THREE.MeshStandardMaterial({ color: 0xdadade, metalness: 1, roughness: 0.22 })); B.head.add(ring);

  // face texture derived from James's own photos (baked offline into the head's UV layout)
  { const L = new THREE.TextureLoader(), dir = './assets/rider/';
    L.load(dir + (ctx.isMobile ? 'face_1k.jpg' : 'face.jpg'), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; skinMat.map = t; skinMat.needsUpdate = true; beard.material.map = t; beard.material.needsUpdate = true; ft.map.dispose(); }, undefined, () => {});
    L.load(dir + 'face_bump.jpg', (t) => { t.anisotropy = 4; const old = skinMat.bumpMap; skinMat.bumpMap = t; skinMat.bumpScale = 0.9; skinMat.needsUpdate = true; old.dispose(); }, undefined, () => {}); }
  const lidB = buildLids(ho), lids = new THREE.Mesh(lidB.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.7 })); lids.position.fromArray(lidB.pivot); B.head.add(lids);
  let blinkT = 2, blink = 0;

  // ---------------- body / outfits ----------------
  const handTex = (() => { const c = makeCanvas(128), x = c.getContext('2d'); x.fillStyle = rgb(204, 160, 136); x.fillRect(0, 0, 128, 128); overlay(x, noiseCanvas(128, 16, 8, 1.5), 'soft-light', 0.2, 1); x.strokeStyle = 'rgba(70,45,30,0.06)'; x.lineWidth = 0.8; for (let i = 0; i < 260; i++) { const px = (i * 37.7) % 128, py = (i * 53.3) % 128; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 2, py + 5); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const handMat = new THREE.MeshStandardMaterial({ map: handTex, roughness: 0.6, envMapIntensity: 0.75 });
  let cur = null;
  function setOutfit(id) {
    const s = OUTFITS.find((o) => o.id === id) || OUTFITS[0];
    if (cur && cur.id === s.id) return;
    if (cur) for (const m of cur.meshes) { group.remove(m); m.geometry.dispose(); if (m.material !== handMat) { m.material.map.dispose(); m.material.dispose(); } }
    const top = skinned(buildTop(s), flutter(new THREE.MeshStandardMaterial({ map: paintTop(s), roughness: ROUGH[s.top.fabric] ?? 0.9, side: THREE.DoubleSide }), 'uCloth'));
    const bot = skinned(buildBottom(s), new THREE.MeshStandardMaterial({ map: paintBottom(s), roughness: 0.86, side: THREE.DoubleSide }));
    const hands = skinned(buildSkinParts(s), handMat);
    top.receiveShadow = bot.receiveShadow = true;
    cur = { id: s.id, meshes: [top, bot, hands] };
  }

  // ---------------- posing ----------------
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
  const a = V(), b = V(), c = V(), d = V(), e = V(), f = V(), n = V();
  // matrix of a bone in rider-group space
  function chain(bone, out) { out.identity(); const st = []; for (let o = bone; o && o !== group; o = o.parent) st.push(o); for (let i = st.length - 1; i >= 0; i--) { st[i].updateMatrix(); out.multiply(st[i].matrix); } return out; }
  // analytic two-bone IK. target & pole in rider space. sign: +1 legs (knee towards pole), -1 arms
  function ik(up, lo, l1, l2, target, pole, sign) {
    chain(up.parent, m1); m2.copy(m1).invert();
    a.copy(target).applyMatrix4(m2); b.copy(pole).transformDirection(m2);
    const s = up.position; d.subVectors(a, s); const dist = clamp(d.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3); d.normalize();
    const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    b.addScaledVector(d, -b.dot(d)).normalize();
    c.copy(s).addScaledVector(d, l1 * cosA).addScaledVector(b, l1 * sinA);          // elbow / knee
    e.copy(s).addScaledVector(d, dist);                                              // reachable end
    n.crossVectors(d, b).multiplyScalar(sign).normalize();
    f.subVectors(s, c).normalize(); a.crossVectors(n, f); m3.makeBasis(n, f, a); up.quaternion.setFromRotationMatrix(m3);
    f.subVectors(c, e).normalize(); a.crossVectors(n, f); m3.makeBasis(n, f, a); q1.setFromRotationMatrix(m3);
    lo.quaternion.copy(up.quaternion).invert().multiply(q1);
  }
  // set a bone's orientation in rider space
  function orient(bone, qWorld) { chain(bone.parent, m1); q2.setFromRotationMatrix(m1).invert(); bone.quaternion.copy(q2).multiply(qWorld); }
  const L = { arm1: 0.3, arm2: 0.27, leg1: 0.425, leg2: 0.42 };
  let pose = 'stand', bike = null, rideLean = 0.25, T = 0, look = 0, spd = 0, leanS = 0;
  const reset = () => { for (const k in B) { B[k].quaternion.identity(); B[k].position.copy(B[k].userData.bind); } };
  const fingers = (side, c1, c2, th) => { const s = side === 'R' ? -1 : 1; B['fA' + side].rotation.set(0, 0, s * c1); B['fB' + side].rotation.set(0, 0, s * c2); B['th' + side].rotation.set(th[0], s * th[1], s * th[2]); };

  function spineRide(Lean) { B.hips.rotation.set(0.1, 0, 0); B.spine.rotation.set(-(Lean * 0.55 + 0.1), 0, 0); B.chest.rotation.set(-Lean * 0.45, 0, 0); }
  function solveLean() {
    if (!bike) return; const an = bike.anchors; let lo = 0, hi = 0.85;
    const want = L.arm1 + L.arm2 + 0.045;
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; B.hips.position.set(an.seat.x, an.seat.y + 0.118, an.seat.z + 0.02); spineRide(mid); chain(B.armR, m1); a.setFromMatrixPosition(m1); const dist = a.distanceTo(an.gripR); if (dist > want * 0.93) lo = mid; else hi = mid; }
    rideLean = clamp((lo + hi) / 2, 0.05, 0.8);
  }
  const handF = V(0, -0.3, -0.954), handN = V(0, -0.954, 0.3);
  function applyRide(st) {
    const an = bike.anchors, br = Math.sin(T * 1.6), sp = clamp(spd / 16);
    B.hips.position.set(an.seat.x, an.seat.y + 0.118 + br * 0.0015, an.seat.z + 0.02);
    spineRide(rideLean + sp * 0.05 + br * 0.006);
    B.hips.rotation.z = -leanS * 0.15; B.chest.rotation.y = -look * 0.12; B.chest.rotation.z = leanS * 0.1;
    B.neck.rotation.set(rideLean * 0.35 + 0.05, -look * 0.35, 0); B.head.rotation.set(rideLean * 0.42 + 0.07, -look * 0.5, look * 0.06);
    for (const side of ['R', 'L']) {
      const sx = side === 'R' ? 1 : -1, grip = an['grip' + side], peg = an['peg' + side];
      // arm: wrist sits behind and above the grip so the palm rests on it
      a.copy(grip).addScaledVector(handF, -0.08).addScaledVector(handN, -0.03);
      const tgt = V().copy(a); ik(B['arm' + side], B['fore' + side], L.arm1, L.arm2, tgt, V(sx * 0.32, -1, 0.3), -1);
      d.set(-sx, 0, 0);                                                     // thumb direction
      if (side === 'R') m3.makeBasis(V().copy(handN).negate(), V().copy(handF).negate(), V().copy(d).negate()); else m3.makeBasis(handN, V().copy(handF).negate(), V().copy(d).negate());
      q3.setFromRotationMatrix(m3); orient(B['hand' + side], q3);
      fingers(side, 1.05, 1.25, [0.5, 0.2, -0.55]);
      // leg: ankle above the peg
      const ft2 = V(peg.x, peg.y + 0.1, peg.z + 0.05); ik(B['thigh' + side], B['shin' + side], L.leg1, L.leg2, ft2, V(sx * 0.1, 0.3, -1), 1);
      q3.setFromEuler(new THREE.Euler(-0.1, -sx * 0.1, 0, 'YXZ')); orient(B['foot' + side], q3);
    }
  }
  function applyStand() {
    const br = Math.sin(T * 1.25), sway = Math.sin(T * 0.37);
    B.hips.position.set(0.014 + sway * 0.004, 0.98 - 0.008, 0.012); B.hips.rotation.set(0.0, 0.05, 0.035);
    B.spine.rotation.set(0.02 + br * 0.008, -0.02, -0.03); B.chest.rotation.set(-0.04 - br * 0.008, -0.03 + sway * 0.01, -0.012);
    const hl = Math.sin(T * 0.23) * 0.12 + Math.sin(T * 0.61) * 0.04;
    B.neck.rotation.set(0.03, hl * 0.4, 0); B.head.rotation.set(-0.01 + Math.sin(T * 0.31) * 0.015, hl * 0.6, 0.015);
    ik(B.thighR, B.shinR, L.leg1, L.leg2, V(0.105, 0.085, 0.02), V(0.1, 0, -1), 1); q3.setFromEuler(new THREE.Euler(0, -0.13, 0)); orient(B.footR, q3);
    ik(B.thighL, B.shinL, L.leg1, L.leg2, V(-0.135, 0.087, -0.055), V(-0.3, 0, -1), 1); q3.setFromEuler(new THREE.Euler(0, 0.3, 0)); orient(B.footL, q3);
    for (const side of ['R', 'L']) { const sx = side === 'R' ? 1 : -1, k = side === 'R' ? 1 : 0.8;
      B['arm' + side].rotation.set(0.05 * k + br * 0.004, 0, sx * (0.085 + br * 0.004)); B['arm' + side].position.y = B['arm' + side].userData.bind.y + br * 0.0025;
      B['fore' + side].rotation.set(0.2 * k, 0, -sx * 0.04); B['hand' + side].rotation.set(0.05, sx * 0.25, -sx * 0.06);
      fingers(side, 0.3, 0.45, [0, 0, 0]); }
  }
  function setPose(mode) { pose = mode === 'ride' ? 'ride' : 'stand'; reset(); if (pose === 'ride') solveLean(); }
  function attachTo(bk) { bike = bk; bk.group.add(group); group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); group.scale.setScalar(1); if (pose === 'ride') { reset(); solveLean(); } }
  function update(dt, st = {}) {
    T += dt; const k = Math.min(1, dt * 5);
    spd = lerp(spd, Math.abs(st.speed || 0), k); look = lerp(look, clamp((st.steer || 0) * 1.6, -1, 1), Math.min(1, dt * 4)); leanS = lerp(leanS, clamp(st.lean || 0, -0.6, 0.6), k);
    if (pose === 'ride' && bike) applyRide(st); else applyStand();
    blinkT -= dt; if (blinkT < 0) { blink = 1; blinkT = 2.4 + Math.random() * 3.6; }
    if (blink > 0) { blink = Math.max(0, blink - dt / 0.17); lids.rotation.x = BLINK * Math.sin(Math.PI * blink) ** 0.6; }
    const w = clamp(spd / 14);
    flutU.uT.value = T; flutU.uHair.value = 0.0005 + w * 0.0045; flutU.uCloth.value = 0.0002 + w * 0.007;
  }
  setOutfit(OUTFITS[0].id); applyStand();
  return { group, outfits: OUTFITS.map((o) => ({ id: o.id, name: o.name })), setOutfit, setPose, attachTo, update, _lids: lids };
}
