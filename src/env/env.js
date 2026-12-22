// STUB — replaced by the env helper.
import * as THREE from 'three';
export function createEnvironment(ctx) {
  const { scene, renderer } = ctx;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.background = new THREE.Color(0xe8d6ba); scene.fog = new THREE.Fog(0xe2d2b6, 60, 900);
  const sun = new THREE.DirectionalLight(0xffdcb2, 2.6); sun.position.set(40, 80, 30); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xf2e2c8, 0x846c4c, 0.8));
  let hour = 9;
  return { setHour(h) { hour = h; const n = h < 6 || h > 19 ? 1 : 0; ctx.env.hour = h; ctx.env.night = n; ctx.night.apply(n); }, update() {}, get hour() { return hour; }, get night() { return ctx.env.night; }, get mist() { return 0; } };
}
