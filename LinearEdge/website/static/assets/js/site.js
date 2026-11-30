// Linear Edge — shared site behaviour
const SCRIPT_SRC = document.currentScript?.src || location.href;
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fold = (x) => (x || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  };

  // Mobile menu
  const burger = $('.burger'), mnav = $('#mnav');
  burger?.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', String(open));
    mnav.hidden = !open;
  });

  // Home: category list swaps the lit panel
  $$('.cat-list a').forEach((a) => {
    const show = () => {
      $$('.cat-list a').forEach((x) => x.classList.toggle('on', x === a));
      $$('.cat-panel').forEach((p) => p.classList.toggle('on', p.dataset.panel === a.dataset.panel));
    };
    a.addEventListener('mouseenter', show); a.addEventListener('focus', show);
  });
  $('.cat-list a')?.classList.add('on');

  // Catalog filters + search (combined)
  const chips = $$('.chip-btn'), cs = $('#catsearch');
  let filt = 'all';
  const applyCatalog = () => {
    const [k, v] = filt.split(':'), q = fold((cs?.value || '').trim());
    let shown = 0;
    $$('.pcard').forEach((card) => {
      const okF = k === 'all' || (k === 'cat' && card.dataset.cat === v) || (k === 'led' && card.dataset.led === v);
      const ok = okF && (!q || fold(card.dataset.q).includes(q));
      card.hidden = !ok; if (ok) shown++;
    });
    $$('.pgroup').forEach((g) => { g.hidden = !$$('.pcard', g).some((c2) => !c2.hidden); });
    const e = $('#catEmpty'); if (e) e.hidden = shown > 0;
  };
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((x) => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    filt = c.dataset.f; applyCatalog();
  }));
  cs?.addEventListener('input', applyCatalog);

  // Technical library search
  $('#libsearch')?.addEventListener('input', (e) => {
    const q = fold(e.target.value.trim());
    $$('.lib tbody tr').forEach((tr) => { tr.hidden = q && !fold(tr.dataset.q).includes(q); });
  });

  // Contact form: prefill subject, submit to Netlify Forms via fetch
  const form = $('#contactForm');
  if (form) {
    const subject = new URLSearchParams(location.search).get('subject');
    if (subject) { const m = $('#msg'); m.value = `${subject}\n\n`; }
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new URLSearchParams(new FormData(form)).toString();
      try {
        const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: data });
        if (!r.ok) throw new Error(r.status);
        form.reset(); $('.form-ok', form).hidden = false; $('.form-err', form).hidden = true;
      } catch {
        $('.form-err', form).hidden = false;
      }
    });
  }

  // Cookie consent + Google Analytics (only after consent)
  const cfg = window.LE_CONFIG || {};
  const loadGA = () => {
    if (!cfg.GA_ID || window.gtag) return;
    const s = document.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${cfg.GA_ID}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', cfg.GA_ID, { anonymize_ip: true });
  };
  const consent = store.get('le-consent');
  const banner = $('#cookie');
  if (consent === 'yes') loadGA();
  else if (!consent && banner && cfg.GA_ID) banner.hidden = false;
  $$('[data-consent]').forEach((b) => b.addEventListener('click', () => {
    store.set('le-consent', b.dataset.consent);
    banner.hidden = true;
    if (b.dataset.consent === 'yes') loadGA();
  }));

  // Remember language choice
  store.set('le-lang', document.body.dataset.lang);

  // Back to top: eased scroll with Apple-like deceleration; instant when the visitor prefers less motion
  const top = $('.to-top');
  if (top) top.addEventListener('click', () => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = window.scrollY, dur = Math.min(1400, 500 + from / 6), t0 = performance.now();
    const ease = (x) => 1 - Math.pow(1 - x, 4);
    top.classList.remove('go'); void top.offsetWidth; top.classList.add('go');
    const done = () => { const b = $('.site-header .brand'); if (b) b.focus({ preventScroll: true }); };
    if (still || from < 2) { window.scrollTo(0, 0); done(); return; }
    const step = (now) => { const p = Math.min(1, (now - t0) / dur); window.scrollTo(0, from * (1 - ease(p))); if (p < 1) requestAnimationFrame(step); else done(); };
    requestAnimationFrame(step);
  });

  // 3D profile viewers: load the WebGL bundle only when one comes near the screen (and not on Save-Data)
  const v3d = $$('[data-3d]');
  if (v3d.length && !navigator.connection?.saveData) {
    const src = new URL('viewer3d.js', SCRIPT_SRC).href;
    let mod = null;
    // never build the 3D scene while the visitor scrolls: wait for a pause, then idle time
    let lastScroll = 0; addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
    const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 200));
    const whenCalm = (fn) => { const wait = 260 - (performance.now() - lastScroll); if (wait > 0) setTimeout(() => whenCalm(fn), wait); else idle(fn); };
    const queue = []; let busy = false;
    const pump = () => { if (busy || !queue.length) return; busy = true; const el = queue.shift();
      whenCalm(async () => { try { mod = mod || await import(src); await mod.mount(el); } catch (err) { /* SVG section stays */ } busy = false; pump(); }); };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); queue.push(e.target); pump(); }), { rootMargin: '300px' });
    v3d.forEach((el) => io.observe(el));
  }
})();
