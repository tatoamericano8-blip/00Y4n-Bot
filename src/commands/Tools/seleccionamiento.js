import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';
import Staff from '../../../models/Staff.js';
import { estaEnBlacklistStaff } from '../../utils/gestorBlacklistStaff.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../../config/emojis.js';
import { programarRefreshClasificacion } from '../../utils/clasificacionStaffLive.js';

const ROLE_GERENTE_STAFF = '1452684893850177587';
const ROLE_STAFF = '1512120103771050005';
const ROLE_STAFF_APRENDIZ = '1525910197934100510';
const ROLE_BAJO_COMANDO = '1528870664612614184';
const RANGO_DB = 'Staff Aprendiz';
const CHANNEL_LOGS = '1505015805891579934';
const CHANNEL_AJUSTES = '1533129012694749385';
const CANAL_CHECKPOINT = '1587509366536413397';
const LINK_MANUAL = 'https://00y4ninformacion.grok.me/manual';
const LINK_HANDBOOK = 'https://00y4ninformacion.grok.me/handbook';

const CANALES_STAFF = [
    ['1513263651757359134', 'staff-info'],
    ['1529270597438275775', 'formatos para sesiones'],
    ['1505015531793678466', 'anuncios staff'],
    ['1533129203652886678', 'staff aprendiz entrenamiento'],
    ['1505016127976116295', 'staff cuotas']
];

export default {
    data: new SlashCommandBuilder()
        .setName('handpick')
        .setDescription('Recluta directamente a un usuario para ingresar al equipo de Staff.')
        .addUserOption(opt =>
            opt.setName('usuario')
                .setDescription('El usuario a contratar.')
                .setRequired(true)),

    async execute(interaction) {
        if (
            !interaction.member.roles.cache.has(ROLE_GERENTE_STAFF) &&
            !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
        ) {
            return interaction.reply({
                content:
                    E.cruz + ' **Permisos insuficientes:** Solo **Gerente de Staff** puede contratar personal.',
                flags: MessageFlags.Ephemeral
            });
        }

        const targetUser = interaction.options.getUser('usuario');
        const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

        if (!targetMember) {
            return interaction.reply({
                content: E.cruz + ' El usuario no se encuentra en el servidor.',
                flags: MessageFlags.Ephemeral
            });
        }

        const enBlacklist = await estaEnBlacklistStaff(interaction.guildId, targetUser.id);
        if (enBlacklist) {
            return interaction.reply({
                content:
                    `🚨 **No se puede contratar a <@${targetUser.id}>.**\n` +
                    `Está en la **blacklist de Staff** (fue destituido con blacklist activa).\n` +
                    `Solo Alto Comando puede revisar el caso manualmente.`,
                flags: MessageFlags.Ephemeral
            });
        }

        await interaction.deferReply();

        try {
            await targetMember.roles.add([ROLE_STAFF, ROLE_STAFF_APRENDIZ, ROLE_BAJO_COMANDO]);

            let staffData = await Staff.findOne({
                guildId: interaction.guildId,
                userId: targetUser.id
            });

            if (staffData) {
                staffData.estado = 'ACTIVO';
                staffData.rango = RANGO_DB;
                staffData.ingreso = new Date();
                staffData.aprendizDesde = new Date();
                staffData.cuotas.sesionesMeta = 3;
                staffData.despido = undefined;
                await staffData.save();
            } else {
                staffData = await Staff.create({
                    userId: targetUser.id,
                    guildId: interaction.guildId,
                    rango: RANGO_DB,
                    estado: 'ACTIVO',
                    cuotas: { sesionesMeta: 3, horasMeta: 3 },
                    aprendizDesde: new Date()
                });
            }

            // Actualiza la clasificación semanal para incluir al nuevo Staff.
            // El ranking filtra por el registro activo y el rol general de Staff,
            // ambos ya creados/asignados en este punto.
            programarRefreshClasificacion(interaction.client, interaction.guildId);

            const embedLog = new EmbedBuilder()
                .setTitle(E.lista + ' Nuevo Reclutamiento – Staff')
                .setColor('#57f287')
                .setDescription(
                    `> **Usuario contratado:** <@${targetUser.id}> (\`${targetUser.id}\`)\n` +
                    `> **Roles asignados:** <@&${ROLE_STAFF}> + <@&${ROLE_BAJO_COMANDO}> + <@&${ROLE_STAFF_APRENDIZ}>\n` +
                    `> **Rango en sistema:** \`${RANGO_DB}\`\n` +
                    `> **Reclutado por:** <@${interaction.user.id}>\n` +
                    `> **Fecha de ingreso:** <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setThumbnail(targetUser.displayAvatarURL())
                .setTimestamp();

            const logsChannel =
                interaction.guild.channels.cache.get(CHANNEL_LOGS) ||
                (await interaction.guild.channels.fetch(CHANNEL_LOGS).catch(() => null));
            const ajustesChannel =
                interaction.guild.channels.cache.get(CHANNEL_AJUSTES) ||
                (await interaction.guild.channels.fetch(CHANNEL_AJUSTES).catch(() => null));
            if (logsChannel) await logsChannel.send({ embeds: [embedLog] }).catch(() => null);
            if (ajustesChannel) await ajustesChannel.send({ embeds: [embedLog] }).catch(() => null);

            const vence = Math.floor((Date.now() + 14 * 24 * 60 * 60 * 1000) / 1000);
            const canales = CANALES_STAFF.map(([id, nombre]) => `> <#${id}> — ${nombre}`).join('\n');
            let mdOk = true;
            try {
                await targetUser.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(PRIMARIO)
                            .setTitle('Entraste al staff')
                            .setDescription(
                                `Quedaste como **Staff Aprendiz** en **${interaction.guild.name}**.\n` +
                                `Te incorporó <@${interaction.user.id}>.\n\n` +
                                `**Roles:** <@&${ROLE_STAFF}>, <@&${ROLE_BAJO_COMANDO}> y <@&${ROLE_STAFF_APRENDIZ}>.\n\n` +
                                `**Cómo tenés que actuar**\n` +
                                `Observás, asistís y practicás con alguien del staff encima. No das un strike, un ban ni una excepción por tu cuenta.\n` +
                                `En la sesión seguís al host. El cartel de arriba se pone con \`bannersay\`: velocidad máxima, peacetime y lo demás. No inventes un aviso.\n` +
                                `Para abrir no hay comando. Se escribe, por ejemplo: \`Iniciando Roleplay. +8 reacciones requeridas\`. Para cerrar: \`Roleplay concluida.\` y, si hace falta, una nota. Carmeet usa la misma forma. Los textos armados están en formatos y empiezan con \`bannersay green\`.\n` +
                                `El checkpoint es solo de roleplay, en <#${CANAL_CHECKPOINT}>. Se revisa la patente (puede ser una palabra), que el auto corresponda al tier y que esté bien tuneado. No se usa en carmeets.\n\n` +
                                `Antes de hostear, leé el Manual entero. No alcanza con este mensaje.`
                            )
                            .setFooter({ text: 'Southwest Florida Comunidad 00Y4n' })
                            .setTimestamp(),
                        new EmbedBuilder()
                            .setColor(PRIMARIO)
                            .setTitle('Plazo, cuota y canales')
                            .setDescription(
                                `Tenés **14 días**, hasta el <t:${vence}:D> (<t:${vence}:R>).\n` +
                                `En ese plazo tenés que terminar la evaluación de Junior Staff. Esa es la cuota del Aprendiz, no una meta de horas.\n` +
                                `Si se vence y seguís siendo Aprendiz, el bot te saca del staff y te explica por qué. No es blacklist.\n\n` +
                                `**Cuota del resto del staff**\n` +
                                `Depende del rol. 1 punto = 1 hora y 0.5 = 30 minutos. Se aprueba hosteando las horas del rango, o co-hosteando las horas del rango. Del Coordinador para arriba también pide 1 hora de supervisión en la vía de co-host. Equipo de Propietarios está exento.\n\n` +
                                `**Evaluación**\n` +
                                `Está en el canal de entrenamiento. Para empezarla tenés que haber cerrado una sesión de más de **90 minutos** con más de **12 reacciones**. El cuestionario llega por MD y se responde escribiendo ahí. Alto Comando lo revisa. No asciende solo.\n\n` +
                                `**Canales**\n${canales}\n\n` +
                                `**Manual**\n` +
                                `[Manual de staff](${LINK_MANUAL}) · [Handbook](${LINK_HANDBOOK})\n` +
                                `Leelos antes de tomar una sesión. Ahí está cómo se hostea, cómo se modera y cómo se cierra.`
                            )
                            .setFooter({ text: 'Southwest Florida Comunidad 00Y4n' })
                    ]
                });
            } catch (_) {
                mdOk = false;
            }

            await interaction.editReply({
                content:
                    `${E.tilde} ¡<@${targetUser.id}> ha sido contratado exitosamente!\n` +
                    `Roles: <@&${ROLE_STAFF}>, <@&${ROLE_BAJO_COMANDO}> y <@&${ROLE_STAFF_APRENDIZ}>.`
            });
            if (!mdOk) {
                await interaction.followUp({
                    content: E.cruz + ' El contrato quedó hecho, pero no le llegó el MD. Tiene los mensajes privados cerrados.',
                    flags: MessageFlags.Ephemeral
                }).catch(() => null);
            }
        } catch (error) {
            console.error('Error en /handpick:', error);
            await interaction.editReply({
                content:
                    E.cruz + ' Ocurrió un error al procesar la contratación. Revisá que el bot pueda gestionar esos roles (jerarquía).'
            });
        }
    }
};
