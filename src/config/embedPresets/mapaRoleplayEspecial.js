import { EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

const IMG_MAPA =
  'https://media.discordapp.net/attachments/1505017301089652898/1582789241707045095/Mapa_REVAMP_ZRP.jpeg?ex=6b2406da&is=6b22b55a&hm=6b3567c01fc076a727a207570a3ac585f0d049396839b9858a4dd07cc4b26edf&format=webp';

export default {
  id: 'mapa_roleplay_especial',
  label: 'Mapa de Zonas · Roleplay Especial',
  description: 'Publica el mapa de puntos clave y las zonas prioritarias de Roleplay del SWFL Revamp.',

  build() {
    const mapa = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.manual} Mapa de zonas de Roleplay · SWFL Revamp`)
      .setDescription(
        'Mapa de referencia para organizar el **Roleplay Especial** y orientar las escenas hacia las zonas de mayor concentración de jugadores.'
      )
      .setImage(IMG_MAPA)
      .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });

    const zonas = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.ubicacion || E.dot} Zonas principales de Roleplay`)
      .setDescription(
        '**🔴 Downtown Sarasota — Alta concentración**\n' +
        'Zona comercial, concesionarios y comisaría. Punto principal para carmeets y roleplay civil.\n\n' +
        '**🟠 Isla Sur / Sarasota South — Encuentros**\n' +
        'Gasolinera y zona comercial. Punto clave de encuentro y talleres.\n\n' +
        '**🔵 Puerto Marítimo / Muelles — Roleplay náutico**\n' +
        'Muelles, embarcaciones y logística náutica.\n\n' +
        '**🟣 Zona Residencial / Isla Central — Roleplay civil**\n' +
        'Casas, vecindario y costa. Ideal para escenas residenciales y vecinales.'
      )
      .setFooter({ text: 'Consultá el mapa para ubicar cada zona y sus puntos de referencia.' });

    const especial = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.warn} Roleplay Especial`)
      .setDescription(
        `${E.dot} Durante el Roleplay Especial, utilizá estas zonas como referencia para desarrollar escenas e interactuar con otros participantes.\n\n` +
        `${E.dot} Priorizá el roleplay acorde al entorno de cada zona y evitá acciones que interrumpan las escenas de otros jugadores.\n\n` +
        `${E.flecha} Seguí las indicaciones del host y del Staff durante toda la sesión.`
      )
      .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });

    return { embeds: [mapa, zonas, especial] };
  }
};
