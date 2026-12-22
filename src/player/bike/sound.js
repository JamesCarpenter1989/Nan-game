// Synthesised air-cooled single: each firing stroke is a decaying pulse that excites a low "body" tone
// and a puff of filtered noise; a quiet sawtooth adds the rising growl. No audio files.

const GEARS = [1050, 690, 510, 405, 341];   // rpm per m/s
const IDLE = 1350;

export function createEngineSound() {
  let ac = null, n = null, running = false;
  let rpm = IDLE, gear = 0, shiftT = 0;

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    const out = ac.createGain(); out.gain.value = 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    const tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 700; tone.Q.value = 0.4;
    tone.connect(comp); comp.connect(out); out.connect(ac.destination);

    // firing pulse: sawtooth -> shaper -> 0..1 envelope that snaps up and decays
    const fire = ac.createOscillator(); fire.type = 'sawtooth'; fire.frequency.value = IDLE / 120;
    const shape = ac.createWaveShaper();
    const curve = new Float32Array(512);
    for (let i = 0; i < 512; i++) { const x = i / 511; curve[i] = Math.pow(1 - x, 3.2); }  // x: -1..1 mapped 0..1
    shape.curve = curve; fire.connect(shape);

    // body thump
    const body = ac.createOscillator(); body.type = 'triangle'; body.frequency.value = 78;
    const bodyG = ac.createGain(); bodyG.gain.value = 0; shape.connect(bodyG.gain);
    const bodyMix = ac.createGain(); bodyMix.gain.value = 0.9;
    body.connect(bodyG); bodyG.connect(bodyMix); bodyMix.connect(tone);

    // exhaust puff
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = ac.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 260; nf.Q.value = 0.9;
    const noiseG = ac.createGain(); noiseG.gain.value = 0; shape.connect(noiseG.gain);
    const noiseMix = ac.createGain(); noiseMix.gain.value = 0.5;
    noise.connect(nf); nf.connect(noiseG); noiseG.connect(noiseMix); noiseMix.connect(tone);

    // growl (harmonics of the firing rate)
    const growl = ac.createOscillator(); growl.type = 'sawtooth'; growl.frequency.value = IDLE / 60;
    const gf = ac.createBiquadFilter(); gf.type = 'lowpass'; gf.frequency.value = 180; gf.Q.value = 2.5;
    const growlMix = ac.createGain(); growlMix.gain.value = 0.1;
    growl.connect(gf); gf.connect(growlMix); growlMix.connect(tone);

    for (const s of [fire, body, noise, growl]) s.start();
    n = { out, tone, fire, body, nf, noiseMix, growl, gf, growlMix };
    return true;
  }

  function start() {
    if (!ac && !build()) return;
    running = true;
    if (ac.state === 'suspended') ac.resume();
    n.out.gain.cancelScheduledValues(ac.currentTime);
    n.out.gain.setTargetAtTime(0.16, ac.currentTime, 0.25);
  }
  function stop() {
    running = false;
    if (!ac) return;
    n.out.gain.cancelScheduledValues(ac.currentTime);
    n.out.gain.setTargetAtTime(0, ac.currentTime, 0.08);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!ac) return;
      if (document.hidden) ac.suspend(); else if (running) ac.resume();
    });
  }

  // speed m/s, throttle 0..1 (smoothed). Returns rpm so the model can shake at idle.
  function update(dt, speed, throttle) {
    const v = Math.abs(speed);
    shiftT -= dt;
    const road = v * GEARS[gear];
    if (shiftT <= 0) {
      if (road > 6600 && gear < GEARS.length - 1) { gear++; shiftT = 0.5; }
      else if (road < 2900 && gear > 0) { gear--; shiftT = 0.4; }
    }
    const free = IDLE + throttle * (v < 1.5 ? 2600 : 900);
    const target = Math.max(free, v * GEARS[gear]);
    rpm += (target - rpm) * (1 - Math.exp(-dt * (target > rpm ? 5 : 7)));
    if (ac && running && ac.state === 'running') {
      const t = ac.currentTime, f = rpm / 120, r = Math.min(1, (rpm - IDLE) / 6000);
      n.fire.frequency.setTargetAtTime(f, t, 0.03);
      n.growl.frequency.setTargetAtTime(f * 2, t, 0.03);
      n.body.frequency.setTargetAtTime(72 + r * 70, t, 0.05);
      n.nf.frequency.setTargetAtTime(220 + r * 520 + throttle * 160, t, 0.05);
      n.gf.frequency.setTargetAtTime(160 + r * 620 + throttle * 260, t, 0.05);
      n.growlMix.gain.setTargetAtTime(0.08 + r * 0.22 + throttle * 0.12, t, 0.06);
      n.noiseMix.gain.setTargetAtTime(0.4 + throttle * 0.5, t, 0.06);
      n.tone.frequency.setTargetAtTime(520 + r * 1300 + throttle * 700, t, 0.06);
      n.out.gain.setTargetAtTime(0.11 + throttle * 0.06 + r * 0.03, t, 0.1);
    }
    return rpm;
  }
  return { start, stop, update, get rpm() { return rpm; }, get gear() { return gear + 1; } };
}
