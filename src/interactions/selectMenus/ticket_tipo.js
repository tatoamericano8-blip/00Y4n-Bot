import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags
} from 'discord.js';
import { logger } from '../../utils/logger.js';
import { estaEnListaNegraTickets } from '../../utils/gestorTicketBlacklist.js';
import { E } from '../../config/emojis.js';
import { FORMULARIOS_TICKET } from '../../config/ticketFormularios.js';

export default {
  name: 'ticket_tipo',

  async execute(interaction, client, args = []) {
    const tipoKey = interaction.values?.[0];
    const form = FORMULARIOS_TICKET[tipoKey];

    if (!form) {
      return interaction.reply({
        content: E.cruz + ' Tipo de ticket inválido.',
        flags: MessageFlags.Ephemeral
      });
    }

    try {
      const bl = await estaEnListaNegraTickets(interaction.guild.id, interaction.member.id);
      if (bl) {
        const hasta = bl.permanente
          ? '**permanente**'
          : bl.expiraEn
            ? `<t:${Math.floor(new Date(bl.expiraEn).getTime() / 1000)}:R>`
            : '—';
        return interaction.reply({
          content:
            `${E.cruz} **No podés abrir tickets.**\n` +
            `Estás en la lista negra de tickets.\n` +
            `**Motivo:** ${bl.motivo}\n` +
            `**Hasta:** ${hasta}`,
          flags: MessageFlags.Ephemeral
        });
      }
    } catch (e) {
      logger.warn(`[ticket_tipo] lista negra: ${e?.message}`);
    }

    const modal = new ModalBuilder()
      .setCustomId(`ticket_form:${tipoKey}`)
      .setTitle(form.tituloModal.slice(0, 45));

    for (const campo of form.campos) {
      const input = new TextInputBuilder()
        .setCustomId(campo.id)
        .setLabel(campo.label.slice(0, 45))
        .setStyle(campo.style === 'short' ? TextInputStyle.Short : TextInputStyle.Paragraph)
        .setRequired(campo.required !== false)
        .setMaxLength(campo.maxLength || (campo.style === 'short' ? 200 : 1024));

      if (campo.placeholder) input.setPlaceholder(campo.placeholder.slice(0, 100));
      if (campo.minLength) input.setMinLength(campo.minLength);

      modal.addComponents(new ActionRowBuilder().addComponents(input));
    }

    return interaction.showModal(modal);
  }
};
