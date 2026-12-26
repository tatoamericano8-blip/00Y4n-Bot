import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { forzarRevision } from '../../events/presenceUpdate.js';

export default {
  data: new SlashCommandBuilder()
    .setName('contribuidor')
    .setDescription('Revisa si tu estado tiene /00Y4n y te da el rol de Server Contribuidor.'),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const { mensaje } = await forzarRevision(interaction.member);
      await interaction.editReply({ content: mensaje });
    } catch (error) {
      await interaction.editReply({
        content: 'No pude revisar el estado. Probá de nuevo en un momento.'
      }).catch(() => null);
    }
  }
};
