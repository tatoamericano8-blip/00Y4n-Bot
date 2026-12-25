import { ApplicationCommandOptionType, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import Sesion from '../../../models/Session.js';
import Historial from '../../../models/Historial.js';
import { puedeUsarSesiones } from '../../utils/gestorSesionesRestricciones.js';
import { bloquearSiCooldown, setCooldownSesion } from '../../utils/cooldownSesiones.js';
import { iniciarLogSesion } from '../../utils/logSesionArchivo.js';
import { marcarCanalSesionActiva } from '../../utils/canalSesionEmoji.js';
import { alIniciarSesion, MINIMO_PARA_LANZAR } from '../../utils/entrenadorStaff.js';
import { E, EMOJI_DEF } from '../../config/emojis.js';

const IMAGEN_INICIO_RP =
    'https://media.discordapp.net/attachments/1505017301089652898/1582480415321489518/Inicio_Roleplay_Navidad_1.png?ex=6b22e73c&is=6b2195bc&hm=4997a3c6fcd0a8ed442c5250a69a8760e6bc99e3beea465a7af97e5a1a8d6290&format=webp&quality=lossless';
const IMAGEN_INICIO_MEET =
    'https://media.discordapp.net/attachments/1505017301089652898/1582480414663114823/Inicio_Carmeet_Navidad_1.png?ex=6b22e73b&is=6b2195bb&hm=18ab13dea149b76bd184c9c5c2318fe074396559c4f6c500bd8366e0c21eb21e&format=webp&quality=lossless';

global.coleccionStartups = global.coleccionStartups || new Map();

export default {
    data: {
        name: 'inicio',
        description: 'Lanza un inicio de sesión de Roleplay o Car Meet para SWFL.',
        options: [
            {
                name: 'tipo',
                description: '¿Qué tipo de sesión vas a iniciar?',
                type: ApplicationCommandOptionType.String,
                required: true,
                choices: [
                    { name: 'Roleplay', value: 'rp' },
                    { name: 'Car Meet', value: 'meet' }
                ]
            },
            {
                name: 'reacciones',
                description: 'Cantidad de reacciones necesarias para abrir.',
                type: ApplicationCommandOptionType.Integer,
                required: true
            }
        ]
    },

    async execute(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return await interaction.reply({
                content: `${E.cruz || '❌'} **No tienes permisos:** Solo el Staff autorizado puede iniciar sesiones.`,
                ephemeral: true
            });
        }

        const check = await puedeUsarSesiones(interaction.guildId, interaction.user.id);
        if (!check.ok) {
            if (check.razon === 'blacklist') {
                return interaction.reply({
                    content: 'Estás en la blacklist permanente de sesiones. No puedes iniciar ni participar.',
                    ephemeral: true
                });
            }
            const hasta = check.hasta ? `<t:${Math.floor(new Date(check.hasta).getTime() / 1000)}:R>` : 'pronto';
            return interaction.reply({
                content: `Estás suspendido de sesiones hasta ${hasta}. Motivo: ${check.motivo || '-'}`,
                ephemeral: true
            });
        }

        if (await bloquearSiCooldown(interaction, 'inicio_swfl')) return;
        setCooldownSesion(interaction.guildId, 'inicio_swfl', interaction.member);

        const tipo = interaction.options.getString('tipo');
        const reacciones = Math.max(
            MINIMO_PARA_LANZAR,
            interaction.options.getInteger('reacciones') || MINIMO_PARA_LANZAR
        );

        const idTildeNaranja = EMOJI_DEF.tilde.id;

        const esRP = tipo === 'rp';
        const titulo = esRP
            ? E.a2alas + ' Southwest Florida Comunidad 00Y4n — __*Inicio de Roleplay*__ ' + E.a2alas
            : E.a2alas + ' Southwest Florida Comunidad 00Y4n — __*Inicio de Car Meet*__ ' + E.a2alas;

        const embed = new EmbedBuilder()
            .setTitle(titulo)
            .setDescription(
                E.dot + ` <@${interaction.user.id}> **está hosteando una sesión de ${esRP ? 'Roleplay' : 'Car Meet'}!** Antes de unirte, asegurate de que la privacidad de tu cuenta esté en **'Everyone'**. Al unirte, confirmás que leíste todas las regulaciones del servidor (<#1451942179877687399>). Cuando la sesión se libere, el host enviará otro mensaje con una notificación.\n\n` +
                    E.flecha + ` Por favor sé paciente mientras el staff configura todo. Hay numerosos factores en la preparación de una sesión para garantizar la máxima calidad de roleplay.\n\n` +
                    E.replican + ` Para que el host comience a configurar y la sesión inicie, necesitamos __**${reacciones}+**__ reacciones. Una vez alcanzada la meta, se liberará el acceso anticipado.`
            )
            .setColor('#74d4fc');

        embed.setImage(esRP ? IMAGEN_INICIO_RP : IMAGEN_INICIO_MEET);

        await interaction.reply({ content: `Lanzando Startup de ${esRP ? 'Roleplay' : 'Car Meet'}...`, ephemeral: true });
        const msg = await interaction.channel.send({ content: '@everyone', embeds: [embed] });

        try {
            await msg.react(idTildeNaranja);
        } catch (e) {
            console.error('Error al agregar reacción inicial:', e);
        }

        try {
            const imagenGuardada = esRP ? IMAGEN_INICIO_RP : IMAGEN_INICIO_MEET;
            const sesionData = await Sesion.create({
                idInicio: msg.id,
                hostId: interaction.user.id,
                tipo,
                reaccionesRequeridas: reacciones,
                imagen: imagenGuardada,
                estado: 'esperando_reacciones',
                guildId: interaction.guildId,
                channelId: interaction.channelId,
                reacciones: []
            });

            global.coleccionStartups.set(msg.id, {
                hostId: interaction.user.id,
                reaccionesRequeridas: reacciones,
                tipo,
                imagen: imagenGuardada,
                sesionId: sesionData._id
            });

            iniciarLogSesion({
                guildId: interaction.guildId,
                idInicio: msg.id,
                hostId: interaction.user.id,
                tipo,
                fechaInicio: new Date()
            });

            await marcarCanalSesionActiva(interaction.channel);

            await alIniciarSesion(interaction.client, sesionData, interaction.member).catch((e) => {
                console.error('[entrenador] inicio:', e?.message || e);
            });

            await Historial.create({
                evento: 'STARTUP_INICIADO',
                idInicio: msg.id,
                mensajeId: msg.id,
                hostId: interaction.user.id,
                hostTag: interaction.user.tag,
                tipo,
                detalles: { reaccionesRequeridas: reacciones, imagen: imagenGuardada },
                guildId: interaction.guildId
            });
        } catch (error) {
            console.error('Error al guardar Startup en MongoDB:', error);
        }
    }
};
