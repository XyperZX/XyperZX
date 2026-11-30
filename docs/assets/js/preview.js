// Product colour & light preview
(() => {
  const main = document.getElementById('pmainImg');
  document.querySelectorAll('.pthumb').forEach((b) => b.addEventListener('click', () => {
    main.removeAttribute('srcset'); main.src = b.dataset.src; main.parentElement.href = b.dataset.src;
    document.querySelectorAll('.pthumb').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  }));
  const pv = document.querySelector('.pv');
  if (!pv) return;
  pv.querySelectorAll('.swatch').forEach((b) => b.addEventListener('click', () => {
    pv.style.setProperty('--finish', b.dataset.css);
    pv.style.setProperty('--edge', b.dataset.edge);
    pv.querySelector('[data-3d]')?._v3d?.finish(b.dataset.finish);
    pv.querySelectorAll('.swatch').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  }));
  pv.querySelectorAll('.temp').forEach((b) => b.addEventListener('click', () => {
    const off = b.dataset.led === 'off';
    pv.classList.toggle('led-off', off);
    if (!off) pv.style.setProperty('--led', b.dataset.led);
    pv.querySelector('[data-3d]')?._v3d?.ledColor(b.dataset.led);
    pv.querySelectorAll('.temp').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  }));
})();
