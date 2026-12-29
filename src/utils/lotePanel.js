import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder } from 'discord.js';
import { PRIMARIO } from './colores.js';
import { E } from '../config/emojis.js';
import { PAPELES, formatPlata, vistaPiso } from './gestorLote.js';
import { renderLotePiso, totalPaginas } from './renderLote.js';

export async function buildLotePisoPayload(page) {
  const { cars, prev } = await vistaPiso();
  const total = totalPaginas(cars.length);
  const p = Math.min(Math.max(0, page), total - 1);
  const png = await renderLotePiso(cars, p, prev);
  const file = new AttachmentBuilder(png, { name: `lote_p${p + 1}.png` });
  const embed = new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.auto || ''} Lote 00Y4n`)
    .setDescription(
      `${cars.length} usados en la fila de US 41. El cartel baja si se queda y sube si preguntan.\n` +
        `Página **${p + 1}/${total}** · papeles ${formatPlata(PAPELES)} en cada compra.`
    )
    .setImage(`attachment://lote_p${p + 1}.png`)
    .setFooter({ text: 'Ofertar regatea. Llevar paga el cartel. No es un auto de la sesión.' })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`lote_piso:prev:${p}`)
      .setLabel('Anterior')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(p <= 0),
    new ButtonBuilder()
      .setCustomId(`lote_piso:next:${p}`)
      .setLabel('Siguiente')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(p >= total - 1)
  );

  return { embeds: [embed], components: [row], files: [file] };
}
