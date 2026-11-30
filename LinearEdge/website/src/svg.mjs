// SVG assets: logo, profile cross-sections (finish/LED driven by CSS vars), scenes.

let uid = 0;
const id = (p) => `${p}${++uid}`;

// ---------- LOGO (A2 v1) ----------
export function logoMark({ size = 40, stone = 'var(--logo-stone)' } = {}) {
  const g = id('alu');
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 96 96" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e6ea"/><stop offset=".55" stop-color="#9aa1a8"/><stop offset="1" stop-color="#7d848b"/></linearGradient></defs>
  <g transform="translate(4,2)"><path d="M0 26 H74 V92 H60 V40 H0 Z" fill="${stone}"/>
  <path d="M44 20 H80 V54" fill="none" stroke="url(#${g})" stroke-width="7"/>
  <line class="logo-led" x1="62" y1="52" x2="78" y2="52" stroke="#f2a93b" stroke-width="3.4" stroke-linecap="round"/></g></svg>`;
}

export function logo({ tagline = true } = {}) {
  return `<span class="logo">${logoMark({ size: 38 })}<span class="logo-type"><span class="logo-name">LINEAR EDGE</span>${tagline ? '<span class="logo-tag">ARCHITECTURAL PROFILES</span>' : ''}</span></span>`;
}

// ---------- PROFILE CROSS-SECTIONS ----------
// Colours come from CSS custom properties on an ancestor:
//   --finish (profile colour), --led (LED colour), --ctx (context hatching), --ctx-fill
function frame(inner, { vb = '0 0 200 200', label = '' } = {}) {
  const h = id('h'), sh = id('s'), bm = id('b'), gl = id('g');
  return `<svg class="xsec" viewBox="${vb}" role="img" aria-label="${label}">
  <defs>
    <pattern id="${h}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="var(--ctx)" stroke-width="1"/></pattern>
    <linearGradient id="${sh}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
    <linearGradient id="${bm}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--led)" stop-opacity=".75"/><stop offset="1" stop-color="var(--led)" stop-opacity="0"/></linearGradient>
    <filter id="${gl}" filterUnits="userSpaceOnUse" x="-50" y="-50" width="300" height="300"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  ${inner({ hatch: `url(#${h})`, shade: `url(#${sh})`, beam: `url(#${bm})`, glow: `url(#${gl})` })}
  </svg>`;
}

const body = (d, k) => `<path d="${d}" fill="var(--finish)"/><path d="${d}" fill="${k.shade}"/><path d="${d}" fill="none" stroke="var(--edge)" stroke-width=".8"/>`;
const led = (x1, y1, x2, y2, k) => `<line class="led" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--led)" stroke-width="3.2" stroke-linecap="round" filter="${k.glow}"/>`;

export const sections = {
  // Surface LED skirting: wall left, floor bottom, light washes the floor
  skirting: (k) => `
    <rect x="0" y="0" width="58" height="200" fill="var(--ctx-fill)"/><rect x="0" y="0" width="58" height="200" fill="${k.hatch}"/>
    <rect x="0" y="172" width="200" height="28" fill="var(--ctx-fill)"/><rect x="0" y="172" width="200" height="28" fill="${k.hatch}"/>
    <polygon class="beam" points="76,166 196,172 76,172" fill="${k.beam}"/>
    ${body('M58 60 H72 Q75 60 75 63 V158 H79 V164 H72 V172 H58 Z', k)}
    ${led(74, 167, 80, 167, k)}`,
  // Recessed (flush) LED skirting
  'skirting-recessed': (k) => `
    <rect x="0" y="0" width="64" height="200" fill="var(--ctx-fill)"/><rect x="0" y="0" width="64" height="200" fill="${k.hatch}"/>
    <rect x="0" y="172" width="200" height="28" fill="var(--ctx-fill)"/><rect x="0" y="172" width="200" height="28" fill="${k.hatch}"/>
    <rect x="50" y="74" width="14" height="98" fill="var(--bg-cut)"/>
    <polygon class="beam" points="66,164 196,172 66,172" fill="${k.beam}"/>
    ${body('M46 70 H66 V74 H56 V158 H66 V164 H56 V172 H52 V74 H46 Z', k)}
    ${led(62, 167, 68, 167, k)}`,
  // Trimless plasterboard LED profile in the ceiling, light downwards
  trimless: (k) => `
    <rect x="0" y="26" width="200" height="18" fill="var(--ctx-fill)"/><rect x="0" y="26" width="200" height="18" fill="${k.hatch}"/>
    <rect x="86" y="26" width="28" height="18" fill="var(--bg-cut)"/>
    <polygon class="beam" points="90,46 110,46 168,196 32,196" fill="${k.beam}" opacity=".85"/>
    ${body('M70 44 H90 V8 H110 V44 H130 V48 H106 V12 H94 V48 H70 Z', k)}
    <rect x="94" y="40" width="12" height="5" rx="1.5" fill="#fff" opacity=".9"/>
    ${led(96, 44, 104, 44, k)}`,
  // Ceiling cornice / corner LED, light up on the ceiling
  corner: (k) => `
    <rect x="0" y="0" width="40" height="200" fill="var(--ctx-fill)"/><rect x="0" y="0" width="40" height="200" fill="${k.hatch}"/>
    <rect x="0" y="0" width="200" height="34" fill="var(--ctx-fill)"/><rect x="0" y="0" width="200" height="34" fill="${k.hatch}"/>
    <polygon class="beam" points="84,58 94,58 196,36 56,36" fill="var(--led)" opacity=".22"/>
    ${body('M40 96 H92 V58 H86 V90 H40 Z', k)}
    ${body('M40 96 Q70 96 80 70 L86 70 Q76 102 40 102 Z', k)}
    ${led(84, 58, 92, 58, k)}`,
  // Shadow gap (wall / ceiling junction)
  shadow: (k) => `
    <rect x="0" y="0" width="58" height="200" fill="var(--ctx-fill)"/><rect x="0" y="0" width="58" height="200" fill="${k.hatch}"/>
    <rect x="0" y="0" width="200" height="40" fill="var(--ctx-fill)"/><rect x="0" y="0" width="200" height="40" fill="${k.hatch}"/>
    <rect x="58" y="40" width="22" height="16" fill="var(--bg-cut)"/>
    <rect x="58" y="56" width="10" height="144" fill="var(--ctx-fill)"/><rect x="58" y="56" width="10" height="144" fill="${k.hatch}"/>
    <polygon class="beam" points="66,58 140,200 66,200" fill="${k.beam}" opacity=".7"/>
    ${body('M54 40 H84 V44 H62 V56 H68 V60 H58 V44 H54 Z', k)}
    ${led(64, 52, 64, 46, k)}`,
  // LED stair nosing
  stair: (k) => `
    <rect x="0" y="80" width="146" height="24" fill="var(--ctx-fill)"/><rect x="0" y="80" width="146" height="24" fill="${k.hatch}"/>
    <rect x="118" y="104" width="24" height="96" fill="var(--ctx-fill)"/><rect x="118" y="104" width="24" height="96" fill="${k.hatch}"/>
    <polygon class="beam" points="146,112 158,112 196,200 128,200" fill="${k.beam}"/>
    ${body('M96 72 H156 V110 H150 V80 H96 Z', k)}
    <g fill="var(--groove)"><rect x="104" y="72" width="5" height="3"/><rect x="116" y="72" width="5" height="3"/><rect x="128" y="72" width="5" height="3"/><rect x="140" y="72" width="5" height="3"/></g>
    <rect x="144" y="106" width="13" height="4" rx="1.5" fill="#fff" opacity=".9"/>
    ${led(146, 110, 156, 110, k)}`,
  // Anti-slip L stair nosing (no LED, rubber insert)
  'stair-antislip': (k) => `
    <rect x="0" y="80" width="146" height="24" fill="var(--ctx-fill)"/><rect x="0" y="80" width="146" height="24" fill="${k.hatch}"/>
    <rect x="118" y="104" width="24" height="96" fill="var(--ctx-fill)"/><rect x="118" y="104" width="24" height="96" fill="${k.hatch}"/>
    ${body('M100 72 H154 V108 H146 V80 H100 Z', k)}
    <rect x="112" y="66" width="30" height="7" rx="2" fill="#2b2e31"/>
    <g fill="#55595e"><rect x="116" y="66" width="3" height="3"/><rect x="123" y="66" width="3" height="3"/><rect x="130" y="66" width="3" height="3"/><rect x="137" y="66" width="3" height="3"/></g>`,
  // Surface LED channel under a ceiling, light downwards
  channel: (k) => `
    <rect x="0" y="0" width="200" height="40" fill="var(--ctx-fill)"/><rect x="0" y="0" width="200" height="40" fill="${k.hatch}"/>
    <polygon class="beam" points="84,72 116,72 176,198 24,198" fill="${k.beam}" opacity=".85"/>
    ${body('M78 40 H122 V72 H116 V46 H84 V72 H78 Z', k)}
    <rect x="86" y="44" width="28" height="4" fill="#3a3f45"/>
    <rect x="83" y="66" width="34" height="7" rx="2" fill="#fff" opacity=".88"/>
    ${led(88, 70, 112, 70, k)}`,
  // Plain aluminium skirting
  'skirting-plain': (k) => `
    <rect x="0" y="0" width="58" height="200" fill="var(--ctx-fill)"/><rect x="0" y="0" width="58" height="200" fill="${k.hatch}"/>
    <rect x="0" y="172" width="200" height="28" fill="var(--ctx-fill)"/><rect x="0" y="172" width="200" height="28" fill="${k.hatch}"/>
    ${body('M58 84 H70 Q73 84 73 87 V172 H58 Z', k)}`,
};

export function section(type, label = '') {
  const fn = sections[type] || sections.skirting;
  return frame(fn, { label });
}

// ---------- SCENES (applications) ----------
// One-point perspective rooms with lit lines. Pure SVG, theme independent (dark scenes).
export const scenes = {
  corridor: () => {
    const g = id('sg');
    return `<svg class="scene" viewBox="0 0 640 400" role="img" aria-label="Corridor with LED skirting">
    <defs><filter id="${g}" filterUnits="userSpaceOnUse" x="-50" y="-50" width="800" height="500"><feGaussianBlur stdDeviation="3"/></filter>
    <linearGradient id="${g}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2620"/><stop offset="1" stop-color="#4a3f30"/></linearGradient></defs>
    <rect width="640" height="400" fill="#121416"/>
    <polygon points="0,0 250,140 250,250 0,400" fill="#1b1d20"/><polygon points="640,0 390,140 390,250 640,400" fill="#17191c"/>
    <polygon points="0,400 250,250 390,250 640,400" fill="url(#${g}f)"/>
    <rect x="250" y="140" width="140" height="110" fill="#0d0e10"/>
    <polygon points="0,372 250,244 250,248 0,380" fill="#f2a93b" filter="url(#${g})" opacity=".9"/>
    <polygon points="0,376 250,246 250,247 0,378" fill="#ffd28a"/>
    <polygon points="640,372 390,244 390,248 640,380" fill="#f2a93b" filter="url(#${g})" opacity=".9"/>
    <polygon points="640,376 390,246 390,247 640,378" fill="#ffd28a"/>
    <polygon points="0,380 250,248 390,248 640,380 640,400 0,400" fill="#f2a93b" opacity=".08"/>
    </svg>`;
  },
  stairs: () => {
    const g = id('sg');
    let steps = '';
    for (let i = 0; i < 7; i++) {
      const y = 330 - i * 42, x = 120 + i * 40;
      steps += `<polygon points="${x},${y} ${x + 360},${y} ${x + 360},${y + 42} ${x},${y + 42}" fill="${i % 2 ? '#1c1e21' : '#202326'}"/>
      <polygon points="${x},${y} ${x + 360},${y} ${x + 400},${y - 12} ${x + 40},${y - 12}" fill="#2b2e32"/>
      <rect x="${x}" y="${y - 2}" width="360" height="4" fill="#f2a93b" filter="url(#${g})"/>
      <rect x="${x}" y="${y - 1}" width="360" height="1.6" fill="#ffd28a"/>`;
    }
    return `<svg class="scene" viewBox="0 0 640 400" role="img" aria-label="Staircase with LED stair nosings">
    <defs><filter id="${g}" filterUnits="userSpaceOnUse" x="-50" y="-50" width="800" height="500"><feGaussianBlur stdDeviation="3"/></filter></defs>
    <rect width="640" height="400" fill="#111315"/>${steps}</svg>`;
  },
  ceiling: () => {
    const g = id('sg');
    const lines = [0.2, 0.5, 0.8].map((f) => {
      const xt = 200 + 240 * f, xb = -80 + 800 * f;
      return `<polygon points="${xt - 1.5},150 ${xt + 1.5},150 ${xb + 4},0 ${xb - 4},0" fill="#f2a93b" filter="url(#${g})"/><polygon points="${xt - .6},150 ${xt + .6},150 ${xb + 1.5},0 ${xb - 1.5},0" fill="#fff1d6"/>`;
    }).join('');
    return `<svg class="scene" viewBox="0 0 640 400" role="img" aria-label="Ceiling with trimless LED lines">
    <defs><filter id="${g}" filterUnits="userSpaceOnUse" x="-100" y="-50" width="900" height="500"><feGaussianBlur stdDeviation="3.5"/></filter>
    <radialGradient id="${g}r" cx=".5" cy=".1" r=".9"><stop offset="0" stop-color="#3a3328"/><stop offset="1" stop-color="#121416"/></radialGradient></defs>
    <rect width="640" height="400" fill="url(#${g}r)"/>
    <polygon points="0,0 640,0 440,150 200,150" fill="#1f2124"/>
    <polygon points="200,150 440,150 440,290 200,290" fill="#16181a"/>
    <polygon points="0,400 200,290 440,290 640,400" fill="#26221c"/>
    ${lines}</svg>`;
  },
};

// ---------- 3D MODELS (same geometry as the sections above, for the WebGL viewer) ----------
// Units = the 200x200 section viewBox (y down). ctx = plaster/stone volumes, profile = aluminium outline(s),
// led = strip position, diffuser = opal cover, beam = main light direction (x right, y down), insert = rubber.
export const models = {
  skirting: { cam: [1, -0.45],  ctx: [[0, 0, 58, 200], [0, 172, 200, 28]], profile: ['M58 60 H72 Q75 60 75 63 V158 H79 V164 H72 V172 H58 Z'], led: [77, 166.5], diffuser: [72, 164, 7, 2.6], beam: [0.25, 1] },
  'skirting-recessed': { cam: [1, -0.45],  ctx: [[0, 0, 50, 200], [50, 0, 14, 70], [0, 172, 200, 28]], profile: ['M46 70 H66 V74 H56 V158 H66 V164 H56 V172 H52 V74 H46 Z'], led: [62, 166.5], diffuser: [56, 164, 10, 2.6], beam: [0.25, 1] },
  trimless: { cam: [0.45, 1],  ctx: [[0, 26, 86, 18], [114, 26, 86, 18]], profile: ['M70 44 H90 V8 H110 V44 H130 V48 H106 V12 H94 V48 H70 Z'], led: [100, 41], diffuser: [94, 42, 12, 4], beam: [0, 1] },
  corner: { cam: [1, 0.75],  ctx: [[0, 0, 40, 200], [40, 0, 160, 34]], profile: ['M40 96 H92 V58 H86 V90 H40 Z', 'M40 96 Q70 96 80 70 L86 70 Q76 102 40 102 Z'], led: [89, 60], diffuser: [86, 57, 6, 2.4], beam: [0.35, -1] },
  shadow: { cam: [1, 0.8],  ctx: [[0, 0, 58, 200], [58, 0, 142, 40], [58, 56, 10, 144]], profile: ['M54 40 H84 V44 H62 V56 H68 V60 H58 V44 H54 Z'], led: [64, 50], diffuser: [62, 47, 4, 6], beam: [0.3, 1] },
  stair: { cam: [0.9, -0.75],  ctx: [[0, 80, 146, 24], [118, 104, 24, 96]], profile: ['M96 72 H156 V110 H150 V80 H96 Z'], led: [150.5, 108], diffuser: [144, 106, 13, 4], beam: [0.2, 1], grooves: [[104, 72, 5, 3], [116, 72, 5, 3], [128, 72, 5, 3], [140, 72, 5, 3]] },
  'stair-antislip': { cam: [0.9, -0.75],  ctx: [[0, 80, 146, 24], [118, 104, 24, 96]], profile: ['M100 72 H154 V108 H146 V80 H100 Z'], insert: [112, 66, 30, 7] },
  channel: { cam: [0.45, 1],  ctx: [[0, 0, 200, 40]], profile: ['M78 40 H122 V72 H116 V46 H84 V72 H78 Z'], led: [100, 49], diffuser: [83, 66, 34, 7], beam: [0, 1] },
  'skirting-plain': { cam: [1, -0.45],  ctx: [[0, 0, 58, 200], [0, 172, 200, 28]], profile: ['M58 84 H70 Q73 84 73 87 V172 H58 Z'] },
};
