import { LANGS, SITE, url } from './routes.mjs';
import { logo, logoMark } from './svg.mjs';
import { categories } from './products.mjs';

export const CONTACT = {
  email: 'info@linearedge.gr',
  phone: '+30 698 770 3367', phoneRaw: '306987703367',
  phones: ['+30 698 770 3367', '+30 694 940 4000', '+30 697 443 4963'],
  address: { el: 'Ελευθερίου Βενιζέλου 235, 1ος όροφος, 175 63 Παλαιό Φάληρο', other: 'Eleftheriou Venizelou 235, 1st floor, 175 63 Palaio Faliro, Athens' },
  maps: 'https://www.google.com/maps/search/?api=1&query=Eleftheriou+Venizelou+235+Palaio+Faliro+17563',
  social: { instagram: '', linkedin: '', facebook: '', tiktok: '', youtube: '' }, // fill when accounts exist
};

export const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const addr = (lang) => (lang === 'el' ? CONTACT.address.el : CONTACT.address.other);

// alternates: { el: '/el/..', en: '/en/..', ... }
export function page({ t, lang, title, desc, alternates, body, bodyClass = '', jsonld = null, scripts = [], noindex = false, currentKey = '' }) {
  const fullTitle = title ? (`${title} | Linear Edge`.length > 70 ? title.slice(0, 70) : `${title} | Linear Edge`) : 'Linear Edge | Architectural Profiles';
  const canonical = SITE + alternates[lang];
  const hreflang = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${alternates[l]}">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${SITE}${alternates.el}">`;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc || t.meta.siteDesc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${canonical}">
${hreflang}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Linear Edge">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc || t.meta.siteDesc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}/assets/img/og.png">
<meta property="og:locale" content="${t.locale}">
<meta name="theme-color" content="#0f1113">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/icon-180.png">
<link rel="preload" href="/assets/fonts/RobotoFlex-${lang === 'el' ? 'greek' : 'latin'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css">
<script>document.documentElement.classList.add('js-motion')</script>
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
<script src="/assets/js/config.js" defer></script>
</head>
<body class="${bodyClass}" data-lang="${lang}">
<a class="skip" href="#main">${t.nav.skip}</a>
${header({ t, lang, alternates, currentKey })}
<main id="main">
${body}
</main>
${footer({ t, lang, alternates })}
${cookieBanner(t, lang)}
<script src="/assets/js/site.js" defer></script>
<script src="/assets/js/glass.js" defer></script>
<script src="/assets/js/motion.js" defer></script>
${scripts.map((s) => (s.startsWith('<') ? s : `<script src="${s}" defer></script>`)).join('\n')}
</body>
</html>`;
}

function header({ t, lang, alternates, currentKey }) {
  const cur = (k) => (k === currentKey ? ' aria-current="page"' : '');
  const catLinks = categories.map((c) => `<a href="${url(lang, 'products', c.slug[lang])}">${c.name[lang]}</a>`).join('');
  const langs = LANGS.map((l) => `<a href="${alternates[l]}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('');
  return `<header class="site-header">
  <div class="bar" data-glass data-glass-bezel="20" data-glass-scale="34">
    <a class="brand" href="${url(lang, 'home')}" aria-label="Linear Edge">${logo({ tagline: false })}</a>
    <nav class="primary" aria-label="Main">
      <div class="has-sub"><a href="${url(lang, 'products')}"${cur('products')}>${t.nav.products}</a><div class="sub" data-glass data-glass-blur="14px" data-glass-bezel="16">${catLinks}<a class="sub-all" href="${url(lang, 'products')}">${t.common.allProducts}</a></div></div>
      <a href="${url(lang, 'architects')}"${cur('architects')}>${t.nav.architects}</a>
      <a href="${url(lang, 'projects')}"${cur('projects')}>${t.nav.projects}</a>
      <a href="${url(lang, 'guides')}"${cur('guides')}>${t.nav.guides}</a>
      <a href="${url(lang, 'about')}"${cur('about')}>${t.nav.about}</a>
      <a href="${url(lang, 'contact')}"${cur('contact')}>${t.nav.contact}</a>
    </nav>
    <div class="actions">
      <div class="lang" role="group" aria-label="${t.nav.language}">${langs}</div>
      <a class="btn-portal" href="${url(lang, 'portal')}"><span class="dot"></span>${t.nav.portal}</a>
      <button class="burger" type="button" aria-expanded="false" aria-controls="mnav"><span></span><span></span><span class="sr">${t.nav.menu}</span></button>
    </div>
  </div>
  <div class="mnav" id="mnav" data-glass data-glass-blur="14px" data-glass-bezel="22" hidden>
    <a href="${url(lang, 'products')}">${t.nav.products}</a>${categories.map((c) => `<a class="mnav-sub" href="${url(lang, 'products', c.slug[lang])}">${c.name[lang]}</a>`).join('')}
    <a href="${url(lang, 'architects')}">${t.nav.architects}</a><a href="${url(lang, 'projects')}">${t.nav.projects}</a>
    <a href="${url(lang, 'guides')}">${t.nav.guides}</a><a href="${url(lang, 'resources')}">${t.nav.resources}</a>
    <a href="${url(lang, 'about')}">${t.nav.about}</a><a href="${url(lang, 'contact')}">${t.nav.contact}</a>
    <a class="mnav-portal" href="${url(lang, 'portal')}">${t.nav.portal}</a>
    <div class="mnav-lang" role="group" aria-label="${t.nav.language}">${langs}</div>
  </div>
</header>`;
}

function footer({ t, lang }) {
  const soc = Object.entries(CONTACT.social).filter(([, v]) => v).map(([k, v]) => `<a href="${v}" rel="noopener">${k[0].toUpperCase() + k.slice(1)}</a>`).join('');
  return `<footer class="site-footer">
  <div class="wrap foot-grid">
    <div class="foot-brand">${logo()}<p>${t.footer.tagline}</p></div>
    <div><h3>${t.nav.products}</h3>${categories.map((c) => `<a href="${url(lang, 'products', c.slug[lang])}">${c.name[lang]}</a>`).join('')}</div>
    <div><h3>Linear Edge</h3><a href="${url(lang, 'architects')}">${t.nav.architects}</a><a href="${url(lang, 'projects')}">${t.nav.projects}</a><a href="${url(lang, 'guides')}">${t.nav.guides}</a><a href="${url(lang, 'resources')}">${t.nav.resources}</a><a href="${url(lang, 'about')}">${t.nav.about}</a><a href="${url(lang, 'portal')}">${t.nav.portal}</a></div>
    <div><h3>${t.nav.contact}</h3><p>${addr(lang)}</p>${CONTACT.phones.map((ph) => `<a href="tel:${ph.replace(/\s/g, '')}">${ph}</a>`).join('')}<a href="mailto:${CONTACT.email}">${CONTACT.email}</a>${soc ? `<div class="soc">${soc}</div>` : ''}</div>
  </div>
  <div class="wrap foot-legal">
    <p>© ${new Date().getFullYear()} Linear Edge. ${t.footer.rights} ${t.footer.legal}</p>
    <button type="button" class="to-top" data-glass data-glass-bezel="14" aria-label="${t.footer.toTop}"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 13V3.5M3.8 7.5 8 3.3l4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${t.footer.toTop}</span></button>
    <nav aria-label="${t.footer.terms}, ${t.footer.privacy}"><a href="${url(lang, 'terms')}">${t.footer.terms}</a><a href="${url(lang, 'privacy')}">${t.footer.privacy}</a><a href="${url(lang, 'cookies')}">${t.footer.cookies}</a></nav>
  </div>
  <a class="float-chat" data-glass data-glass-bezel="16" href="https://wa.me/${CONTACT.phoneRaw}" rel="noopener" aria-label="WhatsApp">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.3Z"/></svg>
  </a>
</footer>`;
}

function cookieBanner(t, lang) {
  return `<div class="cookie" id="cookie" data-glass data-glass-blur="14px" data-glass-bezel="18" hidden><p>${t.cookies.text} <a href="${url(lang, 'cookies')}">${t.cookies.more}</a></p><div><button type="button" class="btn ghost sm" data-consent="no">${t.cookies.reject}</button><button type="button" class="btn sm" data-consent="yes">${t.cookies.accept}</button></div></div>`;
}

export { logoMark };
