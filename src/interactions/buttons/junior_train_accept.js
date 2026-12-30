import { EmbedBuilder, MessageFlags } from 'discord.js';
import Staff from '../../../models/Staff.js';
import StaffTrainingApplication from '../../../models/StaffTrainingApplication.js';
import { ROL_STAFF_APRENDIZ, ROL_JUNIOR_STAFF, ROL_ALTO_COMANDO } from '../../utils/entrenamientoJunior.js';

export default {
  name: 'junior_train_accept',
  customId: 'junior_train_accept',
  async execute(interaction, client, args = []) {
    if (!interaction.member?.roles?.cache?.has(ROL_ALTO_COMANDO)) {
      return interaction.reply({ content: 'Solo Alto Comando puede aprobar esta postulación.', flags: MessageFlags.Ephemeral });
    }
    await interaction.deferUpdate();
    const app = await StaffTrainingApplication.findById(args[0]);
    if (!app || app.status !== 'submitted') {
      return interaction.followUp({ content: 'Esta postulación ya fue procesada o no existe.', flags: MessageFlags.Ephemeral });
    }
    app.status = 'processing_accept';
    app.reviewerId = interaction.user.id;
    await app.save();

    try {
      const guild = await client.guilds.fetch(app.guildId);
      const member = await guild.members.fetch(app.userId);
      const juniorRole = await guild.roles.fetch(ROL_JUNIOR_STAFF);
      if (!juniorRole) throw new Error('No se encontró el rol Junior Staff.');
      await member.roles.add(juniorRole, 'Ascenso aprobado mediante entrenamiento Junior Staff');
      await member.roles.remove(ROL_STAFF_APRENDIZ, 'Ascenso aprobado a Junior Staff');

      const staffData = await Staff.findOne({ guildId: app.guildId, userId: app.userId });
      if (staffData) {
        staffData.rango = 'Junior Staff';
        await staffData.save();
      }

      app.status = 'accepted';
      app.decidedAt = new Date();
      await app.save();

      const dm = new EmbedBuilder()
        .setColor(0x2ecc71)
        .setTitle('🎉 Entrenamiento aprobado — Junior Staff')
        .setDescription('¡Felicitaciones! Tu entrenamiento fue aprobado. Se te otorgó el rango **Junior Staff** y se retiró tu rol de **Staff Aprendiz**. A partir de ahora, respetá las responsabilidades, límites y procedimientos correspondientes a tu nuevo rango.')
        .setFooter({ text: `Evaluado por ${interaction.user.tag} · 00Y4n` })
        .setTimestamp();
      await member.send({ embeds: [dm] }).catch(() => null);

      const original = interaction.message.embeds[0];
      const embeds = interaction.message.embeds.map((embed, i) => {
        const copia = EmbedBuilder.from(embed).setColor(0x2ecc71);
        if (i === 0) {
          copia.setTitle('Postulación a Junior Staff — APROBADA')
            .setFooter({ text: `Aprobada por ${interaction.user.tag}` });
        }
        return copia;
      });
      await interaction.editReply({ embeds: embeds.length ? embeds : [EmbedBuilder.from(original)], components: [] });
    } catch (error) {
      app.status = 'submitted';
      app.reviewerId = null;
      await app.save();
      return interaction.followUp({ content: `No se pudo completar el ascenso: ${error.message}. La postulación sigue pendiente.`, flags: MessageFlags.Ephemeral });
    }
  }
};
