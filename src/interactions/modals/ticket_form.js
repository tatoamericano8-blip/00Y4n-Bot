import {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} from 'discord.js';
import { saveTicketData, incrementTicketCounter } from '../../utils/database.js';
import { logger } from '../../utils/logger.js';
import { estaEnListaNegraTickets } from '../../utils/gestorTicketBlacklist.js';
import { E } from '../../config/emojis.js';
import { FORMULARIOS_TICKET } from '../../config/ticketFormularios.js';

const COLOR = 0x8ae6fa;
const ROLE_STAFF = '1512120103771050005';

export default {
  name: 'ticket_form',

  async execute(interaction, client, args = []) {
    const tipoKey = args?.[0];
    const form = FORMULARIOS_TICKET[tipoKey];

    if (!form) {
      return interaction.reply({
        content: E.cruz + ' Tipo de ticket inválido.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const member = interaction.member;

    try {
      const bl = await estaEnListaNegraTickets(guild.id, member.id);
      if (bl) {
        return interaction.editReply({
          content: `${E.cruz} No podés abrir tickets (lista negra).`
        });
      }
    } catch {}

    const respuestas = [];
    for (const campo of form.campos) {
      let valor = '';
      try {
        valor = interaction.fields.getTextInputValue(campo.id)?.trim() || '';
      } catch {
        valor = '';
      }
      if (!valor && campo.required === false) continue;
      if (!valor) valor = '—';
      respuestas.push({ name: campo.label.slice(0, 256), value: valor.slice(0, 1024) });
    }

    try {
      await guild.channels.fetch().catch(() => null);
      await guild.roles.fetch().catch(() => null);

      let category = guild.channels.cache.find(
        (c) =>
          c.type === ChannelType.GuildCategory &&
          /ticket|asistencia|soporte|support/i.test(c.name)
      ) || null;

      let ticketNumber = String(Date.now()).slice(-4);
      try {
        ticketNumber = await incrementTicketCounter(guild.id);
      } catch (e) {
        logger.warn(`[ticket_form] contador: ${e?.message}`);
      }

      // Nombre: tipo-de-ticket + usuario que lo abrió
      const slug = (s) =>
        String(s || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 40) || 'user';

      const tipoSlug = slug(String(tipoKey || form.label || 'ticket').replace(/_/g, '-'));
      const userSlug = slug(member.user?.username || member.displayName || member.id);
      let channelName = `${tipoSlug}-${userSlug}`.slice(0, 100);
      const yaExiste = guild.channels.cache.some(
        (c) => c.type === ChannelType.GuildText && c.name === channelName
      );
      if (yaExiste) {
        channelName = `${tipoSlug}-${userSlug}-${ticketNumber}`.slice(0, 100);
      }

      const overwrites = [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: member.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.EmbedLinks
          ]
        }
      ];

      if (guild.roles.cache.has(ROLE_STAFF)) {
        overwrites.push({
          id: ROLE_STAFF,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageMessages,
            PermissionFlagsBits.EmbedLinks
          ]
        });
      }

      if (guild.members.me) {
        overwrites.push({
          id: guild.members.me.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ManageMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.AttachFiles
          ]
        });
      }

      let channel;
      try {
        channel = await guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          parent: category?.id,
          permissionOverwrites: overwrites,
          reason: `Ticket ${form.label} por ${member.user?.tag || member.id}`
        });
      } catch (err1) {
        logger.warn(`[ticket_form] create con parent falló: ${err1.message}`);
        channel = await guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          permissionOverwrites: overwrites,
          reason: `Ticket (sin categoría)`
        });
      }

      const ticketData = {
        id: channel.id,
        userId: member.id,
        guildId: guild.id,
        createdAt: new Date().toISOString(),
        status: 'open',
        claimedBy: null,
        priority: 'none',
        reason: form.reason,
        tipo: tipoKey,
        formulario: Object.fromEntries(
          form.campos.map((c) => {
            let v = '';
            try {
              v = interaction.fields.getTextInputValue(c.id)?.trim() || '';
            } catch {
              v = '';
            }
            return [c.id, v];
          })
        )
      };
      await saveTicketData(guild.id, channel.id, ticketData).catch((e) => {
        logger.warn(`[ticket_form] saveTicketData: ${e.message}`);
      });

      // Un solo embed con las respuestas del formulario. Sin embeds de formato.
      const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(`00Y4n · ${form.label}`)
        .setDescription(
          `Gracias por abrir un ticket. Un miembro del **Staff** lo reclamará dentro de las próximas horas.\n` +
            `Sé respetuoso mientras el equipo te ayuda.\n\n` +
            `**Ticket:** \`#${ticketNumber}\` · **Estado:** 🟢 Abierto · **Reclamado:** Sin reclamar`
        )
        .addFields(
          ...respuestas.map((r) => ({
            name: r.name,
            value: r.value.length > 1024 ? r.value.slice(0, 1021) + '…' : r.value,
            inline: false
          }))
        )
        .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_claim')
          .setLabel('Reclamar')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('🙋'),
        new ButtonBuilder()
          .setCustomId('ticket_unclaim')
          .setLabel('Liberar')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('🔓'),
        new ButtonBuilder()
          .setCustomId('ticket_close')
          .setLabel('Cerrar ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒')
      );

      const staffMention = guild.roles.cache.has(ROLE_STAFF) ? ` <@&${ROLE_STAFF}>` : '';
      const msg = await channel.send({
        content: `${member}${staffMention}`,
        embeds: [embed],
        components: [row]
      });
      await msg.pin().catch(() => null);

      return interaction.editReply({
        content: `${E.tilde} Ticket creado: ${channel}`
      });
    } catch (err) {
      logger.error('[ticket_form] Error:', err);
      const detail = err?.rawError?.message || err?.message || 'error desconocido';
      return interaction.editReply({
        content:
          `${E.cruz} No se pudo crear el ticket: **${detail}**\n` +
          `-# Revisá que el bot tenga **Gestionar canales** en la categoría de tickets.`
      });
    }
  }
};
