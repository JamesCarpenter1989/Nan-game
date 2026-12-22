// Head shape: an analytic "skull + neck" radial surface, then a list of sculpting brushes.
// Head space: centimetres, origin on the eye line at the head's vertical axis, +Z = face front, +Y up, +X = HIS left.
import { clamp, lerp, sstep, smax, table, spline } from './util.js';

export const Y0 = -23.5, Y1 = 11.5, VS = 0.86;          // texture v range (main area uses v 0..VS)
export const EYE = { x: 3.2, y: 0.0, z: 6.86, r: 1.2, a: 1.4 };
export const DEG = Math.PI / 180;

const gU = (t) => t + 0.2 * Math.sin(Math.PI * t);
export const U = (th) => 0.5 + 0.5 * Math.sign(th) * gU(Math.abs(th) / Math.PI);
export const V = (y) => VS * (y - Y0) / (Y1 - Y0);
export function invU(u) { // -> theta
  const g = Math.abs(2 * u - 1); let a = 0, b = 1;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (gU(m) < g) a = m; else b = m; }
  return (u < 0.5 ? -1 : 1) * (a + b) / 2 * Math.PI;
}
export const invV = (v) => Y0 + v / VS * (Y1 - Y0);

// horizontal sections: y, half width, front depth, back depth
const SEC = [[-14.3, 3.3, 8.75, 5], [-12.6, 4.27, 9.25, 5], [-11.0, 4.85, 9.25, 5.2], [-9, 5.48, 9.4, 5.6], [-7, 6.11, 9.55, 6.6], [-4.5, 6.6, 9.6, 7.9], [-2, 6.89, 9.4, 9.1], [0, 7.03, 9.25, 9.8], [1.5, 7.23, 9.5, 10.1], [3, 7.32, 9.6, 10.2]];
function section(y) {
  if (y >= 3) { const k = Math.sqrt(Math.max(1e-4, 1 - ((y - 3) / 8.2) ** 2)); return [7.32 * k, 9.6 * k, 10.2 * k]; }
  return [spline(SEC, y, 1), spline(SEC, y, 2), spline(SEC, y, 3)];
}
const JAWB = [[0, -12.6], [35, -12.2], [70, -10.8], [90, -9.6], [110, -8.0], [130, -7.0], [180, -6.6]];
export const jawBottom = (aDeg) => table(JAWB, aDeg);
function headR(th, y) {
  const [w, f, b] = section(Math.max(y, -14.3)); const s = Math.abs(Math.sin(th)), c = Math.cos(th);
  const d = c >= 0 ? f : b, n = c >= 0 ? 2.45 : 2.2;
  let r = 1 / Math.pow(Math.pow(s / w, n) + Math.pow(Math.abs(c) / d, n), 1 / n);
  const yb = jawBottom(Math.abs(th) / DEG);
  return r * Math.sqrt(clamp((y - yb) / 1.5 + 1));
}
function neckR(th, y) {
  if (y > -2.5) return 0;
  const zc = -1.3 + (y + 10) * 0.2, s = Math.sin(th);
  const fl = Math.min(7.6, Math.max(0, -13.5 - y));
  const R = (5.9 + fl * fl * (0.012 + 0.07 * s * s)) * sstep(-2.5, -4.6, y);
  const dc = zc * Math.cos(th);
  return dc + Math.sqrt(Math.max(0, dc * dc - zc * zc + R * R));
}
export function baseR(th, y) { return smax(headR(th, y), neckR(th, y), 0.55); }
export function basePoint(th, y) { const r = baseR(th, y); return [r * Math.sin(th), y, r * Math.cos(th)]; }

// eye opening (front projection, x mirrored): returns [yLower, yUpper] or null
export function eyeLids(ax) {
  const t = (ax - EYE.x) / EYE.a; if (Math.abs(t) >= 1) return null;
  const tm = t + 0.12 * (1 - t * t);                       // upper-lid peak shifted towards the nose
  const yu = EYE.y + 0.45 * Math.pow(1 - tm * tm, 0.72) + 0.07 * t;
  const yl = EYE.y - 0.29 * Math.pow(1 - t * t, 0.9) + 0.07 * t;
  return [yl, yu];
}
export const mouthY = (x) => -7.5 + 0.055 * x * x;         // lip line, lifting at the corners (half smile)
export const lipTop = (x) => { const k = clamp(1 - (x / 2.55) ** 2); return mouthY(x) + 0.34 * Math.pow(k, 0.7) * (1 - 0.2 * Math.exp(-((x / 0.32) ** 2))); };
export const lipBot = (x) => { const k = clamp(1 - (x / 2.3) ** 2); return mouthY(x) - 0.66 * Math.pow(k, 0.62); };

const NOSE_A = [[-6.0, 0], [-5.45, 0.12], [-5.2, 1.1], [-4.9, 2.2], [-4.4, 2.72], [-3.6, 2.5], [-2.3, 1.92], [-1.1, 1.22], [0, 0.56], [1, 0.16], [2.2, 0]];
const NOSE_S = [[-5.5, 1.1], [-4.3, 1.04], [-3.3, 0.9], [-2, 0.76], [0, 0.66], [1.5, 0.95]];

// Sculpt brushes. p = [x,y,z] on the base surface -> displaced point (eye opening NOT yet cut).
export function sculpt(p) {
  const sg = p[0] < 0 ? -1 : 1; const x = Math.abs(p[0]), y = p[1]; let z = p[2];
  const front = sstep(1.5, 5, z);
  const G = (cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  const G3 = (cx, cy, cz, sx, sy, sz) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2 + ((z - cz) / sz) ** 2));
  let dx = 0, dy = 0, dz = 0;
  if (front > 0) {
    dz += 0.5 * G(2.9, 1.5, 2.5, 0.75);                    // brow ridge
    dz += 0.36 * G(0, 1.9, 1.2, 0.9);                      // glabella
    dz += 0.3 * G(0, 5.0, 5, 2.4);                          // upright forehead
    dz -= 1.08 * G(3.3, -0.05, 1.75, 1.1);                 // orbit
    dz -= 0.30 * G(1.75, -0.4, 0.55, 0.95);                 // hollow beside the nose root
    dz -= 0.12 * G(2.7, -1.3, 1.3, 0.38);                   // tear trough
    dz += 0.6 * G(4.0, -3.3, 2.1, 1.7);                   // cheek apple (smile)
    dz += 0.18 * G(5.0, -6.0, 1.9, 2.3);                     // full lower cheek
    // nose
    dz += spline(NOSE_A, y, 1) * Math.exp(-((x / spline(NOSE_S, y, 1)) ** 2));
    dz += 0.2 * G(0, -4.4, 1.0, 0.75);                     // rounded tip
    const al = G(1.45, -4.6, 0.52, 0.52); dz += 0.62 * al; dx += 0.12 * al;   // alae
    const np = G(0.82, -5.08, 0.3, 0.2); dz -= 0.5 * np; dy += 0.16 * np;  // nostrils
    dz -= 0.2 * G(2.05, -4.25, 0.24, 0.5);                   // alar crease
    // mouth
    const ym = mouthY(x);
    dz += 0.42 * G(0, -7.35, 2.7, 1.8);                       // muzzle
    dz -= 0.07 * G(0, -6.0, 0.28, 0.5);                   // philtrum
    dz += 0.09 * Math.exp(-(((y - ym - 0.2) / 0.2) ** 2)) * sstep(2.5, 1.5, x);
    dz += 0.16 * Math.exp(-(((y - ym + 0.42) / 0.36) ** 2)) * sstep(2.2, 0.9, x);
    dz -= 0.15 * Math.exp(-(((y - ym) / 0.1) ** 2)) * sstep(2.95, 2.45, x);
    dz -= 0.3 * G(2.7, mouthY(2.7), 0.36, 0.36);            // corners tucked in
    dz -= 0.3 * G(0, -9.3, 1.5, 0.5);                     // under-lip groove
    dz += 0.8 * G(0, -11.8, 1.9, 1.5);                   // chin
    { // nasolabial fold: distance to segment
      const ax = 2.1, ay = -4.5, bx = 3.3, by = -7.9; const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      const d2 = (x - ax - (bx - ax) * t) ** 2 + (y - ay - (by - ay) * t) ** 2; dz -= 0.15 * Math.exp(-d2 / 0.1);
    }
    dz += 0.3 * G(0, -16.6, 1.0, 1.3);                     // adam's apple
    dx *= front; dy *= front; dz *= front;
  }
  dx += 0.26 * G3(6.4, -1.8, 4.2, 1.6, 1.3, 3);             // zygomatic arch
  dx -= 0.34 * G3(7.0, 2.6, 5.0, 1.6, 2.2, 2.6);            // temple
  dx += 0.28 * G3(5.5, -8.8, 1.2, 1.4, 1.6, 2.4);           // jaw angle
  dx -= 0.25 * G3(7.2, -1.0, -0.8, 1.0, 2.6, 1.5);          // flat seat for the ear
  let X = x + dx, Y = y + dy, Z = z + dz;
  // eyelids bulge over the eyeball
  const ex = X - EYE.x, ey = Y - EYE.y, rr = 1.33 * 1.33 - ex * ex - ey * ey;
  if (rr > 0 && front > 0.5) Z = smax(Z, EYE.z + Math.sqrt(rr), 0.16) - 0.02;
  return [sg * X, Y, Z];
}
export function surf(th, y) { return sculpt(basePoint(th, y)); }
// front-projection lookup: head-space (x, y) on the face -> surface point (solves for theta)
export function frontPoint(x, y) {
  let t = Math.atan2(x, 9.3), p;
  for (let i = 0; i < 10; i++) { p = surf(t, y); t += (x - p[0]) / Math.max(4, p[2]); }
  return surf(t, y);
}

// ---- hairline (lowered, fuller) : hair grows above hl(|theta| in degrees) ----
const HL = [[0, 5.7], [20, 5.8], [38, 6.1], [48, 5.2], [56, 3.2], [62, 0.6], [69, -2.4], [77, -2.7], [80.5, 1.7], [92, 2.5], [105, 2.1], [109, -1.5], [117, -4.6], [130, -5.8], [180, -6.3]];
export const hairline = (aDeg) => table(HL, aDeg);

// ---- beard density over (|theta| deg, y) ----
const BTOP = [[0, -5.2], [12, -5.25], [17, -5.7], [22, -5.85], [35, -5.6], [50, -5.0], [62, -4.2], [72, -3.0], [82, -1.4]];
export function beardDensity(a, y) {
  if (a > 100 || y > -1 || y < -16) return 0;
  const top = table(BTOP, a), bot = jawBottom(a) - 1.5;
  const soft = lerp(0.4, 1.5, sstep(18, 45, a));                                     // cheeks fade in gently
  let d = sstep(top + 0.15, top - soft, y) * sstep(bot - 0.5, bot + 1.1, y);       // soft neckline
  d *= 1 - sstep(a < 84 ? 80 : 84, 88, a) * sstep(-6.2, -5.2, y);                   // stop in front of the ear
  d *= 1 - sstep(90, 98, a);
  if (d <= 0) return 0;
  const x = 9.7 * Math.sin(Math.min(a, 40) * DEG);
  if (x < 2.75) { // lips
    const up = lipTop(x) + 0.05, lo = lipBot(x) - 0.08;
    d *= 1 - sstep(lo - 0.1, lo + 0.08, y) * sstep(up + 0.1, up - 0.08, y) * sstep(2.75, 2.5, x);
  }
  d *= 1 - 0.45 * Math.exp(-(((x - 2.1) / 0.55) ** 2 + ((y + 8.8) / 0.6) ** 2));    // thinner below the mouth corners
  d *= 1 - 0.16 * Math.exp(-((x / 0.28) ** 2 + ((y + 6.0) / 0.45) ** 2));              // philtrum
  const mo = sstep(3.6, 2.8, x) * sstep(mouthY(x) - 0.25, mouthY(x) + 0.1, y);           // moustache zone: as full as the jaw
  d *= lerp(lerp(0.62, 1, sstep(-6, -9.5, y)), 0.98, mo);                                             // cheeks lighter than chin and jaw
  d *= lerp(1, 0.55, sstep(62, 80, a) * sstep(-4.5, -2.5, y));                       // faded sideburn join
  return d;
}

export function texPoint(u, v) {
  const th = invU(u), y = invV(v); let t = th, p;
  for (let i = 0; i < 6; i++) { p = surf(t, y); let d = th - Math.atan2(p[0], p[2]); d = Math.atan2(Math.sin(d), Math.cos(d)); t += d; }
  return surf(t, y);
}
