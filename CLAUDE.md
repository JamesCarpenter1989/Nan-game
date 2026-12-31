# Nan: a riding game you can explore in the browser

A hyper-realistic 3D copy of part of Nan, northern Thailand, ridden on a black motorbike. three.js r188 (vendored and patched), plain ES modules, no build step.
Live: https://jamescarpenter1989.github.io/Nan-game/hyper/ (`?at=house` starts at his house). A push to `main` publishes in 2-3 minutes.
The build scripts, tests, full-detail pieces and history are in the private repo `nan-game-workshop`. Read its `CLAUDE.md` before changing geometry, shadows or performance.

## This repo is public. Never put in it
- Anyone's photos, or pictures that contain them; planning notes; where the owner stays or has stayed; real phone numbers; real brand logos; real people.
- Google Maps or Street View imagery: reference only, never a texture, never saved. Faces are generated, never traced.

## Where things are
- `hyper/main.js` loop, timing, riding camera, modes (home, ride, walk, viewer), Settings, speed test. `hyper/walk.js` first person on foot. `hyper/controls.js` riding controls.
- `hyper/world.js` loads the streets, all materials, light for the hour, probes, streaming. `hyper/multi.js` one draw per paint: picks detail, cross-fades, casts shadows. `hyper/pipeline.js` air, bloom, final picture, sharpness.
- `hyper/town.js` people and moving vehicles (looks, light, wheels, walking; Settings, "People and traffic"), `hyper/traffic.js` who drives where (plain logic, tested alone in the workshop: `people/sim.mjs`), `hyper/assets/people/`. Tyres of the cars are open under the mudguard, so only the rims turn; the two-wheelers' own wheels are not round and are swapped for those of `hyper/wheels.js`.
- `src/env/sunshadow.js` + `vendor/three.module.js`: sun shadows in one picture of 4 square tiles: near, far A, far B (12 slices, then swap), leaves (two halves, 6 slices). Three places read it: the shader chunk in vendor, `sunSoft` at the top of `hyper/world.js`, and `sh()` in `hyper/pipeline.js`; leaves also read it in `leafPaint`. Change the layout and you must check all four.
- `hyper/plants.js` + `hyper/assets/lib/`: every kind of plant is stored once and used everywhere. A street built this way (all of them now; the older ones keep their thinned leaves: `th` in the entries, `thin` in plants.js) only says which plant stands where (`inst` entries, `plants.bin`); a worker makes the full shapes while loading, leaf for leaf, so nothing after it knows the difference. New streets are built like this: `PLANTS.md` in the workshop. If the library changes, every street that uses it must be placed again.
- `src/player2/` rider and bike. `shadowlod.js` makes the lean riding model.
- `hyper/keep.js`, `hyper/sw.js`: the whole game is stored on the phone; an update fetches only changed files. On a first visit he plays at once and `saver()` in keep.js (a worker) saves the rest, 2 files at a time while riding: more cost 10% of the frames. List `active` = whole game saved; list `partial` = saved in part but enough to open without signal, only ever used with files of its own version. `hyper/files.json` is made at publish by `tools/files.mjs`.
- `hyper/assets/`: pieces corner (top level), mw, m2, m3, m4, m5, hs, sA, sB, sC, sD and sE (roads to ride on, unlike sA to sC; sE has raised floors to walk up to: `floors` in its scene.json, `floorAt` in world.js). sF, sG, sH = the lane from the laundry crossroads to the cafes: each says in its scene.json where its light counts (`lane.box`), where its reflections are taken (`lane.cap`) and where one can go (`path`); a new road piece only needs those and its name in the `JS` list of world.js. `cf` = two cafes and their garden, the end of that lane: like the others, plus `free` (the grounds) and rooms to walk into; `?at=cafes` starts at their drive. Walking and indoor light know two places now, the house and the cafes: the nearest one counts (`near` in walk.js, `atHome` in world.js). `seen.bin` lists what can be seen from where and depends on the order of meshes: after any rebuild or split it must be made again (`pvs.py` in the workshop) or things vanish. The site must stay under 1 GB.
- The big files (all of `hyper/assets`) are fetched from Cloudflare (Workers project `nan-files`), each under its own fingerprint. At every push to `main` the workflow uploads them, checks every one, and only then publishes the game. `hyper/files.json` (`far`) says where; `nanWays` in `hyper/index.html`, `from` in `hyper/keep.js` and the last line of `hyper/sw.js` read it. Code keeps asking for `./hyper/assets/...`: go through `fetch` or `TextureLoader.loadAsync`, nothing else is redirected. No file may be over 25 MiB. The originals stay in this repo. GitHub's site no longer carries them (about 77 MB instead of 947). Way back if Cloudflare fails: on GitHub, Actions, Deploy to GitHub Pages, Run workflow, tick "Way back": then everything comes from GitHub again. That worked only while it all fitted in 1 GB: check the size first (about 640 MB on 31 Dec 2026).

## Hard-won rules
- Bike and camera use the same time step. Do not feed raw frame times to movement, and never halve the frame rate on purpose: both were tried and made riding jerky.
- Nothing may pop: changes of detail melt over 380 ms.
- One eased light (`uWho`) lights the rider and bike. No per-frame capture of the street.
- A still picture proves nothing about flicker or jerk. Test in motion and standing still over 28+ frames.
- Leaves are the dearest thing on screen. Keep them out of the near shadow tile.

## Before every push to main
Run the checks in the workshop's `CLAUDE.md` that fit the change, look at real pictures by day and night, and say plainly what was not checked.
