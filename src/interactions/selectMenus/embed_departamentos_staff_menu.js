import { MessageFlags } from 'discord.js';
import { logger } from '../../utils/logger.js';
import { buildDepartamentosStaffEmbeds } from '../../config/embedPresets/departamentosStaff.js';

export default {
  id: 'embed_departamentos_staff_menu',
  customId: 'embed_departamentos_staff_menu',
  name: 'embed_departamentos_staff_menu',

  async execute(interaction) {
    try {
      const value = interaction.values?.[0];
      const embeds = buildDepartamentosStaffEmbeds(value);
      if (!embeds.length) {
        return interaction.reply({
          content: 'La sección seleccionada no es válida.',
          flags: MessageFlags.Ephemeral
        });
      }

      return interaction.reply({
        embeds,
        flags: MessageFlags.Ephemeral
      });
    } catch (err) {
      logger.error('[embed_departamentos_staff_menu] Error:', err);
      if (!interaction.replied && !interaction.deferred) {
        return interaction.reply({
          content: 'No pude mostrar la información del departamento. Intentá nuevamente.',
          flags: MessageFlags.Ephemeral
        }).catch(() => null);
      }
    }
  }
};
