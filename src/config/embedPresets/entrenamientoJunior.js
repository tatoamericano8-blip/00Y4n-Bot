import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';

/**
 * Panel de entrenamiento Staff Aprendiz → Junior Staff.
 * Mismo embed y customId que /entrenamiento-junior (no altera el flujo del botón).
 */
const COLOR = 0x8ae6fa;

export default {
  id: 'entrenamiento_junior',
  label: 'Entrenamiento Junior Staff',
  description: 'Panel de acceso al entrenamiento de ascenso a Junior Staff.',

  build() {
    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle('🎓 Entrenamiento de ascenso — Junior Staff')
      .setDescription(
        [
          'El entrenamiento está destinado a los integrantes con el rango **Staff Aprendiz** que cumplan los requisitos de hosting.',
          '',
          '**Requisitos para iniciar:**',
          '• Pertenecer al rango Staff Aprendiz.',
          '• Haber hosteado al menos una sesión cerrada de más de **90 minutos**.',
          '• Esa sesión debe haber alcanzado más de **12 reacciones**.',
          '',
          'Al aceptar, recibirás por MD la primera pregunta. Se responde escribiendo en ese chat, sin botones ni ventanas. Si la respuesta cierra, el bot manda sola la siguiente. Al final, Alto Comando revisa todo.',
          '',
          'La información está en el handbook: https://00y4ninformacion.grok.me/handbook',
          '',
          'Una de las preguntas es el checkpoint del roleplay: para qué sirve, el canal donde se hace y cómo se revisa la patente, el tier y el tuneo.',
          '',
          'Tenés **14 días** desde que entraste como Staff Aprendiz. En ese plazo tenés que cumplir la cuota de **70 puntos** y terminar esta evaluación. Si se vencen y seguís siendo Aprendiz, el bot te saca del staff.',
          '',
          'La aprobación no es automática: el ascenso depende de la evaluación de tus respuestas.'
        ].join('\n')
      )
      .setFooter({ text: '00Y4n · Formación interna del Staff' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('junior_train_start')
        .setLabel('Iniciar entrenamiento')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🎓')
    );

    return {
      embeds: [embed],
      components: [row]
    };
  }
};
