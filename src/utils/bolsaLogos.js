/**
 * Logos propios de la bolsa (no son las marcas reales).
 * Cada empresa tiene 3 variantes. Rotan solas cada 8 h, desfasadas
 * para que no cambien todas al mismo tiempo. Ningún dibujo se repite.
 */
const VARIANTE_MS = 8 * 60 * 60 * 1000;

const LOGOS = {
  AAPL: {
    bg: '#1d1d1f',
    marks: [
      '<path d="M0-12 L11-2 L0 12 L-11-2 Z" fill="#f5f5f7"/><circle cx="0" cy="-1" r="3.2" fill="#1d1d1f"/>',
      '<circle cx="0" cy="0" r="11" fill="none" stroke="#f5f5f7" stroke-width="2.4"/><path d="M0-8 L6 4 H-6 Z" fill="#f5f5f7"/>',
      '<rect x="-10" y="-10" width="20" height="20" rx="5" fill="#f5f5f7"/><path d="M-5 4 L0-6 L5 4 Z" fill="#1d1d1f"/>'
    ]
  },
  AMZN: {
    bg: '#232f3e',
    marks: [
      '<path d="M-11-3 L0-9 L11-3 V8 L0 13 L-11 8 Z" fill="none" stroke="#ff9900" stroke-width="2"/><path d="M-11-3 L0 3 L11-3" fill="none" stroke="#ff9900" stroke-width="2"/>',
      '<path d="M-12 2 H6 L2-8" fill="none" stroke="#ff9900" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M2-2 L8-8 L8 0" fill="none" stroke="#ff9900" stroke-width="2.4" stroke-linecap="round"/>',
      '<rect x="-11" y="-8" width="22" height="5" rx="1" fill="#ff9900"/><rect x="-11" y="-1" width="22" height="5" rx="1" fill="#ff9900"/><rect x="-11" y="6" width="14" height="5" rx="1" fill="#ff9900"/>'
    ]
  },
  DIS: {
    bg: '#1a1a2e',
    marks: [
      '<rect x="-12" y="-1" width="6" height="13" rx="1" fill="#9ad7ef"/><rect x="-3" y="-10" width="6" height="22" rx="1" fill="#9ad7ef"/><rect x="6" y="-1" width="6" height="13" rx="1" fill="#9ad7ef"/>',
      '<path d="M-11 10 V0 L0-10 L11 0 V10 Z" fill="#9ad7ef"/><rect x="-1" y="-12" width="2" height="6" fill="#9ad7ef"/>',
      '<circle cx="0" cy="-2" r="6" fill="#9ad7ef"/><path d="M-8 10 L0-2 L8 10 Z" fill="#9ad7ef"/>'
    ]
  },
  GOOGL: {
    bg: '#174ea6',
    marks: [
      '<path d="M7-7 A11 11 0 1 0 8 6" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><circle cx="8" cy="0" r="2.3" fill="#ffffff"/>',
      '<circle cx="-6" cy="-5" r="3" fill="#ffffff"/><circle cx="6" cy="-5" r="3" fill="#ffffff"/><circle cx="-6" cy="6" r="3" fill="#ffffff"/><circle cx="6" cy="6" r="3" fill="none" stroke="#ffffff" stroke-width="2"/>',
      '<circle cx="0" cy="0" r="9" fill="none" stroke="#ffffff" stroke-width="2.4"/><circle cx="0" cy="0" r="3" fill="#ffffff"/>'
    ]
  },
  HD: {
    bg: '#f96302',
    marks: [
      '<path d="M0-12 L13 1 H8 V12 H-8 V1 H-13 Z" fill="#ffffff"/>',
      '<path d="M-3-12 H3 V-2 H10 L6 4 H3 V12 H-3 V4 H-10 L-6-2 H-3 Z" fill="#ffffff"/>',
      '<path d="M-12 4 L0-10 L12 4" fill="none" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/><rect x="-6" y="4" width="12" height="8" fill="#ffffff"/>'
    ]
  },
  JPM: {
    bg: '#0d2240',
    marks: [
      '<rect x="-12" y="-11" width="24" height="3" fill="#d4b483"/><rect x="-8" y="-8" width="4" height="15" fill="#d4b483"/><rect x="4" y="-8" width="4" height="15" fill="#d4b483"/><rect x="-12" y="7" width="24" height="3" fill="#d4b483"/>',
      '<circle cx="0" cy="0" r="10" fill="none" stroke="#d4b483" stroke-width="2.4"/><circle cx="0" cy="0" r="3" fill="#d4b483"/><path d="M0-10 V-6 M0 6 V10 M-10 0 H-6 M6 0 H10" stroke="#d4b483" stroke-width="2"/>',
      '<ellipse cx="0" cy="-4" rx="8" ry="4" fill="none" stroke="#d4b483" stroke-width="2"/><ellipse cx="0" cy="2" rx="8" ry="4" fill="none" stroke="#d4b483" stroke-width="2"/><ellipse cx="0" cy="8" rx="8" ry="4" fill="#d4b483"/>'
    ]
  },
  KO: {
    bg: '#e10600',
    marks: [
      '<circle cx="-4" cy="2" r="7" fill="#ffffff"/><circle cx="6" cy="-3" r="4.2" fill="#ffffff"/>',
      '<path d="M0-12 C6-6 6 2 0 12 C-6 2 -6-6 0-12 Z" fill="#ffffff"/>',
      '<path d="M-12 4 Q0-10 12 4" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/><circle cx="-6" cy="6" r="2.2" fill="#ffffff"/><circle cx="5" cy="7" r="1.6" fill="#ffffff"/>'
    ]
  },
  META: {
    bg: '#0668e1',
    marks: [
      '<path d="M-12 0 C-12-8 -4-8 0 0 C4-8 12-8 12 0 C12 8 4 8 0 0 C-4 8 -12 8 -12 0 Z" fill="none" stroke="#ffffff" stroke-width="2.3"/>',
      '<circle cx="-5" cy="0" r="6" fill="none" stroke="#ffffff" stroke-width="2.2"/><circle cx="5" cy="0" r="6" fill="none" stroke="#ffffff" stroke-width="2.2"/>',
      '<path d="M-8 8 H4 L10 2 V-6 H-2 L-8 0 Z" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>'
    ]
  },
  MSFT: {
    bg: '#107c10',
    marks: [
      '<path d="M-11-11 H5 L11-5 V11 H-11 Z" fill="#ffffff"/><path d="M5-11 V-5 H11" fill="none" stroke="#107c10" stroke-width="1.6"/>',
      '<rect x="-10" y="-10" width="8" height="8" rx="1" fill="#ffffff"/><rect x="2" y="-6" width="8" height="8" rx="1" fill="#ffffff"/><rect x="-6" y="2" width="8" height="8" rx="1" fill="#ffffff"/>',
      '<rect x="-11" y="-11" width="22" height="22" rx="3" fill="none" stroke="#ffffff" stroke-width="2.4"/><path d="M-11 0 H11 M0-11 V11" stroke="#ffffff" stroke-width="1.6"/>'
    ]
  },
  NFLX: {
    bg: '#b20710',
    marks: [
      '<rect x="-11" y="-11" width="22" height="22" rx="4" fill="none" stroke="#ffffff" stroke-width="2.2"/><path d="M-4-6 L8 0 L-4 6 Z" fill="#ffffff"/>',
      '<rect x="-11" y="-8" width="4" height="16" rx="1" fill="#ffffff"/><rect x="7" y="-8" width="4" height="16" rx="1" fill="#ffffff"/><path d="M-6-6 H6 M-6 0 H6 M-6 6 H6" stroke="#ffffff" stroke-width="1.6"/>',
      '<path d="M-10-8 H6 L10-4 V8 H-6 L-10 4 Z" fill="#ffffff"/>'
    ]
  },
  PEP: {
    bg: '#004b93',
    marks: [
      '<circle cx="0" cy="0" r="11" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M-11 0 H11 M0-11 V11" stroke="#ffffff" stroke-width="1.6"/><path d="M-8-6 Q0 0 -8 6 M8-6 Q0 0 8 6" fill="none" stroke="#ffffff" stroke-width="1.5"/>',
      '<circle cx="0" cy="-2" r="5" fill="#ffffff"/><path d="M0 4 V12" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>',
      '<path d="M-12-2 Q0-10 12-2 M-12 4 Q0-4 12 4 M-12 10 Q0 2 12 10" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>'
    ]
  },
  V: {
    bg: '#1a1f71',
    marks: [
      '<path d="M-12-9 L0 12 L12-9 H6 L0 3 L-6-9 Z" fill="#f7b600"/>',
      '<rect x="-11" y="-8" width="22" height="16" rx="3" fill="none" stroke="#f7b600" stroke-width="2.2"/><path d="M-4 8 V12 H4" fill="none" stroke="#f7b600" stroke-width="2"/>',
      '<path d="M-12 2 L-4-10 H4 L12 2 L4 10 H-4 Z" fill="#f7b600"/>'
    ]
  },
  NVDA: {
    bg: '#1b1b1b',
    marks: [
      '<rect x="-7" y="-7" width="14" height="14" rx="2" fill="#76b900"/><rect x="-3" y="-3" width="6" height="6" fill="#1b1b1b"/><path d="M-7-3 H-12 M-7 3 H-12 M7-3 H12 M7 3 H12 M-3-7 V-12 M3-7 V-12 M-3 7 V12 M3 7 V12" stroke="#76b900" stroke-width="2"/>',
      '<path d="M0-12 L11-6 V6 L0 12 L-11 6 V-6 Z" fill="none" stroke="#76b900" stroke-width="2"/><circle cx="0" cy="0" r="3" fill="#76b900"/>',
      '<circle cx="0" cy="0" r="3" fill="#76b900"/><path d="M0-4 V-12 M0 4 V12 M-4 0 H-12 M4 0 H12 M-3-3 L-9-9 M3-3 L9-9 M-3 3 L-9 9 M3 3 L9 9" stroke="#76b900" stroke-width="2" stroke-linecap="round"/>'
    ]
  },
  TSLA: {
    bg: '#cc0000',
    marks: [
      '<path d="M3-13 L-7 1 H1 L-4 13 L9-2 H3 Z" fill="#ffffff"/>',
      '<circle cx="0" cy="0" r="11" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M2-8 L-4 1 H1 L-2 8 L5-1 H2 Z" fill="#ffffff"/>',
      '<path d="M-12 6 L0-12 L4-2 L12-6 L2 12 L-2 2 Z" fill="#ffffff"/>'
    ]
  },
  WMT: {
    bg: '#0071ce',
    marks: [
      '<path d="M-11-8 H-6 L-3 5 H9" fill="none" stroke="#ffc220" stroke-width="2.2" stroke-linecap="round"/><path d="M-4 1 H10 L8-5 H-1" fill="none" stroke="#ffc220" stroke-width="2.2" stroke-linejoin="round"/><circle cx="-1" cy="9" r="2" fill="#ffc220"/><circle cx="7" cy="9" r="2" fill="#ffc220"/>',
      '<path d="M-6-10 H8 L10-2 V8 H-8 V-2 Z" fill="none" stroke="#ffc220" stroke-width="2.2" stroke-linejoin="round"/><path d="M-6-10 V-4 H2" fill="none" stroke="#ffc220" stroke-width="2"/>',
      '<path d="M-8-6 H8 L10 2 V4 H-10 Z" fill="#ffc220"/><circle cx="0" cy="9" r="3" fill="none" stroke="#ffc220" stroke-width="2"/>'
    ]
  },
  MCDN: {
    bg: '#27251f',
    marks: [
      '<rect x="-10" y="-9" width="20" height="4" rx="2" fill="#ffc72c"/><rect x="-10" y="-2" width="20" height="4" rx="2" fill="#ffc72c"/><rect x="-10" y="5" width="20" height="4" rx="2" fill="#ffc72c"/>',
      '<rect x="-3" y="-11" width="2" height="6" fill="#ffc72c"/><rect x="1" y="-12" width="2" height="7" fill="#ffc72c"/><rect x="5" y="-10" width="2" height="5" fill="#ffc72c"/><path d="M-8 2 H8 L6 12 H-6 Z" fill="#ffc72c"/>',
      '<path d="M-4-12 H6 L8-4 V6 H-6 V-4 Z" fill="#ffc72c"/><path d="M-6 2 H-2" stroke="#27251f" stroke-width="1.6"/>'
    ]
  }
};

function indiceVariante(symbol, total) {
  const s = String(symbol || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
  const phase = h % VARIANTE_MS;
  return Math.floor((Date.now() + phase) / VARIANTE_MS) % total;
}

export function tieneLogo(symbol) {
  return Boolean(LOGOS[String(symbol || '').toUpperCase()]);
}

/** SVG del logo vigente de esa empresa. */
export function logoSvg(symbol, x, y, size = 36) {
  const L = LOGOS[String(symbol || '').toUpperCase()];
  if (!L?.marks?.length) return '';
  const mark = L.marks[indiceVariante(symbol, L.marks.length)];
  const s = Number(size) || 36;
  return `<g transform="translate(${x} ${y})">
    <rect width="${s}" height="${s}" rx="${Math.round(s * 0.28)}" fill="${L.bg}"/>
    <g transform="translate(${s / 2} ${s / 2})">
      ${mark}
    </g>
  </g>`;
}

/** Serie real guardada, cerrando en el precio actual. */
export function serieReal(history, symbol, now) {
  const key = String(symbol || '').toUpperCase();
  const raw = Array.isArray(history?.[key]) ? history[key] : [];
  const arr = raw.map(Number).filter((n) => Number.isFinite(n) && n > 0);
  const live = Number(now);
  if (Number.isFinite(live) && live > 0 && arr[arr.length - 1] !== live) arr.push(live);
  if (arr.length < 2 && Number.isFinite(live)) return [live, live];
  return arr.slice(-10);
}

export function sparkline(points, x, y, w, h, color) {
  const arr = (points || []).map(Number).filter((n) => Number.isFinite(n));
  if (arr.length < 2) return '';
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const span = max - min || Math.max(Math.abs(max) * 0.01, 0.01);
  const pts = arr
    .map((v, i) => {
      const px = x + (i / (arr.length - 1)) * w;
      const py = y + h - ((v - min) / span) * h;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');
  return `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
}