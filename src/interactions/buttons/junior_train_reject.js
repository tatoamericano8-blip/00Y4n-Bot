import { EmbedBuilder, MessageFlags } from 'discord.js';
import StaffTrainingApplication from '../../../models/StaffTrainingApplication.js';

export default {
  name: 'junior_train_reject',
  customId: 'junior_train_reject',
  async execute(interaction, client, args = []) {
    if (!interaction.member?.roles?.cache?.has('1528870731629465752')) {
      return interaction.reply({ content: 'Solo Alto Comando puede rechazar esta postulación.', flags: MessageFlags.Ephemeral });
    }
    await interaction.deferUpdate();
    const app = await StaffTrainingApplication.findById(args[0]);
    if (!app || app.status !== 'submitted') {
      return interaction.followUp({ content: 'Esta postulación ya fue procesada o no existe.', flags: MessageFlags.Ephemeral });
    }
    app.status = 'rejected';
    app.reviewerId = interaction.user.id;
    app.decidedAt = new Date();
    await app.save();

    const guild = await client.guilds.fetch(app.guildId);
    const member = await guild.members.fetch(app.userId).catch(() => null);
    if (member) {
      const dm = new EmbedBuilder()
        .setColor(0xe74c3c)
        .setTitle('Entrenamiento no aprobado — Junior Staff')
        .setDescription([
          'Tu postulación no fue aprobada en esta ocasión.',
          '',
          'Deberás realizar nuevamente el entrenamiento cuando estés listo.',
          'Si tenés dudas sobre qué respuesta estuvo equivocada o qué información faltó, contactá a un superior para recibir orientación.',
          '',
          'Gracias por tu tiempo y por querer seguir creciendo dentro del equipo 00Y4n.'
        ].join('\n'))
        .setFooter({ text: `Evaluado por ${interaction.user.tag} · 00Y4n` })
        .setTimestamp();
      await member.send({ embeds: [dm] }).catch(() => null);
    }

    const original = interaction.message.embeds[0];
    const embeds = interaction.message.embeds.map((embed, i) => {
      const copia = EmbedBuilder.from(embed).setColor(0xe74c3c);
      if (i === 0) {
        copia.setTitle('Postulación a Junior Staff — RECHAZADA')
          .setFooter({ text: `Rechazada por ${interaction.user.tag}` });
      }
      return copia;
    });
    return interaction.editReply({ embeds: embeds.length ? embeds : [EmbedBuilder.from(original)], components: [] });
  }
};
