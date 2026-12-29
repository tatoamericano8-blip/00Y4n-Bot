import { buildLotePisoPayload } from '../../utils/lotePanel.js';

export default {
  name: 'lote_piso',
  async execute(interaction, _client, args = []) {
    const dir = args[0];
    const page = parseInt(args[1], 10) || 0;
    let next = page;
    if (dir === 'next') next = page + 1;
    if (dir === 'prev') next = page - 1;
    await interaction.deferUpdate();
    const payload = await buildLotePisoPayload(next);
    return interaction.editReply(payload);
  }
};
