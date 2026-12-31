import { EmbedBuilder } from 'discord.js';
import mongoose from 'mongoose';
import { parseFechaFlexible, resolverFechasLoa } from '../../utils/gestorLoa.js';
import { E } from '../../config/emojis.js';

const ROLE_LOA = '1532459272690991318';

async function cargarModelo(nombre, ruta1, ruta2) {
  if (mongoose.models[nombre]) return mongoose.models[nombre];
  try {
    const mod = await import(ruta1);
    return mod.default || mod;
  } catch {
    try {
      const mod = await import(ruta2);
      return mod.default || mod;
    } catch {
      return null;
    }
  }
}

export default {
  id: 'loa_approve',
  customId: 'loa_approve',
  name: 'loa_approve',
  async execute(interaction, client, args) {
    const ROL_ALTO_COMANDO = '1528870731629465752';
    if (!interaction.member?.roles?.cache?.has(ROL_ALTO_COMANDO)) {
      return interaction.reply({
        content: 'Solo **Alto Comando** puede aprobar solicitudes de LOA.',
        ephemeral: true
      }).catch(() => null);
    }

    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferUpdate().catch(() => {});
    }

    const guildId = interaction.guildId;
    const embedOriginal = interaction.message?.embeds?.[0];
    let userIdTarget = args && args.length > 0 ? args[0] : null;

    if (!userIdTarget && embedOriginal?.description) {
      const match =
        embedOriginal.description.match(/<@!?(\d+)>/) ||
        embedOriginal.description.match(/(\d{17,19})/);
      if (match) userIdTarget = match[1];
    }

    if (!userIdTarget) {
      return await interaction.followUp({
        content:
          E.cruz + ' No se pudo determinar el ID del usuario solicitante.',
        ephemeral: true
      });
    }

    try {
      const Staff = await cargarModelo(
        'Staff',
        '../../../models/Staff.js',
        '../../../models/Staff.js'
      );
      const StaffLog = await cargarModelo(
        'StaffLog',
        '../../../models/StaffLog.js',
        '../../../models/StaffLog.js'
      );

      const inicioArg = args?.[1] || null;
      const finArg = args?.[2] || null;
      const rango = resolverFechasLoa(inicioArg, finArg);
      const inicioParsed = rango.ok
        ? rango.inicio
        : parseFechaFlexible(inicioArg, { finDelDia: false }) || new Date();
      const finParsed = rango.ok ? rango.fin : parseFechaFlexible(finArg, { finDelDia: true });

      if (!finParsed) {
        return interaction.followUp({
          content: E.cruz + ' No pude leer la fecha de fin. Pedile que vuelva a enviar la solicitud con día/mes, por ejemplo `15/01`.',
          ephemeral: true
        });
      }

      if (Staff) {
        await Staff.findOneAndUpdate(
          { guildId, userId: userIdTarget },
          {
            $set: {
              estado: 'LOA',
              'loa.activo': true,
              'loa.inicio': inicioParsed,
              'loa.fin': finParsed,
              'loa.motivo': finArg
                ? `LOA hasta ${finArg}`
                : 'LOA Aprobada por Alto Comando'
            }
          },
          { upsert: true, new: true }
        );
      }

      try {
        const member = await interaction.guild.members.fetch(userIdTarget);
        await member.roles.add(ROLE_LOA).catch(() => null);
      } catch {}

      if (StaffLog) {
        await StaffLog.create({
          guildId,
          tipo: 'LOA_APROBADA',
          targetUserId: userIdTarget,
          executorId: interaction.user.id,
          detalles: {
            motivo: 'LOA Aprobada por Alto Comando',
            inicio: inicioArg,
            fin: finArg
          }
        }).catch(() => {});
      }

      const embedEditado = EmbedBuilder.from(embedOriginal || {})
        .setColor(0x2ecc71)
        .setTitle(`${E.tilde || '✅'} Solicitud de Ausencia (LOA) — APROBADA`)
        .setFooter({
          text: `Aprobada por ${interaction.user.tag}`,
          iconURL: interaction.user.displayAvatarURL()
        });

      await interaction.editReply({
        embeds: [embedEditado],
        components: []
      });
    } catch (error) {
      console.error('Error procesando aprobación LOA:', error);
      await interaction.followUp({
        content:
          E.cruz + ' Ocurrió un error al procesar la aprobación.',
        ephemeral: true
      });
    }
  }
};
