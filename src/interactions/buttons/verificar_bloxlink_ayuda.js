import { embedAyudaBloxlink } from '../../utils/verificarBloxlink.js';

export default {
  name: 'verificar_bloxlink_ayuda',

  async execute(interaction) {
    return interaction.reply({
      embeds: [embedAyudaBloxlink()],
      ephemeral: true
    });
  }
};
