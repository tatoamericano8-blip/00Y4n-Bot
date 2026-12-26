import { EmbedBuilder } from 'discord.js';
import { E } from '../config/emojis.js';
import { logger } from '../utils/logger.js';

/** Rol Server Contribuidor por estado custom "/00Y4n" */
const ROL_CONTRIBUIDOR_ID = '1565748527756484628';
const CANAL_ANUNCIO_ID = '1505615426305130657';
const TEXTO_REQUERIDO = '/00y4n';

function textoEstado(act) {
  return [act?.state, act?.name, act?.details]
    .filter((v) => v && String(v).toLowerCase() !== 'custom status')
    .join(' ')
    .toLowerCase();
}

export function tieneEstadoContribuidor(presence) {
  const actividades = presence?.activities || [];
  return actividades.some((act) => Number(act?.type) === 4 && textoEstado(act).includes(TEXTO_REQUERIDO));
}

async function resolverMiembro(presence) {
  if (presence?.member) return presence.member;
  const guild = presence?.guild;
  const userId = presence?.userId || presence?.user?.id;
  if (!guild || !userId) return null;
  return guild.members.fetch(userId).catch(() => null);
}

async function anunciar(guild, member) {
  let canal = guild.channels.cache.get(CANAL_ANUNCIO_ID);
  if (!canal) canal = await guild.channels.fetch(CANAL_ANUNCIO_ID).catch(() => null);
  if (!canal?.isTextBased?.()) return;

  const embed = new EmbedBuilder()
    .setTitle(`${E.amariposas} ¡Server Supporter! ${E.amariposas}`)
    .setDescription(
      `${E.dot} <@${member.id}>, **gracias por apoyar a Southwest Florida 00Y4n** usando **/00Y4n** en tu estado.\n` +
        `Se te otorgó el rol <@&${ROL_CONTRIBUIDOR_ID}> para mostrar nuestro aprecio por tu dedicación y apoyo a la comunidad.`
    )
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setColor('#74d4fc')
    .setFooter({
      text: `${guild.name}`,
      iconURL: guild.iconURL({ size: 64 }) || undefined
    })
    .setTimestamp();

  await canal.send({ embeds: [embed] });
}

/**
 * Da o saca el rol según el estado. Offline e invisible no sacan el rol:
 * Discord vacía las activities y el texto sigue puesto.
 */
export async function aplicarContribuidor(presence, { anunciarSiNuevo = true } = {}) {
  if (!presence || presence.user?.bot) return;
  const guild = presence.guild;
  if (!guild?.roles?.cache?.has(ROL_CONTRIBUIDOR_ID)) return;

  const member = await resolverMiembro(presence);
  if (!member || member.user?.bot) return;

  const visible = presence.status === 'online' || presence.status === 'idle' || presence.status === 'dnd';
  const cumple = tieneEstadoContribuidor(presence);
  const tieneRol = member.roles.cache.has(ROL_CONTRIBUIDOR_ID);

  if (cumple && !tieneRol) {
    await member.roles.add(ROL_CONTRIBUIDOR_ID, 'Estado personalizado /00Y4n');
    if (anunciarSiNuevo) await anunciar(guild, member);
    return;
  }

  if (!cumple && tieneRol && visible) {
    await member.roles.remove(ROL_CONTRIBUIDOR_ID, 'Sacó /00Y4n del estado');
  }
}

export async function sincronizarContribuidores(client) {
  for (const guild of client.guilds.cache.values()) {
    if (!guild.roles.cache.has(ROL_CONTRIBUIDOR_ID)) {
      await guild.roles.fetch(ROL_CONTRIBUIDOR_ID).catch(() => null);
    }
    if (!guild.roles.cache.has(ROL_CONTRIBUIDOR_ID)) continue;

    try {
      await guild.members.fetch({ withPresences: true });
    } catch (error) {
      logger.warn(`[contribuidor] No se pudieron cargar presencias de ${guild.id}: ${error?.message || error}`);
    }

    let dados = 0;
    let sacados = 0;
    for (const presence of guild.presences.cache.values()) {
      const antes = presence.member?.roles?.cache?.has(ROL_CONTRIBUIDOR_ID);
      try {
        await aplicarContribuidor(presence, { anunciarSiNuevo: false });
      } catch (error) {
        logger.error('[contribuidor] sync:', error);
        continue;
      }
      const member = guild.members.cache.get(presence.userId || presence.user?.id);
      const ahora = member?.roles?.cache?.has(ROL_CONTRIBUIDOR_ID);
      if (!antes && ahora) dados += 1;
      if (antes && !ahora) sacados += 1;
    }
    logger.info(`[contribuidor] ${guild.name}: +${dados} rol, -${sacados} rol`);
  }
}

export default {
  name: 'presenceUpdate',
  once: false,
  async execute(oldPresence, newPresence) {
    try {
      await aplicarContribuidor(newPresence, { anunciarSiNuevo: true });
    } catch (error) {
      console.error('[presenceUpdate] Error en Server Contribuidor:', error);
    }
  }
};
