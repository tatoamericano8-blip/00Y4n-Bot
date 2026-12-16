import { ApplicationCommandOptionType, MessageFlags } from 'discord.js';
import { aplicarTierBooster, retirarTierBooster } from '../../utils/gestorTiersBooster.js';

const ROL_ALTO_COMANDO = '1528870731629465752';

export default {
  data: {
    name: 'tier-booster',
    description: 'Aplica o retira manualmente los beneficios de Booster.',
    options: [
      {
        name: 'usuario',
        description: 'Usuario al que se le actualizará el Tier.',
        type: ApplicationCommandOptionType.User,
        required: true
      },
      {
        name: 'tier',
        description: 'Tier que se aplicará.',
        type: ApplicationCommandOptionType.String,
        required: true,
        choices: [
          { name: 'Tier 1', value: '1' },
          { name: 'Tier 2', value: '2' },
          { name: 'Retirar beneficios', value: '0' }
        ]
      }
    ]
  },

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    if (!interaction.member.roles.cache.has(ROL_ALTO_COMANDO)) {
      return interaction.editReply('⛔ Solo los miembros de **Alto Comando** pueden usar este comando.');
    }

    const user = interaction.options.getUser('usuario');
    const tier = interaction.options.getString('tier');
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (!member) {
      return interaction.editReply('No pude encontrar a ese usuario dentro del servidor.');
    }

    if (tier === '0') {
      await retirarTierBooster(member);
      return interaction.editReply(`Se retiraron los beneficios de Booster de <@${user.id}>. El límite de matrícula vuelve a su valor normal (más cualquier permiso extra independiente).`);
    }

    await aplicarTierBooster(member, Number(tier));
    const detalle = tier === '1'
      ? 'Tier 1: rol Tier 1, Permiso de Imagen y 2 espacios adicionales (6 en total).'
      : 'Tier 2: rol Tier 2, FastPass y registros ilimitados.';

    return interaction.editReply(`Se aplicó correctamente a <@${user.id}>.\n> ${detalle}`);
  }
};
