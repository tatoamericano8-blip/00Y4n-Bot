/**
 * Tablero de métricas del servidor. El degradado sale de BOLSA_DEGRADE.
 */
import sharp from 'sharp';
import { BOLSA_DEGRADE, aclararHex } from './colores.js';

const W = 940;

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function card(x, y, w, h, kicker, value, sub, tinta) {
  const largo = String(value || '').length > 16;
  const size = largo ? 15 : 22;
  const yVal = sub ? y + 46 : y + (h / 2 + 8);
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#ffffff" opacity="0.96"/>
    <rect x="${x}" y="${y}" width="5" height="${h}" fill="${tinta}"/>
    <text x="${x + 18}" y="${y + 22}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="#5a6a7a" letter-spacing="0.5">${esc(kicker)}</text>
    <text x="${x + 18}" y="${yVal}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="${size}" font-weight="700" fill="#1a2330">${esc(value)}</text>
    ${sub ? `<text x="${x + 18}" y="${y + h - 14}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" fill="#5a6a7a">${esc(sub)}</text>` : ''}`;
}

function titulo(x, y, texto, tinta) {
  return `<text x="${x}" y="${y}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="${tinta}" letter-spacing="1.4">${esc(texto)}</text>`;
}

export async function renderMetricas(d) {
  const tinta = BOLSA_DEGRADE;
  const media = aclararHex(tinta, 0.55);
  const suave = aclararHex(tinta, 0.86);
  const PAD = 28;
  const gap = 12;
  const w4 = (W - PAD * 2 - gap * 3) / 4;
  const w3 = (W - PAD * 2 - gap * 2) / 3;
  const w2 = (W - PAD * 2 - gap) / 2;
  const H = 1088;

  const kpis = [
    ['MIEMBROS', d.miembros, d.humanos + ' humanos'],
    ['BOOSTS', d.boosts, d.nivelBoost],
    ['EN LÍNEA', d.enLinea, d.presencia],
    ['EN VOZ', d.enVoz, d.canalesVoz + ' canales de voz']
  ]
    .map((c, i) => card(PAD + i * (w4 + gap), 108, w4, 88, c[0], c[1], c[2], tinta))
    .join('');

  const mov1 = [
    ['ENTRADAS HOY', d.entradasHoy, 'ingresos del día'],
    ['ENTRADAS 7 DÍAS', d.entradas7, 'última semana'],
    ['ENTRADAS TOTAL', d.entradasTotal, 'desde el registro']
  ]
    .map((c, i) => card(PAD + i * (w3 + gap), 236, w3, 82, c[0], c[1], c[2], tinta))
    .join('');

  const mov2 = [
    ['SALIDAS HOY', d.salidasHoy, 'bajas del día'],
    ['SALIDAS 7 DÍAS', d.salidas7, 'última semana'],
    ['SALIDAS TOTAL', d.salidasTotal, 'desde el registro']
  ]
    .map((c, i) => card(PAD + i * (w3 + gap), 330, w3, 82, c[0], c[1], c[2], tinta))
    .join('');

  const mov3 = [
    ['BALANCE 7 DÍAS', d.balance7, 'entradas menos salidas'],
    ['ÚLTIMO INGRESO', d.ultimoIngreso, ''],
    ['ÚLTIMA SALIDA', d.ultimaSalida, '']
  ]
    .map((c, i) => card(PAD + i * (w3 + gap), 424, w3, 78, c[0], c[1], c[2], tinta))
    .join('');

  const act = [
    ['MÁS ACTIVO · MENSAJES', d.activoMensajes, d.lideraAmbos ? 'También lidera reacciones' : 'entre quienes siguen en el server'],
    ['MÁS ACTIVO · REACCIONES', d.activoReacciones, 'reacciones de sesión'],
    ['MENSAJES DEL SERVIDOR', d.mensajesTotales, d.activosHoy + ' personas activas hoy'],
    ['ANTIGÜEDAD', d.masAntiguo, 'Más nuevo: ' + d.masNuevo]
  ];
  const actSvg = [
    card(PAD, 548, w2, 86, act[0][0], act[0][1], act[0][2], tinta),
    card(PAD + w2 + gap, 548, w2, 86, act[1][0], act[1][1], act[1][2], tinta),
    card(PAD, 646, w2, 86, act[2][0], act[2][1], act[2][2], tinta),
    card(PAD + w2 + gap, 646, w2, 86, act[3][0], act[3][1], act[3][2], tinta)
  ].join('');

  const staff = [
    ['STAFF EN ROL', d.staff, d.staffLoa + ' en LOA · ' + d.staffEnLinea + ' conectados'],
    ['MEJOR CUOTA', d.mejorCuota, 'puntos de esta semana'],
    ['MÁS SESIONES', d.masSesiones, 'host histórico'],
    ['MÁS HORAS', d.masHoras, 'servicio histórico']
  ];
  const staffSvg = [
    card(PAD, 778, w2, 82, staff[0][0], staff[0][1], staff[0][2], tinta),
    card(PAD + w2 + gap, 778, w2, 82, staff[1][0], staff[1][1], staff[1][2], tinta),
    card(PAD, 872, w2, 82, staff[2][0], staff[2][1], staff[2][2], tinta),
    card(PAD + w2 + gap, 872, w2, 82, staff[3][0], staff[3][1], staff[3][2], tinta)
  ].join('');

  const eco = [
    card(PAD, 996, w3, 64, 'CIRCULANTE', d.circulante, '', tinta),
    card(PAD + (w3 + gap), 996, w3, 64, 'MAYOR SALDO', d.mayorSaldo, '', tinta),
    card(PAD + 2 * (w3 + gap), 996, w3, 64, 'ESTRUCTURA', d.canalesTexto + ' textos · ' + d.roles + ' roles', '', tinta)
  ].join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${tinta}"/>
      <stop offset="28%" stop-color="${media}"/>
      <stop offset="62%" stop-color="${suave}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <text x="${W / 2}" y="42" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="28" font-weight="800" fill="#1a2a32" text-anchor="middle">00Y4n MÉTRICAS</text>
  <text x="${W / 2}" y="66" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13" fill="#3a5560" text-anchor="middle">${esc(d.nombre)} · ${esc(d.fecha)}</text>
  <text x="${W / 2}" y="86" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" fill="#5a7078" text-anchor="middle">Bots en el servidor: ${esc(d.bots)}</text>
  ${kpis}
  ${titulo(PAD, 222, 'MOVIMIENTO', tinta)}
  ${mov1}${mov2}${mov3}
  ${titulo(PAD, 530, 'ACTIVIDAD', tinta)}
  ${actSvg}
  ${titulo(PAD, 760, 'STAFF', tinta)}
  ${staffSvg}
  ${titulo(PAD, 980, 'ECONOMÍA Y SERVIDOR', tinta)}
  ${eco}
</svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}
