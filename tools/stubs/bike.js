// STUB — replaced by the bike helper.
import * as THREE from 'three';
export function createBike(ctx) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 2), new THREE.MeshStandardMaterial({ color: 0x111111 })).translateY(0.5));
  const state = { x: 0, z: 0, heading: 0, speed: 0, lean: 0, steer: 0 };
  const anchors = { seat: new THREE.Vector3(0, 0.78, 0.1), gripL: new THREE.Vector3(-0.35, 1.0, -0.55), gripR: new THREE.Vector3(0.35, 1.0, -0.55), pegL: new THREE.Vector3(-0.2, 0.3, 0.05), pegR: new THREE.Vector3(0.2, 0.3, 0.05) };
  function sync() { group.position.set(state.x, 0, state.z); group.rotation.set(0, state.heading, 0); }
  return { group, anchors, state, sound: null,
    place(x, z, h) { state.x = x; state.z = z; state.heading = h; sync(); },
    update(dt, inp) { state.speed += (inp.throttle * 6 - inp.brake * 10 - state.speed * 0.3) * dt; state.speed = Math.max(0, state.speed);
      state.steer = inp.steer * 0.5; state.heading -= inp.steer * dt * 1.2 * Math.min(1, state.speed / 3);
      state.x -= Math.sin(state.heading) * state.speed * dt; state.z -= Math.cos(state.heading) * state.speed * dt; sync(); } };
}
