# Nan — module contracts (test section)

Plain ES modules, no build step. `three` is vendored (r188) and mapped in `index.html`:
`import * as THREE from 'three'` and `import ... from 'three/addons/utils/BufferGeometryUtils.js'`.
Only BufferGeometryUtils is vendored under `vendor/addons/`; copy any other addon you need from
`/tmp/t3/package/examples/jsm/` into `vendor/addons/` (same sub-path).

Units: metres, seconds, radians. +Y up. World X east, Z south.
Every module receives `ctx` from `src/core/ctx.js` (read it — it's short).
Do not edit `src/core/ctx.js`, `src/main.js` or `index.html`; if you need a contract change, say so in your report.

Target: a mid-range Android phone in Chrome. Budget for the whole scene: < 300 draw calls,
< 600k triangles, textures generated on canvas at ≤ 1024 px (2048 only for something hero-sized).
Merge static geometry by material. No external network assets (no CDNs, no remote images).

Art direction: realistic materials, warm golden light all day (never white/blue-grey midday),
not photographic — the look of a beautifully lit stylised-realistic game.

## src/env/env.js — lighting, sky, time, mist
```js
export function createEnvironment(ctx) -> {
  setHour(h),            // 0..24, instant
  update(dt, focus),     // focus: THREE.Vector3 (player). Moves sun shadow camera to follow it.
  get hour(), get night(), get mist()
}
```
Writes `ctx.env.hour/night/mist/sunDir` and calls `ctx.night.apply(night)` whenever the hour changes.
Owns: renderer tone mapping/exposure, sky, sun + moon, hemisphere light, fog, scene.environment, stars, mist.

## src/world/street.js — the test street
```js
export function buildStreet(ctx) -> {
  spawn: {x, z, heading},              // heading: radians, 0 = facing -Z (north)
  bounds: {minX, maxX, minZ, maxZ},
  pois: [{name, thai?, x, z, r}],      // shown as toasts when the player rides near
  update?(dt)                          // optional
}
```
Adds meshes to `ctx.scene`, pushes collision boxes to `ctx.colliders`, registers night glow via `ctx.night`.
Ground is flat at y = 0 (roads, pavements may be a few cm higher; the bike rides at y = 0).

## src/player/bike.js — Kawasaki W175 + riding physics
```js
export function createBike(ctx) -> {
  group,                     // THREE.Group; origin = ground point between the wheels, facing -Z at heading 0
  anchors,                   // bike-local Vector3s: {seat, gripL, gripR, pegL, pegR}
  state,                     // {x, z, heading, speed (m/s), lean (rad), steer (rad)}
  update(dt, input, bounds), // input: {throttle 0..1, brake 0..1, steer -1..1}; collides with ctx.colliders
  place(x, z, heading),
  sound: { start(), stop() } // WebAudio engine note, started on first user gesture (optional but wanted)
}
```
Registers its headlight/tail light with `ctx.night`. Applies its own lean/steer/wheel spin/suspension to the group.

## src/player/rider.js — James (the player character)
```js
export function createRider(ctx) -> {
  group,                       // origin = between the feet on the ground, facing -Z
  outfits: [{id, name}],
  setOutfit(id),
  setPose(mode),               // 'stand' | 'ride'
  attachTo(bike),              // in 'ride' mode the rider is parented into bike.group and uses bike.anchors
  update(dt, {speed, steer, lean})  // idle breathing, head looking into turns, hair/jacket motion
}
```
