// The second address, for the big files (hyper/assets). GitHub's site may hold 1 GB; these files go to Cloudflare, each under its own fingerprint, so a file never changes at its address.
// node tools/far.mjs make <site folder> <out folder> [live files.json address]   after tools/files.mjs <site> <far>: gathers what must be there. The files of the version that is live now stay too, for a phone in the middle of that one
// node tools/far.mjs check <site folder>                                         downloads every file from the second address and compares fingerprints
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
const [, , what, R, O, LIVE] = process.argv, L = JSON.parse(fs.readFileSync(path.join(R, 'hyper/files.json'))), hash = (b) => createHash('sha256').update(b).digest('hex').slice(0, 20), sleep = (t) => new Promise((r) => setTimeout(r, t));
if (!L.far) throw new Error('files.json has no far address');
const name = (p, f) => f[1] + '.' + p.split('.').pop(), big = new Map(Object.entries(L.files).filter(([, f]) => f[2]).map(([p, f]) => [name(p, f), [f[0], f[1], p]]));
const each = async (list, n, job) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await job(q.shift()); })); };
const get = async (u, f, tries) => { let why; for (let i = 0; i < tries; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(60000), headers: { origin: 'https://example.org' } }); if (!r.ok) throw new Error('says ' + r.status); if (r.headers.get('access-control-allow-origin') !== '*') throw new Error('is not open to the game'); const b = Buffer.from(await r.arrayBuffer()); if (hash(b) !== f[1]) throw new Error('arrived damaged'); return b; } catch (e) { why = e; await sleep(3000); } } throw new Error(u.split('/').pop() + ' ' + why.message); };
if (what === 'make') {
  const D = path.join(O, 'files/f'); fs.mkdirSync(D, { recursive: true }); let bytes = 0;
  for (const [n, f] of big) { fs.copyFileSync(path.join(R, f[2]), path.join(D, n)); bytes += f[0]; }
  let old = null, kept = 0; if (LIVE) for (let i = 0; i < 4 && !old; i++) { try { const r = await fetch(LIVE + '?t=' + Date.now()); if (!r.ok) throw new Error(r.status); old = await r.json(); } catch (e) { await sleep(2000); } }
  if (LIVE && !old) throw new Error('could not read the list of the live version'); // without it that version's files would be dropped
  if (old?.far) await each(new Map(Object.entries(old.files).filter(([p, f]) => f[2] && !big.has(name(p, f))).map(([p, f]) => [name(p, f), f])), 8, async ([n, f]) => { fs.writeFileSync(path.join(D, n), await get(old.far + n, f, 4)); kept++; });
  fs.writeFileSync(path.join(O, 'files/_headers'), '/f/*\n  Access-Control-Allow-Origin: *\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n');
  fs.writeFileSync(path.join(O, 'wrangler.json'), JSON.stringify({ name: 'nan-files', compatibility_date: '2026-12-01', workers_dev: true, preview_urls: false, send_metrics: false, assets: { directory: './files' } }));
  const most = Math.max(...[...big.values()].map((f) => f[0])); if (most > 25 * 1048576) throw new Error('a file is over 25 MiB, the most one file may be there'); console.log(big.size, 'files', (bytes / 1e6).toFixed(0) + ' MB, and', kept, 'of the version before');
} else { let n = 0, bytes = 0; const bad = []; await each(big, 12, async ([k, f]) => { try { await get(L.far + k, f, 8); n++; bytes += f[0]; } catch (e) { bad.push(e.message); } }); console.log(n, 'of', big.size, 'files whole,', (bytes / 1e6).toFixed(0) + ' MB'); if (bad.length) { console.log(bad.slice(0, 10).join('\n')); process.exit(1); } }
