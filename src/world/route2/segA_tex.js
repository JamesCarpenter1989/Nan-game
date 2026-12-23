// Segment A — one canvas atlas for its signs and facade patterns (two materials: plain + lit at night).
import * as THREE from 'three';
import { TH } from '../tex.js';

export function makeAtlas(W) {
  const S = 2048, SH = 1024, c = document.createElement('canvas'); c.width = S; c.height = SH;
  const g = c.getContext('2d'), A = {}, R = W.R, rnd = W.rnd;
  g.fillStyle = '#8a8a88'; g.fillRect(0, 0, S, SH);
  let px = 0, py = 0, rowH = 0;
  const cell = (id, w, h, fn) => {
    if (px + w > S) { px = 0; py += rowH + 6; rowH = 0; }
    A[id] = [(px + 2) / S, 1 - (py + h - 2) / SH, (px + w - 2) / S, 1 - (py + 2) / SH];
    g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(g, w, h); g.restore();
    px += w + 6; rowH = Math.max(rowH, h);
  };
  const txt = (G, s, x, y, size, fill, o = {}) => { G.fillStyle = fill; G.textAlign = o.al || 'center'; G.textBaseline = 'middle'; G.font = `${o.wt || 800} ${size}px ${o.font || TH}`; G.fillText(s, x, y, o.max); };
  const grime = (G, w, h, k = 1) => { for (let i = 0; i < w / 12; i++) { G.fillStyle = `rgba(60,50,36,${rnd(0.02, 0.09) * k})`; G.fillRect(R() * w, 0, rnd(2, 7), rnd(h * 0.3, h)); } };

  // --- signs ---
  cell('glass', 720, 104, (G, w, h) => { G.fillStyle = '#1b1b1d'; G.fillRect(0, 0, w, h); txt(G, 'ร้านน่านกระจก อลูมิเนียม', w / 2, 40, 54, '#f4f2ea', { max: w - 30 }); txt(G, 'กระจก · อลูมิเนียม · มุ้งลวด · ฝ้าเพดาน', w / 2, 84, 24, '#e8c14e', { wt: 600, max: w - 40 }); grime(G, w, h); });
  cell('fish', 560, 92, (G, w, h) => { G.fillStyle = '#9c2f2a'; G.fillRect(0, 0, w, h); txt(G, 'ร้าน', 46, 26, 26, '#fff', { wt: 600 }); txt(G, 'น่านปลาสวย', w / 2 + 26, 50, 62, '#ffffff', { max: w - 110 }); grime(G, w, h, 0.6); });
  cell('chick', 560, 150, (G, w, h) => {
    G.fillStyle = '#e2572c'; G.fillRect(0, 0, w, h); G.fillStyle = '#1a1614'; G.fillRect(10, 12, w - 20, h - 24); G.strokeStyle = '#f2ece0'; G.lineWidth = 3; G.strokeRect(16, 18, w - 32, h - 36);
    G.fillStyle = '#f6f2e8'; G.beginPath(); G.arc(74, 60, 22, 0, 7); G.arc(56, 70, 14, 0, 7); G.arc(92, 70, 14, 0, 7); G.fill(); G.fillRect(54, 74, 40, 18); G.beginPath(); G.arc(74, 104, 15, 0, 7); G.fill();
    txt(G, 'ข้าวมันไก่', 330, 44, 34, '#f6f2e8', { wt: 600 }); txt(G, 'พอเพียงขวัญ', 330, 96, 62, '#ffffff', { max: 400 });
  });
  cell('banner', 420, 190, (G, w, h) => { G.fillStyle = '#ec6a4a'; G.fillRect(0, 0, w, h); G.fillStyle = '#f6f2e8'; G.beginPath(); G.arc(52, 70, 30, 0, 7); G.fill(); G.fillStyle = '#6aa84a'; G.beginPath(); G.arc(52, 70, 22, 0, 7); G.fill(); txt(G, 'ข้าวมันไก่ต้ม · ไก่ทอด', 250, 44, 30, '#fff', { wt: 700, max: 300 }); txt(G, 'ข้าวหมูแดง · หมูกรอบ', 250, 92, 30, '#fff', { wt: 700, max: 300 }); txt(G, 'อร่อย สะอาด', 210, 146, 34, '#fff8d0', { max: 380 }); grime(G, w, h, 0.5); });
  cell('khao', 300, 170, (G, w, h) => { G.fillStyle = '#f0b62a'; G.fillRect(0, 0, w, h); txt(G, 'ข้าวซอย', w / 2, 58, 70, '#c0241c', { max: w - 24 }); txt(G, 'ก๋วยเตี๋ยว · น้ำเงี้ยว', w / 2, 128, 32, '#7a1a14', { wt: 700, max: w - 24 }); grime(G, w, h, 0.5); });
  cell('wat', 300, 110, (G, w, h) => { G.fillStyle = '#1f4fa0'; G.fillRect(0, 0, w, h); G.strokeStyle = '#fff'; G.lineWidth = 5; G.strokeRect(6, 6, w - 12, h - 12); txt(G, 'วัดมงคล', w / 2, 44, 52, '#fff'); txt(G, 'Wat Mongkhon', w / 2, 88, 22, '#dfe8ff', { wt: 600 }); });
  cell('watg', 300, 80, (G, w, h) => { G.fillStyle = '#1f6a44'; G.fillRect(0, 0, w, h); G.strokeStyle = '#e8c060'; G.lineWidth = 5; G.strokeRect(5, 5, w - 10, h - 10); txt(G, 'วัดมงคล', w / 2, 42, 48, '#f2d47a'); });
  cell('watd', 300, 100, (G, w, h) => { G.fillStyle = '#2a2018'; G.fillRect(0, 0, w, h); G.strokeStyle = '#c9a54a'; G.lineWidth = 4; G.strokeRect(5, 5, w - 10, h - 10); txt(G, 'วัดมงคล', w / 2, 40, 44, '#f0d890'); txt(G, 'ต.ในเวียง อ.เมืองน่าน', w / 2, 78, 20, '#e0c880', { wt: 600 }); });
  cell('ruam', 640, 84, (G, w, h) => { G.fillStyle = '#dcd6c8'; G.fillRect(0, 0, w, h); txt(G, 'รวมมิตรสรรพสินค้า', w / 2, 36, 56, '#6a6a3a', { max: w - 30 }); txt(G, 'สาขา ๑', w / 2, 72, 18, '#5a5a4a', { wt: 600 }); grime(G, w, h, 1.4); });
  cell('wash', 420, 110, (G, w, h) => { G.fillStyle = '#26262a'; G.fillRect(0, 0, w, h); txt(G, 'WASH STATION', w / 2, 44, 46, '#f4f0e6', { font: '"Helvetica Neue",Arial,sans-serif', wt: 700, max: w - 30 }); txt(G, 'c a f é  ·  l a u n d r y', w / 2, 86, 22, '#d8c8a0', { font: 'Georgia,serif', wt: 400 }); });
  cell('coffee', 200, 200, (G, w, h) => { G.fillStyle = '#1c2226'; G.fillRect(0, 0, w, h); G.strokeStyle = '#f4f0e6'; G.lineWidth = 4; G.beginPath(); G.arc(100, 84, 44, 0, 7); G.stroke(); txt(G, 'Coffee', 100, 84, 30, '#f4f0e6', { font: 'Georgia,serif', wt: 400 }); txt(G, 'กาแฟสด', 100, 160, 30, '#f4f0e6', { wt: 600 }); });
  cell('bill', 260, 320, (G, w, h) => {
    G.fillStyle = '#f2d832'; G.fillRect(0, 0, w, h); G.strokeStyle = '#c0241c'; G.lineWidth = 6; G.strokeRect(4, 4, w - 8, h - 8);
    txt(G, 'ร้านอะไหล่ · ช่างซ่อม', w / 2, 34, 26, '#c0241c', { max: w - 20 });
    ['ซ่อมมอเตอร์ไซค์ทุกรุ่น', 'เปลี่ยนถ่ายน้ำมันเครื่อง', 'ปะยาง · เปลี่ยนยาง', 'อะไหล่แท้'].forEach((s, i) => txt(G, '• ' + s, 14, 82 + i * 40, 20, '#b0201c', { al: 'left', wt: 700, max: 150 }));
    G.fillStyle = '#1f4fa0'; G.fillRect(176, 66, 70, 150); ['ซ่อม', 'จัด', 'ส่ง'].forEach((s, i) => txt(G, s, 211, 94 + i * 46, 30, '#fff'));
    G.fillStyle = '#c0241c'; G.fillRect(12, 250, w - 24, 48); txt(G, 'เปิดทุกวัน 08.00 – 18.00', w / 2, 275, 21, '#fff', { wt: 700, max: w - 40 }); grime(G, w, h, 0.8);
  });
  cell('poster', 256, 256, (G, w, h) => { const gr = G.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a6fd0'); gr.addColorStop(1, '#123a8a'); G.fillStyle = gr; G.fillRect(0, 0, w, h); G.fillStyle = '#f4f6fa'; G.fillRect(64, 70, 128, 96); G.fillStyle = '#8ab8f0'; G.fillRect(76, 82, 104, 44); txt(G, 'กระดาษ A4', w / 2, 34, 30, '#fff'); txt(G, 'เครื่องเขียน · ถ่ายเอกสาร', w / 2, 206, 20, '#e0ecff', { wt: 600, max: w - 16 }); G.strokeStyle = '#0c2a66'; G.lineWidth = 6; G.strokeRect(3, 3, w - 6, h - 6); });
  cell('carve', 300, 84, (G, w, h) => { G.fillStyle = '#5a3a24'; G.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { G.fillStyle = `rgba(20,10,4,${rnd(0.1, 0.3)})`; G.fillRect(0, R() * h, w, 2); } G.strokeStyle = '#d8b878'; G.lineWidth = 3; G.strokeRect(6, 6, w - 12, h - 12); txt(G, 'เฮือนฮิมตาง', w / 2, 44, 40, '#e8cf98', { max: w - 30 }); });
  // --- patterns ---
  cell('slat', 256, 256, (G, w, h) => { G.fillStyle = '#3a3d42'; G.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { G.fillStyle = '#5a5e64'; G.fillRect(x + 2, 0, 9, h); G.fillStyle = '#74787e'; G.fillRect(x + 2, 0, 2, h); G.fillStyle = '#24262a'; G.fillRect(x + 11, 0, 5, h); } });
  cell('hslat', 256, 256, (G, w, h) => { G.fillStyle = '#2a2a2c'; G.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 20) { G.fillStyle = '#4c4a48'; G.fillRect(0, y + 2, w, 11); G.fillStyle = '#66625e'; G.fillRect(0, y + 2, w, 2); } });
  cell('oslat', 256, 160, (G, w, h) => { G.fillStyle = '#5a2c14'; G.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { G.fillStyle = '#d8743a'; G.fillRect(x + 3, 6, 25, h - 12); G.fillStyle = '#e88a4c'; G.fillRect(x + 3, 6, 4, h - 12); for (let k = 0; k < 5; k++) { G.fillStyle = `rgba(90,40,10,${rnd(0.08, 0.2)})`; G.fillRect(x + 3 + R() * 22, 6, 1.5, h - 12); } } });
  cell('tslat', 256, 256, (G, w, h) => { G.fillStyle = '#17120e'; G.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { G.fillStyle = '#8a5a34'; G.fillRect(x + 2, 0, 8, h); G.fillStyle = '#a8744a'; G.fillRect(x + 2, 0, 2, h); } });
  cell('stripe', 256, 96, (G, w, h) => { for (let x = 0; x < w; x += 32) { G.fillStyle = (x / 32) % 2 ? '#f2f2ee' : '#3f6fb4'; G.fillRect(x, 0, 32, h); } const gr = G.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,30,20,.25)'); G.fillStyle = gr; G.fillRect(0, 0, w, h); });
  cell('checker', 256, 256, (G, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { G.fillStyle = (x + y) % 2 ? '#f2e8e4' : '#e0a09a'; G.fillRect(x * 32, y * 32, 32, 32); } G.strokeStyle = 'rgba(120,90,80,.35)'; G.lineWidth = 1; for (let i = 0; i <= 8; i++) { G.strokeRect(i * 32, 0, 0.5, h); G.strokeRect(0, i * 32, w, 0.5); } });
  cell('pedi', 256, 180, (G, w, h) => {
    G.fillStyle = '#b8281e'; G.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, r = rnd(8, 22); G.strokeStyle = i % 3 ? '#e8b030' : '#f6d870'; G.lineWidth = rnd(2.5, 5); G.beginPath(); G.arc(x, y, r, R() * 6, R() * 6 + 3.6); G.stroke(); }
    G.fillStyle = '#f0c040'; G.beginPath(); G.ellipse(w / 2, h * 0.58, 24, 46, 0, 0, 7); G.fill(); G.fillStyle = '#fbe9a0'; G.beginPath(); G.arc(w / 2, h * 0.36, 13, 0, 7); G.fill();
  });
  cell('bottles', 256, 256, (G, w, h) => { G.fillStyle = '#20242a'; G.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) { G.fillStyle = '#b8bcc0'; G.fillRect(0, y * 64 + 58, w, 6); for (let x = 0; x < 8; x++) { G.fillStyle = (x + y) % 5 ? '#3f8fd8' : '#f2f4f6'; G.fillRect(x * 32 + 4, y * 64 + 8, 24, 50); G.fillStyle = '#1f5fa8'; G.fillRect(x * 32 + 10, y * 64 + 2, 12, 8); G.fillStyle = 'rgba(255,255,255,.35)'; G.fillRect(x * 32 + 7, y * 64 + 12, 4, 40); } } });
  cell('teal', 256, 256, (G, w, h) => { const gr = G.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3fa8a0'); gr.addColorStop(0.5, '#2a8a88'); gr.addColorStop(1, '#4ab8ac'); G.fillStyle = gr; G.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { G.fillStyle = `rgba(255,255,255,${rnd(0.03, 0.12)})`; G.beginPath(); G.ellipse(R() * w, R() * h, rnd(10, 40), rnd(6, 20), R() * 3, 0, 7); G.fill(); } G.fillStyle = '#e8ecec'; for (let x = 0; x <= w; x += 64) G.fillRect(x - 3, 0, 6, h); G.fillRect(0, 0, w, 6); G.fillRect(0, h - 6, w, 6); });
  cell('cross', 128, 128, (G, w, h) => { G.fillStyle = '#eeeae0'; G.fillRect(0, 0, w, h); G.fillStyle = '#3f6a62'; const q = 22; for (const [x, y] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) G.fillRect(31 + x * q, 31 + y * q, q - 4, q - 4); grime(G, w, h, 1.2); });
  cell('archwin', 128, 192, (G, w, h) => { G.fillStyle = '#eeeae0'; G.fillRect(0, 0, w, h); G.fillStyle = '#d8d2c4'; G.beginPath(); G.moveTo(20, 76); G.lineTo(64, 24); G.lineTo(108, 76); G.closePath(); G.fill(); G.fillStyle = '#c9c4b6'; G.fillRect(20, 76, 88, 100); G.fillStyle = '#4a565c'; G.fillRect(30, 96, 68, 70); G.fillStyle = '#eeeae0'; G.fillRect(62, 96, 4, 70); G.fillRect(30, 128, 68, 4); grime(G, w, h, 1.5); });
  cell('lattice', 128, 128, (G, w, h) => { G.fillStyle = '#f0ede4'; G.fillRect(0, 0, w, h); G.fillStyle = '#5a5850'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { G.beginPath(); G.moveTo(x * 32 + 16, y * 32 + 5); G.lineTo(x * 32 + 27, y * 32 + 16); G.lineTo(x * 32 + 16, y * 32 + 27); G.lineTo(x * 32 + 5, y * 32 + 16); G.closePath(); G.fill(); } });
  cell('blockf', 128, 128, (G, w, h) => { G.fillStyle = '#a89a86'; G.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { G.fillStyle = '#5a5046'; G.fillRect(x * 32 + 5, y * 32 + 8, 9, 16); G.fillRect(x * 32 + 18, y * 32 + 8, 9, 16); } G.fillStyle = 'rgba(70,84,44,.18)'; G.fillRect(0, 90, w, 38); grime(G, w, h, 2); });
  cell('scaff', 256, 256, (G, w, h) => { G.fillStyle = '#c8c4b8'; G.fillRect(0, 0, w, h); G.fillStyle = '#b4b0a4'; for (let x = 0; x < w; x += 18) G.fillRect(x, 0, 3, h); grime(G, w, h, 1.5); });

  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, W.ctx.renderer.capabilities.getMaxAnisotropy()); tex.generateMipmaps = true;
  const MA = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0, vertexColors: true, side: THREE.DoubleSide }); MA.name = 'segA'; MA.userData.cast = false;
  const MAL = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.7, vertexColors: true, side: THREE.DoubleSide }); MAL.name = 'segA-lit'; MAL.userData.cast = false;
  W.ctx.night.mat(MAL, 0.8, 0);
  return { MA, MAL, A };
}
