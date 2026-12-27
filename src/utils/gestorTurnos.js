import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import TurnoPolicial from '../../models/TurnoPolicial.js';
import { GUILD_SP, ROL_ADMIN_SP, DEPARTAMENTOS } from './gestorDepartamentos.js';
import { E } from '../config/emojis.js';
import { PRIMARIO, ROJO_CRITICO } from './colores.js';

export const CANAL_TURNOS_SP = '1533254616236560504';
export const TURNO_MAX_MS = 6 * 60 * 60 * 1000;

const SUPERVISION = {
  policia: ['jefe', 'capitan', 'jefe_adjunto', 'teniente', 'sargento'],
  bomberos: ['jefe', 'capitan', 'teniente', 'sargento'],
  ems: ['director', 'coordinador', 'supervisor']
};

const SIGNOS = {
  policia: /^(DV|SG|SV|DP|B|A|T|C)(\d+)/i,
  bomberos: /^(F)(\d+)/i,
  ems: /^(M)(\d+)/i
};

const NOMBRE_CORTO = {
  policia: 'Policía',
  bomberos: 'Bomberos',
  ems: 'EMS'
};

export function esServidorTurnos(guildId) {
  return String(guildId) === GUILD_SP;
}

export function departamentoDe(member) {
  if (!member?.roles?.cache) return null;
  const orden = ['policia', 'bomberos', 'ems'];
  for (const key of orden) {
    const dep = DEPARTAMENTOS[key];
    if (Object.values(dep.rangos).some((r) => member.roles.cache.has(r.sp))) {
      return { key, dep };
    }
  }
  for (const key of orden) {
    const dep = DEPARTAMENTOS[key];
    if (member.roles.cache.has(dep.rolGeneralSP)) return { key, dep };
  }
  return null;
}

export function esPersonalTurno(member) {
  return Boolean(departamentoDe(member));
}

function esAdminTurno(member) {
  if (!member?.roles?.cache) return false;
  if (member.permissions?.has?.(PermissionFlagsBits.Administrator)) return true;
  return member.roles.cache.has(ROL_ADMIN_SP);
}

export function puedeSupervisar(member, departamentoKey) {
  if (esAdminTurno(member)) return true;
  if (!departamentoKey || !member?.roles?.cache) return false;
  const dep = DEPARTAMENTOS[departamentoKey];
  if (!dep) return false;
  return (SUPERVISION[departamentoKey] || []).some(
    (key) => dep.rangos[key] && member.roles.cache.has(dep.rangos[key].sp)
  );
}

export function signDeMiembro(member, departamentoKey) {
  const nick = String(member?.nickname || member?.displayName || member?.user?.username || '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
  const re = SIGNOS[departamentoKey];
  const m = re ? nick.match(re) : null;
  if (!m) return '';
  return `${m[1].toUpperCase()}${m[2]}`;
}

export function rangoDeMiembro(member, departamentoKey) {
  const dep = DEPARTAMENTOS[departamentoKey];
  if (!dep) return 'Personal';
  for (const rango of Object.values(dep.rangos)) {
    if (member?.roles?.cache?.has(rango.sp)) return rango.nombre;
  }
  return NOMBRE_CORTO[departamentoKey] || 'Personal';
}

export function nombreDepartamento(key) {
  return NOMBRE_CORTO[key] || 'Servicios Públicos';
}

export function formatoDuracion(ms) {
  const min = Math.max(0, Math.round(Number(ms) / 60000));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h <= 0) return `${m} min`;
  return `${h} h ${m} min`;
}

function inicioVentanaART(ahora = new Date(), modo = 'semana') {
  const fecha = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(ahora);
  const [y, m, d] = fecha.split('-').map(Number);
  if (modo === 'mes') return new Date(Date.UTC(y, m - 1, 1, 3, 0, 0));
  const wd = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Buenos_Aires',
    weekday: 'short'
  }).format(ahora);
  const back = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[wd] ?? 0;
  return new Date(Date.UTC(y, m - 1, d - back, 3, 0, 0));
}

function msEnVentana(turno, desde, hasta) {
  const ini = new Date(turno.entrada).getTime();
  const fin = new Date(turno.salida || hasta).getTime();
  const a = Math.max(ini, desde.getTime());
  const b = Math.min(fin, hasta.getTime());
  return Math.max(0, b - a);
}

export async function turnoAbierto(userId) {
  return TurnoPolicial.findOne({ guildId: GUILD_SP, userId: String(userId), abierta: true });
}

export async function abrirTurno(member, sesion = '') {
  const existente = await turnoAbierto(member.id);
  if (existente) return { ok: false, turno: existente, motivo: 'abierto' };
  const depto = departamentoDe(member);
  if (!depto) return { ok: false, motivo: 'rol' };
  try {
    const turno = await TurnoPolicial.create({
      guildId: GUILD_SP,
      userId: member.id,
      departamento: depto.key,
      sign: signDeMiembro(member, depto.key),
      rango: rangoDeMiembro(member, depto.key),
      sesion: String(sesion || '').trim().slice(0, 200),
      entrada: new Date(),
      abierta: true
    });
    return { ok: true, turno };
  } catch (error) {
    if (error?.code === 11000) {
      const turno = await turnoAbierto(member.id);
      return { ok: false, turno, motivo: 'abierto' };
    }
    throw error;
  }
}

export async function cerrarTurno(turno, { resumen, notas, cierre, cerradoPor }) {
  turno.abierta = false;
  turno.salida = new Date();
  turno.resumen = String(resumen || '').trim().slice(0, 500);
  turno.notas = String(notas || '').trim().slice(0, 500);
  turno.cierre = cierre;
  turno.cerradoPor = cerradoPor ? String(cerradoPor) : null;
  await turno.save();
  return turno;
}

export async function resumenOficial(userId) {
  const ahora = new Date();
  const semana = inicioVentanaART(ahora, 'semana');
  const mes = inicioVentanaART(ahora, 'mes');
  const turnos = await TurnoPolicial.find({
    guildId: GUILD_SP,
    userId: String(userId),
    entrada: { $gte: new Date(mes.getTime() - 8 * 24 * 60 * 60 * 1000) }
  })
    .sort({ entrada: -1 })
    .limit(40);

  const abierto = turnos.find((t) => t.abierta) || (await turnoAbierto(userId));
  let msSemana = 0;
  let msMes = 0;
  let cerradosMes = 0;
  const vistos = new Set();
  for (const turno of abierto ? [abierto, ...turnos] : turnos) {
    const id = String(turno._id);
    if (vistos.has(id)) continue;
    vistos.add(id);
    msSemana += msEnVentana(turno, semana, ahora);
    msMes += msEnVentana(turno, mes, ahora);
    if (!turno.abierta && new Date(turno.salida) >= mes) cerradosMes += 1;
  }
  const recientes = turnos.filter((t) => !t.abierta).slice(0, 5);
  return { abierto, msSemana, msMes, cerradosMes, recientes };
}

export async function turnosActivos() {
  return TurnoPolicial.find({ guildId: GUILD_SP, abierta: true }).sort({ entrada: 1 });
}

export function embedTurno(turno, titulo, color = PRIMARIO) {
  const entrada = Math.floor(new Date(turno.entrada).getTime() / 1000);
  const salida = turno.salida ? Math.floor(new Date(turno.salida).getTime() / 1000) : null;
  const duracion = formatoDuracion((turno.salida ? new Date(turno.salida) : new Date()) - new Date(turno.entrada));
  const sign = turno.sign ? `**${turno.sign}**` : 'Sin sign en el apodo';
  const lineas = [
    `${E.dot || '•'} **Personal:** <@${turno.userId}>`,
    `${E.dot || '•'} **Departamento:** ${nombreDepartamento(turno.departamento)}`,
    `${E.dot || '•'} **Sign:** ${sign}`,
    `${E.dot || '•'} **Rango:** ${turno.rango || nombreDepartamento(turno.departamento)}`,
    `${E.dot || '•'} **Entrada:** <t:${entrada}:f>`,
    salida
      ? `${E.dot || '•'} **Salida:** <t:${salida}:f>`
      : `${E.dot || '•'} **Estado:** En servicio`,
    `${E.tiempo || '⏱'} **Duración:** ${duracion}`
  ];
  if (turno.sesion) lineas.push(`${E.dot || '•'} **Sesión:** ${turno.sesion}`);
  if (turno.resumen) lineas.push(`${E.dot || '•'} **Resumen:** ${turno.resumen}`);
  if (turno.notas) lineas.push(`${E.dot || '•'} **Notas:** ${turno.notas}`);
  if (turno.cierre === 'automatico') {
    lineas.push(`${E.cruz || '⚠'} Cierre automático: superó las 6 horas sin \`/turno salir\`.`);
  } else if (turno.cierre === 'superior' && turno.cerradoPor) {
    lineas.push(`${E.dot || '•'} **Cerrado por:** <@${turno.cerradoPor}>`);
  }
  return new EmbedBuilder().setColor(color).setTitle(titulo).setDescription(lineas.join('\n')).setTimestamp();
}

export async function publicarTurno(client, embed) {
  const guild = await client.guilds.fetch(GUILD_SP).catch(() => null);
  const canal = guild ? await guild.channels.fetch(CANAL_TURNOS_SP).catch(() => null) : null;
  if (!canal?.isTextBased?.()) return false;
  await canal.send({ embeds: [embed] }).catch(() => null);
  return true;
}

async function completarSign(client, turno) {
  if (!turno || turno.sign) return turno;
  const guild = await client.guilds.fetch(GUILD_SP).catch(() => null);
  const member = guild ? await guild.members.fetch(String(turno.userId)).catch(() => null) : null;
  if (!member) return turno;
  const sign = signDeMiembro(member, turno.departamento);
  if (!sign) return turno;
  turno.sign = sign;
  if (!turno.rango) turno.rango = rangoDeMiembro(member, turno.departamento);
  await turno.save();
  return turno;
}

export async function hidratarSigns(client, turnos) {
  for (const turno of turnos || []) {
    await completarSign(client, turno);
  }
  return turnos;
}

export async function cerrarTurnosVencidos(client) {
  const abiertos = await TurnoPolicial.find({ guildId: GUILD_SP, abierta: true });
  const limite = Date.now() - TURNO_MAX_MS;
  let cerrados = 0;
  for (const turno of abiertos) {
    await completarSign(client, turno);
    if (new Date(turno.entrada).getTime() > limite) continue;
    await cerrarTurno(turno, {
      resumen: 'Cierre automático: el turno superó las 6 horas sin registro de salida.',
      notas: '',
      cierre: 'automatico',
      cerradoPor: null
    });
    cerrados += 1;
    await publicarTurno(
      client,
      embedTurno(turno, `${E.tiempo || ''} Turno cerrado automáticamente`, ROJO_CRITICO)
    );
  }
  return cerrados;
}

export function iniciarLimpiezaTurnos(client) {
  const correr = () => {
    cerrarTurnosVencidos(client).catch((error) => {
      console.error('[turno] limpieza:', error?.message || error);
    });
  };
  setTimeout(correr, 25000);
  setInterval(correr, 15 * 60 * 1000);
}
