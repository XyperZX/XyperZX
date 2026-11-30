// Page side of the 3D viewer (small): hands a canvas to the worker, forwards pointer input, visibility,
// size and scroll state, and exposes finish / LED controls. Without OffscreenCanvas it runs the same core here.
const coarse = matchMedia('(pointer: coarse)').matches;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE = new URL('.', import.meta.url).href;

const PICK = ['pointerId', 'pointerType', 'isPrimary', 'clientX', 'clientY', 'pageX', 'pageY', 'button', 'buttons', 'ctrlKey', 'metaKey', 'shiftKey', 'altKey', 'deltaX', 'deltaY', 'deltaMode'];
const pick = (e) => { const o = {}; PICK.forEach((k) => { if (e[k] !== undefined) o[k] = e[k]; }); return o; };

let scrollers = new Set(), scrollTimer = 0;
addEventListener('scroll', () => {
  if (!scrollTimer) scrollers.forEach((f) => f(true));
  clearTimeout(scrollTimer); scrollTimer = setTimeout(() => { scrollTimer = 0; scrollers.forEach((f) => f(false)); }, 140);
}, { passive: true });

export async function mount(el) {
  if (el._v3d) return el._v3d;
  const spec = JSON.parse(el.dataset['3d']);
  const canvas = document.createElement('canvas'); canvas.className = 'v3d-canvas';
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', el.dataset.label || '3D');
  const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'v3d-reset';
  rb.textContent = el.dataset.reset || 'Reset'; rb.setAttribute('aria-label', el.dataset.reset || 'Reset view');
  const width = el.clientWidth, height = el.clientHeight;
  canvas.width = width; canvas.height = height;
  el.appendChild(canvas);

  let send, ready;
  const onReady = new Promise((res) => { ready = res; });
  const handle = (type) => { if (type === 'ready') { el.appendChild(rb); el.classList.add('v3d-on'); ready(); } else if (type === 'touched') el.classList.add('v3d-touched'); else if (type === 'fail') canvas.remove(); };

  if (canvas.transferControlToOffscreen && typeof Worker !== 'undefined') {
    const off = canvas.transferControlToOffscreen();
    const w = new Worker(new URL('viewer3d-worker.js', BASE));
    w.onmessage = ({ data }) => handle(data.t);
    w.onerror = () => canvas.remove();
    w.postMessage({ t: 'init', canvas: off, spec, width, height, dpr: devicePixelRatio, coarse, still }, [off]);
    send = (m) => w.postMessage(m);
    // forward input to the controls in the worker
    const fwd = (e) => send({ t: 'event', type: e.type, e: pick(e) });
    canvas.addEventListener('pointerdown', (e) => { const r = canvas.getBoundingClientRect(); send({ t: 'rect', left: r.left, top: r.top, width: r.width, height: r.height }); canvas.setPointerCapture(e.pointerId); fwd(e); });
    ['pointermove', 'pointerup', 'pointercancel'].forEach((t) => canvas.addEventListener(t, fwd));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); fwd(e); }, { passive: false }); // zoom with ctrl/⌘ + wheel or pinch
  } else {
    const { create } = await import(new URL('viewer3d-core.js', BASE).href);
    const api = await create({ canvas, dom: canvas, spec, width, height, dpr: devicePixelRatio, coarse, still, emit: handle });
    if (!api) return null;
    send = (m) => { if (m.t === 'size') api.size(m.width, m.height); else if (m.t === 'finish') api.finish(m.v); else if (m.t === 'led') api.ledColor(m.v); else if (m.t === 'reset') api.reset(); else if (m.t === 'visible') api.visible(m.v); else if (m.t === 'scrolling') api.scrolling(m.v); };
  }

  new ResizeObserver(() => send({ t: 'size', width: el.clientWidth, height: el.clientHeight })).observe(el);
  new IntersectionObserver(([e]) => send({ t: 'visible', v: e.isIntersecting }), { threshold: 0.01 }).observe(el);
  scrollers.add((v) => send({ t: 'scrolling', v }));
  rb.addEventListener('click', () => { el.classList.remove('v3d-touched'); send({ t: 'reset' }); });

  const api = { finish: (v) => send({ t: 'finish', v }), ledColor: (v) => send({ t: 'led', v }), reset: () => send({ t: 'reset' }), ready: onReady };
  el._v3d = api; return api;
}
