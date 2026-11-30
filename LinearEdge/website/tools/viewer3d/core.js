// Linear Edge 3D profile viewer (bundled to static/assets/js/viewer3d.js by tools/viewer3d/build.mjs).
// Each [data-3d] element holds a model spec (see src/svg.mjs `models`): the section outline is extruded into
// a real aluminium bar, set into plaster/stone, and its LED strip lights the surfaces with an area light + bloom.
// Renders only while something moves (damping, intro sway, a colour change) and only while on screen.
import {
  Box3, Spherical, WebGLRenderer, Scene, PerspectiveCamera, Color, Shape, Path, ExtrudeGeometry, BoxGeometry, Mesh, Group,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, RectAreaLight, AmbientLight, DirectionalLight,
  PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace, Vector2, Vector3, MathUtils, PlaneGeometry, CanvasTexture,
  AdditiveBlending, DoubleSide, HalfFloatType, WebGLRenderTarget,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const LEN = 260;
const RAF = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(() => f(performance.now()), 16); // bar length shown, in section units

// Finishes: anodised = real metal; powder coat = dielectric with a soft sheen; stainless = polished metal.
const FIN = {
  anod: { c: '#c9ced3', metal: 1, rough: 0.34 },
  black: { c: '#1e2022', metal: 0.05, rough: 0.5, coat: 0.25 },
  white: { c: '#efeeea', metal: 0, rough: 0.55, coat: 0.2 },
  anth: { c: '#3d4146', metal: 0.25, rough: 0.48, coat: 0.2 },
  grey: { c: '#8f9499', metal: 0.6, rough: 0.42 },
  bronze: { c: '#8a6a44', metal: 1, rough: 0.36 },
  ral: { c: '#6d7f74', metal: 0.05, rough: 0.5, coat: 0.2 },
  gold: { c: '#d9b25a', metal: 1, rough: 0.22 },
  steel: { c: '#d8dadc', metal: 1, rough: 0.14 },
};

// Minimal SVG path parser for the outlines we use (M H V L Q Z, absolute). Returns a THREE.Shape in viewer space.
function toShape(d) {
  const s = new Shape(); const tok = d.match(/[MHVLQZ]|-?\d*\.?\d+/g); let i = 0, x = 0, y = 0, cmd = '';
  const X = (v) => v - 100, Y = (v) => 100 - v; const n = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') { x = n(); y = n(); s.moveTo(X(x), Y(y)); cmd = 'L'; }
    else if (cmd === 'L') { x = n(); y = n(); s.lineTo(X(x), Y(y)); }
    else if (cmd === 'H') { x = n(); s.lineTo(X(x), Y(y)); }
    else if (cmd === 'V') { y = n(); s.lineTo(X(x), Y(y)); }
    else if (cmd === 'Q') { const cx = n(), cy = n(); x = n(); y = n(); s.quadraticCurveTo(X(cx), Y(cy), X(x), Y(y)); }
    else if (cmd === 'Z') { s.closePath(); }
  }
  return s;
}
const rectBox = ([x, y, w, h], depth, mat) => {
  const m = new Mesh(new BoxGeometry(w, h, depth), mat);
  m.position.set(x + w / 2 - 100, 100 - (y + h / 2), 0); return m;
};

const mkCanvas = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function plasterTexture() { // fine plaster grain, keeps big surfaces from looking like CG plastic
  const c = mkCanvas(256, 256); const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const v = 236 + Math.random() * 16; img.data[i] = v; img.data[i + 1] = v - 2; img.data[i + 2] = v - 6; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = 1000; t.repeat.set(3, 3); return t;
}
function glowTexture() {
  const c = mkCanvas(64, 64); const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
}

// opts: { canvas, dom (element or proxy for the controls), spec, width, height, dpr, coarse, still, emit(type) }
export async function create(opts) {
  const { canvas, dom, spec, coarse, still, emit = () => {} } = opts;
  let width = opts.width, height = opts.height;
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: !coarse, alpha: false, powerPreference: 'high-performance' }); }
  catch { emit('fail'); return null; }
  const W = () => width, H = () => height;
  renderer.setPixelRatio(Math.min(opts.dpr || 1, coarse ? 1.5 : 2));
  renderer.setSize(W(), H(), false);
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = SRGBColorSpace;
  RectAreaLightUniformsLib.init();
  // software rasterisers (no GPU) get a single still frame until someone drags
  const gl = renderer.getContext(); const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  const soft = /SwiftShader|llvmpipe|Software|Microsoft Basic/i.test(gpu);
  if (soft) renderer.setPixelRatio(1);

  const scene = new Scene(); scene.background = new Color(spec.bg || '#0e1012');
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = spec.led ? 0.45 : 0.8;

  const camera = new PerspectiveCamera(32, W() / H(), 1, 4000);
  const root = new Group(); scene.add(root);

  // context: plaster / stone volumes, a little longer than the bar
  const plaster = new MeshStandardMaterial({ color: spec.stone ? '#d9d4cc' : '#ece8e1', roughness: 0.92, metalness: 0, map: plasterTexture() });

  // the profile
  const f = FIN[spec.finish] || FIN.anod;
  const metal = new MeshPhysicalMaterial({ color: f.c, metalness: f.metal, roughness: f.rough, clearcoat: f.coat || 0, clearcoatRoughness: 0.35, envMapIntensity: 0.8 });
  const geoOpt = { depth: LEN, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.25, bevelSegments: 2, curveSegments: 24 };
  spec.profile.forEach((d) => { const g = new ExtrudeGeometry(toShape(d), geoOpt); g.translate(0, 0, -LEN / 2); root.add(new Mesh(g, metal)); });
  (spec.grooves || []).forEach((r) => root.add(rectBox(r, LEN, new MeshStandardMaterial({ color: '#2a2c2e', roughness: 0.8 }))));
  if (spec.insert) root.add(rectBox(spec.insert, LEN, new MeshStandardMaterial({ color: '#202224', roughness: 0.95 })));
  // the wall / floor / ceiling, cropped to a sample block around the profile (in section units, y down)
  const nums = spec.profile.join(' ').match(/-?\d*\.?\d+/g).map(Number); const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
  const M = 62, bx0 = Math.min(...xs) - M, bx1 = Math.max(...xs) + M, by0 = Math.min(...ys) - M, by1 = Math.max(...ys) + M;
  (spec.ctx || []).forEach(([x, y, w, h]) => { const x0 = Math.max(x, bx0), y0 = Math.max(y, by0), x1 = Math.min(x + w, bx1), y1 = Math.min(y + h, by1); if (x1 - x0 > 0.5 && y1 - y0 > 0.5) root.add(rectBox([x0, y0, x1 - x0, y1 - y0], LEN, plaster)); });

  // LED strip, opal diffuser, area light and glow
  let led = null;
  if (spec.led) {
    const ledColor = new Color(spec.ledColor || '#ffcd85');
    const opal = new MeshStandardMaterial({ color: '#ffffff', emissive: ledColor, emissiveIntensity: 5, roughness: 0.4 });
    const dif = spec.diffuser ? rectBox(spec.diffuser, LEN, opal) : null; if (dif) root.add(dif);
    const [lx, ly] = spec.led; const pos = new Vector3(lx - 100, 100 - ly, 0);
    const dir = new Vector3(spec.beam[0], -spec.beam[1], 0).normalize();
    const area = new RectAreaLight(ledColor, 4.5, 3.5, LEN - 24); // narrow strip running along the bar (local Y = world Z)
    area.up.set(0, 0, 1); area.position.copy(pos).addScaledVector(dir, 1.5);
    if (spec.diffuser) { // light leaves through the outer face of the opal cover
      const [x, y, w, h] = spec.diffuser; const c = new Vector3(x + w / 2 - 100, 100 - (y + h / 2), 0);
      const half = Math.abs(dir.x) * w / 2 + Math.abs(dir.y) * h / 2; area.position.copy(c).addScaledVector(dir, half + 0.8);
    } area.lookAt(area.position.clone().addScaledVector(dir, 50)); root.add(area);
    const glowMat = { opacity: 0, color: new Color() }; // bloom does the glow
    led = { color: ledColor, opal, area, glowMat, on: true };
  }
  scene.add(new AmbientLight('#ffffff', spec.led ? 0.08 : 0.25));
  const key = new DirectionalLight('#fff4e6', spec.led ? 0.5 : 1.1); key.position.set(-160, 220, 260); scene.add(key);

  // post: bloom for the LED (half resolution), MSAA on desktop
  const rt = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: coarse || soft ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const BLOOM = spec.diffuser && spec.diffuser[2] > 20 ? 0.4 : 0.7;
  const bloom = new UnrealBloomPass(new Vector2(W() / 2, H() / 2), spec.led ? BLOOM : 0, 0.45, 2.6);
  if (spec.led) composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // camera: three-quarter view of the cut end, the bar running away into the room
  // focus on the profile itself, seen from the room side (spec.cam, in section coordinates) at three-quarters
  const pb = new Box3(); root.children.forEach((m) => { if (m.material === metal) pb.expandByObject(m); });
  const target = pb.getCenter(new Vector3()); target.z = LEN / 2 - 45;
  const cam = spec.cam || [1, -0.4];
  const dirv = new Vector3(cam[0], -cam[1], 1.7).normalize();
  const sph = new Spherical().setFromVector3(dirv);
  const controls = new OrbitControls(camera, dom);
  controls.target.copy(target); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.minDistance = 90; controls.maxDistance = 560; controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.6;
  controls.minPolarAngle = Math.max(0.08, sph.phi - 1.0); controls.maxPolarAngle = Math.min(Math.PI - 0.08, sph.phi + 1.0);
  controls.minAzimuthAngle = sph.theta - 1.2; controls.maxAzimuthAngle = sph.theta + 1.2;
  const block = Math.max(bx1 - bx0, by1 - by0); const home = { az: sph.theta, pol: sph.phi, dist: spec.dist || block * 2.15 };
  const place = (az, pol, dist) => { camera.position.setFromSphericalCoords(dist, pol, az).add(target); camera.lookAt(target); };
  // key light from the camera's side, well off the mirror angle of the cut end
  key.position.copy(target).add(new Vector3().setFromSphericalCoords(600, Math.max(0.4, home.pol - 0.9), home.az - 1.1));
  place(home.az, home.pol, home.dist); controls.update();

  // render on demand
  const stats = { n: 0, ms: 0 };
  let visible = true, need = true, raf = 0, sway = !still && !soft, t0 = performance.now(), touched = false;
  // adaptive quality: if frames run long, lower pixel ratio, then drop the bloom
  let level = 0, slow = 0; const LEVELS = [() => renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.25)), () => renderer.setPixelRatio(1), () => { bloom.enabled = false; }];
  const adapt = (ms) => { if (ms > 14) slow++; else slow = Math.max(0, slow - 1); if (slow > 6 && level < LEVELS.length) { LEVELS[level++](); slow = 0; resize(); } };
  // page scrolling has priority: hold renders until the scroll settles
  let scrolling = false;
  const frame = (now) => {
    raf = 0;
    if (sway && !touched) { const k = Math.min(1, (now - t0) / 6000); const e = Math.sin(k * Math.PI * 2) * (1 - k) * 0.32; place(home.az + e, home.pol + e * 0.12, home.dist); need = true; if (k >= 1) sway = false; }
    const moving = controls.update();
    if (scrolling && !touched) { need = true; return; }
    if (need || moving) { const a0 = performance.now(); composer.render(); const ms = performance.now() - a0; stats.n++; stats.ms += ms; adapt(ms); need = false; }
    if (visible && (moving || (sway && !touched))) raf = RAF(frame);
  };
  const kick = () => { need = true; if (!raf && visible) raf = RAF(frame); };
  controls.addEventListener('start', () => { if (!touched) emit('touched'); touched = true; kick(); });
  controls.addEventListener('change', kick);
  const resize = () => { const w = W(), h = H(); if (!w || !h) return; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); kick(); };
  // compile shaders before the first frame (in a worker this never touches the page's main thread)
  try { await renderer.compileAsync(scene, camera); } catch { /* compiles on first render */ }
  resize(); kick(); emit('ready');
  const api = {
    finish(key) { const fx = FIN[key] || FIN.anod; metal.color.set(fx.c); metal.metalness = fx.metal; metal.roughness = fx.rough; metal.clearcoat = fx.coat || 0; kick(); },
    ledColor(css) { if (!led) return; if (css === 'off') { led.on = false; led.opal.emissiveIntensity = 0; led.area.intensity = 0; led.glowMat.opacity = 0; bloom.strength = 0; scene.environmentIntensity = 0.55; key.intensity = 0.7; }
      else { led.on = true; led.color.set(css); led.opal.emissive.copy(led.color); led.area.color.copy(led.color); led.glowMat.color.copy(led.color); led.opal.emissiveIntensity = 5; led.area.intensity = 4.5; led.glowMat.opacity = 0.32; bloom.strength = BLOOM; scene.environmentIntensity = 0.45; key.intensity = 0.5; } kick(); },
    reset() { touched = false; sway = !still && !soft; t0 = performance.now(); place(home.az, home.pol, home.dist); controls.update(); kick(); },
    size(w, h) { width = w; height = h; resize(); },
    visible(v) { visible = v; if (v) kick(); },
    scrolling(v) { scrolling = v; if (!v) kick(); },
    stats,
  };
  return api;
}
