"""Headless screenshot tool. Usage:
  python3 tools/shot.py OUT.png "QUERY" [wait_ms] [js_to_eval_before_shot] [WxH]
  e.g. python3 tools/shot.py /tmp/a.png "hour=9" 8000 "nan.bike.place(0,-250,0)" 412x860
Serves the repo on a local port (started automatically), prints console errors and fps info."""
import asyncio, sys, subprocess, socket, time, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def port_open(p):
    s = socket.socket(); r = s.connect_ex(('127.0.0.1', p)); s.close(); return r == 0
PORT = 8790
if not port_open(PORT):
    subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
from playwright.async_api import async_playwright
async def main():
    out = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else ''
    wait = int(sys.argv[3]) if len(sys.argv) > 3 else 8000
    js = sys.argv[4] if len(sys.argv) > 4 else ''
    w, h = (int(v) for v in (sys.argv[5] if len(sys.argv) > 5 else '900x560').split('x'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': w, 'height': h})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') and 'GL Driver' not in m.text and 'favicon' not in m.text else None)
        pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html?' + q)
        await pg.wait_for_timeout(wait)
        if js:
            await pg.evaluate(js); await pg.wait_for_timeout(2500)
        info = await pg.evaluate("window.nan ? JSON.stringify({calls: nan.ctx.renderer.info.render.calls, tris: nan.ctx.renderer.info.render.triangles, geoms: nan.ctx.renderer.info.memory.geometries, tex: nan.ctx.renderer.info.memory.textures}) : 'no nan'")
        await pg.screenshot(path=out)
        print('info', info); print('\n'.join(logs[:40]))
        await b.close()
asyncio.run(main())
