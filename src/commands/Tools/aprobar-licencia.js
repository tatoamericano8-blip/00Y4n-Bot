import { SlashCommandBuilder, EmbedBuilder, MessageFlags } from 'discord.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';
import {
  DEPARTAMENTOS,
  SERIES,
  esAdminDepartamentos,
  asignarRango,
  despedirMiembro
} from '../../utils/gestorDepartamentos.js';

const RANGOS = [
  { name: 'DP - Jefe Policial', value: 'policia:jefe' },
  { name: 'DP - Capitán', value: 'policia:capitan' },
  { name: 'DP - Jefe Adjunto Policial', value: 'policia:jefe_adjunto' },
  { name: 'DP - Teniente', value: 'policia:teniente' },
  { name: 'DP - Sargento', value: 'policia:sargento' },
  { name: 'DP - Oficial Senior', value: 'policia:oficial_senior' },
  { name: 'DP - Oficial II', value: 'policia:oficial_ii' },
  { name: 'DP - Oficial I', value: 'policia:oficial_i' },
  { name: 'DP - Cadete', value: 'policia:cadete' },
  { name: 'SBRBS - Jefe de Bomberos', value: 'bomberos:jefe' },
  { name: 'SBRBS - Capitán Bombero', value: 'bomberos:capitan' },
  { name: 'SBRBS - Teniente Bombero', value: 'bomberos:teniente' },
  { name: 'SBRBS - Sargento Bombero', value: 'bomberos:sargento' },
  { name: 'SBRBS - Cabo Bombero', value: 'bomberos:cabo' },
  { name: 'SBRBS - Bombero Senior', value: 'bomberos:senior' },
  { name: 'SBRBS - Bombero Oficial', value: 'bomberos:oficial' },
  { name: 'SBRBS - Cadete Bombero', value: 'bomberos:cadete' },
  { name: 'EMS - Director Médico', value: 'ems:director' },
  { name: 'EMS - Coordinador Médico', value: 'ems:coordinador' },
  { name: 'EMS - Supervisor Médico', value: 'ems:supervisor' },
  { name: 'EMS - Paramédico', value: 'ems:paramedico' },
  { name: 'EMS - Técnico en Emergencias Médicas (TEM)', value: 'ems:tem' },
  { name: 'EMS - Cadete Médico', value: 'ems:cadete' }
];

export default {
  data: new SlashCommandBuilder()
    .setName('aprobar-licencia')
    .setDescription('Ascensos y despidos de Policía, Bomberos y EMS.')
    .addSubcommand((sub) =>
      sub
        .setName('ascender')
        .setDescription('Cambia el rango. El número de sign sale solo.')
        .addUserOption((o) => o.setName('usuario').setDescription('Miembro').setRequired(true))
        .addStringOption((o) =>
          o.setName('departamento').setDescription('Departamento').setRequired(true)
            .addChoices(
              { name: 'Policía', value: 'policia' },
              { name: 'Bomberos (SBRBS)', value: 'bomberos' },
              { name: 'EMS', value: 'ems' }
            )
        )
        .addStringOption((o) =>
          o.setName('rango').setDescription('Rango nuevo').setRequired(true).addChoices(...RANGOS)
        )
        .addStringOption((o) =>
          o.setName('serie').setDescription('Solo Policía: serie nueva de sign call').setRequired(false)
            .addChoices(
              { name: 'Boy (Cadete)', value: 'boy' },
              { name: 'Adam (Oficial)', value: 'adam' },
              { name: 'Tom (Tráfico)', value: 'tom' },
              { name: 'David (Investigación)', value: 'david' },
              { name: 'Sargento', value: 'sargento' },
              { name: 'Supervisor', value: 'supervisor' },
              { name: 'Command', value: 'command' },
              { name: 'Despacho', value: 'despacho' }
            )
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('despedir')
        .setDescription('Quita los roles del departamento y limpia la sign.')
        .addUserOption((o) => o.setName('usuario').setDescription('Miembro').setRequired(true))
        .addStringOption((o) =>
          o.setName('departamento').setDescription('Departamento del que sale').setRequired(true)
            .addChoices(
              { name: 'Policía', value: 'policia' },
              { name: 'Bomberos (SBRBS)', value: 'bomberos' },
              { name: 'EMS', value: 'ems' }
            )
        )
        .addStringOption((o) => o.setName('motivo').setDescription('Motivo del despido').setRequired(true).setMaxLength(300))
    ),

  async execute(interaction) {
    if (!(await esAdminDepartamentos(interaction))) {
      return interaction.reply({
        content: (E.cruz || '❌') + ' Solo **Administración de Servicios Públicos** puede usar este comando.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const sub = interaction.options.getSubcommand();
    const targetUser = interaction.options.getUser('usuario', true);
    const departamentoKey = interaction.options.getString('departamento', true);

    if (sub === 'despedir') {
      const motivo = interaction.options.getString('motivo', true).trim();
      const res = await despedirMiembro(interaction.client, {
        targetUser,
        departamentoKey,
        motivo,
        actorUser: interaction.user
      });
      if (!res.ok) return interaction.editReply({ content: (E.cruz || '❌') + ' ' + res.error });
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.cruz || '❌'} Despido registrado`)
        .setDescription([
          `${E.dot || '•'} **Usuario:** <@${targetUser.id}>`,
          `${E.dot || '•'} **Departamento:** ${res.departamento.nombre}`,
          `${E.dot || '•'} **Motivo:** ${motivo}`,
          res.dmOk ? `${E.dot || '•'} MD enviado` : `${E.warn || '⚠️'} MD no enviado`
        ].join('\n'));
      if (res.notas?.length) embed.addFields({ name: 'Notas', value: res.notas.map((n) => `• ${n}`).join('\n').slice(0, 1024) });
      return interaction.editReply({ embeds: [embed] });
    }

    const rangoValue = interaction.options.getString('rango', true);
    const [rangoDepartamento, rangoKey] = rangoValue.split(':');
    if (rangoDepartamento !== departamentoKey || !DEPARTAMENTOS[departamentoKey]?.rangos?.[rangoKey]) {
      return interaction.editReply({ content: (E.cruz || '❌') + ' Ese rango no corresponde al departamento.' });
    }

    const serieKey = interaction.options.getString('serie');
    if (departamentoKey === 'policia' && !SERIES[serieKey]) {
      return interaction.editReply({ content: (E.warn || '⚠️') + ' Para Policía indicá la **serie**. El número lo pone el sistema.' });
    }

    const res = await asignarRango(interaction.client, {
      targetUser,
      departamentoKey,
      rangoKey,
      serieKey,
      conservarNumero: departamentoKey !== 'policia',
      actorUser: interaction.user,
      ingreso: false
    });
    if (!res.ok) return interaction.editReply({ content: (E.cruz || '❌') + ' ' + res.error });

    const embed = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.tilde || '✅'} Rango actualizado`)
      .setDescription([
        `${E.dot || '•'} **Usuario:** <@${targetUser.id}>`,
        `${E.dot || '•'} **Departamento:** ${res.departamento.nombre}`,
        `${E.dot || '•'} **Rango:** ${res.rango.nombre}`,
        `${E.dot || '•'} **Sign:** ${res.signRadio}`,
        `${E.dot || '•'} **Apodo:** \`${res.nick}\``,
        res.dmOk ? `${E.dot || '•'} MD enviado` : `${E.warn || '⚠️'} MD no enviado`
      ].join('\n'));
    if (res.notas?.length) embed.addFields({ name: 'Notas', value: res.notas.map((n) => `• ${n}`).join('\n').slice(0, 1024) });
    return interaction.editReply({ embeds: [embed] });
  }
};
