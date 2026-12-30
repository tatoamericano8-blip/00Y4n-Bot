import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import Revamp from '../../../models/Revamp.js';
import { esEquipoPropietarios } from '../../utils/cooldownSesiones.js';
import { CANALES_REVAMP, aplicarBloqueo, prepararCanales, datosGuardados } from '../../utils/revampCanales.js';
import { E } from '../../config/emojis.js';

function textoFallas(fallos, ausentes) {
  const lineas = [];
  if (ausentes.length) lineas.push(`No encontré: ${ausentes.map((id) => `\`${id}\``).join(', ')}`);
  if (fallos.length) lineas.push(fallos.slice(0, 8).map((f) => `• ${f}`).join('\n'));
  return lineas.length ? `\n${lineas.join('\n').slice(0, 700)}` : '';
}

export default {
  data: new SlashCommandBuilder()
    .setName('revamp-iniciar')
    .setDescription('Oculta los canales del revamp. No elimina ninguno.')
    .setDMPermission(false),

  async execute(interaction) {
    if (!esEquipoPropietarios(interaction.member)) {
      return interaction.reply({
        content: `${E.cruz || '❌'} Solo el **Equipo de Propietarios** puede usar \`/revamp-iniciar\`.`,
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const { preparados, ausentes } = await prepararCanales(interaction.guild);
    if (!preparados.length) {
      return interaction.editReply(
        `${E.cruz || '❌'} No se bloqueó ningún canal. No se eliminó nada.${textoFallas([], ausentes)}`
      );
    }

    try {
      await Revamp.findOneAndUpdate(
        {
          guildId: interaction.guildId,
          $or: [{ activo: { $ne: true } }, { canales: { $size: 0 } }]
        },
        {
          $set: {
            guildId: interaction.guildId,
            activo: true,
            iniciadoPor: interaction.user.id,
            canales: datosGuardados(preparados)
          }
        },
        { upsert: true }
      );
    } catch (error) {
      if (error?.code === 11000) {
        return interaction.editReply(
          `${E.cruz || '❌'} Ya hay un revamp activo. No volví a tocar los permisos.\nUsá \`/revamp-terminar\` para devolver la vista.`
        );
      }
      throw error;
    }

    const { bloqueados, fallos } = await aplicarBloqueo(
      interaction.guild,
      interaction.client.user.id,
      preparados
    );

    if (!bloqueados) {
      await Revamp.updateOne(
        { guildId: interaction.guildId },
        { $set: { activo: false, canales: [] } }
      );
      return interaction.editReply(
        `${E.cruz || '❌'} No se bloqueó ningún canal. No se eliminó nada.${textoFallas(fallos, ausentes)}`
      );
    }

    return interaction.editReply(
      [
        `${E.tilde || '✅'} Se bloqueó **solo la vista** de **${bloqueados}** de ${CANALES_REVAMP.length} canales.`,
        'No se eliminó ninguno.',
        'No se sacó ningún rol y no se cambió ningún otro permiso.',
        'Quien tenga **Administrador** sigue viéndolos: Discord no permite ocultarle un canal.',
        'Para devolver la vista: `/revamp-terminar`.',
        textoFallas(fallos, ausentes)
      ].join('\n')
    );
  }
};
