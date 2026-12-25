/**
 * Marcas propias de la bolsa. Una silueta distinta por empresa.
 * El detalle interno rota cada semana; la forma no se repite.
 */
import { STOCKS } from './gestorBolsa.js';

function pts(cx, cy, r, n, rot = -Math.PI / 2) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 2 * Math.PI) / n;
    out.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return out.join(' ');
}

function silueta(idx, x, y, s, fill) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const r = s / 2 - 1;
  switch (idx % 16) {
    case 0:
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
    case 1:
      return `<rect x="${x + 1}" y="${y + 1}" width="${s - 2}" height="${s - 2}" rx="${(s * 0.28).toFixed(1)}" fill="${fill}"/>`;
    case 2:
      return `<polygon points="${pts(cx, cy, r, 6)}" fill="${fill}"/>`;
    case 3:
      return `<polygon points="${pts(cx, cy, r, 4)}" fill="${fill}"/>`;
    case 4:
      return `<path d="M${x + 1} ${y + s * 0.22} Q${cx} ${y - s * 0.08} ${x + s - 1} ${y + s * 0.22} L${x + s - 1} ${y + s * 0.62} Q${cx} ${y + s + 2} ${x + 1} ${y + s * 0.62} Z" fill="${fill}"/>`;
    case 5:
      return `<polygon points="${pts(cx, cy, r, 3)}" fill="${fill}"/>`;
    case 6:
      return `<rect x="${x + 1}" y="${y + s * 0.18}" width="${s - 2}" height="${s * 0.64}" rx="${s * 0.32}" fill="${fill}"/>`;
    case 7:
      return `<polygon points="${pts(cx, cy, r, 8)}" fill="${fill}"/>`;
    case 8:
      return `<polygon points="${pts(cx, cy, r * 0.96, 5)}" fill="${fill}"/>`;
    case 9:
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="none" stroke="#ffffff" stroke-width="${Math.max(2, s * 0.08)}"/>`;
    case 10:
      return `<circle cx="${cx}" cy="${cy - r * 0.12}" r="${r * 0.7}" fill="${fill}"/><circle cx="${cx}" cy="${cy + r * 0.38}" r="${r * 0.4}" fill="${fill}"/>`;
    case 11:
      return `<rect x="${x + s * 0.12}" y="${y + 1}" width="${s * 0.76}" height="${s - 2}" rx="${s * 0.16}" fill="${fill}"/>`;
    case 12: {
      const star = [];
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.46;
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        star.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
      }
      return `<polygon points="${star.join(' ')}" fill="${fill}"/>`;
    }
    case 13:
      return `<path d="M${x + 1} ${y + s - 1} L${x + 1} ${y + s * 0.38} Q${x + 1} ${y + 1} ${cx} ${y + 1} Q${x + s - 1} ${y + 1} ${x + s - 1} ${y + s * 0.38} L${x + s - 1} ${y + s - 1} Z" fill="${fill}"/>`;
    case 14:
      return `<polygon points="${cx},${y + 1} ${x + s - 1},${y + s * 0.38} ${x + s * 0.78},${y + s - 1} ${x + s * 0.22},${y + s - 1} ${x + 1},${y + s * 0.38}" fill="${fill}"/>`;
    default:
      return `<rect x="${x + 1}" y="${y + 1}" width="${s - 2}" height="${s - 2}" fill="${fill}"/>`;
  }
}

function motivo(semana, cx, cy, r) {
  const m = ((semana % 5) + 5) % 5;
  const o = 'fill="#ffffff" opacity="0.34"';
  if (m === 0) return `<circle cx="${cx}" cy="${cy}" r="${(r * 0.72).toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="1.6" opacity="0.45"/>`;
  if (m === 1) return `<rect x="${cx - r * 0.55}" y="${cy + r * 0.28}" width="${r * 1.1}" height="${Math.max(2, r * 0.16)}" rx="1" ${o}/>`;
  if (m === 2) {
    return [-0.42, 0, 0.42]
      .map((k) => `<circle cx="${cx + r * k}" cy="${cy + r * 0.38}" r="${Math.max(1.4, r * 0.1)}" ${o}/>`)
      .join('');
  }
  if (m === 3) return `<rect x="${cx - r * 0.08}" y="${cy - r * 0.7}" width="${Math.max(2, r * 0.16)}" height="${r * 1.4}" rx="1" transform="rotate(28 ${cx} ${cy})" ${o}/>`;
  return `<rect x="${cx - r * 0.22}" y="${cy - r * 0.22}" width="${r * 0.44}" height="${r * 0.44}" rx="1" ${o}/>`;
}

/** Semana ISO aproximada: el detalle interno cambia, la silueta no. */
export function semanaMarca(now = Date.now()) {
  return Math.floor(now / (7 * 24 * 60 * 60 * 1000));
}

export function colorMarca(symbol) {
  const idx = Math.max(0, STOCKS.findIndex((s) => s.symbol === String(symbol || '').toUpperCase()));
  const hue = Math.round((idx * 360) / STOCKS.length);
  return `hsl(${hue}, 64%, 38%)`;
}

export function marcaBolsa(symbol, x, y, size = 40) {
  const sym = String(symbol || '').toUpperCase();
  const idx = Math.max(0, STOCKS.findIndex((s) => s.symbol === sym));
  const fill = colorMarca(sym);
  const s = size;
  const cx = x + s / 2;
  const cy = y + s / 2;
  const letra = escLetra(sym.slice(0, 1) || '?');
  const font = s >= 36 ? 16 : s >= 24 ? 11 : 9;
  return (
    silueta(idx, x, y, s, fill) +
    motivo(semanaMarca() + idx, cx, cy, s / 2 - 1) +
    `<text x="${cx}" y="${cy + font * 0.36}" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="${font}" font-weight="800" fill="#ffffff">${letra}</text>`
  );
}

function escLetra(s) {
  return String(s).replace(/&/g, '&').replace(/</g, '<');
}
