// Realism test: the station corner and the teak house. Same bike, rider, controls and sky as the game (../src); own world.
import * as THREE from 'three';
import { createCtx } from '../src/core/ctx.js';
import { createControls } from './controls.js';

{ const P = THREE.TextureLoader.prototype, one = P.loadAsync; P.loadAsync = async function (u, f) { let a; for (let i = 0; ; i++) { try { const w = window.nanWays ? await nanWays(u) : [u]; a = w.find((q) => q !== a) || w[0]; return await one.call(this, a, f); } catch (e) { if (i > 3) throw new Error('Could not download ' + u); await new Promise((r) => setTimeout(r, 500 * (i + 1))); } } }; } // pictures are asked for again too
const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const kept = (k, v) => { try { if (v === undefined) return localStorage.getItem('nan.' + k); localStorage.setItem('nan.' + k, v); } catch (e) { return null; } };
let going = false; const leave = () => { going = true; try { localStorage.removeItem('nan.back'); } catch (e) { /* fine */ } }; // he asked for another start himself
const showErr = (e) => { if ($('pct') && window.startAgain && (!e || e.type === 'error' || /fetch|download|network|import|missing/i.test(e.message || e))) { console.error(e); startAgain(String(e?.message || 'a picture did not load')); return; } const el = $('err'); el.style.display = 'block'; el.textContent += (e && e.stack || e) + '\n'; console.error(e); };
addEventListener('error', (e) => showErr(e.error || e.message));
addEventListener('unhandledrejection', (e) => showErr(e.reason));

// ---------- renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: /[?&]q=low/.test(location.search), powerPreference: 'high-performance' });
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 820;
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, 2500);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});
const ctx = createCtx(renderer, scene, camera);
ctx.heightAt = () => 0; // ground height at x,z; the street module replaces it with its terrain (src/world/terrain.js)

// ---------- loading screen ----------
let loadMax = 0; function load(t, what) { loadMax = Math.max(loadMax, t); const p = $('pct'); if (!p) return; p.textContent = Math.round(loadMax * 100); $('bar').style.width = loadMax * 100 + '%'; if (what) $('what').textContent = what; }
// the title screen is the live street at night; a link that asks for a place, a time or the wardrobe goes straight there
const HOUSE = Q.get('at') === 'house', CAFES = Q.get('at') === 'cafes' /* Horizon Harvest and Huan Hung Tor: the same streets, starting at their drive */, BACK = window.nanBack || null /* where he was when the phone closed the game */, TITLE = !BACK && !HOUSE && !CAFES && !['x', 'h', 'view', 'hour', 'play'].some((k) => Q.has(k)), SPOT = { x: -14, z: -346.2, heading: 1.1, hour: 19.6, eye: [-10.37, 0.62, -345.62], at: [-14.47, 1.12, -346.35], fov: 44 };
if (TITLE) document.body.classList.add('home');

// ---------- modules ----------
const LOW = Q.get('q') === 'low', ALONE = HOUSE && Q.has('alone');
const [{ createEnvironment }, { loadWorld }, { createBike }, { createRider }] = await Promise.all([
  import('../src/env/env.js'), import('./world.js'), import('../src/player/bike.js'), import('../src/player/rider.js'),
]);
const env = createEnvironment(ctx);
env.setHour(9);
const P2 = !Q.has('p1'); // realistic player models (src/player2); ?p1 brings back the old ones
let lightOn; const town = { head: (...a) => street.head(...a) }, early = P2 && new Promise((r) => { lightOn = r; }).then(async (u) => { town.uniforms = u; const [b, r] = await Promise.all([import('../src/player2/bike.js'), import('../src/player2/rider.js')]); return Promise.all([b.loadBike(ctx, { ride: true, street: town, env: () => town.mats?.carpaint?.envMap }), r.loadRider(ctx, { outfit: Q.get('outfit') || kept('outfit') || undefined, street: u })]); }); if (early) early.catch(() => {}); // you and the bike get ready while the streets are being built
const folk = !LOW && !ALONE && !Q.has('notown') ? import('./town.js').then(async (m) => ({ m, data: await m.fetchTown() })).catch((e) => { console.warn('no townspeople', e); return null; }) : null; // the people and the traffic come along while the streets are being built; without them the game goes on
const pet = !LOW && !ALONE && !Q.has('nocat') ? import('./simba.js').then(async (m) => ({ m, data: await m.fetchSimba() })).catch((e) => { console.warn('no cat', e); return null; }) : null; // Simba, the cat of Horizon Harvest
const street = await loadWorld(ctx, env, { base: Q.get('base') || (ALONE ? './hyper/assets/hs/' : './hyper/assets/'), texBase: './hyper/assets/', at: BACK ? (BACK.w ? [BACK.w.x, BACK.w.z] : [BACK.x, BACK.z]) : Q.has('x') ? [+Q.get('x'), +Q.get('z')] : HOUSE ? [-347, -722] : CAFES ? [-173, -1537] : TITLE ? [SPOT.x, SPOT.z] : undefined, who: () => (mode === 'walk' ? walk.p : bike.state), base2: Q.get('base2') || undefined, dev: Q.has('dev'), base3: Q.get('base3') || undefined, low: LOW, light: (u) => lightOn?.(u), progress: (t) => load(t * 0.86) });
load(0.88, 'Getting the bike ready'); Object.setPrototypeOf(town, street);
const [bike, rider] = P2 ? await early : [createBike(ctx), createRider(ctx)];
load(0.94, 'Getting you dressed'); scene.add(bike.group);
const sp = TITLE ? SPOT : HOUSE && street.home ? street.home : CAFES && street.cafes ? street.cafes : street.spawn;
if (BACK) bike.place(BACK.x, BACK.z, BACK.h); else bike.place(+Q.get('x') || sp.x, +Q.get('z') || sp.z, Q.has('h') ? +Q.get('h') : sp.heading);
const lod = P2 && street.warmUp ? await import('../src/player2/shadowlod.js') : null; if (lod) await lod.lightShadows(scene); street.settle?.(); const own = () => { for (const g of [bike.group, rider.group]) g.traverse((q) => { if (q.isMesh) { q.userData.nearShadow = true; if (street.warmUp) q.receiveShadow = mode === 'viewer'; } }); }; let slimmed = Promise.resolve(); const trim = () => { own(); return slimmed = slimmed.then(() => lod?.slim(bike.group, rider.group, mode === 'ride' || mode === 'walk', mode)).catch((e) => console.warn('slim', e)); }; // you and the bike never need the far shadow picture
if (Q.get('outfit')) rider.setOutfit(Q.get('outfit'));

const sec = (t) => Math.max(0, Math.round(t / 1000)) + ' s', AWAY = BACK?.left ? '\nback after ' + sec(performance.timeOrigin - BACK.left) + ', kept ' + sec(BACK.lived - BACK.left) + (document.wasDiscarded ? ', closed by phone' : '') : ''; // under the frame rate: how long he was away when the game had to begin again, and how long the phone had left it alone
let toastT = 0;
// ---------- game clock: real time, one minute is one minute. Another hour is picked in Time of day (tap the clock) ----------
const HOURS_PER_SEC = 1 / 3600, CLOCK_STEP = 2; let owed = 0; // the light is worked out every 2 seconds, not in every picture: that is a seventh of the step it took when an hour lasted two minutes (sky.js, 0.004)
let hour = BACK ? BACK.hour : Q.has('hour') ? +Q.get('hour') : TITLE ? SPOT.hour : 9.0;
let clockPaused = Q.has('hour');
const fmt = (h) => { h = ((h % 24) + 24 + 1e-6) % 24; /* 6.4 is 06:24, not 06:23 */ const H = Math.floor(h), M = Math.floor((h - H) * 60); return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); };
function setHour(h, fromSlider) {
  if (h >= 11.5 && h < 14.5) { // daily nap
    const prev = hour; h = (fromSlider && prev >= 14.5 && h < prev) ? 11.45 : 14.5;
    if (!fromSlider || Math.abs(prev - h) > 0.5) toast('นอนกลางวัน · zzz', 'Nap time — you sleep through the midday sun');
  }
  if (h >= 24) { h = 5.6; toast('หลับฝันดี', 'You sleep until a misty dawn'); }
  hour = h; env.setHour(h); $('clock').textContent = $('todT').textContent = fmt(h); $('hWhere').textContent = 'Mahawong Road, ' + fmt(h); ctx.lit = h > 17.4 || h < 6.6; $('tod').value = h; sunAt(h);
}
setHour(hour);
const SHEETS = ['timeSheet', 'setSheet']; function sheet(id) { menu(false); for (const k of SHEETS) $(k).classList.toggle('on', k === id); document.body.classList.toggle('sheeted', !!id); if (id === 'timeSheet') $('times').querySelector('.sel')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
$('clock').onclick = $('timeBtn').onclick = $('hTime').onclick = () => sheet('timeSheet'); $('setBtn').onclick = $('hSet').onclick = () => sheet('setSheet'); for (const b of document.querySelectorAll('.shut')) b.onclick = () => sheet(null);
for (const [n, h] of [['Misty dawn', 6.4], ['Morning', 9], ['Afternoon', 16], ['Sunset', 18], ['Night', 19.6]]) { const b = document.createElement('button'); b.className = 'chip'; b.textContent = n; b.dataset.h = h; b.onclick = () => setHour(h, true); $('times').append(b); }
function menu(on = !$('menu').classList.contains('on')) { $('menu').classList.toggle('on', on); }
$('dots').onclick = () => menu();
$('tod').oninput = (e) => { setHour(+e.target.value, true); };

// ---------- toasts / places ----------
function toast(th, en) { const t = $('toast'); t.querySelector('.th').textContent = th || ''; t.querySelector('.en').textContent = en; t.classList.add('on'); toastT = 3.2; }
addEventListener('nansaved', () => toast('', 'Nan is saved. It opens without signal now'));
let lastPoi = null;

// ---------- input ----------
const input = { throttle: 0, brake: 0, steer: 0 };
const keys = {};
addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; startSound(); });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
let soundOn = false;
function startSound() { if (!soundOn && bike.sound) { soundOn = true; try { bike.sound.start(); } catch (e) { console.warn(e); } } }
const phys = bike.physics || {}, geared = !!phys.shift, ctl = createControls({ onTouch: () => { startSound(); menu(false); sheet(null); } });
ctl.setShift((dir, open) => (geared && mode === 'ride' ? phys.shift(dir, open) : 'end'));
let neutral = 0, neutralTold = 0, clutchTold = 0, fastTold = 0, wasCrash = 0;
function readInput(dt) {
  ctl.read(dt, keys, input);
  if (ctl.last === 'clutch' && clutchTold < 2 && ctl.st.gearHeld && toastT <= 0) { clutchTold++; toast('', 'Let go of the throttle to change gear'); }
  if (ctl.last === 'fast' && fastTold < 2 && ctl.st.gearHeld && toastT <= 0) { fastTold++; toast('', 'Too fast for that gear'); }
  neutral = phys.gear === 0 && input.throttle > 0.3 ? neutral + dt : 0;
  if (neutral > 1.4 && neutralTold < 3 && toastT <= 0) { neutralTold++; neutral = -4; toast('', 'You’re in neutral. Swipe the gear peg down for 1st'); }
  if (phys.crashed > 0 && !wasCrash) ctl.buzz([40, 40, 90]); wasCrash = phys.crashed > 0;
}

// ---------- camera ----------
const CAMS = [{ d: 4.8, h: 1.9, look: 1.15 }, { d: 8.5, h: 3.4, look: 1.0 }, { d: 3.0, h: 1.35, look: 1.25 }];
let camI = BACK?.cam || 0, homeT = 0;
$('camBtn').onclick = () => { camI = (camI + 1) % CAMS.length; };
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3();
let camHeading = bike.state.heading, camOn = false; // camOn: the riding view has hold of the bike

// ---------- wardrobe / viewer mode ----------
let mode = Q.get('view') === 'rider' ? 'viewer' : BACK?.w ? 'walk' : TITLE ? 'home' : 'ride', back = 'ride', glide = 0, wardH = null;
const orb = { yaw: 0.5, pitch: 0.12, dist: 5.6 };
const outfitsEl = $('outfits');
const READY = ['denim', 'doubledenim', 'sage']; // outfits rebuilt so far for the realistic rider
for (const o of rider.outfits) {
  if (P2 && !READY.includes(o.id)) continue;
  const b = document.createElement('button'); b.className = 'chip'; b.textContent = o.name; b.dataset.id = o.id;
  b.onclick = () => { rider.setOutfit(o.id); markOutfit(o.id); kept('outfit', o.id); };
  outfitsEl.appendChild(b);
}
let curOutfit = Q.get('outfit') || rider.outfit || rider.outfits[0]?.id;
function markOutfit(id) { curOutfit = id; for (const b of outfitsEl.children) b.classList.toggle('sel', b.dataset.id === id); }
markOutfit(curOutfit);
const standSpot = new THREE.Vector3();
const walk = (await import('./walk.js')).createWalk({ ctx, street, keys, rider, bike, scene, rest: () => CAMS[camI], onRide: () => setMode('ride') }); walk.onBike(() => walk.on());
// the people and the traffic: one switch in Settings, kept for next time
let people = null; { const f = street.traffic && await Promise.race([folk, new Promise((r) => setTimeout(r, 5000))]); /* on a line that hangs the ride does not wait for them */ if (f) try { people = await f.m.createTown({ ctx, street, scene, data: f.data, me: () => { const s = bike.state, w = mode === 'walk'; who.on = w || mode === 'ride'; who.foot = w; const x = w ? walk.p.x : s.x, z = w ? walk.p.z : s.z, t = performance.now(), d = (t - who.t) / 1000; if (w && d > 0.001 && d < 0.3) { who.vx = (x - who.x) / d; who.vz = (z - who.z) / d; } else who.vx = who.vz = 0; who.t = t; who.x = x; who.z = z; who.h = s.heading; who.v = s.speed; who.bike = w ? { x: s.x, z: s.z, h: s.heading } : null; return who; } }); } catch (e) { console.warn('no townspeople', e); } }
const who = { x: 0, z: 0, h: 0, v: 0, vx: 0, vz: 0, t: 0, on: false, foot: false, bike: null }, crowd = (on) => { people?.set(on); $('townBtn').textContent = on ? 'On' : 'Off'; $('townBtn').classList.toggle('sel', on); }; crowd(kept('town') !== 'off'); $('townBtn').onclick = () => { const on = kept('town') === 'off'; kept('town', on ? 'on' : 'off'); crowd(on); };
let simba = null; { const f = street.cafes && await Promise.race([pet, new Promise((r) => setTimeout(r, 5000))]); if (f?.data.W) try { simba = f.m.createSimba({ ctx, street, scene, data: f.data, walk, me: () => { const s = bike.state, w = mode === 'walk'; return w ? { x: walk.p.x, z: walk.p.z, v: walk.p.v, foot: true } : { x: s.x, z: s.z, v: s.speed, foot: false }; } }); } catch (e) { console.warn('no cat', e); } }
// birds, insects, cafes and passing engines: they begin with the bike's own sound, at the first touch
let sounds = null; if (bike.sound?.engine && !Q.has('nosounds')) import('./sounds.js').then((m) => { sounds = m.createSounds({ ctx, street, people, engine: bike.sound.engine, state: (o) => { const s = bike.state, w = mode === 'walk'; o.x = w ? walk.p.x : s.x; o.z = w ? walk.p.z : s.z; o.v = w ? 0 : Math.abs(s.speed); o.hour = wardH ?? hour; o.foot = w; } }); window.nan && (window.nan.sounds = sounds); }).catch((e) => console.warn('no sounds', e));
function setMode(m) {
  if (m === 'viewer' && mode !== 'viewer') back = mode === 'walk' ? 'ride' : mode; const from = mode; mode = m; if (from === 'walk' && m !== 'walk') { walk.stop(); rider.group.visible = true; camera.near = 0.3; if (m === 'ride') camPos.copy(camera.position); /* the riding view carries on from here */ else camera.fov = 58; camera.updateProjectionMatrix(); } if (m !== 'ride') { toastT = 0; $('toast').classList.remove('on'); }
  if (m === 'viewer' && from !== 'viewer') { wardH = hour; if (hour < 6.6 || hour > 17.6) setHour(8.8, true); } else if (m !== 'viewer' && from === 'viewer' && wardH !== null) { if (Math.abs(hour - wardH) > 0.01) setHour(wardH, true); wardH = null; } /* clothes are chosen by daylight */ sheet(null); ctl.release(); camOn = false; document.body.classList.toggle('viewer', m === 'viewer'); document.body.classList.toggle('home', m === 'home'); $('wardrobe').classList.toggle('on', m === 'viewer');
  if (m === 'viewer') {
    rider.setPose('stand');
    scene.add(rider.group);
    // stand beside the bike, on its left, facing the camera side
    const s = bike.state, ox = -Math.cos(s.heading) * 1.1, oz = Math.sin(s.heading) * 1.1;
    standSpot.set(s.x + ox, ctx.heightAt(s.x + ox, s.z + oz), s.z + oz);
    rider.group.position.copy(standSpot); rider.group.rotation.set(0, s.heading + 0.4, 0);
    orb.yaw = s.heading + 0.4 + Math.PI; orb.dist = 5.6; if (soundOn) bike.sound?.stand?.();
  } else if (m === 'walk') { // on foot; the bike waits on its stand
    if (from === 'ride') walk.off(); else { const s = bike.state; walk.start(s.x - Math.cos(s.heading) * 0.9, s.z + Math.sin(s.heading) * 0.9, s.heading); } camera.near = 0.05; camera.updateProjectionMatrix(); if (soundOn && from !== 'ride') bike.sound?.stand?.();
  } else {
    rider.setPose('ride'); rider.attachTo(bike);
    if (m === 'home') { bike.place(SPOT.x, SPOT.z, SPOT.heading); if (phys.gear !== undefined) phys.gear = 0; bike.state.speed = 0; camHeading = SPOT.heading; if (from !== 'viewer') setHour(SPOT.hour, true); }
    if (m === 'ride' && from === 'home') { glide = 1; camPos.set(...SPOT.eye); camHeading = bike.state.heading; try { navigator.wakeLock?.request('screen').catch(() => {}); } catch (e) { /* fine */ } }
    if (m === 'ride' && from !== 'home' && from !== 'walk') { camera.fov = 58; camera.updateProjectionMatrix(); }
  }
  if (m === 'viewer') { camera.fov = 32; /* a portrait lens: a wide one up close swells the nose */ camera.updateProjectionMatrix(); }
  if (lod) for (const g of [bike.group, rider.group]) lod.rideDetail(g, m !== 'viewer'); trim(); // full detail only where you can see it
}
$('muteBtn').onclick = (e) => { startSound(); const m = bike.sound.mute?.(); e.currentTarget.textContent = m ? 'Off' : 'On'; e.currentTarget.classList.toggle('sel', !m); };
$('wardBtn').onclick = $('hWard').onclick = () => setMode(mode === 'viewer' ? back : 'viewer');
$('rideBtn').onclick = () => setMode(back); $('goBtn').onclick = () => { startSound(); setMode('ride'); }; $('homeBtn').onclick = () => { if (HOUSE || CAFES) { leave(); location.href = location.pathname; } else setMode('home'); }; $('houseBtn').onclick = $('hHouse').onclick = () => { leave(); location.href = location.pathname + (HOUSE ? '' : '?at=house'); }; if (HOUSE) $('houseBtn').textContent = 'Back to town'; $('hCafes').onclick = () => { leave(); location.href = location.pathname + '?at=cafes'; };
$('footBtn').onclick = () => { menu(false); if (mode === 'walk') setMode('ride'); else if (Math.abs(bike.state.speed) < 0.6) setMode('walk'); else toast('', 'Stop the bike first'); };
let drag = null;
canvas.addEventListener('pointerdown', (e) => { if (mode === 'viewer') drag = { x: e.clientX, y: e.clientY, yaw: orb.yaw, pitch: orb.pitch }; });
addEventListener('pointermove', (e) => { if (drag) { orb.yaw = drag.yaw - (e.clientX - drag.x) * 0.008; orb.pitch = Math.max(-0.35, Math.min(0.8, drag.pitch + (e.clientY - drag.y) * 0.005)); } });
addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('wheel', (e) => { if (mode === 'viewer') orb.dist = Math.max(1.35, Math.min(9, orb.dist * (1 + e.deltaY * 0.001))); }, { passive: true });
setMode(mode); if (BACK?.w) walk.start(BACK.w.x, BACK.w.z, BACK.w.yaw, BACK.w.y + 0.05);

// ---------- loop ----------
const timer = new THREE.Timer(); timer.connect?.(document);
const camRest = new THREE.Vector3(); let headAim = 0, camLens = null, camBack = 0, camUp = 0, camLift = 0; let fpsAcc = 0, fpsN = 0, dtS = 1 / 60, lag = 0;
// even pacing: these screens hop between 60 and 120 ticks a second on their own, and a game that follows them shows a mix of short and long frames, which looks jittery even at 80 fps. So: a steady 60, whatever the screen is doing (a 90 Hz screen keeps its 90)
// how long one tick of the screen is right now, and how many ticks each picture stays up (1 at 60 or 90 Hz, 2 at 120). It never holds back further than that: halving the rate when he falls behind was tried and felt far worse
let tPrev = 0, tDraw = 0, ticks = [], hz = 0, tick = 1000 / 60, late = 0, drawn = 0; const due = () => Math.max(1, Math.ceil(10.6 / tick));
function pace(gap) { drawn++; if (gap > (due() + 0.6) * tick) late++; if (drawn < 90) return; if (street.perf) { street.perf.late = late / drawn; street.perf.hz = 1000 / tick; street.perf.aim = 1000 / (due() * tick); } drawn = late = 0; }
const free = Q.has('full'); let made = 0;
const recent = []; let ri = 0;
const rode = new Uint8Array(4096); let rides = 0, mine = 0; // the last 45 seconds or so of riding, for the speed test: 1 in time, else late, and what the picture before it was busy with: 2 reflections, 3 our own code, 4 building streets, 5 none of these (the graphics side)
function loop(t) {
  const d = t - tPrev; tPrev = t; if (d > 3 && d < 60) { ticks.push(d); if (ticks.length >= 90) { ticks.sort((a, b) => a - b); hz = 1000 / ticks[6]; ticks = []; } }
  if (d > 3 && d < 40) { recent[ri++ % 24] = d; if (ri % 12 === 0) { const q = recent.slice(0, Math.min(ri, 24)).sort((a, b) => a - b); tick = q[q.length >> 2]; } } const n = free ? 0 : due(); if (n && t - tDraw < (n - 0.4) * tick) return; const gap = t - tDraw; if (n && gap < 200) { pace(gap); if (street.pot && mode === 'ride' && bike.state.speed > 1) rode[rides++ % 4096] = gap < (n + 0.6) * tick ? 1 : street.pot.cap ? 2 : mine > tick * 0.6 ? 3 : street.pot.used > 1.5 ? 4 : 5; } tDraw = t; const a = performance.now(); frame(t); mine = performance.now() - a; made++;
}
function frame(now) {
  timer.update(now); // the screen's own clock, not the moment this code happened to start
  const raw = Math.min(timer.getDelta(), 0.05); // time moves on evenly even when one picture is late; the difference is paid back over the next few. (The stamp says when a picture was begun, not when it reaches the glass, so following it exactly made every jolt bigger.)
  dtS += (raw - dtS) * 0.12; lag = Math.max(-0.05, Math.min(0.05, lag + raw - dtS)); const pay = lag * 0.08; lag -= pay; const dt = Math.max(0, Math.min(0.05, dtS + pay));
  if (!clockPaused && (mode === 'ride' || mode === 'walk')) { owed += dt; if (owed >= CLOCK_STEP) { const d = owed; owed = 0; setHour(hour + d * HOURS_PER_SEC); } }
  readInput(dt);
  const s = bike.state;
  if (mode === 'ride') bike.update(dt, input, street.bounds); else if (mode === 'home') bike.update(dt, { throttle: 0, brake: 0, steer: 0 }, street.bounds); else bike.update(dt, { throttle: 0, brake: s.speed > 0.03 ? 1 : 0, steer: 0, park: walk.parked }, street.bounds); /* never the brake at a standstill: held there it means paddle backwards */ if (mode === 'walk') walk.update(dt); $('footBtn').textContent = mode === 'walk' ? 'Back on the bike' : 'Walk';
  if (mode !== 'walk') rider.update(dt, { speed: s.speed, steer: s.steer, lean: s.lean, throttle: mode === 'ride' ? phys.thr : 0, brake: mode === 'ride' ? phys.brk : 0, shift: phys.shiftT > 0 ? phys.shiftDir : 0, walk: mode === 'ride' ? phys.walk : 0, walkPh: phys.walkPh });
  if (mode === 'ride') ctl.draw(dt, phys, s.speed, input);
  street.update?.(dt);
  for (const f of ctx.updaters) f(dt, ctx); sounds?.update(dt);

  if (mode === 'home') { // the title view: low, behind his right shoulder, breathing very slightly
    homeT += dt; const a = Math.sin(homeT * 0.23) * 0.07, b = Math.sin(homeT * 0.17) * 0.03, wide = innerWidth > innerHeight; camera.position.set(SPOT.eye[0] - a * 0.2, SPOT.eye[1] + b, SPOT.eye[2] + a); camera.lookAt(SPOT.at[0], SPOT.at[1], SPOT.at[2]);
    const f = wide ? 36 : SPOT.fov; if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
  } else if (mode === 'ride') {
    const c = CAMS[camI]; if (glide > 0) { glide = Math.max(0, glide - dt / 1.8); camera.fov = 58 - (58 - SPOT.fov) * glide * glide; camera.updateProjectionMatrix(); }
    else if (camera.fov > 58) { camera.fov = Math.max(58, 57.9 + (camera.fov - 57.9) * Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
    // camera heading lags the bike for a smooth swing into turns
    let dh = s.heading - camHeading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    { const was = headAim; let turn = s.heading - was; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); if (Math.abs(turn) > 0.5) turn = 0; headAim = s.heading; const E = Math.exp(-dt * 3.2), G = dt > 1e-4 ? (1 - E) / (dt * 3.2) : 1; camHeading = s.heading - ((dh - turn) * E + turn * G); }
    const gy = bike.group.position.y;   // the chase camera rides the terrain with the bike
    // fixed to the bike, so the bike cannot shift in the picture however unevenly the pictures come. Only slow things are eased: a little further back with speed, the ground's height, and the way in from another view
    { const e = (r) => (camOn ? 1 - Math.exp(-dt * r) : 1), v = Math.abs(s.speed), fresh = !camOn; if (!camLens) camLens = { ...c }; for (const q of ['d', 'h', 'look']) camLens[q] += (c[q] - camLens[q]) * e(5); camBack += (v / (6 + v * 0.35) - camBack) * e(2.4);
      const D = camLens.d + camBack; tmp.set(s.x + Math.sin(camHeading) * D, 0, s.z + Math.cos(camHeading) * D); const up = Math.max(0, ctx.heightAt(tmp.x, tmp.z) - gy); camUp += (up - camUp) * e(7); camLift += (gy - camLift) * e(12); if (Math.abs(gy - camLift) > 1.5) camLift = gy; tmp.y = camLens.h + camLift + camUp;
      if (fresh) { camOn = true; camRest.subVectors(camPos, tmp); if (!camPos.lengthSq() || camRest.length() > 20) camRest.set(0, 0, 0); } camRest.multiplyScalar(Math.exp(-dt * (glide > 0 ? 2.2 : 5))); camPos.addVectors(tmp, camRest); }
    camLook.set(s.x - Math.sin(s.heading) * 2.5, camLens.look + camLift, s.z - Math.cos(s.heading) * 2.5);
    camera.position.copy(camPos); camera.lookAt(camLook);
  } else if (mode === 'walk') walk.view(camera, dt);
  else {
    const tgt = tmp.copy(standSpot).setY(standSpot.y + (orb.dist < 2.8 ? 1.62 : 0.86));
    camera.position.set(tgt.x + Math.sin(orb.yaw) * orb.dist * Math.cos(orb.pitch), tgt.y + Math.sin(orb.pitch) * orb.dist, tgt.z + Math.cos(orb.yaw) * orb.dist * Math.cos(orb.pitch));
    camera.lookAt(tgt);
  }
  env.update(dt, mode === 'walk' ? tmp.set(walk.p.x, walk.p.y, walk.p.z) : tmp.set(s.x, bike.group.position.y, s.z));
  street.grade(hour);
  if (window.nan?.cam) window.nan.cam(camera);

  // places
  let near = null;
  for (const p of street.pois) if (Math.hypot(p.x - s.x, p.z - s.z) < p.r) near = p;
  if (mode !== 'ride') lastPoi = undefined; else if (near !== lastPoi) { lastPoi = near; if (near) toast(near.thai, near.name); $('place').textContent = near ? near.name : 'Nan · น่าน'; }
  if (mode === 'ride' && toastT <= 0 && Math.abs(s.speed) < 1.5 && street.coming?.(s.x, s.z)) toast('กำลังโหลดถนน', 'The next street is loading');
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');

  if (env.render) env.render(scene, camera); else renderer.render(scene, camera); // env owns post-processing + quality
  if (Q.has('debug')) { fpsAcc += dt; fpsN++; if (fpsAcc > 1) { $('place').textContent = Math.round(fpsN / fpsAcc) + ' fps · ' + renderer.info.render.calls + ' calls · ' + Math.round(renderer.info.render.triangles / 1000) + 'k tris'; fpsAcc = fpsN = 0; } }
}
{ load(0.97, 'Turning the street lights on'); await new Promise((r) => setTimeout(r, 30)); if (street.warmUp) { if (lod && mode !== 'viewer') for (const g of [bike.group, rider.group]) await lod.rideDetail(g, true); await trim(); frame(); bike.spinning?.(true); await street.warmUp(camera); } people?.rest(); timer.update(); }
renderer.setAnimationLoop(loop);
// speed test (speedtest.js): leaves parts of the picture out one at a time and times each, to see what this phone finds heavy
{ const box = $('speed'); let busy = false; box.onclick = () => { if (!busy) box.style.display = 'none'; };
  $('testBtn').onclick = async () => { if (busy || !street.test || !street.pipe) return; if (Math.abs(bike.state.speed) > 0.6) { toast('', 'Stop the bike first'); sheet(null); return; } busy = true; const T = street.test, P = street.pipe, auto = street.perf.auto; let text = 'The test did not finish. Tap to close, then try again';
    try { setMode(back); street.perf.auto = false; box.style.display = 'block'; const { speedTest, report } = await import('./speedtest.js'), hide = (what) => [() => T.hide(what), () => T.show()], k = P.k, gl = renderer.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info');
      const parts = [['Leaves', ...hide('leaf')], ['Leaves’ shade', () => T.leafShade(false), () => T.leafShade(true)], ['All shade', () => T.shadows(false), () => T.shadows(true)], ['You and bike', () => { bike.group.visible = false; }, () => { bike.group.visible = true; }]];
      parts.push(['Traffic, people', () => people?.hide(true), () => people?.hide(false)], ['Parked cars', ...hide('car')], ['Ground', ...hide('ground')], ['Small things', ...hide('fine')], ['Side streets', ...hide('side')], ['Headlight', () => T.head(false), () => T.head(true)], ['Moving clouds', () => T.clouds(false), () => T.clouds(true)], ['Half the dots', () => { P.k = k * 0.7071; }, () => { P.k = k; }]);
      if (P.samples) parts.push(['Edge smoothing', () => T.samples(0), () => T.samples(0, 1)]); parts.push(['Empty', ...hide('all')]); if (!people?.on) parts.splice(4, 1);
      const split = [['Ride, sound', bike, 'update'], ['Rider', rider, 'update'], ['Controls', ctl, 'draw'], ['Streets', street, 'update'], ...ctx.updaters.map((f, i) => ['Streets', ctx.updaters, i]), ['Light', env, 'update'], ['Shade', renderer.shadowMap, 'render'], ['Drawing', env, 'render']];
      const R = await speedTest({ renderer, frame, parts, split, counter: () => made, pause: () => renderer.setAnimationLoop(null), resume: () => { timer.update(); renderer.setAnimationLoop(loop); }, show: (t) => { box.textContent = t; } });
      if (R) { R.res[R.res.length - 1].bare = true; const c5 = [0, 0, 0, 0, 0, 0]; for (const v of rode) c5[v]++; const all = 4096 - c5[0], pc = (v) => (v / all * 100).toFixed(1); if (all > 300) R.ride = 'Ride, late     ' + pc(all - c5[1]).padStart(5) + '%\n streets ' + pc(c5[4]) + ', reflections ' + pc(c5[2]) + '\n our code ' + pc(c5[3]) + ', graphics ' + pc(c5[5]); const c = ctx.camera.position, ri = renderer.info.render; text = report(R, $('clock').textContent + ', at ' + Math.round(c.x) + ' ' + Math.round(c.z) + ', traffic ' + (people?.on ? 'on' : 'off') + '\n' + Math.round(renderer.domElement.width * k) + ' x ' + Math.round(renderer.domElement.height * k) + ', ' + ri.calls + ' calls, ' + (ri.triangles / 1e6).toFixed(1) + 'M shapes\n' + (ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL).replace(/^ANGLE \(|, (OpenGL|Vulkan).*$/g, '') : '')); }
    } catch (e) { console.warn('speed test', e); } finally { street.perf.auto = auto; busy = false; } box.textContent = text; }; }
// how finely the picture is drawn: Sharp is the full 1.6, Smooth 1.25; Auto gives up a little sharpness whenever the phone falls behind 60 and takes it back when there is room
{ const top = Math.min(devicePixelRatio, mobile ? 1.6 : 2), STEPS = [top, 1.45, 1.32, 1.2, 1.1, 1.0].filter((v, i) => !i || v < top - 0.05), size = (r) => { if (street.pipe) street.pipe.k = Math.min(1, r / top); }, NAMES = ['Auto', 'Sharp', 'Smooth']; let k = Math.max(0, NAMES.indexOf(kept('px'))), at = Math.max(0, Math.min(STEPS.length - 1, +(kept('pxAt') || 1))), rose = -1e9, hold = 12e3, last = 0;
  const set = () => { if (street.aa) street.aa(k === 1 ? 2 : 0); size(k === 2 ? 1.25 : k === 1 ? top : STEPS[at]); $('pxBtn').textContent = NAMES[k]; }; $('pxBtn').onclick = () => { k = (k + 1) % 3; at = 0; kept('px', NAMES[k]); set(); }; set();
  if (street.perf) { street.perf.ease = () => { street.perf.floor = k !== 0 || at >= STEPS.length - 1; if (street.perf.floor) return false; const t = performance.now(); if (t - rose < 8000) hold = Math.min(18e4, hold * 2); /* the last step up was too much: wait longer before trying again */ at++; last = t; kept('pxAt', at); set(); return true; };
    street.perf.rise = () => { const t = performance.now(); if (k !== 0 || !at || t - last < hold) return; at--; street.perf.floor = false; rose = last = t; kept('pxAt', at); set(); }; } }
{ const el = $('fps'); let big = true; el.onclick = () => { big = !big; tick(); }; const show = (on) => { el.classList.toggle('on', on); $('fpsBtn').textContent = on ? 'On' : 'Off'; $('fpsBtn').classList.toggle('sel', on); try { localStorage.setItem('nan.fps', on ? '1' : ''); } catch (e) { /* fine */ } }; $('fpsBtn').onclick = () => show(!el.classList.contains('on')); try { if (localStorage.getItem('nan.fps')) show(true); } catch (e) { /* fine */ } const tick = () => { const p = street.perf; if (!p || !p.fps) return; el.textContent = Math.round(p.fps) + ' FPS' + (big ? '\nslowest ' + Math.round(p.worst) + ' ms' + '\nscreen ' + Math.round(p.hz || 0) + ' Hz, late ' + Math.round((p.late || 0) * 100) + '%\nsharpness ' + (street.pipe ? Math.round(street.pipe.k * 100) : 100) + '%' + AWAY : ''); el.style.color = p.fps >= 55 ? '#9fe08a' : p.fps >= 35 ? '#f0c27a' : '#ff8a70'; }; setInterval(tick, 500); }
try { sessionStorage.removeItem('nanTry'); sessionStorage.removeItem('nanFix'); } catch (e) { /* private window */ } load(1); setTimeout(() => { const l = $('load'); l.classList.add('done'); setTimeout(() => { l.style.opacity = 0; l.style.pointerEvents = 'none'; }, TITLE ? 500 : 0); setTimeout(() => l.remove(), 1700); }, 250);

// ---------- the app: its own icon, full screen, and always the newest version ----------
{ let ask = null; const row = $('instRow'); addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; row.hidden = false; }); addEventListener('appinstalled', () => { row.hidden = true; });
  $('instBtn').onclick = async () => { if (!ask) return; ask.prompt(); const r = await ask.userChoice.catch(() => null); if (r?.outcome === 'accepted') row.hidden = true; ask = null; }; }

// ---------- away and back ----------
// a phone may close a game this big the moment something else is on the screen. So where he is gets written down as he goes, with a last picture as he leaves; hyper/index.html reads it and the start above goes straight back there
{ const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* no room: then without */ } }; let left = 0, lived = 0;
  const note = () => { if (going) return null; if (mode === 'home' || (mode === 'viewer' && back === 'home')) { try { localStorage.removeItem('nan.back'); } catch (e) { /* fine */ } return null; }
    const s = bike.state, w = mode === 'walk' ? walk.p : null, b = { at: Date.now(), tries: 0, x: s.x, z: s.z, h: s.heading, hour: wardH ?? hour, cam: camI, w: w && { x: w.x, y: w.y, z: w.z, yaw: w.yaw }, left, lived }; put('nan.back', b); return b; };
  const picture = (b) => { const c = renderer.domElement, k = Math.min(1, 900 / Math.max(c.width, c.height)), d = document.createElement('canvas'); d.width = c.width * k; d.height = c.height * k; if (env.render) env.render(scene, camera); else renderer.render(scene, camera); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); put('nan.pic', { x: b.x, z: b.z, pic: d.toDataURL('image/jpeg', 0.8) }); };
  setInterval(() => { if (document.hidden) { if (left) { lived = Date.now(); note(); } } else note(); }, 5000);
  const seen = () => { if (document.hidden) { left = lived = Date.now(); const b = note(); if (b && !lost) try { picture(b); } catch (e) { console.warn(e); } } else { left = lived = 0; if (lost) again(); } }; document.addEventListener('visibilitychange', seen);
  // the graphics chip let go of everything (the phone wanted the memory): begin again at the same spot, once he is looking
  let lost = false; const again = () => { const b = note(); let n = 0; try { const t = JSON.parse(sessionStorage.nanLost || '[]').filter((q) => Date.now() - q < 12e4); n = t.push(Date.now()); sessionStorage.nanLost = JSON.stringify(t); } catch (e) { /* fine */ } if (n < 3) { location.reload(); return; }
    const el = $('err'); el.style.display = 'block'; el.textContent = 'The phone keeps taking the picture away. Close other apps, then tap here.'; el.onclick = () => location.reload(); };
  canvas.addEventListener('webglcontextlost', () => { lost = true; renderer.setAnimationLoop(null); if (!document.hidden) again(); }); }

// test hooks
window.nan = { town: people, sounds, simba, keysW: (v) => { keys.w = v; }, walk, ctl, frame, ctx, env, street, bike, rider, setHour: (h) => { clockPaused = true; setHour(h, true); }, setMode, orb, input, get mode() { return mode; } };
