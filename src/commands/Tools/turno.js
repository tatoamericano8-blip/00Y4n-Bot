import { SlashCommandBuilder, EmbedBuilder, MessageFlags } from 'discord.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';
import {
  esServidorTurnos,
  esPersonalTurno,
  puedeSupervisar,
  departamentoDe,
  nombreDepartamento,
  abrirTurno,
  cerrarTurno,
  turnoAbierto,
  resumenOficial,
  turnosActivos,
  embedTurno,
  publicarTurno,
  formatoDuracion,
  signDeMiembro,
  rangoDeMiembro,
  hidratarSigns
} from '../../utils/gestorTurnos.js';

async function soloSP(interaction) {
  if (esServidorTurnos(interaction.guildId)) return true;
  await interaction.reply({
    content: `${E.cruz || '❌'} \`/turno\` solo funciona en el servidor de **Servicios Públicos**.`,
    flags: MessageFlags.Ephemeral
  });
  return false;
}

async function soloPersonal(interaction) {
  if (esPersonalTurno(interaction.member)) return true;
  await interaction.reply({
    content: `${E.cruz || '❌'} Solo personal de **Policía**, **Bomberos** o **EMS** con rol en **Servicios Públicos** puede usar \`/turno\`.`,
    flags: MessageFlags.Ephemeral
  });
  return false;
}

export default {
  data: new SlashCommandBuilder()
    .setName('turno')
    .setDescription('Registro de turnos de Policía, Bomberos y EMS en Servicios Públicos.')
    .addSubcommand((s) =>
      s
        .setName('entrar')
        .setDescription('Abre tu turno de servicio.')
        .addStringOption((o) =>
          o.setName('sesion').setDescription('Sesión o referencia (fecha y host). Opcional.').setRequired(false)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('salir')
        .setDescription('Cierra tu turno y lo deja asentado.')
        .addStringOption((o) =>
          o.setName('resumen').setDescription('Resumen breve de lo hecho en el turno.').setRequired(true)
        )
        .addStringOption((o) =>
          o.setName('notas').setDescription('Notas extra. Opcional.').setRequired(false)
        )
    )
    .addSubcommand((s) => s.setName('activos').setDescription('Quién está de servicio ahora.'))
    .addSubcommand((s) =>
      s
        .setName('ver')
        .setDescription('Horas de servicio de la semana y del mes.')
        .addUserOption((o) =>
          o.setName('oficial').setDescription('Otra persona. Solo supervisión de su departamento.').setRequired(false)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('cerrar')
        .setDescription('Supervisión: cierra el turno abierto de alguien de su departamento.')
        .addUserOption((o) => o.setName('oficial').setDescription('Oficial con turno abierto.').setRequired(true))
        .addStringOption((o) => o.setName('motivo').setDescription('Motivo del cierre. Opcional.').setRequired(false))
    ),

  async execute(interaction) {
    if (!(await soloSP(interaction))) return;
    if (!(await soloPersonal(interaction))) return;
    const sub = interaction.options.getSubcommand();
    if (sub === 'entrar') return entrar(interaction);
    if (sub === 'salir') return salir(interaction);
    if (sub === 'activos') return activos(interaction);
    if (sub === 'ver') return ver(interaction);
    if (sub === 'cerrar') return cerrar(interaction);
  }
};

async function entrar(interaction) {
  const sesion = interaction.options.getString('sesion') || '';
  const resultado = await abrirTurno(interaction.member, sesion);
  if (!resultado.ok) {
    const desde = Math.floor(new Date(resultado.turno.entrada).getTime() / 1000);
    return interaction.reply({
      content: `${E.cruz || '❌'} Ya tenés un turno abierto desde <t:${desde}:f>. Cerralo con \`/turno salir\`.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const publicado = await publicarTurno(
    interaction.client,
    embedTurno(resultado.turno, `${E.esposas || ''} Turno iniciado`)
  );
  return interaction.reply({
    content:
      `${E.tilde || '✅'} Turno abierto${resultado.turno.sign ? ` como **${resultado.turno.sign}**` : ''}.` +
      (publicado ? ' Quedó asentado en el registro.' : ' No pude publicar en el canal de turnos.') +
      `\nSi no usás \`/turno salir\`, se cierra solo a las **6 horas**.`,
    flags: MessageFlags.Ephemeral
  });
}

async function salir(interaction) {
  const abierto = await turnoAbierto(interaction.user.id);
  if (!abierto) {
    return interaction.reply({
      content: `${E.cruz || '❌'} No tenés un turno abierto. Empezá con \`/turno entrar\`.`,
      flags: MessageFlags.Ephemeral
    });
  }
  abierto.sign = abierto.sign || signDeMiembro(interaction.member, abierto.departamento);
  abierto.rango = rangoDeMiembro(interaction.member, abierto.departamento);
  const turno = await cerrarTurno(abierto, {
    resumen: interaction.options.getString('resumen'),
    notas: interaction.options.getString('notas') || '',
    cierre: 'manual',
    cerradoPor: interaction.user.id
  });
  const publicado = await publicarTurno(
    interaction.client,
    embedTurno(turno, `${E.tilde || ''} Turno cerrado`)
  );
  return interaction.reply({
    content:
      `${E.tilde || '✅'} Turno cerrado. Duración: **${formatoDuracion(new Date(turno.salida) - new Date(turno.entrada))}**.` +
      (publicado ? ' Quedó en el registro.' : ' No pude publicar en el canal de turnos.'),
    flags: MessageFlags.Ephemeral
  });
}

async function activos(interaction) {
  const lista = await turnosActivos();
  await hidratarSigns(interaction.client, lista);
  const ahora = Date.now();
  const cuerpo = lista.length
    ? lista
        .map((t) => {
          const depto = nombreDepartamento(t.departamento);
          const sign = t.sign ? `**${t.sign}**` : 'Sin sign';
          const desde = Math.floor(new Date(t.entrada).getTime() / 1000);
          return `${E.dot || '•'} ${depto} · ${sign} <@${t.userId}> — ${formatoDuracion(ahora - new Date(t.entrada))} · <t:${desde}:t>`;
        })
        .join('\n')
    : 'No hay personal en servicio.';
  const embed = new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.esposas || ''} Personal en servicio`)
    .setDescription(cuerpo.slice(0, 3900) || 'No hay personal en servicio.');
  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

async function ver(interaction) {
  const objetivo = interaction.options.getUser('oficial') || interaction.user;
  const miembro = await interaction.guild.members.fetch(objetivo.id).catch(() => null);
  const data = await resumenOficial(objetivo.id);
  if (data.abierto) await hidratarSigns(interaction.client, [data.abierto]);
  const depKey =
    departamentoDe(miembro)?.key || data.abierto?.departamento || data.recientes[0]?.departamento || null;
  if (objetivo.id !== interaction.user.id && !puedeSupervisar(interaction.member, depKey)) {
    return interaction.reply({
      content: `${E.cruz || '❌'} Solo la supervisión de ese departamento, o Administración, puede ver el turno de otra persona.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const recientes = data.recientes.length
    ? data.recientes
        .map((t) => {
          const cuando = Math.floor(new Date(t.salida || t.entrada).getTime() / 1000);
          const dur = formatoDuracion(new Date(t.salida) - new Date(t.entrada));
          return `${E.dot || '•'} <t:${cuando}:d> — **${dur}** — ${(t.resumen || 'Sin resumen').slice(0, 80)}`;
        })
        .join('\n')
    : 'Sin turnos cerrados recientes.';
  const estado = data.abierto
    ? `En servicio desde <t:${Math.floor(new Date(data.abierto.entrada).getTime() / 1000)}:R>`
    : 'Fuera de servicio';
  const embed = new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.id || ''} Turnos — ${objetivo.username}`)
    .setDescription(
      [
        `${E.dot || '•'} **Oficial:** <@${objetivo.id}>`,
        `${E.dot || '•'} **Estado:** ${estado}`,
        `${E.tiempo || '⏱'} **Esta semana:** ${formatoDuracion(data.msSemana)}`,
        `${E.tiempo || '⏱'} **Este mes:** ${formatoDuracion(data.msMes)} · ${data.cerradosMes} turno(s) cerrado(s)`,
        '',
        '**Últimos turnos**',
        recientes
      ].join('\n')
    );
  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

async function cerrar(interaction) {
  const oficial = interaction.options.getUser('oficial');
  if (oficial.id === interaction.user.id) {
    return interaction.reply({
      content: `${E.cruz || '❌'} Tu turno se cierra con \`/turno salir\`.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const abierto = await turnoAbierto(oficial.id);
  if (!abierto) {
    return interaction.reply({
      content: `${E.cruz || '❌'} Esa persona no tiene un turno abierto.`,
      flags: MessageFlags.Ephemeral
    });
  }
  if (!puedeSupervisar(interaction.member, abierto.departamento)) {
    return interaction.reply({
      content: `${E.cruz || '❌'} Solo la supervisión de **${nombreDepartamento(abierto.departamento)}**, o Administración, puede cerrar ese turno.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const motivo = interaction.options.getString('motivo') || 'Cerrado por supervisión.';
  const turno = await cerrarTurno(abierto, {
    resumen: motivo,
    notas: '',
    cierre: 'superior',
    cerradoPor: interaction.user.id
  });
  await publicarTurno(interaction.client, embedTurno(turno, `${E.esposas || ''} Turno cerrado por supervisión`));
  return interaction.reply({
    content: `${E.tilde || '✅'} Turno de <@${oficial.id}> cerrado.`,
    flags: MessageFlags.Ephemeral
  });
}
