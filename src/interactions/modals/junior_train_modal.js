import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import StaffTrainingApplication from '../../../models/StaffTrainingApplication.js';
import {
  PREGUNTAS_ENTRENAMIENTO_JUNIOR,
  CANAL_EVALUACION_JUNIOR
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
    if (!Number.isInteger(index) || index !== app.answers.length || !PREGUNTAS_ENTRENAMIENTO_JUNIOR[index]) {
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
        ].join('\\n'))
        .setFooter({ text: 'Formación interna · 00Y4n' });
      return interaction.reply({ embeds: [aviso], flags: MessageFlags.Ephemeral });
    }

    app.answers.push(answer);
    await app.save();

    if (app.answers.length < PREGUNTAS_ENTRENAMIENTO_JUNIOR.length) {
      const next = app.answers.length;
      const embed = new EmbedBuilder()
        .setColor(0x8ae6fa)
        .setTitle(`🎓 Entrenamiento Junior Staff · Pregunta ${next + 1}/${PREGUNTAS_ENTRENAMIENTO_JUNIOR.length}`)
        .setDescription(PREGUNTAS_ENTRENAMIENTO_JUNIOR[next])
        .setFooter({ text: 'Respondé con claridad y de manera completa. Las preguntas se responden en orden.' });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`junior_train_answer:${app._id}:${next}`)
          .setLabel('Responder pregunta')
          .setStyle(ButtonStyle.Primary)
      );
      return interaction.reply({ content: `Respuesta ${next}/${PREGUNTAS_ENTRENAMIENTO_JUNIOR.length} guardada. Seguimos con la siguiente pregunta.`, embeds: [embed], components: [row] });
    }

    const reviewChannel = await client.channels.fetch(CANAL_EVALUACION_JUNIOR).catch(() => null);
    if (!reviewChannel?.isTextBased()) {
      app.answers.pop();
      await app.save();
      return interaction.reply({ content: 'No se pudo enviar la postulación al canal de evaluación. Tu respuesta no se perdió; avisá a Alto Comando.', flags: MessageFlags.Ephemeral });
    }

    const embeds = [];
    for (let group = 0; group < 4; group += 1) {
      const first = group * 4;
      const questions = PREGUNTAS_ENTRENAMIENTO_JUNIOR.slice(first, first + 4);
      const fields = questions.map((question, offset) => {
        const i = first + offset;
        return {
          name: `Pregunta ${i + 1}: ${question}`,
          value: String(app.answers[i] || 'Sin respuesta').slice(0, 1000),
          inline: false
        };
      });
      const embed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle(group === 0 ? '📋 Postulación a Junior Staff — Pendiente de evaluación' : `Postulación a Junior Staff — Respuestas ${group + 1}/4`)
        .addFields(fields)
        .setFooter({ text: `00Y4n · Evaluación interna de Staff · Bloque ${group + 1}/4` })
        .setTimestamp();
      if (group === 0) {
        embed.setDescription(
          `**Postulante:** <@!${app.userId}>\n**ID:** \`${app.userId}\`\n**Rango actual:** Staff Aprendiz\n**Sesión válida:** \`${app.stats.sessionId || '—'}\`\n**Duración:** ${app.stats.durationMin} minutos · **Pico de reacciones:** ${app.stats.reactionsPeak}\n**Respuestas:** ${PREGUNTAS_ENTRENAMIENTO_JUNIOR.length}/${PREGUNTAS_ENTRENAMIENTO_JUNIOR.length}`
        );
      }
      embeds.push(embed);
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`junior_train_accept:${app._id}`)
        .setLabel('Aceptar')
        .setStyle(ButtonStyle.Success)
        .setEmoji('✅'),
      new ButtonBuilder()
        .setCustomId(`junior_train_reject:${app._id}`)
        .setLabel('Rechazar')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('✖️')
    );

    const msg = await reviewChannel.send({ embeds, components: [row] });
    app.status = 'submitted';
    app.submittedAt = new Date();
    app.reviewMessageId = msg.id;
    await app.save();

    await interaction.reply({ content: `¡Completaste las ${PREGUNTAS_ENTRENAMIENTO_JUNIOR.length} preguntas! Tu postulación fue enviada a Alto Comando para evaluación. Recibirás la decisión por MD.` });
  }
};
