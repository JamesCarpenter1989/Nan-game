// Segment D canvas atlas: shop signs and banners, fence blocks, the hotel's windows (one 1024 texture, two materials).
import * as THREE from 'three';
import { TH } from '../tex.js';

export function makeTex(W) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const U = {}, R = W.R, rnd = (a, b) => a + (b - a) * R(), PI2 = Math.PI * 2;
  g.fillStyle = '#888'; g.fillRect(0, 0, S, S);
  const cell = (n, x, y, w, h, fn) => { U[n] = [(x + 1.5) / S, 1 - (y + h - 1.5) / S, (x + w - 1.5) / S, 1 - (y + 1.5) / S]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  const grime = (w, h, a = 0.1, n = 30) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(40,34,24,${rnd(0.02, a)})`; g.fillRect(R() * w, 0, rnd(2, 7), rnd(h * 0.2, h)); } };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const text = (t, x, y, px, col, o = {}) => { g.font = `${o.wt || 800} ${px}px ${o.font || TH}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.lw || 4; g.strokeText(t, x, y, o.max); } g.fillStyle = col; g.fillText(t, x, y, o.max); };
  const sky = (x, y, w, h, a = '#8fa3a8', b = '#46555a') => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  // tiny scooter pictogram for the dealer banners
  const scoot = (x, y, s, col) => { g.fillStyle = col; rr(x - 14 * s, y - 12 * s, 26 * s, 10 * s, 4 * s); g.fill(); g.fillRect(x + 8 * s, y - 20 * s, 3 * s, 14 * s); g.fillRect(x + 4 * s, y - 22 * s, 10 * s, 3 * s); g.fillStyle = '#1a1a1a'; for (const dx of [-12, 12]) { g.beginPath(); g.arc(x + dx * s, y, 6 * s, 0, PI2); g.fill(); } };

  // --- row 0: fences and screens (128 px)
  // tan wall panel with three rows of horizontal slot blocks
  cell('slotWall', 0, 0, 128, 128, (w, h) => {
    g.fillStyle = '#efece6'; g.fillRect(0, 0, w, h); grime(w, h, 0.09, 26);
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 20, w, 62);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { rr(5 + i * 32 + (j % 2) * 0, 26 + j * 19, 22, 9, 3); g.fillStyle = '#2c2a26'; g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(6 + i * 32, 36 + j * 19, 20, 1.5); }
    g.fillStyle = 'rgba(60,50,36,.16)'; g.fillRect(0, 96, w, 32);
  });
  // square breeze-block panel (white; tinted per fence)
  cell('ventSq', 128, 0, 128, 128, (w, h) => {
    g.fillStyle = '#f1efe9'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 32, y = j * 32; g.fillStyle = '#3a3830'; for (const [dx, dy] of [[9, 5], [5, 17], [18, 17], [9, 22]]) { rr(x + dx, y + dy, 9, 6, 2.5); g.fill(); } g.strokeStyle = 'rgba(120,115,100,.5)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 31, 31); }
    grime(w, h, 0.1, 18);
  });
  // round-hole vent blocks (bungalow wall)
  cell('ventRound', 256, 0, 128, 128, (w, h) => { g.fillStyle = '#f0eee8'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = '#34322c'; g.beginPath(); g.arc(16 + i * 32, 16 + j * 32, 10, 0, PI2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(16 + i * 32, 17 + j * 32, 10, 0.3, 2.8); g.stroke(); } grime(w, h, 0.07, 12); });
  // white steel bar screen with curl ornaments (corner building balcony)
  cell('barScreen', 384, 0, 128, 128, (w, h) => {
    g.fillStyle = '#3a3936'; g.fillRect(0, 0, w, h); g.fillStyle = '#56544e'; g.fillRect(0, 70, w, 58);
    g.fillStyle = '#e9e7e0'; for (let y = 6; y < 84; y += 9) g.fillRect(0, y, w, 4);
    g.strokeStyle = '#e9e7e0'; g.lineWidth = 2.2; for (let i = 0; i < 6; i++) { const x = 11 + i * 21.3; g.beginPath(); g.moveTo(x, 84); g.bezierCurveTo(x - 9, 96, x + 9, 106, x, 120); g.stroke(); g.beginPath(); g.arc(x, 100, 5, 0, PI2); g.stroke(); }
    g.fillStyle = '#e9e7e0'; g.fillRect(0, 84, w, 3); g.fillRect(0, 120, w, 4);
  });
  // weathered grey timber panelling with rails (box balcony)
  cell('oldWood', 512, 0, 128, 128, (w, h) => {
    g.fillStyle = '#8a7c6a'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) { const k = rnd(-14, 14); g.fillStyle = `rgb(${132 + k},${118 + k},${100 + k})`; g.fillRect(0, j * 16 + 1, w, 14); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(40,30,20,${rnd(0.04, 0.2)})`; g.fillRect(R() * w, R() * h, rnd(8, 40), 1.2); }
    g.fillStyle = '#75695a'; for (const x of [6, 44, 82, 118]) g.fillRect(x, 0, 6, h); g.fillRect(0, 0, w, 5); g.fillRect(0, 60, w, 6); g.fillRect(0, h - 5, w, 5);
  });
  // brown slat cladding with two louvre vents (shop upper band)
  cell('slatBand', 640, 0, 128, 128, (w, h) => { g.fillStyle = '#6e5444'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 7) { g.fillStyle = '#5a4336'; g.fillRect(0, y + 5, w, 2); g.fillStyle = 'rgba(255,230,200,.07)'; g.fillRect(0, y, w, 1.5); } g.fillStyle = '#d9d6cc'; g.fillRect(42, 44, 44, 34); g.fillStyle = '#8f8c84'; for (let y = 48; y < 76; y += 6) g.fillRect(45, y, 38, 2.5); });
  // red brick with a big black steel-framed window
  cell('brickWin', 768, 0, 256, 128, (w, h) => {
    g.fillStyle = '#9c5a44'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 11; i++) { const k = rnd(-14, 14); g.fillStyle = `rgb(${172 + k},${98 + k * 0.6},${74 + k * 0.5})`; g.fillRect(i * 26 + (j % 2) * 13 + 1, j * 8 + 1, 24, 6); }
    sky(58, 14, 140, 100, '#56666c', '#1b2226'); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(70, 14); g.lineTo(120, 14); g.lineTo(80, 114); g.lineTo(58, 114); g.fill();
    g.fillStyle = '#15161a'; for (let i = 0; i <= 4; i++) g.fillRect(58 + i * 34, 14, 4, 100); g.fillRect(58, 14, 140, 4); g.fillRect(58, 40, 140, 4); g.fillRect(58, 110, 140, 4);
  });

  // --- row 1: signs (y 128)
  cell('motoSign', 0, 128, 320, 96, (w, h) => { g.fillStyle = '#d2262c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f6eee6'; g.lineWidth = 5; rr(6, 6, w - 12, h - 12, 12); g.stroke(); text('เสน่ห์มอเตอร์', w / 2, 52, 62, '#fff6ee', { max: 286 }); });
  [['#e8e6e2', '#c8ccd0', '#c8322a', 'รถใหม่ ผ่อนสบาย'], ['#f2c05a', '#e89a3a', '#2a62b8', 'ออกรถ 0 บาท'], ['#7f9a86', '#3d5a56', '#f2f2ee', 'มอเตอร์ไซค์น่าน'], ['#6a3f38', '#3a2622', '#e8e2d8', 'ศูนย์บริการ']].forEach(([a, b, sc, t], i) => cell('ban' + i, 320 + (i % 2) * 352, 128 + (i >> 1) * 96, 352, 96, (w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.5, h * 0.35); g.lineTo(w, h); g.fill();
    scoot(250, 66, 2.1, sc); scoot(310, 72, 1.5, i % 2 ? '#f4f4f0' : '#2a2a2e'); text(t, 104, 34, 30, i === 1 ? '#7a1a16' : '#fff', { stroke: i === 1 ? null : 'rgba(0,0,0,.35)', lw: 3, max: 190 }); text('Scooter · Nan', 104, 70, 19, i === 1 ? '#3a2a1a' : 'rgba(255,255,255,.85)', { font: 'Arial,sans-serif', wt: 700 });
  }));
  // internet shop: white print panel + people panel + box sign (generic, no brand)
  cell('netPanel', 0, 224, 320, 160, (w, h) => {
    g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3aa65a'; g.lineWidth = 12; g.beginPath(); g.arc(250, 84, 30, -1.2, 1.9); g.stroke(); g.strokeStyle = '#e85a2a'; g.beginPath(); g.arc(250, 84, 30, 2.2, 4.6); g.stroke();
    text('NAN', 60, 60, 30, '#2a8a4a', { font: 'Arial Black,Arial,sans-serif', wt: 900, al: 'center' }); text('FIBER', 132, 92, 52, '#26302c', { font: 'Arial Black,Arial,sans-serif', wt: 900, max: 190 }); text('เน็ตบ้านไฟเบอร์', 126, 132, 24, '#e85a2a', { max: 200 });
  });
  cell('netPeople', 0, 384, 192, 160, (w, h) => {
    g.fillStyle = '#e8562a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3aa65a'; g.fillRect(w * 0.55, 0, w * 0.45, h);
    for (const [x, col] of [[46, '#f4d9c0'], [96, '#eccdb0'], [146, '#f4d9c0']]) { g.fillStyle = col; g.beginPath(); g.arc(x, 74, 17, 0, PI2); g.fill(); g.fillStyle = '#2a2420'; g.beginPath(); g.arc(x, 68, 18, Math.PI, 0); g.fill(); g.fillStyle = x === 96 ? '#f4f4f0' : '#2a8a4a'; rr(x - 24, 94, 48, 70, 14); g.fill(); }
    text('เร็ว แรง ทั่วน่าน', w / 2, 28, 22, '#fff', { max: 180 });
  });
  cell('netBox', 192, 384, 128, 96, (w, h) => { g.fillStyle = '#f6f6f3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8cac8'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); text('NF', 44, 46, 44, '#2a8a4a', { font: 'Arial Black,Arial,sans-serif', wt: 900 }); text('ไฟเบอร์', 92, 66, 17, '#e85a2a'); });
  // roadside sign boards
  cell('tealSign', 192, 480, 128, 64, (w, h) => { g.fillStyle = '#2f8f88'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8f4f0'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); text('เขตเทศบาลเมืองน่าน', w / 2, 22, 13, '#fff', { wt: 700 }); text('โปรดขับขี่ปลอดภัย', w / 2, 44, 12, '#e8f4f0', { wt: 600 }); });
  cell('arrowSign', 320, 320, 96, 64, (w, h) => { g.fillStyle = '#f2c21b'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1c'; g.beginPath(); g.moveTo(12, 32); g.lineTo(38, 12); g.lineTo(38, 24); g.lineTo(84, 24); g.lineTo(84, 40); g.lineTo(38, 40); g.lineTo(38, 52); g.closePath(); g.fill(); });
  cell('redVert', 416, 320, 64, 128, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#d2262c'; g.fillRect(0, 0, w, 44); g.fillStyle = '#2f9a4e'; g.fillRect(0, 84, w, 44); text('หอพัก', w / 2, 22, 20, '#fff'); text('ห้องเช่า', w / 2, 64, 17, '#2a2a2a'); text('รายเดือน', w / 2, 106, 15, '#fff'); });
  cell('bwSign', 480, 320, 64, 96, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#26262a'; g.fillRect(0, 0, w, 40); text('ที่ดิน', w / 2, 20, 20, '#fff'); text('ให้เช่า', w / 2, 60, 17, '#26262a'); text('โทร', w / 2, 82, 11, '#8a2a2a', { wt: 600 }); });
  cell('pinkBan', 544, 320, 160, 64, (w, h) => { g.fillStyle = '#e59a9c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); text('ร้านซ่อมรถ', w / 2, 24, 22, '#7a1a20'); text('เปิดทุกวัน', w / 2, 47, 14, '#fff', { wt: 600 }); });
  cell('roundSign', 704, 320, 64, 64, (w, h) => { g.fillStyle = '#b4573f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2e6d0'; g.beginPath(); g.arc(32, 32, 29, 0, PI2); g.fill(); g.strokeStyle = '#6a4630'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 25, 0, PI2); g.stroke(); text('น่าน', 32, 34, 20, '#6a4630'); });
  cell('orangeSign', 768, 320, 96, 64, (w, h) => { g.fillStyle = '#f08a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6e0'; g.fillRect(4, 4, w - 8, 26); text('ข้าวแกง', w / 2, 18, 18, '#b0301c'); text('อาหารตามสั่ง', w / 2, 46, 13, '#fff', { wt: 700 }); });
  cell('redPlate', 864, 320, 64, 64, (w, h) => { g.fillStyle = '#b3262c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f6eee6'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); text('ห้องพัก', w / 2, 24, 16, '#fff'); text('รายวัน', w / 2, 44, 13, '#fff', { wt: 600 }); });

  // --- hotel facade pieces (y 544)
  // triple white casement (2 x 3 panes each) under a red-tile hood on white brackets
  cell('hotWin', 0, 544, 256, 224, (w, h) => {
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ecebe4'; g.fillRect(10, 58, 14, 30); g.fillRect(w - 24, 58, 14, 30); // brackets
    for (let j = 0; j < 4; j++) { g.fillStyle = j % 2 ? '#9a4a3c' : '#b05a48'; g.fillRect(4, 14 + j * 11, w - 8, 11); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(60,20,14,.25)'; g.fillRect(4 + i * 15.5, 14 + j * 11, 1.5, 11); } }
    g.fillStyle = '#7a3a30'; g.fillRect(2, 56, w - 4, 5); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(24, 61, w - 48, 9);
    g.fillStyle = '#4a5450'; g.fillRect(26, 70, w - 52, 30);
    for (let k = 0; k < 3; k++) { const x = 28 + k * 67; g.fillStyle = '#fbfaf6'; g.fillRect(x, 102, 64, 112); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { sky(x + 5 + i * 28, 107 + j * 35, 25, 31, '#9fb2b4', '#5c6c6c'); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 6 + i * 28, 108 + j * 35, 8, 29); } }
    g.fillStyle = '#7a3a30'; g.fillRect(24, 214, w - 48, 4);
  });
  // scalloped arch porch with the maroon door
  cell('hotArch', 256, 544, 192, 224, (w, h) => {
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b9bdb6'; g.beginPath(); g.moveTo(14, h); g.lineTo(14, 70);
    for (let i = 0; i < 5; i++) { const x0 = 14 + i * 32.8; g.arc(x0 + 16.4, 70 - (i === 2 ? 26 : i === 1 || i === 3 ? 16 : 0), 16.4, Math.PI, 0); }
    g.lineTo(178, h); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, 40, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = gr; g.fill();
    g.fillStyle = '#6f2f2c'; g.fillRect(60, 84, 58, 140); g.fillStyle = '#84403a'; g.fillRect(66, 92, 46, 54); g.fillRect(66, 154, 46, 62); g.fillStyle = '#d8c070'; g.fillRect(108, 150, 5, 5);
    sky(128, 96, 34, 76, '#8fa0a0', '#586666'); g.fillStyle = '#f4f2ec'; g.fillRect(128, 132, 34, 3); g.fillRect(144, 96, 3, 76);
    g.fillStyle = '#8c4038'; g.fillRect(0, h - 8, w, 8);
  });
  // teal/white folding steel gate
  cell('hotGate', 448, 544, 192, 224, (w, h) => {
    g.fillStyle = '#e6eeea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3b3a'; g.fillRect(6, 10, w - 12, h - 18);
    g.strokeStyle = '#d7e6e0'; g.lineWidth = 2; for (let i = 0; i < 13; i++) { const x = 8 + i * 14.6; g.beginPath(); g.moveTo(x, 12); g.lineTo(x, h - 10); g.stroke(); }
    g.strokeStyle = '#8fc4b8'; g.lineWidth = 1.5; for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { const x = 8 + i * 14.6, y = 14 + j * 23; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14.6, y + 23); g.moveTo(x + 14.6, y); g.lineTo(x, y + 23); g.stroke(); }
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, 10); g.fillStyle = '#8c4038'; g.fillRect(0, h - 8, w, 8);
  });
  // teal louvre door / shutter pair of the old brick shophouse
  cell('tealDoor', 640, 544, 128, 224, (w, h) => {
    g.fillStyle = '#3f7c82'; g.fillRect(0, 0, w, h); grime(w, h, 0.14, 24);
    for (let k = 0; k < 2; k++) { const x = 8 + k * 58; g.fillStyle = '#356a70'; g.fillRect(x, 10, 54, h - 18); g.fillStyle = '#dfe6e2'; g.fillRect(x + 6, 18, 42, 96); g.fillStyle = '#a9b6b2'; for (let y = 22; y < 112; y += 9) g.fillRect(x + 6, y, 42, 3); g.fillStyle = '#4a8a90'; g.fillRect(x + 6, 124, 42, 84); }
    g.fillStyle = '#2a565a'; g.fillRect(62, 10, 4, h - 18);
  });
  // louvred-glass window of the grey modern house (white frame, dark panes)
  cell('louvreWin', 768, 544, 160, 128, (w, h) => { g.fillStyle = '#3a3f46'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { const x = 6 + k * 50; sky(x, 6, 46, 40, '#39424a', '#22282e'); sky(x, 52, 46, 70, '#b8c6c4', '#7c8c8a'); g.fillStyle = 'rgba(40,50,54,.55)'; for (let y = 56; y < 120; y += 8) g.fillRect(x, y, 46, 2); } });
  // white slatted red-brown gate panel
  cell('slatGate', 768, 672, 128, 96, (w, h) => { g.fillStyle = '#7a3b30'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { g.fillStyle = '#93483a'; g.fillRect(0, y + 1, w, 9); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y + 10, w, 2); } });
  cell('greenNet', 896, 672, 128, 96, (w, h) => { g.fillStyle = '#3f8f74'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(20,60,44,.35)'; g.lineWidth = 1; for (let i = 0; i < 32; i++) { g.beginPath(); g.moveTo(i * 4, 0); g.lineTo(i * 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 4); g.lineTo(w, i * 4); g.stroke(); } for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(120,96,60,${rnd(0.15, 0.4)})`; g.beginPath(); g.ellipse(R() * w, R() * h * 0.6, rnd(8, 22), rnd(4, 10), R(), 0, PI2); g.fill(); } });

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const DM = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); DM.name = 'segD'; DM.userData.cast = false;
  const DL = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffe2b8, emissiveIntensity: 0, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }); DL.name = 'segDlit'; DL.userData.cast = false;
  W.ctx.night.mat(DL, 0.75, 0);
  return { DM, DL, U };
}
