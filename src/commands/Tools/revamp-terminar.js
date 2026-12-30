import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import Revamp from '../../../models/Revamp.js';
import { esEquipoPropietarios } from '../../utils/cooldownSesiones.js';
import { restaurarCanales } from '../../utils/revampCanales.js';
import { E } from '../../config/emojis.js';

export default {
  data: new SlashCommandBuilder()
    .setName('revamp-terminar')
    .setDescription('Devuelve la vista de los canales del revamp.')
    .setDMPermission(false),

  async execute(interaction) {
    if (!esEquipoPropietarios(interaction.member)) {
      return interaction.reply({
        content: `${E.cruz || '❌'} Solo el **Equipo de Propietarios** puede usar \`/revamp-terminar\`.`,
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const doc = await Revamp.findOne({ guildId: interaction.guildId, activo: true });
    if (!doc?.canales?.length) {
      if (doc) {
        doc.activo = false;
        await doc.save();
      }
      return interaction.editReply(
        `${E.cruz || '❌'} No hay un revamp activo. La vista de esos canales no se tocó.`
      );
    }

    const { devueltos, fallos } = await restaurarCanales(interaction.guild, doc.canales);
    const canalesQueSiguen = fallos.filter((f) => !f.includes('ya no está'));

    if (!canalesQueSiguen.length) {
      doc.activo = false;
      doc.canales = [];
      await doc.save();
    }

    const detalle = fallos.length ? `\n${fallos.slice(0, 8).map((f) => `• ${f}`).join('\n').slice(0, 700)}` : '';
    if (canalesQueSiguen.length) {
      return interaction.editReply(
        `${E.cruz || '❌'} Se devolvió la vista de **${devueltos}** canales. **${canalesQueSiguen.length}** no se pudieron tocar. El revamp sigue activo: volvé a usar \`/revamp-terminar\`.${detalle}`
      );
    }

    return interaction.editReply(
      `${E.tilde || '✅'} Se devolvió **solo la vista** de **${devueltos}** canales. Los roles y el resto de permisos quedaron como estaban.${detalle}`
    );
  }
};
