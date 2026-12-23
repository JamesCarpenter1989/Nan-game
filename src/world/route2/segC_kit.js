// Segment C helpers: road-relative lots, fences / gates, and the segment's own sign atlas.
import * as THREE from 'three';
import { M4 } from '../kit.js';
import { TH } from '../tex.js';

const PI = Math.PI;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makeC(W) {
  const { K, M, CUT, FA, R, rnd, pick, col, B, P, ctx } = W;
  const C = {};

  // point on a road, extrapolated past its ends along the end tangent
  C.at = (road, s, off = 0) => {
    if (s >= 0 && s <= road.len - 0.01) return road.at(s, off);
    const e = road.at(s < 0 ? 0 : road.len, off), ds = s < 0 ? s : s - road.len;
    return Object.assign(e, { x: e.x + e.tx * ds, z: e.z + e.tz * ds });
  };
  // a lot along a road from s0 to s1 on side sd (+1 = right of travel); its front face is `front` metres
  // from the centreline and it runs `d` metres back. Local frame: +z to the road, x along the frontage.
  C.lot = (road, s0, s1, sd, front, d) => {
    const sc = (s0 + s1) / 2, a = C.at(road, sc, sd * (front + d / 2)), ry = Math.atan2(-sd * a.nx, -sd * a.nz), Pm = M4(a.x, 0, a.z, ry);
    return { x: a.x, z: a.z, ry, Pm, w: Math.abs(s1 - s0), d, fd: d / 2, sc, sd, front, L: (lx, lz, ly = 0) => V(lx, ly, lz).applyMatrix4(Pm), xs: (s) => (s - sc) * (sd > 0 ? -1 : 1) };
  };
  C.house = (lt, o) => B.house(Object.assign({ x: lt.x, z: lt.z, ry: lt.ry, w: lt.w, d: lt.d }, o));
  // thin slab in a lot frame (forecourts, drives); z0..z1 measured from the lot's front face outwards
  C.slab = (lt, x0, x1, z0, z1, c = 0xd6d0c2, y = 0.05, mat = M.conc) => K.box(mat, x1 - x0, y, z1 - z0, (x0 + x1) / 2, 0, lt.fd + (z0 + z1) / 2, { P: lt.Pm, c });
  C.fore = (lt, pv, c, y, mat) => C.slab(lt, -lt.w / 2, lt.w / 2, 0, lt.front - pv, c, y, mat);

  C.poly = (mat, pts, y, c) => {
    const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); const p = g.attributes.position, uv = g.attributes.uv, s = mat.userData.s || 1;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); g.translate(0, y, 0); K.add(g, mat, null, c);
  };

  /* ---------- fences ---------- */
  const run = (a, b, gaps, fn) => {
    const [ax, az] = a, [bx, bz] = b, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ry = Math.atan2(ux, uz);
    let t = 0; const gs = (gaps || []).slice().sort((p, q) => p[0] - q[0]).concat([[L, L]]);
    for (const [g0, g1] of gs) { if (g0 - t > 0.3) fn(ax + ux * t, az + uz * t, ax + ux * g0, az + uz * g0, g0 - t, ry, ux, uz); t = g1; }
  };
  const posts = (x0, z0, ux, uz, L, ry, sp, w, h, c, cap) => {
    const n = Math.max(1, Math.round(L / sp));
    for (let i = 0; i <= n; i++) { const x = x0 + ux * L * i / n, z = z0 + uz * L * i / n; K.wall(M.plaster, w, h, w, x, 0, z, { ry, c, g: 0.3 }); if (cap) K.box(M.plaster, w + 0.08, 0.07, w + 0.08, x, h, z, { ry, c }); }
    return n;
  };
  // panel wall with posts; top = 'slots' (pierced band), 'plain'
  C.wall = (a, b, o = {}) => run(a, b, o.gaps, (x0, z0, x1, z1, L, ry, ux, uz) => {
    const h = o.h || 1.6, c = o.c == null ? 0xefeae0 : o.c, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, band = o.top === 'slots' ? 0.36 : 0;
    K.wall(M.plaster, 0.14, h - band, L, cx, 0, cz, { ry, c, g: o.g == null ? 0.42 : o.g });
    if (band) { // pierced top: two rails with short uprights between
      K.box(M.plaster, 0.1, 0.07, L, cx, h - band + 0.14, cz, { ry, c }); K.box(M.plaster, 0.16, 0.07, L, cx, h - 0.07, cz, { ry, c });
      const n = Math.max(2, Math.round(L / 0.62)); for (let i = 0; i < n; i++) { const t = (i + 0.5) * L / n; K.box(M.plaster, 0.09, band - 0.07, 0.2, x0 + ux * t, h - band, z0 + uz * t, { ry, c }); }
    }
    if (o.posts !== false) posts(x0, z0, ux, uz, L, ry, o.sp || 2.6, 0.24, h + 0.08, o.pc == null ? c : o.pc, true);
    col(cx, cz, 0.3, L, ry);
  });
  // low wall + pierced panels (breeze block / balustrade), posts
  C.pierced = (a, b, o = {}) => run(a, b, o.gaps, (x0, z0, x1, z1, L, ry, ux, uz) => {
    const h = o.h || 1.3, base = o.base == null ? 0.45 : o.base, c = o.c == null ? 0xb8b2a4 : o.c, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cell = CUT[o.cell || 'arch'];
    K.wall(M.plaster, 0.16, base, L, cx, 0, cz, { ry, c, g: 0.4 });
    const n = Math.max(1, Math.round(L / (o.pw || 1.6))), sl = L / n;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) * sl; K.quad(M.cut, sl, h - base, x0 + ux * t, base + (h - base) / 2, z0 + uz * t, { ry: ry + PI / 2, uv: cell, c: o.pcol == null ? c : o.pcol }); }
    K.box(M.plaster, 0.18, 0.07, L, cx, h, cz, { ry, c });
    posts(x0, z0, ux, uz, L, ry, o.sp || 3.2, 0.26, h + 0.1, c, true);
    col(cx, cz, 0.3, L, ry);
  });
  // sheet / plank fence
  C.sheet = (a, b, h, c, mat = M.paint, o = {}) => run(a, b, o.gaps, (x0, z0, x1, z1, L, ry) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    K.box(mat, 0.05, h, L, cx, 0.06, cz, { ry, c, sw: true });
    const n = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) K.box(M.paint, 0.07, h, 0.05, x0 + (x1 - x0) * i / n, 0.06, z0 + (z1 - z0) * i / n, { ry, c: o.fc == null ? 0x5a5040 : o.fc });
    K.box(M.paint, 0.08, 0.06, L, cx, h + 0.05, cz, { ry, c: o.cap == null ? 0x5a5040 : o.cap });
    col(cx, cz, 0.3, L, ry);
  });
  // tube gate (bars) between two points; open = no collider gap is left to the caller
  C.barGate = (a, b, h, c, o = {}) => {
    const [ax, az] = a, [bx, bz] = b, L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az) + PI / 2, cx = (ax + bx) / 2, cz = (az + bz) / 2, Pm = M4(cx, 0, cz, ry);
    const r = CUT.rail; K.quad(M.cut, L, h, 0, 0.1 + h / 2, 0, { P: Pm, uv: [r[0], r[1], r[0] + (r[2] - r[0]) * Math.min(1, L / 3.2), r[3]], c });
    K.box(M.metal, L, 0.05, 0.05, 0, 0.08, 0, { P: Pm, c }); K.box(M.metal, L, 0.05, 0.05, 0, h + 0.08, 0, { P: Pm, c });
    for (const s of [-1, 1]) K.box(M.metal, 0.05, h, 0.05, s * L / 2, 0.08, 0, { P: Pm, c });
    if (o.posts) for (const [x, z] of [a, b]) { K.wall(M.plaster, 0.4, o.posts, 0.4, x, 0, z, { ry, c: o.pc == null ? 0xefeae0 : o.pc }); K.box(M.plaster, 0.5, 0.08, 0.5, x, o.posts, z, { ry, c: o.pc == null ? 0xefeae0 : o.pc }); col(x, z, 0.45, 0.45, ry); }
    if (o.solid !== false) col(cx, cz, L, 0.25, ry);
  };

  /* ---------- painted clapboard (tintable: white, pink, grey ...), 1.6 m repeat = 8 boards ---------- */
  if (!M.cboard) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) { const y = i * 32, gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(0.75, 'rgba(120,112,100,.10)'); gr.addColorStop(1, 'rgba(70,62,52,.30)'); g.fillStyle = gr; g.fillRect(0, y, 256, 32); g.fillStyle = 'rgba(40,34,28,.55)'; g.fillRect(0, y + 30, 256, 2); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,80,66,${rnd(0.02, 0.07)})`; g.fillRect(R() * 256, R() * 256, rnd(6, 40), 1.5); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,62,50,${rnd(0.04, 0.1)})`; g.fillRect(R() * 256, R() * 256, rnd(1, 2), rnd(10, 60)); }
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(50,44,36,.35)'; g.fillRect(R() * 256, (R() * 8 | 0) * 32, 1.5, 30); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.8 }); m.name = 'cboard'; m.userData.s = 1.6; M.cboard = m;
  }

  /* ---------- old orange rampart brick (the city wall), 1.6 m repeat ---------- */
  if (!M.cbrick) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#8a5a3c'; g.fillRect(0, 0, 256, 256);
    for (let y = 0, r = 0; y < 256; y += 16, r++) for (let x = (r % 2) * -16; x < 256; x += 32) { const v = rnd(-22, 22), k = R(); g.fillStyle = `rgb(${(204 + v) | 0},${(118 + v * 0.7 + (k < 0.15 ? 18 : 0)) | 0},${(70 + v * 0.5) | 0})`; g.fillRect(x + 1, y + 1, 30, 14); if (k > 0.86) { g.fillStyle = 'rgba(60,44,30,.35)'; g.fillRect(x + 1, y + 1, 30, 14); } }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(50,40,28,${rnd(0.05, 0.16)})`; g.fillRect(R() * 256, R() * 256, rnd(3, 12), rnd(30, 120)); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(235,190,140,${rnd(0.06, 0.16)})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, rnd(10, 40), rnd(6, 20), 0, 0, 6.3); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.95 }); m.name = 'cbrick'; m.userData.s = 1.6; M.cbrick = m;
  }

  /* ---------- sign atlas (Thai text painted on canvas) ---------- */
  const SG = C.SG = {};
  {
    const S = 2048, SH = 2048, c = document.createElement('canvas'); c.width = S; c.height = SH; const g = c.getContext('2d'); let px = 0, py = 0, rowH = 0;
    const rgba = (r, gg, b, a) => `rgba(${r | 0},${gg | 0},${b | 0},${a})`;
    const sign = (id, w, h, fn) => {
      if (px + w > S) { px = 0; py += rowH + 4; rowH = 0; }
      SG[id] = [(px + 2) / S, 1 - (py + h - 2) / SH, (px + w - 2) / S, 1 - (py + 2) / SH]; g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(g, w, h);
      for (let i = 0; i < w / 16; i++) { g.fillStyle = rgba(60, 50, 36, rnd(0.02, 0.09)); g.fillRect(R() * w, 0, rnd(2, 8), rnd(h * 0.3, h)); }
      g.fillStyle = 'rgba(255,250,235,.06)'; g.fillRect(0, 0, w, h); g.restore(); px += w + 4; rowH = Math.max(rowH, h);
    };
    const txt = (G, s, x, y, fs, fg, maxW, wt = 800) => { G.fillStyle = fg; G.textAlign = 'center'; G.textBaseline = 'middle'; G.font = `${wt} ${fs}px ${TH}`; G.fillText(s, x, y, maxW); };
    const banner = (bg, fg, th, sub, o = {}) => (G, w, h) => {
      G.fillStyle = bg; G.fillRect(0, 0, w, h); if (o.band) { G.fillStyle = o.band; G.fillRect(0, h * 0.68, w, h * 0.32); }
      if (o.border) { G.strokeStyle = o.border; G.lineWidth = 6; G.strokeRect(5, 5, w - 10, h - 10); }
      txt(G, th, w / 2, sub ? h * 0.4 : h * 0.52, o.fs || (sub ? h * 0.46 : h * 0.58), fg, w - 24);
      if (sub) txt(G, sub, w / 2, h * 0.8, o.fs2 || h * 0.2, o.fg2 || fg, w - 24, 600);
    };
    const vert = (bg, fg, lines, o = {}) => (G, w, h) => {
      G.fillStyle = bg; G.fillRect(0, 0, w, h); if (o.border) { G.strokeStyle = o.border; G.lineWidth = 5; G.strokeRect(4, 4, w - 8, h - 8); }
      lines.forEach((l, i) => txt(G, l, w / 2, h * (i + 0.7) / (lines.length + 0.4), o.fs || Math.min(w * 0.5, h / (lines.length + 1)), Array.isArray(fg) ? fg[i % fg.length] : fg, w - 14));
    };
    // little picture of a house for the estate banners
    const housePic = (G, x, y, s) => { G.fillStyle = '#9fc7e8'; G.fillRect(x, y, s * 1.4, s); G.fillStyle = '#6fa04a'; G.fillRect(x, y + s * 0.78, s * 1.4, s * 0.22); G.fillStyle = '#f4f0e6'; G.fillRect(x + s * 0.3, y + s * 0.42, s * 0.8, s * 0.4); G.fillStyle = '#5a6f8a'; G.beginPath(); G.moveTo(x + s * 0.22, y + s * 0.44); G.lineTo(x + s * 0.7, y + s * 0.14); G.lineTo(x + s * 1.18, y + s * 0.44); G.fill(); G.fillStyle = '#39485c'; G.fillRect(x + s * 0.42, y + s * 0.54, s * 0.16, s * 0.16); G.fillRect(x + s * 0.8, y + s * 0.54, s * 0.16, s * 0.28); };
    sign('estateV', 220, 400, (G, w, h) => { G.fillStyle = '#1f3f9a'; G.fillRect(0, 0, w, h); txt(G, 'โครงการหมู่บ้าน', w / 2, 44, 30, '#fff', w - 16); txt(G, 'บ้านใหม่', w / 2, 100, 52, '#ffe14a', w - 16); txt(G, 'พร้อมอยู่', w / 2, 152, 34, '#fff', w - 16); housePic(G, 22, 190, 126); G.fillStyle = '#16307a'; G.fillRect(0, 340, w, 60); txt(G, 'โทร 09x-xxx-xxxx', w / 2, 370, 24, '#fff', w - 16, 600); });
    sign('salonV', 150, 420, vert('#1c3f9a', ['#fff', '#ffe14a', '#fff', '#fff', '#ffe14a'], ['บริการ', 'สระ', 'ซอย', 'ไดร์', 'ดัด ย้อม'], { fs: 50, border: '#fff' }));
    sign('ple', 420, 330, (G, w, h) => { const gr = G.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a4650'); gr.addColorStop(1, '#161c20'); G.fillStyle = gr; G.fillRect(0, 0, w, h); G.fillStyle = 'rgba(255,220,170,.16)'; G.fillRect(20, 190, w - 40, 120); txt(G, 'เปิ้ล บิวตี้', 250, 54, 54, '#fff', 300); ['สระ', 'ไดร์', 'ซอย', 'เซ็ท'].forEach((t, i) => txt(G, t, 66, 60 + i * 66, 50, '#ff4a8a', 110)); [['นวดหน้า', '#7a4fc2'], ['ยืดวอลลุ่ม', '#f2c21b'], ['ดัดดิจิตอล', '#ff6aa0']].forEach(([t, cc], i) => { G.fillStyle = cc; G.beginPath(); G.ellipse(270, 126 + i * 62, 118, 25, 0, 0, 6.3); G.fill(); txt(G, t, 270, 128 + i * 62, 30, '#fff', 210); }); });
    sign('barberV', 150, 420, vert('#1a1414', ['#ff5a3a', '#fff', '#fff', '#ffd23a'], ['ตัดผม', 'โกนหนวด', 'สระผม', '100.-'], { fs: 44 }));
    sign('kaoV', 130, 380, vert('#c8261c', '#fff', ['ข้าว', 'มันไก่', 'หมูแดง', 'หมูกรอบ'], { fs: 42, border: '#ffd23a' }));
    sign('beautyV', 150, 420, vert('#1c8ac8', ['#fff', '#ffe14a', '#fff'], ['เสริม', 'สวย', 'ทำผม'], { fs: 62, border: '#bfe6ff' }));
    sign('clinicV', 110, 300, vert('#6a3fb0', '#fff', ['พ.', 'ฟัน'], { fs: 58 }));
    sign('college', 760, 380, (G, w, h) => { G.fillStyle = '#f6f6f2'; G.fillRect(0, 0, w, h); G.fillStyle = '#e8482a'; G.fillRect(0, 0, w, 16); G.fillStyle = '#2a2a3a'; for (const x of [90, 190]) { G.beginPath(); G.arc(x, 150, 34, 0, 6.3); G.fill(); G.fillRect(x - 44, 190, 88, 190); } G.fillStyle = '#f6f6f2'; G.fillRect(72, 196, 36, 80); G.fillRect(172, 196, 36, 80); txt(G, 'เปิดรับสมัคร', 510, 88, 86, '#1a1a1a', 460); G.fillStyle = '#e8482a'; G.fillRect(290, 150, 440, 64); txt(G, 'นักเรียน - นักศึกษา', 510, 184, 46, '#fff', 420); txt(G, 'ปวช. ปวส. ประจำปีการศึกษาใหม่', 510, 258, 32, '#1a1a1a', 440, 600); txt(G, 'วิทยาลัยเทคนิค', 470, 326, 38, '#1c3f9a', 330); G.fillStyle = '#1a1a1a'; G.fillRect(660, 286, 76, 76); G.fillStyle = '#f6f6f2'; for (let i = 0; i < 30; i++) G.fillRect(664 + ((i * 37) % 64), 290 + ((i * 53) % 64), 8, 8); });
    sign('cvs', 256, 256, (G, w, h) => { G.fillStyle = '#f6f6f2'; G.fillRect(0, 0, w, h); G.fillStyle = '#f58220'; G.fillRect(0, 40, w, 50); G.fillStyle = '#1a8a4a'; G.fillRect(0, 103, w, 50); G.fillStyle = '#d8262a'; G.fillRect(0, 166, w, 50); });
    sign('poster1', 150, 330, (G, w, h) => { G.fillStyle = '#f2ede0'; G.fillRect(0, 0, w, h); G.fillStyle = '#e8562a'; G.fillRect(0, 0, w, 90); txt(G, 'เมนูใหม่', w / 2, 46, 36, '#fff', w - 12); G.fillStyle = '#6a4630'; G.beginPath(); G.ellipse(w / 2, 200, 44, 70, 0, 0, 6.3); G.fill(); G.fillStyle = '#f6efe0'; G.fillRect(w / 2 - 40, 130, 80, 16); txt(G, '25.-', w / 2, 296, 34, '#c8261c', w - 12); });
    sign('poster2', 150, 330, (G, w, h) => { G.fillStyle = '#2a62c8'; G.fillRect(0, 0, w, h); txt(G, 'เติมเงิน', w / 2, 60, 36, '#fff', w - 12); txt(G, 'จ่ายบิล', w / 2, 116, 36, '#ffe14a', w - 12); G.fillStyle = '#fff'; G.fillRect(26, 160, w - 52, 130); txt(G, 'บริการ', w / 2, 200, 28, '#2a62c8', w - 60); txt(G, '24 ชม.', w / 2, 250, 34, '#c8261c', w - 60); });
    sign('estate', 512, 150, (G, w, h) => { G.fillStyle = '#f6f4ec'; G.fillRect(0, 0, w, h); housePic(G, 8, 8, h - 16); G.fillStyle = '#1f7a3e'; G.fillRect(210, 0, w - 210, h); txt(G, 'บ้านจัดสรร โครงการใหม่', 361, 52, 40, '#fff', 280); txt(G, 'บ้านเดี่ยว ทำเลดี ใกล้เมือง', 361, 108, 26, '#fff36a', 280, 600); });
    sign('yellow', 420, 150, (G, w, h) => { G.fillStyle = '#e8d23a'; G.fillRect(0, 0, w, h); txt(G, 'ฟรี เครื่องใช้ไฟฟ้า 10 รายการ', w / 2, 50, 34, '#1f5a2a', w - 20); txt(G, '3 ห้องนอน 4 ห้องน้ำ', w / 2, 104, 28, '#2a2a2a', w - 20, 600); });
    sign('promo', 620, 150, (G, w, h) => { G.fillStyle = '#e8402c'; G.fillRect(0, 0, w, h); G.fillStyle = '#ffd23a'; G.beginPath(); G.arc(110, 75, 62, 0, 6.3); G.fill(); txt(G, '90%', 110, 78, 54, '#c8261c', 110); txt(G, 'ลดราคา สั่งอาหารออนไลน์', 380, 52, 38, '#fff', 440); txt(G, 'ส่งฟรี ทั่วเมืองน่าน', 380, 108, 28, '#ffe9a0', 440, 600); });
    sign('closed', 256, 150, banner('#f6f2ea', '#c8261c', 'ปิดร้าน', 'หยุดทุกวันอาทิตย์', { fs: 60, fg2: '#333' }));
    sign('moto', 620, 170, (G, w, h) => { G.fillStyle = '#2f8f3a'; G.fillRect(0, 0, w, h); G.fillStyle = '#f2d23a'; G.fillRect(0, 0, 150, h); txt(G, 'ซ่อม', 75, 85, 58, '#1c5a26', 130); txt(G, 'ร้านซ่อมมอเตอร์ไซค์', 385, 58, 50, '#fff', 440); txt(G, 'ปะยาง · เปลี่ยนถ่ายน้ำมันเครื่อง', 385, 122, 28, '#fff36a', 440, 600); });
    sign('barber', 520, 150, (G, w, h) => { G.fillStyle = '#1a1414'; G.fillRect(0, 0, w, h); txt(G, 'พิมพ์พร', 130, 48, 50, '#fff', 230); txt(G, 'บาร์เบอร์', 130, 106, 38, '#fff', 230, 600); txt(G, 'ตัดผมชาย', 380, 76, 74, '#ff5a3a', 260); });
    sign('wel', 420, 150, banner('#f4f6fa', '#1c5fb0', 'ร้านค้าชุมชน ยินดีต้อนรับ', 'เปิดทุกวัน 06.00 - 20.00 น.', { fs: 38, fg2: '#333', band: '#dfe8f6' }));
    sign('jok', 620, 170, (G, w, h) => { G.fillStyle = '#2f8f3a'; G.fillRect(0, 0, w, h); G.fillStyle = '#f6efd6'; G.beginPath(); G.arc(120, 86, 70, 0, 6.3); G.fill(); G.fillStyle = '#f2b23a'; G.beginPath(); G.arc(120, 86, 30, 0, 6.3); G.fill(); G.fillStyle = '#1c5a26'; G.fillRect(230, 22, 370, 56); txt(G, 'ท้องร้องจ๊อกจ๊อก', 415, 52, 42, '#fff', 350); G.fillRect(230, 94, 370, 56); txt(G, 'โจ๊ก · ข้าวต้ม ร้อนๆ', 415, 124, 40, '#fff36a', 350); });
    sign('tooth', 420, 150, (G, w, h) => { G.fillStyle = '#eef4f8'; G.fillRect(0, 0, w, h); G.fillStyle = '#d8262a'; G.fillRect(0, 0, 130, h); txt(G, 'ยาสีฟัน', 65, 75, 34, '#fff', 116); txt(G, 'ฟันขาว ลมหายใจสดชื่น', 275, 52, 30, '#1c5fb0', 270); txt(G, 'สมุนไพรไทย', 275, 104, 34, '#2f8f3a', 270); });
    sign('kluay', 620, 130, (G, w, h) => { G.fillStyle = '#f2a0ac'; G.fillRect(0, 0, w, h); G.fillStyle = '#fff'; G.fillRect(8, 8, w - 16, h - 16); G.fillStyle = '#e86a80'; G.fillRect(14, 14, w - 28, h - 28); txt(G, 'กล้วย กล้วย', 300, 66, 70, '#fff', 400); G.fillStyle = '#fff'; G.beginPath(); G.arc(545, 70, 34, 0, 6.3); G.fill(); G.fillStyle = '#6a4630'; G.beginPath(); G.arc(545, 70, 22, 0, 6.3); G.fill(); txt(G, 'กาแฟ', 70, 66, 34, '#fff', 100); });
    sign('uni', 620, 200, (G, w, h) => { const gr = G.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#f6e7b0'); gr.addColorStop(1, '#f2c66a'); G.fillStyle = gr; G.fillRect(0, 0, w, h); G.fillStyle = '#d86a2a'; G.fillRect(0, 0, w, 44); txt(G, 'วิทยาลัย · มหาวิทยาลัย', w / 2, 23, 30, '#fff', w - 20); G.fillStyle = '#2a2a3a'; G.beginPath(); G.arc(84, 116, 38, 0, 6.3); G.fill(); G.fillRect(48, 150, 72, 44); G.fillRect(40, 70, 88, 10); txt(G, 'รับสมัครนักศึกษาใหม่', 370, 92, 46, '#8a2a1a', 440); txt(G, 'ปริญญาตรี · ปริญญาโท เรียนเสาร์-อาทิตย์', 370, 152, 26, '#333', 440, 600); });
    sign('plate', 300, 110, (G, w, h) => { G.fillStyle = '#1c8ad0'; G.beginPath(); G.moveTo(20, h - 8); G.lineTo(8, 40); G.quadraticCurveTo(40, 4, 90, 14); G.quadraticCurveTo(150, -8, 210, 14); G.quadraticCurveTo(262, 4, w - 8, 40); G.lineTo(w - 20, h - 8); G.closePath(); G.fill(); txt(G, 'ยินดีต้อนรับ', w / 2, 58, 40, '#fff', w - 50); });
    sign('no', 110, 80, banner('#2446a8', '#fff', '๑๒๘', null, { fs: 40, border: '#fff' }));
    sign('stR', 256, 76, banner('#1f4fa0', '#ffffff', 'ถนนรอบเมือง', 'Thanon Rop Mueang', { border: '#ffffff', fg2: '#dfe8ff' }));
    sign('nanphuet', 760, 150, (G, w, h) => { G.fillStyle = '#ee9484'; G.fillRect(0, 0, w, h); G.fillStyle = '#fff'; G.beginPath(); G.arc(90, 62, 44, 0, 6.3); G.fill(); G.fillStyle = '#c8448a'; G.beginPath(); G.arc(90, 62, 26, 0, 6.3); G.fill(); txt(G, 'น่านพืชผล', 400, 56, 78, '#fff', 480); G.fillStyle = '#2a3f9a'; G.fillRect(150, 104, 520, 38); txt(G, 'จำหน่าย เมล็ดพันธุ์ ปุ๋ย ยา อุปกรณ์การเกษตร', 410, 124, 24, '#fff', 500, 600); });
    sign('fert', 420, 130, (G, w, h) => { G.fillStyle = '#f6f2ea'; G.fillRect(0, 0, w, h); G.fillStyle = '#d8262a'; G.beginPath(); G.arc(70, 65, 52, 0, 6.3); G.fill(); G.fillStyle = '#f6f2ea'; G.beginPath(); G.arc(70, 65, 36, 0, 6.3); G.fill(); txt(G, 'ขายปุ๋ย', 265, 40, 46, '#2f8f3a', 280); G.fillStyle = '#d8262a'; G.fillRect(130, 74, 280, 46); txt(G, 'เมล็ดพันธุ์ผัก', 270, 98, 36, '#fff', 260); });
    sign('seed', 520, 110, banner('#d8262a', '#fff', 'ปุ๋ยเคมี ปุ๋ยอินทรีย์ ยาปราบศัตรูพืช', null, { fs: 34, border: '#fff' }));
    sign('agri', 300, 150, (G, w, h) => { G.fillStyle = '#2a62c8'; G.fillRect(0, 0, w, 50); G.fillStyle = '#2f9a4a'; G.fillRect(0, 50, w, 50); G.fillStyle = '#e8563a'; G.fillRect(0, 100, w, 50); txt(G, 'ร้านเกษตรภัณฑ์', w / 2, 26, 30, '#fff', w - 12); txt(G, 'จำหน่ายปลีก-ส่ง', w / 2, 76, 28, '#fff', w - 12); txt(G, 'โทร 054-xxx xxx', w / 2, 126, 26, '#fff', w - 12, 600); });
    sign('cafe', 330, 90, banner('#2a2018', '#f0d8a0', 'บ้านทองเกี่ยว', null, { fs: 46, border: '#8a6a3a' }));
    sign('konrak', 420, 110, banner('#f2d43a', '#1f3f9a', 'คนรักษ์', null, { fs: 76, border: '#1f3f9a' }));
    sign('fancy', 420, 130, banner('#e8487a', '#fff', 'แฟนซี เสื้อผ้า', 'จำหน่าย เครื่องสำอาง', { fs: 52 }));
    sign('clinic', 420, 130, banner('#6a3fb0', '#fff', 'คลินิก พ.ฟัน', null, { fs: 72 }));
    sign('promo2', 420, 130, (G, w, h) => { G.fillStyle = '#f08a3a'; G.fillRect(0, 0, w, h); for (const x of [70, 350]) { G.fillStyle = '#fff3d8'; G.beginPath(); G.arc(x, 65, 44, 0, 6.3); G.fill(); G.fillStyle = '#c8522a'; G.beginPath(); G.arc(x, 65, 28, 0, 6.3); G.fill(); } txt(G, 'อาหารพร้อมทาน', 210, 46, 34, '#fff', 200); txt(G, 'อิ่มคุ้ม', 210, 96, 36, '#7a1f1a', 200); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
    const a = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }); a.name = 'segC-sign'; a.userData.cast = false;
    const b = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); b.name = 'segC-signLit'; b.userData.cast = false;
    ctx.night.mat(b, 0.85, 0); C.mSign = a; C.mSignLit = b;
  }
  // sign quad in a frame (facing local +z). o: h, lit, ry, board (backing colour), back (also show on the back)
  C.sign = (Pm, id, x, y, z, w, o = {}) => {
    const r = SG[id], h = o.h || w * (r[3] - r[1]) / (r[2] - r[0]);
    if (o.board != null) K.box(M.paint, w + 0.08, h + 0.08, 0.04, x, y - h / 2 - 0.04, z - 0.025, { P: Pm, ry: o.ry, c: o.board });
    K.quad(o.lit ? C.mSignLit : C.mSign, w, h, x, y, z + 0.004, { P: Pm, ry: o.ry, uv: r });
    return h;
  };
  // free-standing banner on two thin legs at a world point, facing ry
  C.standee = (x, z, ry, id, w, y0 = 0.25) => {
    const Pm = M4(x, 0, z, ry), r = SG[id], h = w * (r[3] - r[1]) / (r[2] - r[0]);
    for (const s of [-1, 1]) K.box(M.metal, 0.03, y0 + h, 0.03, s * (w / 2 - 0.02), 0, -0.02, { P: Pm, c: 0x8a8c8e });
    K.quad(C.mSign, w, h, 0, y0 + h / 2, 0, { P: Pm, uv: r });
  };
  C.gableEnd = (Pm, L, Wd, H, c, mat = M.paint) => { // coloured triangles just outside a gable roof's ends (ridge along local x)
    for (const e of [1, -1]) {
      const x = e * (L / 2 + 0.02), v = e > 0 ? [x, 0, Wd / 2, x, 0, -Wd / 2, x, H, 0] : [x, 0, -Wd / 2, x, 0, Wd / 2, x, H, 0];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([v[2], 0, v[5], 0, 0, H], 2)); g.computeVertexNormals(); K.add(g, mat, Pm, c);
    }
  };
  C.flatRoof = (Pm, w, d, y, c, o = {}) => K.add(B.roofUV(new THREE.BoxGeometry(w, 0.06, d), o.mat || M.corr), o.mat || M.corr, M4(o.x || 0, y, o.z || 0, 0, Pm, o.rx || 0, o.rz || 0), c);
  C.smallFlag = (x, z, h, c, c2) => { K.cyl(M.paint, 0.02, 0.025, h, x, 0, z, { n: 5, c: 0xe8e6e0 }); const ry = rnd(0, 6); K.quad(M.fabric, 0.7, 0.45, x + Math.cos(ry) * 0.36, h - 0.28, z - Math.sin(ry) * 0.36, { ry, c }); if (c2) for (const s of [-1, 1]) K.quad(M.fabric, 0.7, 0.15, x + Math.cos(ry) * 0.36, h - 0.28, z - Math.sin(ry) * 0.36 + s * 0.004, { ry, c: c2 }); };
  C.PI = PI; C.M4 = M4;
  return C;
}
