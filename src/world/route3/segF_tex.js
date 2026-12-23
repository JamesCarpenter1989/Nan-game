// Segment F canvas atlas: roof shingles, boards, fences, tarps, wat ornament, signs (one 1024 texture, two materials).
import * as THREE from 'three';
import { TH } from '../tex.js';

export function makeTex(W) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const U = {}, R = W.R, rnd = (a, b) => a + (b - a) * R();
  g.clearRect(0, 0, S, S);
  const cell = (n, x, y, w, h, fn, bg = '#888') => { U[n] = [(x + 1.5) / S, 1 - (y + h - 1.5) / S, (x + w - 1.5) / S, 1 - (y + 1.5) / S]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } fn(w, h); g.restore(); };
  const grime = (w, h, a = 0.1, n = 30) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(40,34,24,${rnd(0.02, a)})`; g.fillRect(R() * w, 0, rnd(2, 7), rnd(h * 0.2, h)); } };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const text = (t, x, y, px, col, o = {}) => { g.font = `${o.wt || 800} ${px}px ${o.font || TH}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.lw || 4; g.lineJoin = 'round'; g.strokeText(t, x, y, o.max); } g.fillStyle = col; g.fillText(t, x, y, o.max); };
  const SCRIPT = `"Charmonman","Sriracha",${TH}`;

  /* ---------- row 0: surfaces ---------- */
  // weathered wood shingles (boat shed, ho trai)
  cell('shingle', 0, 0, 128, 128, (w, h) => {
    g.fillStyle = '#5d5146'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 11; i++) { const k = rnd(-18, 18), x = i * 13 + (j % 2) * 6 + rnd(-1, 1), y = j * 16; g.fillStyle = `rgb(${116 + k},${102 + k},${88 + k})`; g.fillRect(x, y, 11.5, 15); g.fillStyle = 'rgba(30,24,18,.55)'; g.fillRect(x, y + 13.5, 11.5, 2.5); g.fillStyle = 'rgba(200,190,170,.12)'; g.fillRect(x, y, 11.5, 2); }
  });
  // vertical boards (white; tinted orange / maroon / red-brown per wall)
  cell('vboard', 128, 0, 128, 128, (w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(40,24,14,.42)'; g.fillRect(x + 14, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x, 0, 1.5, h); g.fillStyle = `rgba(60,40,20,${rnd(0, 0.1)})`; g.fillRect(x, 0, 14, h); } grime(w, h, 0.07, 14); });
  // horizontal weatherboards (white; tinted)
  cell('hboard', 256, 0, 128, 128, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(60,50,40,.36)'; g.fillRect(0, y + 13, w, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y, w, 2); } grime(w, h, 0.06, 14); });
  // old teak wall with slatted ventilation band (stilt house)
  cell('slat', 384, 0, 128, 128, (w, h) => {
    g.fillStyle = '#6d5a48'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { const k = rnd(-14, 14); g.fillStyle = `rgb(${112 + k},${92 + k},${74 + k})`; g.fillRect(x, 0, 8.6, h); }
    g.fillStyle = '#2a2018'; g.fillRect(6, 10, w - 12, 52); for (let x = 8; x < w - 8; x += 7) { g.fillStyle = '#8a7460'; g.fillRect(x, 10, 3.6, 52); } g.fillStyle = '#5a4838'; g.fillRect(4, 8, w - 8, 4); g.fillRect(4, 60, w - 8, 4); g.fillRect(4, 34, w - 8, 3);
    for (let y = 70; y < h; y += 9) { g.fillStyle = 'rgba(30,20,12,.4)'; g.fillRect(0, y, w, 1.5); }
  });
  // weathered timber pickets (alpha)
  cell('picket', 512, 0, 128, 128, (w, h) => { for (let i = 0; i < 9; i++) { const k = rnd(-16, 16), top = rnd(4, 26); g.fillStyle = `rgb(${128 + k},${110 + k},${92 + k})`; g.fillRect(i * 14 + 2, top, 10, h - top); g.fillStyle = 'rgba(40,30,20,.3)'; g.fillRect(i * 14 + 10, top, 2, h - top); } g.fillStyle = '#6a5848'; g.fillRect(0, 44, w, 7); g.fillRect(0, 98, w, 7); }, null);
  // cream precast "sun-ray" fence panel (alpha holes)
  cell('sunray', 640, 0, 128, 128, (w, h) => {
    g.fillStyle = '#d9cfb4'; g.fillRect(0, 0, w, h); grime(w, h, 0.14, 26);
    g.globalCompositeOperation = 'destination-out';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 8 + i * 29, y = 12 + j * 28; g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + 3, y + 2); g.lineTo(x + 22, y + 2); g.lineTo(x + 25, y + 20); g.closePath(); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#c9bfa4'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 8 + i * 29, y = 12 + j * 28; g.fillRect(x + 8, y + 2, 2.5, 18); g.fillRect(x + 15, y + 2, 2.5, 18); }
    g.fillStyle = '#b8ae94'; g.fillRect(0, 0, w, 8);
  }, null);
  // cream lattice breeze blocks (opaque, dark holes)
  cell('lattice', 768, 0, 128, 128, (w, h) => { g.fillStyle = '#cfc4a8'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 32, y = j * 32; g.fillStyle = '#3a342a'; for (const [dx, dy] of [[16, 5], [5, 16], [27, 16], [16, 27]]) { g.beginPath(); g.arc(x + dx, y + dy, 5.5, 0, 7); g.fill(); } g.fillStyle = '#3a342a'; g.fillRect(x + 12, y + 12, 8, 8); g.strokeStyle = 'rgba(110,100,80,.6)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 31, 31); } grime(w, h, 0.14, 22); });
  // painted corrugated sheet fence, one colour per sheet
  cell('corrFence', 896, 0, 128, 128, (w, h) => { ['#e0623a', '#58b06a', '#3fb0a8', '#3f86d0'].forEach((cc, i) => { g.fillStyle = cc; g.fillRect(i * 32, 0, 32, h); }); for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, 0, 1.6, h); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 2, 0, 1.2, h); } grime(w, h, 0.06, 10); });

  /* ---------- row 1: rails, cloth, tarps ---------- */
  cell('railW', 0, 128, 128, 128, (w, h) => { g.fillStyle = '#d9d6cc'; for (let i = 0; i < 13; i++) g.fillRect(i * 10 + 3, 8, 3, h - 8); g.fillRect(0, 6, w, 6); g.fillRect(0, h - 26, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); }, null);
  cell('pinkBlock', 128, 128, 128, 128, (w, h) => { g.fillStyle = '#b8547a'; g.fillRect(0, 0, w, h); for (let j = 0; j < 6; j++) for (let i = -1; i < 4; i++) { const k = rnd(-10, 10); g.fillStyle = `rgb(${226 + k},${98 + k},${142 + k})`; g.fillRect(i * 42 + (j % 2) * 21 + 1.5, j * 21.3 + 1.5, 39, 18.5); } grime(w, h, 0.08, 12); });
  cell('floral', 256, 128, 128, 128, (w, h) => { g.fillStyle = '#d6dfe2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = rnd(4, 9); g.fillStyle = ['#e7a9b4', '#f1d7c2', '#a9c9c2', '#e9c4cf'][i % 4]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * r * 0.6, y + Math.sin(k * 1.26) * r * 0.6, r * 0.5, 0, 7); g.fill(); } } for (let x = 0; x < w; x += 18) { g.fillStyle = 'rgba(90,100,110,.14)'; g.fillRect(x, 0, 5, h); } });
  cell('tarp', 384, 128, 128, 128, (w, h) => { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = R() * w; const gr = g.createLinearGradient(x, 0, x + 18, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.16)'); gr.addColorStop(1, 'rgba(255,255,255,.12)'); g.fillStyle = gr; g.fillRect(x, 0, 18, h); } g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, h - 5, w, 5); g.fillStyle = 'rgba(255,255,255,.3)'; for (let x = 8; x < w; x += 24) { g.beginPath(); g.arc(x, h - 9, 2.2, 0, 7); g.fill(); } });
  cell('net', 512, 128, 128, 128, (w, h) => { g.fillStyle = '#2f8a64'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(10,40,26,${rnd(0.2, 0.45)})`; g.fillRect(0, y, w, 1.2); } for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(10,40,26,.22)'; g.fillRect(x, 0, 1, h); } for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(0,30,16,.3)'; g.fillRect(R() * w, 0, rnd(6, 14), h); } });
  cell('awnStripe', 640, 128, 128, 128, (w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e3b23a' : '#c9523a'; g.fillRect(i * 16, 0, 16, h); } for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, 0, 1.5, h); } grime(w, h, 0.1, 14); });
  cell('awnSilver', 768, 128, 128, 128, (w, h) => { g.fillStyle = '#d4d8da'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(60,70,80,.4)'; g.fillRect(x, 0, 2.5, h); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 4, 0, 2, h); } const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(40,50,60,.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  // stall table seen from the side/top: bottles, veg and packets
  cell('goods', 896, 128, 128, 128, (w, h) => { g.fillStyle = '#3a3026'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) { g.fillStyle = '#6a5a48'; g.fillRect(0, j * 32 + 27, w, 5); for (let i = 0; i < 11; i++) { g.fillStyle = ['#e8c23a', '#d8502e', '#5aa84a', '#f2ede0', '#c98a2e', '#3f86d0', '#e06a8a'][(R() * 7) | 0]; const ww = rnd(6, 11), hh = rnd(10, 22); g.fillRect(i * 11.6 + 1, j * 32 + 27 - hh, ww, hh); } } });

  /* ---------- row 2: windows, doors, ornament ---------- */
  // band of four white-framed casements with small panes
  cell('win4', 0, 256, 256, 128, (w, h) => {
    g.fillStyle = '#efeee8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const x = 6 + i * 62; const gr = g.createLinearGradient(0, 8, 0, h); gr.addColorStop(0, '#9fb2ba'); gr.addColorStop(1, '#55666e'); g.fillStyle = gr; g.fillRect(x, 8, 56, h - 16); g.fillStyle = '#efeee8'; g.fillRect(x + 26.5, 8, 3, h - 16); g.fillRect(x, 44, 56, 3); g.fillRect(x, 82, 56, 3); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x, h - 8); g.lineTo(x + 30, 8); g.lineTo(x + 42, 8); g.lineTo(x + 12, h - 8); g.fill(); }
  });
  // apartment bay: brown door + teal-glass window in a white frame, on transparent
  cell('aptBay', 256, 256, 128, 128, (w, h) => {
    g.fillStyle = '#f4f2ec'; g.fillRect(8, 6, 46, h - 6); g.fillStyle = '#a8602e'; g.fillRect(12, 10, 38, h - 10); g.fillStyle = 'rgba(60,30,10,.3)'; g.fillRect(16, 16, 30, 44); g.fillRect(16, 68, 30, 50); g.fillStyle = '#d8d4c8'; g.fillRect(42, 66, 4, 8);
    g.fillStyle = '#f4f2ec'; g.fillRect(70, 22, 50, 66); const gr = g.createLinearGradient(0, 26, 0, 84); gr.addColorStop(0, '#2f6a62'); gr.addColorStop(1, '#173c3a'); g.fillStyle = gr; g.fillRect(74, 26, 42, 58); g.fillStyle = '#f4f2ec'; g.fillRect(94, 26, 2.5, 58);
  }, null);
  // gilded relief (gate, bell tower, gables)
  cell('gold', 384, 256, 128, 128, (w, h) => {
    g.fillStyle = '#b8862a'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 32 + 16, y = j * 32 + 16; g.strokeStyle = '#f0d070'; g.lineWidth = 2.2; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(k * 1.57) * 16, y + Math.sin(k * 1.57) * 16, x + Math.cos(k * 1.57 + 0.9) * 13, y + Math.sin(k * 1.57 + 0.9) * 13); } g.stroke(); g.fillStyle = '#7a4a14'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,170,.5)'; g.beginPath(); g.arc(x - 1, y - 1, 1.4, 0, 7); g.fill(); }
    g.strokeStyle = '#7a5216'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  // red / gold / blue frieze band
  cell('frieze', 512, 256, 128, 64, (w, h) => { g.fillStyle = '#a82a22'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8c45a'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); for (let i = 0; i < 8; i++) { const x = i * 16 + 8; g.fillStyle = '#e8c45a'; g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 7, 32); g.lineTo(x, 52); g.lineTo(x - 7, 32); g.closePath(); g.fill(); g.fillStyle = '#2a4a9a'; g.beginPath(); g.arc(x, 32, 3, 0, 7); g.fill(); } });
  // white turned balustrade (alpha gaps)
  cell('balus', 512, 320, 128, 64, (w, h) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 8, w, 8); for (let i = 0; i < 8; i++) { const x = 8 + i * 16; rr(x - 4.5, 9, 9, h - 17, 4); g.fill(); } }, null);
  // racing-boat hull side: orange-red with scale pattern and blue cover
  cell('boat', 640, 256, 384, 64, (w, h) => {
    g.fillStyle = '#2f62b8'; g.fillRect(0, 0, w, 20); g.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 0; x < w; x += 22) g.fillRect(x, 0, 9, 20);
    g.fillStyle = '#d8502a'; g.fillRect(0, 20, w, h - 20); g.fillStyle = '#f0c040'; g.fillRect(0, 20, w, 5); g.fillRect(0, h - 8, w, 3);
    for (let x = 0; x < w; x += 16) { g.fillStyle = '#f0a030'; g.beginPath(); g.arc(x + 8, 44, 7, Math.PI, 0); g.fill(); g.fillStyle = '#8a2418'; g.beginPath(); g.arc(x + 8, 44, 3, Math.PI, 0); g.fill(); }
  });
  // dark timber-framed glazed doors with white curtains
  cell('doors', 640, 320, 256, 64, (w, h) => { g.fillStyle = '#2a211c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = 4 + i * 63; g.fillStyle = '#1b2428'; g.fillRect(x + 4, 4, 55, h - 8); g.fillStyle = 'rgba(240,236,226,.85)'; g.beginPath(); g.moveTo(x + 8, 4); g.quadraticCurveTo(x + 30, 30, x + 14, h - 4); g.lineTo(x + 8, h - 4); g.fill(); g.beginPath(); g.moveTo(x + 55, 4); g.quadraticCurveTo(x + 34, 30, x + 50, h - 4); g.lineTo(x + 55, h - 4); g.fill(); g.fillStyle = '#3a2c22'; g.fillRect(x + 30, 4, 3, h - 8); } });
  // white louvred shutter window
  cell('shutW', 896, 320, 64, 64, (w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.fillRect(22, 6, 20, h - 12); for (const x of [4, 44]) for (let y = 8; y < h - 8; y += 5) { g.fillStyle = 'rgba(90,90,90,.5)'; g.fillRect(x, y, 16, 1.6); } });
  // tall teal glazing with dark mullions
  cell('teal', 960, 320, 64, 64, (w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#4f9a94'); gr.addColorStop(1, '#1f4f52'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#20262a'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.fillRect(30, 0, 3, h); g.fillRect(0, 30, w, 2.5); });

  /* ---------- rows 3-4: signs and banners ---------- */
  cell('watSign', 0, 384, 256, 96, (w, h) => { g.fillStyle = '#b4261e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c45a'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); text('วัดสวนหอม', w / 2, 50, 58, '#f2d070', { stroke: '#6a1a10', lw: 3, max: 230 }); });
  cell('watSub', 256, 384, 256, 96, (w, h) => { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b4261e'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); text('ต.ในเวียง อ.เมือง จ.น่าน', w / 2, 34, 24, '#b4261e', { max: 236 }); text('ยินดีต้อนรับ', w / 2, 68, 26, '#2a3a8a', { max: 236 }); });
  cell('village', 512, 384, 256, 64, (w, h) => { g.fillStyle = '#5a2a22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8c8a0'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); text('ที่ทำการผู้ใหญ่บ้าน', w / 2, 24, 26, '#f2e6c8', { max: 240 }); text('บ้านสวนหอม หมู่ที่ ๓', w / 2, 48, 16, '#e8d8b0', { wt: 600, max: 240 }); });
  cell('roomSign', 512, 448, 384, 64, (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6f6f4'); gr.addColorStop(1, '#bcd0ee'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#2a4aa8'; g.fillRect(0, h - 7, w, 7); text('ห้องพัก', 44, 16, 17, '#2a3a8a', { wt: 700 }); text('บ้านคุณแหม่ม', w / 2 + 26, 34, 46, '#d8242a', { font: SCRIPT, wt: 700, stroke: '#ffffff', lw: 3, max: 300 }); });
  cell('blueBanner', 0, 480, 384, 128, (w, h) => {
    g.fillStyle = '#2f62b0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(R() * w, 0, rnd(10, 30), h); }
    for (let i = 0; i < 3; i++) { g.fillStyle = '#e8c45a'; g.beginPath(); g.arc(w / 2 - 44 + i * 44, 20, 13, 0, 7); g.fill(); g.fillStyle = '#b8862a'; g.beginPath(); g.arc(w / 2 - 44 + i * 44, 20, 8, 0, 7); g.fill(); }
    text('โครงการพัฒนาคุณภาพชีวิตเพื่อขับเคลื่อนเศรษฐกิจฐานราก', w / 2, 54, 19, '#ffffff', { wt: 700, max: 366 }); text('(หมู่บ้าน / ชุมชนละสองแสนบาท)', w / 2, 80, 17, '#e8f0ff', { wt: 600, max: 360 }); text('บ้านสวนหอม ตำบลในเวียง อำเภอเมืองน่าน', w / 2, 106, 17, '#ffe890', { wt: 600, max: 360 });
  });
  // tyre / bike shop banner: green foliage, tyre graphic (no brand)
  cell('bikeBanner', 0, 608, 384, 128, (w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2f5a2a'); gr.addColorStop(1, '#a8d070'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd(40, 120)},${rnd(110, 190)},${rnd(30, 80)},.5)`; g.beginPath(); g.ellipse(R() * w, R() * h, rnd(6, 18), rnd(2, 6), R() * 3, 0, 7); g.fill(); }
    for (const [x, r] of [[150, 44], [60, 34]]) { g.strokeStyle = '#1a1a1a'; g.lineWidth = r * 0.42; g.beginPath(); g.arc(x, 62, r, 0, 7); g.stroke(); g.strokeStyle = '#555'; g.lineWidth = 2; g.setLineDash([4, 5]); g.beginPath(); g.arc(x, 62, r + r * 0.16, 0, 7); g.stroke(); g.setLineDash([]); }
    text('ยางนอก ยางใน', 290, 42, 28, '#ffffff', { stroke: '#1f3f1a', lw: 4, max: 170 }); text('ปะยาง · เปลี่ยนยาง', 290, 78, 20, '#f6f090', { wt: 700, stroke: '#1f3f1a', lw: 3, max: 170 }); g.fillStyle = '#e8f0c0'; g.fillRect(0, h - 14, w, 14);
  });
  cell('whiteSign', 384, 512, 256, 96, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a968c'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#9a968c'; g.fillRect(w / 2 - 1, 0, 2, h); text('รับสั่งทำอาหาร', 64, 30, 19, '#2a2a2a', { wt: 700, max: 116 }); text('ข้าวกล่อง · ขนม', 64, 62, 16, '#2a2a2a', { wt: 600, max: 116 }); text('จินกร', 192, 30, 22, '#1a3a8a', { max: 116 }); text('โทร 085-xxx xxxx', 192, 62, 14, '#2a2a2a', { wt: 600, max: 116 }); });
  cell('shopSign', 640, 512, 128, 96, (w, h) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8322a'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); text('ร้านค้า', w / 2, 24, 22, '#c8322a'); g.fillStyle = '#c8322a'; g.beginPath(); g.moveTo(34, 52); g.lineTo(78, 52); g.lineTo(78, 42); g.lineTo(98, 58); g.lineTo(78, 74); g.lineTo(78, 64); g.lineTo(34, 64); g.closePath(); g.fill(); text('054-xxxxxx', w / 2, 84, 13, '#2a7a3a', { wt: 700 }); });
  cell('barrier', 768, 512, 128, 96, (w, h) => { g.fillStyle = '#d8402a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f08a3a'; g.fillRect(14, 10, w - 28, h - 34); text('ปิด 100 เมตร', w / 2, 28, 17, '#7a1a10', { wt: 700, max: 96 }); text('โปรดระมัดระวัง', w / 2, 52, 14, '#7a1a10', { wt: 700, max: 96 }); g.fillStyle = '#b82a1a'; g.fillRect(0, h - 22, w, 22); });
  cell('poster', 896, 512, 64, 96, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8322a'; g.fillRect(0, 0, w, 26); text('ห้องว่าง', w / 2, 13, 13, '#fff', { wt: 700 }); text('ให้เช่า', w / 2, 44, 15, '#c8322a'); text('รายวัน', w / 2, 64, 12, '#2a2a2a', { wt: 600 }); text('รายเดือน', w / 2, 80, 12, '#2a2a2a', { wt: 600 }); });
  cell('aptName', 960, 512, 64, 32, (w, h) => { g.fillStyle = '#a9a69c'; g.fillRect(0, 0, w, h); text('อิงคุณา', w / 2, 16, 18, '#5a564e', { wt: 700 }); });
  // chain between bollards (alpha)
  cell('chain', 960, 544, 64, 32, (w, h) => { g.strokeStyle = '#b8bcc0'; g.lineWidth = 3; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(w / 2, 34, w, 6); g.stroke(); g.setLineDash([]); }, null);
  // viharn gable: gold tracery on red
  cell('gable', 384, 608, 256, 128, (w, h) => {
    g.fillStyle = '#8a2a1e'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const x = i * 30 + (j % 2) * 15, y = j * 32 + 16; g.strokeStyle = '#e8c45a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); g.fillStyle = '#f0d880'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    g.fillStyle = '#e8c45a'; g.fillRect(0, h - 12, w, 12);
  });
  // old-house window row: teal frames, small panes on grey timber
  cell('winOld', 640, 608, 256, 128, (w, h) => {
    g.fillStyle = '#7d7468'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 12) { g.fillStyle = `rgba(30,24,18,${rnd(0.1, 0.3)})`; g.fillRect(x, 0, 2, h); }
    for (let i = 0; i < 4; i++) { const x = 8 + i * 62; g.fillStyle = '#e8e6de'; g.fillRect(x, 14, 54, 100); g.fillStyle = '#6f8f94'; g.fillRect(x + 4, 18, 46, 92); g.fillStyle = '#e8e6de'; g.fillRect(x + 25.5, 18, 3, 92); for (const y of [48, 80]) g.fillRect(x + 4, y, 46, 2.5); }
  });

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const FM = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 }); FM.name = 'segF'; FM.userData.cast = false;
  const FL = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffe2b8, emissiveIntensity: 0, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, alphaTest: 0.5 }); FL.name = 'segFlit'; FL.userData.cast = false;
  W.ctx.night.mat(FL, 0.7, 0);
  return { FM, FL, U };
}
