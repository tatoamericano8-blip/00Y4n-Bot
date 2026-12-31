import Staff from '../../models/Staff.js';
import StaffLog from '../../models/StaffLog.js';
import { logger } from './logger.js';

export const ROLE_LOA = '1532459272690991318';

/** Fechas de LOA en día/mes, hora de Argentina. No usa Date.parse (ese invierte el día). */

const ZONA = 'America/Argentina/Buenos_Aires';

function hoyArgentina(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(ahora);
  const n = (tipo) => Number(partes.find((p) => p.type === tipo)?.value);
  return { y: n('year'), mo: n('month'), d: n('day') };
}

function esFechaReal(d, mo, y) {
  if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const probe = new Date(Date.UTC(y, mo - 1, d));
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === mo - 1 && probe.getUTCDate() === d;
}

function armar(d, mo, y, finDelDia) {
  if (!esFechaReal(d, mo, y)) return null;
  const dd = String(d).padStart(2, '0');
  const mm = String(mo).padStart(2, '0');
  const hora = finDelDia ? '23:59:59.999' : '00:00:00.000';
  const fecha = new Date(`${y}-${mm}-${dd}T${hora}-03:00`);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

function extraerPartes(str) {
  const s = String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\bfin\b/g, '')
    .replace(/\s+/g, '');
  if (!s) return null;
  let m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) };
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) };
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) return { d: Number(m[1]), mo: Number(m[2]), y: Number(m[3]) };
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2})$/);
  if (m) return { d: Number(m[1]), mo: Number(m[2]), y: 2000 + Number(m[3]) };
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})$/);
  if (m) return { d: Number(m[1]), mo: Number(m[2]), y: null };
  return null;
}

export function textoFecha(fecha) {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return '—';
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).formatToParts(fecha);
  const n = (tipo) => partes.find((p) => p.type === tipo)?.value;
  return `${n('day')}/${n('month')}/${n('year')}`;
}

export function isoFecha(fecha) {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return '';
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(fecha);
  const n = (tipo) => partes.find((p) => p.type === tipo)?.value;
  return `${n('year')}-${n('month')}-${n('day')}`;
}

export function claveFecha(fecha) {
  return isoFecha(fecha).replace(/-/g, '');
}

/**
 * Una sola fecha. Sin año: este año, o el siguiente si ese día ya pasó.
 * finDelDia true → 23:59:59 de Argentina, para que la LOA cubra ese día entero.
 */
export function parseFechaFlexible(str, { finDelDia = true } = {}) {
  const partes = extraerPartes(str);
  if (!partes) return null;
  let { d, mo, y } = partes;
  if (!y) {
    const hoy = hoyArgentina();
    y = hoy.y;
    const candidata = armar(d, mo, y, finDelDia);
    const hoyInicio = armar(hoy.d, hoy.mo, hoy.y, false);
    if (candidata && hoyInicio && candidata < hoyInicio) y += 1;
  }
  return armar(d, mo, y, finDelDia);
}

/** Inicio y fin juntos. El fin es el día escrito. Si ese día ya pasó, es el año que viene. */
export function resolverFechasLoa(inicioStr, finStr) {
  const ini = extraerPartes(inicioStr);
  const fin = extraerPartes(finStr);
  if (!ini) return { ok: false, error: 'La fecha de **inicio** no es válida. Usá día/mes, por ejemplo `31/12`.' };
  if (!fin) return { ok: false, error: 'La fecha de **fin** no es válida. Usá día/mes, por ejemplo `15/01`.' };

  const hoy = hoyArgentina();
  const hoyInicio = armar(hoy.d, hoy.mo, hoy.y, false);

  let anioFin = fin.y;
  if (!anioFin) {
    anioFin = hoy.y;
    const candidata = armar(fin.d, fin.mo, anioFin, true);
    if (candidata && hoyInicio && candidata < hoyInicio) anioFin += 1;
  }
  const fechaFin = armar(fin.d, fin.mo, anioFin, true);
  if (!fechaFin) return { ok: false, error: 'La fecha de **fin** no existe en el calendario.' };

  let anioIni = ini.y;
  if (!anioIni) {
    anioIni = anioFin;
    let candidata = armar(ini.d, ini.mo, anioIni, false);
    if (candidata && candidata > fechaFin) anioIni -= 1;
  }
  const inicio = armar(ini.d, ini.mo, anioIni, false);
  if (!inicio) return { ok: false, error: 'La fecha de **inicio** no existe en el calendario.' };
  if (fechaFin < inicio) {
    return { ok: false, error: 'La fecha de **fin** queda antes del inicio. Revisá el día y el mes.' };
  }

  return { ok: true, inicio, fin: fechaFin };
}

/** Finaliza LOAs cuya fecha fin ya pasó: estado ACTIVO, quita rol, log. */
export async function limpiarLoaVencidas(client) {
  const ahora = new Date();
  const vencidas = await Staff.find({
    estado: 'LOA',
    'loa.activo': true,
    'loa.fin': { $ne: null, $lte: ahora }
  });

  let n = 0;
  for (const staff of vencidas) {
    try {
      const inicioAnterior = staff.loa?.inicio || null;
      staff.estado = 'ACTIVO';
      staff.loa = staff.loa || {};
      staff.loa.activo = false;
      const finPedida = staff.loa.fin || ahora;
      if (!Array.isArray(staff.loa.historial)) staff.loa.historial = [];
      staff.loa.historial.push({
        inicio: inicioAnterior || ahora,
        fin: finPedida,
        motivo: 'LOA finalizada automáticamente por fecha de fin',
        solicitadoEn: inicioAnterior || ahora
      });
      await staff.save();

      try {
        await StaffLog.create({
          guildId: staff.guildId,
          tipo: 'LOA_FIN',
          targetUserId: staff.userId,
          executorId: client.user?.id || 'system',
          detalles: { automatico: true, motivo: 'Fecha de fin alcanzada' }
        });
      } catch {}

      if (client?.guilds) {
        const guild =
          client.guilds.cache.get(staff.guildId) ||
          (await client.guilds.fetch(staff.guildId).catch(() => null));
        if (guild) {
          const member = await guild.members.fetch(staff.userId).catch(() => null);
          if (member) await member.roles.remove(ROLE_LOA).catch(() => null);
        }
      }
      n++;
    } catch (e) {
      logger.warn(`[loa] Error finalizando LOA de ${staff.userId}: ${e.message}`);
    }
  }
  if (n > 0) logger.info(`[loa] LOAs finalizadas automáticamente: ${n}`);
  return n;
}
