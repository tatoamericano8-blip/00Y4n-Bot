import {
  SlashCommandBuilder,
  EmbedBuilder,
  ChannelType,
  MessageFlags
} from 'discord.js';
import TicketBlacklist from '../../../models/TicketBlacklist.js';
import { getTicketData } from '../../utils/database.js';
import { E } from '../../config/emojis.js';

const ROL_ALTO_COMANDO = '1528870731629465752';

function respuestaError(interaction, mensaje) {
  return interaction.reply({
    content: `${E.cruz || '❌'} ${mensaje}`,
    flags: MessageFlags.Ephemeral
  });
}

function respuestaOk(interaction, mensaje) {
  return interaction.reply({
    content: `${E.tilde || '✅'} ${mensaje}`,
    flags: MessageFlags.Ephemeral
  });
}

export default {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Administra usuarios, nombre y lista negra del ticket actual.')
    .addSubcommand(sub =>
      sub
        .setName('agregar')
        .setDescription('Da acceso a un usuario al ticket actual.')
        .addUserOption(opt =>
          opt.setName('usuario').setDescription('Usuario al que querés dar acceso.').setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName('quitar')
        .setDescription('Retira el acceso de un usuario al ticket actual.')
        .addUserOption(opt =>
          opt.setName('usuario').setDescription('Usuario al que querés quitar el acceso.').setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName('renombrar')
        .setDescription('Cambia el nombre del ticket actual.')
        .addStringOption(opt =>
          opt.setName('nombre').setDescription('Nuevo nombre para el canal del ticket.').setRequired(true).setMaxLength(100)
        )
    )
    .addSubcommandGroup(group =>
      group
        .setName('lista-negra')
        .setDescription('Administra la lista negra global de tickets.')
        .addSubcommand(sub =>
          sub
            .setName('agregar')
            .setDescription('Agrega a un usuario a la lista negra de tickets.')
            .addUserOption(opt =>
              opt.setName('usuario').setDescription('Usuario que no podrá abrir tickets.').setRequired(true)
            )
            .addStringOption(opt =>
              opt.setName('motivo').setDescription('Motivo de la restricción.').setRequired(true).setMaxLength(500)
            )
        )
        .addSubcommand(sub =>
          sub
            .setName('listar')
            .setDescription('Muestra los usuarios incluidos en la lista negra de tickets.')
        )
        .addSubcommand(sub =>
          sub
            .setName('quitar')
            .setDescription('Retira a un usuario de la lista negra de tickets.')
            .addUserOption(opt =>
              opt.setName('usuario').setDescription('Usuario que querés retirar de la lista negra.').setRequired(true)
            )
        )
    ),

  async execute(interaction) {
    if (!interaction.inGuild() || !interaction.member?.roles?.cache?.has(ROL_ALTO_COMANDO)) {
      return respuestaError(interaction, 'Este comando está reservado exclusivamente para el rol **Alto Comando**.');
    }

    if (!interaction.channel || interaction.channel.type !== ChannelType.GuildText) {
      return respuestaError(interaction, 'Este comando solo puede utilizarse dentro de un canal de texto que sea un ticket.');
    }

    let ticketData;
    try {
      ticketData = await getTicketData(interaction.guildId, interaction.channelId);
    } catch (error) {
      console.error('[ticket] Error verificando el registro:', error);
      return respuestaError(interaction, 'No se pudo verificar el registro del ticket. Intentá nuevamente.');
    }

    if (!ticketData) {
      return respuestaError(interaction, 'Este canal no figura como un ticket registrado. No se realizó ningún cambio.');
    }

    const group = interaction.options.getSubcommandGroup(false);
    const sub = interaction.options.getSubcommand();

    try {
      if (group === 'lista-negra') {
        if (sub === 'agregar') {
          const usuario = interaction.options.getUser('usuario');
          const motivo = interaction.options.getString('motivo', true).trim();

          const existing = await TicketBlacklist.findOne({ guildId: interaction.guildId, userId: usuario.id });
          if (existing) {
            return respuestaError(interaction, `<@${usuario.id}> ya se encuentra en la lista negra de tickets.`);
          }

          await TicketBlacklist.create({
            guildId: interaction.guildId,
            userId: usuario.id,
            motivo,
            aplicadoPor: interaction.user.id,
            permanente: true,
            expiraEn: null
          });

          return respuestaOk(
            interaction,
            `<@${usuario.id}> fue agregado a la **lista negra de tickets** de forma permanente.\n**Motivo:** ${motivo}`
          );
        }

        if (sub === 'listar') {
          const entries = await TicketBlacklist.find({ guildId: interaction.guildId })
            .sort({ aplicadoEn: -1 })
            .limit(100);

          if (!entries.length) {
            return interaction.reply({
              content: 'La lista negra de tickets está vacía.',
              flags: MessageFlags.Ephemeral
            });
          }

          const lines = entries.map((entry, index) =>
            `**${index + 1}.** <@${entry.userId}> (ID: ${entry.userId})\n> **Motivo:** ${String(entry.motivo || 'Sin motivo').slice(0, 180)}\n> **Aplicado por:** <@${entry.aplicadoPor}>\n> **Tipo:** ${entry.permanente ? 'Permanente' : 'Temporal'}`
          );

          const pages = [];
          for (let i = 0; i < lines.length; i += 10) pages.push(lines.slice(i, i + 10));

          const embeds = pages.map((page, index) =>
            new EmbedBuilder()
              .setColor('#ed4245')
              .setTitle('Lista negra de tickets')
              .setDescription(page.join('\n\n').slice(0, 4000))
              .setFooter({ text: `Página ${index + 1}/${pages.length} · Máximo 100 registros mostrados` })
              .setTimestamp()
          );

          return interaction.reply({ embeds: embeds.slice(0, 10), flags: MessageFlags.Ephemeral });
        }

        if (sub === 'quitar') {
          const usuario = interaction.options.getUser('usuario');
          const result = await TicketBlacklist.findOneAndDelete({
            guildId: interaction.guildId,
            userId: usuario.id
          });

          if (!result) {
            return respuestaError(interaction, `<@${usuario.id}> no figura en la lista negra de tickets.`);
          }

          return respuestaOk(interaction, `Se retiró a <@${usuario.id}> de la lista negra de tickets.`);
        }
      }

      if (sub === 'agregar') {
        const usuario = interaction.options.getUser('usuario');
        if (usuario.bot) {
          return respuestaError(interaction, 'No se pueden agregar bots como participantes del ticket.');
        }

        await interaction.channel.permissionOverwrites.edit(usuario.id, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true,
          AttachFiles: true,
          EmbedLinks: true
        }, { reason: `Acceso al ticket concedido por Alto Comando: ${interaction.user.tag}` });

        return respuestaOk(interaction, `Se concedió acceso a <@${usuario.id}> en este ticket.`);
      }

      if (sub === 'quitar') {
        const usuario = interaction.options.getUser('usuario');
        if (usuario.id === ticketData.userId) {
          return respuestaError(interaction, 'No se puede quitar al creador del ticket mediante este subcomando.');
        }

        const overwrite = interaction.channel.permissionOverwrites.cache.get(usuario.id);
        if (!overwrite) {
          return respuestaError(interaction, 'Ese usuario no tiene un permiso individual configurado en este ticket.');
        }

        await interaction.channel.permissionOverwrites.edit(usuario.id, {
          ViewChannel: false,
          SendMessages: false
        }, { reason: `Acceso al ticket retirado por Alto Comando: ${interaction.user.tag}` });

        return respuestaOk(interaction, `Se retiró el acceso de <@${usuario.id}> a este ticket.`);
      }

      if (sub === 'renombrar') {
        const nombreIngresado = interaction.options.getString('nombre', true);
        const nuevoNombre = nombreIngresado
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 100);

        if (!nuevoNombre) {
          return respuestaError(interaction, 'Ingresá un nombre válido para el ticket.');
        }

        await interaction.channel.setName(nuevoNombre, `Ticket renombrado por Alto Comando: ${interaction.user.tag}`);
        return respuestaOk(interaction, `El ticket ahora se llama **${nuevoNombre}**.`);
      }

      return respuestaError(interaction, 'No se reconoció el subcomando solicitado.');
    } catch (error) {
      console.error('[ticket] Error ejecutando subcomando:', {
        subcommand: sub,
        group,
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        error: error?.message || error
      });

      if (error?.code === 11000) {
        return respuestaError(interaction, 'Ese usuario ya está registrado en la lista negra de tickets.');
      }

      return respuestaError(interaction, 'Ocurrió un error al ejecutar la acción. No se pudo completar el cambio.');
    }
  }
};
