import { getFromDb, setInDb } from './database.js';
import { obtenerSaldo, restarSaldo, agregarSaldo } from './gestorEconomia.js';
import { NEGOCIOS, getNegocio, listNegocios, WEEK_MS } from '../config/negocios.js';
import { formatMoney } from '../config/tiendaServer.js';
import { logger } from './logger.js';
import { E } from '../config/emojis.js';
import { PRIMARIO } from './colores.js';

const KEY = (id) => `negocio:data:${id}`;
const INDEX_KEY = 'negocio:index';
export const ROL_EQUIPO_PROPIETARIOS = '1528877296977711256';
export const MAX_EMPLEADOS_DEFAULT = 2;

export function getEmployeeIds(data) {
  if (!data) return [];
  if (Array.isArray(data.employeeIds) && data.employeeIds.length) {
    return [...new Set(data.employeeIds.map(String))];
  }
  if (data.employeeId) return [String(data.employeeId)];
  return [];
}

function setEmployeeIds(data, ids) {
  const clean = [...new Set((ids || []).map(String).filter(Boolean))];
  data.employeeIds = clean;
  data.employeeId = clean[0] || null; // compat
  return data;
}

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
    employeeIds: [],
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
      ? 'hasta 2 empleados (mismo rol de empleado del local)'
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
      `${E.flecha || '›'} Contratá con \`/negocio contratar\` eligiendo el local y al usuario (hasta **2** empleados por negocio).`,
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
              `${E.flecha || '›'} Si te despiden o el local se pierde por expensas, se quita el rol de empleado.`,
              `${E.flecha || '›'} Podés renunciar cuando quieras con \`/negocio renunciar\`.`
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
  const maxEmp = Number(negocio.maxEmployees || MAX_EMPLEADOS_DEFAULT);
  const actuales = getEmployeeIds(data);
  if (actuales.length >= maxEmp) {
    return {
      ok: false,
      mensaje: `**${negocio.name}** ya tiene el máximo de empleados (${maxEmp}): ${actuales.map((id) => `<@${id}>`).join(', ')}. Despedí a uno antes de contratar.`
    };
  }
  if (targetMember.id === ownerMember.id) {
    return { ok: false, mensaje: 'No podés contratarte a vos mismo.' };
  }
  if (targetMember.user.bot) {
    return { ok: false, mensaje: 'No podés contratar un bot.' };
  }
  if (actuales.includes(String(targetMember.id))) {
    return { ok: false, mensaje: `Esa persona ya es empleado de **${negocio.name}**.` };
  }
  // ¿Ya es empleado de otro negocio?
  for (const n of listNegocios()) {
    const d = await obtenerDataNegocio(n.id);
    if (getEmployeeIds(d).includes(String(targetMember.id))) {
      return { ok: false, mensaje: `Esa persona ya es empleado de **${n.name}**.` };
    }
  }
  try {
    await targetMember.roles.add(String(negocio.employeeRoleId), `Contratado en ${negocio.name}`);
  } catch (e) {
    return { ok: false, mensaje: `No pude asignar el rol de empleado: ${e.message}` };
  }
  setEmployeeIds(data, [...actuales, String(targetMember.id)]);
  await guardarDataNegocio(negocioId, data);
  try {
    await enviarDmEmpleadoContratado(targetMember, negocio, ownerMember);
  } catch (_) {}
  return {
    ok: true,
    mensaje: `Contrataste a <@${targetMember.id}> en **${negocio.name}** (${getEmployeeIds(data).length}/${maxEmp}). Se le asignó el rol de empleado.`
  };
}

export async function despedirEmpleado(guild, ownerMember, negocioId, targetUserId = null) {
  const negocio = getNegocio(negocioId);
  if (!negocio) return { ok: false, mensaje: 'Negocio no encontrado.' };
  if (!ownerMember.roles.cache.has(String(negocio.ownerRoleId))) {
    return { ok: false, mensaje: `No sos el propietario de **${negocio.name}**.` };
  }
  const data = await obtenerDataNegocio(negocioId);
  const actuales = getEmployeeIds(data);
  if (!actuales.length) {
    return { ok: false, mensaje: `**${negocio.name}** no tiene empleados activos.` };
  }

  let aDespedir = [];
  if (targetUserId) {
    const tid = String(targetUserId);
    if (!actuales.includes(tid)) {
      return { ok: false, mensaje: `<@${tid}> no es empleado de **${negocio.name}**. Empleados: ${actuales.map((id) => `<@${id}>`).join(', ')}` };
    }
    aDespedir = [tid];
  } else if (actuales.length === 1) {
    aDespedir = [actuales[0]];
  } else {
    return {
      ok: false,
      mensaje: `Hay **${actuales.length} empleados**. Indicá quién: ${actuales.map((id) => `<@${id}>`).join(', ')} (opción **usuario** en el comando).`
    };
  }

  for (const empId of aDespedir) {
    if (negocio.employeeRoleId) {
      try {
        const emp = await guild.members.fetch(empId).catch(() => null);
        if (emp) await emp.roles.remove(String(negocio.employeeRoleId), `Despedido de ${negocio.name}`);
      } catch (_) {}
    }
  }
  setEmployeeIds(data, actuales.filter((id) => !aDespedir.includes(id)));
  await guardarDataNegocio(negocioId, data);
  return {
    ok: true,
    mensaje: `Despediste a ${aDespedir.map((id) => `<@${id}>`).join(', ')} de **${negocio.name}**.`
  };
}

async function enviarDmRenuncia(client, ownerId, empleado, negocio) {
  try {
    const owner = await client.users.fetch(String(ownerId)).catch(() => null);
    if (!owner) return false;
    const { EmbedBuilder } = await import('discord.js');
    await owner.send({
      embeds: [
        new EmbedBuilder()
          .setColor(PRIMARIO)
          .setTitle(`${E.menos || '•'} Renuncia — ${negocio.name}`)
          .setDescription(
            [
              `<@${empleado.id}> renunció a **${negocio.name}**.`,
              '',
              `${E.flecha || '›'} Se le quitó el rol de empleado.`,
              `${E.flecha || '›'} El puesto quedó vacante. Podés contratar a otra persona con \`/negocio contratar\`.`
            ].join('\n')
          )
          .setTimestamp()
      ]
    });
    return true;
  } catch (e) {
    logger.warn(`[negocios] DM renuncia: ${e.message}`);
    return false;
  }
}

/** El empleado deja el local: se quita el rol y se avisa al dueño. */
export async function renunciarEmpleado(guild, member, negocioId = null) {
  const uid = String(member.id);
  const registros = [];
  for (const n of listNegocios()) {
    const data = await obtenerDataNegocio(n.id);
    const enRegistro = getEmployeeIds(data).includes(uid);
    const tieneRol = Boolean(n.employeeRoleId && member.roles.cache.has(String(n.employeeRoleId)));
    if (enRegistro || tieneRol) registros.push({ negocio: n, data });
  }

  let elegidos = registros;
  if (negocioId) {
    elegidos = registros.filter((r) => r.negocio.id === negocioId);
    if (!elegidos.length) {
      const n = getNegocio(negocioId);
      return { ok: false, mensaje: `No sos empleado de **${n?.name || 'ese local'}**.` };
    }
  }

  if (!elegidos.length) {
    return { ok: false, mensaje: 'No estás empleado en ningún negocio.' };
  }

  const hechos = [];
  let avisos = 0;
  let sinMd = 0;
  for (const { negocio, data } of elegidos) {
    if (negocio.employeeRoleId && member.roles.cache.has(String(negocio.employeeRoleId))) {
      try {
        await member.roles.remove(String(negocio.employeeRoleId), `Renuncia en ${negocio.name}`);
      } catch (e) {
        return { ok: false, mensaje: `No pude quitarte el rol de empleado de **${negocio.name}**: ${e.message}` };
      }
    }
    if (data) {
      setEmployeeIds(data, getEmployeeIds(data).filter((id) => id !== uid));
      await guardarDataNegocio(negocio.id, data);
    }
    const ownerId = data?.ownerId ? String(data.ownerId) : null;
    if (ownerId && ownerId !== uid) {
      const ok = await enviarDmRenuncia(guild.client, ownerId, member, negocio);
      if (ok) avisos += 1;
      else sinMd += 1;
    }
    hechos.push(negocio.name);
  }

  let extra = '';
  if (sinMd && !avisos) extra = ' No pude avisarle por MD al propietario.';
  else if (sinMd) extra = ' A algún propietario no le llegó el MD.';
  return {
    ok: true,
    mensaje: `Renunciaste a **${hechos.join(', ')}**. Se te quitó el rol de empleado.${avisos ? ' Se avisó al propietario.' : ''}${extra}`
  };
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

/** Solo Equipo de Propietarios: quita dueño y/o empleados sin borrar el local del catálogo. */
export async function adminLimpiarNegocio(guild, actorMember, negocioId, accion, targetUserId = null) {
  if (!actorMember?.roles?.cache?.has(ROL_EQUIPO_PROPIETARIOS)) {
    return { ok: false, mensaje: 'Solo **Equipo de Propietarios** puede usar esta acción.' };
  }
  const negocio = getNegocio(negocioId);
  if (!negocio) return { ok: false, mensaje: 'Negocio no encontrado.' };

  let data = await obtenerDataNegocio(negocioId);
  if (!data) data = { negocioId, ownerId: null, employeeIds: [], employeeId: null };

  const hechos = [];

  if (accion === 'quitar_propietario' || accion === 'limpiar_todo') {
    const ownerId = data.ownerId ? String(data.ownerId) : null;
    if (ownerId || negocio.ownerRoleId) {
      // Quitar rol a quien lo tenga en el guild
      try {
        await guild.members.fetch().catch(() => null);
        const roleId = String(negocio.ownerRoleId);
        for (const m of guild.members.cache.values()) {
          if (m.roles.cache.has(roleId) && !m.user.bot) {
            try {
              await m.roles.remove(roleId, `Admin limpieza negocio ${negocio.name}`);
              hechos.push(`propietario <@${m.id}> (rol quitado)`);
            } catch (_) {}
          }
        }
      } catch (_) {}
      if (ownerId && !hechos.some((h) => h.includes(ownerId))) {
        hechos.push(`registro dueño <@${ownerId}> limpiado`);
      }
      data.ownerId = null;
      data.nextExpense = null;
    } else {
      hechos.push('sin propietario registrado');
    }
  }

  if (accion === 'quitar_empleado' || accion === 'limpiar_todo') {
    let actuales = getEmployeeIds(data);
    if (accion === 'quitar_empleado' && targetUserId) {
      const tid = String(targetUserId);
      if (!actuales.includes(tid)) {
        // aún así intentar quitar rol si lo tiene
        actuales = [tid];
      } else {
        actuales = [tid];
      }
    }
    if (!actuales.length && accion === 'quitar_empleado') {
      return { ok: false, mensaje: `**${negocio.name}** no tiene empleados en el registro.` };
    }
    for (const empId of getEmployeeIds(data)) {
      const should = accion === 'limpiar_todo' || !targetUserId || String(empId) === String(targetUserId);
      if (!should) continue;
      if (negocio.employeeRoleId) {
        try {
          const emp = await guild.members.fetch(empId).catch(() => null);
          if (emp) await emp.roles.remove(String(negocio.employeeRoleId), `Admin limpieza ${negocio.name}`);
        } catch (_) {}
      }
      hechos.push(`empleado <@${empId}>`);
    }
    // también miembros con rol empleado del local si limpiar_todo
    if (accion === 'limpiar_todo' && negocio.employeeRoleId) {
      try {
        const roleId = String(negocio.employeeRoleId);
        for (const m of guild.members.cache.values()) {
          if (m.roles.cache.has(roleId) && !m.user.bot) {
            try { await m.roles.remove(roleId, `Admin limpieza ${negocio.name}`); } catch (_) {}
          }
        }
      } catch (_) {}
    }
    if (accion === 'limpiar_todo') {
      setEmployeeIds(data, []);
    } else if (targetUserId) {
      setEmployeeIds(data, getEmployeeIds(data).filter((id) => id !== String(targetUserId)));
    } else {
      setEmployeeIds(data, []);
    }
  }

  // Si no hay dueño ni empleados, limpiar registro (el local sigue en catálogo/tienda)
  const emps = getEmployeeIds(data);
  if (!data.ownerId && !emps.length) {
    await guardarDataNegocio(negocioId, null);
  } else {
    await guardarDataNegocio(negocioId, data);
  }

  return {
    ok: true,
    mensaje: `Admin · **${negocio.name}** · acción \`${accion}\`.\n${hechos.length ? hechos.map((h) => `• ${h}`).join('\n') : '• Sin cambios detectados.'}\nEl local **sigue disponible** en la tienda si quedó sin dueño.`
  };
}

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
        if (negocio.employeeRoleId && guild) {
          for (const empId of getEmployeeIds(data)) {
            try {
              const emp = await guild.members.fetch(empId).catch(() => null);
              if (emp) await emp.roles.remove(String(negocio.employeeRoleId), 'Negocio cerrado por expensas');
            } catch (_) {}
          }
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
