/**
 * Logos propios de la bolsa (no son las marcas reales).
 * Uno distinto por símbolo. Para cambiar el de una empresa, reemplazá solo su `mark`.
 * El dibujo está centrado en 0,0 y cabe en ±14.
 */
const LOGOS = {
  AAPL: { bg: '#1d1d1f', fg: '#f5f5f7', mark: '<path d="M0-12 L11-2 L0 12 L-11-2 Z" fill="#f5f5f7"/><circle cx="0" cy="-1" r="3.2" fill="#1d1d1f"/>' },
  AMZN: { bg: '#232f3e', fg: '#ff9900', mark: '<path d="M-11-3 L0-9 L11-3 V8 L0 13 L-11 8 Z" fill="none" stroke="#ff9900" stroke-width="2"/><path d="M-11-3 L0 3 L11-3" fill="none" stroke="#ff9900" stroke-width="2"/>' },
  DIS: { bg: '#1a1a2e', fg: '#9ad7ef', mark: '<rect x="-12" y="-1" width="6" height="13" rx="1" fill="#9ad7ef"/><rect x="-3" y="-10" width="6" height="22" rx="1" fill="#9ad7ef"/><rect x="6" y="-1" width="6" height="13" rx="1" fill="#9ad7ef"/>' },
  GOOGL: { bg: '#174ea6', fg: '#ffffff', mark: '<path d="M7-7 A11 11 0 1 0 8 6" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><circle cx="8" cy="0" r="2.3" fill="#ffffff"/>' },
  HD: { bg: '#f96302', fg: '#ffffff', mark: '<path d="M0-12 L13 1 H8 V12 H-8 V1 H-13 Z" fill="#ffffff"/>' },
  JPM: { bg: '#0d2240', fg: '#d4b483', mark: '<rect x="-12" y="-11" width="24" height="3" fill="#d4b483"/><rect x="-8" y="-8" width="4" height="15" fill="#d4b483"/><rect x="4" y="-8" width="4" height="15" fill="#d4b483"/><rect x="-12" y="7" width="24" height="3" fill="#d4b483"/>' },
  KO: { bg: '#e10600', fg: '#ffffff', mark: '<circle cx="-4" cy="2" r="7" fill="#ffffff"/><circle cx="6" cy="-3" r="4.2" fill="#ffffff"/>' },
  META: { bg: '#0668e1', fg: '#ffffff', mark: '<path d="M-12 0 C-12-8 -4-8 0 0 C4-8 12-8 12 0 C12 8 4 8 0 0 C-4 8 -12 8 -12 0 Z" fill="none" stroke="#ffffff" stroke-width="2.3"/>' },
  MSFT: { bg: '#107c10', fg: '#ffffff', mark: '<path d="M-11-11 H5 L11-5 V11 H-11 Z" fill="#ffffff"/><path d="M5-11 V-5 H11" fill="none" stroke="#107c10" stroke-width="1.6"/>' },
  NFLX: { bg: '#b20710', fg: '#ffffff', mark: '<rect x="-11" y="-11" width="22" height="22" rx="4" fill="none" stroke="#ffffff" stroke-width="2.2"/><path d="M-4-6 L8 0 L-4 6 Z" fill="#ffffff"/>' },
  PEP: { bg: '#004b93', fg: '#ffffff', mark: '<circle cx="0" cy="0" r="11" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M-11 0 H11 M0-11 V11" stroke="#ffffff" stroke-width="1.6"/><path d="M-8-6 Q0 0 -8 6 M8-6 Q0 0 8 6" fill="none" stroke="#ffffff" stroke-width="1.5"/>' },
  V: { bg: '#1a1f71', fg: '#f7b600', mark: '<path d="M-12-9 L0 12 L12-9 H6 L0 3 L-6-9 Z" fill="#f7b600"/>' },
  NVDA: { bg: '#1b1b1b', fg: '#76b900', mark: '<rect x="-7" y="-7" width="14" height="14" rx="2" fill="#76b900"/><rect x="-3" y="-3" width="6" height="6" fill="#1b1b1b"/><path d="M-7-3 H-12 M-7 3 H-12 M7-3 H12 M7 3 H12 M-3-7 V-12 M3-7 V-12 M-3 7 V12 M3 7 V12" stroke="#76b900" stroke-width="2"/>' },
  TSLA: { bg: '#cc0000', fg: '#ffffff', mark: '<path d="M3-13 L-7 1 H1 L-4 13 L9-2 H3 Z" fill="#ffffff"/>' },
  WMT: { bg: '#0071ce', fg: '#ffc220', mark: '<path d="M-11-8 H-6 L-3 5 H9" fill="none" stroke="#ffc220" stroke-width="2.2" stroke-linecap="round"/><path d="M-4 1 H10 L8-5 H-1" fill="none" stroke="#ffc220" stroke-width="2.2" stroke-linejoin="round"/><circle cx="-1" cy="9" r="2" fill="#ffc220"/><circle cx="7" cy="9" r="2" fill="#ffc220"/>' },
  MCDN: { bg: '#27251f', fg: '#ffc72c', mark: '<rect x="-10" y="-9" width="20" height="4" rx="2" fill="#ffc72c"/><rect x="-10" y="-2" width="20" height="4" rx="2" fill="#ffc72c"/><rect x="-10" y="5" width="20" height="4" rx="2" fill="#ffc72c"/>' }
};

export function tieneLogo(symbol) {
  return Boolean(LOGOS[String(symbol || '').toUpperCase()]);
}

/** SVG del logo, esquina superior izquierda en (x, y). */
export function logoSvg(symbol, x, y, size = 36) {
  const L = LOGOS[String(symbol || '').toUpperCase()];
  if (!L) return '';
  const s = Number(size) || 36;
  return `<g transform="translate(${x} ${y})">
    <rect width="${s}" height="${s}" rx="${Math.round(s * 0.28)}" fill="${L.bg}"/>
    <g transform="translate(${s / 2} ${s / 2})">
      ${L.mark}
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
