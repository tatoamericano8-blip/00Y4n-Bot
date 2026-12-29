import { EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

const FOOTER = 'Southwest Florida Comunidad 00Y4n';

export default {
  id: 'checkpoint',
  label: 'Checkpoint',
  description: 'Qué es el checkpoint y cómo se hace',

  build() {
    const que = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.tilde || ''} Checkpoint`)
      .setDescription(
        [
          `El checkpoint es el control de salida de cada **roleplay**. En un carmeet no se usa.`,
          `Sirve para que el auto del juego sea el que está matriculado, con el tuneo que te corresponde, y para que nadie salga del spawn antes de que el host lo revise.`,
          '',
          `${E.dot || '•'} Sin matrícula no hay checkpoint, y sin checkpoint no se sale del spawn.`,
          `${E.dot || '•'} El vehículo tiene que cumplir tu tier. Sin tier, solo un auto sin tier y con tuneo normal. Tier 1 no usa un auto Tier 2.`,
          `${E.dot || '•'} El host en el spawn mira la patente y el tuneo. Si no coincide, volvés.`,
          `${E.dot || '•'} Un vehículo que no se puede manejar no pasa. Uno de tier más alto que el tuyo tampoco.`,
          `${E.dot || '•'} En el reingreso se vuelve a hacer. Cada sesión empieza de cero.`
        ].join('\n')
      )
      .setFooter({ text: FOOTER });

    const como = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle('Cómo hacerlo')
      .setDescription(
        [
          `1. Matriculá el vehículo con \`/matricular registrar\` en <#1505615426305130657>.`,
          `2. Cuando el host libere la sesión, entrá al servidor y quedate en el spawn.`,
          `3. En <#1587509366536413397> usá \`/checkpoint hacer\` y elegí tu patente.`,
          `4. El host revisa que el auto y el tuneo correspondan a tu tier. Recién ahí se sale del spawn.`,
          '',
          `Si cambiaste de auto antes de salir, hacé \`/checkpoint hacer\` de nuevo con la otra patente.`,
          `El staff revisa la tanda con \`/checkpoint lista\`.`
        ].join('\n')
      )
      .setFooter({ text: FOOTER });

    return { embeds: [que, como] };
  }
};
