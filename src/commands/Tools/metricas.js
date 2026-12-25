import { SlashCommandBuilder, AttachmentBuilder, EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { armarMetricas } from '../../utils/metricasServidor.js';
import { renderMetricas } from '../../utils/renderMetricas.js';

export default {
  data: new SlashCommandBuilder()
    .setName('metricas')
    .setDescription('Tablero con las métricas importantes del servidor.'),

  async execute(interaction) {
    await interaction.deferReply();
    try {
      const datos = await armarMetricas(interaction.guild);
      const png = await renderMetricas(datos);
      const file = new AttachmentBuilder(png, { name: '00y4n_metricas.png' });
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle('00Y4n Métricas')
        .setImage('attachment://00y4n_metricas.png');
      return interaction.editReply({ embeds: [embed], files: [file] });
    } catch (e) {
      return interaction.editReply({
        content: 'No pude armar el tablero de métricas. ' + String(e?.message || e).slice(0, 160)
      });
    }
  }
};
