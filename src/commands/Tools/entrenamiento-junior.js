import {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} from 'discord.js';
import Staff from '../../../models/Staff.js';
import Sesion from '../../../models/Session.js';
import {
  ROL_STAFF_APRENDIZ,
  CANAL_EVALUACION_JUNIOR
} from '../../utils/entrenamientoJunior.js';

const COLOR = 0x8ae6fa;

export default {
  data: new SlashCommandBuilder()
    .setName('entrenamiento-junior')
    .setDescription('Publica el acceso al entrenamiento para ascender a Junior Staff.'),

  async execute(interaction) {
    if (!interaction.memberPermissions?.has('ManageGuild') &&
        !interaction.member?.roles?.cache?.has('1528870731629465752')) {
      return interaction.reply({
        content: 'Solo Alto Comando o miembros con Administrar servidor pueden iniciar este entrenamiento.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const staffRole = interaction.guild.roles.cache.get(ROL_STAFF_APRENDIZ) ||
      await interaction.guild.roles.fetch(ROL_STAFF_APRENDIZ).catch(() => null);
    if (!staffRole) {
      return interaction.editReply({ content: 'No se encontró el rol Staff Aprendiz configurado.' });
    }

    const reviewChannel = await interaction.guild.channels.fetch(CANAL_EVALUACION_JUNIOR).catch(() => null);
    if (!reviewChannel?.isTextBased()) {
      return interaction.editReply({ content: 'No se encontró el canal de evaluación configurado.' });
    }

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle('🎓 Entrenamiento de ascenso — Junior Staff')
      .setDescription([
        'El entrenamiento está destinado a los integrantes con el rango **Staff Aprendiz** que cumplan los requisitos de hosting.',
        '',
        '**Requisitos para iniciar:**',
        '• Pertenecer al rango Staff Aprendiz.',
        '• Haber hosteado al menos una sesión cerrada de más de **90 minutos**.',
        '• Esa sesión debe haber alcanzado más de **12 reacciones**.',
        '',
        'Al aceptar, recibirás por MD un cuestionario de 15 preguntas. Respondé cada una en orden. Al finalizar, tus respuestas se enviarán al canal de evaluación para que Alto Comando las revise.',
        '',
        'La aprobación no es automática: el ascenso depende de la evaluación de tus respuestas.'
      ].join('\n'))
      .setFooter({ text: '00Y4n · Formación interna del Staff' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('junior_train_start')
        .setLabel('Iniciar entrenamiento')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🎓')
    );

    await interaction.channel.send({ embeds: [embed], components: [row] });
    return interaction.editReply({ content: 'Panel de entrenamiento publicado correctamente.' });
  }
};
