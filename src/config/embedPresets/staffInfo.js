import {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder
} from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E, EMOJI_DEF } from '../emojis.js';

function optEmoji(key) {
  const d = EMOJI_DEF[key];
  if (!d?.id) return undefined;
  return { id: d.id, name: d.name, animated: !!d.animated };
}

export default {
  id: 'staff_info',
  label: 'Staff Información',
  description: 'Manual rápido Staff / Bajo Comando',

  build() {
    const main = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle('Southwest Florida 00Y4n - __Staff Información__')
      .setDescription(
        `Manual del staff de **Southwest Florida Comunidad 00Y4n**.\n` +
          `Normas, canales, comandos de sesión y los textos que se dicen en el juego. No se inventa un paso ni se cambia una regla en medio de la sesión.\n\n` +
          `*Elegí una sección en el menú.*\n` +
          `-# Ante la duda: chat-staff, antes de improvisar.`
      );

    const menu = new StringSelectMenuBuilder()
      .setCustomId('embed_staff_info_menu')
      .setPlaceholder('Manual de Staff 00Y4n')
      .addOptions(
        { label: 'Normas del staff', value: 'normas', description: 'Lo que no se puede hacer', emoji: optEmoji('warn') },
        { label: 'Canales de staff', value: 'canales', description: 'Dónde se habla cada cosa', emoji: optEmoji('msj') },
        { label: 'Comandos de sesión', value: 'comandos_sesion', description: 'Inicio, liberación, reingreso y cierre', emoji: optEmoji('auto') },
        { label: 'Formatos de sesión', value: 'formatos', description: 'Textos que se dicen en el juego', emoji: optEmoji('manual') },
        { label: 'Alto Comando', value: 'alto_comando', description: 'Strike, suspensión y cierre forzado', emoji: optEmoji('corona') },
        { label: 'Vehículos en sesión', value: 'vehiculos', description: 'Qué se puede usar al hostear', emoji: optEmoji('auto') },
        { label: 'Moderación', value: 'moderacion', emoji: optEmoji('warn') },
        { label: 'Cuotas', value: 'cuotas', emoji: optEmoji('tilde') },
        { label: 'Comandos de SWFL', value: 'comandos_swfl', emoji: optEmoji('manual') },
        { label: 'Roles staff', value: 'roles_staff', emoji: optEmoji('corona') }
      );

    return {
      embeds: [main],
      components: [new ActionRowBuilder().addComponents(menu)]
    };
  }
};
