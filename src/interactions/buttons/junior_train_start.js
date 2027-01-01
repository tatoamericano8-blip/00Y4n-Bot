import { MessageFlags } from 'discord.js';
import Staff from '../../../models/Staff.js';
import Sesion from '../../../models/Session.js';
import StaffTrainingApplication from '../../../models/StaffTrainingApplication.js';
import { logger } from '../../utils/logger.js';
import {
  ROL_STAFF_APRENDIZ,
  CANAL_EVALUACION_JUNIOR,
  CUESTIONARIO_TEXTO,
  PREGUNTAS,
  embedPregunta
} from '../../utils/entrenamientoJunior.js';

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

    const pendiente = await StaffTrainingApplication.findOne({
      guildId: interaction.guildId,
      userId: interaction.user.id,
      status: { $in: ['submitted', 'processing_accept', 'processing_reject'] }
    });
    if (pendiente) {
      return interaction.editReply({
        content: 'Ya enviaste el entrenamiento. Alto Comando lo está revisando. Si lo rechazan, vas a poder hacerlo de nuevo.'
      });
    }

    const viejo = await StaffTrainingApplication.deleteMany({
      guildId: interaction.guildId,
      userId: interaction.user.id,
      status: 'in_progress'
    });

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
        cuestionario: CUESTIONARIO_TEXTO,
        answers: [],
        stats: {
          sessionId: elegible[0].idInicio,
          durationMin: elegible[0].duracionMinutos,
          reactionsPeak: elegible[0].picoCalculado
        },
        reviewChannelId: CANAL_EVALUACION_JUNIOR
      });
      await interaction.user.send({ embeds: [embedPregunta(0)] });
    } catch (error) {
      logger.error(`No se pudo iniciar el entrenamiento Junior Staff para ${interaction.user.id}:`, error);
      if (application?._id) await StaffTrainingApplication.deleteOne({ _id: application._id }).catch(() => {});
      return interaction.editReply({
        content: 'No se pudo iniciar el cuestionario. Revisá que puedas recibir mensajes del bot e intentá nuevamente. Si el problema continúa, avisá a Alto Comando.'
      });
    }

    const reinicio = viejo.deletedCount > 0;
    return interaction.editReply({
      content: reinicio
        ? `Cancelé el intento que había quedado en curso y te envié de nuevo la primera de ${PREGUNTAS.length} preguntas por MD. Respondé escribiendo en ese chat.`
        : `Te envié por MD la primera de ${PREGUNTAS.length} preguntas. Respondé escribiendo en ese chat. Si la respuesta cierra, llega sola la siguiente.`
    });
  }
};
