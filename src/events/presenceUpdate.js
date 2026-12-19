import { EmbedBuilder } from 'discord.js';
import { E } from '../config/emojis.js';

/** Rol Server Contribuidor por estado custom "/00Y4n" */
const ROL_CONTRIBUIDOR_ID = '1565748527756484628';
const CANAL_ANUNCIO_ID = '1505615426305130657';
const TEXTO_REQUERIDO = '/00Y4n';

export default {
  name: 'presenceUpdate',
  once: false,
  async execute(oldPresence, newPresence) {
    if (newPresence.user?.bot) return;

    const member = newPresence.member;
    if (!member) return;

    const actividades = newPresence.activities || [];
    // Custom Status = ActivityType.Custom (4)
    const tieneEstadoRequerido = actividades.some(
      (act) => act.type === 4 && act.state && String(act.state).includes(TEXTO_REQUERIDO)
    );

    const tieneRol = member.roles.cache.has(ROL_CONTRIBUIDOR_ID);

    if (tieneEstadoRequerido && !tieneRol) {
      try {
        await member.roles.add(ROL_CONTRIBUIDOR_ID);

        const guild = newPresence.guild;
        const canal = guild?.channels?.cache?.get(CANAL_ANUNCIO_ID);
        if (canal) {
          const embed = new EmbedBuilder()
            .setTitle(`${E.amariposas} ¡Server Supporter! ${E.amariposas}`)
            .setDescription(
              `${E.dot} <@${member.id}>, **gracias por apoyar a Southwest Florida 00Y4n** usando **${TEXTO_REQUERIDO}** en tu estado.\n` +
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
      } catch (error) {
        console.error('[presenceUpdate] Error al dar rol Server Contribuidor:', error);
      }
      return;
    }

    if (!tieneEstadoRequerido && tieneRol) {
      try {
        await member.roles.remove(ROL_CONTRIBUIDOR_ID);
      } catch (error) {
        console.error('[presenceUpdate] Error al quitar rol Server Contribuidor:', error);
      }
    }
  }
};
