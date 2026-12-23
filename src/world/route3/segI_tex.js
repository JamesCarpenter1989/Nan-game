// Segment I canvas atlas: Phakong Rd shop facades, banners and signs (one 1024 texture, two materials).
import * as THREE from 'three';
import { TH } from '../tex.js';

export function makeTex(W) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const U = {}, R = W.R, rnd = (a, b) => a + (b - a) * R();
  g.fillStyle = '#888'; g.fillRect(0, 0, S, S);
  const cell = (n, x, y, w, h, fn) => { U[n] = [(x + 1.5) / S, 1 - (y + h - 1.5) / S, (x + w - 1.5) / S, 1 - (y + 1.5) / S]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  const grime = (w, h, a = 0.1, n = 30) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(40,34,24,${rnd(0.02, a)})`; g.fillRect(R() * w, 0, rnd(2, 7), rnd(h * 0.2, h)); } };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const text = (t, x, y, px, col, o = {}) => { g.font = `${o.wt || 800} ${px}px ${o.font || TH}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.lw || 4; g.strokeText(t, x, y, o.max); } g.fillStyle = col; g.fillText(t, x, y, o.max); };
  const glassGrad = (x, y, w, h, a = '#7d939c', b = '#33434b') => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(x, y, w, h); };

  /* ---------- facades ---------- */
  // old shophouse storey behind a green steel cage (SW corner block)
  cell('cage', 0, 0, 256, 128, (w, h) => {
    g.fillStyle = '#d6c89c'; g.fillRect(0, 0, w, h); grime(w, h, 0.16, 40);
    for (let i = 0; i < 3; i++) { glassGrad(14 + i * 84, 30, 60, 62, '#8a9a94', '#4a5650'); g.fillStyle = '#c8bb92'; g.fillRect(14 + i * 84 + 28, 30, 4, 62); g.fillRect(14 + i * 84, 58, 60, 3); }
    g.fillStyle = 'rgba(236,240,232,.55)'; g.fillRect(96, 22, 70, 36); g.fillRect(10, 70, 52, 30);
    g.strokeStyle = '#4f8a52'; g.lineWidth = 2; for (let x = 4; x < w; x += 9) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, h - 6); g.stroke(); }
    g.lineWidth = 3; for (const y of [8, 46, 84, h - 6]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#8f8a78'; g.fillRect(0, h - 5, w, 5); g.fillStyle = '#b9ae8a'; g.fillRect(0, 0, w, 6);
  });
  // weathered concrete storey with a band of brown-framed windows and a caged balcony (SE corner block)
  cell('oldWin', 256, 0, 256, 128, (w, h) => {
    g.fillStyle = '#cfc5a8'; g.fillRect(0, 0, w, h); grime(w, h, 0.2, 60);
    g.fillStyle = '#3f3a33'; g.fillRect(0, 0, w, 9);
    for (let i = 0; i < 4; i++) { const x = 10 + i * 62; g.fillStyle = '#8a5a3c'; g.fillRect(x, 24, 50, 52); glassGrad(x + 3, 27, 44, 46, '#a8b4b0', '#5d6a66'); g.fillStyle = '#8a5a3c'; g.fillRect(x + 16, 24, 3, 52); g.fillRect(x + 32, 24, 3, 52); }
    g.fillStyle = '#b9ad8e'; g.fillRect(0, 86, w, 42); grime(w, h, 0.14, 30);
    g.strokeStyle = 'rgba(84,78,66,.8)'; g.lineWidth = 1.5; for (let x = 3; x < w; x += 8) { g.beginPath(); g.moveTo(x, 88); g.lineTo(x, 124); g.stroke(); }
    g.fillStyle = '#7d7666'; g.fillRect(0, 84, w, 4); g.fillRect(0, 122, w, 6);
  });
  // blue / white striped storey (optician's corner block)
  cell('stripe', 512, 0, 256, 128, (w, h) => {
    g.fillStyle = '#f2f1ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3f7fd0'; for (let x = 6; x < w; x += 22) g.fillRect(x, 0, 10, h);
    for (let i = 0; i < 3; i++) { const x = 20 + i * 84; g.fillStyle = '#f4f3ee'; g.fillRect(x - 4, 26, 62, 60); glassGrad(x, 30, 54, 52, '#5f8fc8', '#2c4f84'); g.fillStyle = '#f4f3ee'; g.fillRect(x + 25, 30, 4, 52); g.fillRect(x, 54, 54, 3); }
    g.fillStyle = '#ece9de'; g.fillRect(0, 100, w, 28); g.fillStyle = '#3f7fd0'; g.fillRect(0, 100, w, 5); g.fillRect(0, 121, w, 7); grime(w, h, 0.07, 16);
  });
  // faded pink and grey banded sheet fascia (hardware store)
  cell('pinkBand', 768, 0, 256, 128, (w, h) => {
    const cols = ['#b9b5ae', '#e3b6a6', '#c9c5be', '#dba392', '#e6c4b6', '#b4b0aa'];
    for (let j = 0; j < 6; j++) { g.fillStyle = cols[j]; g.fillRect(0, j * 22, w, 22); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, j * 22 + 19, w, 3); }
    for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, 0, 2, h); } grime(w, h, 0.16, 46);
  });
  // cream roller shutter with a row of vent slots
  cell('roller', 0, 128, 128, 128, (w, h) => {
    g.fillStyle = '#dcd3bf'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 5) { g.fillStyle = 'rgba(70,62,48,.22)'; g.fillRect(0, y + 3, w, 1.6); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, y, w, 1.2); }
    g.fillStyle = '#5a5246'; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) g.fillRect(9 + i * 13, 10 + j * 6, 8, 2.6);
    g.fillStyle = '#b8ae98'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); grime(w, h, 0.1, 12);
  });
  // rails of bright printed shirts in front of a dim shop
  cell('clothes', 128, 128, 256, 128, (w, h) => {
    g.fillStyle = '#2a2620'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9bcc0'; g.fillRect(0, 12, w, 3);
    const cs = ['#e8503a', '#f0a82a', '#2fa0a8', '#e86a9a', '#3a78c8', '#f2e2b0', '#58a84a', '#d83a5a', '#f08030', '#7a4ab0'];
    for (let i = 0; i < 16; i++) { const x = 4 + i * 16, cc = cs[(i * 7 + 3) % cs.length]; g.fillStyle = cc; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 14, 18); g.lineTo(x + 17, 34); g.lineTo(x + 13, 36); g.lineTo(x + 13, 84); g.lineTo(x + 1, 84); g.lineTo(x + 1, 36); g.lineTo(x - 3, 34); g.closePath(); g.fill(); for (let k = 0; k < 7; k++) { g.fillStyle = cs[(i + k * 3) % cs.length]; g.fillRect(x + 2 + R() * 9, 24 + R() * 54, 3, 3); } }
    g.fillStyle = '#8f8a80'; g.fillRect(0, 100, w, 28); g.fillStyle = '#6f6a62'; g.fillRect(0, 100, w, 3);
  });
  // stacked feed sacks in an open shop
  cell('sacks', 384, 128, 128, 128, (w, h) => {
    g.fillStyle = '#2b2722'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4238'; g.fillRect(0, 0, w, 26);
    const cs = ['#e9e6dc', '#d8d2c0', '#e8d9b0', '#c9d8c0', '#e0b8a8'];
    for (const [x0, n] of [[6, 9], [50, 11], [92, 7]]) for (let j = 0; j < n; j++) { g.fillStyle = cs[(j + x0) % cs.length]; rr(x0 + (j % 2) * 2, 112 - j * 9, 34, 8, 3); g.fill(); g.fillStyle = 'rgba(200,60,50,.55)'; g.fillRect(x0 + 10, 114 - j * 9, 12, 3); }
    g.fillStyle = '#9a8f7c'; g.fillRect(0, 120, w, 8);
  });
  // white-framed boutique window with two dresses on display
  cell('glassShop', 512, 128, 256, 128, (w, h) => {
    glassGrad(0, 0, w, h, '#d7dcd6', '#aab3ae');
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(30, 0); g.lineTo(90, 0); g.lineTo(40, h); g.lineTo(-10, h); g.fill();
    for (const x of [70, 186]) { g.fillStyle = '#e9d9cc'; g.beginPath(); g.arc(x, 30, 7, 0, 6.3); g.fill(); g.fillStyle = '#f6f4ee'; g.beginPath(); g.moveTo(x - 9, 40); g.lineTo(x + 9, 40); g.lineTo(x + 20, 112); g.lineTo(x - 20, 112); g.closePath(); g.fill(); g.fillStyle = 'rgba(190,180,170,.5)'; g.fillRect(x - 1, 46, 2, 62); }
    g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 9, w, 9); for (const x of [0, 124, w - 7]) g.fillRect(x, 0, 7, h); g.fillStyle = 'rgba(60,70,70,.5)'; g.font = `600 9px ${TH}`; g.textAlign = 'center'; g.fillText('ร้านชุดแต่งงาน', 64, 20); g.fillText('ชุดราตรี', 190, 20);
  });
  // hardware shop interior: shelves, coils, blue drums
  cell('goods', 768, 128, 256, 128, (w, h) => {
    g.fillStyle = '#1f1c19'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) { g.fillStyle = '#5a4a38'; g.fillRect(0, 22 + j * 22, w, 3); for (let i = 0; i < 22; i++) { g.fillStyle = `hsl(${(i * 47 + j * 80) % 360},${30 + (i * 13) % 40}%,${34 + (i * 7) % 26}%)`; g.fillRect(4 + i * 11.5, 8 + j * 22 + (i % 3) * 2, 9, 14 - (i % 3) * 2); } }
    for (const x of [18, 44, 200]) { g.fillStyle = '#2a62c8'; rr(x, 92, 22, 34, 4); g.fill(); g.fillStyle = '#1f4a9a'; g.fillRect(x, 102, 22, 3); g.fillRect(x, 114, 22, 3); }
    g.strokeStyle = '#0c0c0c'; g.lineWidth = 5; for (const x of [96, 140]) { g.beginPath(); g.ellipse(x, 110, 20, 13, 0, 0, 6.3); g.stroke(); }
    g.fillStyle = '#c8452e'; g.fillRect(226, 96, 8, 30); g.fillRect(238, 100, 8, 26);
  });

  /* ---------- signs and banners ---------- */
  cell('vesp', 0, 256, 384, 96, (w, h) => { g.fillStyle = '#dfe6d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9d2c0'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 8, w, 8); text('Vespresso', 112, 46, 46, '#2f5b4c', { max: 204, font: '"Brush Script MT","Segoe Script","Snell Roundhand",cursive', wt: 600 }); text('CAFE NAN', 300, 34, 23, '#2f5b4c', { font: 'Georgia,serif', wt: 700 }); text('กาแฟ · เวสป้าคลาสสิก', 296, 66, 17, '#4d7566', { wt: 600, max: 160 }); });
  cell('feed', 384, 256, 384, 96, (w, h) => { g.fillStyle = '#6fbf2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8262a'; g.fillRect(300, 0, 84, h); text('หจก.ธนพัฒน์', 150, 28, 38, '#fff8d8', { stroke: '#2f6a12', lw: 3 }); text('อาหารสัตว์', 150, 68, 36, '#fff8d8', { stroke: '#2f6a12', lw: 3 }); text('ณ น่าน', 342, 48, 26, '#fff', { max: 76 }); });
  cell('clinic', 768, 256, 256, 96, (w, h) => { g.fillStyle = '#f6f5ef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f3f8a'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); text('คลินิกสูติ-นรีเวช', w / 2, 34, 31, '#1f3f8a', { max: 236 }); text('เปิด 17.00 - 20.00 น.', w / 2, 70, 18, '#3a5a9a', { wt: 600 }); });
  cell('insure', 0, 352, 512, 96, (w, h) => {
    g.fillStyle = '#d81e78'; g.fillRect(0, 0, w, h);
    for (const [x, y, s, cc, a] of [[14, 20, 30, '#f2c12a', 0.2], [40, 34, 34, '#3a7ad8', -0.2], [64, 14, 26, '#e84a8a', 0.3], [22, 48, 26, '#8ad03a', 0.1], [80, 44, 28, '#f08a2a', -0.3]]) { g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(a); g.fillStyle = cc; rr(-s / 2, -s / 2, s, s, 7); g.fill(); g.restore(); }
    text('ประกันชีวิต', 250, 40, 46, '#ffffff', { max: 250 }); text('LIFE ASSURANCE · NAN', 250, 76, 15, '#ffd8ea', { font: 'Arial,sans-serif', wt: 700 }); text('สาขา น่าน', 446, 44, 22, '#ffe6f2', { wt: 600 });
  });
  cell('pharm', 512, 352, 256, 96, (w, h) => { g.fillStyle = '#1f78c8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 7) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y + 5, w, 2); } text('เภสัชกรปริญดา', w / 2, 40, 36, '#f4f8ff', { max: 240 }); text('ขายยา · ร้านยา', w / 2, 76, 17, '#d2e6ff', { wt: 600 }); });
  cell('tele', 768, 352, 256, 96, (w, h) => { g.fillStyle = '#eab020'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a4a10'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); text('คลินิกเทเลคอม', w / 2, 36, 37, '#3a2408', { max: 240 }); text('ตัวแทนจำหน่ายโทรศัพท์มือถือ', w / 2, 72, 15, '#7a2a10', { wt: 700, max: 240 }); });
  cell('optic', 0, 448, 256, 96, (w, h) => { g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7fd8'; rr(8, 14, 68, 68, 10); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(30, 50, 12, 0, 6.3); g.stroke(); g.beginPath(); g.arc(56, 50, 12, 0, 6.3); g.stroke(); text('ร้านแว่นเจริญ', 166, 48, 32, '#1d2a3a', { max: 168 }); });
  cell('tool', 256, 448, 256, 96, (w, h) => { g.fillStyle = '#d42a26'; g.fillRect(0, 0, w, h); text('เครื่องมือช่าง', w / 2, 38, 40, '#fff', { max: 240 }); text('ฮาร์ดแวร์ · อะไหล่', w / 2, 74, 17, '#ffd8d0', { wt: 600 }); });
  cell('banners', 512, 448, 512, 96, (w, h) => {
    const B = [['#2a9a4a', 'ต้นตำรับ ทุกวัน', '#fff'], ['#e9e6dc', 'ลด 10 บาท', '#d8262a'], ['#1f5fb0', 'กาแฟสด', '#fff'], ['#14683a', 'เส้นใหญ่ พิเศษ', '#f2e24a'], ['#f2a020', 'ลูกชิ้น ส้มตำ ไก่ย่าง', '#5a1a08']];
    B.forEach(([bg, t, fg], i) => { const x = i * 102.4; g.fillStyle = bg; g.fillRect(x, 0, 102.4, h); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x + 24, 60, 17, 0, 6.3); g.fill(); g.fillStyle = 'rgba(240,150,60,.8)'; g.beginPath(); g.arc(x + 24, 60, 11, 0, 6.3); g.fill(); text(t, x + 51, 24, 17, fg, { max: 94 }); text('โทร. 054', x + 66, 66, 11, fg, { wt: 600 }); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 100, 0, 2.4, h); });
  });
  cell('billRed', 0, 544, 384, 256, (w, h) => { g.fillStyle = '#b8402e'; g.fillRect(0, 0, w, h); grime(w, h, 0.1, 30); text('โฆษณาติดต่อ', w / 2, 96, 70, '#f6ede2', { max: 350 }); text('ป้ายว่าง · ให้เช่า', w / 2, 180, 44, '#f6ede2', { wt: 600, max: 330 }); });
  cell('billBlue', 384, 544, 256, 256, (w, h) => { g.fillStyle = '#2f55b8'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, 0, 2, h); } g.strokeStyle = 'rgba(20,30,90,.5)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } grime(w, h, 0.08, 20); });
  cell('billElec', 640, 544, 384, 128, (w, h) => { g.fillStyle = '#f3f5f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#3aa84a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(210, 0); g.lineTo(150, 62); g.lineTo(0, 62); g.fill(); g.fillStyle = '#e6eee2'; g.fillRect(0, 62, w, 4); text('เอกการไฟฟ้า', 286, 34, 38, '#2a8a3a', { max: 180 }); text('หลอดไฟ · โคมไฟ', 84, 32, 22, '#fff', { wt: 700, max: 140 }); text('LAMP & LIGHT', 190, 98, 44, '#e2382e', { font: 'Arial Black,Arial,sans-serif', wt: 900, max: 360 }); });
  cell('chick', 640, 672, 384, 64, (w, h) => { g.fillStyle = '#1f8a4a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { const x = 64 + i * 128; g.fillStyle = '#f2f0e6'; g.beginPath(); g.ellipse(x, 40, 30, 15, 0, 0, 6.3); g.fill(); g.fillStyle = '#e8b060'; g.beginPath(); g.ellipse(x, 38, 21, 9, 0, 0, 6.3); g.fill(); } text('ข้าวมันไก่', 64, 14, 19, '#fff7c8'); text('ข้าวหมูแดง', 192, 14, 19, '#fff7c8'); text('ก๋วยเตี๋ยว', 320, 14, 19, '#fff7c8'); });
  cell('hard', 640, 736, 384, 64, (w, h) => { g.fillStyle = '#28964a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { const x = i * 128; g.fillStyle = '#f2d21a'; rr(x + 34, 8, 86, 32, 6); g.fill(); text('ท้าฝน', x + 77, 25, 25, '#1d5a2a'); text('กระเบื้องหลังคา', x + 72, 52, 13, '#eaf8e6', { wt: 600 }); g.fillStyle = '#3a6ab8'; g.fillRect(x + 6, 10, 22, 44); g.fillStyle = '#e8c8a8'; g.beginPath(); g.arc(x + 17, 18, 6, 0, 6.3); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 126, 0, 2, h); } });
  cell('zshop', 0, 800, 256, 96, (w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(90,100,105,.22)'; g.fillRect(0, y + 6, w, 2); } });
  cell('zname', 256, 800, 256, 96, (w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(90,100,105,.16)'; g.fillRect(0, y + 6, w, 2); } text('SUKKHAPHAP', w / 2, 40, 36, '#1f8a4a', { font: 'Georgia,serif', wt: 700, max: 236 }); text('ร้านสุขภาพ · อาหารเสริม', w / 2, 76, 15, '#3a8a5a', { wt: 600 }); });
  cell('gold', 512, 800, 256, 96, (w, h) => { g.fillStyle = '#d8a79c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(120,70,60,.12)'; g.fillRect(x, 0, 1.5, h); } text('ห้างทอง ทองสุข', w / 2, 46, 34, '#8a6a1c', { stroke: '#f6e6a8', lw: 2, max: 236 }); });
  cell('moto', 768, 800, 128, 96, (w, h) => { g.fillStyle = '#16181c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.strokeStyle = `hsl(${R() * 360},80%,60%)`; g.lineWidth = rnd(2, 5); g.beginPath(); g.moveTo(R() * w, R() * h); g.lineTo(R() * w, R() * h); g.stroke(); } text('GP', 42, 48, 40, '#fff', { font: 'Arial Black,Arial,sans-serif', wt: 900, stroke: '#d8262a', lw: 4 }); text('อะไหล่', 98, 70, 16, '#f2e24a'); });
  cell('bank', 896, 800, 128, 96, (w, h) => { g.fillStyle = '#1f8a46'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f2e6'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); text('ธนาคาร', w / 2, 34, 30, '#fff', { max: 112 }); text('สาขาน่าน', w / 2, 68, 17, '#e6f6d8', { wt: 600, max: 112 }); });
  cell('info', 0, 896, 128, 128, (w, h) => { g.fillStyle = '#2b2a27'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); text('กำแพงเมืองน่าน', w / 2, 28, 15, '#d8d2c0', { wt: 700 }); g.fillStyle = 'rgba(216,210,192,.55)'; for (let j = 0; j < 9; j++) g.fillRect(14, 46 + j * 8, 100 - (j % 3) * 14, 2); });
  cell('rdSign', 128, 896, 128, 64, (w, h) => { g.fillStyle = '#1f8a52'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); text('วัดภูมินทร์', w / 2, 22, 17, '#fff', { wt: 700 }); text('ศาลากลาง ↑', w / 2, 46, 15, '#fff', { wt: 700 }); });
  cell('nt', 128, 960, 128, 64, (w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#55585c'; g.fillRect(0, 44, w, 20); text('โทรคมนาคม', w / 2, 23, 21, '#3a3c40', { max: 118 }); });
  cell('billAd', 256, 896, 256, 128, (w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f6eef2'); gr.addColorStop(1, '#f2d6e4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b8c8'; g.beginPath(); g.arc(196, 84, 54, 0, 6.3); g.fill(); g.fillStyle = '#f6e6dc'; g.beginPath(); g.arc(196, 62, 17, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(170, 128); g.lineTo(178, 84); g.lineTo(214, 84); g.lineTo(222, 128); g.fill(); text('คุ้มครองชีวิต', 82, 38, 25, '#c81e70', { max: 150 }); text('อุ่นใจทั้งครอบครัว', 82, 70, 16, '#8a4a6a', { wt: 600, max: 150 }); text('โทร 1xxx', 60, 104, 17, '#c81e70'); });
  // white corrugated mini-awning, scalloped green tarp, terracotta / cream paving, fruit trays, white balustrade
  cell('awnW', 512, 896, 128, 64, (w, h) => { g.fillStyle = '#ecebe4'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(90,90,84,.25)'; g.fillRect(x + 5, 0, 3, h); } g.fillStyle = 'rgba(120,90,50,.18)'; g.fillRect(0, h - 10, w, 10); });
  cell('tarp', 512, 960, 128, 64, (w, h) => { g.fillStyle = '#3f9a72'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(i * 15, 0, 2, h); } g.fillStyle = '#2f7a58'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(8 + i * 16, h - 2, 8, 0, 3.15); g.fill(); } });
  cell('tileFloor', 640, 896, 128, 128, (w, h) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? '#e9dcc4' : '#cf7a52'; g.fillRect(i * 16, j * 16, 16, 16); } g.strokeStyle = 'rgba(90,60,40,.35)'; g.lineWidth = 1; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } });
  cell('fruit', 768, 896, 128, 128, (w, h) => { g.fillStyle = '#2a2520'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4034'; g.fillRect(0, 0, w, 40); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = 3 + i * 25, y = 48 + j * 26; g.fillStyle = ['#c8452e', '#2f8a4a', '#8a5a34'][(i + j) % 3]; g.fillRect(x, y, 23, 22); for (let k = 0; k < 9; k++) { g.fillStyle = ['#f2a020', '#e8d03a', '#d83a2a', '#7ab03a', '#f06a3a'][(i * 2 + j) % 5]; g.beginPath(); g.arc(x + 4 + (k % 3) * 7.5, y + 4 + ((k / 3) | 0) * 6, 3.4, 0, 6.3); g.fill(); } } });
  cell('balus', 896, 896, 128, 128, (w, h) => {
    g.fillStyle = '#3a3630'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1ede2'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 14, w, 14);
    for (let i = 0; i < 6; i++) { const x = 11 + i * 21.3; g.beginPath(); g.moveTo(x - 3, 16); g.bezierCurveTo(x - 3, 50, x - 9, 60, x - 8, 84); g.bezierCurveTo(x - 7, 104, x - 4, 104, x - 4, 114); g.lineTo(x + 4, 114); g.bezierCurveTo(x + 4, 104, x + 7, 104, x + 8, 84); g.bezierCurveTo(x + 9, 60, x + 3, 50, x + 3, 16); g.closePath(); g.fill(); }
  });

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const IM = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); IM.name = 'segI'; IM.userData.cast = false;
  const IL = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffe6c4, emissiveIntensity: 0, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }); IL.name = 'segIlit'; IL.userData.cast = false;
  W.ctx.night.mat(IL, 0.7, 0);
  return { IM, IL, U };
}
