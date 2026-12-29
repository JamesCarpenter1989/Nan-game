// Two jobs. When Nan is kept on this phone (hyper/keep.js), every file comes from there, all of one version, signal or not.
// Otherwise it only looks after the game's code: the newest version, asked for again if the line drops.
const ROOT = new URL('../', self.location).pathname, BOX = 'town-files', AT = ROOT + 'hyper/_kept/'; let now = null;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () => { caches.keys().then((k) => k.filter((n) => n.startsWith('nan-')).forEach((n) => caches.delete(n).catch(() => {}))).catch(() => {}); }); // no claim: a page that began on the web's files stays on them
const active = () => (now ||= caches.open(BOX).then((b) => b.match(AT + 'active')).then((r) => (r ? r.json() : null)).catch(() => null));
const code = async (url) => { for (let i = 0; ; i++) { try { return await fetch(url, { cache: ['no-cache', 'no-cache', 'reload', 'force-cache'][i], credentials: 'same-origin' }); } catch (e) { if (i > 2) throw e; await new Promise((r) => setTimeout(r, 400 * (i + 1))); } } };
self.addEventListener('fetch', (e) => { const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(ROOT) || u.searchParams.has('h') || u.pathname.endsWith('/files.json')) return;
  if (q.mode === 'navigate') now = null; let p = decodeURIComponent(u.pathname.slice(ROOT.length)); if (p === 'hyper' || p.endsWith('/')) p = p.replace(/\/?$/, '/') + 'index.html';
  e.respondWith((async () => { const a = await active(), f = a?.files[p]; if (f) { const r = await caches.open(BOX).then((b) => b.match(AT + f[1])).catch(() => null); if (r) return r; } return /\.js$/.test(u.pathname) ? code(q.url) : fetch(q); })()); });
