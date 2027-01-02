// The hours round noon without the hard light of noon: the sun keeps its real direction but stands lower, as in the middle of the afternoon,
// and the light is a little warmer (sky.js). `midday` is 0 up to 11:30 and from 14:30 on, 1 in between, and eases in and out, so nothing jumps.
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, LOW = 31 * Math.PI / 180;
export const midday = (h) => ease(11.5, 12.3, h) * (1 - ease(13.7, 14.5, h));
export function lowerSun(d, h) { // d: unit vector towards the sun
  const m = midday(h); if (!m) return d;
  const el = Math.asin(d.y), e = el + (Math.min(LOW, el) - el) * m, k = Math.cos(e) / Math.cos(el); return d.set(d.x * k, Math.sin(e), d.z * k);
}
