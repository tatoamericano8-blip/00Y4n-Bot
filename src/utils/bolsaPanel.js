import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder
} from 'discord.js';
import { PRIMARIO } from './colores.js';

const COLOR_BOLSA_UI = '#F25C5C';
import { E } from '../config/emojis.js';
import {
  PAGE_SIZE,
  STOCKS,
  getPrices,
  getPrevPrices,
  getPriceHistory,
  ensurePrices
} from './gestorBolsa.js';
import { renderBolsaPage } from './renderBolsaBoard.js';

export async function buildMarketPayload(page) {
  await ensurePrices();
  const prices = await getPrices();
  const prev = await getPrevPrices();
  const history = await getPriceHistory().catch(() => ({}));
  const totalPages = Math.max(1, Math.ceil(STOCKS.length / PAGE_SIZE));
  const p = Math.min(Math.max(0, page), totalPages - 1);

  const png = await renderBolsaPage(p, prices, prev, history);
  const file = new AttachmentBuilder(png, { name: `bolsa_p${p + 1}.png` });

  const embed = new EmbedBuilder()
    .setColor(COLOR_BOLSA_UI)
    .setTitle(`${E.dinero || '📈'} 00Y4n Bolsa de Valores`)
    .setDescription(
      `*Precios en vivo · se actualizan cada **5 minutos***\nPágina **${p + 1}/${totalPages}**`
    )
    .setImage(`attachment://bolsa_p${p + 1}.png`)
    .setFooter({ text: 'Usá /bolsa comprar · /bolsa vender · /bolsa cartera · Tarifa 1.2%' })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`stock_mkt:prev:${p}`)
      .setLabel('Anterior')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(p <= 0),
    new ButtonBuilder()
      .setCustomId(`stock_mkt:next:${p}`)
      .setLabel('Siguiente')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(p >= totalPages - 1)
  );

  return { embeds: [embed], components: [row], files: [file] };
}
