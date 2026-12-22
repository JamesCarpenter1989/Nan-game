// STUB — replaced by the rider helper.
import * as THREE from 'three';
export function createRider(ctx) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.2, 4, 12), new THREE.MeshStandardMaterial({ color: 0x3a5a8a })); body.position.y = 0.85; group.add(body);
  return { group, outfits: [{ id: 'denim', name: 'Denim & olive' }], setOutfit() {}, setPose(m) { body.position.y = m === 'ride' ? 1.2 : 0.85; },
    attachTo(bike) { bike.group.add(group); group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); }, update() {} };
}
