// A big parallel twin from real recordings (see hyper/CREDITS.txt): steady loops of its own engine strokes at 18 engine speeds, pulling and on a shut throttle.
// All loops run at once, each stretched to the same firing rate and in step with the others; only their volumes move.
const GEARS = [360, 240, 187, 157, 136];   // rpm per m/s
const IDLE = 950, BASE = new URL('../../assets/sound/', import.meta.url).href;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createEngineSound(opt = {}) {
  let ac = opt.context || null, n = null, running = false, muted = false, rpm = IDLE, gear = 0, shiftT = 0, load = 0, blip = 0, moving = 0, loading = null, wake = 0, parked = false;
  const get = async (f) => ac.decodeAudioData(await (await fetch(BASE + f)).arrayBuffer());

  async function build() {
    if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ac = new AC({ latencyHint: 'interactive' }); }
    const [J, eng, st, stand, wind, road] = await Promise.all([fetch(BASE + 'twin.json').then((r) => r.json()), get('twin.wav'), get('start.wav'), get('stand.wav'), get('wind.wav'), get('road.wav')]);
    const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type, f, gain, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = gain; if (q) b.Q.value = q; b.connect(to); return b; };
    const out = G(0, ac.destination), comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.16; comp.connect(out);
    // the tone opens with the throttle
    // the strokes as recorded, and beside them the same strokes driven hard: upper notes that a phone's own speaker can play
    const dry = G(0.62, comp), bite = F('peaking', 1500, 5, 0.6, F('highpass', 260, 0, 0.6, G(0.55, comp))), ws = ac.createWaveShaper(); ws.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 5 + 0.35) - Math.tanh(0.35)); ws.oversample = '2x'; ws.connect(bite);
    const eBus = G(0.8, dry); eBus.connect(ws); const tone = F('lowpass', 3000, 0, 0.5, eBus), chest = F('peaking', 210, 0, 0.7, tone), rasp = F('peaking', 2800, 0, 0.7, chest), k = eng.sampleRate / 48000, d = eng.getChannelData(0), t0 = ac.currentTime + 0.05;
    const layers = Object.values(J).map((L) => { const a = Math.round(L.at * k), m = Math.round(L.n * k), b = ac.createBuffer(1, m, eng.sampleRate); b.getChannelData(0).set(d.subarray(a, a + m)); const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = IDLE / L.rpm; const g = G(0, rasp); s.connect(g); s.start(t0); return { ...L, s, g }; });
    const noise = (buf, f) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const g = G(0, comp), l = F('lowpass', f, 0, 0.3, g); s.connect(l); s.start(t0); return { s, g, l }; };
    const scrub = (q) => { q.l.type = 'bandpass'; q.l.frequency.value = 1050; q.l.Q.value = 1.6; q.s.playbackRate.value = 1.5; return q; };
    n = { out, tone, eBus, layers, wind: noise(wind, 900), road: noise(road, 1400), skid: scrub(noise(road, 4000)), st, stand, comp }; return true;
  }
  function shot(buf, v, rate = 1) { if (!n || !running) return; const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = v; s.buffer = buf; s.playbackRate.value = rate; s.connect(g); g.connect(n.comp); s.start(); }
  async function start() {
    if (running) return; running = true; loading ||= build().catch((e) => { console.warn('sound', e); return false; }); if (ac && ac.state === 'suspended' && !opt.context) ac.resume();
    if (!await loading || !running) return; if (ac.state === 'suspended' && ac.resume && !opt.context) ac.resume();
    n.out.gain.setTargetAtTime(muted ? 0 : 0.74, ac.currentTime, 0.05); if (!parked) again(); // the starter turns, then the engine catches
  }
  const again = () => { shot(n.st, 0.75); wake = 1.3; };
  // off the bike its engine is off as well, and it is started again when he is back on
  function park(v) { if (v === parked) return; parked = v; if (!v && n && running) again(); }
  function stop() { running = false; if (n) n.out.gain.setTargetAtTime(0, ac.currentTime, 0.08); }
  function mute(v = !muted) { muted = v; if (n) n.out.gain.setTargetAtTime(muted ? 0 : 0.74, ac.currentTime, 0.05); return muted; }
  if (typeof document !== 'undefined' && !opt.context) document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (running) ac.resume(); });

  // speed m/s, throttle 0..1 (smoothed). Returns rpm so the model can shake at idle.
  // drive: the geared model (ride.js). Its revs, load, gear changes and skids are what you hear; without it the sound picks its own gears.
  let lastShift = 0;
  function update(dt, speed, throttle, drive) {
    const v = Math.abs(speed), thr = clamp(throttle, 0, 1); shiftT -= dt; const road = v * GEARS[gear];
    if (drive) { gear = drive.gear - 1; if (drive.shiftT > lastShift) shot(n?.stand, 0.2, 1.9); if (drive.crashed > 0.28) shot(n?.stand, 0.8, 0.8); lastShift = drive.shiftT; }
    else if (shiftT <= 0) { if (road > 6000 && gear < GEARS.length - 1) { gear++; shiftT = 0.5; blip = 0.16; } else if (road < 2200 && gear > 0) { gear--; shiftT = 0.4; blip = -0.12; } }
    if (drive) rpm = drive.rpm; else {
    const free = IDLE + thr * (v < 1.5 ? 2600 : 900), target = Math.max(free, v * GEARS[gear]); rpm += (target - rpm) * (1 - Math.exp(-dt * (target > rpm ? 5 : 7))); }
    const cut = drive ? (thr > 0.01 ? drive.load / thr : 1) : blip > 0 ? 0 : 1; blip -= Math.sign(blip) * Math.min(Math.abs(blip), dt); // the throttle shuts for a moment on every upshift
    load += (thr * cut - load) * (1 - Math.exp(-dt * (thr * cut > load ? 9 : 14))); moving += (Math.min(1, v / 1.5) - moving) * (1 - Math.exp(-dt * 4)); wake = Math.max(0, wake - dt);
    if (n && running && (ac.state === 'running' || opt.context)) {
      const t = ac.currentTime, R = clamp(rpm + Math.sin(t * 5.1) * 9 + Math.sin(t * 13.7) * 6, 650, 8000), w = [], up = parked || wake > 0.35 ? 0 : 1 - wake / 0.35;
      const mix = (set, amt) => { if (amt <= 0) return; let i = 0; while (i < set.length - 1 && R > set[i + 1].rpm) i++; const a = set[i], b = set[Math.min(i + 1, set.length - 1)]; const x = a === b ? 0 : clamp(Math.log(R / a.rpm) / Math.log(b.rpm / a.rpm), 0, 1), s = x * x * (3 - 2 * x); w.push([a, Math.cos(s * Math.PI / 2) * amt]); if (b !== a) w.push([b, Math.sin(s * Math.PI / 2) * amt]); };
      const both = n.layers.filter((l) => l.load === 0.5), on = Math.sqrt(clamp(load * 1.5 + 0.12, 0, 1)), off = Math.sqrt(1 - on * on);
      mix([...both, ...n.layers.filter((l) => l.load === 1)], on); mix([...both, ...n.layers.filter((l) => l.load === 0)], off);
      const lift = 0.62 + 0.38 * load + 0.16 * clamp((R - 1500) / 4500, 0, 1);
      for (const l of n.layers) { let g = 0; for (const [q, a] of w) if (q === l) g = Math.hypot(g, a); l.g.gain.setTargetAtTime(g * lift * up, t, 0.035); l.s.playbackRate.setTargetAtTime(R / l.rpm, t, 0.03); }
      n.tone.frequency.setTargetAtTime(2600 + 5200 * load + 0.5 * Math.max(0, R - 1000), t, 0.05);
      const s = clamp(v / 24, 0, 1); n.wind.g.gain.setTargetAtTime(0.42 * s * s, t, 0.2); n.wind.l.frequency.setTargetAtTime(350 + 1500 * s, t, 0.2); n.road.g.gain.setTargetAtTime(0.30 * Math.pow(s, 1.2), t, 0.15); n.road.s.playbackRate.setTargetAtTime(0.7 + 0.5 * s, t, 0.2); n.skid.g.gain.setTargetAtTime(drive ? 0.55 * drive.skid * clamp(v / 6, 0, 1) : 0, t, 0.05);
    }
    return rpm;
  }
  return { start, stop, update, mute, park, get context() { return ac; }, get running() { return running; }, stand: () => n && shot(n.stand, 0.5), get muted() { return muted; }, get rpm() { return rpm; }, get gear() { return gear + 1; }, get ready() { return loading; } };
}
