// Segment E canvas atlas: fences, screens, floors, shop signs and banners (one 1024 texture with alpha, two materials).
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

  // --- terracotta vertical-slat screen (hotel reception)
  cell('slat', 0, 0, 128, 128, (w, h) => {
    g.fillStyle = '#5a2a1c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const k = rnd(-14, 14), pale = R() < 0.16; g.fillStyle = pale ? `rgb(${226 + k},${150 + k},${112 + k})` : `rgb(${198 + k},${92 + k * 0.6},${50 + k * 0.5})`; g.fillRect(i * 8 + 1, 0, 6, h); g.fillStyle = 'rgba(255,220,190,.18)'; g.fillRect(i * 8 + 1, 0, 1.5, h); }
    g.fillStyle = 'rgba(70,30,16,.55)'; for (const y of [40, 86]) g.fillRect(0, y, w, 3);
  });
  // --- white weatherboards (tinted per wall)
  cell('boards', 128, 0, 128, 128, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(60,50,40,.34)'; g.fillRect(0, y + 13, w, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y, w, 2); } grime(w, h, 0.06, 14); });
  // --- timber-slat fence: orange-red and grey slats with gaps (alpha)
  cell('slatFence', 256, 0, 128, 128, (w, h) => { for (let i = 0; i < 8; i++) { const k = rnd(-12, 12); g.fillStyle = i % 2 ? `rgb(${198 + k},${190 + k},${180 + k})` : `rgb(${206 + k},${84 + k * 0.5},${44 + k * 0.4})`; g.fillRect(i * 16 + 2, 4, 12, h - 6); } g.fillStyle = '#8a8c8e'; g.fillRect(0, 22, w, 5); g.fillRect(0, h - 26, w, 5); }, null);
  // --- red / white slat fence with stainless hoops (alpha)
  cell('slatRW', 384, 0, 128, 128, (w, h) => {
    g.strokeStyle = '#b4b8bc'; g.lineWidth = 2.5; for (let i = 0; i < 2; i++) { g.beginPath(); g.ellipse(32 + i * 64, 36, 30, 20, 0, Math.PI, 0); g.stroke(); } g.fillStyle = '#c8ccd0'; g.fillRect(0, 34, w, 5);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ece8e0' : '#b23a30'; g.fillRect(i * 16 + 2, 40, 12, h - 40); }
    g.fillStyle = '#c8ccd0'; g.fillRect(0, h - 22, w, 4);
  }, null);
  // --- dark steel bar gate (alpha)
  cell('bars', 512, 0, 128, 128, (w, h) => { g.fillStyle = '#4a4e56'; for (let i = 0; i < 11; i++) g.fillRect(i * 12 + 3, 0, 4, h); g.fillRect(0, 0, w, 7); g.fillRect(0, h - 8, w, 8); g.fillRect(0, 58, w, 5); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); }, null);
  // --- maroon-framed wire mesh panel (alpha)
  cell('mesh', 640, 0, 128, 128, (w, h) => { g.strokeStyle = 'rgba(150,150,150,1)'; g.lineWidth = 1.6; for (let i = -16; i < 32; i++) { g.beginPath(); g.moveTo(i * 9, 0); g.lineTo(i * 9 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * 9 + h, 0); g.lineTo(i * 9, h); g.stroke(); } g.strokeStyle = '#8a2a2a'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); g.lineWidth = 6; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }, null);
  // --- blue patterned floor tiles
  cell('floorBlue', 768, 0, 128, 128, (w, h) => { g.fillStyle = '#3c5fb0'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 32, y = j * 32; g.fillStyle = '#c9d6ee'; g.beginPath(); g.moveTo(x + 16, y + 4); g.lineTo(x + 28, y + 16); g.lineTo(x + 16, y + 28); g.lineTo(x + 4, y + 16); g.closePath(); g.fill(); g.fillStyle = '#2a4a96'; g.beginPath(); g.arc(x + 16, y + 16, 5, 0, 7); g.fill(); g.strokeStyle = 'rgba(20,30,70,.5)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 31, 31); } });
  // --- terracotta pavers
  cell('redTile', 896, 0, 128, 128, (w, h) => { g.fillStyle = '#8a4a34'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = rnd(-14, 14); g.fillStyle = `rgb(${196 + k},${98 + k * 0.6},${62 + k * 0.5})`; g.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29); } grime(w, h, 0.08, 16); });

  // --- signs and banners
  cell('hotelSign', 0, 128, 384, 96, (w, h) => { g.fillStyle = '#14160f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8e4d8'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); text('สวนหอมวิลล์', w / 2, 50, 62, '#e8c86a', { wt: 700, font: `"Charmonman","Sriracha",${TH}`, stroke: '#7a5a1a', lw: 2, max: 350 }); });
  cell('shopBanner', 384, 128, 384, 96, (w, h) => {
    g.fillStyle = '#ee6a3c'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,170,110,.35)'); gr.addColorStop(1, 'rgba(200,60,30,.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6f4ee'; g.beginPath(); g.moveTo(40, 22); g.lineTo(92, 22); g.lineTo(92, 56); g.quadraticCurveTo(66, 84, 66, 84); g.quadraticCurveTo(40, 70, 40, 56); g.closePath(); g.fill();
    g.strokeStyle = '#3a5ac8'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(52, 46); g.lineTo(64, 60); g.lineTo(86, 30); g.stroke();
    text('ร้าน', 138, 34, 26, '#fff', { wt: 700 }); text('โชคชัย', 250, 52, 62, '#fff', { max: 230 });
  });
  cell('laundrySign', 768, 128, 256, 128, (w, h) => { g.fillStyle = '#2458c0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); text('เครื่องซักผ้า', w / 2, 40, 44, '#e8262a', { stroke: '#fff', lw: 7, max: 230 }); text('หยอดเหรียญ', w / 2, 90, 44, '#e8262a', { stroke: '#fff', lw: 7, max: 230 }); });
  cell('blackBanner', 0, 256, 384, 96, (w, h) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a4a2a'; g.beginPath(); g.ellipse(64, 34, 44, 24, 0, 0, 7); g.fill(); g.strokeStyle = '#e8e0d0'; g.lineWidth = 2; g.stroke(); text('กาแฟสด', 64, 35, 20, '#f4ecd8', { wt: 700 }); text('หอม เข้ม...', 230, 62, 50, '#f4f4f0', { wt: 500, max: 250 }); grime(w, h, 0.1, 16); });
  cell('promo', 384, 256, 256, 96, (w, h) => { g.fillStyle = '#f2c830'; g.fillRect(0, 0, w, 34); g.fillStyle = '#3a9a3e'; g.fillRect(0, 34, w, 36); g.fillStyle = '#d8322c'; g.fillRect(0, 70, w, 26); text('เติมเงิน · จ่ายบิล', w / 2, 18, 24, '#c8262a', { max: 240 }); text('ทุกเครือข่าย', 90, 53, 24, '#fff'); for (let i = 0; i < 3; i++) { g.fillStyle = ['#f4f4f4', '#2a2a2a', '#f4f4f4'][i]; rr(170 + i * 28, 38, 22, 30, 3); g.fill(); } text('บริการถึงที่', w / 2, 84, 18, '#fff', { wt: 600 }); });
  cell('hotelRed', 640, 256, 256, 128, (w, h) => { g.fillStyle = '#c4452e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4ece0'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); text('โรงแรมสวนหอมวิลล์', w / 2, 28, 28, '#fff', { max: 236 }); text('บริการห้องพัก 24 ชม.', w / 2, 60, 24, '#fff', { wt: 700, max: 236 }); text('แอร์ ทีวี ตู้เย็น น้ำอุ่น', w / 2, 88, 18, '#ffe9c8', { wt: 600, max: 236 }); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(150, 108); g.lineTo(200, 108); g.lineTo(200, 102); g.lineTo(216, 112); g.lineTo(200, 122); g.lineTo(200, 116); g.lineTo(150, 116); g.fill(); grime(w, h, 0.1, 14); });
  cell('yellowSign', 896, 256, 128, 192, (w, h) => { g.fillStyle = '#f0b828'; g.fillRect(0, 0, w, h); text('ห้องพัก', w / 2, 30, 34, '#c8262a', { max: 116 }); text('24 ชม.', w / 2, 68, 30, '#c8262a', { max: 116 }); g.fillStyle = '#c8262a'; g.beginPath(); g.moveTo(100, 96); g.lineTo(50, 96); g.lineTo(50, 88); g.lineTo(26, 102); g.lineTo(50, 116); g.lineTo(50, 108); g.lineTo(100, 108); g.fill(); for (let i = 0; i < 4; i++) text(['แอร์ · น้ำอุ่น', 'ทีวี · ตู้เย็น', 'ที่จอดรถ', 'รายวัน · รายเดือน'][i], w / 2, 134 + i * 15, 12, '#5a3a10', { wt: 600, max: 116 }); grime(w, h, 0.1, 10); });
  // --- shop interior: shelves of goods (also the lit twin at night)
  cell('shelves', 0, 384, 256, 128, (w, h) => {
    g.fillStyle = '#2c2620'; g.fillRect(0, 0, w, h); const cs = ['#d8322c', '#f2c21b', '#2a8a4a', '#2a66b0', '#f4f4f0', '#e87a2a', '#7a3a9a', '#e85a8a', '#3ab0b0'];
    for (let j = 0; j < 4; j++) { g.fillStyle = '#6a5a48'; g.fillRect(0, 28 + j * 30, w, 4); for (let x = 3; x < w - 6;) { const ww = rnd(7, 15), hh = rnd(14, 24); g.fillStyle = cs[(R() * cs.length) | 0]; g.fillRect(x, 28 + j * 30 - hh, ww, hh); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 1, 28 + j * 30 - hh + 2, ww - 2, 3); x += ww + rnd(1, 4); } }
    g.fillStyle = 'rgba(255,200,120,.1)'; g.fillRect(0, 0, w, h);
  });
  cell('noticeBlue', 256, 384, 192, 128, (w, h) => { g.fillStyle = '#1c3f9a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); text('ที่ทำการ', w / 2, 18, 15, '#fff', { wt: 700 }); ['ศูนย์สาธารณสุขมูลฐานชุมชน', 'กองทุนหมู่บ้าน', 'ผู้สูงอายุ', 'ศูนย์ข้อมูลข่าวสารท้องถิ่น', 'ศูนย์ไกล่เกลี่ย'].forEach((t, i) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 40 + i * 17, 2.5, 0, 7); g.fill(); text(t, 24, 40 + i * 17, 13, '#fff', { al: 'left', wt: 600, max: 160 }); }); });
  cell('maroonBoard', 448, 384, 256, 48, (w, h) => { g.fillStyle = '#4a2440'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8c8a0'; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6); text('ที่อ่านหนังสือพิมพ์ประจำหมู่บ้าน', w / 2, 25, 19, '#f0e6c8', { wt: 700, max: 240 }); });
  cell('villSign', 448, 432, 128, 48, (w, h) => { g.fillStyle = '#2a2a7a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); text('อาคารร้านค้าชุมชน', w / 2, 16, 14, '#fff', { wt: 700, max: 118 }); text('บ้านสวนหอม หมู่ 3', w / 2, 34, 13, '#fff', { wt: 600, max: 118 }); });
  cell('soi', 576, 432, 128, 48, (w, h) => { g.fillStyle = '#2444b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); text('ซอยสวนหอม', w / 2, 25, 22, '#fff', { max: 114 }); });
  cell('arrowSign', 704, 384, 160, 96, (w, h) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8262a'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); text('อ๊อดคอนโดมิเนียม', w / 2, 30, 20, '#c8262a', { max: 146 }); g.fillStyle = '#c8262a'; g.beginPath(); g.moveTo(130, 56); g.lineTo(66, 56); g.lineTo(66, 46); g.lineTo(30, 64); g.lineTo(66, 82); g.lineTo(66, 72); g.lineTo(130, 72); g.fill(); });
  // --- rainbow corrugated awning, scalloped green canvas valance (alpha)
  cell('rainbow', 0, 512, 256, 64, (w, h) => { const cs = ['#c8402a', '#e87a2a', '#2a5ab8', '#2a66c0', '#2f9a8a', '#e8c030', '#c8402a', '#e8a030']; cs.forEach((c2, i) => { g.fillStyle = c2; g.fillRect(i * 32, 0, 32, h); }); for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 3, 0, 1.5, h); } });
  cell('valance', 0, 576, 256, 64, (w, h) => { g.fillStyle = '#3f9a6a'; g.fillRect(0, 0, w, 30); for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 32, 30, 16, 0, Math.PI); g.fill(); } g.strokeStyle = '#f0efe6'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 32, 30, 14.5, 0, Math.PI); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 0, w, 5); }, null);
  // --- coin top-loader front
  cell('washer', 256, 512, 96, 128, (w, h) => { g.fillStyle = '#dcdcd8'; g.fillRect(0, 0, w, h); g.fillStyle = '#9a9c9e'; g.fillRect(0, 0, w, 26); g.fillStyle = '#4a4c50'; g.fillRect(10, 6, 50, 14); g.fillStyle = '#f2d22a'; g.fillRect(58, 34, 30, 26); text('30', 73, 48, 20, '#c8262a'); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h - 14, w, 14); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); });
  cell('poster', 352, 512, 128, 128, (w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(8, 6, 50, 116); g.fillRect(70, 6, 50, 116); for (const x of [8, 70]) { g.fillStyle = '#2a66b0'; g.fillRect(x, 6, 50, 16); g.fillStyle = '#222'; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (R() < 0.5) g.fillRect(x + 8 + i * 5, 34 + j * 5, 5, 5); g.fillStyle = '#888'; for (let j = 0; j < 4; j++) g.fillRect(x + 6, 80 + j * 9, 38, 3); } }, null);
  cell('balus', 480, 512, 128, 96, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); g.fillStyle = '#1f2a6a'; for (let i = 0; i < 8; i++) { const x = 8 + i * 16; g.beginPath(); g.ellipse(x, 48, 5, 30, 0, 0, 7); g.fill(); g.fillRect(x - 2, 12, 4, 72); } }, null);
  cell('redBanner', 608, 512, 256, 96, (w, h) => { g.fillStyle = '#a82a30'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a1a22'; g.fillRect(0, 0, w, 8); text('ร้านอาหาร', 96, 30, 24, '#fff', { max: 170 }); text('ยอดคนเซ็น', 96, 66, 34, '#fff', { max: 176 }); text('8', 218, 50, 78, '#f4ece0', { font: 'Georgia,serif', wt: 700 }); grime(w, h, 0.1, 14); });
  cell('promo2', 864, 512, 160, 128, (w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8322c'; g.fillRect(0, 0, w, 40); text('3 แถม 1', w / 2, 21, 30, '#fff'); for (let i = 0; i < 3; i++) { g.fillStyle = ['#c8262a', '#7a3a9a', '#e87a2a'][i]; rr(24 + i * 26, 56, 18, 52, 6); g.fill(); g.fillStyle = '#f4f4f4'; g.fillRect(27 + i * 26, 76, 12, 14); } text('วันนี้', 124, 80, 22, '#c8262a'); });
  // --- hanging goods rack (alpha), vent-block band, red shutters, louvre
  cell('goods', 0, 640, 256, 128, (w, h) => { const cs = ['#d8322c', '#f2c21b', '#2a8a4a', '#2a66b0', '#f4f4f0', '#e87a2a', '#e85a8a', '#3ab0b0']; g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, w, 5); for (let x = 4; x < w - 10;) { const ww = rnd(12, 20), n = 2 + (R() * 4 | 0); g.fillStyle = '#b8b8b8'; g.fillRect(x + ww / 2, 5, 1.5, 12); for (let j = 0; j < n; j++) { g.fillStyle = cs[(R() * cs.length) | 0]; rr(x, 14 + j * 22, ww, 20, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, 17 + j * 22, ww - 4, 4); } x += ww + rnd(3, 8); } }, null);
  cell('ventBand', 256, 640, 128, 64, (w, h) => { g.fillStyle = '#e6e0d2'; g.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = i * 32, y = j * 32; g.fillStyle = '#3a3830'; for (const [dx, dy] of [[5, 5], [18, 5], [5, 18], [18, 18]]) g.fillRect(x + dx, y + dy, 9, 9); g.strokeStyle = 'rgba(120,115,100,.5)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 31, 31); } grime(w, h, 0.12, 12); });
  cell('shutterRed', 384, 640, 96, 128, (w, h) => { g.fillStyle = '#8a2e22'; g.fillRect(0, 0, w, h); for (const x of [5, 50]) { g.fillStyle = '#b8402c'; g.fillRect(x, 5, 41, h - 10); g.strokeStyle = 'rgba(60,16,10,.6)'; g.lineWidth = 2; g.strokeRect(x + 5, 12, 31, 46); g.strokeRect(x + 5, 66, 31, 50); } grime(w, h, 0.1, 10); });
  cell('louvre', 480, 640, 96, 64, (w, h) => { g.fillStyle = '#d8e8e0'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 4; y += 7) { g.fillStyle = '#3a4a44'; g.fillRect(6, y, w - 12, 3); } });
  cell('parkLine', 576, 640, 32, 64, (w, h) => { g.fillStyle = '#f0ede4'; g.fillRect(0, 0, w, h); });

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const EM = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 }); EM.name = 'segE'; EM.userData.cast = false;
  const EL = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffe2b8, emissiveIntensity: 0, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, alphaTest: 0.5 }); EL.name = 'segElit'; EL.userData.cast = false;
  W.ctx.night.mat(EL, 0.75, 0);
  return { EM, EL, U };
}
