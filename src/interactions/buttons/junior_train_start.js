import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import Staff from '../../../models/Staff.js';
import Sesion from '../../../models/Session.js';
import StaffTrainingApplication from '../../../models/StaffTrainingApplication.js';
import {
  ROL_STAFF_APRENDIZ,
  CANAL_EVALUACION_JUNIOR,
  PREGUNTAS_ENTRENAMIENTO_JUNIOR
} from '../../utils/entrenamientoJunior.js';

async function enviarPregunta(user, application, index) {
  const pregunta = PREGUNTAS_ENTRENAMIENTO_JUNIOR[index];
  const embed = new EmbedBuilder()
    .setColor(0x8ae6fa)
    .setTitle(`🎓 Entrenamiento Junior Staff · Pregunta ${index + 1}/${PREGUNTAS_ENTRENAMIENTO_JUNIOR.length}`)
    .setDescription(pregunta)
    .setFooter({ text: 'Respondé con claridad y de manera completa. Las preguntas se responden en orden.' });
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`junior_train_answer:${application._id}:${index}`)
      .setLabel('Responder pregunta')
      .setStyle(ButtonStyle.Primary)
  );
  await user.send({ embeds: [embed], components: [row] });
}

export default {
  name: 'junior_train_start',
  customId: 'junior_train_start',
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    if (!interaction.member?.roles?.cache?.has(ROL_STAFF_APRENDIZ)) {
      return interaction.editReply({ content: 'Este entrenamiento es exclusivo para integrantes con el rol Staff Aprendiz.' });
    }

    const staff = await Staff.findOne({ guildId: interaction.guildId, userId: interaction.user.id });
    if (!staff) {
      return interaction.editReply({ content: 'No encontramos tu registro en la base de datos del Staff. Contactá a Alto Comando para que revisen tu expediente.' });
    }

    // Una LOA no elimina la pertenencia al Staff: permite iniciar el entrenamiento
    // si conserva el rol y cumple los requisitos de hosting. Solo se bloquean bajas.
    if (['DESPEDIDO', 'RENUNCIADO'].includes(staff.estado)) {
      return interaction.editReply({ content: 'No podés iniciar el entrenamiento porque tu registro figura como despedido o renunciado.' });
    }

    const sesionesCerradas = await Sesion.find({
      guildId: interaction.guildId,
      hostId: interaction.user.id,
      estado: 'cerrada',
      duracionMinutos: { $gt: 90 },
      cuentaParaCuota: { $ne: false }
    }).sort({ duracionMinutos: -1 }).lean();
    const elegible = sesionesCerradas
      .map((sesion) => ({
        ...sesion,
        picoCalculado: Number(sesion.reaccionesPico) ||
          (Array.isArray(sesion.reacciones) ? sesion.reacciones.length : 0)
      }))
      .filter((sesion) => sesion.picoCalculado > 12)
      .sort((a, b) => b.duracionMinutos - a.duracionMinutos || b.picoCalculado - a.picoCalculado)
      .slice(0, 1);

    if (!elegible.length) {
      return interaction.editReply({
        content: 'Todavía no cumplís los requisitos. Necesitás haber hosteado una sesión cerrada de más de 90 minutos y más de 12 reacciones. Las sesiones como co-host o supervisor no cuentan.'
      });
    }

    const existing = await StaffTrainingApplication.findOne({
      guildId: interaction.guildId,
      userId: interaction.user.id,
      status: { $in: ['in_progress', 'submitted', 'processing_accept', 'processing_reject'] }
    });
    if (existing) {
      return interaction.editReply({ content: existing.status === 'submitted'
        ? 'Ya tenés una postulación pendiente de evaluación.'
        : 'Ya tenés un entrenamiento iniciado o en proceso.' });
    }

    const channel = await interaction.guild.channels.fetch(CANAL_EVALUACION_JUNIOR).catch(() => null);
    if (!channel?.isTextBased()) {
      return interaction.editReply({ content: 'El canal de evaluación no está disponible. Avisá a Alto Comando.' });
    }

    let application;
    try {
      application = await StaffTrainingApplication.create({
        guildId: interaction.guildId,
        userId: interaction.user.id,
        status: 'in_progress',
        answers: [],
        stats: {
          sessionId: elegible[0].idInicio,
          durationMin: elegible[0].duracionMinutos,
          reactionsPeak: elegible[0].picoCalculado
        },
        reviewChannelId: CANAL_EVALUACION_JUNIOR
      });
      await enviarPregunta(interaction.user, application, 0);
    } catch (error) {
      if (application?._id) await StaffTrainingApplication.deleteOne({ _id: application._id }).catch(() => {});
      return interaction.editReply({
        content: 'No pude enviarte el cuestionario por MD. Revisá que tengas habilitados los mensajes privados del servidor e intentá nuevamente.'
      });
    }

    return interaction.editReply({ content: `Te envié por MD la primera pregunta. Respondé las ${PREGUNTAS_ENTRENAMIENTO_JUNIOR.length} en orden para completar el entrenamiento.` });
  }
};
