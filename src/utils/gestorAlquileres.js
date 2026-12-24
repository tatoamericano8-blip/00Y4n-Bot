import { getFromDb, setInDb } from './database.js';
import { agregarSaldo, restarSaldoExacto } from './gestorEconomia.js';
import { getItem, formatMoney, TIENDA_ITEMS } from '../config/tiendaServer.js';
import { E } from '../config/emojis.js';
import { logger } from './logger.js';

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const INDEX_KEY = 'alquiler:index';
const keyOf = (ownerId, casaId) => `alquiler:oferta:${ownerId}:${casaId}`;
const tokenOf = (ownerId, casaId) => `${ownerId}|${casaId}`;

const locks = new Set();
let corriendo = false;

export function casasAlquilables() {
  return Object.values(TIENDA_ITEMS).filter((i) => i.type === 'house' && i.roleId);
}

export function rangoPrecio(casa) {
  const precio = Number(casa?.price) || 0;
  const min = Math.max(1000, Math.round((precio * 0.02) / 1000) * 1000);
  const max = Math.max(min + 1000, Math.round((precio * 0.08) / 1000) * 1000);
  return { min, max };
}

export function textoModo(oferta) {
  if (!oferta) return '';
  if (oferta.modo === 'unico') return `${formatMoney(oferta.precio)} · pago único · 7 días`;
  return `${formatMoney(oferta.precio)} / semana`;
}

function ts(ms) {
  const n = Number(ms);
  if (!n) return '';
  return `<t:${Math.floor(n / 1000)}:R>`;
}

async function leerIndex() {
  const raw = await getFromDb(INDEX_KEY, []);
  return Array.isArray(raw) ? raw.map(String) : [];
}

async function escribirIndex(arr) {
  await setInDb(INDEX_KEY, [...new Set(arr.map(String))]);
}

export async function obtenerOferta(ownerId, casaId) {
  return (await getFromDb(keyOf(ownerId, casaId), null)) || null;
}

export async function guardarOferta(oferta) {
  const token = tokenOf(oferta.ownerId, oferta.casaId);
  await setInDb(keyOf(oferta.ownerId, oferta.casaId), oferta);
  const index = await leerIndex();
  if (!index.includes(token)) {
    index.push(token);
    await escribirIndex(index);
  }
}

export async function borrarOferta(ownerId, casaId) {
  await setInDb(keyOf(ownerId, casaId), null);
  const token = tokenOf(ownerId, casaId);
  const index = await leerIndex();
  await escribirIndex(index.filter((t) => t !== token));
}

export async function listarOfertas() {
  const index = await leerIndex();
  const out = [];
  const vivos = [];
  for (const token of index) {
    const sep = token.indexOf('|');
    if (sep < 1) continue;
    const ownerId = token.slice(0, sep);
    const casaId = token.slice(sep + 1);
    const data = await getFromDb(keyOf(ownerId, casaId), null);
    if (!data || !data.ownerId || !data.casaId) continue;
    out.push(data);
    vivos.push(token);
  }
  if (vivos.length !== index.length) await escribirIndex(vivos);
  return out;
}

function parseTokenLock(ownerId, casaId) {
  return `${ownerId}:${casaId}`;
}

export async function withLock(ownerId, casaId, fn) {
  const k = parseTokenLock(ownerId, casaId);
  if (locks.has(k)) {
    return { ok: false, mensaje: 'Esa publicación se está usando ahora. Esperá unos segundos y probá de nuevo.' };
  }
  locks.add(k);
  try {
    return await fn();
  } finally {
    locks.delete(k);
  }
}

export function duenoTieneTitulo(member, casa) {
  if (!member || !casa?.roleId) return false;
  return member.roles.cache.has(String(casa.roleId));
}

async function dm(client, userId, title, description) {
  try {
    const user = await client.users.fetch(String(userId)).catch(() => null);
    if (!user) return;
    await user.send({
      embeds: [{
        title,
        description,
        color: 0xf25c5c,
        footer: { text: 'Southwest Florida Comunidad 00Y4n' }
      }]
    }).catch(() => null);
  } catch (e) {
    logger.warn(`[alquiler] DM ${userId}: ${e.message}`);
  }
}

export async function publicarOferta(member, casa, precio, modo) {
  const ownerId = String(member.id);
  if (!duenoTieneTitulo(member, casa)) {
    return { ok: false, mensaje: `No tenés el título de **${casa.name}**. Comprala en \`/tienda\` antes de publicarla.` };
  }
  const { min, max } = rangoPrecio(casa);
  const monto = Math.floor(Number(precio));
  if (!Number.isFinite(monto) || monto < min || monto > max) {
    return { ok: false, mensaje: `El precio de **${casa.name}** tiene que estar entre **${formatMoney(min)}** y **${formatMoney(max)}**.` };
  }
  if (modo !== 'semanal' && modo !== 'unico') {
    return { ok: false, mensaje: 'El cobro tiene que ser semanal o pago único.' };
  }

  return withLock(ownerId, casa.id, async () => {
    const todas = await listarOfertas();
    const alquilaEsta = todas.find((o) => o.estado === 'alquilada' && String(o.tenantId) === ownerId && o.casaId === casa.id);
    if (alquilaEsta) {
      return { ok: false, mensaje: `Estás alquilando **${casa.name}** de otra persona. No podés publicar la misma casa.` };
    }
    const actual = await obtenerOferta(ownerId, casa.id);
    if (actual?.estado === 'alquilada') {
      return { ok: false, mensaje: `**${casa.name}** ya está alquilada a <@${actual.tenantId}>. Cortá el contrato antes de cambiar el precio.` };
    }
    const oferta = {
      ownerId,
      casaId: casa.id,
      precio: monto,
      modo,
      estado: 'disponible',
      tenantId: null,
      startedAt: null,
      nextCharge: null,
      endsAt: null,
      createdAt: actual?.createdAt || Date.now()
    };
    await guardarOferta(oferta);
    const verb = actual ? 'Actualizaste' : 'Publicaste';
    return {
      ok: true,
      oferta,
      mensaje: `${verb} **${casa.name}** por **${textoModo(oferta)}**.`,
      actualizo: Boolean(actual)
    };
  });
}

export async function retirarOferta(member, casa) {
  const ownerId = String(member.id);
  return withLock(ownerId, casa.id, async () => {
    const actual = await obtenerOferta(ownerId, casa.id);
    if (!actual) return { ok: false, mensaje: `No tenés **${casa.name}** publicada.` };
    if (actual.estado === 'alquilada') {
      return { ok: false, mensaje: `**${casa.name}** tiene inquilino. Usá \`/alquiler cortar\` para terminar el contrato.` };
    }
    await borrarOferta(ownerId, casa.id);
    return { ok: true, mensaje: `Sacaste **${casa.name}** del alquiler.` };
  });
}

export async function tomarOferta(tenant, ownerId, casa) {
  const tenantId = String(tenant.id);
  const duenoId = String(ownerId);
  if (tenantId === duenoId) return { ok: false, mensaje: 'No podés alquilarte tu propia casa.' };
  if (tenant.user?.bot) return { ok: false, mensaje: 'Un bot no puede alquilar.' };
  if (duenoTieneTitulo(tenant, casa)) {
    return { ok: false, mensaje: `Ya tenés el título de **${casa.name}**. No podés alquilar otra igual.` };
  }

  return withLock(duenoId, casa.id, async () => {
    const oferta = await obtenerOferta(duenoId, casa.id);
    if (!oferta || oferta.estado !== 'disponible') {
      return { ok: false, mensaje: `Esa publicación de **${casa.name}** ya no está disponible.` };
    }
    const todas = await listarOfertas();
    const ya = todas.find((o) => o.estado === 'alquilada' && String(o.tenantId) === tenantId && o.casaId === casa.id);
    if (ya) return { ok: false, mensaje: `Ya alquilás una **${casa.name}**.` };

    const cobro = await restarSaldoExacto(tenantId, oferta.precio, {
      tipo: 'EGRESO',
      motivo: `Alquiler ${casa.name}`,
      executorId: duenoId
    });
    if (!cobro.ok) {
      return { ok: false, mensaje: `No te alcanza. El contrato sale **${formatMoney(oferta.precio)}** y tenés **${formatMoney(cobro.saldo)}**.` };
    }

    const ahora = Date.now();
    oferta.estado = 'alquilada';
    oferta.tenantId = tenantId;
    oferta.startedAt = ahora;
    if (oferta.modo === 'unico') {
      oferta.endsAt = ahora + WEEK_MS;
      oferta.nextCharge = null;
    } else {
      oferta.endsAt = null;
      oferta.nextCharge = ahora + WEEK_MS;
    }

    try {
      await guardarOferta(oferta);
    } catch (e) {
      await agregarSaldo(tenantId, oferta.precio, { tipo: 'INGRESO', motivo: `Reembolso alquiler ${casa.name}` });
      logger.error('[alquiler] guardar toma:', e);
      return { ok: false, mensaje: 'No se pudo guardar el contrato. Se te devolvió el dinero.' };
    }

    await agregarSaldo(duenoId, oferta.precio, {
      tipo: 'INGRESO',
      motivo: `Alquiler cobrado ${casa.name}`,
      executorId: tenantId
    });

    return { ok: true, oferta, mensaje: `Alquilaste **${casa.name}** de <@${duenoId}> por **${textoModo(oferta)}**.` };
  });
}

export async function cortarContrato(member, casa, otroId = null) {
  const uid = String(member.id);
  const todas = await listarOfertas();
  const activas = todas.filter((o) => o.estado === 'alquilada' && o.casaId === casa.id && (String(o.ownerId) === uid || String(o.tenantId) === uid));
  let objetivo = null;
  if (otroId) {
    const otro = String(otroId);
    objetivo = activas.find((o) => String(o.ownerId) === otro || String(o.tenantId) === otro);
    if (!objetivo) return { ok: false, mensaje: `No tenés un contrato de **${casa.name}** con esa persona.` };
  } else if (activas.length === 1) {
    objetivo = activas[0];
  } else if (activas.length > 1) {
    return { ok: false, mensaje: `Tenés más de un contrato de **${casa.name}**. Indicá a la otra persona en el comando.` };
  } else {
    return { ok: false, mensaje: `No tenés un alquiler activo de **${casa.name}**.` };
  }

  const esDueno = String(objetivo.ownerId) === uid;
  return withLock(objetivo.ownerId, casa.id, async () => {
    const fresco = await obtenerOferta(objetivo.ownerId, casa.id);
    if (!fresco || fresco.estado !== 'alquilada' || String(fresco.tenantId) !== String(objetivo.tenantId)) {
      return { ok: false, mensaje: 'Ese contrato ya no está activo.' };
    }
    const tenantId = String(fresco.tenantId);
    const ownerId = String(fresco.ownerId);
    if (esDueno) {
      await borrarOferta(ownerId, casa.id);
    } else {
      fresco.estado = 'disponible';
      fresco.tenantId = null;
      fresco.startedAt = null;
      fresco.nextCharge = null;
      fresco.endsAt = null;
      await guardarOferta(fresco);
    }
    return {
      ok: true,
      esDueno,
      ownerId,
      tenantId,
      oferta: fresco,
      mensaje: esDueno
        ? `Terminaste el alquiler de **${casa.name}**. La casa vuelve a ser tuya y salió de la lista. No hay reembolso.`
        : `Dejaste **${casa.name}**. La publicación del dueño sigue activa. No hay reembolso.`
    };
  });
}

export async function textoAlquilerDe(userId) {
  const uid = String(userId);
  const ofertas = await listarOfertas();
  const lines = [];
  let esInquilino = false;
  for (const o of ofertas) {
    const casa = getItem(o.casaId);
    const nombre = casa?.name || o.casaId;
    const cuando = o.modo === 'unico' ? o.endsAt : o.nextCharge;
    if (String(o.ownerId) === uid) {
      if (o.estado === 'alquilada' && o.tenantId) {
        lines.push(`${E.dot} **${nombre}** — alquilada a <@${o.tenantId}> · ${textoModo(o)}${cuando ? ` · ${ts(cuando)}` : ''}`);
      } else if (o.estado === 'disponible') {
        lines.push(`${E.dot} **${nombre}** — publicada · ${textoModo(o)}`);
      }
    } else if (o.estado === 'alquilada' && String(o.tenantId) === uid) {
      esInquilino = true;
      lines.push(`${E.dot} **${nombre}** — la alquilás de <@${o.ownerId}> · ${textoModo(o)}${cuando ? ` · ${ts(cuando)}` : ''}`);
    }
  }
  if (!lines.length) return '';
  let out = `**Alquileres**\n${lines.join('\n')}`;
  if (esInquilino) out += `\n-# Contrato vigente: podés ocupar esa vivienda. No corresponde la infracción §220.`;
  return out;
}

async function duenoPerdioTitulo(client, ownerId, roleId) {
  let visto = false;
  for (const guild of client.guilds.cache.values()) {
    const role = guild.roles.cache.get(String(roleId)) || await guild.roles.fetch(String(roleId)).catch(() => null);
    if (!role) continue;
    const member = await guild.members.fetch(String(ownerId)).catch(() => null);
    if (!member) continue;
    visto = true;
    if (member.roles.cache.has(String(roleId))) return false;
  }
  return visto;
}

export async function procesarAlquileres(client) {
  if (corriendo) return { cobrados: 0, vencidos: 0, caidos: 0 };
  corriendo = true;
  let cobrados = 0;
  let vencidos = 0;
  let caidos = 0;
  try {
    const ofertas = await listarOfertas();
    const ahora = Date.now();
    for (const oferta of ofertas) {
      const casa = getItem(oferta.casaId);
      if (!casa) continue;
      try {
        if (await duenoPerdioTitulo(client, oferta.ownerId, casa.roleId)) {
          const tenantId = oferta.tenantId;
          await borrarOferta(oferta.ownerId, oferta.casaId);
          caidos++;
          if (oferta.estado === 'alquilada' && tenantId) {
            await dm(
              client,
              tenantId,
              `${E.llaves} Alquiler anulado`,
              `${E.dot} El contrato de **${casa.name}** se cayó porque el dueño ya no tiene el título.\n${E.dot} No hay reembolso del período ya pago.`
            );
          }
          continue;
        }

        if (oferta.estado !== 'alquilada') continue;

        if (oferta.modo === 'unico' && oferta.endsAt && ahora >= oferta.endsAt) {
          oferta.estado = 'disponible';
          const tenantId = oferta.tenantId;
          oferta.tenantId = null;
          oferta.startedAt = null;
          oferta.endsAt = null;
          oferta.nextCharge = null;
          await guardarOferta(oferta);
          vencidos++;
          await dm(client, tenantId, `${E.llaves} Fin del alquiler`, `${E.dot} Se cumplieron los 7 días de **${casa.name}**. Ya no podés ocuparla.`);
          await dm(client, oferta.ownerId, `${E.llaves} Contrato vencido`, `${E.dot} **${casa.name}** quedó libre. La publicación sigue activa por **${textoModo(oferta)}**.`);
          continue;
        }

        if (oferta.modo === 'semanal' && oferta.nextCharge && ahora >= oferta.nextCharge) {
          const tenantId = String(oferta.tenantId);
          const monto = oferta.precio;
          oferta.nextCharge = ahora + WEEK_MS;
          await guardarOferta(oferta);
          const cobro = await restarSaldoExacto(tenantId, monto, {
            tipo: 'EGRESO',
            motivo: `Alquiler semanal ${casa.name}`,
            executorId: oferta.ownerId
          });
          if (!cobro.ok) {
            oferta.estado = 'disponible';
            oferta.tenantId = null;
            oferta.startedAt = null;
            oferta.nextCharge = null;
            oferta.endsAt = null;
            await guardarOferta(oferta);
            caidos++;
            await dm(client, tenantId, `${E.llaves} Alquiler caído`, `${E.dot} No tenías **${formatMoney(monto)}** para renovar **${casa.name}**. El contrato terminó.`);
            await dm(client, oferta.ownerId, `${E.llaves} Inquilino sin saldo`, `${E.dot} <@${tenantId}> no pudo pagar **${casa.name}**. La publicación sigue activa.`);
            continue;
          }
          await agregarSaldo(oferta.ownerId, monto, {
            tipo: 'INGRESO',
            motivo: `Alquiler semanal ${casa.name}`,
            executorId: tenantId
          });
          cobrados++;
          await dm(client, tenantId, `${E.llaves} Alquiler cobrado`, `${E.dot} Se debitaron **${formatMoney(monto)}** por **${casa.name}**.\n${E.dot} Próximo cobro ${ts(oferta.nextCharge)}.`);
          await dm(client, oferta.ownerId, `${E.llaves} Cobro de alquiler`, `${E.dot} Recibiste **${formatMoney(monto)}** de <@${tenantId}> por **${casa.name}**.`);
        }
      } catch (e) {
        logger.error(`[alquiler] procesar ${oferta.ownerId}/${oferta.casaId}:`, e);
      }
    }
    if (cobrados || vencidos || caidos) {
      logger.info(`[alquiler] cobrados ${cobrados}, vencidos ${vencidos}, caídos ${caidos}`);
    }
    return { cobrados, vencidos, caidos };
  } finally {
    corriendo = false;
  }
}
