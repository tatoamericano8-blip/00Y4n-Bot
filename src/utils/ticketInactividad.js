import { getTicketData, saveTicketData, db } from './database.js';
import { closeTicket } from '../services/ticket.js';
import { createEmbed } from './embeds.js';
import { logger } from './logger.js';

const RECORDATORIO_MS = 12 * 60 * 60 * 1000;
const CIERRE_MS = 24 * 60 * 60 * 1000;

/**
 * Reinicia el plazo de inactividad ante cualquier mensaje humano dentro de un ticket abierto.
 * Los mensajes del bot no cuentan como actividad.
 */
export async function registrarActividadTicket(message) {
  if (!message?.guild || !message.channel || message.author?.bot) return false;

  try {
    const ticketData = await getTicketData(message.guild.id, message.channel.id);
    if (!ticketData || ticketData.status !== 'open') return false;

    ticketData.lastActivityAt = new Date(message.createdTimestamp || Date.now()).toISOString();
    ticketData.inactivityReminderFor = null;
    await saveTicketData(message.guild.id, message.channel.id, ticketData);
    return true;
  } catch (error) {
    logger.error('Error actualizando actividad del ticket:', {
      guildId: message.guild.id,
      channelId: message.channel.id,
      error: error.message
    });
    return false;
  }
}

/**
 * Revisa tickets abiertos en todos los servidores cada pocos minutos.
 * El plazo se calcula desde el último mensaje humano, no desde mensajes automáticos del bot.
 */
export async function revisarTicketsInactivos(client) {
  if (!db.initialized) await db.initialize();

  let recordatorios = 0;
  let cerrados = 0;

  for (const guild of client.guilds.cache.values()) {
    try {
      const prefix = `guild:${guild.id}:ticket:`;
      const keys = await db.list(prefix);

      for (const key of keys) {
        const channelId = key.slice(prefix.length);
        if (!/^\d{15,25}$/.test(channelId)) continue;

        try {
          const ticketData = await getTicketData(guild.id, channelId);
          if (!ticketData || ticketData.status !== 'open') continue;

          const ultimaActividad = Date.parse(ticketData.lastActivityAt || ticketData.createdAt || 0);
          if (!Number.isFinite(ultimaActividad) || ultimaActividad <= 0) continue;

          const inactividad = Date.now() - ultimaActividad;
          const channel = guild.channels.cache.get(channelId)
            || await guild.channels.fetch(channelId).catch(() => null);

          if (!channel || !channel.isTextBased() || !channel.messages) continue;

          if (inactividad >= CIERRE_MS) {
            const resultado = await closeTicket(
              channel,
              client.user,
              'Cierre automático: el ticket permaneció 24 horas sin recibir mensajes.'
            );
            if (resultado?.success) cerrados++;
            continue;
          }

          if (inactividad >= RECORDATORIO_MS && ticketData.inactivityReminderFor !== ticketData.lastActivityAt) {
            const embed = createEmbed({
              title: '⏳ Recordatorio de inactividad',
              description:
                'Este ticket lleva **12 horas sin recibir mensajes**.\n\n' +
                'Si no se recibe ningún mensaje antes de que se cumplan **24 horas de inactividad**, ' +
                'el ticket se **cerrará automáticamente**. Si todavía necesitás asistencia, respondé en este canal para reiniciar el plazo.',
              color: '#f1c40f',
              footer: { text: '00Y4n · Sistema de soporte' }
            });

            await channel.send({ embeds: [embed] });
            ticketData.inactivityReminderFor = ticketData.lastActivityAt;
            await saveTicketData(guild.id, channelId, ticketData);
            recordatorios++;
          }
        } catch (error) {
          logger.error('Error revisando inactividad de ticket:', {
            guildId: guild.id,
            channelId,
            error: error.message
          });
        }
      }
    } catch (error) {
      logger.error('Error buscando tickets para revisar inactividad:', {
        guildId: guild.id,
        error: error.message
      });
    }
  }

  if (recordatorios || cerrados) {
    logger.info(`[TICKETS] Inactividad: ${recordatorios} recordatorio(s), ${cerrados} cierre(s) automático(s).`);
  }

  return { recordatorios, cerrados };
}
