import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';
import Staff from '../../../models/Staff.js';
import { estaEnBlacklistStaff } from '../../utils/gestorBlacklistStaff.js';
import { E } from '../../config/emojis.js';

const ROLE_GERENTE_STAFF = '1452684893850177587';
const ROLE_STAFF = '1512120103771050005';
const ROLE_STAFF_APRENDIZ = '1525910197934100510';
const ROLE_BAJO_COMANDO = '1528870664612614184';
const RANGO_DB = 'Staff Aprendiz';
const CHANNEL_LOGS = '1505015805891579934';
const CHANNEL_AJUSTES = '1533129012694749385';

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

            await interaction.editReply({
                content:
                    `${E.tilde} ¡<@${targetUser.id}> ha sido contratado exitosamente!\n` +
                    `Roles: <@&${ROLE_STAFF}>, <@&${ROLE_BAJO_COMANDO}> y <@&${ROLE_STAFF_APRENDIZ}>.`
            });
        } catch (error) {
            console.error('Error en /handpick:', error);
            await interaction.editReply({
                content:
                    E.cruz + ' Ocurrió un error al procesar la contratación. Revisá que el bot pueda gestionar esos roles (jerarquía).'
            });
        }
    }
};
