import { ModalBuilder, ActionRowBuilder, TextInputBuilder, TextInputStyle, MessageFlags } from 'discord.js';
import StaffTrainingApplication from '../../../models/StaffTrainingApplication.js';
import { CUESTIONARIO_TEXTO, PREGUNTAS_V1 } from '../../utils/entrenamientoJunior.js';

export default {
  name: 'junior_train_answer',
  customId: 'junior_train_answer',
  async execute(interaction, client, args = []) {
    const [applicationId, indexRaw] = args;
    const index = Number(indexRaw);
    const app = await StaffTrainingApplication.findById(applicationId);
    if (!app || app.userId !== interaction.user.id || app.status !== 'in_progress') {
      return interaction.reply({ content: 'Este cuestionario no está disponible o no te pertenece.', flags: MessageFlags.Ephemeral });
    }
    if (app.cuestionario === CUESTIONARIO_TEXTO) {
      return interaction.reply({
        content: 'Esta evaluación se responde escribiendo en el MD, sin el botón.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (!Number.isInteger(index) || index !== app.answers.length || !PREGUNTAS_V1[index]) {
      return interaction.reply({ content: 'Esta pregunta ya fue respondida o no corresponde al orden actual.', flags: MessageFlags.Ephemeral });
    }

    const modal = new ModalBuilder()
      .setCustomId(`junior_train_modal:${applicationId}:${index}`)
      .setTitle(`Respuesta ${index + 1}/${PREGUNTAS_V1.length}`.slice(0, 45));
    const input = new TextInputBuilder()
      .setCustomId('answer')
      .setLabel('Escribí tu respuesta')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true)
      .setMinLength(10)
      .setMaxLength(1000)
      .setPlaceholder('Explicá tu criterio y los pasos que seguirías.');
    modal.addComponents(new ActionRowBuilder().addComponents(input));
    return interaction.showModal(modal);
  }
};
