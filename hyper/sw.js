// Only looks after the game's code: asks for the newest version, and asks again if the line drops. Everything else is fetched by the page itself (index.html), which retries on its own.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); caches.keys().then((k) => k.filter((n) => n.startsWith('nan-')).forEach((n) => caches.delete(n).catch(() => {}))).catch(() => {}); });
const code = async (url) => { for (let i = 0; ; i++) { try { return await fetch(url, { cache: ['no-cache', 'no-cache', 'reload', 'force-cache'][i], credentials: 'same-origin' }); } catch (e) { if (i > 2) throw e; await new Promise((r) => setTimeout(r, 400 * (i + 1))); } } };
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url); if (e.request.method === 'GET' && u.origin === location.origin && /\.js$/.test(u.pathname)) e.respondWith(code(e.request.url)); });
