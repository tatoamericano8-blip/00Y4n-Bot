/**
 * 00Y4n Times — noticias de la bolsa (SVG → PNG).
 * Logos propios y subidas/bajadas reales de la última rueda.
 */
import sharp from 'sharp';
import { formatDelta } from './gestorBolsa.js';
import { BOLSA_DEGRADE, aclararHex } from './colores.js';
import { logoSvg, serieReal, sparkline } from './bolsaLogos.js';

const W = 760;

function esc(s) {
  return String(s)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function fechaEs() {
  try {
    return new Date().toLocaleDateString('es-AR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'America/Argentina/Buenos_Aires'
    });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function capitalizar(s) {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function headline(gainers, losers) {
  const topG = gainers[0];
  const topL = losers[0];
  if (topG && (!topL || Math.abs(topG.pct) >= Math.abs(topL.pct))) {
    return {
      title: `${topG.symbol} lidera el avance del mercado`,
      sub: `Subió ${topG.pct.toFixed(2)}% en la última rueda. ${topG.name} marcó el mayor avance real.`
    };
  }
  if (topL) {
    return {
      title: `${topL.symbol} lidera la baja del mercado`,
      sub: `Cayó ${Math.abs(topL.pct).toFixed(2)}% en la última rueda. ${topL.name} encabezó las pérdidas reales.`
    };
  }
  return {
    title: 'Mercado sin variación en la rueda',
    sub: 'Ninguna empresa se movió respecto al precio anterior.'
  };
}

function resumenMercado(gainers, losers) {
  const nG = gainers.length;
  const nL = losers.length;
  if (!nG && !nL) return 'La última actualización no movió ninguna cotización.';
  if (nG > nL) return 'Sesgo alcista: más empresas subieron que las que bajaron en esta rueda.';
  if (nL > nG) return 'Sesgo bajista: predominaron las caídas reales de la última actualización.';
  return 'Sesión mixta. Las subidas y las bajadas de esta rueda quedaron equilibradas.';
}

function fila(x, y, color, bg, history) {
  const pct = `${x.pct >= 0 ? '+' : ''}${Number(x.pct).toFixed(2)}%`;
  const serie = serieReal(history, x.symbol, x.now);
  const spark = sparkline(serie, 430, y - 16, 70, 22, color);
  return `
      <rect x="36" y="${y - 24}" width="${W - 72}" height="40" rx="10" fill="${bg}" opacity="0.92"/>
      ${logoSvg(x.symbol, 48, y - 18, 28)}
      <text x="86" y="${y - 2}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="${color}">${esc(x.symbol)}</text>
      <text x="148" y="${y - 2}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#1a2330">${esc(x.name)}</text>
      ${spark}
      <text x="${W - 52}" y="${y - 2}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="${color}" text-anchor="end">${esc(pct)} · ${esc(formatDelta(x.delta))}</text>`;
}

/**
 * @param {{ gainers: any[], losers: any[], history?: object }} movers
 */
export async function renderBolsaNoticias({ gainers = [], losers = [], history = {} }) {
  const g = gainers.slice(0, 3);
  const l = losers.slice(0, 3);
  const h = headline(g, l);
  const resumen = resumenMercado(g, l);
  const fecha = capitalizar(fechaEs());

  const rowH = 48;
  const yUpStart = 312;
  const yDownLabel = yUpStart + Math.max(g.length, 1) * rowH + 22;
  const yDownStart = yDownLabel + 28;
  const H = yDownStart + Math.max(l.length, 1) * rowH + 58;

  const upRows = g.length
    ? g.map((x, i) => fila(x, yUpStart + i * rowH, '#0d5c2e', '#e6f4ea', history)).join('')
    : `<text x="48" y="${yUpStart}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#5a6a7a">Sin subidas reales en esta rueda.</text>`;

  const downRows = l.length
    ? l.map((x, i) => fila(x, yDownStart + i * rowH, '#9b1c1c', '#fce8e6', history)).join('')
    : `<text x="48" y="${yDownStart}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#5a6a7a">Sin bajadas reales en esta rueda.</text>`;

  const title = h.title.length > 52 ? h.title.slice(0, 50) + '…' : h.title;
  const sub = h.sub.length > 96 ? h.sub.slice(0, 93) + '…' : h.sub;
  const tinta = BOLSA_DEGRADE;
  const tintaMedia = aclararHex(tinta, 0.45);
  const tintaSuave = aclararHex(tinta, 0.82);
  const lineaSuave = aclararHex(tinta, 0.55);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${tinta}"/>
      <stop offset="18%" stop-color="${tintaMedia}"/>
      <stop offset="45%" stop-color="${tintaSuave}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" rx="14" fill="url(#paper)"/>
  <rect x="0" y="0" width="8" height="${H}" fill="${tinta}"/>

  <text x="${W / 2}" y="46" font-family="Georgia, Times New Roman, serif" font-size="30" font-weight="700" fill="#1a2a32" text-anchor="middle" letter-spacing="1.5">00Y4n TIMES</text>
  <text x="${W / 2}" y="68" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#3a5560" text-anchor="middle">Bolsa de Valores · Southwest Florida Mercado</text>
  <text x="${W / 2}" y="88" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="#5a7078" text-anchor="middle">${esc(fecha)}</text>
  <line x1="36" y1="100" x2="${W - 36}" y2="100" stroke="${tinta}" stroke-width="2"/>

  <text x="48" y="136" font-family="Georgia, Times New Roman, serif" font-size="20" font-weight="700" fill="#1a2a32">${esc(title)}</text>
  <text x="48" y="160" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#3a5560">${esc(sub)}</text>

  <text x="48" y="196" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" font-weight="700" fill="#1a2a32" letter-spacing="1.2">RESUMEN DEL MERCADO</text>
  <text x="48" y="218" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#1a2330">${esc(resumen)}</text>
  <line x1="36" y1="236" x2="${W - 36}" y2="236" stroke="${lineaSuave}" stroke-width="1"/>

  <text x="48" y="272" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#0d5c2e" letter-spacing="1">▲ MAYORES SUBIDAS REALES</text>
  ${upRows}

  <text x="48" y="${yDownLabel}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#9b1c1c" letter-spacing="1">▼ MAYORES BAJADAS REALES</text>
  ${downRows}

  <line x1="36" y1="${H - 34}" x2="${W - 36}" y2="${H - 34}" stroke="${lineaSuave}" stroke-width="1"/>
  <text x="48" y="${H - 14}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="#5a7078">Cifras de la última rueda · 00Y4n Bolsa de Valores</text>
  <rect x="${W - 156}" y="${H - 28}" width="112" height="18" rx="9" fill="${tinta}" opacity="0.4"/>
  <text x="${W - 100}" y="${H - 15}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="10" font-weight="600" fill="#1a2a32" text-anchor="middle">00Y4n Markets</text>
</svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}
