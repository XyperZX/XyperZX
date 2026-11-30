// Linear Edge static site builder. Usage: node build.mjs  → ./dist
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, SITE, slugs, url } from './src/routes.mjs';
import { page, esc, CONTACT, addr } from './src/layout.mjs';
import { categories, products, finishes, ledTemps } from './src/products.mjs';
import { section, scenes, logoMark, models } from './src/svg.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const DIST = path.join(ROOT, 'dist');
const T = {};
for (const l of LANGS) {
  const f = path.join(ROOT, 'src/i18n', `${l}.mjs`);
  T[l] = fs.existsSync(f) ? (await import(f)).default : (await import(path.join(ROOT, 'src/i18n/en.mjs'))).default;
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'static'), DIST, { recursive: true });
{ const css = path.join(DIST, 'assets/css'); fs.writeFileSync(path.join(css, 'site.css'), fs.readFileSync(path.join(css, 'fonts.css'), 'utf8') + '\n' + fs.readFileSync(path.join(css, 'site.css'), 'utf8')); }
const sitemap = [];
function write(p, html, { index = true } = {}) {
  const file = path.join(DIST, p, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (index) sitemap.push(p);
}
const alt = (fn) => Object.fromEntries(LANGS.map((l) => [l, fn(l)]));
const catOf = (id) => categories.find((c) => c.id === id);
const pUrl = (lang, p) => url(lang, 'products', p.code.toLowerCase());
const PHOTO_DIR = path.join(ROOT, 'static/assets/img/photos');
// Uses a real photo when static/assets/img/photos/<key>.(webp|jpg|jpeg|png) exists, otherwise the drawn fallback.
// keep responsive variants + width manifest in sync with the photos folder
try { (await import('node:child_process')).execFileSync('python3', ['-I', path.join(ROOT, 'tools/make_thumbs.py')], { stdio: 'inherit' }); } catch (e) { console.warn('make_thumbs skipped:', e.message); }
const PHOTO_W = fs.existsSync(path.join(ROOT, 'tools/data/photo-widths.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/data/photo-widths.json'), 'utf8')) : {};
// Real photo (with accurate srcset/width/height) when static/assets/img/photos/<key>.webp exists, else the drawn fallback.
const photo = (key, alt, fallback, eager = false, sizes = '100vw') => {
  const m = PHOTO_W[key];
  if (!m) {
    const ext = ['webp', 'jpg', 'jpeg', 'png'].find((e) => fs.existsSync(path.join(PHOTO_DIR, `${key}.${e}`)));
    return ext ? `<img class="photo" src="/assets/img/photos/${key}.${ext}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : fallback;
  }
  const srcset = Object.entries(m.variants).sort((a, b) => a[1] - b[1]).map(([f, w]) => `/assets/img/photos/${f} ${w}w`).join(', ');
  return `<img class="photo${KINDS[key] ? ' ' + KINDS[key] : ''}" src="/assets/img/photos/${key}.webp" srcset="${srcset}" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
};
const docLang = (lang) => (lang === 'el' ? 'el' : 'en');
const tdsUrl = (lang, p) => `/assets/docs/tds/${p.code.toLowerCase()}-${docLang(lang)}.pdf`;
const hasTds = (p) => fs.existsSync(path.join(ROOT, 'static', tdsUrl('el', p)));
const KINDS = fs.existsSync(path.join(ROOT, 'tools/data/photo-kinds.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/data/photo-kinds.json'), 'utf8')) : {};
const small = (f) => { const k = f.replace(/\.webp$/, ''); const v = PHOTO_W[k]?.variants || {}; return Object.keys(v).find((x) => x.endsWith('-400.webp')) || f; };
const gallFiles = (code) => (fs.existsSync(PHOTO_DIR) ? fs.readdirSync(PHOTO_DIR) : []).filter((f) => f.startsWith(`product-${code.toLowerCase()}-`) && !/-(400|800)\.webp$/.test(f)).sort((a, b) => parseInt(a.split('-').pop()) - parseInt(b.split('-').pop()));
const icon = {
  lock: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  arrow: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  file: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5l3 3v10H4z M9 1.5v3h3" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
};
// 3D viewer spec for a section type (same geometry as the SVG section)
const model3d = (type, o = {}) => esc(JSON.stringify({ ...(models[type] || models.skirting), ...o }));
const finishVars = (k) => `--finish:${finishes[k].css};--edge:${finishes[k].edge}`;

// ---------- shared blocks ----------
function productCard(lang, t, p) {
  const f = p.finishes[0];
  return `<a class="pcard" href="${pUrl(lang, p)}" data-led="${p.led ? 1 : 0}" data-cat="${p.cat}" data-q="${esc((p.code + ' ' + p.name[lang]).toLowerCase())}">
    <div class="pcard-img light-stage" style="${finishVars(f)}">${photo('product-' + p.code.toLowerCase() + '-1', p.name[lang], section(p.section, p.name[lang]), false, '(max-width: 600px) 100vw, 280px')}</div>
    <div class="pcard-body"><span class="code">${p.code}</span><h3>${p.name[lang]}</h3>
    <p>${p.led ? `<span class="chip led">LED</span>` : ''}${p.specs.h ? `<span class="chip">${t.specs.height} ${p.specs.h} mm</span>` : ''}${p.specs.w ? `<span class="chip">${t.specs.width} ${p.specs.w} mm</span>` : ''}<span class="chip">3 m</span></p></div>
  </a>`;
}

function partnerBand(lang, t) {
  return `<section class="band dark partner-band"><div class="wrap band-inner">
    <div><h2>${t.home.partnerTitle}</h2><p>${t.home.partnerText}</p></div>
    <div class="cta-row"><a class="btn" href="${url(lang, 'portal')}#register">${t.common.becomePartner}</a><a class="btn ghost on-dark" href="${url(lang, 'portal')}">${t.common.partnerLogin}</a></div>
  </div><div class="band-line" aria-hidden="true"></div></section>`;
}

const pageHead = (eyebrow, title, lead, dark = false) => `<section class="page-head${dark ? ' dark' : ''}"><div class="wrap"><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div><div class="head-line" aria-hidden="true"></div></section>`;

const orgLd = (lang) => ({
  '@context': 'https://schema.org', '@type': 'Organization', name: 'Linear Edge', url: SITE, logo: `${SITE}/assets/img/icon-512.png`,
  email: CONTACT.email, telephone: CONTACT.phone, contactPoint: CONTACT.phones.map((ph) => ({ '@type': 'ContactPoint', telephone: ph.replace(/\s/g, ''), contactType: 'sales', areaServed: 'GR' })),
  address: { '@type': 'PostalAddress', streetAddress: 'Eleftheriou Venizelou 235', postalCode: '17563', addressLocality: 'Palaio Faliro', addressCountry: 'GR' },
});

// ---------- pages ----------
for (const lang of LANGS) {
  const t = T[lang];

  // HOME
  {
    const catList = categories.map((c, i) => {
      const n = products.filter((p) => p.cat === c.id).length;
      return `<li><a href="${url(lang, 'products', c.slug[lang])}" data-panel="${i}"><span class="cat-name">${c.name[lang]}</span><span class="cat-count">${n} ${t.common.products}</span>${icon.arrow}</a></li>`;
    }).join('');
    const catPanels = categories.map((c, i) => `<figure class="cat-panel${i === 0 ? ' on' : ''}" data-panel="${i}" style="${finishVars('anod')}"><div class="dark-stage">${photo('cat-' + c.id, c.name[lang], section(c.section, c.name[lang]), false, '(max-width: 900px) 100vw, 45vw')}</div><figcaption>${c.lead[lang]}</figcaption></figure>`).join('');
    const why = t.home.why.map(([h, p], i) => `<div class="why"><h3>${h}</h3><p>${p}</p></div>`).join('');
    const prod = t.home.production.map((s, i) => `<li>${photo('step-' + String(i + 1).padStart(2, '0'), s, '', false, '180px')}<span>${String(i + 1).padStart(2, '0')}</span>${s}</li>`).join('');
    const apps = t.projects.items.map(([h, p, sc]) => `<figure class="app">${photo('app-' + sc, h, scenes[sc](), false, '(max-width: 900px) 100vw, 400px')}<figcaption><h3>${h}</h3><p>${p}</p></figcaption></figure>`).join('');
    const body = `
<section class="hero dark">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <h1 class="reveal">${t.home.heroTitle}</h1>
      <p class="lead reveal">${t.home.heroText}</p>
      <div class="cta-row reveal"><a class="btn" href="${url(lang, 'products')}">${t.home.ctaPrimary}</a><a class="btn ghost on-dark" data-glass data-glass-bezel="14" href="${url(lang, 'portal')}#register">${t.home.ctaSecondary}</a></div>
    </div>
    <div class="hero-art" style="${finishVars('anod')}">${photo('hero', t.home.heroTitle, section('stair', 'LED stair nosing section'), true, '(max-width: 900px) 380px, 40vw')}</div>
  </div>
  <div class="hero-profile" aria-hidden="true"><div class="hp-body"></div><div class="hp-led"></div><div class="hp-wash"></div></div>
  <div class="hero-mark" aria-hidden="true"><span>LINEAR EDGE</span><small>ARCHITECTURAL PROFILES</small></div>
</section>

<section class="section light">
  <div class="wrap cats">
    <div class="cats-copy"><h2>${t.home.catsTitle}</h2><p class="lead">${t.home.catsText}</p><ol class="cat-list">${catList}</ol>
    <a class="btn dark-btn" href="${url(lang, 'products')}">${t.common.allProducts}</a></div>
    <div class="cats-panels">${catPanels}</div>
  </div>
</section>

<section class="section paper">
  <div class="wrap"><h2 class="h-sm">${t.home.whyTitle}</h2><div class="why-grid">${why}</div></div>
</section>

<section class="section dark production">
  <div class="wrap"><h2>${t.home.productionTitle}</h2><p class="lead">${t.home.productionText}</p>
  ${photo('factory', t.home.productionTitle, '') ? `<div class="factory">${photo('factory', t.home.productionTitle, '', false, '(max-width: 1240px) 100vw, 1200px')}</div>` : ''}<section class="prod-scroll" tabindex="0" aria-label="${t.home.productionEyebrow}"><ol class="prod-line">${prod}</ol></section></div>
</section>

<section class="section paper apps-sec">
  <div class="wrap"><div class="sec-head"><div><h2>${t.projects.lead}</h2></div><a class="link" href="${url(lang, 'projects')}">${t.common.more}</a></div>
  <div class="apps">${apps}</div><p class="fine">${t.projects.note}</p></div>
</section>

<section class="section light arch-band">
  <div class="wrap arch-grid">
    <div class="arch-art" style="${finishVars('anod')}"><div class="drawing" data-3d="${model3d('trimless', { finish: 'anod', ledColor: '#ffcd85', bg: '#14161a' })}" data-label="Trimless, 3D" data-reset="${t.preview.reset}">${section('trimless', 'Trimless section')}<span class="dim dim-w">22</span><p class="v3d-hint">${t.preview.drag}</p></div></div>
    <div><h2>${t.home.archTitle}</h2><p class="lead">${t.home.archText}</p>
    <a class="btn dark-btn" href="${url(lang, 'architects')}">${t.home.archCta}</a></div>
  </div>
</section>
${partnerBand(lang, t)}`;
    write(`/${lang}/`, page({ t, lang, title: t.home.title, alternates: alt((l) => url(l, 'home')), body, bodyClass: 'home', jsonld: orgLd(lang) }));
  }

  // PRODUCTS LIST
  {
    const count = (f) => products.filter(f).length;
    const chips = `<div class="filterbar" data-glass data-glass-flat><div class="filters" role="group" aria-label="${t.nav.products}"><button type="button" class="chip-btn on" data-f="all" aria-pressed="true">${t.products.filterAll} <span>${products.length}</span></button>${categories.map((c) => `<button type="button" class="chip-btn" data-f="cat:${c.id}" aria-pressed="false">${c.name[lang]} <span>${count((p) => p.cat === c.id)}</span></button>`).join('')}<button type="button" class="chip-btn" data-f="led:1" aria-pressed="false">${t.products.withLed} <span>${count((p) => p.led)}</span></button><button type="button" class="chip-btn" data-f="led:0" aria-pressed="false">${t.products.noLed} <span>${count((p) => !p.led)}</span></button></div><input class="search" type="search" id="catsearch" placeholder="${t.products.search}" aria-label="${t.products.search}"></div><p class="fine empty-note" id="catEmpty" hidden>${t.products.empty}</p>`;
    const groups = categories.map((c) => `<section class="pgroup" data-group="${c.id}"><div class="pgroup-head"><h2><a href="${url(lang, 'products', c.slug[lang])}">${c.name[lang]}</a></h2><p>${c.lead[lang]}</p></div><div class="pgrid">${products.filter((p) => p.cat === c.id).map((p) => productCard(lang, t, p)).join('')}</div></section>`).join('');
    const body = `${pageHead(t.nav.products, t.products.title, t.products.lead)}<div class="wrap catalog">${chips}<p class="fine price-note">${icon.lock} ${t.products.priceNote}</p>${groups}</div>${partnerBand(lang, t)}`;
    write(url(lang, 'products'), page({ t, lang, title: t.products.title, desc: t.products.lead, alternates: alt((l) => url(l, 'products')), body, currentKey: 'products' }));
  }

  // CATEGORY PAGES
  for (const c of categories) {
    const list = products.filter((p) => p.cat === c.id);
    const body = `${pageHead(t.nav.products, c.name[lang], c.lead[lang], true)}<div class="wrap catalog"><p class="fine price-note">${icon.lock} ${t.products.priceNote}</p><div class="pgrid">${list.map((p) => productCard(lang, t, p)).join('')}</div></div>${partnerBand(lang, t)}`;
    write(url(lang, 'products', c.slug[lang]), page({ t, lang, title: c.name[lang], desc: c.lead[lang], alternates: alt((l) => url(l, 'products', c.slug[l])), body, currentKey: 'products' }));
  }

  // PRODUCT PAGES
  for (const p of products) {
    const c = catOf(p.cat);
    const s = p.specs;
    const row = (k, v) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`;
    const val = (v) => (v ? `${v} mm` : `<span class="muted">${t.common.onRequest}</span>`);
    const specRows = [
      row(t.common.code, `<span class="code">${p.code}</span>`),
      s.h !== undefined ? row(t.specs.height, val(s.h)) : '',
      s.w !== undefined ? row(t.specs.width, val(s.w)) : '',
      s.d !== undefined ? row(t.specs.depth, val(s.d)) : '',
      row(t.specs.length, `${s.len} mm`),
      row(t.specs.mount, t.specs.mounts[s.mount]),
      row(t.specs.led, p.led ? t.specs.yes : t.specs.no),
      row(t.specs.material, p.material === 'steel' ? t.specs.materialSteel : t.specs.materialVal),
      row(t.preview.finish, p.finishes.map((f) => finishes[f].name[lang]).join(', ')),
    ].join('');
    const contactQ = (what) => `${url(lang, 'contact')}?subject=${encodeURIComponent(`${p.code}: ${what}`)}`;
    const fileRow = (label) => `<li>${icon.file}<span>${label}</span><a class="link" href="${contactQ(label)}">${t.files.ask}</a></li>`;
    const dlRow = (label, href) => `<li>${icon.file}<span>${label}</span><a class="link" href="${href}" download>${t.files.download}</a></li>`;
    const sw = p.finishes.map((f, i) => `<button type="button" class="swatch${i === 0 ? ' on' : ''}" data-finish="${f}" data-css="${finishes[f].css}" data-edge="${finishes[f].edge}" style="--sw:${finishes[f].css}" aria-pressed="${i === 0}"><span></span>${finishes[f].name[lang]}</button>`).join('');
    const temps = p.led ? `<div class="pv-group"><span class="pv-label">${t.preview.led}</span><div class="temps">${ledTemps.map((x, i) => `<button type="button" class="temp${i === 1 ? ' on' : ''}" data-led="${x.css}" aria-pressed="${i === 1}">${x.k} K</button>`).join('')}<button type="button" class="temp" data-led="off" aria-pressed="false">${t.preview.off}</button></div></div>` : '';
    const related = products.filter((x) => x.cat === p.cat && x.code !== p.code).slice(0, 3);
    const body = `
<div class="wrap crumbs"><a href="${url(lang, 'products')}">${t.nav.products}</a> / <a href="${url(lang, 'products', c.slug[lang])}">${c.name[lang]}</a> / <span>${p.code}</span></div>
<section class="wrap product">
  <div class="pleft">
  ${p.photos && p.photos.length ? `<div class="pmedia"><a class="pmain" href="/assets/img/photos/${p.photos[0]}" target="_blank" rel="noopener">${photo(p.photos[0].replace(/\.webp$/, ''), p.name[lang], '', true, '(max-width: 960px) 100vw, 600px').replace('<img class="photo"', '<img id="pmainImg" class="photo"')}</a>${p.photos.length > 1 ? `<div class="pthumbs">${p.photos.map((f, i) => `<button type="button" class="pthumb${i === 0 ? ' on' : ''}" data-src="/assets/img/photos/${f}" aria-label="${esc(p.name[lang])} ${i + 1}" aria-pressed="${i === 0}"><img class="${KINDS[f.replace(/\.webp$/, '')] || ''}" src="/assets/img/photos/${small(f)}" alt="" width="120" height="120" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}</div>` : ''}
  <div class="pv" style="${finishVars(p.finishes[0])};--led:${ledTemps[1].css}">
    <div class="pv-stage" data-stage data-3d="${model3d(p.section, { finish: p.material === 'steel' ? 'steel' : p.finishes[0], ledColor: ledTemps[1].css })}" data-label="${esc(p.name[lang])}, 3D" data-reset="${t.preview.reset}">${section(p.section, p.name[lang])}<p class="v3d-hint">${t.preview.drag}</p></div>
    <div class="pv-controls"><p class="pv-title">${t.preview.title}</p>
      <div class="pv-group"><span class="pv-label">${t.preview.finish}</span><div class="swatches">${sw}</div></div>${temps}
      <p class="fine">${t.preview.note}</p></div>
  </div>
  </div>
  <div class="pinfo">
    <span class="code">${p.code}</span><h1>${p.name[lang]}</h1><p class="lead">${p.desc[lang]}</p>
    <div class="cta-row"><a class="btn dark-btn" href="${url(lang, 'portal')}?add=${p.code}">${t.products.addToList}</a><a class="btn ghost" href="${contactQ(t.common.requestQuote)}">${t.common.requestQuote}</a></div>
    <p class="fine">${icon.lock} ${t.common.pricesForPartners}</p>
    <h2 class="h-xs">${t.specs.title}</h2><table class="specs"><tbody>${specRows}</tbody></table>${p.verify ? `<p class="fine">${t.specs.verify}</p>` : ''}
    <h2 class="h-xs">${t.files.title}</h2><ul class="files">${hasTds(p) ? dlRow(t.files.tds, tdsUrl(lang, p)) : fileRow(t.files.tds)}${dlRow(t.files.brochure, `/assets/docs/brochure-${p.cat}-${docLang(lang)}.pdf`)}${fileRow(t.files.cad)}</ul><p class="fine">${t.files.note}</p>
  </div>
</section>
${related.length ? `<section class="wrap related"><h2 class="h-sm">${t.products.related}</h2><div class="pgrid">${related.map((r) => productCard(lang, t, r)).join('')}</div></section>` : ''}`;
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: `${p.name[lang]} (${p.code})`, sku: p.code, image: (p.photos || []).map((f) => `${SITE}/assets/img/photos/${f}`), brand: { '@type': 'Brand', name: 'Linear Edge' }, description: p.desc[lang], category: c.name[lang], material: 'Aluminium', url: SITE + pUrl(lang, p) };
    write(pUrl(lang, p), page({ t, lang, title: `${p.name[lang]} ${p.code}`, desc: p.desc[lang], alternates: alt((l) => pUrl(l, p)), body, jsonld: ld, currentKey: 'products', scripts: ['/assets/js/preview.js'] }));
  }

  // ARCHITECTS
  {
    const rows = products.map((p) => `<tr data-q="${(p.code + ' ' + p.name[lang]).toLowerCase()}"><td><span class="code">${p.code}</span></td><td><a href="${pUrl(lang, p)}">${p.name[lang]}</a></td><td>${catOf(p.cat).name[lang]}</td><td>${hasTds(p) ? `<a class="link" href="${tdsUrl(lang, p)}" download>${t.files.download}</a>` : `<a class="link" href="${url(lang, 'contact')}?subject=${encodeURIComponent(p.code + ': TDS')}">${t.files.ask}</a>`}</td></tr>`).join('');
    const body = `${pageHead(t.nav.architects, t.architects.title, t.architects.lead, true)}
<section class="wrap section-tight">
  <div class="sec-head"><h2 class="h-sm">${t.architects.libTitle}</h2><input class="search" type="search" id="libsearch" placeholder="${t.architects.search}" aria-label="${t.architects.search}"></div>
  <div class="table-wrap"><table class="lib"><thead><tr><th scope="col">${t.common.code}</th><th scope="col">${t.nav.products}</th><th scope="col">${t.architects.colCat}</th><th scope="col">${t.files.tds}</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="fine">${t.architects.libNote}</p>
</section>
<section class="section paper"><div class="wrap two">
  <div class="card-flat"><h2 class="h-sm">${t.architects.samplesTitle}</h2><p>${t.architects.samplesText}</p><a class="btn dark-btn" href="${url(lang, 'contact')}?subject=${encodeURIComponent(t.architects.samplesTitle)}">${t.architects.samplesCta}</a></div>
  <div class="card-flat"><h2 class="h-sm">${t.architects.supportTitle}</h2><p>${t.architects.supportText}</p><a class="btn ghost" href="${url(lang, 'contact')}">${t.nav.contact}</a></div>
</div></section>${partnerBand(lang, t)}`;
    write(url(lang, 'architects'), page({ t, lang, title: t.architects.title, desc: t.architects.lead, alternates: alt((l) => url(l, 'architects')), body, currentKey: 'architects' }));
  }

  // PROJECTS
  {
    const items = t.projects.items.map(([h, p, sc], i) => `<article class="proj${i % 2 ? ' rev' : ''}"><div class="proj-img">${photo('app-' + sc, h, scenes[sc](), false, '(max-width: 860px) 100vw, 700px')}</div><div class="proj-copy"><h2>${h}</h2><p class="lead">${p}</p></div></article>`).join('');
    const body = `${pageHead(t.nav.projects, t.projects.title, t.projects.lead, true)}<div class="dark-wrap"><div class="wrap projects">${items}<p class="fine">${t.projects.note}</p></div></div>${partnerBand(lang, t)}`;
    write(url(lang, 'projects'), page({ t, lang, title: t.projects.title, desc: t.projects.lead, alternates: alt((l) => url(l, 'projects')), body, currentKey: 'projects' }));
  }

  // GUIDES
  {
    const cards = t.guides.items.map((g, i) => `<a class="guide-card" href="${url(lang, 'guides', g.slug)}"><h2>${g.title}</h2><p>${g.body[0].slice(0, 140)}…</p><span class="fine">${g.mins} ${t.common.minutes}</span><span class="link">${t.common.readGuide}</span></a>`).join('');
    const body = `${pageHead(t.nav.guides, t.guides.title, t.guides.lead)}<div class="wrap guides">${cards}</div>${partnerBand(lang, t)}`;
    write(url(lang, 'guides'), page({ t, lang, title: t.guides.title, desc: t.guides.lead, alternates: alt((l) => url(l, 'guides')), body, currentKey: 'guides' }));
    t.guides.items.forEach((g, i) => {
      const gb = `${pageHead(t.nav.guides, g.title, `${g.mins} ${t.common.minutes}`)}<article class="wrap prose">${g.body.map((p) => `<p>${p}</p>`).join('')}<p><a class="btn dark-btn" href="${url(lang, 'products')}">${t.common.viewProducts}</a></p></article>`;
      const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, inLanguage: lang, publisher: { '@type': 'Organization', name: 'Linear Edge' } };
      write(url(lang, 'guides', g.slug), page({ t, lang, title: g.title, desc: g.body[0].slice(0, 155), alternates: alt((l) => url(l, 'guides', T[l].guides.items[i].slug)), body: gb, jsonld: ld, currentKey: 'guides' }));
    });
  }

  // RESOURCES
  {
    const docs = [[t.files.catalogue, `/assets/docs/catalogue-${docLang(lang)}.pdf`], ...categories.map((c) => [`${c.name[lang]}`, `/assets/docs/brochure-${c.id}-${docLang(lang)}.pdf`])]
      .filter(([, h]) => fs.existsSync(path.join(ROOT, 'static', h)))
      .map(([h, href]) => `<li class="res">${icon.file}<div><h3>${h}</h3><p>${t.files.brochure}</p></div><a class="link" href="${href}" download>${t.files.download}</a></li>`).join('');
    const items = t.resources.items.map(([h, p]) => `<li class="res">${icon.file}<div><h3>${h}</h3><p>${p}</p><span class="tag">${t.resources.status}</span></div><a class="link" href="${url(lang, 'contact')}?subject=${encodeURIComponent(h)}">${t.files.ask}</a></li>`).join('');
    const body = `${pageHead(t.nav.resources, t.resources.title, t.resources.lead)}<div class="wrap section-tight"><ul class="res-list">${docs}${items}</ul></div>${partnerBand(lang, t)}`;
    write(url(lang, 'resources'), page({ t, lang, title: t.resources.title, desc: t.resources.lead, alternates: alt((l) => url(l, 'resources')), body, currentKey: 'resources' }));
  }

  // ABOUT
  {
    const vals = t.about.values.map(([h, p]) => `<div class="why"><h3>${h}</h3><p>${p}</p></div>`).join('');
    const body = `${pageHead(t.nav.about, t.about.title, t.about.lead, true)}<article class="wrap prose">${t.about.body.map((p) => `<p>${p}</p>`).join('')}</article>
<section class="section paper"><div class="wrap"><h2 class="h-sm">${t.about.valuesTitle}</h2><div class="why-grid three">${vals}</div></div></section>${partnerBand(lang, t)}`;
    write(url(lang, 'about'), page({ t, lang, title: t.about.title, desc: t.about.lead, alternates: alt((l) => url(l, 'about')), body, currentKey: 'about', jsonld: orgLd(lang) }));
  }

  // CONTACT
  {
    const c = t.contact;
    const body = `${pageHead(t.nav.contact, c.title, c.lead, true)}
<section class="wrap contact">
  <form class="form" name="contact" method="POST" data-netlify="true" netlify-honeypot="company_website" id="contactForm">
    <input type="hidden" name="form-name" value="contact"><input type="hidden" name="lang" value="${lang}">
    <p hidden><label>Website <input type="text" name="company_website"></label></p>
    <div class="f2"><label>${c.name}<input type="text" name="name" required autocomplete="name"></label><label>${c.company}<input type="text" name="company" autocomplete="organization"></label></div>
    <div class="f2"><label>${c.email}<input type="email" name="email" required autocomplete="email"></label><label>${c.phone}<input type="tel" name="phone" autocomplete="tel"></label></div>
    <label>${c.role}<select name="role">${c.roles.map((r) => `<option>${r}</option>`).join('')}</select></label>
    <label>${c.message}<textarea name="message" rows="6" required id="msg"></textarea></label>
    <label class="check"><input type="checkbox" name="consent" required> <span>${c.consent}</span></label>
    <button class="btn dark-btn" type="submit">${c.send}</button>
    <p class="form-ok" hidden>${c.sent}</p><p class="form-err" hidden>${t.portal.error}</p>
  </form>
  <div class="contact-side">
    <div><h2 class="side-h">${t.common.address}</h2><p>${addr(lang)}</p><a class="link" href="${CONTACT.maps}" rel="noopener">${c.map}</a></div>
    <div><h2 class="side-h">${t.common.callUs}</h2><p>${CONTACT.phones.map((ph) => `<a href="tel:${ph.replace(/\s/g, '')}">${ph}</a>`).join('<br>')}</p>
      <p class="cta-row"><a class="btn sm" href="https://wa.me/${CONTACT.phoneRaw}" rel="noopener">WhatsApp</a><a class="btn sm ghost" href="viber://chat?number=%2B${CONTACT.phoneRaw}">Viber</a></p></div>
    <div><h2 class="side-h">${t.common.email}</h2><p><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></p><p class="fine">${c.hours}</p></div>
  </div>
</section>`;
    write(url(lang, 'contact'), page({ t, lang, title: c.title, desc: c.lead, alternates: alt((l) => url(l, 'contact')), body, currentKey: 'contact', jsonld: orgLd(lang) }));
  }

  // PORTAL
  {
    const data = {
      lang, t: t.portal, common: t.common,
      products: products.map((p) => ({ code: p.code, name: p.name[lang], cat: catOf(p.cat).name[lang], finishes: p.finishes.map((f) => ({ id: f, name: finishes[f].name[lang] })), url: pUrl(lang, p) })),
      contactUrl: url(lang, 'contact'),
    };
    const P = t.portal;
    const body = `${pageHead(t.nav.portal, P.title, P.lead, true)}
<section class="wrap portal" id="portal" aria-live="polite">
  <p class="demo-note" id="demoNote" hidden>${P.demo}</p>
  <div class="auth" id="authView">
    <form class="form card-flat" id="loginForm"><h2 class="h-sm">${P.login}</h2>
      <label>${P.email}<input type="email" name="email" required autocomplete="email"></label>
      <label>${P.password}<input type="password" name="password" required autocomplete="current-password"></label>
      <button class="btn dark-btn" type="submit">${P.login}</button><p class="form-err" hidden></p>
      <button class="link-btn" type="button" id="forgotBtn">${P.forgot}</button></form>
    <form class="form card-flat" id="registerForm"><h2 class="h-sm" id="register">${P.register}</h2>
      <div class="f2"><label>${P.company}<input type="text" name="company" required autocomplete="organization"></label><label>${P.vat}<input type="text" name="vat" required inputmode="numeric"></label></div>
      <div class="f2"><label>${P.contactName}<input type="text" name="contact_name" required autocomplete="name"></label><label>${P.phone}<input type="tel" name="phone" required autocomplete="tel"></label></div>
      <div class="f2"><label>${P.type}<select name="partner_type">${P.types.map((x, i) => `<option value="${['contractor', 'architect', 'reseller'][i]}">${x}</option>`).join('')}</select></label><label>${P.city}<input type="text" name="city" autocomplete="address-level2"></label></div>
      <div class="f2"><label>${P.email}<input type="email" name="email" required autocomplete="email"></label><label>${P.password}<input type="password" name="password" required minlength="8" autocomplete="new-password"></label></div>
      <button class="btn" type="submit">${P.submit}</button><p class="form-err" hidden></p></form>
  </div>
  <div id="statusView" hidden class="card-flat status"></div>
  <div id="appView" hidden>
    <div class="app-top"><div><p class="fine" id="helloCompany"></p><h2 class="h-sm">${P.hello}</h2></div><button type="button" class="btn ghost sm" id="logoutBtn">${P.logout}</button></div>
    <div class="tabs" role="tablist"><button type="button" role="tab" class="tab on" data-tab="catalog" aria-selected="true">${P.tabs.catalog}</button><button type="button" role="tab" class="tab" data-tab="list" aria-selected="false">${P.tabs.list} <span class="badge" id="listCount">0</span></button><button type="button" role="tab" class="tab" data-tab="history" aria-selected="false">${P.tabs.history}</button></div>
    <div class="tabpane" data-pane="catalog"></div>
    <div class="tabpane" data-pane="list" hidden></div>
    <div class="tabpane" data-pane="history" hidden></div>
  </div>
</section>
<script>window.LE_PORTAL=${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
    write(url(lang, 'portal'), page({ t, lang, title: P.title, alternates: alt((l) => url(l, 'portal')), body, currentKey: 'portal', noindex: true, scripts: ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js', '/assets/js/backend.js', '/assets/js/portal.js'] }), { index: false });
  }

  // LEGAL
  for (const k of ['terms', 'privacy', 'cookies']) {
    const L = t.legal;
    const title = L[`${k}Title`];
    const body = `${pageHead('Linear Edge', title, '')}<article class="wrap prose"><p class="fine">${L.draft}</p>${L[k].map((p) => `<p>${p}</p>`).join('')}</article>`;
    write(url(lang, k), page({ t, lang, title, alternates: alt((l) => url(l, k)), body }), { index: false });
  }
}

// ADMIN (Greek UI, not indexed)
{
  const t = T.el;
  const body = `${pageHead('Linear Edge', t.admin.title, '', true)}<section class="wrap portal" id="admin"><p class="demo-note" id="demoNote" hidden>${t.portal.demo}</p>
  <form class="form card-flat narrow" id="adminLogin"><h2 class="h-sm">${t.portal.login}</h2><label>${t.portal.email}<input type="email" name="email" required></label><label>${t.portal.password}<input type="password" name="password" required></label><button class="btn dark-btn" type="submit">${t.portal.login}</button><p class="form-err" hidden></p></form>
  <div id="adminApp" hidden><div class="app-top"><h2 class="h-sm">${t.admin.title}</h2><button type="button" class="btn ghost sm" id="logoutBtn">${t.portal.logout}</button></div>
  <div class="tabs"><button type="button" class="tab on" data-tab="partners">${t.admin.partners}</button><button type="button" class="tab" data-tab="requests">${t.admin.requests}</button><button type="button" class="tab" data-tab="prices">${t.admin.prices}</button></div>
  <div class="tabpane" data-pane="partners"></div><div class="tabpane" data-pane="requests" hidden></div><div class="tabpane" data-pane="prices" hidden></div></div></section>
  <script>window.LE_ADMIN=${JSON.stringify({ t: t.admin, p: t.portal, products: products.map((p) => ({ code: p.code, name: p.name.el })) }).replace(/</g, '\\u003c')}</script>`;
  write('/admin/', page({ t, lang: 'el', title: t.admin.title, alternates: alt(() => '/admin/'), body, noindex: true, scripts: ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js', '/assets/js/backend.js', '/assets/js/admin.js'] }), { index: false });
}

// ROOT redirect, 404, sitemap, robots
fs.writeFileSync(path.join(DIST, 'index.html'), `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><title>Linear Edge</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="${SITE}/el/"><meta http-equiv="refresh" content="0; url=/el/"><script>var l=(navigator.language||'el').slice(0,2);location.replace('/'+(['el','en','de','fr'].indexOf(l)>-1?l:'el')+'/')</script></head><body style="background:#0f1113"><a href="/el/">Linear Edge</a></body></html>`);
{
  const t = T.el;
  fs.writeFileSync(path.join(DIST, '404.html'), page({ t, lang: 'el', title: '404', alternates: alt((l) => `/${l}/`), body: `${pageHead('404', 'Η σελίδα δεν βρέθηκε · Page not found', '')}<div class="wrap prose"><p><a class="btn dark-btn" href="/el/">Linear Edge →</a></p></div>`, noindex: true }));
}
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nDisallow: /admin/\nDisallow: /*/portal/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${sitemap.length} indexed pages → dist/`);
