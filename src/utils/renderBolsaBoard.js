/**
 * Renderiza el panel de la 00Y4n Bolsa de Valores como PNG (SVG → sharp).
 * Estilo: fondo degradé #F25C5C → blanco, cards blancas.
 */
import sharp from 'sharp';
import { STOCKS, PAGE_SIZE, formatMoney, formatDelta, getStockStatus, isBankrupt, getPriceHistory } from './gestorBolsa.js';
import { BOLSA_DEGRADE, aclararHex } from './colores.js';
import { marcaBolsa } from './logosBolsa.js';

const W = 980;
const ROW_H = 84;
const PAD = 24;
const HEADER_H = 118;
const FOOTER_H = 52;

function esc(s) {
  return String(s)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function deltaColor(delta) {
  if (delta > 0) return '#1a7f37';
  if (delta < 0) return '#c62828';
  return '#5a6a7a';
}

function deltaBg(delta) {
  if (delta > 0) return '#e6f4ea';
  if (delta < 0) return '#fce8e6';
  return '#eef2f5';
}

function spark(vals, x, y, w, h, up) {
  const list = (vals || []).map(Number).filter((n) => Number.isFinite(n));
  if (list.length < 2) return '';
  const min = Math.min(...list);
  const max = Math.max(...list);
  const span = max - min || 1;
  const points = list
    .map((v, i) => {
      const px = x + (i / (list.length - 1)) * w;
      const py = y + h - ((v - min) / span) * h;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');
  const col = up ? '#1a7f37' : '#c62828';
  return `<polyline points="${points}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
}

export async function renderBolsaPage(page, prices, prev) {
  const status = await getStockStatus().catch(() => ({}));
  const history = await getPriceHistory().catch(() => ({}));
  const totalPages = Math.max(1, Math.ceil(STOCKS.length / PAGE_SIZE));
  const p = Math.min(Math.max(0, page), totalPages - 1);
  const slice = STOCKS.slice(p * PAGE_SIZE, p * PAGE_SIZE + PAGE_SIZE);
  const H = HEADER_H + slice.length * ROW_H + FOOTER_H + PAD;

  const rows = slice
    .map((s, i) => {
      const bankrupt = isBankrupt(status, s.symbol);
      const now = bankrupt ? 0.01 : (Number(prices[s.symbol]) || s.base);
      const was = Number(prev[s.symbol]) || s.base;
      const delta = now - was;
      const pct = was ? (delta / was) * 100 : 0;
      const y = HEADER_H + i * ROW_H;
      const arrow = bankrupt ? '✕' : delta > 0 ? '▲' : delta < 0 ? '▼' : '•';
      const dStr = bankrupt ? 'BANCARROTA' : `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
      const col = bankrupt ? '#7a1010' : deltaColor(delta);
      const bg = bankrupt ? '#fde8e8' : deltaBg(delta);
      const serie = Array.isArray(history[s.symbol]) ? history[s.symbol] : [was, now];
      const up = delta >= 0 && !bankrupt;

      return `
      <rect x="${PAD}" y="${y + 6}" width="${W - PAD * 2}" height="${ROW_H - 12}" rx="16" fill="#ffffff" opacity="0.96"/>
      ${marcaBolsa(s.symbol, PAD + 14, y + 18, 52)}
      <text x="${PAD + 80}" y="${y + 36}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#1a2330">${esc(s.symbol)}</text>
      <text x="${PAD + 80}" y="${y + 56}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="${bankrupt ? '#9b1c1c' : '#5a6a7a'}">${esc(bankrupt ? s.name + ' · BANCARROTA' : s.name)}</text>
      ${spark(serie, 470, y + 28, 92, 28, up)}
      <text x="${W - PAD - 168}" y="${y + 40}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#1a2330" text-anchor="end">${esc(formatMoney(now))}</text>
      <rect x="${W - PAD - 150}" y="${y + 18}" width="128" height="22" rx="11" fill="${bg}"/>
      <text x="${W - PAD - 86}" y="${y + 34}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="${col}" text-anchor="middle">${esc(arrow + ' ' + dStr)}</text>
      <text x="${W - PAD - 86}" y="${y + 58}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="${col}" text-anchor="middle">${esc(bankrupt ? 'sin cotización' : formatDelta(delta))}</text>
    `;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${BOLSA_DEGRADE}"/>
      <stop offset="55%" stop-color="${aclararHex(BOLSA_DEGRADE, 0.88)}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <text x="${W / 2}" y="48" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="28" font-weight="800" fill="#1a2a32" text-anchor="middle">00Y4n BOLSA DE VALORES</text>
  <text x="${W / 2}" y="76" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="#3a5560" text-anchor="middle">Southwest Florida Mercado · Página ${p + 1}/${totalPages}</text>
  <text x="${W / 2}" y="98" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078" text-anchor="middle">Variación real contra la rueda anterior · cada 5 minutos</text>
  ${rows}
  <text x="${W / 2}" y="${H - 22}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078" text-anchor="middle">/bolsa comprar  ·  /bolsa vender  ·  /bolsa cartera</text>
</svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

export function totalPages() {
  return Math.max(1, Math.ceil(STOCKS.length / PAGE_SIZE));
}
