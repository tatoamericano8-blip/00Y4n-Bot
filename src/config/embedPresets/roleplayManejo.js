import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E, EMOJI_DEF } from '../emojis.js';

/** PLACEHOLDER — agregá banner general de conducción si tenés URL */
const IMG_MANEJO_HEADER = null;

const IMG_CARRILES =
  'https://media.discordapp.net/attachments/1505017301089652898/1582537711246516385/Servicios_Publicos_4.jpeg?ex=6b231c98&is=6b21cb18&hm=43399aeb5d2bfa886b6e1c06f2f1ea8d5d11cd615f1562df40a238c04093c00b&format=webp';
const IMG_SERVICIOS =
  'https://media.discordapp.net/attachments/1505017301089652898/1582537709602349066/Servicios_Publicos_1.jpeg?ex=6b231c98&is=6b21cb18&hm=954aa37068967a76aef2512efb6c2f2ee88dd92dab44a2a2b1daa5d9c55eeae2&format=webp';
const IMG_CAMBIO =
  'https://media.discordapp.net/attachments/1505017301089652898/1582537710894321826/Servicios_Publicos_3.jpeg?ex=6b231c98&is=6b21cb18&hm=169f88dd16fd8a09484ca08c91161ec68cbbaea144a78292fae091eb347ff061&format=webp';
const IMG_SEGURO =
  'https://media.discordapp.net/attachments/1505017301089652898/1582537710533480660/Servicios_Publicos_2.jpeg?ex=6b231c98&is=6b21cb18&hm=5fe72bf3897247c67b8d6241710ea2ce0e6cfaacf6b1ad6fbf307355501d7f55&format=webp';

function optEmoji(key) {
  const d = EMOJI_DEF[key];
  if (!d?.id) return undefined;
  return { id: d.id, name: d.name, animated: !!d.animated };
}

export default {
  id: 'roleplay_manejo',
  label: 'Roleplay Manejo (conducción)',
  description: 'Normas de conducción con ejemplos visuales',

  build() {
    const intro = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.auto || E.llaves} __Normas de conducción__`)
      .setDescription(
        `Nos esforzamos por promover una **conducción realista** durante nuestras sesiones para crear una experiencia de juego de rol más __agradable para todos__. Es importante que revises rápidamente estas normas básicas de conducción para disfrutar más de la experiencia, tanto tú como quienes te rodean.\n\n` +
          `Las imágenes a continuación contienen las __normas de circulación__ **más importantes** con *ejemplos visuales*. Serás __expulsado__ de nuestras sesiones si no sigues estas normas básicas.\n\n` +
          `${E.dot || '•'} Tocá el botón **Esenciales de conducción** para ver licencia, matrícula, seguro y el permiso de **tráileres y barcos**.`
      );
    if (IMG_MANEJO_HEADER) intro.setImage(IMG_MANEJO_HEADER);

    const carriles = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.llaves} Uso de carriles`)
      .setDescription(
        `La mayoría de las carreteras tienen **dos carriles**. El carril izquierdo es para __adelantar a los vehículos rápidos y sin retrasos__. Los **vehículos comerciales**, los que tienen retrasos y los que circulan más despacio deben __permanecer en el carril derecho__.`
      )
      .setImage(IMG_CARRILES);

    const servicios = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.llaves} Ceder ante los servicios públicos`)
      .setDescription(
        `Ceda **siempre** el __paso a los servicios públicos__ que estén ***atendiendo una emergencia***. __*Ceder el paso significa esperar y darles prioridad de paso*__, desplazándose hacia el **lado derecho** de la carretera.`
      )
      .setImage(IMG_SERVICIOS);

    const cambio = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.llaves} Cambio de carril`)
      .setDescription(
        `Al __cambiar de carril__, tenga en cuenta la **desincronización del sistema informático** *(retraso de 0,5 a 1,5 segundos, mayor a altas velocidades)*. __Mantenga siempre__ una distancia de **al menos 5 coches** al cambiar de carril o se enfrentará a una __**sanción**__.`
      )
      .setImage(IMG_CAMBIO);

    const seguro = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.llaves} Intercambio de información del seguro`)
      .setDescription(
        'En caso de accidente, oríllate inmediatamente sobre el lado derecho de la vía e intercambia la información de tu seguro utilizando `-intercambia información de seguro-`.\n\n' +
          'Si el accidente **dañó** __propiedad pública__ *(postes, semáforos, vegetación)*: __Reporta el daño al municipio__ utilizando `-llama al municipio e intercambia datos por los daños causados al objeto-`.'
      )
      .setImage(IMG_SEGURO);

    const btn = new ButtonBuilder()
      .setCustomId('embed_roleplay_manejo:esenciales')
      .setLabel('Esenciales de conducción')
      .setStyle(ButtonStyle.Secondary);
    const em = optEmoji('manual') || optEmoji('llaves') || optEmoji('auto');
    if (em) btn.setEmoji(em);

    const row = new ActionRowBuilder().addComponents(btn);

    return {
      embeds: [intro, carriles, servicios, cambio, seguro],
      components: [row]
    };
  }
};
