// Bind-pose skeleton (rider space: metres, origin between the feet, facing -Z, +X = his right).
import * as THREE from 'three';
export const JOINTS = {
  root: [null, 0, 0, 0],
  hips: ['root', 0, 0.98, 0.01], spine: ['hips', 0, 1.10, 0.015], chest: ['spine', 0, 1.27, 0.02], neck: ['chest', 0, 1.50, 0.025], head: ['neck', 0, 1.625, 0.012],
  armR: ['chest', 0.182, 1.455, 0.015], foreR: ['armR', 0.182, 1.155, 0.015], handR: ['foreR', 0.182, 0.885, 0.015],
  fAR: ['handR', 0.182, 0.788, 0.015], fBR: ['fAR', 0.18, 0.754, 0.015], thR: ['handR', 0.174, 0.853, -0.016],
  armL: ['chest', -0.182, 1.455, 0.015], foreL: ['armL', -0.182, 1.155, 0.015], handL: ['foreL', -0.182, 0.885, 0.015],
  fAL: ['handL', -0.182, 0.788, 0.015], fBL: ['fAL', -0.18, 0.754, 0.015], thL: ['handL', -0.174, 0.853, -0.016],
  thighR: ['hips', 0.098, 0.93, 0.01], shinR: ['thighR', 0.098, 0.505, 0.01], footR: ['shinR', 0.098, 0.085, 0.01],
  thighL: ['hips', -0.098, 0.93, 0.01], shinL: ['thighL', -0.098, 0.505, 0.01], footL: ['shinL', -0.098, 0.085, 0.01],
};
export const BONE_NAMES = Object.keys(JOINTS);
export const BI = Object.fromEntries(BONE_NAMES.map((n, i) => [n, i]));
export const jpos = (n) => JOINTS[n].slice(1);
export function createSkeleton() {
  const bones = {}, list = [];
  for (const n of BONE_NAMES) {
    const [par, x, y, z] = JOINTS[n], b = new THREE.Bone(); b.name = n;
    if (par) { const p = JOINTS[par]; b.position.set(x - p[1], y - p[2], z - p[3]); bones[par].add(b); } else b.position.set(x, y, z);
    b.userData.bind = b.position.clone(); bones[n] = b; list.push(b);
  }
  bones.root.updateMatrixWorld(true);
  return { bones, list, skeleton: new THREE.Skeleton(list) };
}
