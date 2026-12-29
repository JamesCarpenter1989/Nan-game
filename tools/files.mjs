// The list of everything the game needs, with each file's size and fingerprint: hyper/files.json. Made at every publish (see the workflow), read by hyper/keep.js.
// node tools/files.mjs [site folder]
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
const R = path.resolve(process.argv[2] || '.'), out = {}, skip = /(^|\/)(\.|sw\.js$|files\.json$)|\.(md|py|txt)$|THREE-LICENSE/;
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = path.join(d, f.name), r = path.relative(R, p).split(path.sep).join('/'); if (skip.test(r)) continue; if (f.isDirectory()) walk(p); else { const b = fs.readFileSync(p); out[r] = [b.length, createHash('sha256').update(b).digest('hex').slice(0, 20)]; } } };
for (const d of ['hyper', 'src', 'vendor', 'assets']) walk(path.join(R, d));
const v = createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0, 12); fs.writeFileSync(path.join(R, 'hyper/files.json'), JSON.stringify({ v, files: out })); console.log(v, Object.keys(out).length, 'files', (Object.values(out).reduce((a, f) => a + f[0], 0) / 1e6).toFixed(0) + ' MB');
