// Linear Edge: liquid glass.
// Real refraction where the browser can do it (Chromium: backdrop-filter with an SVG displacement filter),
// a frosted fallback everywhere else (set in CSS). Each [data-glass] element gets its own displacement map,
// built from the signed distance to its rounded edge: the rim bends the content behind it like a convex lens,
// and the red, green and blue channels are displaced by slightly different amounts (chromatic dispersion).
(() => {
  const brands = navigator.userAgentData?.brands?.map((b) => b.brand).join(' ') || '';
  const chromium = /Chromium|Google Chrome|Microsoft Edge|Opera/.test(brands);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!chromium) return; // CSS fallback (blur + saturation) stays in place
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.appendChild(svg);
  let uid = 0;

  // Displacement map for a w x h rounded rectangle with radius r. bezel = width of the bending rim in px.
  function map(w, h, r, bezel) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); const img = ctx.createImageData(w, h); const d = img.data;
    const hx = w / 2, hy = h / 2, rr = Math.min(r, hx, hy);
    const sdf = (x, y) => { // negative inside
      const qx = Math.abs(x - hx) - (hx - rr), qy = Math.abs(y - hy) - (hy - rr);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, px = x + 0.5, py = y + 0.5;
        const depth = -sdf(px, py);
        let dx = 0, dy = 0;
        if (depth > 0 && depth < bezel) {
          const nx = sdf(px + 1, py) - sdf(px - 1, py), ny = sdf(px, py + 1) - sdf(px, py - 1);
          const len = Math.hypot(nx, ny) || 1;
          const t = 1 - depth / bezel; const m = t * t * (3 - 2 * t); // smooth convex rim
          dx = -(nx / len) * m; dy = -(ny / len) * m; // sample from inward: magnifies the edge
        }
        d[i] = 128 + dx * 127; d[i + 1] = 128 + dy * 127; d[i + 2] = 128; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  let lite = false;
  function build(el) {
    if (lite || el.dataset.glassFlat !== undefined) return false;
    const rect = el.getBoundingClientRect();
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (w < 8 || h < 8) return false;
    if (el._glass && el._glass.w === w && el._glass.h === h) return true;
    const cs = getComputedStyle(el);
    const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, h / 2, w / 2);
    const bezel = Math.max(6, Math.min(parseFloat(el.dataset.glassBezel) || h * 0.32, 28));
    const scale = parseFloat(el.dataset.glassScale) || Math.min(48, bezel * 1.6);
    const id = el._glass?.id || `lg${++uid}`;
    let f = el._glass?.f;
    if (!f) { f = document.createElementNS(NS, 'filter'); f.setAttribute('id', id); svg.appendChild(f); }
    f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', w); f.setAttribute('height', h);
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    const ch = (name, k, matrix) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(scale * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${name}"/><feColorMatrix in="d${name}" type="matrix" values="${matrix}" result="${name}"/>`;
    f.innerHTML = `<feImage href="${map(w, h, r, bezel)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
      ${ch('r', 1.0, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0')}
      ${ch('g', 0.94, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0')}
      ${ch('b', 0.88, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0')}
      <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>`;
    el._glass = { id, f, w, h };
    const blur = el.dataset.glassBlur || '1.5px';
    el.style.backdropFilter = el.style.webkitBackdropFilter = `url(#${id}) blur(${blur}) saturate(185%) brightness(1.04)`;
    el.classList.add('lg-live');
    return true;
  }

  const els = new Set();
  const ro = new ResizeObserver((entries) => entries.forEach((e) => build(e.target)));
  function watch(root = document) {
    root.querySelectorAll('[data-glass]').forEach((el) => { if (!els.has(el)) { els.add(el); ro.observe(el); build(el); } });
  }
  watch();
  // elements that appear later (menus, cookie banner) are picked up when they become visible
  new MutationObserver(() => watch()).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  document.addEventListener('pointerover', (e) => { const g = e.target.closest?.('.has-sub'); if (g) g.querySelectorAll('[data-glass]').forEach(build); }, { passive: true });
  if (reduced) document.documentElement.classList.add('lg-still');
  // frame-rate guard: if scrolling stays under ~50 fps, keep the frosted glass and drop refraction
  let last = 0, n = 0, slowN = 0, watching = false;
  const tick = (now) => { if (last) { n++; if (now - last > 20) slowN++; } last = now;
    if (n >= 90) { if (slowN / n > 0.25) { lite = true; els.forEach((el) => { el.style.backdropFilter = el.style.webkitBackdropFilter = ''; el.classList.remove('lg-live'); }); document.documentElement.classList.add('lg-lite'); return; } n = slowN = 0; }
    if (watching) requestAnimationFrame(tick); else last = 0; };
  let idle = 0; addEventListener('scroll', () => { if (lite) return; if (!watching) { watching = true; requestAnimationFrame(tick); } clearTimeout(idle); idle = setTimeout(() => { watching = false; }, 200); }, { passive: true });
})();
