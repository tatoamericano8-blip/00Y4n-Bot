import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

/**
 * Panel de verificación Bloxlink.
 * Mismo customId que el botón verificar_bloxlink_swfl: la verificación no cambia.
 */
export default {
  id: 'verificacion_bloxlink',
  label: 'Verificación Bloxlink',
  description: 'Panel para vincular Roblox y recibir el rol Ciudadano.',

  build() {
    const embed = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(E.anubes + ' Southwest Florida 00Y4n — Verificación ' + E.anubes)
      .setDescription(
        [
          E.logo + ' Bienvenido a **Southwest Florida 00Y4n**.',
          '',
          E.dot + ' Para acceder al resto del servidor tenés que **vincular tu cuenta de Roblox** con Bloxlink y luego apretar el botón de abajo.',
          '',
          '**Pasos:**',
          E.uno + '. Abrí [blox.link](https://blox.link) e iniciá sesión con Discord.',
          E.dos + '. Entrá a **Verification**, seleccioná este servidor y vinculá tu Roblox (juego o código).',
          E.tres + '. Volvé acá y apretá **Verificar con Bloxlink**.',
          '',
          E.flechareplica + ' Si ya estás vinculado, el botón te da el rol **Ciudadano** al instante.'
        ].join('\n')
      )
      .setFooter({ text: '00Y4n · Verificación con Bloxlink' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('verificar_bloxlink_swfl')
        .setLabel('Verificar con Bloxlink')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setLabel('Necesito ayuda')
        .setStyle(ButtonStyle.Link)
        .setURL('https://blox.link/support')
    );

    return { embeds: [embed], components: [row] };
  }
};
