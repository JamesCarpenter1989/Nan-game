// Segment B canvas atlas: fences, Local Bean facade pieces, shop signs (one 1024 texture, two materials).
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

  // --- oval-hole concrete block wall (Local Bean street wall), 3 x 3 holes, weathered dark
  cell('ventOval', 0, 0, 128, 128, (w, h) => {
    g.fillStyle = '#716b60'; g.fillRect(0, 0, w, h); grime(w, h, 0.22, 40);
    g.fillStyle = '#5a554c'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 10, w, 10);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = 6 + i * 41, y = 18 + j * 33; rr(x, y, 34, 22, 11); g.fillStyle = '#14130f'; g.fill(); g.strokeStyle = 'rgba(190,182,165,.55)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(150,140,120,.25)'; g.fillRect(x + 6, y + 15, 22, 3); }
  });
  // --- square breeze-block panel (white; tinted per fence)
  cell('ventSq', 128, 0, 128, 128, (w, h) => {
    g.fillStyle = '#f1efe9'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 32, y = j * 32; g.fillStyle = '#3a3830'; for (const [dx, dy] of [[9, 5], [5, 17], [18, 17], [9, 22]]) { rr(x + dx, y + dy, 9, 6, 2.5); g.fill(); } g.strokeStyle = 'rgba(120,115,100,.5)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 31, 31); }
    grime(w, h, 0.1, 18);
  });
  // --- small sage-green glazed tiles
  cell('greenTile', 256, 0, 128, 128, (w, h) => {
    g.fillStyle = '#cdd6c8'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const k = rnd(-10, 10); g.fillStyle = `rgb(${96 + k},${128 + k},${108 + k})`; g.fillRect(i * w / 12 + 1.2, j * h / 12 + 1.2, w / 12 - 2.4, h / 12 - 2.4); }
  });
  // --- white turned balustrade (dark gaps)
  cell('balus', 384, 0, 128, 128, (w, h) => {
    g.fillStyle = '#2b2824'; g.fillRect(0, 0, w, h); g.fillStyle = '#ece8dc'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 14, w, 14);
    for (let i = 0; i < 6; i++) { const x = 11 + i * 21.3; g.beginPath(); g.moveTo(x - 3, 16); g.bezierCurveTo(x - 3, 50, x - 9, 60, x - 8, 84); g.bezierCurveTo(x - 7, 104, x - 4, 104, x - 4, 114); g.lineTo(x + 4, 114); g.bezierCurveTo(x + 4, 104, x + 7, 104, x + 8, 84); g.bezierCurveTo(x + 9, 60, x + 3, 50, x + 3, 16); g.closePath(); g.fill(); }
    grime(w, h, 0.12, 20);
  });
  // --- dark horizontal louvre cladding
  cell('louvre', 512, 0, 128, 128, (w, h) => { g.fillStyle = '#3b3d41'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = '#55585d'; g.fillRect(0, y, w, 2); g.fillStyle = '#26282b'; g.fillRect(0, y + 5, w, 3); } });
  // --- shophouse mezzanine vent-block window
  cell('shopVent', 640, 0, 128, 96, (w, h) => { g.fillStyle = '#e4d8bd'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9ad92'; g.fillRect(8, 10, w - 16, h - 20); for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { g.fillStyle = '#4a443a'; g.fillRect(12 + i * 12, 14 + j * 14, 8, 9); } grime(w, h, 0.14, 14); });
  // --- black steel-framed glazing grid
  cell('glassGrid', 768, 0, 256, 128, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5d7480'); gr.addColorStop(0.5, '#2c3a42'); gr.addColorStop(1, '#1c2428'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(90, 0); g.lineTo(30, h); g.lineTo(-10, h); g.fill(); g.beginPath(); g.moveTo(170, 0); g.lineTo(200, 0); g.lineTo(150, h); g.lineTo(130, h); g.fill();
    g.fillStyle = '#16171a'; for (let i = 0; i <= 6; i++) g.fillRect(i * (w - 6) / 6, 0, 6, h); for (let j = 0; j <= 3; j++) g.fillRect(0, j * (h - 6) / 3, w, 6);
  });
  // --- Local Bean: bay of three arched fanlights over three lattice casements
  cell('archWin', 0, 128, 256, 192, (w, h) => {
    g.fillStyle = '#f1efe8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * 80, ww = 68;
      g.fillStyle = '#51605c'; g.beginPath(); g.moveTo(x, 62); g.arc(x + ww / 2, 62, ww / 2, PI_, 0); g.closePath(); g.fill();
      g.strokeStyle = '#f1efe8'; g.lineWidth = 3; for (const a of [-0.5, 0.5]) { g.beginPath(); g.moveTo(x + ww / 2, 62); g.lineTo(x + ww / 2 + Math.sin(a) * 34, 62 - Math.cos(a) * 34); g.stroke(); }
      const gr = g.createLinearGradient(0, 78, 0, 176); gr.addColorStop(0, '#6c7d78'); gr.addColorStop(1, '#3d4a47'); g.fillStyle = gr; g.fillRect(x, 78, ww, 98);
      g.strokeStyle = 'rgba(240,238,230,.75)'; g.lineWidth = 1.6; for (let k = -6; k < 8; k++) { g.beginPath(); g.moveTo(x + k * 14, 78); g.lineTo(x + k * 14 + 98, 176); g.stroke(); g.beginPath(); g.moveTo(x + k * 14 + 98, 78); g.lineTo(x + k * 14, 176); g.stroke(); }
      g.strokeStyle = '#f7f5ee'; g.lineWidth = 6; g.strokeRect(x, 78, ww, 98);
    }
    g.fillStyle = '#f1efe8'; g.fillRect(0, 66, w, 10); g.fillRect(0, 178, w, 14); g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); g.fillRect(82, 60, 12, 132); g.fillRect(162, 60, 12, 132);
  });
  // --- Local Bean: upper band of four white casements in dark boards
  cell('upWin4', 256, 128, 256, 128, (w, h) => {
    g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const x = 8 + i * 61; const gr = g.createLinearGradient(0, 8, 0, 120); gr.addColorStop(0, '#9aa9a6'); gr.addColorStop(1, '#5d6a68'); g.fillStyle = gr; g.fillRect(x, 8, 55, 112); g.fillStyle = '#f4f2ea'; g.fillRect(x, 40, 55, 5); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 6, 48, 12, 68); }
  });
  cell('frieze', 256, 256, 256, 64, (w, h) => { g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#15120f'; for (let i = 0; i < 6; i++) { rr(9 + i * 41.5, 16, 31, 30, 13); g.fill(); } grime(w, h, 0.08, 12); });
  // --- Local Bean: tall dark multi-pane window
  cell('tallWin', 512, 128, 128, 192, (w, h) => { g.fillStyle = '#2a1f18'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const gr = g.createLinearGradient(0, j * 47, 0, j * 47 + 44); gr.addColorStop(0, '#4c5a58'); gr.addColorStop(1, '#27302f'); g.fillStyle = gr; g.fillRect(5 + i * 41, 5 + j * 47, 36, 42); } });
  // --- Local Bean: white arched porch opening
  cell('archDoor', 640, 128, 160, 192, (w, h) => {
    g.fillStyle = '#f1efe8'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 30, 0, h); gr.addColorStop(0, '#191512'); gr.addColorStop(1, '#3a2e24'); g.fillStyle = gr; g.beginPath(); g.moveTo(22, h); g.lineTo(22, 86); g.arc(80, 86, 58, PI_, 0); g.lineTo(138, h); g.closePath(); g.fill();
    g.strokeStyle = '#dcd9cf'; g.lineWidth = 5; g.beginPath(); g.moveTo(22, h); g.lineTo(22, 86); g.arc(80, 86, 58, PI_, 0); g.lineTo(138, h); g.stroke();
    g.fillStyle = 'rgba(255,190,110,.2)'; g.fillRect(52, 110, 56, 82); g.fillStyle = '#5a4634'; g.fillRect(56, 112, 48, 80); g.fillStyle = '#806548'; g.fillRect(60, 116, 18, 72); g.fillRect(82, 116, 18, 72);
  });
  // --- signs
  cell('lbSign', 800, 128, 224, 96, (w, h) => { g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a56a'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); text('Local Bean', w / 2, 34, 34, '#f4ead2', { font: 'Georgia,serif', wt: 700 }); text('x  น.น่าน  ·  coffee', w / 2, 70, 21, '#d9b878', { wt: 600 }); });
  cell('saep', 800, 224, 224, 96, (w, h) => { g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a7ab0'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); text('แซ่บ', 62, 50, 54, '#d8262a'); text('อาหารตามสั่ง', 150, 34, 22, '#1f5f96', { max: 120 }); text('ข้าวสาร · น้ำดื่ม', 150, 66, 19, '#2a8a4a', { max: 120 }); });
  cell('naNan', 0, 320, 256, 96, (w, h) => { g.fillStyle = '#23262c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a4e56'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); text('ณ น่าน', w / 2, 50, 62, '#4f8fe0', { wt: 600 }); });
  cell('dealer', 256, 320, 512, 64, (w, h) => { g.fillStyle = '#55575b'; g.fillRect(0, 0, w, h); text('โชว์รูมรถยนต์น่าน (1989)', w / 2, 34, 40, '#f4f4f0', { wt: 700 }); });
  cell('redName', 256, 384, 384, 96, (w, h) => { g.fillStyle = '#3b3d41'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = '#2a2c2f'; g.fillRect(0, y + 4, w, 2); } text('NAN MOTORS', w / 2, 50, 58, '#e8222c', { font: 'Arial Black,Arial,sans-serif', wt: 900, max: 360 }); });
  cell('blackBoard', 640, 384, 192, 96, (w, h) => { g.fillStyle = '#15171b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8d8d8'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); text('ร้าน ณ น่าน', w / 2, 26, 26, '#f4f4f4'); text('ของฝาก · ของที่ระลึก', w / 2, 54, 17, '#9cc4f0', { wt: 600 }); text('กาแฟ · เครื่องดื่ม', w / 2, 76, 16, '#f0d890', { wt: 600 }); });
  cell('awnStripe', 832, 384, 96, 96, (w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f2ea' : '#5f9a6a'; g.fillRect(i * 12, 0, 12, h); } });
  cell('awnBrown', 928, 384, 96, 96, (w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f0e6d2' : '#8a5a44'; g.fillRect(i * 12, 0, 12, h); } });
  // --- vinyl promo banners (generic)
  cell('banner', 0, 480, 512, 96, (w, h) => {
    const cols = [['#d8322c', '#fff'], ['#f2f0ea', '#c8262a'], ['#2a66b0', '#fff'], ['#f2f0ea', '#2a66b0']];
    cols.forEach(([bg, fg], i) => { g.fillStyle = bg; g.fillRect(i * 128, 0, 128, h); g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc(i * 128 + 96, 52, 30, 0, 7); g.fill(); text(['ลด 90%', 'โปรโมชั่น', 'ใหม่!', 'สินค้าดี'][i], i * 128 + 50, 34, 24, fg, { max: 92 }); text(['วันนี้', 'ราคาพิเศษ', 'ส่งฟรี', 'ราคาถูก'][i], i * 128 + 50, 68, 17, fg, { wt: 600, max: 92 }); });
    grime(w, h, 0.07, 20);
  });
  cell('carBanner', 0, 576, 512, 96, (w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#7a2a1a'); gr.addColorStop(0.45, '#c8502a'); gr.addColorStop(1, '#e8e4dc'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2c30'; rr(330, 40, 150, 34, 10); g.fill(); rr(360, 22, 84, 26, 9); g.fill(); g.fillStyle = '#111'; for (const x of [360, 450]) { g.beginPath(); g.arc(x, 76, 13, 0, 7); g.fill(); }
    text('ใหม่! กระบะรุ่นล่าสุด', 160, 36, 30, '#fff', { max: 300 }); text('ดาวน์ต่ำ · ผ่อนสบาย', 160, 70, 20, '#ffe9b0', { wt: 600 });
  });
  cell('petBanner', 512, 480, 512, 128, (w, h) => {
    g.fillStyle = '#e8eef2'; g.fillRect(0, 0, 300, h); g.fillStyle = '#f08a1e'; g.fillRect(300, 0, 212, h);
    text('Pet Food', 150, 30, 30, '#2a3a4a', { font: 'Arial,sans-serif' }); text('อาหารสัตว์เลี้ยง', 150, 62, 22, '#c8462a');
    for (let i = 0; i < 6; i++) { g.fillStyle = ['#f2c21b', '#d8322c', '#2a8a4a', '#2a66b0', '#f2c21b', '#e87a2a'][i]; rr(18 + i * 46, 82, 36, 40, 4); g.fill(); }
    g.fillStyle = '#2a8a4a'; g.fillRect(470, 0, 42, h); text('อาหารแมว', 386, 34, 28, '#fff', { max: 150 }); for (let i = 0; i < 4; i++) { g.fillStyle = ['#d8322c', '#2a66b0', '#f2c21b', '#7a3a9a'][i]; rr(312 + i * 40, 70, 32, 46, 4); g.fill(); }
  });
  cell('graffiti', 512, 608, 384, 128, (w, h) => {
    g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h); grime(w, h, 0.2, 50); g.fillStyle = 'rgba(120,60,130,.75)'; rr(14, 10, w - 28, h - 20, 26); g.fill();
    text('SNEK', w / 2, 68, 96, '#eeeae6', { font: 'Arial Black,Impact,sans-serif', wt: 900, stroke: '#2a2a2e', lw: 9, max: 330 });
  });
  cell('mural', 0, 672, 512, 96, (w, h) => {
    g.fillStyle = '#f2ead2'; g.fillRect(0, 0, w, h); const cs = ['#e85a3a', '#2a9a8a', '#f2c21b', '#3a6ab8', '#e87aa0', '#6ab04a'];
    for (let i = 0; i < 9; i++) { g.fillStyle = cs[i % 6]; rr(8 + i * 56, 14 + (i % 2) * 10, 46, 62, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(31 + i * 56, 40 + (i % 2) * 10, 12, 0, 7); g.fill(); }
    grime(w, h, 0.1, 30);
  });
  cell('roundSign', 896, 608, 128, 128, (w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ee'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = '#e8709a'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); text('กาแฟ', 64, 52, 30, '#fff'); text('Café', 64, 84, 20, '#fff', { font: 'Georgia,serif', wt: 700 }); });
  cell('brickWin', 512, 736, 256, 128, (w, h) => {
    g.fillStyle = '#a8583e'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 11; i++) { const k = rnd(-14, 14); g.fillStyle = `rgb(${168 + k},${88 + k * 0.6},${62 + k * 0.5})`; g.fillRect(i * 26 + (j % 2) * 13 + 1, j * 8 + 1, 24, 6); }
    const gr = g.createLinearGradient(0, 14, 0, 110); gr.addColorStop(0, '#516068'); gr.addColorStop(1, '#1e262a'); g.fillStyle = gr; g.fillRect(150, 12, 96, 104); g.fillStyle = '#16171a'; for (let i = 0; i <= 3; i++) g.fillRect(150 + i * 30.6, 12, 5, 104); for (let j = 0; j <= 3; j++) g.fillRect(150, 12 + j * 33, 96, 5);
  });

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const BM = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); BM.name = 'segB'; BM.userData.cast = false;
  const BL = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffe2b8, emissiveIntensity: 0, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }); BL.name = 'segBlit'; BL.userData.cast = false;
  W.ctx.night.mat(BL, 0.75, 0);
  const GL = new THREE.MeshStandardMaterial({ color: 0xa9c6cc, vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.06, metalness: 0.7, depthWrite: false }); GL.name = 'segBglass'; GL.userData.cast = false;
  return { BM, BL, GL, U };
}
const PI_ = Math.PI;
