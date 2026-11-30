// Checks every internal href/src in dist/*.html resolves to a file. Usage: node tools/audit/links.cjs [dist]
const fs = require('fs'), path = require('path');
const DIST = path.resolve(process.argv[2] || 'dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const exists = (u) => {
  const clean = decodeURIComponent(u.split(/[?#]/)[0]);
  const p = path.join(DIST, clean);
  return clean.endsWith('/') ? fs.existsSync(path.join(p, 'index.html')) : fs.existsSync(p) || fs.existsSync(path.join(p, 'index.html'));
};
const broken = new Map(); let n = 0;
for (const f of walk(DIST).filter((x) => x.endsWith('.html'))) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\b(?:href|src)="(\/[^"/][^"]*|\/)"/g)) {
    n++;
    if (!exists(m[1])) { const k = m[1]; broken.set(k, (broken.get(k) || []).concat(path.relative(DIST, f))); }
  }
  for (const m of s.matchAll(/srcset="([^"]+)"/g)) for (const part of m[1].split(',')) { const u = part.trim().split(/\s+/)[0]; if (!u.startsWith('/')) continue; n++; if (!exists(u)) broken.set(u, (broken.get(u) || []).concat(path.relative(DIST, f))); }
  for (const m of s.matchAll(/"url":"(\/[^"]+)"/g)) { n++; if (!exists(m[1])) broken.set(m[1], (broken.get(m[1]) || []).concat(path.relative(DIST, f))); }
}
console.log(`checked ${n} internal links`);
for (const [k, v] of broken) console.log(`BROKEN ${k}  ← ${v.length} page(s), e.g. ${v[0]}`);
process.exit(broken.size ? 1 : 0);
