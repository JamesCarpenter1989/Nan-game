// Asks for the newest version of each file and hands it straight over. It used to save its own second copy of every file first;
// with 900 MB of town that jammed and the game sat at 0. The browser's normal cache keeps the files that have not changed.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); caches.keys().then((k) => k.filter((n) => n.startsWith('nan-')).forEach((n) => caches.delete(n).catch(() => {}))).catch(() => {}); });
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return; e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => fetch(e.request.url, { cache: 'force-cache', credentials: 'same-origin' }))); });
