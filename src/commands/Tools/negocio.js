import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags
} from 'discord.js';
import { listNegocios, getNegocio } from '../../config/negocios.js';
import {
  contratarEmpleado,
  despedirEmpleado,
  renunciarEmpleado,
  transferirNegocio,
  obtenerDataNegocio,
  negociosDeUsuario,
  adminLimpiarNegocio,
  getEmployeeIds,
  ROL_EQUIPO_PROPIETARIOS,
  MAX_EMPLEADOS_DEFAULT
} from '../../utils/gestorNegocios.js';
import { formatMoney } from '../../config/tiendaServer.js';
import { E } from '../../config/emojis.js';

const choices = listNegocios().map((n) => ({ name: n.name.slice(0, 100), value: n.id }));

export default {
  data: new SlashCommandBuilder()
    .setName('negocio')
    .setDescription('Gestión de negocios: contratar, despedir, renunciar, transferir e info.')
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
        .setDescription('Contratar un empleado en tu negocio (máx. 2).')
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
        .setDescription('Despedir un empleado de tu negocio.')
        .addStringOption((o) =>
          o.setName('local').setDescription('Tu negocio').setRequired(true).addChoices(...choices)
        )
        .addUserOption((o) =>
          o.setName('usuario').setDescription('Empleado a despedir (obligatorio si hay más de uno)').setRequired(false)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('renunciar')
        .setDescription('Renunciar a tu empleo. Quita el rol y avisa al propietario.')
        .addStringOption((o) =>
          o.setName('local').setDescription('Local (si no lo ponés, renunciás al que tengas)').setRequired(false).addChoices(...choices)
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
    )
    .addSubcommand((s) =>
      s
        .setName('admin')
        .setDescription('Equipo de Propietarios: quitar dueño y/o empleados de un local.')
        .addStringOption((o) =>
          o.setName('local').setDescription('Negocio').setRequired(true).addChoices(...choices)
        )
        .addStringOption((o) =>
          o
            .setName('accion')
            .setDescription('Qué limpiar')
            .setRequired(true)
            .addChoices(
              { name: 'Quitar propietario', value: 'quitar_propietario' },
              { name: 'Quitar empleado(s)', value: 'quitar_empleado' },
              { name: 'Limpiar todo (dueño + empleados)', value: 'limpiar_todo' }
            )
        )
        .addUserOption((o) =>
          o
            .setName('usuario')
            .setDescription('Empleado específico (solo para quitar empleado)')
            .setRequired(false)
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
        const emps = getEmployeeIds(data);
        const maxEmp = n.employeeRoleId ? Number(n.maxEmployees || MAX_EMPLEADOS_DEFAULT) : 0;
        const emb = new EmbedBuilder()
          .setColor(0x8ae6fa)
          .setTitle(`${E.money || '💼'} ${n.name}`)
          .setDescription(
            [
              `**Precio de compra:** ${formatMoney(n.price)}`,
              `**Expensas semanales:** ${formatMoney(n.weekly)}`,
              `**Bonus /recolectar (dueño):** ${formatMoney(n.collectBonus)}`,
              `**Empleados:** ${maxEmp ? `${emps.length}/${maxEmp}` : '0 (sin cupo)'}`,
              '',
              data?.ownerId
                ? `**Propietario:** <@${data.ownerId}>`
                : '**Propietario:** disponible en la tienda',
              emps.length
                ? `**Empleados:** ${emps.map((id) => `<@${id}>`).join(', ')}`
                : '**Empleados:** vacante',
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
            `Comprá uno en \`/tienda\` (categoría **Negocios**) y publicitá en **#faceblox** para conseguir empleados.`
        });
      }
      const lines = mine.map(({ negocio: n, data }) => {
        const emps = getEmployeeIds(data);
        const empTxt = emps.length ? emps.map((id) => `<@${id}>`).join(', ') : '_sin empleados_';
        const next = data.nextExpense
          ? `<t:${Math.floor(data.nextExpense / 1000)}:R>`
          : '—';
        return `• **${n.name}** — expensas ${formatMoney(n.weekly)} · empleados: ${empTxt} · próximo cobro: ${next}`;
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
      const user = interaction.options.getUser('usuario');
      const r = await despedirEmpleado(
        interaction.guild,
        interaction.member,
        localId,
        user?.id || null
      );
      return interaction.editReply({ content: (r.ok ? (E.tilde || '✅') + ' ' : (E.cruz || '❌') + ' ') + r.mensaje });
    }

    if (sub === 'renunciar') {
      const localId = interaction.options.getString('local');
      const r = await renunciarEmpleado(interaction.guild, interaction.member, localId);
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

    if (sub === 'admin') {
      if (!interaction.member.roles.cache.has(ROL_EQUIPO_PROPIETARIOS)) {
        return interaction.editReply({
          content: `${E.cruz || '❌'} Solo **Equipo de Propietarios** puede usar \`/negocio admin\`.`
        });
      }
      const localId = interaction.options.getString('local');
      const accion = interaction.options.getString('accion');
      const user = interaction.options.getUser('usuario');
      const r = await adminLimpiarNegocio(
        interaction.guild,
        interaction.member,
        localId,
        accion,
        user?.id || null
      );
      return interaction.editReply({ content: (r.ok ? (E.tilde || '✅') + ' ' : (E.cruz || '❌') + ' ') + r.mensaje });
    }
  }
};
