import { getFromDb, setInDb } from './database.js';
import { obtenerSaldo, restarSaldo, agregarSaldo } from './gestorEconomia.js';
import {
  TIENDA_ITEMS,
  getItem,
  ROLES_TIENDA,
  formatMoney
} from '../config/tiendaServer.js';
import { logger } from './logger.js';
import { registrarLicenciaPorCompra } from './gestorLicencias.js';
import { E } from '../config/emojis.js';
import { getNegocio } from '../config/negocios.js';
import { negocioTieneDuenio, registrarCompraNegocio, enviarDmCompraNegocio } from './gestorNegocios.js';

const INV_KEY = (userId) => `tienda:inv:${userId}`;
const SEGURO_KEY = (userId) => `tienda:seguro:${userId}`;
const SEGURO_INDEX_KEY = 'tienda:seguro:index';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const DM_PERMISOS = {
  permiso_discapacidad: {
    titulo: 'Permiso de estacionamiento para discapacitados',
    cuerpo:
      'Compraste el **Permiso de estacionamiento para discapacitados**.\n\n' +
      '**¿Para qué sirve?**\n' +
      'Te otorga el permiso oficial de **estacionamiento prioritario** en sesiones de roleplay.\n\n' +
      'Usalo de forma responsable. El abuso puede resultar en la pérdida del permiso.'
  },
  seguro_regular: {
    titulo: 'Seguro Regular activado',
    cuerpo:
      'Activaste el **Seguro Regular**.\n\n' +
      '**Beneficio:** **15% de descuento** al pagar multas con `/pagar-multa`.\n' +
      '**Renovación:** se debita **$750** automáticamente cada 7 días.\n' +
      'Si no tenés saldo en el cobro, el seguro se cancela y se quita el rol.\n\n' +
      'Podés ver el estado con `/tienda seguro`.'
  },
  seguro_lujo: {
    titulo: 'Seguro de Lujo activado',
    cuerpo:
      'Activaste el **Seguro de Lujo**.\n\n' +
      '**Beneficio:** **30% de descuento** al pagar multas con `/pagar-multa`.\n' +
      '**Renovación:** se debita **$1.500** automáticamente cada 7 días.\n' +
      'Si no tenés saldo en el cobro, el seguro se cancela y se quita el rol.\n\n' +
      'Podés ver el estado con `/tienda seguro`.'
  },
  fastpass: {
    titulo: 'FastPass adquirido',
    cuerpo:
      'Compraste el **FastPass**.\n\n' +
      '**¿Para qué sirve?**\n' +
      'Te da **acceso prioritario** a sesiones y eventos del servidor (rol FastPass).\n\n' +
      'Mostrá el rol cuando el staff lo solicite en reingreso o colas prioritarias.'
  },
  licencia_conducir: {
    titulo: 'Licencia de Conducir (Express)',
    cuerpo:
      'Compraste la **Licencia de Conducir** por vía express.\n\n' +
      '**¿Para qué sirve?**\n' +
      'Es tu documentación oficial de manejo en Southwest Florida.\n' +
      'No es obligatoria para entrar a sesiones, pero **se recomienda**: sin ella podés recibir multas graves o arrestos.\n\n' +
      'Respetá el reglamento de manejo del servidor.'
  },
  permiso_limusina: {
    titulo: 'Permiso de limusina adquirido',
    cuerpo:
      'Compraste el **Permiso de limusina**.\n\n' +
      '**¿Para qué sirve?**\n' +
      'Te autoriza a **conducir limusinas** en las sesiones de roleplay.\n\n' +
      'Usalo solo cuando el roleplay lo permita y respetá las indicaciones del host.'
  }
};

async function enviarDmCompraPermiso(member, item, precioPagado) {
  try {
    let target = member.user || null;
    if (!target && member.client) {
      target = await member.client.users.fetch(member.id).catch(() => null);
    }
    if (!target) return;
    const info = DM_PERMISOS[item.id];
    const titulo = info?.titulo || item.name;
    const cuerpo = info?.cuerpo || (item.description || 'Tu compra fue procesada correctamente.');
    const extraSeguro =
      item.type === 'role_weekly'
        ? `\n\n**Próximo cobro:** en 7 días (**${formatMoney(item.weekly)}**).`
        : '';
    await target
      .send({
        embeds: [
          {
            title: `🧾 ${titulo}`,
            description:
              `${cuerpo}${extraSeguro}\n\n` +
              `**Monto pagado:** ${formatMoney(precioPagado ?? item.price)}\n` +
              `*Southwest Florida Comunidad 00Y4n ™*`,
            color: 0x8ae6fa
          }
        ]
      })
      .catch(() => null);
  } catch (e) {
    logger.warn(`[tienda] DM compra permiso: ${e.message}`);
  }
}

export async function obtenerInventario(userId) {
  const inv = await getFromDb(INV_KEY(userId), {});
  return inv && typeof inv === 'object' ? inv : {};
}
export async function guardarInventario(userId, inv) {
  await setInDb(INV_KEY(userId), inv || {});
}
export async function agregarAlInventario(userId, itemId, cantidad = 1) {
  const inv = await obtenerInventario(userId);
  inv[itemId] = (Number(inv[itemId]) || 0) + cantidad;
  await guardarInventario(userId, inv);
  return inv;
}
export async function quitarDelInventario(userId, itemId, cantidad = 1) {
  const inv = await obtenerInventario(userId);
  const actual = Number(inv[itemId]) || 0;
  if (actual < cantidad) return false;
  const nuevo = actual - cantidad;
  if (nuevo <= 0) delete inv[itemId];
  else inv[itemId] = nuevo;
  await guardarInventario(userId, inv);
  return true;
}
export async function obtenerSeguro(userId) {
  return (await getFromDb(SEGURO_KEY(userId), null)) || null;
}

/** Descuento al pagar multas según seguro activo (rol o DB). */
export async function getDescuentoMultaPorSeguro(memberOrUserId) {
  let userId = memberOrUserId;
  let member = null;
  if (memberOrUserId && typeof memberOrUserId === 'object' && memberOrUserId.id) {
    member = memberOrUserId;
    userId = memberOrUserId.id;
  }
  const seg = await obtenerSeguro(userId);
  const hasLujo =
    (member && member.roles?.cache?.has?.(ROLES_TIENDA.seguro_lujo)) ||
    seg?.itemId === 'seguro_lujo' ||
    String(seg?.roleId) === String(ROLES_TIENDA.seguro_lujo);
  const hasRegular =
    (member && member.roles?.cache?.has?.(ROLES_TIENDA.seguro_regular)) ||
    seg?.itemId === 'seguro_regular' ||
    String(seg?.roleId) === String(ROLES_TIENDA.seguro_regular);

  if (hasLujo) {
    return { pct: 0.3, label: 'Seguro de Lujo', plan: 'seguro_lujo' };
  }
  if (hasRegular) {
    return { pct: 0.15, label: 'Seguro Regular', plan: 'seguro_regular' };
  }
  return { pct: 0, label: null, plan: null };
}

async function registrarEnIndiceSeguros(userId) {
  const index = (await getFromDb(SEGURO_INDEX_KEY, [])) || [];
  const arr = Array.isArray(index) ? index.map(String) : [];
  if (!arr.includes(String(userId))) {
    arr.push(String(userId));
    await setInDb(SEGURO_INDEX_KEY, arr);
  }
}
async function quitarDelIndiceSeguros(userId) {
  const index = (await getFromDb(SEGURO_INDEX_KEY, [])) || [];
  const arr = (Array.isArray(index) ? index : []).map(String).filter((id) => id !== String(userId));
  await setInDb(SEGURO_INDEX_KEY, arr);
}

export async function comprarItem(member, itemId) {
  const item = getItem(itemId);
  if (!item) return { ok: false, mensaje: 'Ítem no encontrado.' };
  const userId = String(member.id);
  const saldo = await obtenerSaldo(userId);
  if (saldo < item.price) {
    return { ok: false, mensaje: `No tenés saldo suficiente. Necesitás **${formatMoney(item.price)}** y tenés **${formatMoney(saldo)}**.` };
  }
  if (item.type === 'exam_role' && (member.roles.cache.has(String(item.roleId)) || await getFromDb(`tienda:permiso-nautico:${userId}`, false))) {
    return { ok: false, mensaje: `Ya compraste la evaluación de **${item.name}**. Usá \`/permiso-nautico examen\`.` };
  }
  if (item.type === 'role' && item.roleId && member.roles.cache.has(String(item.roleId))) {
    return { ok: false, mensaje: `Ya tenés el rol de **${item.name}**.` };
  }

  // Negocio único: solo 1 dueño en el servidor (bloquea si ya está tomado)
  if (item.type === 'role' && item.unique && item.roleId) {
    const negMeta = {
      id: item.negocioId || null,
      ownerRoleId: item.roleId
    };
    const estado = await negocioTieneDuenio(member.guild, negMeta);
    if (estado.taken) {
      if (String(estado.ownerId) === String(member.id)) {
        return { ok: false, mensaje: `Ya sos el propietario de **${item.name}**.` };
      }
      return {
        ok: false,
        mensaje: `**${item.name}** ya tiene dueño (<@${estado.ownerId}>). No se puede comprar de nuevo: solo se transfiere con \`/negocio transferir\`.`
      };
    }
  }

  if (item.type === 'house') {
    const invCasa = await obtenerInventario(userId);
    const tieneInv = Number(invCasa[item.id]) > 0;
    const tieneRol = item.roleId && member.roles.cache.has(String(item.roleId));
    if (tieneInv && tieneRol) {
      return { ok: false, mensaje: `Ya tenés el título de **${item.name}**. No hace falta comprarla de nuevo.` };
    }
    if (tieneRol) {
      return { ok: false, mensaje: `Ya tenés el rol de **${item.name}**.` };
    }
    if (tieneInv && item.roleId) {
      const guild = member.guild;
      const roleObjSync = guild?.roles?.cache?.get(String(item.roleId)) || (guild ? await guild.roles.fetch(String(item.roleId)).catch(() => null) : null);
      if (roleObjSync) {
        try {
          await member.roles.add(roleObjSync, `Sincronizar título de casa: ${item.name}`);
          return { ok: true, mensaje: `Ya tenías **${item.name}**. Te asignamos el rol que faltaba. Aparece en \`/perfil\` → Inventario.` };
        } catch (_) {}
      }
    }
  }

  // Solo un seguro a la vez. Cambiar de plan cobra el plan actual + el nuevo.
  let feeCambioSeguro = 0;
  let prevSeguroNombre = null;
  if (item.type === 'role_weekly') {
    const actual = await obtenerSeguro(userId);
    if (actual && actual.itemId === item.id) {
      return { ok: false, mensaje: `Ya tenés **${item.name}** activo.` };
    }
    if (actual?.itemId && actual.itemId !== item.id) {
      const prevItem = getItem(actual.itemId);
      feeCambioSeguro = Number(actual.weekly || prevItem?.weekly || prevItem?.price || 0);
      prevSeguroNombre = prevItem?.name || actual.itemId;
      const totalNecesario = feeCambioSeguro + item.price;
      if (saldo < totalNecesario) {
        return {
          ok: false,
          mensaje:
            `Solo podés tener **un seguro**. Para pasar de **${prevSeguroNombre}** a **${item.name}** necesitás **${formatMoney(totalNecesario)}** ` +
            `(cobro del plan actual **${formatMoney(feeCambioSeguro)}** + nuevo plan **${formatMoney(item.price)}**). ` +
            `Tenés **${formatMoney(saldo)}**.`
        };
      }
    }
  }

  let guildMember = member;
  let roleObj = null;
  const roleIdStr = item.roleId ? String(item.roleId) : null;

  if (item.type === 'role' || item.type === 'role_weekly' || item.type === 'exam_role' || item.type === 'house') {
    if (!roleIdStr) return { ok: false, mensaje: `El ítem **${item.name}** no tiene rol configurado.` };
    const guild = member.guild;
    if (!guild) return { ok: false, mensaje: 'No pude obtener el servidor.' };
    try { guildMember = await guild.members.fetch({ user: userId, force: true }); } catch (e) { guildMember = member; }
    roleObj = guild.roles.cache.get(roleIdStr) || (await guild.roles.fetch(roleIdStr).catch(() => null));
    if (!roleObj) return { ok: false, mensaje: `El rol de **${item.name}** no existe (ID: \`${roleIdStr}\`).` };
    const me = guild.members.me || (await guild.members.fetchMe().catch(() => null));
    if (me) {
      if (roleObj.position >= me.roles.highest.position) {
        return { ok: false, mensaje: `No puedo dar **${roleObj.name}**: está por encima del rol del bot.` };
      }
      if (!me.permissions.has('ManageRoles')) {
        return { ok: false, mensaje: 'El bot no tiene **Gestionar roles**.' };
      }
    }
  }

  const montoCobrado = item.price + feeCambioSeguro;
  const motivoCobro =
    feeCambioSeguro > 0
      ? `Tienda: cambio de seguro (${prevSeguroNombre} → ${item.name})`
      : `Tienda: compra de ${item.name}`;
  const nuevoSaldo = await restarSaldo(userId, montoCobrado, { tipo: 'EGRESO', motivo: motivoCobro });
  const reembolsar = async (motivo) => {
    try { await agregarSaldo(userId, montoCobrado, { tipo: 'INGRESO', motivo: `Tienda: reembolso — ${motivo}` }); }
    catch (e) { logger.error(`[tienda] reembolso: ${e.message}`); }
  };

  try {
    if (item.type === 'exam_role') {
      await setInDb(`tienda:permiso-nautico:${userId}`, true);
      try {
        const inv = await obtenerInventario(userId);
        inv[item.id] = 1;
        await guardarInventario(userId, inv);
      } catch (_) {}
      await enviarDmCompraPermiso(guildMember, item, montoCobrado);
      return {
        ok: true,
        saldoNuevo: nuevoSaldo,
        mensaje: `Compraste **${item.name}** por **${formatMoney(item.price)}**. Ahora rendí la evaluación con \`/permiso-nautico examen\`. El rol se entrega al aprobar. Saldo: **${formatMoney(nuevoSaldo)}**.`
      };
    }
    if (item.type === 'role' || item.type === 'role_weekly') {
      if (item.type === 'role_weekly') {
        const prev = await obtenerSeguro(userId);
        if (prev?.roleId && String(prev.roleId) !== roleIdStr) {
          try { await guildMember.roles.remove(String(prev.roleId), 'Cambio de seguro'); } catch (_) {}
          try { await quitarDelInventario(userId, prev.itemId, 999); } catch (_) {}
        }
        for (const rid of [ROLES_TIENDA.seguro_regular, ROLES_TIENDA.seguro_lujo]) {
          if (String(rid) !== roleIdStr && guildMember.roles.cache.has(String(rid))) {
            try { await guildMember.roles.remove(String(rid), 'Cambio de seguro'); } catch (_) {}
          }
        }
      }
      // Re-chequeo anti-carrera: negocio no debe haberse vendido entre el check y el pago
      if (item.unique && item.roleId) {
        const estado2 = await negocioTieneDuenio(guildMember.guild, {
          id: item.negocioId || null,
          ownerRoleId: item.roleId
        });
        if (estado2.taken && String(estado2.ownerId) !== String(userId)) {
          await reembolsar(`negocio ya vendido ${item.name}`);
          const s = await obtenerSaldo(userId);
          return {
            ok: false,
            saldoNuevo: s,
            mensaje: `**${item.name}** se vendió mientras procesábamos tu compra. Se te **reembolsó**. Saldo: **${formatMoney(s)}**.`
          };
        }
      }
      try {
        await guildMember.roles.add(roleObj || roleIdStr, `Compra tienda: ${item.name}`);
      } catch (e) {
        await reembolsar(`fallo rol ${item.name}`);
        if (item.type === 'role_weekly') { await setInDb(SEGURO_KEY(userId), null); await quitarDelIndiceSeguros(userId); }
        const s = await obtenerSaldo(userId);
        return { ok: false, saldoNuevo: s, mensaje: `No pude asignar el rol **${item.name}** (\`${e.message}\`). Se reembolsó. Saldo: **${formatMoney(s)}**.` };
      }
      if (item.type === 'role_weekly') {
        await setInDb(SEGURO_KEY(userId), { itemId: item.id, roleId: roleIdStr, weekly: item.weekly, nextCharge: Date.now() + WEEK_MS, purchasedAt: Date.now() });
        await registrarEnIndiceSeguros(userId);
      }
      try {
        const inv = await obtenerInventario(userId);
        inv[item.id] = 1;
        await guardarInventario(userId, inv);
      } catch (_) {}

      if (item.unique && item.negocioId) {
        try {
          const neg = getNegocio(item.negocioId);
          if (neg) {
            const dataNeg = await registrarCompraNegocio(guildMember, neg);
            await enviarDmCompraNegocio(guildMember, neg, montoCobrado, dataNeg);
          } else {
            await enviarDmCompraPermiso(guildMember, item, montoCobrado);
          }
        } catch (e) {
          logger.warn(`[tienda] registrarCompraNegocio: ${e.message}`);
          await enviarDmCompraPermiso(guildMember, item, montoCobrado);
        }
      } else {
        await enviarDmCompraPermiso(guildMember, item, montoCobrado);
      }

      if (item.id === 'licencia_conducir') {
        try {
          await registrarLicenciaPorCompra(userId, guildMember);
        } catch (e) {
          logger.warn(`[tienda] registrarLicenciaPorCompra: ${e.message}`);
        }
      }

      const extra = item.type === 'role_weekly' ? `\nCobro semanal **${formatMoney(item.weekly)}** automático.` : '';
      const detalleCambio =
        feeCambioSeguro > 0
          ? `\nCambio de plan: se debitó **${formatMoney(feeCambioSeguro)}** del **${prevSeguroNombre}** + **${formatMoney(item.price)}** del nuevo.`
          : ` por **${formatMoney(item.price)}**`;
      return {
        ok: true,
        saldoNuevo: nuevoSaldo,
        mensaje:
          feeCambioSeguro > 0
            ? `Cambiaste a **${item.name}** y se te asignó el rol **${roleObj?.name || item.name}**.${detalleCambio}${extra}\nQuedó en tu inventario.\nTe enviamos un MD con los detalles.\nSaldo: **${formatMoney(nuevoSaldo)}**.`
            : `Compraste **${item.name}**${detalleCambio} y se te asignó el rol **${roleObj?.name || item.name}**.${extra}\nQuedó en tu inventario.\nTe enviamos un MD con los detalles.\nSaldo: **${formatMoney(nuevoSaldo)}**.`
      };
    }
    await agregarAlInventario(userId, item.id, 1);
    if (item.type === 'house') {
      try {
        await guildMember.roles.add(roleObj || roleIdStr, `Compra tienda: ${item.name}`);
      } catch (e) {
        await reembolsar(`fallo rol casa ${item.name}`);
        try { await quitarDelInventario(userId, item.id, 1); } catch (_) {}
        const s = await obtenerSaldo(userId);
        return { ok: false, saldoNuevo: s, mensaje: `No pude asignar el rol de **${item.name}** (\`${e.message}\`). Se reembolsó. Saldo: **${formatMoney(s)}**.` };
      }
      try {
        await enviarDmSeguro(member.client, userId, {
          title: `${E.llaves || '🔑'} Título de propiedad`,
          description:
            `${E.flecha || '›'} Compraste **${item.name}** por **${formatMoney(item.price)}**.\n\n` +
            `${E.dot || '•'} Ese título te autoriza a reclamar **esa vivienda** en rol.\n` +
            `${E.dot || '•'} Ocupar una casa sin haberla comprado en \`/tienda\` ni tener un contrato en \`/alquiler\` es la infracción **§220**.\n` +
            `${E.dot || '•'} Si querés alquilarla: \`/alquiler publicar\`.\n` +
            `${E.money || '💰'} **Saldo:** ${formatMoney(nuevoSaldo)}`,
          color: 0xf25c5c
        });
      } catch (_) {}
      return {
        ok: true,
        saldoNuevo: nuevoSaldo,
        mensaje: `Compraste **${item.name}** por **${formatMoney(item.price)}** y se te asignó el rol. El título quedó en tu inventario. Te mandamos un MD.\nSaldo: **${formatMoney(nuevoSaldo)}**.`
      };
    }
    return { ok: true, saldoNuevo: nuevoSaldo, mensaje: `Compraste **${item.name}** por **${formatMoney(item.price)}**. En inventario.\nSaldo: **${formatMoney(nuevoSaldo)}**.` };
  } catch (err) {
    logger.error('[tienda] post-compra:', err);
    await reembolsar(`error ${item.name}`);
    const s = await obtenerSaldo(userId);
    return { ok: false, saldoNuevo: s, mensaje: `Error al entregar. Se reembolsó. Saldo: **${formatMoney(s)}**.` };
  }
}

export async function consumirItem(userId, itemId) {
  const item = getItem(itemId);
  if (!item || item.type !== 'consumable') return { ok: false, mensaje: 'Ese ítem no se puede consumir.' };
  const ok = await quitarDelInventario(userId, itemId, 1);
  if (!ok) return { ok: false, mensaje: `No tenés **${item.name}** en el inventario.` };
  return { ok: true, item };
}

export async function regalarItem(fromId, toId, itemId) {
  const item = getItem(itemId);
  if (!item || item.type !== 'gift') return { ok: false, mensaje: 'Ese ítem no se puede regalar.' };
  if (String(fromId) === String(toId)) return { ok: false, mensaje: 'No podés regalarte a vos mismo.' };
  const ok = await quitarDelInventario(fromId, itemId, 1);
  if (!ok) return { ok: false, mensaje: `No tenés **${item.name}** en el inventario.` };
  await agregarAlInventario(toId, itemId, 1);
  return { ok: true, item };
}

async function enviarDmSeguro(client, userId, embedData) {
  try {
    const user = await client.users.fetch(userId).catch(() => null);
    if (!user) return;
    await user.send({
      embeds: [{
        title: embedData.title,
        description: embedData.description,
        color: embedData.color ?? 0x8ae6fa,
        footer: { text: 'Southwest Florida Comunidad 00Y4n ™' }
      }]
    }).catch(() => null);
  } catch (e) {
    logger.warn(`[tienda] DM seguro ${userId}: ${e.message}`);
  }
}

export async function procesarCobrosSeguros(client) {
  const index = (await getFromDb(SEGURO_INDEX_KEY, [])) || [];
  const userIds = Array.isArray(index) ? index.map(String) : [];
  let cobrados = 0, cancelados = 0;
  for (const userId of userIds) {
    try {
      const data = await obtenerSeguro(userId);
      if (!data || !data.nextCharge || Date.now() < data.nextCharge) continue;
      const item = getItem(data.itemId);
      const monto = Number(data.weekly || item?.weekly || 0);
      if (monto <= 0) continue;
      const saldo = await obtenerSaldo(userId);
      let member = null;
      for (const g of client.guilds.cache.values()) {
        member = await g.members.fetch(userId).catch(() => null);
        if (member) break;
      }
      const nombrePlan = item?.name || data.itemId;
      if (saldo >= monto) {
        const nuevoSaldo = await restarSaldo(userId, monto, { tipo: 'EGRESO', motivo: `Tienda: renovación ${nombrePlan}` });
        data.nextCharge = Date.now() + WEEK_MS;
        await setInDb(SEGURO_KEY(userId), data);
        cobrados++;
        await enviarDmSeguro(client, userId, {
          title: `${E.tilde || '✅'} Seguro renovado`,
          description:
            `${E.flecha || '›'} Se debitó **${formatMoney(monto)}** por la renovación de **${nombrePlan}**.\n\n` +
            `${E.money || '💰'} **Saldo actual:** ${formatMoney(nuevoSaldo)}\n` +
            `${E.flecha || '›'} **Próximo cobro:** <t:${Math.floor(data.nextCharge / 1000)}:f> (<t:${Math.floor(data.nextCharge / 1000)}:R>)\n\n` +
            `_Si no hay saldo en el próximo cobro, el seguro se cancela y se quita el rol._`,
          color: 0x8ae6fa
        });
      } else {
        if (member && data.roleId) {
          try { await member.roles.remove(data.roleId, 'Seguro cancelado'); } catch (_) {}
        }
        await setInDb(SEGURO_KEY(userId), null);
        await quitarDelIndiceSeguros(userId);
        try { await quitarDelInventario(userId, data.itemId, 999); } catch (_) {}
        cancelados++;
        await enviarDmSeguro(client, userId, {
          title: `${E.lock || '🔒'} Seguro cancelado`,
          description:
            `${E.flecha || '›'} No había saldo suficiente para renovar **${nombrePlan}**.\n\n` +
            `${E.money || '💰'} **Monto requerido:** ${formatMoney(monto)}\n` +
            `${E.money || '💰'} **Tu saldo:** ${formatMoney(saldo)}\n\n` +
            `El seguro fue **cancelado** y se quitó el rol asociado.\n` +
            `Podés volver a comprarlo en \`/tienda abrir\` → Permisos y Seguros.`,
          color: 0xff5555
        });
      }
    } catch (err) {
      logger.error(`[tienda] cobro seguro ${userId}:`, err.message);
    }
  }
  if (cobrados || cancelados) logger.info(`[tienda] Seguros: ${cobrados} renovados, ${cancelados} cancelados.`);
  return { cobrados, cancelados };
}

export function textoInventario(inv) {
  const entries = Object.entries(inv || {}).filter(([, q]) => Number(q) > 0);
  if (!entries.length) return '_Inventario vacío._';
  const porCat = { permisos: [], regalos: [], comida: [], fuma: [], casas: [], negocios: [], otros: [] };
  for (const [id, qty] of entries) {
    const item = TIENDA_ITEMS[id];
    const line = (item?.type === 'role' || item?.type === 'role_weekly' || item?.type === 'house')
      ? `• **${item?.name || id}**`
      : `• **${item?.name || id}** ×${qty}`;
    if (!item) porCat.otros.push(line);
    else if (item.category === 'permisos') porCat.permisos.push(line);
    else if (item.category === 'regalos') porCat.regalos.push(line);
    else if (item.category === 'comida') porCat.comida.push(line);
    else if (item.category === 'fuma') porCat.fuma.push(line);
    else if (item.category === 'casas') porCat.casas.push(line);
    else if (item.category === 'negocios') porCat.negocios.push(line);
    else porCat.otros.push(line);
  }
  const parts = [];
  if (porCat.permisos.length) parts.push(`**Permisos y Seguros**\n${porCat.permisos.join('\n')}`);
  if (porCat.regalos.length) parts.push(`**Regalos**\n${porCat.regalos.join('\n')}`);
  if (porCat.comida.length) parts.push(`**Comida**\n${porCat.comida.join('\n')}`);
  if (porCat.fuma.length) parts.push(`**Fuma y Bebe**\n${porCat.fuma.join('\n')}`);
  if (porCat.casas.length) parts.push(`**Casas**\n${porCat.casas.join('\n')}`);
  if (porCat.negocios.length) parts.push(`**Negocios**\n${porCat.negocios.join('\n')}`);
  if (porCat.otros.length) parts.push(`**Otros**\n${porCat.otros.join('\n')}`);
  return parts.join('\n\n');
}

export async function armarInventarioCompleto(userId, member = null) {
  const inv = { ...(await obtenerInventario(userId)) };
  const seguro = await obtenerSeguro(userId);
  if (member?.roles?.cache) {
    for (const item of Object.values(TIENDA_ITEMS)) {
      if ((item.type !== 'role' && item.type !== 'role_weekly' && item.type !== 'house') || !item.roleId) continue;
      if (member.roles.cache.has(String(item.roleId))) {
        inv[item.id] = Math.max(Number(inv[item.id]) || 0, 1);
      } else if ((item.type === 'role' || item.type === 'house') && inv[item.id]) {
        delete inv[item.id];
      }
    }
  }
  if (seguro?.itemId) inv[seguro.itemId] = 1;
  let cuerpo = textoInventario(inv);
  if (seguro?.itemId) {
    const it = getItem(seguro.itemId);
    const cobro = seguro.nextCharge
      ? ` — próximo cobro <t:${Math.floor(seguro.nextCharge / 1000)}:R> (${formatMoney(seguro.weekly)})`
      : '';
    cuerpo += `\n\n**Detalle del seguro**\n• **${it?.name || seguro.itemId}**${cobro}`;
  }
  return { texto: cuerpo, inv, seguro };
}
