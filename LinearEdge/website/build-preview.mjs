// Builds a GitHub Pages preview of the site into <repo>/docs, served at https://xyperzx.github.io/XyperZX/
// Usage: node build-preview.mjs   (runs the normal build first)
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.resolve(ROOT, '../../docs');
const BASE = process.env.BASE || '/XyperZX';

execSync('node build.mjs', { cwd: ROOT, stdio: 'inherit' });
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'dist'), OUT, { recursive: true });

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
let n = 0;
for (const f of walk(OUT)) {
  if (!f.endsWith('.html')) continue;
  let s = fs.readFileSync(f, 'utf8');
  s = s.replace(/\bsrcset="([^"]*)"/g, (m, v) => `srcset="${v.split(',').map((x) => x.trim().replace(/^\/(?!\/)/, `${BASE}/`)).join(', ')}"`);
  s = s.replace(/\b(href|src|action)="\/(?!\/)/g, `$1="${BASE}/`)
    .replace(/":"\/(?=(el|en|de|fr|admin|assets)\/)/g, `":"${BASE}/`)
    .replace("location.replace('/'+", `location.replace('${BASE}/'+`)
    .replace('url=/el/', `url=${BASE}/el/`)
    .replace('<head>', '<head>\n<meta name="robots" content="noindex">');
  fs.writeFileSync(f, s); n++;
}
fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`Preview: ${n} HTML files rewritten for base ${BASE} → ${OUT}`);
