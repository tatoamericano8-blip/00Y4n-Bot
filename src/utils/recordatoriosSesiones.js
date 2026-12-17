import { EmbedBuilder } from 'discord.js';
import Staff from '../../models/Staff.js';
import Sesion from '../../models/Session.js';
import { logger } from './logger.js';

const ROL_DESTINATARIO_NO_SESSION = '1512120103771050005';

/**
 * Envía un recordatorio privado cada 4 horas al Staff que tenga el rol
 * destinatario, siempre que no haya una sesión en curso.
 */
export async function enviarRecordatorioNoSession(client) {
  let enviados = 0;
  let sinRol = 0;
  let fallidos = 0;

  for (const [guildId, guild] of client.guilds.cache) {
    try {
      const sesionActiva = await Sesion.exists({
        guildId,
        estado: { $in: ['esperando_reacciones', 'activa'] }
      });
      if (sesionActiva) {
        logger.info(`[No Session] Se omite ${guild.name}: hay una sesión activa o esperando reacciones.`);
        continue;
      }

      const rol = guild.roles.cache.get(ROL_DESTINATARIO_NO_SESSION);
      if (!rol) {
        logger.warn(`[No Session] No se encontró el rol ${ROL_DESTINATARIO_NO_SESSION} en ${guild.name} (${guildId}).`);
        continue;
      }

      const staffList = await Staff.find({
        guildId,
        estado: 'ACTIVO',
        'loa.activo': { $ne: true }
      }).select('userId rango');

      for (const staff of staffList) {
        try {
          const member = await guild.members.fetch(staff.userId).catch(() => null);
          if (!member || !member.roles.cache.has(ROL_DESTINATARIO_NO_SESSION)) {
            sinRol++;
            continue;
          }

          const embed = new EmbedBuilder()
            .setColor('#ed4245')
            .setTitle('⚠️ No Session')
            .setDescription(
              `Actualmente no hay ninguna sesión en curso en **${guild.name}**.\\n\\n` +
              'Si estás disponible, considerá hostear una sesión o incentivar a tus compañeros a hacerlo. La actividad y continuidad de la comunidad también dependen del compromiso del Staff.\\n\\n' +
              'Recordá mantenerte activo y cumplir con tus responsabilidades.'
            )
            .setFooter({ text: 'Southwest Florida Comunidad 00Y4n · Recordatorio automático' })
            .setTimestamp();

          await member.send({ embeds: [embed] });
          enviados++;
        } catch (error) {
          fallidos++;
          logger.warn(`[No Session] No se pudo enviar MD a ${staff.userId} en ${guild.name}: ${error?.message || error}`);
        }
      }
    } catch (error) {
      logger.error(`Error enviando No Session para guild ${guildId}: ${error.message}`);
    }
  }

  logger.info(`Recordatorio No Session finalizado: ${enviados} DMs enviados, ${sinRol} omitidos por no tener el rol destinatario, ${fallidos} fallidos.`);
  return enviados;
}
