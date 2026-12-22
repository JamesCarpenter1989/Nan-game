// STUB — replaced by the street helper.
import * as THREE from 'three';
export function buildStreet(ctx) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x777066 }));
  g.rotation.x = -Math.PI / 2; ctx.scene.add(g);
  return { spawn: { x: 0, z: -200, heading: 0 }, bounds: { minX: -100, maxX: 100, minZ: -400, maxZ: 0 }, pois: [] };
}
