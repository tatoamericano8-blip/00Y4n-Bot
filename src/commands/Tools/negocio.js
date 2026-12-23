import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags
} from 'discord.js';
import { listNegocios, getNegocio } from '../../config/negocios.js';
import {
  contratarEmpleado,
  despedirEmpleado,
  transferirNegocio,
  obtenerDataNegocio,
  negociosDeUsuario
} from '../../utils/gestorNegocios.js';
import { formatMoney } from '../../config/tiendaServer.js';
import { E } from '../../config/emojis.js';

const choices = listNegocios().map((n) => ({ name: n.name.slice(0, 100), value: n.id }));

export default {
  data: new SlashCommandBuilder()
    .setName('negocio')
    .setDescription('Gestión de negocios: contratar, despedir, transferir e info.')
    .addSubcommand((s) =>
      s
        .setName('info')
        .setDescription('Ver estado de un negocio o de tus locales.')
        .addStringOption((o) =>
          o.setName('local').setDescription('Negocio').setRequired(false).addChoices(...choices)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('contratar')
        .setDescription('Contratar 1 empleado en tu negocio.')
        .addStringOption((o) =>
          o.setName('local').setDescription('Tu negocio').setRequired(true).addChoices(...choices)
        )
        .addUserOption((o) =>
          o.setName('usuario').setDescription('Persona a contratar').setRequired(true)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('despedir')
        .setDescription('Despedir al empleado de tu negocio.')
        .addStringOption((o) =>
          o.setName('local').setDescription('Tu negocio').setRequired(true).addChoices(...choices)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('transferir')
        .setDescription('Transferir la propiedad a otro ciudadano.')
        .addStringOption((o) =>
          o.setName('local').setDescription('Tu negocio').setRequired(true).addChoices(...choices)
        )
        .addUserOption((o) =>
          o.setName('usuario').setDescription('Nuevo propietario').setRequired(true)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    if (sub === 'info') {
      const localId = interaction.options.getString('local');
      if (localId) {
        const n = getNegocio(localId);
        const data = await obtenerDataNegocio(localId);
        const emb = new EmbedBuilder()
          .setColor(0x8ae6fa)
          .setTitle(`${E.money || '💼'} ${n.name}`)
          .setDescription(
            [
              `**Precio de compra:** ${formatMoney(n.price)}`,
              `**Expensas semanales:** ${formatMoney(n.weekly)}`,
              `**Bonus /recolectar (dueño):** ${formatMoney(n.collectBonus)}`,
              `**Empleados máx.:** ${n.employeeRoleId ? '1' : '0 (sin rol)'}`,
              '',
              data?.ownerId
                ? `**Propietario:** <@${data.ownerId}>`
                : '**Propietario:** disponible en la tienda',
              data?.employeeId
                ? `**Empleado:** <@${data.employeeId}>`
                : '**Empleado:** vacante',
              data?.nextExpense
                ? `**Próximas expensas:** <t:${Math.floor(data.nextExpense / 1000)}:R>`
                : ''
            ]
              .filter(Boolean)
              .join('\n')
          );
        return interaction.editReply({ embeds: [emb] });
      }

      const mine = await negociosDeUsuario(interaction.user.id);
      if (!mine.length) {
        return interaction.editReply({
          content:
            `${E.flecha || '›'} No tenés negocios a tu nombre.\n` +
            `Comprá uno en \`/tienda\` (categoría **Negocios**) y publicitá en **#faceblox** para conseguir empleado.`
        });
      }
      const lines = mine.map(({ negocio: n, data }) => {
        const emp = data.employeeId ? `<@${data.employeeId}>` : '_sin empleado_';
        const next = data.nextExpense
          ? `<t:${Math.floor(data.nextExpense / 1000)}:R>`
          : '—';
        return `• **${n.name}** — expensas ${formatMoney(n.weekly)} · empleado: ${emp} · próximo cobro: ${next}`;
      });
      const emb = new EmbedBuilder()
        .setColor(0x8ae6fa)
        .setTitle(`${E.money || '💼'} Tus negocios`)
        .setDescription(lines.join('\n'));
      return interaction.editReply({ embeds: [emb] });
    }

    if (sub === 'contratar') {
      const localId = interaction.options.getString('local');
      const user = interaction.options.getUser('usuario');
      const target = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!target) return interaction.editReply({ content: 'No encontré a ese miembro en el servidor.' });
      const r = await contratarEmpleado(interaction.guild, interaction.member, localId, target);
      return interaction.editReply({ content: (r.ok ? (E.tilde || '✅') + ' ' : (E.cruz || '❌') + ' ') + r.mensaje });
    }

    if (sub === 'despedir') {
      const localId = interaction.options.getString('local');
      const r = await despedirEmpleado(interaction.guild, interaction.member, localId);
      return interaction.editReply({ content: (r.ok ? (E.tilde || '✅') + ' ' : (E.cruz || '❌') + ' ') + r.mensaje });
    }

    if (sub === 'transferir') {
      const localId = interaction.options.getString('local');
      const user = interaction.options.getUser('usuario');
      const target = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!target) return interaction.editReply({ content: 'No encontré a ese miembro en el servidor.' });
      const r = await transferirNegocio(interaction.guild, interaction.member, localId, target);
      return interaction.editReply({ content: (r.ok ? (E.tilde || '✅') + ' ' : (E.cruz || '❌') + ' ') + r.mensaje });
    }
  }
};
