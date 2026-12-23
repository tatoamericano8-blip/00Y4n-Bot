import { getFromDb, setInDb } from './database.js';
import { obtenerSaldo, restarSaldo, agregarSaldo } from './gestorEconomia.js';
import { NEGOCIOS, getNegocio, listNegocios, WEEK_MS } from '../config/negocios.js';
import { formatMoney } from '../config/tiendaServer.js';
import { logger } from './logger.js';
import { E } from '../config/emojis.js';

const KEY = (id) => `negocio:data:${id}`;
const INDEX_KEY = 'negocio:index';

export async function obtenerDataNegocio(negocioId) {
  return (await getFromDb(KEY(negocioId), null)) || null;
}

export async function guardarDataNegocio(negocioId, data) {
  await setInDb(KEY(negocioId), data);
  const index = (await getFromDb(INDEX_KEY, [])) || [];
  const arr = Array.isArray(index) ? index.map(String) : [];
  if (data && !arr.includes(String(negocioId))) {
    arr.push(String(negocioId));
    await setInDb(INDEX_KEY, arr);
  }
  if (!data) {
    await setInDb(INDEX_KEY, arr.filter((x) => x !== String(negocioId)));
  }
}

/** ¿El negocio ya tiene dueño? (rol en Discord O registro en DB) */
export async function negocioTieneDuenio(guild, negocio) {
  if (!negocio?.ownerRoleId && !negocio?.id) return { taken: false };

  // 1) Registro en base de datos (fuente principal tras una compra legítima)
  if (negocio.id) {
    const data = await obtenerDataNegocio(negocio.id);
    if (data?.ownerId) {
      return { taken: true, ownerId: String(data.ownerId), source: 'db' };
    }
  }

  // 2) Rol de propietario en el servidor
  if (guild && negocio.ownerRoleId) {
    try {
      await guild.members.fetch().catch(() => null);
    } catch (_) {}
    const roleId = String(negocio.ownerRoleId);
    const owner = guild.members.cache.find((m) => m.roles.cache.has(roleId) && !m.user.bot);
    if (owner) return { taken: true, ownerId: owner.id, owner, source: 'role' };
  }

  return { taken: false };
}

export async function registrarCompraNegocio(member, negocio) {
  const data = {
    negocioId: negocio.id,
    ownerId: String(member.id),
    employeeId: null,
    purchasedAt: Date.now(),
    nextExpense: Date.now() + WEEK_MS
  };
  await guardarDataNegocio(negocio.id, data);
  return data;
}

/** Guía detallada al comprar un negocio (MD al propietario). */
export async function enviarDmCompraNegocio(member, negocio, precioPagado, data) {
  try {
    let user = member.user || null;
    if (!user) {
      try { user = await member.client.users.fetch(member.id); } catch (_) { return; }
    }
    if (!user) return;

    const { EmbedBuilder } = await import('discord.js');
    const next = data?.nextExpense || Date.now() + WEEK_MS;
    const nextTs = Math.floor(next / 1000);
    const cupoEmpleado = negocio.employeeRoleId
      ? '1 empleado máximo (rol de empleado del local)'
      : 'Este local no tiene cupo de empleado configurado';

    const description = [
      `${E.tilde || '✅'} Compraste **${negocio.name}** y se te asignó el rol de **propietario**.`,
      '',
      `**Monto pagado:** ${formatMoney(precioPagado)}`,
      `**Expensas semanales:** ${formatMoney(negocio.weekly)} (débito automático)`,
      `**Próximo cobro:** <t:${nextTs}:F> · <t:${nextTs}:R>`,
      `**Bonus /recolectar:** ${formatMoney(negocio.collectBonus)} por día mientras seas dueño`,
      `**Empleados:** ${cupoEmpleado}`,
      '',
      `**Cómo sostener el negocio**`,
      `${E.flecha || '›'} Usá \`/recolectar\` todos los días: el bonus del local ayuda a cubrir expensas y sueldos.`,
      `${E.flecha || '›'} Las expensas se cobran **una vez por semana**. Si no tenés saldo, **perdés el negocio** (se quita el rol de propietario y el de empleado).`,
      `${E.flecha || '›'} Podés tener **varios** locales a la vez; cada uno cobra sus propias expensas.`,
      '',
      `**Publicidad y empleados**`,
      `${E.flecha || '›'} Publicá el local en **#faceblox** (venta de puestos, horarios, contacto) para conseguir personal.`,
      `${E.flecha || '›'} Contratá con \`/negocio contratar\` eligiendo el local y al usuario (solo **1** empleado por negocio).`,
      `${E.flecha || '›'} Despedí con \`/negocio despedir\` si necesitás cambiar de personal.`,
      '',
      `**Pago a empleados**`,
      `${E.flecha || '›'} El sueldo es **acuerdo entre dueño y empleado** (IC / economía del server).`,
      `${E.flecha || '›'} Podés pagar con \`/economy pay\` (o el comando de pago del servidor) de forma semanal o por turno.`,
      `${E.flecha || '›'} Recomendación: acordá un monto fijo y dejalo claro en el anuncio de #faceblox.`,
      '',
      `**Gestión**`,
      `${E.flecha || '›'} \`/negocio info\` — estado del local, dueño, empleado y próximo cobro.`,
      `${E.flecha || '›'} \`/negocio transferir\` — ceder la propiedad a otro ciudadano.`,
      '',
      `_Southwest Florida Comunidad 00Y4n_`
    ].join('\n');

    await user.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x8ae6fa)
          .setTitle(`${E.money || '💼'} Guía del propietario — ${negocio.name}`)
          .setDescription(description)
      ]
    }).catch(() => null);
  } catch (e) {
    logger.warn(`[negocios] DM compra: ${e.message}`);
  }
}

/** Aviso al empleado al ser contratado. */
export async function enviarDmEmpleadoContratado(member, negocio, ownerMember) {
  try {
    const user = member.user || (await member.client.users.fetch(member.id).catch(() => null));
    if (!user) return;
    const { EmbedBuilder } = await import('discord.js');
    await user.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x8ae6fa)
          .setTitle(`${E.tilde || '✅'} Contratado — ${negocio.name}`)
          .setDescription(
            [
              `Te contrataron en **${negocio.name}**.`,
              '',
              `**Propietario:** <@${ownerMember.id}>`,
              `**Rol:** empleado del local (ya asignado)`,
              '',
              `${E.flecha || '›'} Acordá con el dueño el **sueldo** y los turnos (pago por economía del server).`,
              `${E.flecha || '›'} Representá el local en roleplay y seguí las normas del servidor.`,
              `${E.flecha || '›'} Si te despiden o el local se pierde por expensas, se quita el rol de empleado.`
            ].join('\n')
          )
      ]
    }).catch(() => null);
  } catch (e) {
    logger.warn(`[negocios] DM empleado: ${e.message}`);
  }
}


export async function negociosDeUsuario(userId) {
  const uid = String(userId);
  const out = [];
  for (const n of listNegocios()) {
    const data = await obtenerDataNegocio(n.id);
    if (data && String(data.ownerId) === uid) out.push({ negocio: n, data });
  }
  return out;
}

export async function contratarEmpleado(guild, ownerMember, negocioId, targetMember) {
  const negocio = getNegocio(negocioId);
  if (!negocio) return { ok: false, mensaje: 'Negocio no encontrado.' };
  if (!negocio.employeeRoleId) {
    return { ok: false, mensaje: `**${negocio.name}** no tiene rol de empleado configurado.` };
  }
  if (!ownerMember.roles.cache.has(String(negocio.ownerRoleId))) {
    return { ok: false, mensaje: `No sos el propietario de **${negocio.name}**.` };
  }
  let data = await obtenerDataNegocio(negocioId);
  if (!data) {
    data = await registrarCompraNegocio(ownerMember, negocio);
  }
  if (String(data.ownerId) !== String(ownerMember.id)) {
    return { ok: false, mensaje: `No sos el propietario registrado de **${negocio.name}**.` };
  }
  if (data.employeeId) {
    return { ok: false, mensaje: `**${negocio.name}** ya tiene un empleado (<@${data.employeeId}>). Despedilo antes de contratar otro.` };
  }
  if (targetMember.id === ownerMember.id) {
    return { ok: false, mensaje: 'No podés contratarte a vos mismo.' };
  }
  if (targetMember.user.bot) {
    return { ok: false, mensaje: 'No podés contratar un bot.' };
  }
  // ¿Ya es empleado de otro negocio?
  for (const n of listNegocios()) {
    const d = await obtenerDataNegocio(n.id);
    if (d && String(d.employeeId) === String(targetMember.id)) {
      return { ok: false, mensaje: `Esa persona ya es empleado de **${n.name}**.` };
    }
  }
  try {
    await targetMember.roles.add(String(negocio.employeeRoleId), `Contratado en ${negocio.name}`);
  } catch (e) {
    return { ok: false, mensaje: `No pude asignar el rol de empleado: ${e.message}` };
  }
  data.employeeId = String(targetMember.id);
  await guardarDataNegocio(negocioId, data);
  try {
    await enviarDmEmpleadoContratado(targetMember, negocio, ownerMember);
  } catch (_) {}
  return {
    ok: true,
    mensaje: `Contrataste a <@${targetMember.id}> en **${negocio.name}** y se le asignó el rol de empleado. Recordá publicitar en **#faceblox** si buscás más candidatos a futuro.`
  };
}

export async function despedirEmpleado(guild, ownerMember, negocioId) {
  const negocio = getNegocio(negocioId);
  if (!negocio) return { ok: false, mensaje: 'Negocio no encontrado.' };
  if (!ownerMember.roles.cache.has(String(negocio.ownerRoleId))) {
    return { ok: false, mensaje: `No sos el propietario de **${negocio.name}**.` };
  }
  const data = await obtenerDataNegocio(negocioId);
  if (!data?.employeeId) {
    return { ok: false, mensaje: `**${negocio.name}** no tiene empleado activo.` };
  }
  const empId = String(data.employeeId);
  if (negocio.employeeRoleId) {
    try {
      const emp = await guild.members.fetch(empId).catch(() => null);
      if (emp) await emp.roles.remove(String(negocio.employeeRoleId), `Despedido de ${negocio.name}`);
    } catch (_) {}
  }
  data.employeeId = null;
  await guardarDataNegocio(negocioId, data);
  return { ok: true, mensaje: `Despediste al empleado de **${negocio.name}** (<@${empId}>).` };
}

export async function transferirNegocio(guild, ownerMember, negocioId, nuevoOwner) {
  const negocio = getNegocio(negocioId);
  if (!negocio) return { ok: false, mensaje: 'Negocio no encontrado.' };
  if (!ownerMember.roles.cache.has(String(negocio.ownerRoleId))) {
    return { ok: false, mensaje: `No sos el propietario de **${negocio.name}**.` };
  }
  if (nuevoOwner.id === ownerMember.id) {
    return { ok: false, mensaje: 'No podés transferirte el negocio a vos mismo.' };
  }
  if (nuevoOwner.user.bot) {
    return { ok: false, mensaje: 'No podés transferir a un bot.' };
  }
  let data = await obtenerDataNegocio(negocioId);
  if (!data) data = await registrarCompraNegocio(ownerMember, negocio);

  try {
    await ownerMember.roles.remove(String(negocio.ownerRoleId), `Transferencia de ${negocio.name}`);
  } catch (e) {
    return { ok: false, mensaje: `No pude quitarte el rol de propietario: ${e.message}` };
  }
  try {
    await nuevoOwner.roles.add(String(negocio.ownerRoleId), `Recibió ${negocio.name}`);
  } catch (e) {
    // rollback
    try { await ownerMember.roles.add(String(negocio.ownerRoleId), 'Rollback transferencia'); } catch (_) {}
    return { ok: false, mensaje: `No pude asignar el rol al nuevo dueño: ${e.message}` };
  }

  data.ownerId = String(nuevoOwner.id);
  // empleado se mantiene en el local
  data.nextExpense = data.nextExpense || Date.now() + WEEK_MS;
  await guardarDataNegocio(negocioId, data);
  return {
    ok: true,
    mensaje: `Transferiste **${negocio.name}** a <@${nuevoOwner.id}>. El empleado del local se mantiene hasta que el nuevo dueño decida.`
  };
}

export async function bonusRecolectarNegocios(member) {
  let total = 0;
  const detalle = [];
  for (const n of listNegocios()) {
    if (member.roles.cache.has(String(n.ownerRoleId))) {
      total += Number(n.collectBonus || 0);
      detalle.push({ nombre: n.name, monto: n.collectBonus });
    }
  }
  return { total, detalle };
}

async function dm(client, userId, embedLike) {
  try {
    const user = await client.users.fetch(userId);
    const { EmbedBuilder } = await import('discord.js');
    const emb = new EmbedBuilder()
      .setColor(embedLike.color || 0x8ae6fa)
      .setTitle(embedLike.title)
      .setDescription(embedLike.description);
    await user.send({ embeds: [emb] });
  } catch (_) {}
}

/** Cobro semanal de expensas. Sin saldo → se pierde el negocio (roles). */
export async function procesarExpensasNegocios(client) {
  let cobrados = 0;
  let perdidos = 0;
  for (const negocio of listNegocios()) {
    try {
      let data = await obtenerDataNegocio(negocio.id);
      if (!data?.ownerId) continue;
      if (!data.nextExpense || Date.now() < data.nextExpense) continue;

      const monto = Number(negocio.weekly || 0);
      if (monto <= 0) continue;

      const ownerId = String(data.ownerId);
      const saldo = await obtenerSaldo(ownerId);

      let member = null;
      let guild = null;
      for (const g of client.guilds.cache.values()) {
        member = await g.members.fetch(ownerId).catch(() => null);
        if (member) {
          guild = g;
          break;
        }
      }

      if (saldo >= monto) {
        const nuevo = await restarSaldo(ownerId, monto, {
          tipo: 'EGRESO',
          motivo: `Expensas negocio: ${negocio.name}`
        });
        data.nextExpense = Date.now() + WEEK_MS;
        await guardarDataNegocio(negocio.id, data);
        cobrados++;
        await dm(client, ownerId, {
          title: `${E.tilde || '✅'} Expensas pagadas — ${negocio.name}`,
          description:
            `${E.flecha || '›'} Se debitaron **${formatMoney(monto)}** por expensas de **${negocio.name}**.\n\n` +
            `${E.money || '💰'} **Saldo:** ${formatMoney(nuevo)}\n` +
            `${E.flecha || '›'} **Próximo cobro:** <t:${Math.floor(data.nextExpense / 1000)}:R>\n\n` +
            `_Si no hay saldo en el próximo cobro, el negocio se pierde._`,
          color: 0x8ae6fa
        });
      } else {
        // pierde negocio
        if (member && negocio.ownerRoleId) {
          try { await member.roles.remove(String(negocio.ownerRoleId), 'Expensas impagas'); } catch (_) {}
        }
        if (data.employeeId && negocio.employeeRoleId && guild) {
          try {
            const emp = await guild.members.fetch(data.employeeId).catch(() => null);
            if (emp) await emp.roles.remove(String(negocio.employeeRoleId), 'Negocio cerrado por expensas');
          } catch (_) {}
        }
        await guardarDataNegocio(negocio.id, null);
        perdidos++;
        await dm(client, ownerId, {
          title: `${E.lock || '🔒'} Negocio perdido — ${negocio.name}`,
          description:
            `${E.flecha || '›'} No había saldo para las expensas de **${negocio.name}**.\n\n` +
            `${E.money || '💰'} **Requerido:** ${formatMoney(monto)}\n` +
            `${E.money || '💰'} **Tu saldo:** ${formatMoney(saldo)}\n\n` +
            `Se quitó el rol de propietario y el negocio volvió a estar disponible en la tienda.`,
          color: 0xe74c3c
        });
      }
    } catch (e) {
      logger.error(`[negocios] expensas ${negocio.id}:`, e);
    }
  }
  return { cobrados, perdidos };
}
