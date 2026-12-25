import {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} from 'discord.js';
import {
  ROL_LICENCIA,
  CANAL_REGLAMENTO,
  PRECIO_EMISION,
  EXAMEN_PREGUNTAS,
  EXAMEN_MIN_CORRECTAS,
  RECUP_PREGUNTAS,
  RECUP_MIN_CORRECTAS,
  mezclarPreguntas,
  mezclarRecuperacion,
  getLicencia,
  tramitarLicencia,
  marcarExamenAprobado,
  marcarExamenFallido,
  reactivarPorRecuperacion,
  marcarRecuperacionFallida,
  sincronizarRolLicencia
} from '../../utils/gestorLicencias.js';
import Licencia from '../../../models/Licencia.js';
import { E } from '../../config/emojis.js';

global.examenesLicencia = global.examenesLicencia || new Map();

/** Tiempo máximo total del cuestionario (ms). */
const EXAMEN_TTL_MS = 15 * 60 * 1000;
/** Si no hay respuesta en este tiempo, se considera abandonado (ms). */
const EXAMEN_IDLE_MS = 90 * 1000; // 90s sin respuesta = abandonado

function examenVigente(data) {
  if (!data) return false;
  const now = Date.now();
  const started = data.startedAt || 0;
  const last = data.lastActivityAt || data.startedAt || 0;
  if (started && now - started > EXAMEN_TTL_MS) return false;
  if (last && now - last > EXAMEN_IDLE_MS) return false;
  return true;
}

/** Devuelve true si aún hay examen activo; limpia si expiró/abandonado. */
function tieneExamenActivo(userId) {
  const data = global.examenesLicencia.get(userId);
  if (!data) return false;
  if (!examenVigente(data)) {
    global.examenesLicencia.delete(userId);
    return false;
  }
  return true;
}

function embedPregunta(userId, data, prefix = 'lic_ex') {
  const p = data.preguntas[data.i];
  const letras = ['A', 'B', 'C', 'D'];
  const body = p.opciones.map((o, i) => `**${letras[i]})** ${o}`).join('\n');
  const titulo =
    prefix === 'lic_rec'
      ? `Recuperacion de licencia — pregunta ${data.i + 1}/${data.preguntas.length}`
      : `Examen teorico — pregunta ${data.i + 1}/${data.preguntas.length}`;
  const embed = new EmbedBuilder()
    .setColor(prefix === 'lic_rec' ? '#ed4245' : '#74d4fc')
    .setTitle(titulo)
    .setDescription(`**${p.q}**\n\n${body}`)
    .setFooter({ text: 'Elegi una opcion con los botones. No cierres este mensaje.' });
  const row = new ActionRowBuilder().addComponents(
    ...letras.map((letra, i) =>
      new ButtonBuilder()
        .setCustomId(`${prefix}:${userId}:${data.i}:${i}`)
        .setLabel(letra)
        .setStyle(ButtonStyle.Secondary)
    )
  );
  return { embeds: [embed], components: [row] };
}

const ROL_POLICIA_ID = '1529146302783422706';

function embedDmLicencia(estado, motivo, oficialTag, guildName) {
  const textos = {
    Activa: {
      emoji: '🟢',
      color: '#57f287',
      titulo: 'Tu licencia de conducir fue ACTIVADA',
      cuerpo:
        'El Departamento de Policía actualizó tu documentación.\n\n' +
        '**Estado:** 🟢 **Activa**\n' +
        'Podés conducir en sesiones respetando las normas de manejo del servidor.\n\n' +
        'Consultá tu estado con `/licencia estado` o `/perfil`.'
    },
    Suspendida: {
      emoji: '🟡',
      color: '#fee75c',
      titulo: 'Tu licencia de conducir fue SUSPENDIDA',
      cuerpo:
        'El Departamento de Policía **suspendió** tu licencia de conducir.\n\n' +
        '**Estado:** 🟡 **Suspendida**\n' +
        '**No debés conducir** en sesiones hasta que se reactive.\n' +
        'Si lo hacés, podés recibir multas o nuevas sanciones.\n\n' +
        'Para consultas, abrí un ticket o hablá con el personal policial en sesión.'
    },
    Revocada: {
      emoji: '🔴',
      color: '#ed4245',
      titulo: 'Tu licencia de conducir fue REVOCADA',
      cuerpo:
        'El Departamento de Policía **revocó** tu licencia de conducir.\n\n' +
        '**Estado:** 🔴 **Revocada**\n' +
        '**No debés conducir** en sesiones.\n\n' +
        'Para recuperarla:\n' +
        '• Leé el reglamento de manejo\n' +
        '• Usá `/licencia recuperar` (10 preguntas, mínimo 7 correctas)\n' +
        '• Si aprobás, se reactiva automáticamente'
    },
    'Sin licencia': {
      emoji: '⚪',
      color: '#95a5a6',
      titulo: 'Tu documentación quedó sin licencia',
      cuerpo:
        'El Departamento de Policía actualizó tu ficha a **Sin licencia**.\n\n' +
        '**Estado:** ⚪ **Sin licencia**\n' +
        'Para obtenerla de nuevo:\n' +
        '• `/licencia examen` → `/licencia tramitar` ($5.000)\n' +
        '• O comprá **Licencia Express** en `/tienda abrir` ($75.000)'
    }
  };

  const info = textos[estado] || textos['Sin licencia'];
  return new EmbedBuilder()
    .setColor(info.color)
    .setTitle(`${info.emoji} ${info.titulo}`)
    .setDescription(
      info.cuerpo +
        `\n\n**Motivo / observación:** ${motivo}\n` +
        `**Oficial a cargo:** ${oficialTag}\n\n` +
        `*${guildName} • Tránsito SWFL*`
    )
    .setTimestamp();
}

async function gestionarLicenciaPolicial(interaction) {
  const tieneRolPolicia = interaction.member.roles.cache.has(ROL_POLICIA_ID);

  if (!tieneRolPolicia) {
    const embedSinPermiso = new EmbedBuilder()
      .setTitle(`${E.cruz || '❌'} ACCESO DENEGADO`)
      .setDescription(
        'Este comando está reservado únicamente para el personal que posea el rol del **Departamento de Policía**.'
      )
      .setColor('#ff3333');
    return await interaction.reply({ embeds: [embedSinPermiso], ephemeral: true });
  }

  const usuario = interaction.options.getUser('usuario');
  const nuevoEstado = interaction.options.getString('estado');
  const motivo = interaction.options.getString('motivo') || 'Sin motivo especificado.';

  await Licencia.findOneAndUpdate(
    { usuario_id: usuario.id },
    {
      estado: nuevoEstado,
      oficial_id: interaction.user.id,
      motivo: motivo,
      fecha: new Date()
    },
    { upsert: true, new: true }
  );

  try {
    const miembro = await interaction.guild.members.fetch(usuario.id).catch(() => null);
    if (miembro) await sincronizarRolLicencia(miembro, nuevoEstado);
  } catch (_) {}

  let emojiEstado = '🟢';
  let colorEmbed = '#57f287';
  if (nuevoEstado === 'Suspendida') {
    emojiEstado = '🟡';
    colorEmbed = '#fee75c';
  } else if (nuevoEstado === 'Revocada') {
    emojiEstado = '🔴';
    colorEmbed = '#ed4245';
  } else if (nuevoEstado === 'Sin licencia') {
    emojiEstado = '⚪';
    colorEmbed = '#95a5a6';
  }

  const embedRespuesta = new EmbedBuilder()
    .setTitle(E.lista + ' Actualización de Licencia de Conducir')
    .setDescription(
      `Se ha actualizado la documentación del ciudadano <@${usuario.id}>.\n\n` +
        `• **Nuevo Estado:** ${emojiEstado} **${nuevoEstado.toUpperCase()}**\n` +
        `• **Oficial a Cargo:** <@${interaction.user.id}>\n` +
        `• **Motivo/Observación:** ${motivo}`
    )
    .setColor(colorEmbed)
    .setFooter({ text: 'Sistema de Tránsito & Control Policial' })
    .setTimestamp();

  await interaction.reply({ embeds: [embedRespuesta] });

  try {
    const dmEmbed = embedDmLicencia(
      nuevoEstado,
      motivo,
      `<@${interaction.user.id}>`,
      interaction.guild?.name || '00Y4n SWFL'
    );
    await usuario.send({ embeds: [dmEmbed] }).catch(() => null);
  } catch (_) {}
}

export default {
  data: new SlashCommandBuilder()
    .setName('licencia')
    .setDescription('Licencia de conducir SWFL: examen, estado, tramite, recuperacion y gestion policial.')
    .addSubcommand((s) => s.setName('examen').setDescription('Rendir el examen teorico de manejo'))
    .addSubcommand((s) => s.setName('estado').setDescription('Ver el estado de tu licencia'))
    .addSubcommand((s) =>
      s.setName('tramitar').setDescription(`Pagar la tasa ($${PRECIO_EMISION.toLocaleString('es-AR')}) tras aprobar el examen`)
    )
    .addSubcommand((s) =>
      s.setName('recuperar').setDescription('Solo REVOCADA: quiz de recuperacion (10 preguntas, minimo 7 correctas)')
    )
    .addSubcommand((s) => s.setName('info').setDescription('Como obtener o recuperar la licencia'))
    .addSubcommand((s) =>
      s
        .setName('swfl')
        .setDescription('Gestión policial: cambia el estado de la licencia de un ciudadano.')
        .addUserOption((o) =>
          o.setName('usuario').setDescription('Ciudadano al que se le gestionará la licencia.').setRequired(true)
        )
        .addStringOption((o) =>
          o
            .setName('estado')
            .setDescription('Nuevo estado de la licencia.')
            .setRequired(true)
            .addChoices(
              { name: '🟢 Activa', value: 'Activa' },
              { name: '🟡 Suspendida', value: 'Suspendida' },
              { name: '🔴 Revocada', value: 'Revocada' },
              { name: '⚪ Sin licencia', value: 'Sin licencia' }
            )
        )
        .addStringOption((o) =>
          o.setName('motivo').setDescription('Razón del cambio de estado (opcional).').setRequired(false)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const userId = interaction.user.id;

    if (sub === 'swfl') {
      return gestionarLicenciaPolicial(interaction);
    }

    if (sub === 'info') {
      const embed = new EmbedBuilder()
        .setColor('#8ae6fa')
        .setTitle('Licencia de Conducir — Southwest Florida')
        .setDescription(
          `**No es obligatoria** para entrar a sesiones, pero se recomienda.\n\n` +
            `### Como obtenerla\n` +
            `**A — Examen:** \`/licencia examen\` (${EXAMEN_PREGUNTAS} preg, min ${EXAMEN_MIN_CORRECTAS}) → \`/licencia tramitar\` ($${PRECIO_EMISION.toLocaleString('es-AR')})\n` +
            `**B — Express:** \`/tienda abrir\` → Licencia Express **$75.000**\n\n` +
            `### Si esta REVOCADA\n` +
            `\`/licencia recuperar\` — ${RECUP_PREGUNTAS} preguntas, min **${RECUP_MIN_CORRECTAS}** correctas. Si aprobas se reactiva.\n` +
            `Si fallas, cooldown 24h.\n\n` +
            `Reglamento: <#${CANAL_REGLAMENTO}>`
        )
        .setFooter({ text: '00Y4n • Transito SWFL' });
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (sub === 'estado') {
      const doc = await getLicencia(userId);
      const estado = doc?.estado || 'Sin licencia';
      const tieneRol = interaction.member.roles.cache.has(ROL_LICENCIA);
      let color = '#95a5a6';
      if (estado === 'Activa') color = '#57f287';
      if (estado === 'Suspendida') color = '#fee75c';
      if (estado === 'Revocada') color = '#ed4245';
      const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle('Tu licencia de conducir')
        .setDescription(
          `**Estado:** ${estado}\n` +
            `**Rol:** ${tieneRol ? 'Si' : 'No'}\n` +
            `**Metodo:** ${doc?.metodo || '—'}\n` +
            `**Puntos:** ${doc?.puntos ?? '—'}/12\n` +
            (doc?.motivo && estado !== 'Activa' && estado !== 'Sin licencia'
              ? `**Motivo:** ${doc.motivo}\n`
              : '') +
            (estado === 'Revocada'
              ? `\nUsa \`/licencia recuperar\` (${RECUP_MIN_CORRECTAS}/${RECUP_PREGUNTAS}).\n`
              : '') +
            `\nReglamento: <#${CANAL_REGLAMENTO}>`
        );
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (sub === 'tramitar') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const result = await tramitarLicencia(userId, interaction.member);
      if (!result.ok) return interaction.editReply({ content: `${E.cruz || '❌'} ${result.mensaje}` });
      return interaction.editReply({
        content: `${E.tilde || '✅'} **Licencia emitida.** Pagaste **$${PRECIO_EMISION.toLocaleString('es-AR')}**. Reglamento: <#${CANAL_REGLAMENTO}>.`
      });
    }

    if (sub === 'recuperar') {
      const doc = await getLicencia(userId);
      if (!doc || doc.estado !== 'Revocada') {
        return interaction.reply({
          content:
            `${E.cruz || '❌'} Solo con licencia **Revocada**. Tu estado: **${doc?.estado || 'Sin licencia'}**.`,
          flags: MessageFlags.Ephemeral
        });
      }
      if (doc.examenCooldownHasta && new Date(doc.examenCooldownHasta) > new Date()) {
        const ts = Math.floor(new Date(doc.examenCooldownHasta).getTime() / 1000);
        return interaction.reply({
          content: `⏳ Cooldown activo. Reintenta <t:${ts}:R>.`,
          flags: MessageFlags.Ephemeral
        });
      }
      if (tieneExamenActivo(userId)) {
        // Reinicia si el mensaje efímero se cerró o quedó colgado
        global.examenesLicencia.delete(userId);
      }
      const preguntas = mezclarRecuperacion(RECUP_PREGUNTAS);
      const nowRec = Date.now();
      global.examenesLicencia.set(userId, {
        tipo: 'recuperacion',
        preguntas,
        i: 0,
        correctas: 0,
        startedAt: nowRec,
        lastActivityAt: nowRec
      });
      return interaction.reply({
        content:
          `🔴 **Recuperacion de licencia revocada**\n` +
          `Lee <#${CANAL_REGLAMENTO}>. ${RECUP_PREGUNTAS} preguntas — min **${RECUP_MIN_CORRECTAS}** correctas.`,
        ...embedPregunta(userId, global.examenesLicencia.get(userId), 'lic_rec'),
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'examen') {
      const doc = await getLicencia(userId);
      if (doc?.estado === 'Activa') {
        return interaction.reply({ content: `${E.tilde || '✅'} Ya tenes la licencia **Activa**.`, flags: MessageFlags.Ephemeral });
      }
      if (doc?.estado === 'Revocada') {
        return interaction.reply({
          content: 'Licencia **Revocada**. Usa **`/licencia recuperar`**.',
          flags: MessageFlags.Ephemeral
        });
      }
      if (doc?.estado === 'Suspendida') {
        return interaction.reply({
          content: 'Licencia **Suspendida**. Resolvelo con Policia.',
          flags: MessageFlags.Ephemeral
        });
      }
      if (doc?.examenCooldownHasta && new Date(doc.examenCooldownHasta) > new Date()) {
        const ts = Math.floor(new Date(doc.examenCooldownHasta).getTime() / 1000);
        return interaction.reply({
          content: `⏳ Cooldown del examen. Reintenta <t:${ts}:R>.`,
          flags: MessageFlags.Ephemeral
        });
      }
      if (doc?.examenAprobadoHasta && new Date(doc.examenAprobadoHasta) > new Date()) {
        return interaction.reply({
          content: `Ya aprobaste. Tramita con \`/licencia tramitar\`.`,
          flags: MessageFlags.Ephemeral
        });
      }
      if (tieneExamenActivo(userId)) {
        // Reinicia si el mensaje efímero se cerró o quedó colgado
        global.examenesLicencia.delete(userId);
      }
      const preguntas = mezclarPreguntas(EXAMEN_PREGUNTAS);
      const nowEx = Date.now();
      global.examenesLicencia.set(userId, {
        tipo: 'examen',
        preguntas,
        i: 0,
        correctas: 0,
        startedAt: nowEx,
        lastActivityAt: nowEx
      });
      return interaction.reply({
        content: `Examen teorico — <#${CANAL_REGLAMENTO}>. Min **${EXAMEN_MIN_CORRECTAS}/${EXAMEN_PREGUNTAS}**.`,
        ...embedPregunta(userId, global.examenesLicencia.get(userId), 'lic_ex'),
        flags: MessageFlags.Ephemeral
      });
    }
  }
};

export async function handleLicenciaExamenButton(interaction) {
  const parts = interaction.customId.split(':');
  const prefix = parts[0];
  if (prefix !== 'lic_ex' && prefix !== 'lic_rec') return false;
  const userId = parts[1];
  const qIndex = Number(parts[2]);
  const choice = Number(parts[3]);
  const isRecup = prefix === 'lic_rec';

  if (interaction.user.id !== userId) {
    await interaction.reply({ content: 'Este cuestionario no es tuyo.', flags: MessageFlags.Ephemeral });
    return true;
  }
  let data = global.examenesLicencia.get(userId);
  if (!data || !examenVigente(data)) {
    if (data) global.examenesLicencia.delete(userId);
    await interaction.reply({
      content: isRecup
        ? 'Expiró o se abandonó. Usá `/licencia recuperar`.'
        : 'Expiró o se abandonó. Usá `/licencia examen`.',
      flags: MessageFlags.Ephemeral
    });
    return true;
  }
  if (qIndex !== data.i) {
    await interaction.reply({ content: 'Esa pregunta ya fue respondida.', flags: MessageFlags.Ephemeral });
    return true;
  }
  const p = data.preguntas[data.i];
  if (choice === p.correcta) data.correctas += 1;
  data.i += 1;
  data.lastActivityAt = Date.now();

  if (data.i >= data.preguntas.length) {
    global.examenesLicencia.delete(userId);
    const minOk = isRecup ? RECUP_MIN_CORRECTAS : EXAMEN_MIN_CORRECTAS;
    const ok = data.correctas >= minOk;
    const puntaje = Math.round((data.correctas / data.preguntas.length) * 100);

    if (isRecup) {
      if (ok) {
        await reactivarPorRecuperacion(userId, interaction.member, puntaje);
        await interaction.update({
          content:
            `${E.tilde || '✅'} **Recuperacion aprobada** (${data.correctas}/${data.preguntas.length} — ${puntaje}%).\n` +
            `Licencia **Activa** y rol asignado. Respeta <#${CANAL_REGLAMENTO}>.`,
          embeds: [],
          components: []
        });
      } else {
        await marcarRecuperacionFallida(userId);
        await interaction.update({
          content:
            `${E.cruz || '❌'} **No aprobaste** (${data.correctas}/${data.preguntas.length}).\n` +
            `Min **${RECUP_MIN_CORRECTAS}/${RECUP_PREGUNTAS}**. Revisa <#${CANAL_REGLAMENTO}> y reintenta en **24h**.`,
          embeds: [],
          components: []
        });
      }
      return true;
    }

    if (ok) {
      await marcarExamenAprobado(userId, puntaje);
      await interaction.update({
        content:
          `${E.tilde || '✅'} **Aprobaste** (${data.correctas}/${data.preguntas.length} — ${puntaje}%).\n` +
          `72h para \`/licencia tramitar\` ($${PRECIO_EMISION.toLocaleString('es-AR')}).`,
        embeds: [],
        components: []
      });
    } else {
      await marcarExamenFallido(userId);
      await interaction.update({
        content:
          `${E.cruz || '❌'} **No aprobaste** (${data.correctas}/${data.preguntas.length}).\n` +
          `Min **${EXAMEN_MIN_CORRECTAS}**. Revisa <#${CANAL_REGLAMENTO}> y reintenta en **12h**.`,
        embeds: [],
        components: []
      });
    }
    return true;
  }

  await interaction.update(embedPregunta(userId, data, prefix));
  return true;
}
