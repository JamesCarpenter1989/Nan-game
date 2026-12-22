// Body + garments as skinned lofts. All coordinates are bind-pose rider space (metres).
import { Geo } from './geo.js';
import { BI, JOINTS } from './skeleton.js';
import { clamp, lerp, sstep, spline } from './util.js';

// atlas layout shared with the painters in clothtex.js
export const TOP = { TORSO: [0, 0.42, 1, 1], SLEEVE: [0, 0, 0.6, 0.40], COLLAR: [0.62, 0.3, 1, 0.40], EXTRA: [0.62, 0.21, 1, 0.29], INNER: [0.62, 0, 1, 0.2], TY0: 0.84, TY1: 1.56, SY0: 0.80, SY1: 1.54 };
export const BOT = { PELVIS: [0, 0.80, 1, 1], LEG: [0, 0, 0.5, 0.80], BOOT: [0.5, 0.40, 1, 0.80], SHAFT: [0.5, 0.20, 1, 0.40], BELT: [0.5, 0.12, 1, 0.19], SOCK: [0.5, 0.0, 1, 0.1], PY0: 0.80, PY1: 1.04, LY0: 0.04, LY1: 1.05 };

const BODY = [[0.80, .158, .108, .02], [0.86, .168, .114, .018], [0.93, .172, .117, .018], [1.0, .160, .111, .015], [1.07, .150, .105, .012], [1.16, .153, .109, .012], [1.27, .165, .117, .012], [1.36, .173, .119, .015], [1.42, .176, .114, .018], [1.455, .17, .100, .022], [1.48, .146, .088, .03], [1.505, .11, .079, .038], [1.53, .085, .073, .042]];
const body = (y) => ({ hw: spline(BODY, y, 1), hd: spline(BODY, y, 2), cz: spline(BODY, y, 3) });
const ARM = [[0.885, .029], [0.92, .032], [1.0, .041], [1.10, .046], [1.155, .047], [1.2, .048], [1.30, .051], [1.38, .054], [1.43, .055], [1.452, .05], [1.47, .035], [1.48, .012]];
const armR = (y) => spline(ARM, y, 1);
const W = (n, w = 1) => [BI[n], w];
const AX = JOINTS.armR[1];
const torsoW = (y) => { const a = sstep(0.98, 1.10, y), b = sstep(1.12, 1.26, y); return [W('hips', 1 - a), W('spine', a * (1 - b)), W('chest', a * b)]; };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const RL = {}; for (const n of Object.keys(BI)) if (n.endsWith('R')) RL[BI[n]] = BI[n.slice(0, -1) + 'L'];

// ---------- torso shell (shirt / jacket / inner layer) ----------
function torso(g, o) {
  const ys = o.ys || [o.yb, ...range(Math.max(o.yb + 0.03, 0.9), 1.36, o.rows || 8).filter((y) => y > o.yb + 0.02), 1.4, 1.425, 1.447, 1.468, 1.49, o.yt || 1.508];
  const rings = ys.map((y) => {
    const b = body(Math.max(y, 0.8)), e = typeof o.ease === 'function' ? o.ease(y) : o.ease, gap = o.gap ? o.gap(y) : 0;
    return { c: [0, y, b.cz + (o.dz || 0)], rx: b.hw + e * (o.loose ? lerp(1, 0.4, sstep(1.0, 1.25, y)) : 0.4) + (o.loose ? 0.016 * sstep(1.06, 0.96, y) : 0) + (o.shoulder || 0) * sstep(1.385, 1.425, y) * sstep(1.478, 1.44, y), rz: b.hd + e, n: lerp(2.45, 2.0, sstep(1.3, 1.42, y)), v: (y - TOP.TY0) / (TOP.TY1 - TOP.TY0), w: torsoW(y), gap, fl: o.fl ? (t) => o.fl(y, t) : 0 };
  });
  if (!o.noNeck) { const b = body(1.52); rings.push({ ...rings[rings.length - 1], c: [0, (o.yt || 1.508) + 0.003, b.cz], rx: 0.089, rz: 0.078, n: 2 }); }
  if (o.hemIn) { const r0 = rings[0]; rings.unshift({ ...r0, c: [0, r0.c[1] + 0.015, r0.c[2]], rx: r0.rx - 0.012, rz: r0.rz - 0.012 }, { ...r0, c: [0, r0.c[1] - 0.001, r0.c[2]] }); }
  return g[o.gap ? 'loftOpen' : 'loft'](rings, { seg: o.seg || 24, region: o.region || TOP.TORSO, uFn: o.uFn, post: (p) => { p[1] -= 0.026 * sstep(1.45, 1.5, p[1]) * sstep(0.03, -0.06, p[2]); },
    wfn: (p, t, w) => { const k = 0.6 * sstep(0.15, 0.22, Math.abs(p[0])) * sstep(1.33, 1.4, p[1]); return k > 0.01 ? [W('chest', 1 - k), W(p[0] > 0 ? 'armR' : 'armL', k)] : w; } });
}

// ---------- sleeves ----------
function sleeves(g, o) {
  const v0 = g.count, i0 = g.idx.length, yEnd = o.yEnd ?? 0.9, sv = (y) => 0.1 + 0.9 * (y - TOP.SY0) / (TOP.SY1 - TOP.SY0);
  const ys = [1.452, 1.443, 1.428, 1.408, 1.38, 1.33, 1.26, 1.205, 1.155, 1.11, 1.05, 0.98, 0.93, 0.9].filter((y) => y > yEnd + 0.012); ys.push(yEnd);
  const aw = (y) => y >= 1.45 ? [W('chest', 0.62), W('armR', 0.38)] : y >= 1.42 ? [W('chest', 0.4), W('armR', 0.6)] : y > 1.39 ? [W('chest', 0.15), W('armR', 0.85)] : (() => { const t = sstep(1.205, 1.105, y); return [W('armR', 1 - t), W('foreR', t)]; })();
  const rings = ys.map((y) => { const e = typeof o.ease === 'function' ? o.ease(y) : o.ease, r = (armR(Math.min(y, 1.43)) + e) * (y > 1.45 ? 0.2 : y > 1.44 ? 0.46 : y > 1.42 ? 0.7 : y > 1.4 ? 0.88 : y > 1.37 ? 0.97 : 1); return { c: [AX - 0.02 * sstep(1.38, 1.452, y) + (o.drop || 0) * sstep(1.3, 1.46, y), y, 0.015], rx: r, rz: r * 1.04, v: sv(y), w: aw(y), fl: (o.flut || 0) * sstep(1.45, 1.25, y) }; });
  const last = rings[rings.length - 1], w = last.w, r = last.rx;
  if (o.cuff === 'roll') { const h = 0.045, t = 0.009; rings.pop(); rings.push({ ...last, c: [last.c[0], yEnd + h, 0.015] }, { c: [last.c[0], yEnd + h + 0.004, 0.015], rx: r + t, rz: r + t, v: 0.07, w }, { c: [last.c[0], yEnd + h * 0.5, 0.015], rx: r + t + 0.002, rz: r + t + 0.002, v: 0.035, w }, { c: [last.c[0], yEnd, 0.015], rx: r + t, rz: r + t, v: 0.0, w }, { c: [last.c[0], yEnd + 0.006, 0.015], rx: r - 0.004, rz: r - 0.004, v: 0.0, w }); }
  else if (o.cuff === 'rib') { const rc = armR(yEnd) + 0.008; rings.pop(); rings.push({ ...last, c: [last.c[0], yEnd + 0.06, 0.015] }, { c: [last.c[0], yEnd + 0.052, 0.015], rx: rc + 0.003, rz: rc + 0.003, v: 0.07, w }, { c: [last.c[0], yEnd, 0.015], rx: rc, rz: rc, v: 0.0, w }, { c: [last.c[0], yEnd + 0.004, 0.015], rx: rc - 0.006, rz: rc - 0.006, v: 0.0, w }); }
  else rings.push({ ...last, c: [last.c[0], yEnd - 0.001, 0.015] }, { ...last, c: [last.c[0], yEnd + 0.01, 0.015], rx: r - 0.008, rz: r - 0.008 });
  g.loft(rings, { seg: 12, region: o.region || TOP.SLEEVE, rot: Math.PI / 2, capStart: true });
  g.mirror(v0, i0, RL);
}

// ---------- collars ----------
const neckW = [W('chest', 0.7), W('neck', 0.3)];
function collarPoint(g, o) { // fold-down collar, open at the front
  const gap = o.gap ?? 0.05, e = o.e ?? 0.008, leaf = o.leaf ?? 0.042, reg = o.region || TOP.COLLAR;
  const front = (t) => sstep(0.2, 0.0, Math.abs(t - 0.5) - gap);              // 1 near the opening ends
  const yb = (t) => lerp(o.yFront ?? 1.462, o.yBack ?? 1.518, sstep(0, 1, Math.abs(t - 0.5) * 2));
  const mk = (k) => ({ c: [0, 0, 0.038], rx: 0.079 + e + (k === 2 ? leaf * 0.62 : k === 1 ? -0.003 : 0.004), rz: 0.074 + e + (k === 2 ? leaf * 0.5 : k === 1 ? -0.003 : 0.004), v: k === 0 ? 0 : k === 1 ? 0.42 : 1, w: neckW, gap, k });
  g.loftOpen([mk(0), mk(1), mk(2)], { seg: 20, region: reg, flip: o.flip, post: (p, t, r) => {
    const fn = front(t), base = yb(t);
    if (r.k === 0) p[1] = base; else if (r.k === 1) p[1] = base + lerp(0.034, 0.022, fn) + (o.stand || 0);
    else { p[1] = base + lerp(0.034, 0.022, fn) - leaf * lerp(1.0, 1.2, fn) - (o.point ?? 0.03) * fn * fn; p[2] -= (o.pointFwd ?? 0.012) * fn; p[0] *= 1 + (o.spread ?? 0.1) * fn; }
  } });
}
function collarBand(g, o) { // stand / rib / roll-neck band
  const e = o.e ?? 0.006, h = o.h ?? 0.03, y0 = o.y0 ?? 1.495, gap = o.gap || 0, reg = o.region || TOP.COLLAR, th = o.th ?? 0.006;
  const mk = (dy, de, v, tilt = 1) => ({ c: [0, y0 + dy, 0.04 - dy * 0.12], rx: (0.083 + e + de) * (o.rxm || 1), rz: 0.074 + e + de, v, w: dy > 0.03 ? [W('chest', 0.35), W('neck', 0.65)] : neckW, gap });
  g[gap ? 'loftOpen' : 'loft']([mk(-0.012, 0.012, 0), mk(h * 0.5, th * 0.4, 0.4), mk(h, 0, 0.8), mk(h + 0.002, -th, 0.9), mk(h * 0.6, -th * 1.3, 1)], { seg: 20, region: reg, post: o.post || ((p) => { p[1] -= (o.frontDrop ?? 0.028) * sstep(0.05, -0.05, p[2]); }) });
}
function tubePath(g, pts, rx, rz, region, w, seg = 8, caps = true) {
  const rings = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...T); T = T.map((v) => v / l);
    let ux = [T[2], 0, -T[0]]; let ul = Math.hypot(...ux); if (ul < 0.2) { ux = [1, 0, 0]; ul = 1; } ux = ux.map((v) => v / ul);
    const uz = [T[1] * ux[2] - T[2] * ux[1], T[2] * ux[0] - T[0] * ux[2], T[0] * ux[1] - T[1] * ux[0]];
    const k = i / (pts.length - 1);
    return { c: p, ux, uz, rx: typeof rx === 'function' ? rx(k) : rx, rz: typeof rz === 'function' ? rz(k) : rz, v: k, w: typeof w === 'function' ? w(p) : w };
  });
  g.loft(rings, { seg, region, capStart: caps, capEnd: caps });
}

// ---------- the top garment ----------
export function buildTop(s) {
  const g = new Geo(), t = s.top, inn = s.inner;
  // inner layer (tee / shirt / roll-neck) : seen at the neck and in an open front
  if (inn) {
    const ie = inn.kind === 'roll' ? 0.012 : 0.006;
    torso(g, { ease: ie, yb: t.kind === 'shirt' ? 1.3 : (inn.yb ?? 0.99), yt: 1.505, region: TOP.INNER, seg: 16, rows: 5, uFn: (u) => u });
    if (inn.kind === 'tee') collarBand(g, { region: [TOP.INNER[0], TOP.INNER[1], TOP.INNER[2], TOP.INNER[1] + 0.03], h: 0.014, e: 0.004, y0: 1.5, th: 0.004, post: (p) => { p[1] -= 0.024 * sstep(0.05, -0.05, p[2]); } });
    if (inn.kind === 'shirt') collarPoint(g, { region: [TOP.INNER[0], TOP.INNER[1], TOP.INNER[2], TOP.INNER[1] + 0.05], gap: 0.045, e: 0.005, leaf: 0.036, yFront: 1.462, yBack: 1.518 });
    if (inn.kind === 'roll') collarBand(g, { region: [TOP.INNER[0], TOP.INNER[1], TOP.INNER[2], TOP.INNER[1] + 0.06], h: 0.07, e: 0.004, y0: 1.5, th: 0.012, rxm: 0.93 });
  }
  const open = t.open || 0, hem = t.hem ?? 1.02;
  const gap = open ? (y) => open * lerp(0.25, 1, sstep(hem, hem + 0.12, y)) * lerp(1, t.openTop ?? 1.6, sstep(1.25, 1.5, y)) : null;
  const ease = (y) => (t.ease ?? 0.02) * (t.tucked ? lerp(0.3, 1.25, sstep(1.02, 1.1, y)) * lerp(1, 0.75, sstep(1.2, 1.4, y)) : 1) * lerp(1, 0.55, sstep(1.4, 1.5, y)) + (t.hemTight ? -t.hemTight * sstep(hem + 0.09, hem, y) : 0);
  torso(g, { ease, yb: hem, gap, hemIn: !t.tucked, loose: !t.tucked, dz: 0, shoulder: t.sleeves === 'none' ? 0.012 : 0.014 + (t.sleeveEase ?? 0.016) * 0.5, fl: t.flut ? (y, u) => t.flut * sstep(1.32, hem, y) * (0.4 + 0.6 * Math.abs(Math.cos(Math.PI * u))) : null });
  if (t.sleeves !== 'none') sleeves(g, { ease: (y) => (t.sleeveEase ?? 0.016) * lerp(1, 1.08, sstep(1.25, 1.42, y)), yEnd: t.sleeves === 'rolled' ? 1.055 : 0.905, cuff: t.sleeves === 'rolled' ? 'roll' : (t.cuff || 'plain'), drop: t.drop || 0, flut: (t.flut || 0) * 0.5 });
  else if (inn) sleeves(g, { ease: 0.012, yEnd: 0.905, cuff: 'rib', region: TOP.SLEEVE });
  // collar
  const c = t.collar;
  if (c === 'point') collarPoint(g, { gap: t.collarGap ?? 0.06, e: t.collarE ?? 0.012, leaf: t.leaf ?? 0.044, point: t.point ?? 0.03, spread: t.spread ?? 0.12, yFront: t.collarYF ?? 1.46 });
  else if (c === 'rib') collarBand(g, { h: 0.04, e: 0.016, th: 0.008, gap: open * 1.2, y0: 1.492 });
  else if (c === 'stand') collarBand(g, { h: 0.05, e: 0.014, th: 0.005, gap: 0.03, y0: 1.492 });
  else if (c === 'shawl') { // thick rolled shawl collar running down the front edges
    const pts = [], N = 26;
    for (let i = 0; i <= N; i++) { const s2 = i / N * 2 - 1, a = Math.abs(s2), sg = Math.sign(s2) || 1;      // right front bottom -> back of neck -> left front bottom
      if (a < 0.38) { const ph = a / 0.38 * 1.95; pts.push([sg * Math.sin(ph) * 0.088, 1.538 - 0.05 * (a / 0.38) ** 1.4, 0.04 + Math.cos(ph) * 0.082]); }
      else { const y = lerp(1.455, 1.13, (a - 0.38) / 0.62), b = body(y), e = ease(y), tt = 0.5 - gap(y) - 0.012, an = Math.PI / 2 - 2 * Math.PI * tt, nn = lerp(2.45, 2.05, sstep(1.3, 1.46, y));
        const ca = Math.cos(an), sa = Math.sin(an); pts.push([sg * Math.pow(Math.abs(ca), 2 / nn) * (b.hw + e * 0.5) * 1.03, y - 0.034 * sstep(1.45, 1.5, y), b.cz + Math.sign(sa) * Math.pow(Math.abs(sa), 2 / nn) * (b.hd + e) * 1.06]); } }
    tubePath(g, pts, (k) => 0.032 * lerp(0.3, 1, Math.sin(k * Math.PI) ** 0.4), 0.015, TOP.COLLAR, (p) => p[1] > 1.4 ? neckW : torsoW(p[1]), 8);
  } else if (c === 'hood') {
    const pts = []; for (let i = 0; i <= 12; i++) { const a = (i / 12 - 0.5) * 3.6; pts.push([Math.sin(a) * 0.105, 1.5 + 0.012 * Math.cos(a), 0.045 + Math.cos(a) * 0.085]); }
    tubePath(g, pts, (k) => 0.042 * lerp(0.35, 1, Math.sin(k * Math.PI) ** 0.6), (k) => 0.05 * lerp(0.4, 1, Math.sin(k * Math.PI) ** 0.6), TOP.COLLAR, [W('chest', 0.85), W('neck', 0.15)], 8);
    collarBand(g, { h: 0.045, e: 0.02, th: 0.005, gap: 0.035, y0: 1.49, region: TOP.EXTRA });
  }
  if (s.bandana) {
    const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; pts.push([Math.sin(a) * 0.082, 1.528 - 0.022 * (0.5 - 0.5 * Math.cos(a)) , 0.036 + Math.cos(a) * 0.074]); }
    tubePath(g, pts, 0.011, 0.02, TOP.EXTRA, [W('chest', 0.4), W('neck', 0.6)], 6, false);
    g.loft([{ c: [0, 1.505, -0.04], rx: 0.02, rz: 0.012, v: 0, w: neckW }, { c: [0.004, 1.47, -0.052], rx: 0.03, rz: 0.008, v: 0.5, w: neckW }, { c: [0.008, 1.43, -0.06], rx: 0.004, rz: 0.003, v: 1, w: [W('chest', 1)] }], { seg: 6, region: TOP.EXTRA, capStart: true, capEnd: true });
  }
  return g.build();
}

// ---------- trousers + belt + footwear ----------
export function buildBottom(s) {
  const g = new Geo(), b = s.bottom, wd = b.width ?? 1, hem = b.hem ?? 0.105;
  // pelvis
  const pv = (y) => (y - BOT.PY0) / (BOT.PY1 - BOT.PY0);
  const pw = (p, t, w) => { const k = 0.5 * sstep(0.94, 0.86, p[1]) * sstep(0.03, 0.09, Math.abs(p[0])); return k > 0 ? [W('hips', 1 - k), W(p[0] > 0 ? 'thighR' : 'thighL', k)] : w; };
  const pr = [[1.038, .159, .112], [1.0, .167, .117], [0.95, .179, .118], [0.9, .184, .104], [0.86, .178, .094], [0.83, .13, .08], [0.812, .06, .045]].map(([y, hw, hd]) => ({ c: [0, y, 0.016], rx: hw - 0.012, rz: hd - 0.008, n: 2.6, v: pv(y), w: [W('hips', 1)] }));
  g.loft(pr, { seg: 24, region: BOT.PELVIS, wfn: pw, capEnd: true });
  // belt
  if (s.belt !== false) g.loft([[1.036, 0.0015], [1.039, 0.0065], [1.004, 0.0065], [1.0, 0.0015]].map(([y, e], i) => { const bb = body(y); return { c: [0, y, bb.cz], rx: bb.hw + 0.006 + e, rz: bb.hd + 0.006 + e, n: 2.6, v: i / 3, w: [W('hips', 0.85), W('spine', 0.15)] }; }), { seg: 24, region: BOT.BELT });
  // legs
  const v0 = g.count, i0 = g.idx.length, lv = (y) => 0.06 + 0.94 * (y - BOT.LY0) / (BOT.LY1 - BOT.LY0);
  const LEG = [[0.84, .098, .11], [0.76, .094, .104], [0.66, .089, .098], [0.57, .086, .094], [0.505, .085, .093], [0.44, .085, .093], [0.33, .087, .095], [0.22, .09, .098], [hem + 0.03, .092, .1], [hem, .093, .101]];
  const lw = (y) => y > 1.0 ? [W('hips', 0.85), W('spine', 0.15)] : y > 0.95 ? [W('hips', 1)] : y > 0.86 ? (() => { const t = sstep(0.955, 0.86, y); return [W('hips', 1 - t), W('thighR', t)]; })() : (() => { const t = sstep(0.57, 0.44, y); return [W('thighR', 1 - t), W('shinR', t)]; })();
  const tap = (y) => lerp(b.taper ?? 1, 1, sstep(0.45, 0.9, y));
  const hipR = [1.037, 1.0, 0.96, 0.92, 0.88].map((y) => { const bb = body(y), k = lerp(wd, 1, sstep(0.84, 0.98, y)); return { c: [bb.hw / 2 + 0.003 + (k - 1) * 0.01, y, bb.cz], rx: (bb.hw / 2 + 0.006) * k, rz: (bb.hd + 0.005) * lerp(1, 0.94, sstep(0.96, 0.88, y)) * k, n: 2.35, v: lv(y), w: lw(y), y }; });
  const lr = hipR.concat(LEG.filter(([y]) => y >= hem).map(([y, rx, rz]) => { const k = y < 0.8 ? wd * tap(y) : lerp(wd, 1, sstep(0.8, 0.96, y)); return { c: [0.098 + 0.004 * sstep(0.6, 0.1, y) + (k - 1) * 0.01, y, 0.012], rx: rx * k, rz: rz * k, v: lv(y), w: lw(y), y }; }));
  const last = lr[lr.length - 1];
  if (b.cuff) lr.push({ ...last, rx: last.rx + 0.006, rz: last.rz + 0.006, v: 0.05 }, { ...last, c: [last.c[0], hem + b.cuff, last.c[2]], rx: last.rx + 0.007, rz: last.rz + 0.007, v: 0.0 }, { ...last, c: [last.c[0], hem + b.cuff, last.c[2]], rx: last.rx + 0.001, rz: last.rz + 0.001, v: 0.0 });
  if (!b.cuff) lr.push({ ...last, c: [last.c[0], hem - 0.001, last.c[2]] });
  lr.push({ ...last, c: [last.c[0], hem + 0.02, last.c[2]], rx: last.rx - 0.012, rz: last.rz - 0.012, v: lv(hem) });
  const cargo = b.cargo ? (p, t, r) => { if (!r.y) return; const m = sstep(0.1, 0.02, Math.abs(t - 0.25) - 0.07) * sstep(0.04, 0.0, Math.abs(r.y - 0.66) - 0.09); p[0] += 0.012 * m; } : null;
  g.loft(lr, { seg: 16, region: BOT.LEG, post: cargo, capStart: true });
  // footwear (right foot, mirrored)
  const sh = s.shoes || 'lug', low = sh === 'loafer';
  const fx = 0.1, FW = [W('footR', 1)];
  const F = (low ? [[0.086, .012, .03], [0.078, .03, .062], [0.05, .037, .07], [0.0, .041, .066], [-0.05, .045, .058], [-0.10, .048, .052], [-0.15, .048, .046], [-0.19, .042, .04], [-0.212, .028, .032], [-0.221, .008, .022]]
    : [[0.088, .012, .03], [0.08, .031, .1], [0.05, .041, .132], [0.0, .045, .126], [-0.05, .048, .102], [-0.10, .052, .08], [-0.15, .053, .068], [-0.19, .047, .06], [-0.214, .031, .044], [-0.223, .008, .03]]);
  const sole = low ? 0.018 : 0.03;
  const fr = F.map(([z, hw, h], i) => ({ c: [fx + 0.006 * sstep(0.05, -0.2, z), 0, z], ux: [1, 0, 0], uz: [0, 1, 0], rx: hw, rz: h, v: 0, w: FW, hw, h, i }));
  // custom section: flat-bottomed rounded box; t=0 bottom centre -> around
  const rows = [];
  const SEG = 16;
  for (const r of fr) { const row = []; for (let k = 0; k <= SEG; k++) {
    const sN = k / SEG, a = sN * Math.PI * 2 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    const bot = sa < 0, n = bot ? 5 : 2.3; const ry = bot ? Math.min(sole * 1.6, r.h * 0.5) : r.h - Math.min(sole * 1.6, r.h * 0.5), yc = Math.min(sole * 1.6, r.h * 0.5);
    let x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n) * r.hw * (bot ? 1.04 : 1), y = yc + Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n) * ry;
    if (k === 2 || k === SEG - 2) y = Math.min(sole, r.h * 0.6);
    const u = lerp(BOT.BOOT[0], BOT.BOOT[2], r.i / (fr.length - 1)), v = lerp(BOT.BOOT[1], BOT.BOOT[3], sN <= 0.5 ? sN * 2 : (1 - sN) * 2);
    row.push(g.v([r.c[0] + x, y, r.c[2]], u, v, FW));
  } rows.push(row); }
  for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < SEG; k++) { const a = rows[j][k], bq = rows[j][k + 1], c = rows[j + 1][k], d = rows[j + 1][k + 1]; g.idx.push(a, c, bq, bq, c, d); }
  { const a = g.v([fx, 0.02, 0.09], BOT.BOOT[0], BOT.BOOT[1], FW), z = g.v([fx + 0.006, 0.02, -0.226], BOT.BOOT[2], BOT.BOOT[1], FW); for (let k = 0; k < SEG; k++) { g.idx.push(a, rows[0][k], rows[0][k + 1]); g.idx.push(z, rows[rows.length - 1][k + 1], rows[rows.length - 1][k]); } }
  // shaft / sock
  const top = sh === 'engineer' ? 0.3 : low ? 0.2 : 0.215, reg = low ? BOT.SOCK : BOT.SHAFT;
  const sr = (low ? [[0.055, .034, .04], [0.1, .033, .037], [top, .04, .043]] : [[0.085, .041, .056], [0.13, .042, .05], [0.17, .044, .05], [top, .047, .052], [top - 0.004, .04, .045]]).map(([y, rx, rz], i, arr) => ({ c: [fx, y, 0.022 + (low ? -0.004 : 0)], rx, rz, v: i / (arr.length - 1), w: y < 0.1 ? FW : [W('footR', 0.35), W('shinR', 0.65)] }));
  g.loft(sr, { seg: 12, region: reg });
  g.mirror(v0, i0, RL);
  return g.build();
}

// ---------- skin: hands (+ forearms when sleeves are rolled) ----------
export function buildSkinParts(s) {
  const g = new Geo(), v0 = 0, i0 = 0, H = JOINTS.handR.slice(1), hw = [W('handR', 1)];
  const rolled = s.top.sleeves === 'rolled';
  const fa = (rolled ? [1.12, 1.07, 1.0, 0.95] : [0.93]).concat([0.905]).map((y) => ({ c: [AX, y, 0.015], rx: armR(y) * (y < 0.92 ? 0.9 : 1), rz: armR(y) * 1.04, v: (1.12 - y) * 3, w: (() => { const t = sstep(1.205, 1.105, y); return [W('armR', 1 - t), W('foreR', t)]; })() }));
  fa.push({ c: [AX, 0.885, 0.015], rx: 0.0185, rz: 0.029, v: 0.75, w: [W('foreR', 0.5), W('handR', 0.5)] });
  // palm (thickness along X, width along Z; thumb side = front)
  for (const [y, rx, rz, cz] of [[0.862, .0165, .036, .011], [0.826, .015, .042, .009], [0.797, .0125, .042, .011], [0.788, .0085, .039, .012]]) fa.push({ c: [AX, y, cz], rx, rz, v: 0.8, w: hw, n: 2.6 });
  g.loft(fa, { seg: 12, region: [0, 0, 1, 1], capEnd: true, uFn: (t) => t * 2 });
  // fingers
  const fing = [[-0.019, [.036, .023, .02], .0098, -0.05], [0.001, [.039, .026, .021], .0101, 0], [0.020, [.036, .024, .02], .0096, 0.04], [0.038, [.029, .018, .017], .0085, 0.1]];
  for (const [z0, len, r, splay] of fing) {
    let p = [AX, 0.7915, z0], ang = 0.1; const rings = []; const A = [W('fAR', 1)], B = [W('fBR', 1)];
    const dir = () => [-Math.sin(ang), -Math.cos(ang), splay * Math.cos(ang)];
    const add = (rr, w) => { const d = dir(), l = Math.hypot(...d); rings.push({ c: p.slice(), uz: [0, 0, 1], ux: [Math.cos(ang), -Math.sin(ang), 0], rx: rr * 0.92, rz: rr, v: 0.9, w }); return d.map((q) => q / l); };
    const step = (L) => { const d = dir(), l = Math.hypot(...d); p = [p[0] + d[0] / l * L, p[1] + d[1] / l * L, p[2] + d[2] / l * L]; };
    add(r * 1.05, [W('handR', 0.5), W('fAR', 0.5)]); step(len[0] * 0.5); add(r, A); step(len[0] * 0.5); ang += 0.1; add(r * 1.04, [W('fAR', 0.5), W('fBR', 0.5)]);
    step(len[1] * 0.5); add(r * 0.93, B); step(len[1] * 0.5); ang += 0.2; add(r * 0.96, B); step(len[2] * 0.55); add(r * 0.86, B); step(len[2] * 0.38); add(r * 0.6, B);
    const tip = p.slice(); step(len[2] * 0.07); rings[rings.length - 1].capC = p;
    g.loft(rings, { seg: 6, region: [0, 0, 1, 1], capEnd: true });
  }
  { // thumb
    const T = JOINTS.thR.slice(1), d = [-0.32, -0.74, -0.59], tw = [W('thR', 1)], rings = [];
    for (const [k, r, w] of [[-0.012, .015, hw], [0.012, .0135, [W('handR', 0.5), W('thR', 0.5)]], [0.034, .0118, tw], [0.056, .0108, tw], [0.078, .0098, tw], [0.094, .0082, tw], [0.103, .005, tw]]) rings.push({ c: [T[0] + d[0] * k, T[1] + d[1] * k, T[2] + d[2] * k], ux: [0.92, -0.39, 0], uz: [-0.2, -0.47, 0.86], rx: r * 0.9, rz: r, v: 0.9, w });
    rings[rings.length - 1].capC = [T[0] + d[0] * 0.107, T[1] + d[1] * 0.107, T[2] + d[2] * 0.107];
    g.loft(rings, { seg: 6, region: [0, 0, 1, 1], capStart: true, capEnd: true });
  }
  g.mirror(v0, i0, RL);
  return g.build();
}
