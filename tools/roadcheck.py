# Drivability check: lists stretches of road fully blocked by colliders. Usage: python3 tools/roadcheck.py (start a shot.py server first)
import asyncio, json
from playwright.async_api import async_playwright
JS = r"""
(() => {
  const roads = nan.street.roads, cols = nan.ctx.colliders, out = [];
  const hit = (x, z, r) => {
    for (const c of cols) {
      const dx = x - c.x, dz = z - c.z, cs = Math.cos(c.ry || 0), sn = Math.sin(c.ry || 0);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      const qx = Math.max(-c.hw, Math.min(c.hw, lx)), qz = Math.max(-c.hd, Math.min(c.hd, lz));
      if (Math.hypot(lx - qx, lz - qz) < r) return c;
    }
    return null;
  };
  for (const r of roads) {
    for (let s = 0; s <= r.len; s += 1) {
      const lanes = [0, -Math.min(1.2, r.w / 4), Math.min(1.2, r.w / 4)];
      let blocked = 0, c0 = null;
      for (const off of lanes) { const p = r.at(s, off); const c = hit(p.x, p.z, 0.6); if (c) { blocked++; c0 = c; } }
      if (blocked === lanes.length) { const p = r.at(s, 0); out.push({ road: r.name, s: Math.round(s), x: +p.x.toFixed(1), z: +p.z.toFixed(1), col: c0 && { x: +c0.x.toFixed(1), z: +c0.z.toFixed(1), hw: c0.hw, hd: c0.hd, tag: c0.tag || '' } }); }
    }
  }
  const pts = []; for (const o of out) { const l = pts[pts.length - 1]; if (!l || l.road !== o.road || o.s - l.s2 > 2) pts.push({ ...o, s2: o.s }); else l.s2 = o.s; }
  return JSON.stringify({ roads: roads.map((r) => r.name + ':' + Math.round(r.len)), blocked: pts });
})()
"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = await b.new_page(viewport={'width':400,'height':300})
    await pg.goto('http://127.0.0.1:8790/index.html?hour=9&q=low'); await pg.wait_for_timeout(15000)
    r = json.loads(await pg.evaluate(JS)); print(r['roads'])
    for o in r['blocked']: print(o)
    await b.close()
asyncio.run(main())
