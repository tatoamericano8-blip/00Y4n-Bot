import { EmbedBuilder } from 'discord.js';
import { COLORES } from '../../utils/colores.js';
import { logger } from '../../utils/logger.js';
import { aplicarVerificacionBloxlink, embedAyudaBloxlink } from '../../utils/verificarBloxlink.js';

function embedListo(guildName, resultado) {
  const perfil = `https://www.roblox.com/users/${resultado.robloxId}/profile`;
  const apodo = resultado.apodo
    ? `Apodo: **${resultado.usuario}**`
    : resultado.apodoError
      ? 'No pude cambiar el apodo. El rol del bot tiene que estar arriba del tuyo.'
      : `El apodo ya era **${resultado.usuario}**.`;

  return new EmbedBuilder()
    .setColor(COLORES.exito)
    .setTitle(resultado.estado === 'ya' ? 'Ya estabas verificado' : 'Verificación lista')
    .setDescription(
      [
        resultado.estado === 'ya'
          ? `Seguís con **Ciudadano** en **${guildName}**. Actualicé los datos con Bloxlink.`
          : `Ya podés usar **${guildName}**.`,
        '',
        `Roblox: [${resultado.usuario}](${perfil})`,
        'Rol: **Ciudadano**',
        apodo
      ].join('\n')
    )
    .setFooter({ text: '00Y4n · Bloxlink' });
}

export default {
  name: 'verificar_bloxlink_swfl',

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    if (!interaction.guild || !interaction.member) {
      return interaction.editReply({ content: 'Este botón solo funciona dentro del servidor.' });
    }

    let resultado;
    try {
      resultado = await aplicarVerificacionBloxlink(interaction.member);
    } catch (error) {
      logger.error('[bloxlink-verify] Error:', error?.message || error);
      return interaction.editReply({
        content: 'No pude verificar ahora. Reintentá en unos segundos. Si sigue, abrí un ticket.'
      });
    }

    if (!resultado.ok) {
      if (resultado.reason === 'not_linked') {
        return interaction.editReply({ embeds: [embedAyudaBloxlink()] });
      }
      if (resultado.reason === 'rate_limited') {
        return interaction.editReply({ content: 'Bloxlink está limitando pedidos. Esperá un minuto y reintentá.' });
      }
      if (resultado.reason === 'missing_api_key') {
        return interaction.editReply({ content: 'La verificación no está configurada. Avisá a Alto Comando.' });
      }
      if (resultado.reason === 'sin_rol') {
        return interaction.editReply({ content: 'El rol Ciudadano no está en el servidor. Avisá a Alto Comando.' });
      }
      if (resultado.reason === 'sin_permiso' || resultado.reason === 'jerarquia') {
        return interaction.editReply({
          content: 'No puedo dar el rol Ciudadano. El rol del bot tiene que estar arriba de Ciudadano y de No Verificado.'
        });
      }
      if (resultado.reason === 'guild_mismatch' || resultado.reason === 'invalid_key') {
        return interaction.editReply({
          content: 'La key de Bloxlink del bot no es de **este** servidor. En Render, `BLOXLINK_API_KEY` tiene que ser la Server API Key generada dentro de Southwest Florida 00Y4n, no una key global ni de otro servidor.'
        });
      }
      const detalle = resultado.detail ? `\nBloxlink: ${String(resultado.detail).slice(0, 180)}` : '';
      return interaction.editReply({
        content: `No pude consultar Bloxlink ahora. Reintentá en unos segundos. Si sigue, abrí un ticket.${detalle}`
      });
    }

    return interaction.editReply({ embeds: [embedListo(interaction.guild.name, resultado)] });
  }
};
