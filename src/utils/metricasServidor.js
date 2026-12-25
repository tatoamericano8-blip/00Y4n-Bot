/**
 * Flujo de entradas/salidas y armado de métricas del servidor.
 * Las salidas solo se acumulan desde que este registro está activo.
 */
import { db, getFromDb, setInDb } from './database.js';
import { calcularPuntosSemana } from './metasCuota.js';

const ROL_STAFF = '1512120103771050005';
const TZ = 'America/Argentina/Buenos_Aires';

function flujoKey(guildId) {
  return `metricas:flujo:${guildId}`;
}

export function diaAR(ts = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(ts));
}

function diasRecientes(n = 7) {
  const out = [];
  const ahora = new Date();
  for (let i = 0; i < n; i++) {
    out.push(diaAR(ahora.getTime() - i * 24 * 60 * 60 * 1000));
  }
  return out;
}

function num(n) {
  return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('es-AR');
}

function firmado(n) {
  const v = Math.trunc(Number(n) || 0);
  const abs = Math.abs(v).toLocaleString('es-AR');
  if (v > 0) return '+' + abs;
  if (v < 0) return '−' + abs;
  return '0';
}

function dinero(n) {
  return '$' + Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('es-AR');
}

function recortar(s, max = 22) {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  if (!t) return '—';
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}

function nombreMiembro(guild, id) {
  const m = guild.members.cache.get(String(id));
  if (!m) return null;
  return recortar(m.displayName || m.user?.username || 'Miembro');
}

function fechaCorta(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: TZ
    });
  } catch {
    return '';
  }
}

export async function registrarMovimiento(guildId, tipo, user) {
  if (!guildId || !user?.id) return;
  const key = flujoKey(guildId);
  const data = (await getFromDb(key, null)) || {
    totalEntradas: 0,
    totalSalidas: 0,
    dias: {},
    ultimaEntrada: null,
    ultimaSalida: null
  };
  if (!data.dias || typeof data.dias !== 'object') data.dias = {};
  const dia = diaAR();
  if (!data.dias[dia]) data.dias[dia] = { entradas: 0, salidas: 0 };
  const persona = {
    id: String(user.id),
    nombre: recortar(user.username || user.tag || 'usuario', 28),
    at: Date.now()
  };
  if (tipo === 'salida') {
    data.totalSalidas = (Number(data.totalSalidas) || 0) + 1;
    data.dias[dia].salidas = (Number(data.dias[dia].salidas) || 0) + 1;
    data.ultimaSalida = persona;
  } else {
    data.totalEntradas = (Number(data.totalEntradas) || 0) + 1;
    data.dias[dia].entradas = (Number(data.dias[dia].entradas) || 0) + 1;
    data.ultimaEntrada = persona;
  }
  const keys = Object.keys(data.dias).sort();
  while (keys.length > 21) delete data.dias[keys.shift()];
  await setInDb(key, data);
}

async function mapaPorPrefijo(prefix) {
  const map = new Map();
  const keys = await db.list(prefix);
  const chunk = 40;
  for (let i = 0; i < keys.length; i += chunk) {
    const slice = keys.slice(i, i + chunk);
    const vals = await Promise.all(slice.map((k) => db.get(k, 0)));
    slice.forEach((k, idx) => {
      const id = k.slice(prefix.length);
      const valor = Number(vals[idx]) || 0;
      if (id && valor > 0) map.set(id, (map.get(id) || 0) + valor);
    });
  }
  return map;
}

function mejorEnServidor(map, guild) {
  let best = null;
  for (const [id, valor] of map) {
    const nombre = nombreMiembro(guild, id);
    if (!nombre) continue;
    if (!best || valor > best.valor) best = { id, valor, nombre };
  }
  return best;
}

export async function armarMetricas(guild) {
  try {
    if (guild.members.cache.size < Math.max(1, (guild.memberCount || 0) * 0.85)) {
      await guild.members.fetch();
    }
  } catch (_) {}

  const miembros = guild.members.cache;
  const humanos = miembros.filter((m) => !m.user.bot);
  const bots = miembros.size - humanos.size;
  const total = typeof guild.memberCount === 'number' ? guild.memberCount : miembros.size;

  let enLinea = 0;
  let ausentes = 0;
  let noMolestar = 0;
  let enVoz = 0;
  let masNuevo = null;
  let masAntiguo = null;
  for (const m of humanos.values()) {
    const st = m.presence?.status;
    if (st === 'online') enLinea += 1;
    else if (st === 'idle') ausentes += 1;
    else if (st === 'dnd') noMolestar += 1;
    if (m.voice?.channelId) enVoz += 1;
    const joined = m.joinedTimestamp || 0;
    if (joined && (!masNuevo || joined > masNuevo.joined)) masNuevo = m;
    if (joined && (!masAntiguo || joined < masAntiguo.joined)) masAntiguo = m;
  }

  const staffRol = guild.roles.cache.get(ROL_STAFF);
  const staffMembers = staffRol ? staffRol.members.filter((m) => !m.user.bot) : humanos.filter(() => false);
  let staffEnLinea = 0;
  for (const m of staffMembers.values()) {
    const st = m.presence?.status;
    if (st === 'online' || st === 'idle' || st === 'dnd') staffEnLinea += 1;
  }

  const canalesTexto = guild.channels.cache.filter((c) => c.isTextBased?.() && !c.isThread?.()).size;
  const canalesVoz = guild.channels.cache.filter((c) => c.isVoiceBased?.()).size;

  const flujo = (await getFromDb(flujoKey(guild.id), null)) || {};
  const dias = flujo.dias || {};
  const recientes = diasRecientes(7);
  const hoy = recientes[0];
  let entradas7 = 0;
  let salidas7 = 0;
  for (const d of recientes) {
    entradas7 += Number(dias[d]?.entradas) || 0;
    salidas7 += Number(dias[d]?.salidas) || 0;
  }

  const msgMap = await mapaPorPrefijo(`mensajes_totales:${guild.id}:`);
  let mensajesTotales = 0;
  for (const v of msgMap.values()) mensajesTotales += v;
  const activoMensajes = mejorEnServidor(msgMap, guild);

  const reactMap = await mapaPorPrefijo(`reacciones_sesiones:${guild.id}:`);
  const activoReacciones = mejorEnServidor(reactMap, guild);

  const activosHoy = await getFromDb(`usuarios_activos:${new Date().toISOString().slice(0, 10)}`, []);
  const activosHoyN = Array.isArray(activosHoy) ? activosHoy.length : 0;

  let staff = 0;
  let staffLoa = 0;
  let mejorCuota = null;
  let masSesiones = null;
  let masHoras = null;
  try {
    const { default: Staff } = await import('../../models/Staff.js');
    const docs = await Staff.find({ guildId: String(guild.id) }).lean();
    for (const s of docs) {
      const nombre = nombreMiembro(guild, s.userId);
      if (!nombre) continue;
      const estado = String(s.estado || '');
      if (estado === 'RENUNCIADO' || estado === 'DESPEDIDO') continue;
      staff += 1;
      if (estado === 'LOA' || s.loa?.activo) staffLoa += 1;
      const puntos = calcularPuntosSemana(s.cuotas || {});
      if (!mejorCuota || puntos > mejorCuota.valor) mejorCuota = { nombre, valor: puntos };
      const ses = Number(s.estadisticasHistoricas?.sesionesHosteadasTotales) || 0;
      if (ses > 0 && (!masSesiones || ses > masSesiones.valor)) masSesiones = { nombre, valor: ses };
      const hrs = Number(s.estadisticasHistoricas?.horasTotales) || 0;
      if (hrs > 0 && (!masHoras || hrs > masHoras.valor)) masHoras = { nombre, valor: hrs };
    }
  } catch (_) {}
  if (!staff) staff = staffMembers.size;

  const ecoKeys = await db.list('economy:');
  let circulante = 0;
  let mayor = null;
  const chunk = 40;
  for (let i = 0; i < ecoKeys.length; i += chunk) {
    const slice = ecoKeys.slice(i, i + chunk);
    const vals = await Promise.all(slice.map((k) => db.get(k, 0)));
    slice.forEach((k, idx) => {
      const id = k.slice('economy:'.length);
      const valor = Number(vals[idx]) || 0;
      if (valor <= 0) return;
      circulante += valor;
      const nombre = nombreMiembro(guild, id);
      if (!nombre) return;
      if (!mayor || valor > mayor.valor) mayor = { nombre, valor };
    });
  }

  const persona = (p) => {
    if (!p?.nombre) return 'Sin registro';
    const cuando = p.at ? fechaCorta(p.at) : '';
    return cuando ? `${recortar(p.nombre, 18)} · ${cuando}` : recortar(p.nombre, 24);
  };

  const miembroFecha = (m) => {
    if (!m) return '—';
    return `${recortar(m.displayName || m.user?.username, 16)} · ${fechaCorta(m.joinedTimestamp)}`;
  };

  return {
    fecha: new Date().toLocaleString('es-AR', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: TZ
    }),
    nombre: recortar(guild.name || '00Y4n', 42),
    miembros: num(total),
    humanos: num(Math.max(total - Math.max(bots, 0), humanos.size)),
    bots: num(Math.max(bots, 0)),
    boosts: num(guild.premiumSubscriptionCount || 0),
    nivelBoost: `Nivel ${guild.premiumTier || 0}`,
    enLinea: num(enLinea),
    presencia: `${num(ausentes)} ausentes · ${num(noMolestar)} no molestar`,
    entradasHoy: num(dias[hoy]?.entradas || 0),
    entradas7: num(entradas7),
    entradasTotal: num(flujo.totalEntradas || 0),
    salidasHoy: num(dias[hoy]?.salidas || 0),
    salidas7: num(salidas7),
    salidasTotal: num(flujo.totalSalidas || 0),
    balance7: firmado(entradas7 - salidas7),
    ultimoIngreso: persona(flujo.ultimaEntrada),
    ultimaSalida: persona(flujo.ultimaSalida),
    masNuevo: miembroFecha(masNuevo),
    masAntiguo: miembroFecha(masAntiguo),
    activoMensajes: activoMensajes ? `${activoMensajes.nombre} · ${num(activoMensajes.valor)}` : 'Sin datos',
    activoReacciones: activoReacciones ? `${activoReacciones.nombre} · ${num(activoReacciones.valor)}` : 'Sin datos',
    lideraAmbos: Boolean(
      activoMensajes && activoReacciones && activoMensajes.id === activoReacciones.id
    ),
    mensajesTotales: num(mensajesTotales),
    activosHoy: num(activosHoyN),
    staff: num(staffMembers.size || staff),
    staffLoa: num(staffLoa),
    staffEnLinea: num(staffEnLinea),
    mejorCuota: mejorCuota ? `${mejorCuota.nombre} · ${num(mejorCuota.valor)} pts` : 'Sin datos',
    masSesiones: masSesiones ? `${masSesiones.nombre} · ${num(masSesiones.valor)}` : 'Sin datos',
    masHoras: masHoras ? `${masHoras.nombre} · ${num(masHoras.valor)} h` : 'Sin datos',
    circulante: dinero(circulante),
    mayorSaldo: mayor ? `${mayor.nombre} · ${dinero(mayor.valor)}` : 'Sin datos',
    canalesTexto: num(canalesTexto),
    canalesVoz: num(canalesVoz),
    enVoz: num(enVoz),
    roles: num(Math.max((guild.roles.cache.size || 1) - 1, 0))
  };
}
