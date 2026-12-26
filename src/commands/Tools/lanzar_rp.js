import { ApplicationCommandOptionType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } from 'discord.js';
import Sesion from '../../../models/Session.js';
import Historial from '../../../models/Historial.js';
import { cerrarFastPassesDeGuild } from '../../utils/gestorFastPass.js';
import { bloquearSiCooldown, setCooldownSesion } from '../../utils/cooldownSesiones.js';
import { E, EMOJI_DEF } from '../../config/emojis.js';
import { esLinkServidorRoblox, rechazarLink, alLanzarSesion, reaccionesDelInicio, MINIMO_PARA_LANZAR } from '../../utils/entrenadorStaff.js';

global.coleccionSesiones = global.coleccionSesiones || new Map();

const IMAGEN_RP_DEFECTO = 'https://media.discordapp.net/attachments/1505017301089652898/1582480339526488275/Comienzo_Roleplay_Navidad_1.png?ex=6b22e72a&is=6b2195aa&hm=b1fe02374e9a273ec3b32a0dd5da0425ddaaba3fd25ff983c67d380f3a2931f0&format=webp&quality=lossless';

export default {
    data: {
        name: 'comienzo-rp',
        description: 'Liberas los accesos para una sesion oficial de Roleplay.',
        options: [
            {
                name: 'acceso',
                description: 'Pega aca el enlace del servidor privado de Roblox.',
                type: ApplicationCommandOptionType.String,
                required: true
            },
            {
                name: 'limite_velocidad',
                description: 'Selecciona el limite de velocidad de la sesion.',
                type: ApplicationCommandOptionType.String,
                required: true,
                choices: [
                    { name: '60 MPH', value: '60 MPH' },
                    { name: '65 MPH', value: '65 MPH' },
                    { name: '70 MPH', value: '70 MPH' },
                    { name: '75 MPH', value: '75 MPH' },
                    { name: '80 MPH', value: '80 MPH' },
                    { name: '85 MPH', value: '85 MPH' }
                ]
            },
            {
                name: 'peacetime',
                description: 'Selecciona el modo de Peacetime.',
                type: ApplicationCommandOptionType.String,
                required: true,
                choices: [
                    { name: 'Estricto', value: 'Estricto' },
                    { name: 'Normal', value: 'Normal' },
                    { name: 'Desactivado', value: 'Desactivado' }
                ]
            },
            {
                name: 'servicios_emergencia',
                description: 'Los servicios de emergencia estan activos?',
                type: ApplicationCommandOptionType.String,
                required: true,
                choices: [
                    { name: 'Activos', value: 'Activos' },
                    { name: 'Inactivos', value: 'Inactivos' }
                ]
            },
            {
                name: 'imagen',
                description: 'Link de la foto/banner para la apertura (opcional).',
                type: ApplicationCommandOptionType.String,
                required: false
            },
            {
                name: 'mensaje_id',
                description: 'ID del mensaje de inicio (opcional: si no lo ponés, se detecta solo la sesión abierta).',
                type: ApplicationCommandOptionType.String,
                required: false
            }
        ]
    },

    async execute(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return await interaction.reply({
                content: E.cruz + ' **No tienes permisos:** Solo el Staff puede liberar los accesos de la sesion.',
                ephemeral: true
            });
        }

        const linkCrudo = interaction.options.getString('acceso');
        const chequeoLink = esLinkServidorRoblox(linkCrudo);
        if (!chequeoLink.ok) return rechazarLink(interaction, linkCrudo, chequeoLink.motivo);

        if (await bloquearSiCooldown(interaction, 'comienzo-rp')) return;

        let idInicio = interaction.options.getString('mensaje_id');
        const linkSesion = chequeoLink.url;

        if (!idInicio) {
            try {
                const sesionAbierta = await Sesion.findOne({
                    guildId: interaction.guildId,
                    estado: { $in: ['esperando_reacciones', 'activa'] }
                }).sort({ fechaInicio: -1 }).lean();
                if (sesionAbierta?.idInicio) {
                    idInicio = sesionAbierta.idInicio;
                }
            } catch (e) {
                console.error('[lanzar] Error auto-detectando idInicio:', e?.message || e);
            }
        }

        if (!idInicio) {
            return await interaction.reply({
                content: E.cruz + ' **No hay una sesión abierta** para vincular. Primero escribí el inicio (`Iniciando Roleplay. +8 reacciones requeridas`) o pasá `mensaje_id` manualmente.',
                ephemeral: true
            });
        }

        const sesionParaLanzar = await Sesion.findOne({ idInicio }).catch(() => null);
        const reaccionesAhora = await reaccionesDelInicio(interaction.client, sesionParaLanzar || {
            idInicio,
            channelId: interaction.channelId
        });
        if (reaccionesAhora < MINIMO_PARA_LANZAR) {
            return interaction.reply({
                content: `${E.cruz} Todavía no se puede liberar. Hay **${reaccionesAhora}/${MINIMO_PARA_LANZAR}** reacciones en el inicio.`,
                ephemeral: true
            });
        }

        setCooldownSesion(interaction.guildId, 'comienzo-rp', interaction.member);

        const limite = interaction.options.getString('limite_velocidad');
        const peacetime = interaction.options.getString('peacetime');
        const serviciosEmergencia = interaction.options.getString('servicios_emergencia');
        const urlImagen = interaction.options.getString('imagen');

        let hostIdSesion = interaction.user.id;
        let coHostId = null;
        try {
            const sesionPrev = await Sesion.findOne({ idInicio }).lean();
            if (sesionPrev) {
                if (sesionPrev.hostId) hostIdSesion = sesionPrev.hostId;
                if (sesionPrev.coHostId) coHostId = sesionPrev.coHostId;
            }
        } catch (_) {}

        const coHostLine = coHostId
            ? E.jpuntderecha + ` Co-Host(s) de la sesión: <@${coHostId}>`
            : E.jpuntderecha + ` Co-Host(s) de la sesión: *Sin asignar*`;

        const infoDescripcion =
            E.dot + ` <@${hostIdSesion}> **ha liberado su sesión de Roleplay!** Asegurate de seguir todas las instrucciones del host y co-hosts antes de salir del spawn. Además, se deben respetar todas las regulaciones de <#1516590524725989437>, <#1540355602704764968> y de **Southwest Florida Comunidad 00Y4n** durante toda la sesión.\n\n` +
            E.replican + ` Los links del servidor se regenerarán a los **tres minutos** de la liberación, así que unite rápido. El reingreso ocurrirá **cada quince minutos** (según las reacciones), así que no le pidas el link al host.\n\n` +
            E.manual + ` __**Información de la sesión:**__\n` +
            E.jpuntderecha + ` Límite de Fail-Roleplay: **${limite}**\n` +
            E.jpuntderecha + ` Estado de Peacetime: **${peacetime}**\n` +
            E.jpuntderecha + ` Servicios de emergencia: **${serviciosEmergencia}**\n` +
            `${coHostLine}\n\n` +
            E.warn + ` __Cualquier compartición no autorizada del link resultará en un **ban inmediato** del servidor__.`;

        const embedRelease = new EmbedBuilder()
            .setTitle(E.a2alas + ' Southwest Florida Comunidad 00Y4n — __*Sesión de Roleplay Liberada*__ ' + E.a2alas)
            .setDescription(infoDescripcion)
            .setColor('#74d4fc');

        if (urlImagen) {
            embedRelease.setImage(urlImagen);
        } else {
            embedRelease.setImage(IMAGEN_RP_DEFECTO);
        }

        const fila = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('verificar_voto_swfl')
                .setLabel('Link de la Sesion')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(EMOJI_DEF.hyperlink.id)
        );

        await interaction.reply({ content: 'Liberando accesos de Roleplay...', ephemeral: true });

        const msgRelease = await interaction.channel.send({
            content: '@everyone <@&1503763201274413056>',
            embeds: [embedRelease],
            components: [fila]
        });

        global.coleccionSesiones.set(msgRelease.id, {
            idInicio,
            linkSesion,
            limite,
            peacetime,
            serviciosEmergencia,
            coHostId,
            guildId: interaction.guildId,
            tipo: 'rp'
        });

        try {
            const n = await cerrarFastPassesDeGuild(interaction.client, interaction.guildId, null);
            if (n > 0) console.log(`[lanzar] FastPass cerrado: ${n} mensaje(s)`);
        } catch (e) {
            console.error('[lanzar] Error cerrando FastPass:', e?.message || e);
        }

        try {
            await Sesion.findOneAndUpdate(
                { idInicio },
                {
                    $set: {
                        idLanzamiento: msgRelease.id,
                        linkSesion,
                        limiteVelocidad: limite,
                        peacetime,
                        imagen: urlImagen || IMAGEN_RP_DEFECTO,
                        estado: 'activa',
                        fechaLanzamiento: new Date(),
                        hostId: hostIdSesion,
                        ...(coHostId ? { coHostId } : {})
                    }
                },
                { upsert: true, new: true }
            );

            await Historial.create({
                evento: 'SESION_LANZADA_RP',
                mensajeId: msgRelease.id,
                idInicio,
                hostId: interaction.user.id,
                hostTag: interaction.user.tag,
                tipo: 'rp',
                detalles: { linkSesion, limite, peacetime, serviciosEmergencia, coHostId },
                guildId: interaction.guildId
            });
        } catch (error) {
            console.error('Error al guardar comienzo de Roleplay en MongoDB:', error);
        }

        await alLanzarSesion(interaction.client, idInicio).catch((e) => {
            console.error('[entrenador] lanzar rp:', e?.message || e);
        });
    }
};
