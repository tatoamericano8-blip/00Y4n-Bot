import { ActionRowBuilder, EmbedBuilder, MessageFlags } from 'discord.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO, ROJO_CRITICO } from '../../utils/colores.js';
import {
  DEPARTAMENTOS,
  esAdminDepartamentos,
  asignarRango,
  rechazarSolicitud
} from '../../utils/gestorDepartamentos.js';

const FORM_A_DEPTO = {
  policia: 'policia',
  bomberos: 'bomberos',
  sem: 'ems',
  ems: 'ems'
};

const NOMBRES_FORM = {
  policia: 'Departamento Policial del Condado de Sarasota',
  bomberos: 'Servicio de Bomberos y Rescate de Bonita Springs',
  sem: 'Servicios de Emergencias Médicas',
  ems: 'Servicios de Emergencias Médicas',
  sheriff: 'Oficina del Sheriff del Condado de Sarasota'
};

const SERIE_INICIAL = { policia: 'boy' };

function yaResuelta(interaction) {
  const row = interaction.message?.components?.[0];
  return row?.components?.length && row.components.every((c) => c.disabled);
}

function filasDesactivadas(interaction) {
  return interaction.message.components.map((row) => {
    const builder = ActionRowBuilder.from(row);
    builder.components.forEach((c) => c.setDisabled(true));
    return builder;
  });
}

async function exigirAdmin(interaction) {
  if (await esAdminDepartamentos(interaction)) return true;
  await interaction.reply({
    content: (E.cruz || '❌') + ' Solo **Administración de Servicios Públicos** puede resolver solicitudes.',
    flags: MessageFlags.Ephemeral
  }).catch(() => null);
  return false;
}

export default [
  {
    name: 'depto_aprobar',
    async execute(interaction, client, args = []) {
      if (!(await exigirAdmin(interaction))) return;
      if (yaResuelta(interaction)) {
        return interaction.reply({
          content: (E.warn || '⚠️') + ' Esta solicitud ya fue resuelta.',
          flags: MessageFlags.Ephemeral
        });
      }

      const formKey = args[0];
      const userId = args[1];
      const departamentoKey = FORM_A_DEPTO[formKey];
      if (!departamentoKey || !DEPARTAMENTOS[departamentoKey]) {
        return interaction.reply({
          content: (E.warn || '⚠️') + ' Sheriff todavía no tiene roles iniciales cargados. Pasame los IDs y lo activo. El rechazo sí se puede usar.',
          flags: MessageFlags.Ephemeral
        });
      }
      if (!userId) {
        return interaction.reply({ content: (E.cruz || '❌') + ' Solicitud inválida.', flags: MessageFlags.Ephemeral });
      }
      if (userId === interaction.user.id) {
        return interaction.reply({ content: (E.cruz || '❌') + ' No podés aprobar tu propia solicitud.', flags: MessageFlags.Ephemeral });
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const user = await client.users.fetch(userId).catch(() => null);
      if (!user) return interaction.editReply({ content: (E.cruz || '❌') + ' No encontré a ese usuario.' });

      const rangoKey = 'cadete';
      if (!DEPARTAMENTOS[departamentoKey].rangos[rangoKey]) {
        return interaction.editReply({ content: (E.cruz || '❌') + ' Ese departamento no tiene rango inicial.' });
      }

      const res = await asignarRango(client, {
        targetUser: user,
        departamentoKey,
        rangoKey,
        serieKey: SERIE_INICIAL[departamentoKey] || null,
        conservarNumero: false,
        actorUser: interaction.user,
        ingreso: true
      });
      if (!res.ok) return interaction.editReply({ content: (E.cruz || '❌') + ' ' + res.error });

      const base = EmbedBuilder.from(interaction.message.embeds[0]);
      base.setColor(PRIMARIO);
      base.addFields({
        name: 'Resolución',
        value: `Aprobado como **${res.rango.nombre}** · **${res.signRadio}** por <@${interaction.user.id}>`
      });
      await interaction.message.edit({ embeds: [base], components: filasDesactivadas(interaction) }).catch(() => null);

      return interaction.editReply({
        content: [
          (E.tilde || '✅') + ` <@${user.id}> ingresó como **${res.signRadio}**.`,
          `Apodo: \`${res.nick}\``,
          res.dmOk ? 'MD enviado.' : 'No se pudo enviar el MD.',
          ...(res.notas || [])
        ].join('\n')
      });
    }
  },
  {
    name: 'depto_rechazar',
    async execute(interaction, client, args = []) {
      if (!(await exigirAdmin(interaction))) return;
      if (yaResuelta(interaction)) {
        return interaction.reply({
          content: (E.warn || '⚠️') + ' Esta solicitud ya fue resuelta.',
          flags: MessageFlags.Ephemeral
        });
      }

      const formKey = args[0];
      const userId = args[1];
      if (!userId) {
        return interaction.reply({ content: (E.cruz || '❌') + ' Solicitud inválida.', flags: MessageFlags.Ephemeral });
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const user = await client.users.fetch(userId).catch(() => null);
      const nombre = NOMBRES_FORM[formKey] || 'el departamento';
      const dmOk = user ? (await rechazarSolicitud(user, nombre)).dmOk : false;

      const base = EmbedBuilder.from(interaction.message.embeds[0]);
      base.setColor(ROJO_CRITICO);
      base.addFields({
        name: 'Resolución',
        value: `Rechazado por <@${interaction.user.id}>`
      });
      await interaction.message.edit({ embeds: [base], components: filasDesactivadas(interaction) }).catch(() => null);

      return interaction.editReply({
        content: (E.tilde || '✅') + ` Solicitud rechazada.${dmOk ? ' MD enviado.' : ' No se pudo enviar el MD.'}`
      });
    }
  }
];
