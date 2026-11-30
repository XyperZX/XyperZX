// axe-core accessibility + horizontal-overflow check. Usage: NODE_PATH=<audit node_modules> node tools/audit/axe.cjs http://localhost:8765 [all]
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('fs'), path = require('path');
const BASE = process.argv[2] || 'http://localhost:8765';
const ALL = process.argv[3] === 'all';
const KEY = ['/el/', '/el/proionta/', '/el/proionta/le-st65/', '/el/proionta/le-l05/', '/el/architektones/', '/el/epikoinonia/', '/el/portal/', '/en/', '/de/products/'.replace('products', 'produkte'), '/fr/produits/le-c01/', '/el/odigoi/', '/admin/'];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
(async () => {
  const b = await chromium.launch();
  const issues = {}; const overflow = [];
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce' }); const page = await ctx.newPage();
    for (const u of KEY) {
      await page.goto(BASE + u, { waitUntil: 'load' });
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
      for (const v of r.violations) {
        const k = `${v.impact} · ${v.id} · ${v.help}`;
        (issues[k] = issues[k] || new Set()).add(`${vp.width}px ${u} (${v.nodes.length}) ${v.nodes[0].target.join(' ')}`);
      }
    }
    await ctx.close();
  }
  // overflow at 390px: key pages, or every page with "all"
  const urls = ALL ? walk(path.resolve('dist')).filter((f) => f.endsWith('index.html')).map((f) => '/' + path.relative(path.resolve('dist'), path.dirname(f)).split(path.sep).join('/') + '/').map((u) => u.replace('//', '/')) : KEY;
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.route(/\.(webp|png|jpg|woff2)$/, (r) => r.abort());
  for (const u of urls) {
    await m.goto(BASE + u, { waitUntil: 'domcontentloaded' });
    const ov = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (ov > 0) overflow.push(`${u} +${ov}px`);
  }
  await b.close();
  const sev = (k) => ['critical', 'serious', 'moderate', 'minor'].indexOf(k.split(' ')[0]);
  for (const k of Object.keys(issues).sort((a, c) => sev(a) - sev(c))) console.log(`\n${k}\n  ${[...issues[k]].slice(0, 4).join('\n  ')}`);
  console.log(`\naxe rule types: ${Object.keys(issues).length} · overflow pages: ${overflow.length}/${urls.length}`);
  overflow.slice(0, 20).forEach((o) => console.log('OVERFLOW', o));
})();
