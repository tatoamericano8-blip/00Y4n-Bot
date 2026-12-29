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
          `El checkpoint es el control de salida de cada sesión de **Roleplay** y de **Carmeet**.`,
          `Sirve para que el auto del juego sea el mismo que está matriculado, y para que nadie arranque antes de que el host lo revise.`,
          '',
          `${E.dot || '•'} Sin matrícula no hay checkpoint, y sin checkpoint no se sale del concesionario.`,
          `${E.dot || '•'} El host lo compara con lo que ve en el juego. Si no coincide, te hace volver.`,
          `${E.dot || '•'} Un vehículo que no se puede manejar no pasa. Uno baneado o restringido queda marcado y no sale hasta que el host lo autorice.`,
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
          `2. Cuando el host libere la sesión, entrá al servidor y estacioná.`,
          `3. En ese mismo canal usá \`/checkpoint hacer\` y elegí tu patente.`,
          `4. Quedate ahí hasta que el host te confirme. Recién después se sale.`,
          '',
          `Si cambiaste de auto antes de salir, hacé \`/checkpoint hacer\` de nuevo con la otra patente.`,
          `El staff revisa la tanda con \`/checkpoint lista\`.`
        ].join('\n')
      )
      .setFooter({ text: FOOTER });

    return { embeds: [que, como] };
  }
};
