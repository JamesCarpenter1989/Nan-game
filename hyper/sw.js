// Always asks for the newest files first and keeps a copy, so the game also opens without a signal.
const BOX = 'nan-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('nan-') && n !== BOX).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
const tag = (r) => r && (r.headers.get('etag') || r.headers.get('last-modified'));
async function get(req) {
  const box = await caches.open(BOX), key = new URL(req.url); key.search = ''; key.hash = '';
  try {
    const r = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (r.status === 200) { const old = await box.match(key.href); if (!old || tag(old) !== tag(r)) { const c = r.clone(); await box.put(key.href, c).catch(() => {}); } }
    return r;
  } catch (e) { const old = await box.match(key.href); if (old) return old; throw e; }
}
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url); if (e.request.method === 'GET' && u.origin === location.origin && !e.request.headers.has('range')) e.respondWith(get(e.request)); });
