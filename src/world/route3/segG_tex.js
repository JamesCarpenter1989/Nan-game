// Segment G canvas atlas: fences, gates, awnings, facade pieces and the Inlamai signs (one 1024 texture, two materials).
import * as THREE from 'three';
import { TH } from '../tex.js';

export function makeTex(W) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const U = {}, R = W.R, rnd = (a, b) => a + (b - a) * R();
  g.clearRect(0, 0, S, S);
  const cell = (n, x, y, w, h, fn, clear) => { U[n] = [(x + 1.5) / S, 1 - (y + h - 1.5) / S, (x + w - 1.5) / S, 1 - (y + 1.5) / S]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); if (!clear) { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); } fn(w, h); g.restore(); };
  const grime = (w, h, a = 0.1, n = 30) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(40,34,24,${rnd(0.02, a)})`; g.fillRect(R() * w, 0, rnd(2, 7), rnd(h * 0.2, h)); } };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const text = (t, x, y, px, col, o = {}) => { g.font = `${o.wt || 800} ${px}px ${o.font || TH}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y, o.max); };
  const bar = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const SERIF = 'Georgia,"Times New Roman","Noto Serif",serif';

  /* ---------- row 0: block-wall panels (white so they can be tinted) ---------- */
  // three rows of oval holes over block courses
  cell('oval', 0, 0, 128, 128, (w, h) => {
    bar(0, 0, w, h, '#eeebe2'); g.strokeStyle = 'rgba(90,85,75,.35)'; g.lineWidth = 1;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = 5 + i * 41.5, y = 12 + j * 37; rr(x, y, 34, 24, 12); g.fillStyle = '#1f1d18'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(120,150,90,.35)'; g.fillRect(x + 6, y + 14, 22, 6); }
    bar(0, 0, w, 8, '#d9d5ca'); bar(0, h - 6, w, 6, '#d9d5ca'); grime(w, h, 0.12, 20);
  });
  // plain block courses
  cell('block', 128, 0, 128, 128, (w, h) => {
    bar(0, 0, w, h, '#e6e2d8'); g.strokeStyle = 'rgba(70,66,58,.4)'; g.lineWidth = 1.5;
    for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(0, j * 32 + 0.5); g.lineTo(w, j * 32 + 0.5); g.stroke(); for (let i = 0; i < 3; i++) { const x = i * 64 + (j % 2) * 32; g.beginPath(); g.moveTo(x, j * 32); g.lineTo(x, j * 32 + 32); g.stroke(); } }
    grime(w, h, 0.16, 34);
  });
  // geometric pierced blocks (crossed diamonds), two rows
  cell('pat', 256, 0, 128, 128, (w, h) => {
    bar(0, 0, w, h, '#e8e4da');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = i * 64, y = j * 64; g.fillStyle = '#26241f'; for (const [a, b] of [[32, 6], [58, 32], [32, 58], [6, 32]]) { g.beginPath(); g.moveTo(x + 32, y + 32); g.lineTo(x + a - (b - 32) * 0.45, y + b + (a - 32) * 0.45); g.lineTo(x + a, y + b); g.lineTo(x + a + (b - 32) * 0.45, y + b - (a - 32) * 0.45); g.closePath(); g.fill(); } g.strokeStyle = 'rgba(80,76,66,.5)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, 62, 62); g.fillStyle = '#e8e4da'; g.beginPath(); g.arc(x + 32, y + 32, 7, 0, 7); g.fill(); }
    grime(w, h, 0.14, 24);
  });
  // cream four-petal blocks (terracotta wall band)
  cell('petal', 384, 0, 128, 64, (w, h) => {
    bar(0, 0, w, h, '#efe6d2');
    for (let i = 0; i < 4; i++) { const x = i * 32 + 16; g.fillStyle = '#3a2a22'; for (const [dx, dy] of [[-7, -14], [7, -14], [-7, 14], [7, 14]]) { g.beginPath(); g.ellipse(x + dx, 32 + dy * 0.75, 5.5, 8, dx * dy > 0 ? -0.6 : 0.6, 0, 7); g.fill(); } g.strokeStyle = 'rgba(120,90,70,.5)'; g.lineWidth = 1; g.strokeRect(x - 15.5, 0.5, 31, 63); }
  });
  // cream pickets (transparent gaps)
  cell('picket', 384, 64, 128, 64, (w, h) => { for (let i = 0; i < 8; i++) { bar(i * 16 + 3, 0, 10, h, '#efe6d0'); bar(i * 16 + 11, 0, 2, h, '#cfc4aa'); } }, true);
  // low old wall with a row of round holes
  cell('holes', 512, 0, 128, 64, (w, h) => { bar(0, 0, w, h, '#e9e5da'); for (let i = 0; i < 5; i++) { g.fillStyle = '#2a2722'; g.beginPath(); g.arc(13 + i * 25.5, 34, 9, 0, 7); g.fill(); } bar(0, 0, w, 10, '#d8d3c6'); grime(w, h, 0.25, 30); });
  // dark blue iron railing (transparent)
  cell('railBlue', 512, 64, 128, 64, (w, h) => { for (let i = 0; i < 11; i++) bar(i * 12 + 3, 0, 3, h, '#2f4468'); bar(0, 6, w, 4, '#2f4468'); bar(0, h - 8, w, 4, '#2f4468'); }, true);
  // grey bar gate (transparent)
  cell('barGate', 640, 0, 128, 128, (w, h) => { for (let i = 0; i < 9; i++) bar(i * 14.5 + 4, 4, 5, h - 8, '#b9b6ad'); bar(0, 2, w, 7, '#a9a69d'); bar(0, h - 9, w, 7, '#a9a69d'); bar(0, 0, 5, h, '#a9a69d'); bar(w - 5, 0, 5, h, '#a9a69d'); }, true);
  // white brick
  cell('brickW', 768, 0, 128, 128, (w, h) => { bar(0, 0, w, h, '#efede6'); g.strokeStyle = 'rgba(120,116,105,.45)'; g.lineWidth = 1; for (let j = 0; j < 12; j++) { g.beginPath(); g.moveTo(0, j * 10.7); g.lineTo(w, j * 10.7); g.stroke(); for (let i = 0; i < 5; i++) { const x = i * 32 + (j % 2) * 16; g.beginPath(); g.moveTo(x, j * 10.7); g.lineTo(x, j * 10.7 + 10.7); g.stroke(); } } grime(w, h, 0.08, 14); });
  // orange brick
  cell('brickO', 896, 0, 128, 128, (w, h) => { bar(0, 0, w, h, '#b9b0a2'); for (let j = 0; j < 14; j++) for (let i = -1; i < 6; i++) { const k = rnd(-14, 14); g.fillStyle = `rgb(${196 + k},${112 + k * 0.6},${70 + k * 0.5})`; g.fillRect(i * 26 + (j % 2) * 13 + 1, j * 9.2 + 1, 24, 7.4); } });

  /* ---------- row 1: awnings, gates ---------- */
  cell('awnRed', 0, 128, 256, 64, (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e0463a'); gr.addColorStop(0.55, '#d23a30'); gr.addColorStop(1, '#a82a24'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { bar(i * 10, 0, 2, h, 'rgba(90,20,16,.45)'); bar(i * 10 + 4, 0, 3, h, 'rgba(255,170,150,.25)'); } for (let i = 0; i < 26; i++) { g.fillStyle = '#8a221c'; g.beginPath(); g.arc(i * 10 + 5, h, 5, PI_, 0); g.fill(); } });
  cell('awnBlue', 256, 128, 128, 64, (w, h) => { for (let i = 0; i < 12; i++) bar(i * 11, 0, 11, h, i % 2 ? '#f0f0ec' : '#7fa6d8'); bar(0, h - 12, w, 3, 'rgba(40,50,70,.3)'); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(i * 11 + 5.5, h, 5.5, PI_, 0); g.fill(); } });
  cell('awnGrey', 384, 128, 128, 64, (w, h) => { for (let i = 0; i < 16; i++) bar(i * 8, 0, 8, h, i % 2 ? '#f2f1ec' : '#a9aaa6'); bar(0, h - 10, w, 3, 'rgba(40,40,40,.25)'); });
  cell('valGreen', 512, 128, 128, 64, (w, h) => { bar(0, 0, w, h, '#6f8e72'); for (let i = 0; i < 16; i++) bar(i * 8, 0, 2, h, 'rgba(30,50,34,.35)'); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 16, h); g.lineTo(i * 16 + 8, h - 14); g.lineTo(i * 16 + 16, h); g.fill(); } g.globalCompositeOperation = 'source-over'; }, true);
  // black + gold wrought-iron sliding gate (house 29)
  cell('gateBlack', 0, 192, 256, 128, (w, h) => {
    for (let i = 0; i < 22; i++) bar(i * 12 + 2, 10, 3, h - 14, '#1c1c1e'); bar(0, 8, w, 5, '#1c1c1e'); bar(0, h - 8, w, 6, '#1c1c1e'); bar(0, 62, w, 3, '#1c1c1e');
    g.strokeStyle = '#1c1c1e'; g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(22 + i * 43, 6, 14, PI_ * 0.1, PI_ * 0.9); g.stroke(); }
    g.fillStyle = '#d8b040'; for (let i = 0; i < 11; i++) for (const y of [40, 88]) { g.beginPath(); g.ellipse(13 + i * 24, y, 4, 7, 0, 0, 7); g.fill(); }
  }, true);
  // red wrought iron with arches
  cell('gateRed', 256, 192, 256, 128, (w, h) => {
    const C = '#8e3a30'; for (let i = 0; i < 17; i++) bar(i * 16 + 2, 34, 3, h - 38, C); bar(0, h - 8, w, 6, C); bar(0, 80, w, 3, C); g.strokeStyle = C; g.lineWidth = 4;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(i * 128 + 2, 44); g.quadraticCurveTo(i * 128 + 64, -14, i * 128 + 126, 44); g.stroke(); g.beginPath(); g.moveTo(i * 128 + 2, 58); g.quadraticCurveTo(i * 128 + 64, 4, i * 128 + 126, 58); g.stroke(); }
    g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(18 + i * 32, 68, 9, 0, 7); g.stroke(); }
  }, true);
  // stainless arched sliding gate
  cell('gateSteel', 512, 192, 256, 128, (w, h) => {
    const C = '#c9ccce'; g.strokeStyle = C; g.lineWidth = 5; g.beginPath(); g.moveTo(3, 70); g.quadraticCurveTo(w / 2, -40, w - 3, 70); g.stroke(); g.beginPath(); g.moveTo(3, 84); g.quadraticCurveTo(w / 2, -18, w - 3, 84); g.stroke();
    for (let i = 0; i < 20; i++) { const x = i * 13 + 4, t = (x / w - 0.5) * 2, y0 = 78 - 50 * (1 - t * t); bar(x, y0, 2.5, h - y0 - 6, C); } bar(0, h - 9, w, 7, C); bar(0, 92, w, 3, C); bar(0, 60, 5, h - 60, C); bar(w - 5, 60, 5, h - 60, C);
    g.lineWidth = 2; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(14 + i * 25.5, 100, 6, 0, 7); g.stroke(); }
  }, true);
  // old cream gate with red bow-tie plates and discs
  cell('gateBow', 768, 192, 256, 128, (w, h) => {
    const C = '#e9dfc0'; for (let i = 0; i < 13; i++) bar(i * 21 + 2, 6, 3, h - 10, C); bar(0, 6, w, 4, C); bar(0, h - 30, w, 4, C); bar(0, 44, w, 3, C);
    g.fillStyle = '#9a3c30'; for (const x of [44, 212]) { g.beginPath(); g.moveTo(x - 26, 14); g.lineTo(x, 40); g.lineTo(x + 26, 14); g.lineTo(x + 26, 96); g.lineTo(x, 70); g.lineTo(x - 26, 96); g.closePath(); g.fill(); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(98 + i * 21, 30 + j * 44, 7, 0, 7); g.fill(); } bar(0, h - 26, w, 22, '#9a3c30'); grime(w, h, 0.2, 24);
  }, true);
  // blue rusty sliding gate: bars over a sheet panel
  cell('gateBlue', 640, 768, 128, 64, (w, h) => { for (let i = 0; i < 14; i++) bar(i * 9.4 + 2, 0, 3, 40, '#3a5688'); bar(0, 0, w, 4, '#3a5688'); bar(0, 38, w, 26, '#4a6fae'); for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(150,90,40,${rnd(0.15, 0.5)})`; g.fillRect(R() * w, 40 + R() * 20, rnd(4, 16), rnd(2, 8)); } }, true);

  /* ---------- row 2: facades ---------- */
  // weathered vertical boards with one wide shutter bay (upper floors of the old timber houses)
  cell('boards', 0, 320, 256, 192, (w, h) => {
    bar(0, 0, w, h, '#9a8672'); for (let i = 0; i < 32; i++) { const k = rnd(-16, 14); bar(i * 8, 0, 8, h, `rgb(${150 + k},${128 + k},${106 + k})`); bar(i * 8, 0, 1, h, 'rgba(40,28,18,.5)'); }
    bar(48, 36, 160, 96, '#6a5646'); for (let i = 0; i < 4; i++) { bar(52 + i * 39, 40, 35, 88, '#b08a64'); for (let k = 0; k < 9; k++) bar(52 + i * 39, 44 + k * 9.5, 35, 2, 'rgba(60,40,24,.35)'); } bar(48, 26, 160, 10, '#c9b9a0');
    grime(w, h, 0.2, 60);
  });
  // dark teak wall with a cream shutter group
  cell('creamShut', 256, 320, 192, 192, (w, h) => {
    bar(0, 0, w, h, '#5a3626'); for (let i = 0; i < 24; i++) bar(i * 8, 0, 1, h, 'rgba(20,10,6,.5)');
    bar(18, 44, 156, 100, '#3a241a'); for (let i = 0; i < 3; i++) bar(22 + i * 51, 48, 46, 92, i === 1 ? '#2a3238' : '#efe6cc'); bar(18, 30, 156, 14, '#d8cdb0'); g.strokeStyle = 'rgba(90,80,60,.5)'; g.lineWidth = 1; for (const i of [0, 2]) g.strokeRect(27 + i * 51, 54, 36, 80);
  });
  // white multi-pane windows on grey boards
  cell('paneWin', 448, 320, 192, 192, (w, h) => {
    bar(0, 0, w, h, '#8c8680'); for (let i = 0; i < 24; i++) { const k = rnd(-10, 10); bar(i * 8, 0, 8, h, `rgb(${140 + k},${134 + k},${128 + k})`); bar(i * 8, 0, 1, h, 'rgba(30,26,22,.45)'); }
    bar(26, 34, 140, 112, '#f4f3ee'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const gr = g.createLinearGradient(0, 40, 0, 140); gr.addColorStop(0, '#8fa4ac'); gr.addColorStop(1, '#4a5a62'); g.fillStyle = gr; g.fillRect(32 + i * 33, 40 + j * 26, 28, 21); } bar(94, 34, 4, 112, '#f4f3ee'); grime(w, h, 0.12, 30);
  });
  // glazed front with green curtains (lit at night)
  cell('curtain', 640, 320, 192, 192, (w, h) => {
    bar(0, 0, w, h, '#b9b6ae'); for (let i = 0; i < 3; i++) { const x = 8 + i * 60; bar(x, 14, 54, 164, '#e9e7e0'); const gr = g.createLinearGradient(0, 20, 0, 170); gr.addColorStop(0, '#9fc0a0'); gr.addColorStop(1, '#5e8a66'); g.fillStyle = i === 1 ? '#30383c' : gr; g.fillRect(x + 4, 18, 46, 156); if (i !== 1) for (let k = 0; k < 6; k++) bar(x + 6 + k * 8, 18, 2, 156, 'rgba(30,60,40,.3)'); }
  });
  // grocery front: two tan roller shutters over glass cabinets, red plinths
  cell('shopShut', 832, 320, 192, 192, (w, h) => {
    bar(0, 0, w, h, '#c9a878'); for (let y = 0; y < 128; y += 5) { bar(0, y, w, 2, '#d8b98a'); bar(0, y + 3, w, 2, '#a88a5e'); } bar(92, 0, 8, h, '#8a7458');
    bar(0, 128, w, 64, '#d6d8d4'); for (let i = 0; i < 2; i++) { const x = 6 + i * 98; bar(x, 132, 80, 46, '#3c4a50'); bar(x, 153, 80, 3, '#e8e8e4'); for (let k = 0; k < 9; k++) { g.fillStyle = ['#e85a3a', '#f2c21b', '#3a8ad8', '#6ab04a', '#f4f2ee'][k % 5]; g.fillRect(x + 4 + k * 8.4, 139 + (k % 2) * 2, 6, 12); g.fillRect(x + 4 + k * 8.4, 160, 6, 14); } }
    bar(0, 180, w, 12, '#c8322c'); bar(86, 128, 20, 64, '#c8322c');
  });

  /* ---------- row 3: Inlamai ---------- */
  cell('inlSign', 0, 512, 512, 240, (w, h) => {
    bar(0, 0, w, h, '#d8cfb4'); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(60,50,30,.12)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    text('inlamai', w / 2, h / 2 - 4, 84, '#6f6a48', { font: SERIF, wt: 400 }); g.fillStyle = '#6f6a48'; g.beginPath(); g.arc(w / 2 + 150, h / 2 - 30, 3.5, 0, 7); g.fill();
  });
  // sliding glass doors with blinds, name and menu lines
  cell('inlDoor', 512, 512, 256, 256, (w, h) => {
    bar(0, 0, w, h, '#8a8c8a'); for (let i = 0; i < 2; i++) { const x = 8 + i * 122; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dedbd0'); gr.addColorStop(1, '#c4c1b4'); g.fillStyle = gr; g.fillRect(x, 8, 118, h - 16); for (let y = 12; y < h - 10; y += 6) bar(x, y, 118, 1.5, 'rgba(70,68,60,.35)'); }
    text('inlamai', 68, 60, 24, '#6a6858', { font: SERIF, wt: 400 }); ['coffee', 'drink', 'homemade bakery', 'house roaster'].forEach((t, i) => text(t, 142, 150 + i * 20, 13, '#6a6858', { font: SERIF, wt: 400, al: 'left' }));
    bar(124, 0, 8, h, '#6c6e6c');
  });
  cell('inlName', 768, 512, 256, 64, (w, h) => { bar(0, 0, w, h, '#efe9da'); text('inlamai', 70, 30, 30, '#5a5646', { font: SERIF, wt: 400 }); });
  // notice board
  cell('notice', 768, 576, 128, 176, (w, h) => { bar(0, 0, w, h, '#f1ede2'); bar(8, 8, w - 16, 40, '#6f6a48'); text('inlamai', w / 2, 28, 20, '#f4f0e2', { font: SERIF, wt: 400 }); text('เปิด 8:00 – 17:00', w / 2, 70, 14, '#4a4636', { wt: 600 }); text('กาแฟ · เบเกอรี่', w / 2, 96, 14, '#4a4636', { wt: 600 }); for (let i = 0; i < 4; i++) bar(18, 118 + i * 12, w - 36, 2, 'rgba(90,86,70,.45)'); });
  // blue municipal sign on the school fence
  cell('blueSign', 896, 576, 128, 64, (w, h) => { bar(0, 0, w, h, '#f4f6f8'); bar(0, 0, 44, h, '#4a9ad8'); g.fillStyle = '#ffe0b8'; g.beginPath(); g.arc(22, 26, 10, 0, 7); g.fill(); bar(12, 36, 20, 18, '#2a5aa8'); text('นายครับ!', 86, 18, 17, '#2a4a9a'); bar(48, 32, 76, 24, '#3a7ad0'); text('อย่าให้ใครเดือดร้อน', 86, 44, 10, '#fff', { wt: 700, max: 72 }); });
  cell('laneSign', 896, 640, 128, 40, (w, h) => { bar(0, 0, w, h, '#2a4a9a'); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6); text('ซอยผากอง 3', w / 2, h / 2, 17, '#fff', { wt: 700 }); });
  // café house: wood-framed glass doors (lit)
  cell('woodDoor', 0, 752, 256, 208, (w, h) => {
    bar(0, 0, w, h, '#efe7d6'); for (let i = 0; i < 3; i++) { const x = 10 + i * 80; bar(x, 14, 74, h - 22, '#b9855a'); const gr = g.createLinearGradient(0, 20, 0, h); gr.addColorStop(0, '#e9dcc0'); gr.addColorStop(1, '#bfae8c'); g.fillStyle = gr; g.fillRect(x + 7, 21, 60, h - 36); bar(x + 35, 21, 4, h - 36, '#b9855a'); g.fillStyle = 'rgba(90,70,50,.35)'; g.fillRect(x + 12, 120, 22, 40); }
  });
  // timber balcony balustrade
  cell('balc', 256, 752, 256, 64, (w, h) => { bar(0, 0, w, 9, '#a8744c'); bar(0, h - 8, w, 8, '#a8744c'); for (let i = 0; i < 26; i++) bar(i * 10 + 2, 9, 5, h - 17, '#b98660'); }, true);
  // brown tarp / shade net
  cell('net', 256, 816, 128, 128, (w, h) => { bar(0, 0, w, h, '#2e2e30'); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0.02, 0.08)})`; g.fillRect(0, R() * h, w, 1); g.fillRect(R() * w, 0, 1, h); } });
  cell('tarpBlue', 384, 816, 128, 128, (w, h) => { bar(0, 0, w, h, '#2f6fd0'); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0.04, 0.16)})`; g.beginPath(); g.moveTo(R() * w, 0); g.lineTo(R() * w, h); g.lineTo(R() * w + 14, h); g.fill(); } bar(0, 0, w, 5, '#1f4fa0'); });
  cell('solar', 512, 768, 128, 128, (w, h) => { bar(0, 0, w, h, '#e6dcae'); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { bar(8 + i * 58, 6 + j * 40, 52, 34, '#1e2a3a'); for (let k = 1; k < 4; k++) bar(8 + i * 58 + k * 13, 6 + j * 40, 1, 34, '#55657a'); } });

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const GM = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 }); GM.name = 'segG'; GM.userData.cast = false;
  const GL = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffe6c0, emissiveIntensity: 0, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }); GL.name = 'segGlit'; GL.userData.cast = false;
  W.ctx.night.mat(GL, 0.8, 0);
  return { GM, GL, U };
}
const PI_ = Math.PI;
