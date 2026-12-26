// Realism test: the station corner and Ik & Im's house. Same bike, rider, controls and sky as the game (../src); own world.
import * as THREE from 'three';
import { createCtx } from '../src/core/ctx.js';
import { createControls } from './controls.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const showErr = (e) => { const el = $('err'); el.style.display = 'block'; el.textContent += (e && e.stack || e) + '\n'; console.error(e); };
addEventListener('error', (e) => showErr(e.error || e.message));
addEventListener('unhandledrejection', (e) => showErr(e.reason));

// ---------- renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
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

// ---------- modules ----------
const LOW = Q.get('q') === 'low';
const [{ createEnvironment }, { loadWorld }, { createBike }, { createRider }] = await Promise.all([
  import('../src/env/env.js'), import('./world.js'), import('../src/player/bike.js'), import('../src/player/rider.js'),
]);
const env = createEnvironment(ctx);
env.setHour(9);
const street = await loadWorld(ctx, env, { base: Q.get('base') || './hyper/assets/', dev: Q.has('dev'), low: LOW, progress: (t) => { const p = $('pct'); if (p) p.textContent = Math.round(t * 100) + '%'; } });
const P2 = !Q.has('p1'); // realistic player models (src/player2); ?p1 brings back the old ones
const bike = P2 ? await (await import('../src/player2/bike.js')).loadBike(ctx, { ride: true, street, env: () => street.mats.carpaint?.envMap }) : createBike(ctx);
const rider = P2 ? await (await import('../src/player2/rider.js')).loadRider(ctx, { outfit: Q.get('outfit') || undefined, street: street.uniforms }) : createRider(ctx);
scene.add(bike.group);
const sp = street.spawn;
bike.place(+Q.get('x') || sp.x, +Q.get('z') || sp.z, Q.has('h') ? +Q.get('h') : sp.heading);
const lod = P2 && street.warmUp ? await import('../src/player2/shadowlod.js') : null; if (lod) await lod.lightShadows(scene);
if (Q.get('outfit')) rider.setOutfit(Q.get('outfit'));

let toastT = 0;
// ---------- game clock: 1 game hour = 2 real minutes ----------
const HOURS_PER_SEC = 1 / 120;
let hour = Q.has('hour') ? +Q.get('hour') : 9.0;
let clockPaused = Q.has('hour');
const fmt = (h) => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), M = Math.floor((h - H) * 60); return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); };
function setHour(h, fromSlider) {
  if (h >= 11.5 && h < 14.5) { // daily nap
    const prev = hour; h = (fromSlider && prev >= 14.5 && h < prev) ? 11.45 : 14.5;
    if (!fromSlider || Math.abs(prev - h) > 0.5) toast('นอนกลางวัน · zzz', 'Nap time — you sleep through the midday sun');
  }
  if (h >= 24) { h = 5.6; toast('หลับฝันดี', 'You sleep until a misty dawn'); }
  hour = h; env.setHour(h); $('clock').textContent = fmt(h); $('tod').value = h;
}
setHour(hour);
$('clock').onclick = $('timeBtn').onclick = () => { $('timebar').classList.toggle('on'); menu(false); };
function menu(on = !$('menu').classList.contains('on')) { $('menu').classList.toggle('on', on); }
$('dots').onclick = () => menu();
$('tod').oninput = (e) => { clockPaused = true; setHour(+e.target.value, true); };

// ---------- toasts / places ----------
function toast(th, en) { const t = $('toast'); t.querySelector('.th').textContent = th || ''; t.querySelector('.en').textContent = en; t.classList.add('on'); toastT = 3.2; }
let lastPoi = null;

// ---------- input ----------
const input = { throttle: 0, brake: 0, steer: 0 };
const keys = {};
addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; startSound(); });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
let soundOn = false;
function startSound() { if (!soundOn && bike.sound) { soundOn = true; try { bike.sound.start(); } catch (e) { console.warn(e); } } }
const phys = bike.physics || {}, geared = !!phys.shift, ctl = createControls({ onTouch: () => { startSound(); menu(false); $('timebar').classList.remove('on'); } });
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
let camI = 0;
$('camBtn').onclick = () => { camI = (camI + 1) % CAMS.length; };
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3();
let camHeading = bike.state.heading;

// ---------- wardrobe / viewer mode ----------
let mode = Q.get('view') === 'rider' ? 'viewer' : 'ride';
const orb = { yaw: 0.5, pitch: 0.12, dist: 2.6 };
const outfitsEl = $('outfits');
const READY = ['denim', 'doubledenim', 'sage', 'vest', 'cardigan', 'rider', 'trucker', 'anorak', 'bomber']; // outfits rebuilt so far for the realistic rider
for (const o of rider.outfits) {
  if (P2 && !READY.includes(o.id)) continue;
  const b = document.createElement('button'); b.className = 'pill'; b.textContent = o.name; b.dataset.id = o.id;
  b.onclick = () => { rider.setOutfit(o.id); markOutfit(o.id); };
  outfitsEl.appendChild(b);
}
let curOutfit = Q.get('outfit') || rider.outfits[0]?.id;
function markOutfit(id) { curOutfit = id; for (const b of outfitsEl.children) b.classList.toggle('sel', b.dataset.id === id); }
markOutfit(curOutfit);
const standSpot = new THREE.Vector3();
function setMode(m) {
  mode = m; menu(false); ctl.release(); document.body.classList.toggle('viewer', m === 'viewer'); $('wardrobe').classList.toggle('on', m === 'viewer');
  if (m === 'viewer') {
    rider.setPose('stand');
    scene.add(rider.group);
    // stand beside the bike, on its left, facing the camera side
    const s = bike.state, ox = -Math.cos(s.heading) * 1.1, oz = Math.sin(s.heading) * 1.1;
    standSpot.set(s.x + ox, ctx.heightAt(s.x + ox, s.z + oz), s.z + oz);
    rider.group.position.copy(standSpot); rider.group.rotation.set(0, s.heading + 0.4, 0);
    orb.yaw = s.heading + 0.4 + Math.PI; orb.dist = 2.6; if (soundOn) bike.sound?.stand?.();
  } else {
    rider.setPose('ride'); rider.attachTo(bike);
  }
  if (lod) for (const g of [bike.group, rider.group]) lod.rideDetail(g, m !== 'viewer'); // full detail only where you can see it
}
$('muteBtn').onclick = (e) => { startSound(); const m = bike.sound.mute?.(); e.currentTarget.textContent = m ? '🔇 Sound off' : '🔊 Sound on'; };
$('wardBtn').onclick = () => setMode(mode === 'viewer' ? 'ride' : 'viewer');
$('rideBtn').onclick = () => setMode('ride');
let drag = null;
canvas.addEventListener('pointerdown', (e) => { if (mode === 'viewer') drag = { x: e.clientX, y: e.clientY, yaw: orb.yaw, pitch: orb.pitch }; });
addEventListener('pointermove', (e) => { if (drag) { orb.yaw = drag.yaw - (e.clientX - drag.x) * 0.008; orb.pitch = Math.max(-0.35, Math.min(0.8, drag.pitch + (e.clientY - drag.y) * 0.005)); } });
addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('wheel', (e) => { if (mode === 'viewer') orb.dist = Math.max(0.7, Math.min(6, orb.dist * (1 + e.deltaY * 0.001))); }, { passive: true });
setMode(mode);

// ---------- loop ----------
const timer = new THREE.Timer(); timer.connect?.(document);
let fpsAcc = 0, fpsN = 0, dtS = 1 / 60, lag = 0;
// even pacing: a 120 Hz screen shows a 50-70 fps game as a mix of 2- and 3-tick frames, which looks jittery. There, draw on every second tick: a steady 60
let tPrev = 0, tDraw = 0, ticks = [], hz = 0; const free = Q.has('full');
function loop(t) {
  const d = t - tPrev; tPrev = t; if (d > 3 && d < 60) { ticks.push(d); if (ticks.length >= 90) { ticks.sort((a, b) => a - b); hz = 1000 / ticks[6]; ticks = []; } }
  if (!free && hz > 108 && hz < 132 && t - tDraw < 1500 / hz) return; tDraw = t; frame();
}
function frame() {
  timer.update(); const raw = Math.min(timer.getDelta(), 0.05); // time moves on evenly even when one frame is late; the difference is paid back over the next few
  dtS += (raw - dtS) * 0.12; lag = Math.max(-0.05, Math.min(0.05, lag + raw - dtS)); const pay = lag * 0.08; lag -= pay; const dt = Math.max(0, Math.min(0.05, dtS + pay));
  if (!clockPaused) setHour(hour + dt * HOURS_PER_SEC);
  readInput(dt);
  const s = bike.state;
  if (mode === 'ride') bike.update(dt, input, street.bounds); else bike.update(dt, { throttle: 0, brake: 1, steer: 0, park: true }, street.bounds);
  rider.update(dt, { speed: s.speed, steer: s.steer, lean: s.lean, throttle: mode === 'ride' ? phys.thr : 0, brake: mode === 'ride' ? phys.brk : 0, shift: phys.shiftT > 0 ? phys.shiftDir : 0, walk: mode === 'ride' ? phys.walk : 0, walkPh: phys.walkPh });
  if (mode === 'ride') ctl.draw(dt, phys, s.speed, input);
  street.update?.(dt);
  for (const f of ctx.updaters) f(dt, ctx);

  if (mode === 'ride') {
    const c = CAMS[camI];
    // camera heading lags the bike for a smooth swing into turns
    let dh = s.heading - camHeading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    camHeading += dh * Math.min(1, dt * 3.2);
    const gy = bike.group.position.y;   // the chase camera rides the terrain with the bike
    tmp.set(s.x + Math.sin(camHeading) * c.d, 0, s.z + Math.cos(camHeading) * c.d); tmp.y = c.h + Math.max(gy, ctx.heightAt(tmp.x, tmp.z));
    camPos.lerp(tmp, camPos.lengthSq() ? 1 - Math.exp(-dt * (6 + Math.abs(s.speed) * 0.35)) : 1);   // keeps up when you do
    camLook.set(s.x - Math.sin(s.heading) * 2.5, c.look + gy, s.z - Math.cos(s.heading) * 2.5);
    camera.position.copy(camPos); camera.lookAt(camLook);
  } else {
    const tgt = tmp.copy(standSpot).setY(standSpot.y + (orb.dist < 1.4 ? 1.62 : 1.05));
    camera.position.set(tgt.x + Math.sin(orb.yaw) * orb.dist * Math.cos(orb.pitch), tgt.y + Math.sin(orb.pitch) * orb.dist, tgt.z + Math.cos(orb.yaw) * orb.dist * Math.cos(orb.pitch));
    camera.lookAt(tgt);
  }
  env.update(dt, tmp.set(s.x, bike.group.position.y, s.z));
  street.grade(hour);
  if (window.nan?.cam) window.nan.cam(camera);

  // places
  let near = null;
  for (const p of street.pois) if (Math.hypot(p.x - s.x, p.z - s.z) < p.r) near = p;
  if (near !== lastPoi) { lastPoi = near; if (near) toast(near.thai, near.name); $('place').textContent = near ? near.name : 'Nan · น่าน'; }
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');

  if (env.render) env.render(scene, camera); else renderer.render(scene, camera); // env owns post-processing + quality
  if (Q.has('debug')) { fpsAcc += dt; fpsN++; if (fpsAcc > 1) { $('place').textContent = Math.round(fpsN / fpsAcc) + ' fps · ' + renderer.info.render.calls + ' calls · ' + Math.round(renderer.info.render.triangles / 1000) + 'k tris'; fpsAcc = fpsN = 0; } }
}
{ const p = $('pct'); if (p) p.textContent = 'getting the bike ready'; await new Promise((r) => setTimeout(r, 30)); if (street.warmUp) { if (lod && mode !== 'viewer') for (const g of [bike.group, rider.group]) await lod.rideDetail(g, true); frame(); await street.warmUp(camera); } timer.update(); }
renderer.setAnimationLoop(loop);
{ const el = $('fps'); let big = true; el.onclick = () => { big = !big; tick(); }; const show = (on) => { el.classList.toggle('on', on); $('fpsBtn').textContent = on ? '📈 Hide FPS' : '📈 Show FPS'; try { localStorage.setItem('nan.fps', on ? '1' : ''); } catch (e) { /* fine */ } }; $('fpsBtn').onclick = () => { show(!el.classList.contains('on')); menu(false); }; try { if (localStorage.getItem('nan.fps')) show(true); } catch (e) { /* fine */ } const tick = () => { const p = street.perf; if (!p || !p.fps) return; el.textContent = Math.round(p.fps) + ' FPS' + (big ? '\nslowest ' + Math.round(p.worst) + ' ms' + (p.level ? '\nsaver ' + p.level : '') : ''); el.style.color = p.fps >= 55 ? '#9fe08a' : p.fps >= 35 ? '#f0c27a' : '#ff8a70'; }; setInterval(tick, 500); }
setTimeout(() => { $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 900); }, 300);

// test hooks
window.nan = { ctl, frame, ctx, env, street, bike, rider, setHour: (h) => { clockPaused = true; setHour(h, true); }, setMode, orb, input, get mode() { return mode; } };
