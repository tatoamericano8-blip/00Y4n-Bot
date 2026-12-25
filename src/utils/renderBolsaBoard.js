/**
 * Panel de la 00Y4n Bolsa de Valores (SVG → PNG).
 * Logo propio por empresa y variación real contra el precio anterior.
 */
import sharp from 'sharp';
import { STOCKS, PAGE_SIZE, formatMoney, getStockStatus, isBankrupt } from './gestorBolsa.js';
import { BOLSA_DEGRADE, aclararHex } from './colores.js';
import { logoSvg, serieReal, sparkline } from './bolsaLogos.js';

const W = 900;
const ROW_H = 78;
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

export async function renderBolsaPage(page, prices, prev, history = {}) {
  const status = await getStockStatus().catch(() => ({}));
  const totalPages = Math.max(1, Math.ceil(STOCKS.length / PAGE_SIZE));
  const p = Math.min(Math.max(0, page), totalPages - 1);
  const slice = STOCKS.slice(p * PAGE_SIZE, p * PAGE_SIZE + PAGE_SIZE);
  const H = HEADER_H + slice.length * ROW_H + FOOTER_H + PAD;

  const rows = slice
    .map((s, i) => {
      const bankrupt = isBankrupt(status, s.symbol);
      const now = bankrupt ? 0.01 : Number(prices[s.symbol]) || s.base;
      const was = Number(prev[s.symbol]) || s.base;
      const delta = now - was;
      const pct = was ? (delta / was) * 100 : 0;
      const y = HEADER_H + i * ROW_H;
      const arrow = bankrupt ? '✕' : delta > 0 ? '▲' : delta < 0 ? '▼' : '•';
      const pctStr = bankrupt ? 'BANCARROTA' : `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`;
      const col = bankrupt ? '#7a1010' : deltaColor(delta);
      const bg = bankrupt ? '#fde8e8' : deltaBg(delta);
      const serie = serieReal(history, s.symbol, now);
      const spark = sparkline(serie, 500, y + 30, 64, 26, col);

      return `
      <rect x="${PAD}" y="${y + 6}" width="${W - PAD * 2}" height="${ROW_H - 12}" rx="16" fill="#ffffff" opacity="0.96"/>
      ${logoSvg(s.symbol, PAD + 14, y + 16, 46)}
      <text x="${PAD + 72}" y="${y + 34}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#1a2330">${esc(s.symbol)}</text>
      <text x="${PAD + 72}" y="${y + 54}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="${bankrupt ? '#9b1c1c' : '#5a6a7a'}">${esc(bankrupt ? s.name + ' · fuera de cotización' : s.name)}</text>
      ${spark}
      <text x="${W - PAD - 150}" y="${y + 36}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#1a2330" text-anchor="end">${esc(formatMoney(now))}</text>
      <text x="${W - PAD - 150}" y="${y + 54}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="${col}" text-anchor="end">${esc(bankrupt ? '—' : (delta > 0 ? '+' : delta < 0 ? '−' : '') + '$' + Math.abs(delta).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</text>
      <rect x="${W - PAD - 132}" y="${y + 26}" width="112" height="26" rx="13" fill="${bg}"/>
      <text x="${W - PAD - 76}" y="${y + 44}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="${col}" text-anchor="middle">${esc(arrow + ' ' + pctStr)}</text>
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
  <text x="${W / 2}" y="46" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="28" font-weight="800" fill="#1a2a32" text-anchor="middle">00Y4n BOLSA DE VALORES</text>
  <text x="${W / 2}" y="74" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="#3a5560" text-anchor="middle">Southwest Florida Mercado · Página ${p + 1}/${totalPages}</text>
  <text x="${W / 2}" y="96" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078" text-anchor="middle">Variación real de la última rueda · cada 5 minutos · Tarifa 1.2%</text>
  ${rows}
  <text x="${W / 2}" y="${H - 20}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078" text-anchor="middle">/bolsa comprar  ·  /bolsa vender  ·  /bolsa cartera</text>
</svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

export function totalPages() {
  return Math.max(1, Math.ceil(STOCKS.length / PAGE_SIZE));
}
