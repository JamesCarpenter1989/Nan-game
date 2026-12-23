// Kawasaki W175 — model, riding physics, lights and engine note. See CONTRACTS.md.
import * as THREE from 'three';
import { buildBikeModel, makeBikeMaterials, DIM } from './bike/model.js';
import { createPhysics, TUNE } from './bike/physics.js';
import { createEngineSound } from './bike/sound.js';

export function createBike(ctx) {
  const group = new THREE.Group(); group.name = 'bike'; group.rotation.order = 'YXZ';
  const model = buildBikeModel(), M = makeBikeMaterials(), G = model.geo;
  const mesh = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; return m; };

  // sprung mass: frame, tank, engine + the steered front end
  const sprung = new THREE.Group(); group.add(sprung);
  sprung.add(mesh(G.body, M.palette), mesh(G.bodyPaint, M.paint), mesh(G.tail, M.tail, false));
  const steerG = new THREE.Group(); sprung.add(steerG);
  steerG.position.copy(DIM.pivot);
  const qRake = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), DIM.rake), qSteer = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  steerG.quaternion.copy(qRake);
  steerG.add(mesh(G.front, M.palette), mesh(G.frontPaint, M.paint, false), mesh(G.lens, M.lens, false));
  const wheelF = mesh(G.wheelF, M.palette), wheelR = mesh(G.wheelR, M.palette);
  const wheelFRest = new THREE.Vector3(0, DIM.rF, DIM.zF).applyMatrix4(model.steerInv);
  const forkAxis = new THREE.Vector3(0, Math.cos(DIM.rake), -Math.sin(DIM.rake));   // world-up seen from the steering frame
  wheelF.position.copy(wheelFRest); steerG.add(wheelF);
  wheelR.position.set(0, DIM.rR, DIM.zR); group.add(wheelR);

  // ---- lights
  ctx.night.mat(M.lens, 3.2, 0.22);
  ctx.night.mat(M.tail, 2.6, 0.3);
  const spot = new THREE.SpotLight(0xffe3b4, 0, 60, 0.5, 0.8, 1.3);
  spot.castShadow = false; spot.visible = false;
  spot.position.copy(model.headlightPos).applyMatrix4(model.steerInv);
  spot.target.position.set(0, 0.25, -16).applyMatrix4(model.steerInv);
  steerG.add(spot, spot.target);
  ctx.night.light(spot, 170);
  const glow = (color, size, pos, parent, base) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(size); s.position.copy(pos); s.visible = false; parent.add(s); ctx.night.glow(s, base); return s;
  };
  glow(0xffe2b0, 0.55, model.headlightPos.clone().applyMatrix4(model.steerInv), steerG, 0.75);
  glow(0xff3a20, 0.5, model.tailPos, sprung, 0.7);

  // ---- state / physics / sound
  const state = { x: 0, z: 0, heading: 0, speed: 0, lean: 0, steer: 0 };
  const phys = createPhysics(state);
  const engine = createEngineSound();
  let time = 0, pitch = 0, bob = 0, bobV = 0, envMode = 0;
  // terrain: the two wheels sit on ctx.heightAt, which gives the bike its height and its nose-up / nose-down slope
  const ground = { y: 0, slope: 0, pitch: 0 };
  const WB = Math.abs(DIM.zF - DIM.zR) || 1.3;
  function feel(dt) {
    const hAt = ctx.heightAt; if (!hAt) { ground.y = ground.slope = ground.pitch = 0; return; }
    const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading);
    const hF = hAt(state.x - fx * DIM.zF, state.z - fz * DIM.zF), hR = hAt(state.x - fx * DIM.zR, state.z - fz * DIM.zR);
    ground.y = (hF + hR) / 2; ground.slope = (hF - hR) / WB;
    const a = Math.atan(ground.slope); ground.pitch = dt > 0 ? ground.pitch + (a - ground.pitch) * (1 - Math.exp(-dt * 12)) : a;
  }

  function syncEnv() {
    // Chrome and gloss black need something to reflect: use the scene's environment when env.js provides one.
    const want = ctx.scene.environment ? 1 : 2;
    if (want !== envMode) {
      envMode = want;
      for (const m of [M.palette, M.paint, M.lens, M.tail]) { m.envMap = want === 2 ? M.fallbackEnv : null; m.needsUpdate = true; }
    }
    if (envMode === 2) { const k = 1 - 0.88 * (ctx.env.night || 0); for (const m of [M.palette, M.paint, M.lens, M.tail]) m.envMapIntensity = k; }
  }

  function sync(dt) {
    syncEnv();
    time += dt;
    const v = state.speed;
    feel(dt);
    group.position.set(state.x, ground.y, state.z);
    group.rotation.set(ground.pitch, state.heading, -state.lean);
    qSteer.setFromAxisAngle(Y, -state.steer);
    steerG.quaternion.copy(qRake).multiply(qSteer);
    wheelF.rotation.x -= v * dt / DIM.rF; wheelR.rotation.x -= v * dt / DIM.rR;
    // squat / dive and a little road + engine life
    const pT = Math.max(-0.042, Math.min(0.03, phys.accel * 0.0042));
    pitch += (pT - pitch) * (1 - Math.exp(-dt * 7));
    const rough = Math.min(1, Math.abs(v) / 9);
    const target = -Math.abs(pitch) * 0.2 + Math.sin(time * 12.7) * Math.sin(time * 7.1 + 1) * 0.0028 * rough - phys.hit * 0.012;
    bobV += ((target - bob) * 160 - bobV * 15) * dt; bob += bobV * dt;
    const shake = Math.sin(time * engine.rpm / 120 * Math.PI * 2) * 0.0007 * (1 - rough * 0.7);
    sprung.position.set(shake * 0.6, bob + shake, 0);
    sprung.rotation.x = pitch;
    // keep the front tyre on the road while the body moves on its forks
    const dy = bob + 0.66 * pitch;
    wheelF.position.copy(wheelFRest).addScaledVector(forkAxis, -dy);
  }

  function update(dt, input, bounds) {
    dt = Math.min(dt || 0, 0.05);
    if (dt > 0) {
      const n = dt > 0.021 ? 2 : 1;
      for (let i = 0; i < n; i++) phys.step(dt / n, input || IDLE_INPUT, bounds, ctx.colliders);
      // hills: a little slower going up, a little faster coming down (never enough to roll away from a standstill)
      if (state.speed > 0.4 && ground.slope) state.speed = Math.max(0.4, Math.min(TUNE.topSpeed * 1.06, state.speed - 9.81 * 0.55 * ground.slope * dt));
      engine.update(dt, state.speed, phys.thr);
    }
    sync(dt);
  }
  const IDLE_INPUT = { throttle: 0, brake: 0, steer: 0 };

  function place(x, z, heading = 0) {
    state.x = x; state.z = z; state.heading = heading; state.speed = 0; state.lean = 0; state.steer = 0;
    phys.accel = 0; phys.reversing = false; phys.revT = 0;
    sync(0);
  }
  sync(0);

  return {
    group, anchors: model.anchors, state, update, place,
    sound: { start: () => engine.start(), stop: () => engine.stop() },
    // extras (not in the contract): tuning constants and the physics core, used by tests
    tune: TUNE, physics: phys, engine,
  };
}
