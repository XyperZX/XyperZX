// Generates the printable documents for every product, branded Linear Edge only:
//   static/assets/docs/tds/<code>-<lang>.pdf      technical data sheet (A4, EL + EN)
//   static/assets/docs/brochure-<cat>-<lang>.pdf  category brochure (A4 landscape, EL + EN)
//   static/assets/docs/catalogue-<lang>.pdf       full catalogue
//   ../print/labels-linear-edge.pdf               packaging labels 100 x 50 mm (internal, not published)
// Usage: node tools/make_docs.mjs [codes...]   (needs: npm i in tools/, Playwright + Chromium)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { products, categories, finishes } from '../src/products.mjs';
import { CONTACT } from '../src/layout.mjs';
import { url, SITE } from '../src/routes.mjs';
import { logoMark } from '../src/svg.mjs';

const require = createRequire(import.meta.url);
const QR = require('./node_modules/qrcode');
const { chromium } = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright'));

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const PH = path.join(ROOT, 'static/assets/img/photos');
const OUT = path.join(ROOT, 'static/assets/docs');
const PRINT = path.resolve(ROOT, '../print');
const KINDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/data/photo-kinds.json'), 'utf8'));
const LANGS = ['el', 'en'];
const only = new Set(process.argv.slice(2).map((s) => s.toUpperCase()));
const today = new Date().toISOString().slice(0, 10);
const rev = 'Rev. ' + today.slice(0, 7).replace('-', '.');

const T = {
  el: {
    tds: 'Τεχνικό φυλλάδιο', code: 'Κωδικός', cat: 'Κατηγορία', specs: 'Τεχνικά στοιχεία', h: 'Ύψος', w: 'Πλάτος', d: 'Βάθος', len: 'Μήκος βέργας',
    mount: 'Τοποθέτηση', led: 'Κανάλι LED', mat: 'Υλικό', alu: 'Αλουμίνιο 6063 / 6463', steel: 'Ανοξείδωτος χάλυβας', yes: 'Ναι', no: 'Όχι',
    fin: 'Φινιρίσματα', section: 'Τομή', product: 'Προϊόν', install: 'Τοποθέτηση', supply: 'Παράδοση και σημειώσεις', req: 'κατόπιν αιτήματος',
    mounts: { surface: 'Επιφανειακή', recessed: 'Χωνευτή στον τοίχο', plaster: 'Μέσα στον σοβά ή τη γυψοσανίδα', tread: 'Στην ακμή του σκαλιού' },
    howto: {
      plaster: ['Στερεώστε το προφίλ στη γυψοσανίδα με βίδες ή καρφιά ανά 30 cm, ευθυγραμμισμένο με αλφάδι.', 'Περάστε ταινία αρμού και στόκο πάνω από τα διάτρητα πτερύγια, τρίψτε και βάψτε μαζί με την επιφάνεια.', 'Τοποθετήστε την ταινία LED και τον διαχυτή μετά το βάψιμο.'],
      surface: ['Καθαρίστε και ευθυγραμμίστε την επιφάνεια. Στερεώστε με βίδες, κλιπ ή κόλλα πολυουρεθάνης.', 'Κόψτε με πριόνι λεπτής οδόντωσης και τρίψτε τα άκρα.', 'Τοποθετήστε την ταινία LED και τον διαχυτή στο τέλος.'],
      recessed: ['Προβλέψτε εσοχή στον τοίχο ή στη γυψοσανίδα πριν το φινίρισμα.', 'Στερεώστε το προφίλ ώστε να πατά στο ίδιο επίπεδο με τον τελικό σοβά.', 'Ολοκληρώστε το φινίρισμα και τοποθετήστε LED και διαχυτή στο τέλος.'],
      tread: ['Τοποθετήστε το προφίλ μαζί με το πλακάκι ή το μάρμαρο, πάνω στην κόλλα πλακιδίων.', 'Για τοποθέτηση σε υπάρχον σκαλί χρησιμοποιήστε κόλλα πολυουρεθάνης ή βίδες.', 'Ελέγξτε ότι η ακμή πατά σε όλο το μήκος πριν πατηθεί η σκάλα.'],
    },
    notes: ['Σταθερό μήκος βέργας 3 m. Κοπή στο εργοτάξιο.', 'Η ταινία LED, το τροφοδοτικό και τα χειριστήρια δεν περιλαμβάνονται.', 'Διαχυτής από πολυκαρβονικό, όπου υπάρχει κανάλι LED.', 'Ειδική βαφή σε οποιοδήποτε RAL από 300 m.', 'Για εξωτερικούς χώρους απαιτείται ταινία LED με κατάλληλο IP και στεγάνωση.'],
    disclaimer: 'Οι διαστάσεις είναι ονομαστικές. Η Linear Edge διατηρεί το δικαίωμα αλλαγών χωρίς προειδοποίηση. Επιβεβαιώστε κρίσιμες διαστάσεις πριν την παραγγελία.',
    brochure: 'Κατάλογος', catalogue: 'Κατάλογος προϊόντων', products: 'προϊόντα', web: 'Δείτε όλα τα στοιχεία, τα χρώματα και το φως στο',
  },
  en: {
    tds: 'Technical data sheet', code: 'Code', cat: 'Category', specs: 'Technical data', h: 'Height', w: 'Width', d: 'Depth', len: 'Bar length',
    mount: 'Installation', led: 'LED channel', mat: 'Material', alu: 'Aluminium 6063 / 6463', steel: 'Stainless steel', yes: 'Yes', no: 'No',
    fin: 'Finishes', section: 'Section', product: 'Product', install: 'Installation', supply: 'Supply and notes', req: 'on request',
    mounts: { surface: 'Surface mounted', recessed: 'Flush in the wall', plaster: 'Plastered into wall or plasterboard', tread: 'On the step edge' },
    howto: {
      plaster: ['Fix the profile to the plasterboard with screws or nails every 30 cm, levelled.', 'Tape and fill over the perforated flanges, sand and paint together with the surface.', 'Fit the LED strip and the diffuser after painting.'],
      surface: ['Clean and level the surface. Fix with screws, clips or polyurethane adhesive.', 'Cut with a fine-tooth saw and deburr the ends.', 'Fit the LED strip and the diffuser last.'],
      recessed: ['Form a recess in the wall or plasterboard before finishing.', 'Fix the profile flush with the final plaster line.', 'Complete the finish, then fit LED strip and diffuser.'],
      tread: ['Set the profile together with the tile or marble, bedded in tile adhesive.', 'On existing steps use polyurethane adhesive or screws.', 'Check full bearing along the edge before the stair is used.'],
    },
    notes: ['Standard bar length 3 m. Cut on site.', 'LED strip, driver and controls are not included.', 'Polycarbonate diffuser where the profile has an LED channel.', 'Custom powder coating in any RAL from 300 m.', 'Outdoor use needs an IP-rated LED strip and sealing.'],
    disclaimer: 'Dimensions are nominal. Linear Edge may change specifications without notice. Confirm critical dimensions before ordering.',
    brochure: 'Catalogue', catalogue: 'Product catalogue', products: 'products', web: 'Every detail, finish and light preview at',
  },
};

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fontCss = fs.readFileSync(path.join(ROOT, 'static/assets/css/fonts.css'), 'utf8').replace(/url\(\.\.\/fonts\//g, `url(file://${ROOT}/static/assets/fonts/`);
const IMG = path.join(OUT, '.img');
execFileSync('python3', ['-I', path.join(ROOT, 'tools/docs_images.py'), IMG], { stdio: 'inherit' });
const fileUrl = (f, white = false) => `file://${path.join(IMG, f.replace(/\.webp$/, white ? '-w.jpg' : '.jpg'))}`;
const pick = (p, kind) => (p.photos || []).find((f) => KINDS[f.replace(/\.webp$/, '')] === kind);
const mark = logoMark({ size: 30, stone: '#0d0f11' });

const BASE_CSS = `${fontCss}
*{box-sizing:border-box;margin:0;padding:0}
:root{--ink:#16181b;--muted:#5d646b;--line:#dcd8d1;--paper:#f4f3f0;--led:#c98a1d;--ledink:#8f5a07}
html{font-family:'Noto Sans',system-ui,sans-serif;color:var(--ink);font-size:10pt;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3{font-family:'Roboto Flex','Noto Sans',sans-serif;font-weight:700;letter-spacing:-.01em;line-height:1.1}
.brand{display:flex;align-items:center;gap:8px}.brand b{font-family:Archivo,sans-serif;font-weight:800;font-stretch:112%;letter-spacing:.02em;font-size:11pt}
.brand small{display:block;font-family:Archivo,sans-serif;font-size:6.5pt;letter-spacing:.18em;color:var(--muted)}
.code{font-variant-numeric:tabular-nums;font-weight:700}
table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:3.5px 0;border-bottom:1px solid var(--line);vertical-align:top}th{font-weight:500;color:var(--muted);width:42%}
.sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px;border:1px solid rgba(0,0,0,.15)}
.ledline{height:3px;background:var(--led)}`;

async function qr(text) { return QR.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#16181bff', light: '#ffffff00' } }); }

function specRows(p, t) {
  const s = p.specs || {};
  const mm = (v) => (v ? `${v} mm` : t.req);
  const rows = [[t.code, `<span class="code">${p.code}</span>`], [t.cat, categories.find((c) => c.id === p.cat).name[langOf(t)]]];
  if (s.h || p.cat === 'skirting') rows.push([t.h, mm(s.h)]);
  if (s.w || p.cat !== 'skirting') rows.push([t.w, mm(s.w)]);
  if (s.d) rows.push([t.d, mm(s.d)]);
  rows.push([t.len, '3000 mm'], [t.mount, t.mounts[s.mount] || t.req], [t.led, p.led ? t.yes : t.no], [t.mat, p.material === 'steel' ? t.steel : t.alu]);
  return rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('');
}
const langOf = (t) => (t === T.el ? 'el' : 'en');
const finList = (p, lang) => p.finishes.map((f) => `<li><span class="sw" style="background:${finishes[f].css}"></span>${finishes[f].name[lang]}</li>`).join('');

async function tdsHtml(p, lang) {
  const t = T[lang];
  const cut = pick(p, 'cut'), draw = pick(p, 'draw');
  const link = SITE + url(lang, 'products', p.code.toLowerCase());
  const code = await qr(link);
  const howto = (t.howto[p.specs.mount] || t.howto.surface).map((x) => `<li>${esc(x)}</li>`).join('');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><style>${BASE_CSS}
@page{size:A4;margin:0}
body{width:210mm;height:297mm;padding:13mm 15mm 10mm;display:flex;flex-direction:column;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:6mm;border-bottom:1px solid var(--line)}
header .doc{text-align:right;color:var(--muted);font-size:8pt}
.title{margin:6mm 0 2mm}.title .code{font-size:10pt;color:var(--ledink)}.title h1{font-size:24pt;margin-top:1mm}
.lead{max-width:150mm;color:#2c3034;font-size:10.5pt}
.media{display:grid;grid-template-columns:1.35fr 1fr;gap:6mm;margin:6mm 0 5mm;height:70mm}.media.one{grid-template-columns:1fr}
.media figure{background:var(--paper);border-radius:3mm;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4mm;position:relative}
.media img{max-width:100%;max-height:58mm;object-fit:contain}
.media figcaption{position:absolute;left:4mm;bottom:3mm;font-size:7.5pt;color:var(--muted)}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:9mm;flex:1;font-size:9.2pt}
h2{font-size:11pt;margin:0 0 2.5mm}
ul.f{list-style:none;columns:1}ul.f li{padding:2px 0;border-bottom:1px solid var(--line)}
ol{padding-left:4.5mm}ol li{margin-bottom:1.6mm}
ul.n{padding-left:4mm;color:#2c3034;font-size:8.6pt}ul.n li{margin-bottom:1mm}
.blk{margin-bottom:6mm}
footer{display:grid;grid-template-columns:1fr auto;gap:6mm;align-items:end;border-top:1px solid var(--line);padding-top:4mm;font-size:7.6pt;color:var(--muted)}
footer .qr{width:20mm;height:20mm}footer .qr svg{width:100%;height:100%}
footer strong{color:var(--ink)}
</style></head><body>
<header><div class="brand">${mark}<div><b>LINEAR EDGE</b><small>ARCHITECTURAL PROFILES</small></div></div><div class="doc">${t.tds}<br>${rev}</div></header>
<div class="title"><div class="code">${p.code}</div><h1>${esc(p.name[lang])}</h1></div>
<p class="lead">${esc(p.desc[lang])}</p>
<div class="media${cut && draw ? '' : ' one'}">${cut ? `<figure><img src="${fileUrl(cut)}" alt=""><figcaption>${t.product}</figcaption></figure>` : '<figure></figure>'}${draw ? `<figure><img src="${fileUrl(draw)}" alt=""><figcaption>${t.section}</figcaption></figure>` : (cut ? '' : '')}</div>
<div class="cols">
<div><div class="blk"><h2>${t.specs}</h2><table>${specRows(p, t)}</table></div><div class="blk"><h2>${t.fin}</h2><ul class="f">${finList(p, lang)}</ul></div></div>
<div><div class="blk"><h2>${t.install}</h2><ol>${howto}</ol></div><div class="blk"><h2>${t.supply}</h2><ul class="n">${t.notes.filter((n, i) => p.led || (i !== 1 && i !== 2 && i !== 4)).map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div></div>
</div>
<footer><div><strong>Linear Edge</strong> · ${esc(lang === 'el' ? CONTACT.address.el : CONTACT.address.other)}<br>${CONTACT.email}, ${CONTACT.phones.join(', ')}, linearedge.gr<br>${esc(t.disclaimer)}</div><div class="qr">${code}</div></footer>
</body></html>`;
}

async function labelHtml(list) {
  const pages = [];
  for (const p of list) {
    const code = await qr(SITE + url('el', 'products', p.code.toLowerCase()));
    const cut = pick(p, 'cut');
    pages.push(`<section class="lab"><div class="l"><div class="brand">${mark}<div><b>LINEAR EDGE</b><small>ARCHITECTURAL PROFILES</small></div></div>
<div class="c">${p.code}</div><div class="n">${esc(p.name.el)}<br><span>${esc(p.name.en)}</span></div>
<div class="m">3000 mm · ${p.material === 'steel' ? 'INOX' : 'ALU'}${p.led ? ' · LED' : ''} · Qty ____ · Finish ____</div></div>
<div class="r">${cut ? `<img src="${fileUrl(cut, true)}" alt="">` : ''}<div class="q">${code}</div></div><div class="ledline"></div></section>`);
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${BASE_CSS}
@page{size:100mm 50mm;margin:0}
.lab{width:100mm;height:50mm;padding:4mm 4mm 0;display:grid;grid-template-columns:1fr 30mm;grid-template-rows:1fr 3px;gap:0 3mm;page-break-after:always;overflow:hidden}
.lab .brand svg{width:20px;height:20px}.lab .brand b{font-size:8pt}.lab .brand small{font-size:5pt}
.c{font-family:Archivo,sans-serif;font-weight:800;font-size:20pt;font-stretch:110%;margin-top:2mm;line-height:1}
.n{font-size:7.4pt;font-weight:600;margin-top:1mm;line-height:1.25}.n span{font-weight:400;color:var(--muted)}
.m{font-size:6.4pt;color:var(--muted);margin-top:1.5mm}
.r{display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding-bottom:2mm}
.r img{max-width:30mm;max-height:18mm;object-fit:contain}.q{width:17mm;height:17mm}.q svg{width:100%;height:100%}
.ledline{grid-column:1/3;margin:0 -4mm}
</style></head><body>${pages.join('')}</body></html>`;
}

async function brochureHtml(list, lang, title, lead) {
  const t = T[lang];
  const cards = list.map((p) => {
    const cut = pick(p, 'cut') || pick(p, 'draw');
    const s = p.specs || {};
    const dims = [s.h && `${t.h} ${s.h} mm`, s.w && `${t.w} ${s.w} mm`, '3 m'].filter(Boolean).join(', ');
    return `<article><div class="im">${cut ? `<img src="${fileUrl(cut)}" alt="">` : ''}</div><div class="tx"><span class="code">${p.code}</span><h3>${esc(p.name[lang])}</h3><p>${dims}${p.led ? ', LED' : ''}</p></div></article>`;
  }).join('');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><style>${BASE_CSS}
@page{size:A4 landscape;margin:12mm 14mm}
.cover{height:186mm;display:grid;grid-template-rows:auto 1fr auto;page-break-after:always}
.cover h1{font-size:40pt;max-width:200mm;margin-top:40mm}.cover p{max-width:150mm;font-size:12pt;color:#2c3034;margin-top:6mm}
.cover .ledline{width:90mm;margin-top:10mm}.cover footer{font-size:8.5pt;color:var(--muted)}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5mm 6mm}
article{break-inside:avoid;border-top:1px solid var(--line);padding-top:3mm}
.im{height:33mm;background:var(--paper);border-radius:2mm;display:flex;align-items:center;justify-content:center;padding:3mm}
.im img{max-width:100%;max-height:28mm;object-fit:contain}
.tx .code{font-size:8pt;color:var(--ledink);display:block;margin-top:2.5mm}.tx h3{font-size:10.5pt;margin-top:.5mm}.tx p{font-size:8pt;color:var(--muted);margin-top:1mm}
</style></head><body>
<section class="cover"><div class="brand">${mark}<div><b>LINEAR EDGE</b><small>ARCHITECTURAL PROFILES</small></div></div>
<div><h1>${esc(title)}</h1><p>${esc(lead)}</p><div class="ledline"></div></div>
<footer>${list.length} ${t.products}. ${t.web} linearedge.gr, ${CONTACT.email}, ${CONTACT.phones.join(', ')}, ${rev}</footer></section>
<div class="grid">${cards}</div></body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
async function pdf(html, file, opts = {}) {
  const tmp = path.join(OUT, '.tmp.html');
  fs.writeFileSync(tmp, html);
  await page.goto('file://' + tmp, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.pdf({ path: file, printBackground: true, preferCSSPageSize: true, ...opts });
  fs.rmSync(tmp);
}

fs.mkdirSync(path.join(OUT, 'tds'), { recursive: true });
const list = products.filter((p) => !only.size || only.has(p.code));
let n = 0;
for (const p of list) for (const lang of LANGS) { await pdf(await tdsHtml(p, lang), path.join(OUT, 'tds', `${p.code.toLowerCase()}-${lang}.pdf`)); n++; }
if (!only.size) {
  for (const lang of LANGS) {
    for (const c of categories) await pdf(await brochureHtml(products.filter((p) => p.cat === c.id), lang, c.name[lang], c.lead[lang]), path.join(OUT, `brochure-${c.id}-${lang}.pdf`));
    await pdf(await brochureHtml(products, lang, T[lang].catalogue, lang === 'el' ? 'Σοβατεπί LED, προφίλ σκιάς και γυψοσανίδας, σκαλοπάτια και προφίλ LED. Αλουμίνιο με φως, για αρχιτέκτονες και κατασκευαστές.' : 'LED skirting, shadow-gap and plasterboard profiles, stair nosings and LED profiles. Aluminium with light, for architects and builders.'), path.join(OUT, `catalogue-${lang}.pdf`));
  }
  await pdf(await labelHtml(products), path.join(PRINT, 'labels-linear-edge.pdf'));
}
await browser.close();
fs.rmSync(IMG, { recursive: true, force: true });
console.log(`docs: ${n} data sheets${only.size ? '' : ', 8 brochures, 2 catalogues, labels'}`);
