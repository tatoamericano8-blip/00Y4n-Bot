import { EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';
import { CUOTAS_POR_ROL, textoRequisito } from '../../utils/metasCuota.js';

const FOOTER = 'Southwest Florida Comunidad 00Y4n';

export default {
  id: 'cuota_requisitos',
  label: 'Cuota Requisitos',
  description: 'Cuota semanal de cada rango',

  build() {
    const flecha = E.flecha || '▸';
    const lineas = CUOTAS_POR_ROL.map(
      (cuota) => `${flecha} **<@&${cuota.id}>** → ${textoRequisito(cuota)}.`
    );

    const embed = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.aestrellas || ''} Southwest Florida 00Y4n — Requisitos de cuota`)
      .setDescription(
        [
          `${E.dot || '•'} Para que el staff se mantenga activo, cada rango tiene una cuota semanal. Quedás **aprobado** con **una** de las dos vías: las horas de host, **o** las horas de co-host. De Coordinador de Staff para arriba, la vía de co-host también pide supervisión. Tickets y tiempo de servicio no aprueban.`,
          '',
          ...lineas,
          '',
          `${E.aflecha || '⤷'} Si tenés más de un rol de esta lista, cuenta el más alto. El progreso está en \`/staff-perfil\`. Se reinicia el **domingo a las 22:00**, hora de Argentina.`,
          '',
          `**0.5 puntos = 30 minutos**`,
          `**1 punto = 1 hora**`
        ].join('\n')
      )
      .setFooter({ text: FOOTER });

    return { embeds: [embed] };
  }
};
