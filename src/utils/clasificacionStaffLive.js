import { EmbedBuilder } from 'discord.js';
import Staff from '../../models/Staff.js';
import { getFromDb, setInDb, deleteFromDb } from './database.js';
import { obtenerRangoDeUsuario } from './rangoStaff.js';
import { sesionesSemana, horasActividad, textoHoras, textoRequisito } from './metasCuota.js';
import { calcularScore, evaluarCumplimiento } from './scoreCuota.js';

const KEY = (guildId) => `staff:clasificacion:live:${guildId}`;
const TOP_MAX = 25;
const pendingTimers = new Map();
const ROL_STAFF = '1512120103771050005';

export async function guardarMensajeClasificacion(guildId, channelId, messageId) {
  await setInDb(KEY(guildId), {
    channelId: String(channelId),
    messageId: String(messageId),
    updatedAt: new Date().toISOString()
  });
}

export async function obtenerMensajeClasificacion(guildId) {
  const data = await getFromDb(KEY(guildId), null);
  if (!data || !data.channelId || !data.messageId) return null;
  return data;
}

export async function limpiarMensajeClasificacion(guildId) {
  await deleteFromDb(KEY(guildId));
}

export async function construirRankingSemanal(guild) {
  const guildId = guild.id;

  const listaStaff = await Staff.find({
    guildId,
    estado: { $nin: ['DESPEDIDO', 'RENUNCIADO'] }
  }).lean();

  if (!listaStaff.length) {
    return {
      filas: [],
      embed: new EmbedBuilder()
        .setColor('#74d4fc')
        .setTitle('Clasificación semanal de Staff')
        .setDescription('No hay miembros del Staff registrados en este servidor.')
        .setTimestamp()
    };
  }

  try {
    if (!guild.members.cache.size) {
      await guild.members.fetch().catch(() => null);
    }
  } catch (_) {}

  const listaActiva = [];
  for (const staff of listaStaff) {
    const member =
      guild.members.cache.get(staff.userId) ||
      (await guild.members.fetch(staff.userId).catch(() => null));
    if (!member) continue;
    if (!member.roles.cache.has(ROL_STAFF)) continue;
    listaActiva.push(staff);
  }

  if (!listaActiva.length) {
    return {
      filas: [],
      embed: new EmbedBuilder()
        .setColor('#74d4fc')
        .setTitle('Clasificación semanal de Staff')
        .setDescription('No hay staff activos en el servidor para mostrar en la clasificación.')
        .setTimestamp()
    };
  }

  const enriquecidos = await Promise.all(
    listaActiva.map(async (staff) => {
      const { rango, member } = await obtenerRangoDeUsuario(
        guild,
        staff.userId,
        staff.rango || 'Sin rango'
      );
      const cuotas = staff.cuotas || {};
      const horas = horasActividad(cuotas);
      const ses = sesionesSemana(cuotas);
      const roleIds = member?.roles?.cache ? [...member.roles.cache.keys()] : [];
      const evalC = evaluarCumplimiento(staff, rango, roleIds);
      const score = calcularScore(cuotas, rango);
      const enLoa = staff.estado === 'LOA' || staff.loa?.activo === true;
      const racha = Number(staff.rachaActual) || Number(staff.racha) || 0;

      let estado = 'Pendiente';
      if (evalC.cumplio === true) estado = 'Aprobado';
      else if (evalC.enLoa) estado = 'Exento (LOA)';
      else if (evalC.cuota?.entrenamiento) estado = 'Entrenamiento';
      else if (evalC.cumplio === null) estado = 'Exento';

      return {
        userId: staff.userId,
        rango,
        horas,
        ses,
        score,
        estado,
        requisito: textoRequisito(evalC.cuota),
        enLoa,
        racha,
        aprobado: evalC.cumplio === true
      };
    })
  );

  enriquecidos.sort((a, b) => {
    if (a.aprobado !== b.aprobado) return a.aprobado ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return b.horas.host - a.horas.host;
  });

  const top = enriquecidos.slice(0, TOP_MAX);
  const lineas = top.map((s, i) => {
    const loa = s.enLoa ? ' · LOA' : '';
    const rachaTxt = s.racha > 0 ? ` · Racha ${s.racha}` : '';
    const ajuste = s.horas.ajuste ? ` · Ajuste **${textoHoras(s.horas.ajuste)}**` : '';
    return (
      `**${i + 1}.** <@${s.userId}>\n` +
      `**${s.estado}** · Host **${textoHoras(s.horas.host)}** · Co-host **${textoHoras(s.horas.cohost)}** · Sup **${textoHoras(s.horas.supervision)}**${ajuste}\n` +
      `${s.rango}${loa}${rachaTxt} · ${s.requisito}`
    );
  });

  const total = enriquecidos.length;
  const pie =
    `\n\n---\nOrden: **aprobados primero**, después por horas. Mostrando **${top.length}** de **${total}** staff activos.\n` +
    `Tickets y tiempo de servicio no aprueban la cuota. Se actualiza al hostear, co-hostear, supervisar o cargar cuota.`;
  let cuerpo = lineas.join('\n\n') || 'Sin actividad registrada esta semana.';
  if (cuerpo.length + pie.length > 3900) {
    cuerpo = cuerpo.slice(0, 3900 - pie.length) + '\n…';
  }
  const banner = new EmbedBuilder()
    .setColor('#8ae6fa')
    .setImage('https://media.discordapp.net/attachments/1505017301089652898/1582480338037383259/Clasificacion_Staff_Navidad_1.png?ex=6b22e729&is=6b2195a9&hm=680b094499a72e34d2f7ebaf3a2c2e55938bd603304fb474f11d27884d66c306&format=webp&quality=lossless');

  const embed = new EmbedBuilder()
    .setColor('#8ae6fa')
    .setTitle('Clasificación semanal de Staff')
    .setDescription(cuerpo + pie)
    .setThumbnail(guild.iconURL({ size: 128 }) || null)
    .setFooter({ text: 'Southwest Florida 00Y4n · Cuotas de la semana en curso' })
    .setTimestamp();

  // banner arriba + ranking
  return { filas: top, embed, embeds: [banner, embed] };
}

export async function refreshClasificacionLive(client, guildId) {
  if (!client || !guildId) return false;
  const ref = await obtenerMensajeClasificacion(guildId);
  if (!ref) return false;

  try {
    const guild = await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) return false;

    const channel = await guild.channels.fetch(ref.channelId).catch(() => null);
    if (!channel || !channel.isTextBased?.()) {
      await limpiarMensajeClasificacion(guildId);
      return false;
    }

    const message = await channel.messages.fetch(ref.messageId).catch(() => null);
    if (!message) {
      await limpiarMensajeClasificacion(guildId);
      return false;
    }

    const { embeds } = await construirRankingSemanal(guild);
    await message.edit({ embeds });
    await setInDb(KEY(guildId), {
      ...ref,
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (e) {
    console.error('[clasificacionLive] refresh:', e?.message || e);
    return false;
  }
}

export function programarRefreshClasificacion(client, guildId, delayMs = 2500) {
  if (!client || !guildId) return;
  if (pendingTimers.has(guildId)) {
    clearTimeout(pendingTimers.get(guildId));
  }
  const t = setTimeout(() => {
    pendingTimers.delete(guildId);
    refreshClasificacionLive(client, guildId).catch(() => null);
  }, delayMs);
  pendingTimers.set(guildId, t);
}
