import { EmbedBuilder } from 'discord.js';
import Sesion from '../../../models/Session.js';
import { estaBarredEnSesion } from '../../utils/gestorSessionBarGate.js';
import { E } from '../../config/emojis.js';
import { crearEmbedEnlaceSesion } from '../../utils/embedEnlaceSesion.js';

export default {
    name: 'verificar_reinvite_meet_swfl', // Mismo customId que el botón del Meet

    async execute(interaction) {
        // Frenamos los 3 segundos de Discord de una
        await interaction.deferReply({ ephemeral: true });
        // Comprobar la blacklist de la sesión asociada a este mensaje.
        let sesionDoc = await Sesion.findOne({ 'reinvitaciones.idMensaje': interaction.message.id }).lean().catch(() => null);
        if (!sesionDoc) {
            sesionDoc = await Sesion.findOne({
                guildId: interaction.guildId,
                estado: { $in: ['esperando_reacciones', 'activa'] }
            }).sort({ fechaInicio: -1 }).lean().catch(() => null);
        }
        if (estaBarredEnSesion(sesionDoc, interaction.user.id)) {
            const embedBloqueo = new EmbedBuilder()
                .setColor('#ed4245')
                .setTitle(`${E.cruz || '❌'} Acceso denegado`)
                .setDescription('No podés obtener el enlace ni volver a ingresar a esta sesión porque estás en la **blacklist de la sesión**. Si creés que es un error, contactá al Staff.')
                .setTimestamp();
            return interaction.editReply({ embeds: [embedBloqueo] });
        }


        global.coleccionReinvitesMeet = global.coleccionReinvitesMeet || new Map();
        
        // Buscamos el link de Roblox guardado en este mensaje de Car Meet
        const linkReal = global.coleccionReinvitesMeet.get(interaction.message.id);

        // ❌ CASO DE ERROR: Si las re-invitaciones expiraron o el bot se reinició
        if (!linkReal) {
            const embedError = new EmbedBuilder()
                .setTitle(`${E.cruz || '❌'} Error de Sincronización`)
                .setDescription('Las re-invitaciones para esta tanda de Car Meet han expirado o el bot se reinició.\n\n*Espera a que el Staff mande un nuevo aviso.*')
                .setColor('#ff4a4a'); // Rojo para alertas de error

            return await interaction.editReply({ embeds: [embedError] });
        }

        const embedExito = crearEmbedEnlaceSesion({ link: linkReal, tipo: 'reinvite_meet' });
        await interaction.editReply({ embeds: [embedExito] });
    }
};
