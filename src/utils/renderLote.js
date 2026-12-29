/**
 * Imágenes del lote. El degradé es BOLSA_DEGRADE: si ese hex cambia, esto cambia con /bolsa.
 */
import sharp from 'sharp';
import { BOLSA_DEGRADE, aclararHex } from './colores.js';
import { PAGE_SIZE, formatPlata, titulo } from './gestorLote.js';

const W = 920;

const PINTURA = {
  blanco: '#f4f1ea',
  negro: '#2c3136',
  gris: '#8d9399',
  azul: '#3d5a80',
  rojo: '#9c3b3b',
  verde: '#3e5c49',
  plateado: '#c5c8cc',
  beige: '#c2b49a'
};

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function fondo() {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${BOLSA_DEGRADE}"/>
      <stop offset="55%" stop-color="${aclararHex(BOLSA_DEGRADE, 0.88)}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>`;
}

function clara(hex) {
  return hex === '#f4f1ea' || hex === '#c5c8cc' || hex === '#c2b49a' || hex === '#8d9399';
}

function formaDe(clase) {
  const c = String(clase || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
  if (c.includes('pick')) return 'pickup';
  if (c.includes('coup')) return 'coupe';
  if (c.includes('suv')) return 'suv';
  if (c.includes('van')) return 'van';
  if (c.includes('hatch')) return 'hatch';
  return 'sedan';
}

function rueda(cx, cy) {
  return `
    <circle cx="${cx}" cy="${cy}" r="8" fill="#1b2127"/>
    <circle cx="${cx}" cy="${cy}" r="5" fill="#6a737c"/>
    <circle cx="${cx}" cy="${cy}" r="1.7" fill="#e7edf1"/>
    <path d="M${cx} ${cy - 4.6} v9.2 M${cx - 4.6} ${cy} h9.2" stroke="#d5dde3" stroke-width="0.7"/>`;
}

function lamparas() {
  return `
    <rect x="4" y="30" width="5" height="4" rx="1" fill="#e25b4a"/>
    <rect x="91" y="29" width="6" height="4.5" rx="1" fill="#f3e7b2"/>
    <rect x="91" y="34.5" width="6" height="2" rx="0.6" fill="#d7dee4"/>`;
}

function logoAuto(forma, tinta) {
  const cuerpo = {
    sedan: 'M8 40c2 0 5-7 12-9h12l8-13h16l12 11h18c5 0 8 3 8 8v5H8V40z',
    coupe: 'M6 42c2 0 6-6 14-8h10l14-16h12l16 12h16c6 0 8 4 8 8v6H6V42z',
    pickup: 'M6 34h28v12H6z M34 28l8-12h16l8 12v18H34z M66 32h28c4 0 6 3 6 6v8H66V32z',
    suv: 'M8 42V30c0-2 2-4 6-5h10l8-10h22l8 10h18c6 0 8 3 8 7v10H8z',
    van: 'M6 42V22c0-3 2-5 6-5h62c8 0 14 4 18 10l6 8v7H6z',
    hatch: 'M8 42c2 0 4-8 10-10h14l10-14h20l8 8c8 2 14 6 16 12v4H8V42z'
  };
  const vidrio = {
    sedan: 'M40 30l7-11h14l10 11H40z',
    coupe: 'M36 33l12-14h12l12 14H36z',
    pickup: 'M40 27l6-9h12l6 9H40z',
    suv: 'M32 24l6-8h20l6 8H32z',
    van: 'M16 22h18v12H16z M38 22h16v12H38z M58 23l8 8v3H58z',
    hatch: 'M36 31l8-12h16l8 12H36z'
  };
  const extra = {
    sedan: '<path d="M58 20 v22" stroke="#1a2330" stroke-opacity="0.28" stroke-width="1.2"/>',
    coupe: '<path d="M62 18 v26" stroke="#1a2330" stroke-opacity="0.28" stroke-width="1.2"/>',
    pickup: '<path d="M34 28 v18 M66 32 v14" stroke="#1a2330" stroke-opacity="0.28" stroke-width="1.1"/>',
    suv: '<path d="M8 26 h72" stroke="#1a2330" stroke-opacity="0.35" stroke-width="1.4" fill="none"/><path d="M52 16 v26" stroke="#1a2330" stroke-opacity="0.28" stroke-width="1.2"/>',
    van: '<path d="M6 34 h92" stroke="#1a2330" stroke-opacity="0.22" stroke-width="1"/>',
    hatch: '<path d="M52 20 v22" stroke="#1a2330" stroke-opacity="0.28" stroke-width="1.2"/>'
  };
  const cuerpoD = cuerpo[forma] || cuerpo.sedan;
  const vidrioD = vidrio[forma] || vidrio.sedan;
  return `
    <ellipse cx="52" cy="56" rx="40" ry="3.2" fill="#1a2330" opacity="0.16"/>
    <path d="${cuerpoD}" fill="${tinta}"/>
    <path d="${vidrioD}" fill="#c5d0d8"/>
    ${extra[forma] || ''}
    <path d="M18 36 h7 v2 h-5 z" fill="${tinta}" opacity="0.65"/>
    ${lamparas()}
    ${rueda(28, 48)}
    ${rueda(78, 48)}`;
}

function ficha(car, x, y) {
  const pintura = PINTURA[car.color] || '#8d9399';
  const tinta = clara(pintura) ? '#1a2330' : '#f4f7f8';
  return `
    <rect x="${x}" y="${y}" width="108" height="86" rx="16" fill="${pintura}"/>
    <g transform="translate(${x + 4} ${y + 12})">
      ${logoAuto(formaDe(car.clase), tinta)}
    </g>`;
}

function millas(n) {
  return `${Math.round(Number(n) || 0).toLocaleString('es-AR')} millas`;
}

function svgPng(svg) {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function renderLotePiso(cars, page, prev = {}) {
  const total = Math.max(1, Math.ceil(cars.length / PAGE_SIZE));
  const p = Math.min(Math.max(0, page), total - 1);
  const slice = cars.slice(p * PAGE_SIZE, p * PAGE_SIZE + PAGE_SIZE);
  const CARD = 124;
  const HEADER = 112;
  const H = HEADER + slice.length * CARD + 56;
  const rows = slice
    .map((car, i) => {
      const y = HEADER + i * CARD;
      const antes = Number(prev[car.id]);
      const ahora = Number(car.pedido);
      let movimiento = 'Recién publicado';
      let col = '#5a6a7a';
      if (antes && ahora < antes) {
        movimiento = `Bajó ${formatPlata(antes - ahora)}`;
        col = '#1a7f37';
      } else if (antes && ahora > antes) {
        movimiento = `Subió ${formatPlata(ahora - antes)}`;
        col = '#c62828';
      }
      const vueltas = Number(car.ruedas) || 0;
      const tiempo = vueltas <= 0 ? 'recién entró' : vueltas === 1 ? 'lleva 1 vuelta' : `lleva ${vueltas} vueltas`;
      return `
      <rect x="24" y="${y}" width="${W - 48}" height="${CARD - 12}" rx="18" fill="#ffffff" opacity="0.96"/>
      ${ficha(car, 40, y + 12)}
      <text x="164" y="${y + 32}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="#1a2330">${esc(titulo(car))}</text>
      <text x="164" y="${y + 54}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#5a6a7a">#${esc(car.id)} · ${esc(car.color)} · ${esc(car.clase)} · ${esc(millas(car.millas))}</text>
      <text x="164" y="${y + 76}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="#1a2330">${esc(car.nota)}</text>
      <text x="164" y="${y + 96}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078">${esc(tiempo)}</text>
      <text x="${W - 44}" y="${y + 46}" text-anchor="end" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="26" font-weight="800" fill="#1a2330">${esc(formatPlata(ahora))}</text>
      <text x="${W - 44}" y="${y + 70}" text-anchor="end" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="${col}">${esc(movimiento)}</text>
      <text x="${W - 44}" y="${y + 90}" text-anchor="end" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="#8a97a3">cartel</text>`;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  ${fondo()}
  <text x="${W / 2}" y="42" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="28" font-weight="800" fill="#1a2a32">LOTE 00Y4n</text>
  <text x="${W / 2}" y="68" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="#3a5560">US 41 · Fort Myers · fila ${p + 1}/${total}</text>
  <text x="${W / 2}" y="90" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078">El cartel se mueve cada 5 minutos. Si nadie lo lleva, baja.</text>
  ${rows}
  <text x="${W / 2}" y="${H - 22}" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078">/lote ofertar  ·  /lote llevar  ·  papeles $850  ·  no es un auto de la sesión</text>
</svg>`;
  return svgPng(svg);
}

export async function renderLoteGaraje(cars) {
  const CARD = 124;
  const HEADER = 100;
  const H = HEADER + Math.max(1, cars.length) * CARD + 48;
  const rows = cars
    .map((car, i) => {
      const y = HEADER + i * CARD;
      const pagado = Number(car.pagado) || 0;
      const hoy = Number(car.valor) || 0;
      const diff = hoy - pagado;
      const col = diff > 0 ? '#1a7f37' : diff < 0 ? '#c62828' : '#5a6a7a';
      const signo = diff > 0 ? '+' : diff < 0 ? '−' : '';
      return `
      <rect x="24" y="${y}" width="${W - 48}" height="${CARD - 12}" rx="18" fill="#ffffff" opacity="0.96"/>
      ${ficha(car, 40, y + 12)}
      <text x="164" y="${y + 34}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="#1a2330">${esc(titulo(car))}</text>
      <text x="164" y="${y + 56}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#5a6a7a">#${esc(car.id)} · ${esc(car.nota)}</text>
      <text x="164" y="${y + 80}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="#1a2330">Pagaste ${esc(formatPlata(pagado))}</text>
      <text x="${W - 44}" y="${y + 46}" text-anchor="end" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="#1a2330">${esc(formatPlata(hoy))}</text>
      <text x="${W - 44}" y="${y + 70}" text-anchor="end" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="${col}">${esc(signo + formatPlata(Math.abs(diff)))}</text>
      <text x="${W - 44}" y="${y + 90}" text-anchor="end" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="#8a97a3">te dan hoy</text>`;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  ${fondo()}
  <text x="${W / 2}" y="42" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="26" font-weight="800" fill="#1a2a32">TU GARAJE</text>
  <text x="${W / 2}" y="70" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="#3a5560">${cars.length} de 3 · lo que el lote pagaría ahora</text>
  ${rows}
  <text x="${W / 2}" y="${H - 18}" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078">/lote soltar  ·  el número de la derecha cambia cada 5 minutos</text>
</svg>`;
  return svgPng(svg);
}

const ETQ = {
  llego: { texto: 'LLEGÓ', fondo: '#e7f0e4', tinta: '#1a7f37' },
  bajo: { texto: 'BAJÓ', fondo: '#e7f0e4', tinta: '#1a7f37' },
  subio: { texto: 'SUBIÓ', fondo: '#fde8e6', tinta: '#c62828' },
  sefue: { texto: 'SE FUE', fondo: '#eef2f5', tinta: '#3a4a5a' },
  quieto: { texto: 'FILA', fondo: '#eef2f5', tinta: '#3a4a5a' }
};

export async function renderLotePizarra(events) {
  const lista = events.length
    ? events
    : [{ tipo: 'quieto', titulo: 'Sin movimiento', razon: 'La fila está armada. La primera vuelta es a los 5 minutos.', id: '' }];
  const ROW = 72;
  const HEADER = 108;
  const H = HEADER + lista.length * ROW + 40;
  const rows = lista
    .map((ev, i) => {
      const y = HEADER + i * ROW;
      const etq = ETQ[ev.tipo] || ETQ.sefue;
      let detalle = ev.razon || ev.nota || '';
      if (ev.tipo === 'bajo' || ev.tipo === 'subio') {
        detalle = `${formatPlata(ev.de)} → ${formatPlata(ev.a)}`;
      } else if (ev.tipo === 'llego') {
        detalle = `Cartel ${formatPlata(ev.pedido)}${ev.nota ? ' · ' + ev.nota : ''}`;
      } else if (ev.pedido) {
        detalle = `${ev.razon || 'Se fue'} · estaba en ${formatPlata(ev.pedido)}`;
      }
      const num = ev.id ? `#${ev.id}` : '';
      return `
      <rect x="24" y="${y}" width="${W - 48}" height="${ROW - 10}" rx="16" fill="#ffffff" opacity="0.96"/>
      <rect x="40" y="${y + 18}" width="92" height="26" rx="13" fill="${etq.fondo}"/>
      <text x="86" y="${y + 36}" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" font-weight="800" fill="${etq.tinta}">${etq.texto}</text>
      <text x="148" y="${y + 28}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="#1a2330">${esc(num ? num + '  ' + ev.titulo : ev.titulo)}</text>
      <text x="148" y="${y + 50}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#5a6a7a">${esc(detalle)}</text>`;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  ${fondo()}
  <text x="${W / 2}" y="42" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="26" font-weight="800" fill="#1a2a32">PIZARRA DEL LOTE</text>
  <text x="${W / 2}" y="70" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="#3a5560">Última vuelta de la fila · cada 5 minutos</text>
  <text x="${W / 2}" y="92" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a7078">Lo barato no espera. Si bajó mucho, alguien más lo puede llevar.</text>
  ${rows}
</svg>`;
  return svgPng(svg);
}

export function totalPaginas(n) {
  return Math.max(1, Math.ceil(n / PAGE_SIZE));
}
