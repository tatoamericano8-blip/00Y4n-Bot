import { EmbedBuilder } from 'discord.js';
import { E } from '../config/emojis.js';
import { logger } from '../utils/logger.js';

/** Rol Server Contribuidor por estado custom "/00Y4n" */
const ROL_CONTRIBUIDOR_ID = '1565748527756484628';
const CANAL_ANUNCIO_ID = '1505615426305130657';
const TEXTO_REQUERIDO = '/00y4n';

const enCurso = new Set();
const pedido = new Map();
let rawListo = false;

function normalizar(valor) {
  return String(valor)
    .normalize('NFKC')
    .replace(/[\u2215\u2044\uFF0F]/g, '/')
    .toLowerCase();
}

function actividadesTienen(activities) {
  if (!activities) return false;
  let blob = '';
  try {
    blob = normalizar(JSON.stringify(activities));
  } catch {
    blob = '';
  }
  return blob.includes(TEXTO_REQUERIDO);
}

function textoEstado(act) {
  return normalizar(
    [act?.state, act?.name, act?.details, act?.emoji?.name].filter(Boolean).join(' ')
  );
}

export function tieneEstadoContribuidor(presence) {
  if (actividadesTienen(presence?.activities)) return true;
  const actividades = presence?.activities || [];
  const lista = Array.isArray(actividades) ? actividades : [...(actividades.values?.() || [])];
  return lista.some((act) => textoEstado(act).includes(TEXTO_REQUERIDO));
}

async function resolverMiembro(presence) {
  if (presence?.member) return presence.member;
  const guild = presence?.guild;
  const userId = presence?.userId || presence?.user?.id;
  if (!guild || !userId) return null;
  return guild.members.fetch(userId).catch(() => null);
}

async function canalComandos(guild) {
  let canal = guild.channels.cache.get(CANAL_ANUNCIO_ID);
  if (!canal) canal = await guild.channels.fetch(CANAL_ANUNCIO_ID).catch(() => null);
  return canal?.isTextBased?.() ? canal : null;
}

async function anunciar(guild, member) {
  const canal = await canalComandos(guild);
  if (!canal) {
    logger.error('[contribuidor] No encontré #comandos para anunciar.');
    return;
  }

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

async function avisarJerarquia(guild, member) {
  if (guild._avisoJerarquiaContribuidor) return;
  guild._avisoJerarquiaContribuidor = true;
  const canal = await canalComandos(guild);
  if (!canal) return;
  await canal.send({
    content:
      `<@${member.id}> tiene **/00Y4n** en el estado, pero no pude dar el rol <@&${ROL_CONTRIBUIDOR_ID}>. ` +
      `El rol del bot tiene que estar **por encima** de **Server Contribuidor** y poder gestionar roles.`
  }).catch(() => null);
}

async function guildTieneRol(guild) {
  if (!guild) return false;
  if (!guild.roles.cache.has(ROL_CONTRIBUIDOR_ID)) {
    await guild.roles.fetch(ROL_CONTRIBUIDOR_ID).catch(() => null);
  }
  return guild.roles.cache.has(ROL_CONTRIBUIDOR_ID);
}

async function otorgar(guild, userId, { anunciarSiNuevo = true } = {}) {
  if (!guild || !userId || enCurso.has(userId)) return;
  if (!(await guildTieneRol(guild))) return;
  enCurso.add(userId);
  try {
    const member = await guild.members.fetch(userId).catch(() => null);
    if (!member || member.user?.bot) return;
    if (member.roles.cache.has(ROL_CONTRIBUIDOR_ID)) return;
    try {
      await member.roles.add(ROL_CONTRIBUIDOR_ID, 'Estado personalizado /00Y4n');
    } catch (error) {
      logger.error(`[contribuidor] No pude dar el rol a ${member.id}: ${error?.message || error}`);
      if (error?.code === 50013) await avisarJerarquia(guild, member);
      return;
    }
    if (anunciarSiNuevo) {
      try {
        await anunciar(guild, member);
      } catch (error) {
        logger.error(`[contribuidor] Rol dado pero no se anunció en #comandos: ${error?.message || error}`);
      }
    }
  } finally {
    enCurso.delete(userId);
  }
}

async function quitar(guild, userId) {
  if (!guild || !userId || enCurso.has(userId)) return;
  if (!(await guildTieneRol(guild))) return;
  const member = guild.members.cache.get(userId) || (await guild.members.fetch(userId).catch(() => null));
  if (!member?.roles?.cache?.has(ROL_CONTRIBUIDOR_ID)) return;
  await member.roles.remove(ROL_CONTRIBUIDOR_ID, 'Sacó /00Y4n del estado').catch((error) => {
    logger.error(`[contribuidor] No pude sacar el rol a ${member.id}: ${error?.message || error}`);
  });
}

export function asegurarRaw(client) {
  if (rawListo || !client) return;
  rawListo = true;
  client.on('raw', (packet) => {
    manejarRaw(client, packet).catch((error) => {
      logger.error('[contribuidor] raw:', error);
    });
  });
}

async function manejarRaw(client, packet) {
  if (packet?.t === 'PRESENCE_UPDATE') {
    const data = packet.d || {};
    const guild = client.guilds.cache.get(data.guild_id);
    if (!guild || data.user?.bot) return;
    if (actividadesTienen(data.activities)) {
      await otorgar(guild, data.user?.id, { anunciarSiNuevo: true });
      return;
    }
    const visible = data.status === 'online' || data.status === 'idle' || data.status === 'dnd';
    if (visible) await quitar(guild, data.user?.id);
    return;
  }

  if (packet?.t === 'GUILD_MEMBERS_CHUNK') {
    const data = packet.d || {};
    const guild = client.guilds.cache.get(data.guild_id);
    if (!guild) return;
    for (const presence of data.presences || []) {
      if (!actividadesTienen(presence.activities)) continue;
      await otorgar(guild, presence.user?.id, { anunciarSiNuevo: true });
    }
  }
}

/**
 * Da o saca el rol según el estado. Offline e invisible no sacan el rol:
 * Discord vacía las activities y el texto sigue puesto.
 */
export async function aplicarContribuidor(presence, { anunciarSiNuevo = true, puedeQuitar = true } = {}) {
  if (!presence || presence.user?.bot) return;
  const guild = presence.guild;
  const userId = presence.userId || presence.user?.id;
  if (!guild || !userId) return;
  if (tieneEstadoContribuidor(presence)) {
    await otorgar(guild, userId, { anunciarSiNuevo });
    return;
  }
  const visible = presence.status === 'online' || presence.status === 'idle' || presence.status === 'dnd';
  if (puedeQuitar && visible) await quitar(guild, userId);
}

export function pedirRevision(member) {
  if (!member || member.user?.bot || !member.guild) return;
  const ahora = Date.now();
  if (ahora - (pedido.get(member.id) || 0) < 15000) return;
  pedido.set(member.id, ahora);
  asegurarRaw(member.client);
  member.guild.members
    .fetch({ user: member.id, withPresences: true })
    .then(() => {
      const presence = member.guild.presences.cache.get(member.id) || member.presence;
      if (!presence) return null;
      return aplicarContribuidor(presence, { anunciarSiNuevo: true, puedeQuitar: false });
    })
    .catch((error) => {
      logger.error(`[contribuidor] revisión ${member.id}: ${error?.message || error}`);
    });
}

function describirPresencia(presence) {
  const actividades = presence?.activities || [];
  const lista = Array.isArray(actividades) ? actividades : [...(actividades.values?.() || [])];
  if (!lista.length) {
    return presence ? `estado ${presence.status || 'desconocido'}, sin texto` : 'sin presencia';
  }
  return lista
    .slice(0, 4)
    .map((act) => `${act?.type}: ${act?.state || act?.name || '—'}`)
    .join(' | ')
    .slice(0, 300);
}

export async function forzarRevision(member) {
  if (!member?.guild) return { mensaje: 'Esto solo funciona en el servidor.' };
  asegurarRaw(member.client);
  await member.guild.members.fetch({ user: member.id, withPresences: true }).catch(() => null);
  const presence = member.guild.presences.cache.get(member.id) || member.presence;
  if (!(await guildTieneRol(member.guild))) {
    return { mensaje: 'En este servidor no está el rol de Server Contribuidor.' };
  }
  if (presence && tieneEstadoContribuidor(presence)) {
    const antes = member.roles.cache.has(ROL_CONTRIBUIDOR_ID);
    await otorgar(member.guild, member.id, { anunciarSiNuevo: true });
    const fresco = await member.guild.members.fetch(member.id).catch(() => member);
    if (fresco.roles.cache.has(ROL_CONTRIBUIDOR_ID)) {
      return {
        mensaje: antes
          ? 'Ya tenías el rol de Server Contribuidor.'
          : `Listo. Te di el rol y lo anuncié en <#${CANAL_ANUNCIO_ID}>.`
      };
    }
    return {
      mensaje: 'Vi /00Y4n, pero no pude dar el rol. El rol del bot tiene que estar por encima de Server Contribuidor.'
    };
  }
  return {
    mensaje:
      `No me llega **/00Y4n**.\n` +
      `Discord me mandó: ${describirPresencia(presence)}.\n` +
      `Si ya lo pusiste, tiene que estar visible para todos, no solo para amigos. Sacalo, guardalo de nuevo y probá otra vez.`
  };
}

async function avisarResultado(guild, { presencias, conEstado }) {
  if (conEstado > 0) return;
  const canal = await canalComandos(guild);
  if (!canal) return;
  const texto = presencias === 0
    ? 'No me llegó el estado de nadie. En el portal de Discord el bot tiene que tener activado el **Presence Intent**. Sin eso no puedo ver **/00Y4n**.'
    : `Revisé ${presencias} conectados. Discord no me mandó **/00Y4n** en ningún estado, así que no di el rol ni avisé. Si ya lo tenés puesto, dejalo visible para todos, sacalo y volvé a guardarlo.`;
  await canal.send({ content: texto }).catch((error) => {
    logger.error(`[contribuidor] No pude avisar en #comandos: ${error?.message || error}`);
  });
}

export async function sincronizarContribuidores(client) {
  asegurarRaw(client);
  for (const guild of client.guilds.cache.values()) {
    if (!(await guildTieneRol(guild))) continue;
    try {
      await guild.members.fetch({ withPresences: true });
    } catch (error) {
      logger.warn(`[contribuidor] No se pudieron cargar presencias de ${guild.id}: ${error?.message || error}`);
    }
    let conEstado = 0;
    for (const presence of guild.presences.cache.values()) {
      if (!tieneEstadoContribuidor(presence)) continue;
      conEstado += 1;
      try {
        await aplicarContribuidor(presence, { anunciarSiNuevo: true, puedeQuitar: false });
      } catch (error) {
        logger.error('[contribuidor] sync:', error);
      }
    }
    await avisarResultado(guild, {
      presencias: guild.presences.cache.size,
      conEstado
    });
  }
}

export default {
  name: 'presenceUpdate',
  once: false,
  async execute(oldPresence, newPresence, client) {
    try {
      asegurarRaw(client || newPresence?.client);
      await aplicarContribuidor(newPresence, { anunciarSiNuevo: true });
    } catch (error) {
      console.error('[presenceUpdate] Error en Server Contribuidor:', error);
    }
  }
};
