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
          'Para entrar, tu Discord tiene que estar vinculado a tu **usuario de Roblox** con Bloxlink.',
          '',
          '**Pasos**',
          E.uno + '. Abrí [blox.link](https://blox.link) e iniciá sesión con Discord.',
          E.dos + '. En **Verification**, elegí este servidor y vinculá tu Roblox.',
          E.tres + '. Volvé acá y apretá **Verificar con Bloxlink**.',
          '',
          E.flechareplica + ' Si ya estabas vinculado, el rol **Ciudadano** llega al entrar. El apodo queda con tu usuario de Roblox.',
          E.dot + ' **Ayuda** explica los pasos en el servidor. Si la página no carga, usá el otro botón.'
        ].join('\n')
      )
      .setFooter({ text: '00Y4n · Verificación con Bloxlink' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('verificar_bloxlink_swfl')
        .setLabel('Verificar con Bloxlink')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('verificar_bloxlink_ayuda')
        .setLabel('Ayuda')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setLabel('Abrir blox.link')
        .setStyle(ButtonStyle.Link)
        .setURL('https://blox.link')
    );

    return { embeds: [embed], components: [row] };
  }
};
