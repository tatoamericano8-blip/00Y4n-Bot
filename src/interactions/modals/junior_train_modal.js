import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import StaffTrainingApplication from '../../../models/StaffTrainingApplication.js';
import {
  CUESTIONARIO_TEXTO,
  PREGUNTAS_V1,
  publicarEvaluacion
} from '../../utils/entrenamientoJunior.js';

export default {
  name: 'junior_train_modal',
  async execute(interaction, client, args = []) {
    const [applicationId, indexRaw] = args;
    const index = Number(indexRaw);
    const app = await StaffTrainingApplication.findById(applicationId);
    if (!app || app.userId !== interaction.user.id || app.status !== 'in_progress') {
      return interaction.reply({ content: 'Este cuestionario ya no está disponible.', flags: MessageFlags.Ephemeral });
    }
    if (app.cuestionario === CUESTIONARIO_TEXTO) {
      return interaction.reply({
        content: 'Esta evaluación se responde escribiendo en el MD, sin la ventana.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (!Number.isInteger(index) || index !== app.answers.length || !PREGUNTAS_V1[index]) {
      return interaction.reply({ content: 'La respuesta no coincide con el orden del cuestionario.', flags: MessageFlags.Ephemeral });
    }

    const answer = interaction.fields.getTextInputValue('answer').trim();
    if (answer.length < 20) {
      const aviso = new EmbedBuilder()
        .setColor(0xc94b55)
        .setTitle('00Y4n | Respuesta demasiado corta')
        .setDescription([
          'Tu respuesta debe tener un mínimo de **20 caracteres** para poder continuar con el entrenamiento.',
          '',
          'Desarrollá un poco más tu idea y volvé a enviar la respuesta a esta misma pregunta.',
          '',
          'Tu respuesta anterior no fue registrada.'
        ].join('\n'))
        .setFooter({ text: 'Formación interna · 00Y4n' });
      return interaction.reply({ embeds: [aviso], flags: MessageFlags.Ephemeral });
    }

    app.answers.push(answer);
    await app.save();

    if (app.answers.length < PREGUNTAS_V1.length) {
      const next = app.answers.length;
      const embed = new EmbedBuilder()
        .setColor(0x8ae6fa)
        .setTitle(`Entrenamiento Junior Staff · Pregunta ${next + 1}/${PREGUNTAS_V1.length}`)
        .setDescription(PREGUNTAS_V1[next])
        .setFooter({ text: 'Las preguntas se responden en orden.' });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`junior_train_answer:${app._id}:${next}`)
          .setLabel('Responder pregunta')
          .setStyle(ButtonStyle.Primary)
      );
      return interaction.reply({
        content: `Respuesta ${next}/${PREGUNTAS_V1.length} guardada. Seguimos con la siguiente pregunta.`,
        embeds: [embed],
        components: [row]
      });
    }

    const reviewId = await publicarEvaluacion(client, app);
    if (!reviewId) {
      app.answers.pop();
      await app.save();
      return interaction.reply({ content: 'No se pudo enviar la postulación al canal de evaluación. Tu respuesta no se perdió; avisá a Alto Comando.', flags: MessageFlags.Ephemeral });
    }

    app.status = 'submitted';
    app.submittedAt = new Date();
    app.reviewMessageId = reviewId;
    await app.save();

    return interaction.reply({ content: `Completaste las ${PREGUNTAS_V1.length} preguntas. Tu postulación fue enviada a Alto Comando. La decisión llega por MD.` });
  }
};
