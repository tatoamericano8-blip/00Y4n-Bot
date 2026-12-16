import { MessageFlags } from 'discord.js';
import { setInDb } from '../../utils/database.js';
import { ROL_PERMISO_NAUTICO, vistaPregunta } from '../../commands/Tools/permiso-nautico.js';
import { E } from '../../config/emojis.js';

export default {
  name: 'permiso_nautico',
  async execute(interaction) {
    const [, userId, indexRaw, choiceRaw] = interaction.customId.split(':');
    if (interaction.user.id !== userId) {
      return interaction.reply({ content: 'Esta evaluación no es tuya.', flags: MessageFlags.Ephemeral });
    }
    const data = global.permisosNauticosActivos?.get(userId);
    if (!data) {
      return interaction.reply({ content: 'La evaluación expiró. Volvé a iniciar con `/permiso-nautico examen`.', flags: MessageFlags.Ephemeral });
    }
    if (Number(indexRaw) !== data.i) {
      return interaction.reply({ content: 'Esa pregunta ya fue respondida.', flags: MessageFlags.Ephemeral });
    }
    if (Number(choiceRaw) === data.preguntas[data.i].a) data.correctas++;
    data.i++;
    if (data.i < data.preguntas.length) return interaction.update(vistaPregunta(userId, data));

    global.permisosNauticosActivos.delete(userId);
    const aprobado = data.correctas >= 4;
    if (!aprobado) {
      return interaction.update({
        content: `${E.cruz || '❌'} **Evaluación no aprobada** (${data.correctas}/5). Revisá las normas y volvé a intentarlo cuando estés preparado.`,
        embeds: [], components: []
      });
    }
    try {
      const member = await interaction.guild.members.fetch(userId);
      await member.roles.add(ROL_PERMISO_NAUTICO, 'Aprobó la evaluación para permiso de trailer y barcos');
      await setInDb(`tienda:permiso-nautico:${userId}`, false);
      await interaction.update({
        content: `${E.tilde || '✅'} **¡Evaluación aprobada!** (${data.correctas}/5). Se te asignó el rol de **Permiso para Traileres y Barcos**. ¡Felicitaciones!`,
        embeds: [], components: []
      });
    } catch (error) {
      await interaction.update({
        content: `${E.cruz || '❌'} Aprobaste la evaluación, pero no pude asignar el rol. Abrí un ticket de asistencia para que el staff lo revise.`,
        embeds: [], components: []
      });
    }
    return true;
  }
};
