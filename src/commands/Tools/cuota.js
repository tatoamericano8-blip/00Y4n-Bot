import { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { getPreset } from '../../config/embedPresets/index.js';
import { E } from '../../config/emojis.js';

const ROL_EQUIPO_PROPIETARIOS = '1528877296977711256';

export default {
  data: new SlashCommandBuilder()
    .setName('cuota')
    .setDescription('Publica los requisitos de cuota semanal de cada rango.'),

  async execute(interaction) {
    const member = interaction.member;
    const permitido =
      member?.roles?.cache?.has(ROL_EQUIPO_PROPIETARIOS) ||
      member?.permissions?.has(PermissionFlagsBits.Administrator);
    if (!permitido) {
      return interaction.reply({
        content: E.cruz + ' Solo Equipo de Propietarios puede publicar la cuota.',
        flags: MessageFlags.Ephemeral
      });
    }

    const preset = getPreset('cuota_requisitos');
    if (!preset) {
      return interaction.reply({
        content: E.cruz + ' No encontré el preset de cuota.',
        flags: MessageFlags.Ephemeral
      });
    }

    const payload = await preset.build({ interaction });
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await interaction.channel.send({ embeds: payload.embeds });
    } catch (error) {
      return interaction.editReply({
        content: E.cruz + ` No pude publicar en el canal: ${error?.message || error}`
      });
    }
    return interaction.editReply({ content: E.tilde + ' Publicado.' });
  }
};
