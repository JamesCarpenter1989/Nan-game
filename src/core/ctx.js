// Shared context passed to every module. Keep this tiny and stable:
// all modules build against it (see CONTRACTS.md).
import * as THREE from 'three';

export function createCtx(renderer, scene, camera) {
  const ctx = {
    THREE, renderer, scene, camera,
    isMobile: matchMedia('(pointer:coarse)').matches || innerWidth < 820,
    // Oriented boxes the bike collides with: {x, z, hw, hd, ry} (metres, ry radians about Y)
    colliders: [],
    // Current environment state, written by env.js every frame
    env: { hour: 9, night: 0, mist: 0, sunDir: new THREE.Vector3(0.4, 0.8, 0.3) },
    // Night lighting registry. Modules register things that glow at night;
    // env.js calls ctx.night.apply(n) with n = 0 (day) .. 1 (full night).
    night: {
      items: [],
      // Emissive material: emissiveIntensity = base * n (+ dayBase when n = 0)
      mat(m, base = 1, dayBase = 0) { this.items.push({ kind: 'mat', m, base, dayBase }); return m; },
      // Light (PointLight/SpotLight): intensity = base * n, hidden when n < 0.02
      light(l, base) { this.items.push({ kind: 'light', l, base }); return l; },
      // Transparent additive mesh (light pools, glow cards): opacity = base * n
      glow(mesh, base = 1) { this.items.push({ kind: 'glow', mesh, base }); return mesh; },
      apply(n) {
        for (const it of this.items) {
          if (it.kind === 'mat') it.m.emissiveIntensity = it.dayBase + (it.base - it.dayBase) * n;
          else if (it.kind === 'light') { it.l.intensity = it.base * n; it.l.visible = n > 0.02; }
          else { it.mesh.material.opacity = it.base * n; it.mesh.visible = n > 0.02; }
        }
      },
    },
    // Per-frame callbacks: fn(dt, ctx)
    updaters: [],
    onUpdate(fn) { this.updaters.push(fn); },
  };
  return ctx;
}
