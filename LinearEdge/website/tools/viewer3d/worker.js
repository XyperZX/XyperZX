// Runs the whole 3D scene in a worker on an OffscreenCanvas: the page's main thread never waits for WebGL.
import { create } from './core.js';

// Stand-in for the DOM element OrbitControls listens to; the page forwards pointer events here.
class ElementProxy extends EventTarget {
  constructor() { super(); this.style = {}; this.clientWidth = 1; this.clientHeight = 1; this.left = 0; this.top = 0; this.ownerDocument = this; }
  getBoundingClientRect() { return { left: this.left, top: this.top, width: this.clientWidth, height: this.clientHeight, right: this.left + this.clientWidth, bottom: this.top + this.clientHeight, x: this.left, y: this.top }; }
  getRootNode() { return this; }
  setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; } focus() {}
}
const proxy = new ElementProxy();
let api = null;

self.onmessage = async ({ data: m }) => {
  if (m.t === 'init') {
    proxy.clientWidth = m.width; proxy.clientHeight = m.height;
    api = await create({ canvas: m.canvas, dom: proxy, spec: m.spec, width: m.width, height: m.height, dpr: m.dpr, coarse: m.coarse, still: m.still, emit: (type) => self.postMessage({ t: type }) });
    return;
  }
  if (m.t === 'event') {
    const e = new Event(m.type, { cancelable: true });
    Object.assign(e, m.e, { preventDefault() {}, stopPropagation() {} });
    proxy.dispatchEvent(e); return;
  }
  if (m.t === 'rect') { Object.assign(proxy, { left: m.left, top: m.top, clientWidth: m.width, clientHeight: m.height }); return; }
  if (!api) return;
  if (m.t === 'size') { proxy.clientWidth = m.width; proxy.clientHeight = m.height; api.size(m.width, m.height); }
  else if (m.t === 'finish') api.finish(m.v);
  else if (m.t === 'led') api.ledColor(m.v);
  else if (m.t === 'reset') api.reset();
  else if (m.t === 'visible') api.visible(m.v);
  else if (m.t === 'scrolling') api.scrolling(m.v);
};
