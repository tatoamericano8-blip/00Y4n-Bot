import { SlashCommandBuilder, EmbedBuilder, MessageFlags } from 'discord.js';
import Staff from '../../../models/Staff.js';
import StaffLog from '../../../models/StaffLog.js';

const ROLE_HIGH_COMMAND = '1528870731629465752';
const ROLE_LOA = '1532459272690991318';
const CHANNEL_LOGS = '1505015805891579934';

export default {
  data: new SlashCommandBuilder()
    .setName('finalizar-loa')
    .setDescription('Finaliza manualmente la LOA de un integrante y reactiva su registro de Staff.')
    .addUserOption(option =>
      option.setName('usuario')
        .setDescription('Integrante cuya LOA querés finalizar.')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.member?.roles?.cache?.has(ROLE_HIGH_COMMAND)) {
      return interaction.reply({
        content: 'Solo **Alto Comando** puede finalizar licencias de ausencia.',
        flags: MessageFlags.Ephemeral
      });
    }

    const targetUser = interaction.options.getUser('usuario', true);
    if (targetUser.bot) {
      return interaction.reply({
        content: 'No podés finalizar una LOA de un bot.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guildId = interaction.guildId;
    const ahora = new Date();

    try {
      const staff = await Staff.findOne({ guildId, userId: targetUser.id });
      if (!staff) {
        return interaction.editReply({
          content: 'No encontramos un registro de Staff para ese usuario en este servidor. No se modificó nada.'
        });
      }

      const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
      const tieneRolLoa = Boolean(targetMember?.roles.cache.has(ROLE_LOA));
      const loaActivaEnDb = staff.estado === 'LOA' || staff.loa?.activo === true;

      if (!loaActivaEnDb && !tieneRolLoa) {
        return interaction.editReply({
          content: targetUser.tag + ' ya figura como activo y no tiene el rol de LOA. No se realizaron cambios.'
        });
      }

      const inicioAnterior = staff.loa?.inicio || null;
      const motivoAnterior = staff.loa?.motivo || 'Sin motivo registrado';

      staff.estado = 'ACTIVO';
      if (!staff.loa) staff.loa = {};
      staff.loa.activo = false;
      staff.loa.fin = ahora;
      if (!Array.isArray(staff.loa.historial)) staff.loa.historial = [];
      if (loaActivaEnDb) {
        staff.loa.historial.push({
          inicio: inicioAnterior || ahora,
          fin: ahora,
          motivo: 'LOA finalizada manualmente por ' + interaction.user.tag + '. Motivo original: ' + motivoAnterior,
          solicitadoEn: inicioAnterior || ahora
        });
      }
      if (typeof staff.markModified === 'function') staff.markModified('loa');
      await staff.save();

      let rolQuitado = !tieneRolLoa;
      if (tieneRolLoa && targetMember) {
        try {
          await targetMember.roles.remove(ROLE_LOA, 'LOA finalizada por ' + interaction.user.tag);
          rolQuitado = true;
        } catch {
          rolQuitado = false;
        }
      }

      await StaffLog.create({
        guildId,
        tipo: 'LOA_FIN',
        targetUserId: targetUser.id,
        executorId: interaction.user.id,
        detalles: {
          automatico: false,
          motivo: 'LOA finalizada manualmente por Alto Comando',
          rolLoaQuitado: rolQuitado
        }
      }).catch(() => null);

      const embed = new EmbedBuilder()
        .setColor(rolQuitado ? '#2ecc71' : '#f1c40f')
        .setTitle('Finalización de LOA')
        .setDescription(
          '**Integrante:** <@' + targetUser.id + '> (' + targetUser.id + ')\\n' +
          '**Nuevo estado:** ACTIVO\\n' +
          '**Rol de LOA:** ' + (rolQuitado ? 'Retirado / no estaba asignado' : 'No se pudo retirar') + '\\n' +
          '**Ejecutado por:** <@' + interaction.user.id + '>\\n' +
          '**Fecha:** <t:' + Math.floor(ahora.getTime() / 1000) + ':F>'
        )
        .setFooter({ text: '00Y4n Comunidad SWFL · Gestión de Staff' })
        .setTimestamp();

      const logsChannel =
        interaction.guild.channels.cache.get(CHANNEL_LOGS) ||
        (await interaction.guild.channels.fetch(CHANNEL_LOGS).catch(() => null));
      if (logsChannel?.isTextBased?.()) {
        await logsChannel.send({ embeds: [embed] }).catch(() => null);
      }

      let dmEnviado = false;
      try {
        await targetUser.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#2ecc71')
              .setTitle('Tu LOA fue finalizada')
              .setDescription(
                'Tu estado en el Staff de **' + interaction.guild.name + '** volvió a **ACTIVO**.\\n\\n' +
                '**Finalizada por:** ' + interaction.user.tag + '\\n' +
                '**Fecha:** <t:' + Math.floor(ahora.getTime() / 1000) + ':F>'
              )
              .setFooter({ text: '00Y4n Comunidad SWFL' })
              .setTimestamp()
          ]
        });
        dmEnviado = true;
      } catch {}

      return interaction.editReply({
        embeds: [embed],
        content:
          (rolQuitado
            ? 'La LOA fue finalizada correctamente.'
            : 'El registro quedó ACTIVO, pero no pude quitar el rol de LOA. Revisá los permisos y la jerarquía del bot.') +
          (dmEnviado ? ' Se envió un MD al integrante.' : ' No se pudo enviar MD (privacidad o mensajes directos bloqueados).')
      });
    } catch (error) {
      console.error('[finalizar-loa] Error:', error);
      return interaction.editReply({
        content: 'Ocurrió un error al finalizar la LOA. No vuelvas a ejecutar el comando hasta revisar los logs del bot.'
      }).catch(() => null);
    }
  }
};
