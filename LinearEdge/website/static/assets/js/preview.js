// Product colour & light preview
(() => {
  const pv = document.querySelector('.pv');
  if (!pv) return;
  pv.querySelectorAll('.swatch').forEach((b) => b.addEventListener('click', () => {
    pv.style.setProperty('--finish', b.dataset.css);
    pv.style.setProperty('--edge', b.dataset.edge);
    pv.querySelectorAll('.swatch').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  }));
  pv.querySelectorAll('.temp').forEach((b) => b.addEventListener('click', () => {
    const off = b.dataset.led === 'off';
    pv.classList.toggle('led-off', off);
    if (!off) pv.style.setProperty('--led', b.dataset.led);
    pv.querySelectorAll('.temp').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  }));
})();
