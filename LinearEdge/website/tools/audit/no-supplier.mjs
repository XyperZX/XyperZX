// Fails if the supplier's name appears anywhere in the public build (dist/ or ../../docs).
import fs from 'node:fs'; import path from 'node:path';
const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['dist'];
const RX = /y[iı]ğ?g?it|YİĞİT|YIĞIT/i; const hits = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) return walk(p);
  if (RX.test(e.name)) hits.push(p + ' (filename)');
  if (/\.(html|js|css|json|txt|xml|svg)$/.test(e.name)) { const s = fs.readFileSync(p, 'utf8'); const m = s.match(RX); if (m) hits.push(`${p}: …${s.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')}…`); }
});
roots.forEach(walk);
console.log(hits.length ? hits.slice(0, 30).join('\n') : 'OK: no supplier name found');
process.exit(hits.length ? 1 : 0);
