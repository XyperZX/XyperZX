// Linear Edge static site builder. Usage: node build.mjs  → ./dist
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, SITE, slugs, url } from './src/routes.mjs';
import { page, esc, CONTACT, addr } from './src/layout.mjs';
import { categories, products, finishes, ledTemps } from './src/products.mjs';
import { section, scenes, logoMark } from './src/svg.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const DIST = path.join(ROOT, 'dist');
const T = {};
for (const l of LANGS) {
  const f = path.join(ROOT, 'src/i18n', `${l}.mjs`);
  T[l] = fs.existsSync(f) ? (await import(f)).default : (await import(path.join(ROOT, 'src/i18n/en.mjs'))).default;
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'static'), DIST, { recursive: true });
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
const photo = (key, alt, fallback, eager = false) => {
  for (const ext of ['webp', 'jpg', 'jpeg', 'png']) {
    if (fs.existsSync(path.join(PHOTO_DIR, `${key}.${ext}`))) return `<img class="photo" src="/assets/img/photos/${key}.${ext}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  }
  return fallback;
};
const gallFiles = (code) => (fs.existsSync(PHOTO_DIR) ? fs.readdirSync(PHOTO_DIR) : []).filter((f) => f.startsWith(`product-${code.toLowerCase()}-`)).sort((a, b) => parseInt(a.split('-').pop()) - parseInt(b.split('-').pop()));
const icon = {
  arrow: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  file: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5l3 3v10H4z M9 1.5v3h3" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
};
const finishVars = (k) => `--finish:${finishes[k].css};--edge:${finishes[k].edge}`;

// ---------- shared blocks ----------
function productCard(lang, t, p) {
  const f = p.finishes[0];
  return `<a class="pcard" href="${pUrl(lang, p)}" data-led="${p.led ? 1 : 0}" data-cat="${p.cat}">
    <div class="pcard-img light-stage" style="${finishVars(f)}">${photo('product-' + p.code.toLowerCase() + '-1', p.name[lang], section(p.section, p.name[lang]))}</div>
    <div class="pcard-body"><span class="code">${p.code}</span><h3>${p.name[lang]}</h3>
    <p>${p.led ? `<span class="chip led">LED</span>` : ''}${p.specs.h ? `<span class="chip">${t.specs.height} ${p.specs.h} mm</span>` : ''}${p.specs.w ? `<span class="chip">${t.specs.width} ${p.specs.w} mm</span>` : ''}<span class="chip">3 m</span></p></div>
  </a>`;
}

function partnerBand(lang, t) {
  return `<section class="band dark partner-band"><div class="wrap band-inner">
    <div><h2>${t.home.partnerTitle}</h2><p>${t.home.partnerText}</p></div>
    <div class="cta-row"><a class="btn" href="${url(lang, 'portal')}#register">${t.common.becomePartner} ${icon.arrow}</a><a class="btn ghost on-dark" href="${url(lang, 'portal')}">${t.common.partnerLogin}</a></div>
  </div><div class="band-line" aria-hidden="true"></div></section>`;
}

const pageHead = (eyebrow, title, lead, dark = false) => `<section class="page-head${dark ? ' dark' : ''}"><div class="wrap"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div><div class="head-line" aria-hidden="true"></div></section>`;

const orgLd = (lang) => ({
  '@context': 'https://schema.org', '@type': 'Organization', name: 'Linear Edge', url: SITE, logo: `${SITE}/assets/img/icon-512.png`,
  email: CONTACT.email, telephone: CONTACT.phone,
  address: { '@type': 'PostalAddress', streetAddress: 'Eleftheriou Venizelou 235', postalCode: '17563', addressLocality: 'Palaio Faliro', addressCountry: 'GR' },
});

// ---------- pages ----------
for (const lang of LANGS) {
  const t = T[lang];

  // HOME
  {
    const catList = categories.map((c, i) => {
      const n = products.filter((p) => p.cat === c.id).length;
      return `<li><a href="${url(lang, 'products', c.slug[lang])}" data-panel="${i}"><span class="num">0${i + 1}</span><span class="cat-name">${c.name[lang]}</span><span class="cat-count">${n} ${t.common.products}</span>${icon.arrow}</a></li>`;
    }).join('');
    const catPanels = categories.map((c, i) => `<figure class="cat-panel${i === 0 ? ' on' : ''}" data-panel="${i}" style="${finishVars('anod')}"><div class="dark-stage">${photo('cat-' + c.id, c.name[lang], section(c.section, c.name[lang]))}</div><figcaption>${c.lead[lang]}</figcaption></figure>`).join('');
    const why = t.home.why.map(([h, p], i) => `<div class="why"><span class="why-n">0${i + 1}</span><h3>${h}</h3><p>${p}</p></div>`).join('');
    const prod = t.home.production.map((s, i) => `<li>${photo('step-' + String(i + 1).padStart(2, '0'), s, '')}<span>${String(i + 1).padStart(2, '0')}</span>${s}</li>`).join('');
    const apps = t.projects.items.map(([h, p, sc]) => `<figure class="app">${photo('app-' + sc, h, scenes[sc]())}<figcaption><h3>${h}</h3><p>${p}</p></figcaption></figure>`).join('');
    const body = `
<section class="hero dark">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow reveal">${t.home.eyebrow}</p>
      <h1 class="reveal">${t.home.heroTitle}</h1>
      <p class="lead reveal">${t.home.heroText}</p>
      <div class="cta-row reveal"><a class="btn" href="${url(lang, 'products')}">${t.home.ctaPrimary} ${icon.arrow}</a><a class="btn ghost on-dark" href="${url(lang, 'portal')}#register">${t.home.ctaSecondary}</a></div>
    </div>
    <div class="hero-art" style="${finishVars('anod')}">${photo('hero', t.home.heroTitle, section('stair', 'LED stair nosing section'), true)}</div>
  </div>
  <div class="hero-profile" aria-hidden="true"><div class="hp-body"></div><div class="hp-led"></div><div class="hp-wash"></div></div>
  <div class="hero-mark" aria-hidden="true"><span>LINEAR EDGE</span><small>ARCHITECTURAL PROFILES</small></div>
</section>

<section class="section light">
  <div class="wrap cats">
    <div class="cats-copy"><p class="eyebrow">${t.nav.products}</p><h2>${t.home.catsTitle}</h2><p class="lead">${t.home.catsText}</p><ol class="cat-list">${catList}</ol>
    <a class="btn dark-btn" href="${url(lang, 'products')}">${t.common.allProducts} ${icon.arrow}</a></div>
    <div class="cats-panels">${catPanels}</div>
  </div>
</section>

<section class="section paper">
  <div class="wrap"><h2 class="h-sm">${t.home.whyTitle}</h2><div class="why-grid">${why}</div></div>
</section>

<section class="section dark production">
  <div class="wrap"><p class="eyebrow">${t.home.productionEyebrow}</p><h2>${t.home.productionTitle}</h2><p class="lead">${t.home.productionText}</p>
  ${photo('factory', t.home.productionTitle, '') ? `<div class="factory">${photo('factory', t.home.productionTitle, '')}</div>` : ''}<ol class="prod-line">${prod}</ol></div>
</section>

<section class="section dark apps-sec">
  <div class="wrap"><div class="sec-head"><div><p class="eyebrow">${t.nav.projects}</p><h2>${t.projects.lead}</h2></div><a class="link" href="${url(lang, 'projects')}">${t.common.more} ${icon.arrow}</a></div>
  <div class="apps">${apps}</div><p class="fine">${t.projects.note}</p></div>
</section>

<section class="section light arch-band">
  <div class="wrap arch-grid">
    <div class="arch-art" style="${finishVars('anod')}"><div class="drawing">${section('trimless', 'Trimless section')}<span class="dim dim-w">22</span></div></div>
    <div><p class="eyebrow">${t.home.archEyebrow}</p><h2>${t.home.archTitle}</h2><p class="lead">${t.home.archText}</p>
    <a class="btn dark-btn" href="${url(lang, 'architects')}">${t.home.archCta} ${icon.arrow}</a></div>
  </div>
</section>
${partnerBand(lang, t)}`;
    write(`/${lang}/`, page({ t, lang, title: t.home.title, alternates: alt((l) => url(l, 'home')), body, bodyClass: 'home', jsonld: orgLd(lang) }));
  }

  // PRODUCTS LIST
  {
    const chips = `<div class="filters" role="group"><button class="chip-btn on" data-f="all">${t.products.filterAll}</button>${categories.map((c) => `<button class="chip-btn" data-f="cat:${c.id}">${c.name[lang]}</button>`).join('')}<button class="chip-btn" data-f="led:1">${t.products.withLed}</button><button class="chip-btn" data-f="led:0">${t.products.noLed}</button></div>`;
    const groups = categories.map((c) => `<section class="pgroup" data-group="${c.id}"><div class="pgroup-head"><h2><a href="${url(lang, 'products', c.slug[lang])}">${c.name[lang]}</a></h2><p>${c.lead[lang]}</p></div><div class="pgrid">${products.filter((p) => p.cat === c.id).map((p) => productCard(lang, t, p)).join('')}</div></section>`).join('');
    const body = `${pageHead(t.nav.products, t.products.title, t.products.lead)}<div class="wrap catalog">${chips}<p class="fine price-note">🔒 ${t.products.priceNote}</p>${groups}</div>${partnerBand(lang, t)}`;
    write(url(lang, 'products'), page({ t, lang, title: t.products.title, desc: t.products.lead, alternates: alt((l) => url(l, 'products')), body, currentKey: 'products' }));
  }

  // CATEGORY PAGES
  for (const c of categories) {
    const list = products.filter((p) => p.cat === c.id);
    const body = `${pageHead(t.nav.products, c.name[lang], c.lead[lang], true)}<div class="wrap catalog"><p class="fine price-note">🔒 ${t.products.priceNote}</p><div class="pgrid">${list.map((p) => productCard(lang, t, p)).join('')}</div></div>${partnerBand(lang, t)}`;
    write(url(lang, 'products', c.slug[lang]), page({ t, lang, title: c.name[lang], desc: c.lead[lang], alternates: alt((l) => url(l, 'products', c.slug[l])), body, currentKey: 'products' }));
  }

  // PRODUCT PAGES
  for (const p of products) {
    const c = catOf(p.cat);
    const s = p.specs;
    const row = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
    const val = (v) => (v ? `${v} mm` : `<span class="muted">${t.common.onRequest}</span>`);
    const specRows = [
      row(t.common.code, `<span class="code">${p.code}</span>`),
      s.h !== undefined ? row(t.specs.height, val(s.h)) : '',
      s.w !== undefined ? row(t.specs.width, val(s.w)) : '',
      s.d !== undefined ? row(t.specs.depth, val(s.d)) : '',
      row(t.specs.length, `${s.len} mm`),
      row(t.specs.mount, t.specs.mounts[s.mount]),
      row(t.specs.led, p.led ? t.specs.yes : t.specs.no),
      row(t.specs.material, t.specs.materialVal),
      row(t.preview.finish, p.finishes.map((f) => finishes[f].name[lang]).join(' · ')),
    ].join('');
    const contactQ = (what) => `${url(lang, 'contact')}?subject=${encodeURIComponent(`${p.code} – ${what}`)}`;
    const fileRow = (label) => `<li>${icon.file}<span>${label}</span><a class="link" href="${contactQ(label)}">${t.files.ask}</a></li>`;
    const sw = p.finishes.map((f, i) => `<button type="button" class="swatch${i === 0 ? ' on' : ''}" data-finish="${f}" data-css="${finishes[f].css}" data-edge="${finishes[f].edge}" style="--sw:${finishes[f].css}" aria-pressed="${i === 0}"><span></span>${finishes[f].name[lang]}</button>`).join('');
    const temps = p.led ? `<div class="pv-group"><span class="pv-label">${t.preview.led}</span><div class="temps">${ledTemps.map((x, i) => `<button type="button" class="temp${i === 1 ? ' on' : ''}" data-led="${x.css}" aria-pressed="${i === 1}">${x.k} K</button>`).join('')}<button type="button" class="temp" data-led="off" aria-pressed="false">${t.preview.off}</button></div></div>` : '';
    const gallery = gallFiles(p.code).map((f, i) => `<a class="g-item" href="/assets/img/photos/${f}" target="_blank" rel="noopener"><img src="/assets/img/photos/${f}" alt="${esc(p.name[lang])} ${i + 1}" loading="lazy" decoding="async"></a>`).join('');
    const related = products.filter((x) => x.cat === p.cat && x.code !== p.code).slice(0, 3);
    const body = `
<div class="wrap crumbs"><a href="${url(lang, 'products')}">${t.nav.products}</a> / <a href="${url(lang, 'products', c.slug[lang])}">${c.name[lang]}</a> / <span>${p.code}</span></div>
<section class="wrap product">
  <div class="pv" style="${finishVars(p.finishes[0])};--led:${ledTemps[1].css}">
    <div class="pv-stage" data-stage>${section(p.section, p.name[lang])}</div>
    <div class="pv-controls"><p class="pv-title">${t.preview.title}</p>
      <div class="pv-group"><span class="pv-label">${t.preview.finish}</span><div class="swatches">${sw}</div></div>${temps}
      <p class="fine">${t.preview.note}</p></div>
  </div>
  <div class="pinfo">
    <span class="code">${p.code}</span><h1>${p.name[lang]}</h1><p class="lead">${p.desc[lang]}</p>
    <div class="cta-row"><a class="btn dark-btn" href="${url(lang, 'portal')}?add=${p.code}">${t.products.addToList} ${icon.arrow}</a><a class="btn ghost" href="${contactQ(t.common.requestQuote)}">${t.common.requestQuote}</a></div>
    <p class="fine">🔒 ${t.common.pricesForPartners}</p>
    <h2 class="h-xs">${t.specs.title}</h2><table class="specs">${specRows}</table>${p.verify ? `<p class="fine">${t.specs.verify}</p>` : ''}
    <h2 class="h-xs">${t.files.title}</h2><ul class="files">${fileRow(t.files.tds)}${fileRow(t.files.cad)}${fileRow(t.files.install)}</ul><p class="fine">${t.files.note}</p>
  </div>
</section>
${gallery ? `<section class="wrap gallery"><h2 class="h-sm">${t.products.gallery}</h2><div class="g-grid">${gallery}</div></section>` : ''}
${related.length ? `<section class="wrap related"><h2 class="h-sm">${t.products.related}</h2><div class="pgrid">${related.map((r) => productCard(lang, t, r)).join('')}</div></section>` : ''}
${partnerBand(lang, t)}`;
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: `${p.name[lang]} (${p.code})`, sku: p.code, brand: { '@type': 'Brand', name: 'Linear Edge' }, description: p.desc[lang], category: c.name[lang], material: 'Aluminium', url: SITE + pUrl(lang, p) };
    write(pUrl(lang, p), page({ t, lang, title: `${p.name[lang]} ${p.code}`, desc: p.desc[lang], alternates: alt((l) => pUrl(l, p)), body, jsonld: ld, currentKey: 'products', scripts: ['/assets/js/preview.js'] }));
  }

  // ARCHITECTS
  {
    const rows = products.map((p) => `<tr data-q="${(p.code + ' ' + p.name[lang]).toLowerCase()}"><td><span class="code">${p.code}</span></td><td><a href="${pUrl(lang, p)}">${p.name[lang]}</a></td><td>${catOf(p.cat).name[lang]}</td><td><a class="link" href="${url(lang, 'contact')}?subject=${encodeURIComponent(p.code + ' – TDS + CAD')}">${t.files.ask}</a></td></tr>`).join('');
    const body = `${pageHead(t.nav.architects, t.architects.title, t.architects.lead, true)}
<section class="wrap section-tight">
  <div class="sec-head"><h2 class="h-sm">${t.architects.libTitle}</h2><input class="search" type="search" id="libsearch" placeholder="${t.architects.search}" aria-label="${t.architects.search}"></div>
  <div class="table-wrap"><table class="lib"><thead><tr><th>${t.common.code}</th><th>${t.nav.products}</th><th></th><th>${t.files.tds} · ${t.files.cad}</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="fine">${t.architects.libNote}</p>
</section>
<section class="section paper"><div class="wrap two">
  <div class="card-flat"><h2 class="h-sm">${t.architects.samplesTitle}</h2><p>${t.architects.samplesText}</p><a class="btn dark-btn" href="${url(lang, 'contact')}?subject=${encodeURIComponent(t.architects.samplesTitle)}">${t.architects.samplesCta} ${icon.arrow}</a></div>
  <div class="card-flat"><h2 class="h-sm">${t.architects.supportTitle}</h2><p>${t.architects.supportText}</p><a class="btn ghost" href="${url(lang, 'contact')}">${t.nav.contact}</a></div>
</div></section>${partnerBand(lang, t)}`;
    write(url(lang, 'architects'), page({ t, lang, title: t.architects.title, desc: t.architects.lead, alternates: alt((l) => url(l, 'architects')), body, currentKey: 'architects' }));
  }

  // PROJECTS
  {
    const items = t.projects.items.map(([h, p, sc], i) => `<article class="proj${i % 2 ? ' rev' : ''}"><div class="proj-img">${photo('app-' + sc, h, scenes[sc]())}</div><div class="proj-copy"><span class="num">0${i + 1}</span><h2>${h}</h2><p class="lead">${p}</p></div></article>`).join('');
    const body = `${pageHead(t.nav.projects, t.projects.title, t.projects.lead, true)}<div class="dark-wrap"><div class="wrap projects">${items}<p class="fine">${t.projects.note}</p></div></div>${partnerBand(lang, t)}`;
    write(url(lang, 'projects'), page({ t, lang, title: t.projects.title, desc: t.projects.lead, alternates: alt((l) => url(l, 'projects')), body, currentKey: 'projects' }));
  }

  // GUIDES
  {
    const cards = t.guides.items.map((g, i) => `<a class="guide-card" href="${url(lang, 'guides', g.slug)}"><span class="num">0${i + 1}</span><h2>${g.title}</h2><p>${g.body[0].slice(0, 140)}…</p><span class="link">${t.common.readGuide} · ${g.mins} ${t.common.minutes} ${icon.arrow}</span></a>`).join('');
    const body = `${pageHead(t.nav.guides, t.guides.title, t.guides.lead)}<div class="wrap guides">${cards}</div>${partnerBand(lang, t)}`;
    write(url(lang, 'guides'), page({ t, lang, title: t.guides.title, desc: t.guides.lead, alternates: alt((l) => url(l, 'guides')), body, currentKey: 'guides' }));
    t.guides.items.forEach((g, i) => {
      const gb = `${pageHead(t.nav.guides, g.title, `${g.mins} ${t.common.minutes}`)}<article class="wrap prose">${g.body.map((p) => `<p>${p}</p>`).join('')}<p><a class="btn dark-btn" href="${url(lang, 'products')}">${t.common.viewProducts} ${icon.arrow}</a></p></article>${partnerBand(lang, t)}`;
      const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, inLanguage: lang, publisher: { '@type': 'Organization', name: 'Linear Edge' } };
      write(url(lang, 'guides', g.slug), page({ t, lang, title: g.title, desc: g.body[0].slice(0, 155), alternates: alt((l) => url(l, 'guides', T[l].guides.items[i].slug)), body: gb, jsonld: ld, currentKey: 'guides' }));
    });
  }

  // RESOURCES
  {
    const items = t.resources.items.map(([h, p]) => `<li class="res">${icon.file}<div><h3>${h}</h3><p>${p}</p><span class="tag">${t.resources.status}</span></div><a class="link" href="${url(lang, 'contact')}?subject=${encodeURIComponent(h)}">${t.files.ask} ${icon.arrow}</a></li>`).join('');
    const body = `${pageHead(t.nav.resources, t.resources.title, t.resources.lead)}<div class="wrap section-tight"><ul class="res-list">${items}</ul></div>${partnerBand(lang, t)}`;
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
    <p hidden><label>Website <input name="company_website"></label></p>
    <div class="f2"><label>${c.name}<input name="name" required autocomplete="name"></label><label>${c.company}<input name="company" autocomplete="organization"></label></div>
    <div class="f2"><label>${c.email}<input type="email" name="email" required autocomplete="email"></label><label>${c.phone}<input type="tel" name="phone" autocomplete="tel"></label></div>
    <label>${c.role}<select name="role">${c.roles.map((r) => `<option>${r}</option>`).join('')}</select></label>
    <label>${c.message}<textarea name="message" rows="6" required id="msg"></textarea></label>
    <label class="check"><input type="checkbox" name="consent" required> <span>${c.consent}</span></label>
    <button class="btn dark-btn" type="submit">${c.send} ${icon.arrow}</button>
    <p class="form-ok" hidden>${c.sent}</p><p class="form-err" hidden>${t.portal.error}</p>
  </form>
  <aside class="contact-side">
    <div><h3>${t.common.address}</h3><p>${addr(lang)}</p><a class="link" href="${CONTACT.maps}" rel="noopener">${c.map} ${icon.arrow}</a></div>
    <div><h3>${t.common.callUs} · ${t.common.viberWhatsapp}</h3><p><a href="tel:${CONTACT.phone.replace(/\s/g, '')}">${CONTACT.phone}</a></p>
      <p class="cta-row"><a class="btn sm" href="https://wa.me/${CONTACT.phoneRaw}" rel="noopener">WhatsApp</a><a class="btn sm ghost" href="viber://chat?number=%2B${CONTACT.phoneRaw}">Viber</a></p></div>
    <div><h3>${t.common.email}</h3><p><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></p><p class="fine">${c.hours}</p></div>
  </aside>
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
      <div class="f2"><label>${P.company}<input name="company" required autocomplete="organization"></label><label>${P.vat}<input name="vat" required inputmode="numeric"></label></div>
      <div class="f2"><label>${P.contactName}<input name="contact_name" required autocomplete="name"></label><label>${P.phone}<input type="tel" name="phone" required autocomplete="tel"></label></div>
      <div class="f2"><label>${P.type}<select name="partner_type">${P.types.map((x, i) => `<option value="${['contractor', 'architect', 'reseller'][i]}">${x}</option>`).join('')}</select></label><label>${P.city}<input name="city" autocomplete="address-level2"></label></div>
      <div class="f2"><label>${P.email}<input type="email" name="email" required autocomplete="email"></label><label>${P.password}<input type="password" name="password" required minlength="8" autocomplete="new-password"></label></div>
      <button class="btn" type="submit">${P.submit}</button><p class="form-err" hidden></p></form>
  </div>
  <div id="statusView" hidden class="card-flat status"></div>
  <div id="appView" hidden>
    <div class="app-top"><div><p class="eyebrow" id="helloCompany"></p><h2 class="h-sm">${P.hello}</h2></div><button class="btn ghost sm" id="logoutBtn">${P.logout}</button></div>
    <div class="tabs" role="tablist"><button role="tab" class="tab on" data-tab="catalog" aria-selected="true">${P.tabs.catalog}</button><button role="tab" class="tab" data-tab="list" aria-selected="false">${P.tabs.list} <span class="badge" id="listCount">0</span></button><button role="tab" class="tab" data-tab="history" aria-selected="false">${P.tabs.history}</button></div>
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
  <form class="form card-flat narrow" id="adminLogin"><h2 class="h-sm">${t.portal.login}</h2><label>${t.portal.email}<input type="email" name="email" required></label><label>${t.portal.password}<input type="password" name="password" required></label><button class="btn dark-btn">${t.portal.login}</button><p class="form-err" hidden></p></form>
  <div id="adminApp" hidden><div class="app-top"><h2 class="h-sm">${t.admin.title}</h2><button class="btn ghost sm" id="logoutBtn">${t.portal.logout}</button></div>
  <div class="tabs"><button class="tab on" data-tab="partners">${t.admin.partners}</button><button class="tab" data-tab="requests">${t.admin.requests}</button><button class="tab" data-tab="prices">${t.admin.prices}</button></div>
  <div class="tabpane" data-pane="partners"></div><div class="tabpane" data-pane="requests" hidden></div><div class="tabpane" data-pane="prices" hidden></div></div></section>
  <script>window.LE_ADMIN=${JSON.stringify({ t: t.admin, p: t.portal, products: products.map((p) => ({ code: p.code, ref: p.ref, name: p.name.el })) }).replace(/</g, '\\u003c')}</script>`;
  write('/admin/', page({ t, lang: 'el', title: t.admin.title, alternates: alt(() => '/admin/'), body, noindex: true, scripts: ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js', '/assets/js/backend.js', '/assets/js/admin.js'] }), { index: false });
}

// ROOT redirect, 404, sitemap, robots
fs.writeFileSync(path.join(DIST, 'index.html'), `<!doctype html><html lang="el"><head><meta charset="utf-8"><title>Linear Edge</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="${SITE}/el/"><meta http-equiv="refresh" content="0; url=/el/"><script>var l=(navigator.language||'el').slice(0,2);location.replace('/'+(['el','en','de','fr'].indexOf(l)>-1?l:'el')+'/')</script></head><body style="background:#0f1113"><a href="/el/">Linear Edge</a></body></html>`);
{
  const t = T.el;
  fs.writeFileSync(path.join(DIST, '404.html'), page({ t, lang: 'el', title: '404', alternates: alt((l) => `/${l}/`), body: `${pageHead('404', 'Η σελίδα δεν βρέθηκε · Page not found', '')}<div class="wrap prose"><p><a class="btn dark-btn" href="/el/">Linear Edge →</a></p></div>`, noindex: true }));
}
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nDisallow: /admin/\nDisallow: /*/portal/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${sitemap.length} indexed pages → dist/`);
