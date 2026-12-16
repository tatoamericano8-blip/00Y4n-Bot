import { EmbedBuilder } from 'discord.js';
import Staff from '../../models/Staff.js';
import Sesion from '../../models/Session.js';
import { logger } from './logger.js';

/**
 * Envía un recordatorio privado al Staff cuando no hay ninguna sesión en curso.
 * Se considera en curso una sesión esperando reacciones o ya liberada.
 */
export async function enviarRecordatorioNoSession(client) {
  let enviados = 0;

  for (const [guildId, guild] of client.guilds.cache) {
    try {
      const sesionActiva = await Sesion.exists({
        guildId,
        estado: { $in: ['esperando_reacciones', 'activa'] }
      });
      if (sesionActiva) continue;

      const staffList = await Staff.find({
        guildId,
        estado: 'ACTIVO',
        'loa.activo': { $ne: true }
      }).select('userId rango');

      for (const staff of staffList) {
        try {
          const user = await client.users.fetch(staff.userId);
          const embed = new EmbedBuilder()
            .setColor('#ed4245')
            .setTitle('⚠️ No Session')
            .setDescription(
              `Actualmente no hay ninguna sesión en curso en **${guild.name}**.\n\n` +
              'Si estás disponible, considerá hostear una sesión o incentivar a tus compañeros a hacerlo. La actividad y continuidad de la comunidad también dependen del compromiso del Staff.\n\n' +
              'Recordá mantenerte activo y cumplir con tus responsabilidades.'
            )
            .setFooter({ text: 'Southwest Florida Comunidad 00Y4n · Recordatorio automático' })
            .setTimestamp();

          await user.send({ embeds: [embed] });
          enviados++;
        } catch {
          // DMs cerrados o usuario inaccesible: continuar con el resto del Staff.
        }
      }
    } catch (error) {
      logger.error(`Error enviando No Session para guild ${guildId}: ${error.message}`);
    }
  }

  logger.info(`Recordatorio No Session: ${enviados} DMs enviados`);
  return enviados;
}
