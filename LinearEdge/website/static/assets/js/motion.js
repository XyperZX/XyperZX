// Linear Edge: motion. Scroll reveals with stagger, LED lines that draw in, production-line pulse,
// scroll progress light, image crossfades. Only transform/opacity are animated (compositor), observers do the work,
// and nothing runs for visitors who prefer reduced motion.
(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.remove('js-motion'); return; }
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // 1. reveal: groups get a stagger index among their siblings
  const GROUPS = [
    'main h2:not(.side-h)', 'main .lead', '.page-head h1',
    '.pcard', '.cat-list li', '.why', '.app', '.prod-line li', '.proj', '.guide-card', '.res', '.g-item',
    '.specs tr', '.files li', '.pinfo .cta-row', '.pmedia', '.pleft .pv', '.pgroup-head', '.foot-grid > div', '.foot-legal',
    '.card-flat', '.contact-side > div', '.form > *', '.arch-art', '.cats-panels', '.factory', '.table-wrap', '.band-inner > *',
  ];
  const els = new Set();
  GROUPS.forEach((sel) => $$(sel).forEach((el) => {
    if (el.closest('.hero') || el.closest('[hidden]')) return;
    const sib = el.parentElement ? [...el.parentElement.children].filter((x) => x.matches(sel)) : [el];
    el.style.setProperty('--rv-i', Math.min(sib.indexOf(el), 8));
    el.classList.add('rv'); els.add(el);
  }));
  const show = (el) => { if (el.classList.contains('rv-in')) return; el.classList.add('rv-in'); io.unobserve(el); pending.delete(el);
    el.addEventListener('transitionend', () => el.classList.add('rv-done'), { once: true }); };
  const pending = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) show(e.target); }), { rootMargin: '0px 0px -6% 0px', threshold: 0 });
  els.forEach((el) => {
    // items inside a sideways-scrolling strip reveal with their strip
    const strip = el.closest('.prod-scroll'); if (strip) { el.dataset.rvStrip = '1'; }
    const r = (strip || el).getBoundingClientRect();
    if (r.top < innerHeight * 0.94 && r.bottom > 0) { el.classList.add('rv-in', 'rv-now'); } else { pending.add(el); if (!strip) io.observe(el); }
  });
  // safety net for fast scrolls, jumps and the page bottom: anything above the fold line is shown
  let chk = false;
  const sweep = () => { chk = false; const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    pending.forEach((el) => { const r = (el.dataset.rvStrip ? el.closest('.prod-scroll') : el).getBoundingClientRect(); if (r.top < innerHeight * 0.96 || bottom) show(el); }); };
  addEventListener('scroll', () => { if (!chk && pending.size) { chk = true; requestAnimationFrame(sweep); } }, { passive: true });
  addEventListener('resize', sweep, { passive: true });

  // 2. light lines draw in when they come into view
  const lio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('line-on'); lio.unobserve(e.target); } }), { threshold: 0.3 });
  $$('.band-line, .head-line, .prod-line').forEach((el) => lio.observe(el));

  // 3. production line: an LED pulse travels along the steps while the section is on screen
  const pl = document.querySelector('.prod-line');
  if (pl) new IntersectionObserver(([e]) => pl.classList.toggle('pulse', e.isIntersecting), { threshold: 0.2 }).observe(pl);

  // 4. scroll progress: a thin LED line under the header (scroll-driven where supported, rAF elsewhere)
  const bar = document.createElement('div'); bar.className = 'scroll-led'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
  if (!CSS.supports('animation-timeline: scroll()')) {
    let ticking = false;
    const upd = () => { ticking = false; const h = root.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }

  // 5. header: a little denser glass once the page moves
  const hdr = document.querySelector('.site-header');
  if (hdr) { let on = false; const chk = () => { const s = scrollY > 24; if (s !== on) { on = s; hdr.classList.toggle('scrolled', s); } }; addEventListener('scroll', chk, { passive: true }); chk(); }

  // 6. product gallery: crossfade the main image when a thumbnail is picked
  const main = document.getElementById('pmainImg');
  if (main) $$('.pthumb').forEach((b) => b.addEventListener('click', () => {
    main.classList.remove('swap'); void main.offsetWidth; main.classList.add('swap');
  }));

  // 7. catalogue filters / search: cards that come back slide in again
  const grid = document.querySelector('.catalog');
  if (grid) new MutationObserver((ms) => ms.forEach((m) => {
    const el = m.target; if (m.attributeName === 'hidden' && !el.hidden && el.classList.contains('pcard')) { el.classList.remove('rv-in', 'rv-done'); void el.offsetWidth; el.classList.add('rv-in'); }
  })).observe(grid, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

  // 8. tilt: product images lean toward the pointer (desktop, cut-outs only)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.pmain').forEach((box) => {
      const img = box.querySelector('img.cut'); if (!img) return;
      let raf = 0, x = 0, y = 0;
      box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); x = (e.clientX - r.left) / r.width - 0.5; y = (e.clientY - r.top) / r.height - 0.5;
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; img.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) scale(1.03)`; }); });
      box.addEventListener('pointerleave', () => { img.style.transform = ''; });
    });
  }
})();
