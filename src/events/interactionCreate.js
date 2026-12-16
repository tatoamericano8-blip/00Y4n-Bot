import { Events, MessageFlags, EmbedBuilder } from 'discord.js';
import { logger } from '../utils/logger.js';
import { getGuildConfig } from '../services/guildConfig.js';
import { handleInteractionError, createError, ErrorTypes } from '../utils/errorHandler.js';
import { MessageTemplates } from '../utils/messageTemplates.js';
import { InteractionHelper } from '../utils/interactionHelper.js';
import { createInteractionTraceContext, runWithTraceContext } from '../utils/traceContext.js';
import { validateChatInputPayloadOrThrow } from '../utils/commandInputValidation.js';
import { logComandoUsado } from '../utils/logComandoUsado.js';
import { registrarComandoSesion } from '../utils/logSesionArchivo.js';
import { enforceAbuseProtection, formatCooldownDuration } from '../utils/abuseProtection.js';
import Sesion from '../../models/Session.js';
import {
  obtenerSesionPorIdInicio,
  obtenerSesionEnCurso,
  estaBarredEnSesion,
  requiereReaccionEnSesion
} from '../utils/gestorSessionBarGate.js';
import { PRIMARIO } from '../utils/colores.js';
import { crearEmbedEnlaceSesion } from '../utils/embedEnlaceSesion.js';

function withTraceContext(context = {}, traceContext = {}) {
  return {
    traceId: traceContext.traceId,
    guildId: context.guildId || traceContext.guildId,
    userId: context.userId || traceContext.userId,
    command: context.commandName || traceContext.command,
    ...context
  };
}

export default {
  name: Events.InteractionCreate,
  async execute(interaction, client) {
    const interactionTraceContext = createInteractionTraceContext(interaction);
    interaction.traceContext = interactionTraceContext;
    interaction.traceId = interactionTraceContext.traceId;

    return runWithTraceContext(interactionTraceContext, async () => {
      try {
        InteractionHelper.patchInteractionResponses(interaction);

        if (interaction.isChatInputCommand()) {
          try {
            logger.info(`Command executed: /${interaction.commandName} by ${interaction.user.tag}`, {
              event: 'interaction.command.received',
              traceId: interactionTraceContext.traceId,
              guildId: interaction.guildId,
              userId: interaction.user?.id,
              command: interaction.commandName
            });

            // NO diferir globalmente sin ephemeral: si se hace defer público,
            // los reply({ ephemeral: true }) del comando se convierten en editReply
            // público y todo el mundo ve mensajes que debían ser solo del ejecutor.
            // Cada comando gestiona su propio deferReply({ flags: Ephemeral }) o reply.

            validateChatInputPayloadOrThrow(interaction, withTraceContext({
              type: 'command_input_validation',
              commandName: interaction.commandName
            }, interactionTraceContext));

            const command = client.commands.get(interaction.commandName);

            if (!command) {
              throw createError(
                `No command matching ${interaction.commandName} was found.`,
                ErrorTypes.CONFIGURATION,
                'Sorry, that command does not exist.',
                withTraceContext({ commandName: interaction.commandName }, interactionTraceContext)
              );
            }

            const abuseProtection = await enforceAbuseProtection(interaction, command, interaction.commandName);
            if (!abuseProtection.allowed) {
              const formattedCooldown = formatCooldownDuration(abuseProtection.remainingMs);
              throw createError(
                `Risky command cooldown active for ${interaction.commandName}`,
                ErrorTypes.RATE_LIMIT,
                `This command is on cooldown. Please wait ${formattedCooldown} before trying again.`,
                withTraceContext({
                  commandName: interaction.commandName,
                  subtype: 'command_cooldown',
                  expected: true,
                  cooldownMs: abuseProtection.remainingMs,
                  cooldownWindowMs: abuseProtection.policy?.windowMs,
                  cooldownMaxAttempts: abuseProtection.policy?.maxAttempts
                }, interactionTraceContext)
              );
            }

            let guildConfig = null;
            if (interaction.guild) {
              try {
                guildConfig = await Promise.race([
                  getGuildConfig(client, interaction.guild.id, interactionTraceContext),
                  new Promise((_, rej) => setTimeout(() => rej(new Error('getGuildConfig timeout')), 2500))
                ]);
              } catch (cfgErr) {
                logger.warn(`getGuildConfig lento/falló (/ ${interaction.commandName}): ${cfgErr?.message || cfgErr}`);
                guildConfig = null;
              }
              if (guildConfig?.disabledCommands?.[interaction.commandName]) {
                throw createError(
                  `Command ${interaction.commandName} is disabled in this guild`,
                  ErrorTypes.CONFIGURATION,
                  'This command has been disabled for this server.',
                  withTraceContext({ commandName: interaction.commandName, guildId: interaction.guild.id }, interactionTraceContext)
                );
              }
            }

            await command.execute(interaction, guildConfig, client);
            logComandoUsado(client, interaction, { ok: true }).catch(() => null);
            registrarComandoSesion(interaction, { ok: true }).catch(() => null);
          } catch (error) {
            logComandoUsado(client, interaction, { ok: false, error }).catch(() => null);
            registrarComandoSesion(interaction, { ok: false, error }).catch(() => null);
            await handleInteractionError(interaction, error, withTraceContext({
              type: 'command',
              commandName: interaction.commandName
            }, interactionTraceContext));
          }

        } else if (interaction.isAutocomplete()) {
          try {
            const command = client.commands?.get(interaction.commandName);
            if (command && typeof command.autocomplete === 'function') {
              await command.autocomplete(interaction);
            } else {
              await interaction.respond([]);
            }
          } catch (error) {
            logger.error('Error en autocomplete:', { error: error.message, commandName: interaction.commandName });
            try { await interaction.respond([]); } catch (_) {}
          }

        } else if (interaction.isButton()) {
          if (interaction.customId === 'verificar_voto_swfl') {
            let sesion = global.coleccionSesiones?.get(interaction.message.id);
            if (!sesion) {
              try {
                sesion = await Sesion.findOne({
                  $or: [
                    { idLanzamiento: interaction.message.id },
                    { idInicio: interaction.message.id },
                    { 'reinvitaciones.idMensaje': interaction.message.id }
                  ]
                });
                if (sesion && global.coleccionSesiones) {
                  global.coleccionSesiones.set(interaction.message.id, {
                    idInicio: sesion.idInicio,
                    linkSesion: sesion.linkSesion,
                    guildId: sesion.guildId,
                    tipo: sesion.tipo
                  });
                }
              } catch (dbErr) {
                logger.error(`Error consultando MongoDB en verificar_voto_swfl: ${dbErr.message}`);
              }
            }
            if (!sesion) {
              return await interaction.reply({
                content: '**Error:** No se encontraron los registros de esta sesion activa.',
                flags: MessageFlags.Ephemeral
              });
            }

            let sesionDoc = null;
            try {
              sesionDoc =
                (await obtenerSesionPorIdInicio(sesion.idInicio)) ||
                (await obtenerSesionEnCurso(interaction.guildId));
              if (sesionDoc?.linkSesion) {
                sesion.linkSesion = sesion.linkSesion || sesionDoc.linkSesion;
                sesion.idInicio = sesion.idInicio || sesionDoc.idInicio;
              }
            } catch (e) {
              logger.error(`Error resolviendo sesion bar/gate: ${e.message}`);
            }

            if (!sesion.idInicio && !sesionDoc?.idInicio) {
              return await interaction.reply({
                content: '**Error:** No se encontro el mensaje de inicio asociado a esta sesion.',
                flags: MessageFlags.Ephemeral
              });
            }

            const idInicio = sesion.idInicio || sesionDoc?.idInicio;
            const linkSesion = sesion.linkSesion || sesionDoc?.linkSesion;

            if (estaBarredEnSesion(sesionDoc, interaction.user.id)) {
              const embedBlacklist = new EmbedBuilder()
                .setColor('#ed4245')
                .setTitle('⛔ Acceso denegado')
                .setDescription('No podés obtener el enlace ni volver a ingresar a esta sesión porque estás en la **blacklist de la sesión**. Si creés que es un error, contactá al Staff.')
                .setTimestamp();
              return await interaction.reply({
                embeds: [embedBlacklist],
                flags: MessageFlags.Ephemeral
              });
            }

            try {
              if (requiereReaccionEnSesion(sesionDoc)) {
                const msgInicio = await interaction.channel.messages.fetch(idInicio);
                let haVotado = false;
                for (const reaction of msgInicio.reactions.cache.values()) {
                  const usuariosQueVotaron = await reaction.users.fetch();
                  if (usuariosQueVotaron.has(interaction.user.id)) {
                    haVotado = true;
                    break;
                  }
                }
                if (!haVotado) {
                  return await interaction.reply({
                    content: '**No has votado!** Primero debes dejar tu reaccion en el mensaje de inicio.',
                    flags: MessageFlags.Ephemeral
                  });
                }
              }

              if (!linkSesion) {
                return await interaction.reply({
                  content: '**Error:** No se encontro el enlace de esta sesion.',
                  flags: MessageFlags.Ephemeral
                });
              }

              const embedLink = crearEmbedEnlaceSesion({ link: linkSesion, tipo: 'sesion' });
              return await interaction.reply({ embeds: [embedLink], flags: MessageFlags.Ephemeral });
            } catch (error) {
              logger.error(`Error al verificar voto: ${error.message}`);
              return await interaction.reply({
                content: '**Error interno:** No se pudo comprobar tu voto.',
                flags: MessageFlags.Ephemeral
              });
            }
          }

          const customIdRaw = interaction.customId;
          let button = null;
          let args = [];

          if (client.buttons.has(customIdRaw)) {
            button = client.buttons.get(customIdRaw);
            args = [];
          } else if (customIdRaw.split('_').length >= 4) {
            const parts = customIdRaw.split('_');
            const buttonType = parts.slice(0, 3).join('_');
            button = client.buttons.get(buttonType);
            if (button) args = parts.slice(3);
          }
          if (!button && customIdRaw.includes(':')) {
            const [customId, ...colonArgs] = customIdRaw.split(':');
            button = client.buttons.get(customId);
            args = colonArgs;
          }
          if (!button && customIdRaw.includes('_')) {
            const parts = customIdRaw.split('_');
            const buttonType2 = parts.slice(0, 2).join('_');
            button = client.buttons.get(buttonType2) || client.buttons.get(parts[0]);
            if (button) args = parts.slice(parts.length > 2 ? 2 : 1);
          }

          if (button) {
            try {
              await button.execute(interaction, client, args);
              return;
            } catch (error) {
              logger.error(`Error ejecutando boton ${interaction.customId}:`, {
                message: error.message,
                stack: error.stack
              });
              await handleInteractionError(interaction, error, withTraceContext({
                type: 'button',
                customId: interaction.customId,
                handler: 'general'
              }, interactionTraceContext));
              return;
            }
          }
          return;

        } else if (interaction.isStringSelectMenu()) {
          const [customId, ...args] = interaction.customId.split(':');
          const selectMenu = client.selectMenus.get(customId) || client.selectMenus.get(interaction.customId);
          if (!selectMenu) {
            if (!interaction.customId.includes(':')) return;
            throw createError(
              `No select menu handler found for ${customId}`,
              ErrorTypes.CONFIGURATION,
              'This select menu is not available.',
              withTraceContext({ customId }, interactionTraceContext)
            );
          }
          try {
            await selectMenu.execute(interaction, client, args);
          } catch (error) {
            await handleInteractionError(interaction, error, withTraceContext({
              type: 'select_menu',
              customId: interaction.customId
            }, interactionTraceContext));
          }

        } else if (interaction.isModalSubmit()) {
          if (interaction.customId.startsWith('app_modal_')) {
            return;
          }
          if (interaction.customId.startsWith('jtc_')) {
            return;
          }
          const [customId, ...args] = interaction.customId.split(':');
          const modal = client.modals.get(customId) || client.modals.get(interaction.customId);
          if (!modal) {
            if (!interaction.customId.includes(':')) return;
            throw createError(
              `No modal handler found for ${customId}`,
              ErrorTypes.CONFIGURATION,
              'This form is not available.',
              withTraceContext({ customId }, interactionTraceContext)
            );
          }
          try {
            await modal.execute(interaction, client, args);
          } catch (error) {
            await handleInteractionError(interaction, error, withTraceContext({
              type: 'modal',
              customId: interaction.customId,
              handler: 'general'
            }, interactionTraceContext));
          }
        }
      } catch (error) {
        logger.error('Unhandled error in interactionCreate:', {
          event: 'interaction.unhandled_error',
          message: error?.message,
          stack: error?.stack,
          traceId: interactionTraceContext.traceId
        });
        try {
          const ephemeralErrorMessage = {
            embeds: [MessageTemplates.ERRORS.DATABASE_ERROR('processing your interaction')],
            flags: MessageFlags.Ephemeral
          };
          if (interaction.deferred) {
            await interaction.editReply({ embeds: ephemeralErrorMessage.embeds });
          } else if (interaction.replied) {
            await interaction.followUp(ephemeralErrorMessage);
          } else {
            await interaction.reply(ephemeralErrorMessage);
          }
        } catch (replyError) {
          logger.error('Failed to send fallback error response:', { error: replyError });
        }
      }
    });
  }
};
