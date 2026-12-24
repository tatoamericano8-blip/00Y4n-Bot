import { EmbedBuilder, MessageFlags } from 'discord.js';
import { E } from '../../../config/emojis.js';
import { PRIMARIO, ROJO_CRITICO } from '../../../utils/colores.js';
import { discordToRoblox, obtenerUsuarioRoblox, obtenerHeadshotRoblox } from '../../../utils/gestorBloxlink.js';
import { agregarSaldo } from '../../../utils/gestorEconomia.js';
import { obtenerBountyActivo, guardarBountyActivo, cerrarBountyActivo } from '../../../utils/gestorBounties.js';

const ROL_POLICIA_ID = '1529146302783422706';
const CANAL_BOUNTY_ID = '1558311079560347658';

export const NIVELES_BOUNTY = {
  bajo: { label: 'Bajo', monto: 25_000 },
  medio: { label: 'Medio', monto: 50_000 },
  alto: { label: 'Alto', monto: 100_000 }
};

function fmt$(n) {
  return `$${Number(n).toLocaleString('es-AR')}`;
}

function esPolicia(interaction) {
  return interaction.member?.roles?.cache?.has(ROL_POLICIA_ID);
}

async function cartel(channelId, client, mensajeId) {
  const canal = await client.channels.fetch(channelId).catch(() => null);
  if (!canal?.isTextBased?.()) return null;
  if (!mensajeId) return { canal, mensaje: null };
  const mensaje = await canal.messages.fetch(mensajeId).catch(() => null);
  return { canal, mensaje };
}

function embedBuscado(bounty, oficialId) {
  return new EmbedBuilder()
    .setColor(ROJO_CRITICO)
    .setTitle(`${E.shot || E.warn} Bounty del estado`)
    .setThumbnail(bounty.foto || undefined)
    .setDescription(
      `${E.dot} **Ciudadano:** <@${bounty.usuarioId}>\n` +
      `${E.dot} **Roblox:** [${bounty.robloxName}](https://www.roblox.com/users/${bounty.robloxId}/profile)\n` +
      `${E.dot} **Nivel:** ${bounty.nivelLabel}\n` +
      `${E.money || ''} **Recompensa:** ${fmt$(bounty.monto)}\n` +
      `${E.dot} **Motivo:** ${bounty.motivo}\n` +
      `${E.dot} **Emitido por:** <@${oficialId}>\n\n` +
      `*Buscado. Si lo entregás en la comisaría, un oficial confirma el pago.*`
    )
    .setTimestamp();
}

export async function ejecutarBounty(interaction) {
  if (!esPolicia(interaction)) {
    return interaction.reply({
      content: `${E.cruz || '❌'} **Acceso denegado.** Solo la **Policía de Sarasota** puede gestionar bounties.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const sub = interaction.options.getSubcommand();
  if (sub === 'emitir') return emitir(interaction);
  if (sub === 'pagar') return pagar(interaction);
  if (sub === 'retirar') return retirar(interaction);

  return interaction.reply({
    content: `${E.cruz || '❌'} Subcomando de bounty no reconocido.`,
    flags: MessageFlags.Ephemeral
  });
}

async function emitir(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const ciudadano = interaction.options.getUser('usuario');
  const nivelKey = interaction.options.getString('nivel');
  const motivo = String(interaction.options.getString('motivo') || '').trim().slice(0, 300);
  const nivel = NIVELES_BOUNTY[nivelKey];

  if (!ciudadano || ciudadano.bot || !nivel || !motivo) {
    return interaction.editReply({ content: `${E.cruz || '❌'} Datos inválidos.` });
  }
  if (ciudadano.id === interaction.user.id) {
    return interaction.editReply({ content: `${E.cruz || '❌'} No podés emitirte un bounty a vos mismo.` });
  }

  const miembro = await interaction.guild.members.fetch(ciudadano.id).catch(() => null);
  if (!miembro) {
    return interaction.editReply({ content: `${E.cruz || '❌'} Ese usuario no está en el servidor.` });
  }

  const ya = await obtenerBountyActivo(ciudadano.id);
  if (ya) {
    return interaction.editReply({
      content: `${E.cruz || '❌'} <@${ciudadano.id}> ya tiene un bounty **${ya.nivelLabel}** activo (${fmt$(ya.monto)}).`
    });
  }

  const link = await discordToRoblox(interaction.guild.id, ciudadano.id);
  if (!link.ok) {
    const porque = link.reason === 'missing_api_key'
      ? 'Bloxlink no está configurado en el bot.'
      : 'Ese ciudadano no está verificado con Bloxlink.';
    return interaction.editReply({ content: `${E.cruz || '❌'} ${porque} Sin Roblox no se publica el cartel.` });
  }

  const roblox = await obtenerUsuarioRoblox(link.robloxId);
  const foto = await obtenerHeadshotRoblox(link.robloxId);
  const robloxName = roblox?.name || link.robloxId;

  const canal = await interaction.client.channels.fetch(CANAL_BOUNTY_ID).catch(() => null);
  if (!canal?.isTextBased?.()) {
    return interaction.editReply({ content: `${E.cruz || '❌'} No pude acceder al canal de bounties.` });
  }

  const bounty = {
    usuarioId: ciudadano.id,
    robloxId: link.robloxId,
    robloxName,
    foto,
    nivel: nivelKey,
    nivelLabel: nivel.label,
    monto: nivel.monto,
    motivo,
    oficialId: interaction.user.id,
    estado: 'ACTIVO',
    canalId: CANAL_BOUNTY_ID,
    mensajeId: null,
    fecha: new Date().toISOString()
  };

  const mensaje = await canal.send({
    content: `${E.warn || ''} **Bounty activo** · <@${ciudadano.id}>`,
    embeds: [embedBuscado(bounty, interaction.user.id)],
    allowedMentions: { users: [ciudadano.id] }
  });

  bounty.mensajeId = mensaje.id;
  await guardarBountyActivo(bounty);

  try {
    await ciudadano.send({
      embeds: [
        new EmbedBuilder()
          .setColor(ROJO_CRITICO)
          .setTitle(`${E.shot || E.warn} Tenés un bounty del estado`)
          .setDescription(
            `La policía de Sarasota te marcó como **alto riesgo**.\n\n` +
            `${E.dot} **Nivel:** ${nivel.label}\n` +
            `${E.money || ''} **Recompensa por tu entrega:** ${fmt$(nivel.monto)}\n` +
            `${E.dot} **Motivo:** ${motivo}`
          )
          .setTimestamp()
      ]
    });
  } catch {
    /* DM cerrado */
  }

  return interaction.editReply({
    content: `${E.tilde || '✅'} Bounty **${nivel.label}** publicado (${fmt$(nivel.monto)}) sobre <@${ciudadano.id}>. Cartel: ${mensaje.url}`
  });
}

async function pagar(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const ciudadano = interaction.options.getUser('usuario');
  const cazador = interaction.options.getUser('cazador');

  if (!ciudadano || !cazador || cazador.bot) {
    return interaction.editReply({ content: `${E.cruz || '❌'} Datos inválidos.` });
  }
  if (cazador.id === ciudadano.id) {
    return interaction.editReply({ content: `${E.cruz || '❌'} Quien entrega no puede ser el mismo buscado.` });
  }

  const miembroCazador = await interaction.guild.members.fetch(cazador.id).catch(() => null);
  if (!miembroCazador) {
    return interaction.editReply({ content: `${E.cruz || '❌'} Quien entrega no está en el servidor.` });
  }

  const activo = await obtenerBountyActivo(ciudadano.id);
  if (!activo) {
    return interaction.editReply({ content: `${E.cruz || '❌'} <@${ciudadano.id}> no tiene un bounty activo.` });
  }

  const cerrado = await cerrarBountyActivo(ciudadano.id, {
    estado: 'PAGADO',
    cazadorId: cazador.id,
    pagadoPor: interaction.user.id,
    fechaCierre: new Date().toISOString()
  });
  if (!cerrado) {
    return interaction.editReply({ content: `${E.cruz || '❌'} Ese bounty acaba de cerrarse. No se pagó.` });
  }

  const saldo = await agregarSaldo(cazador.id, activo.monto, {
    tipo: 'INGRESO',
    motivo: `Bounty ${activo.nivelLabel} — entrega de ${ciudadano.id}`,
    executorId: interaction.user.id
  });

  const embed = new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.esposas || E.tilde} Bounty entregado`)
    .setThumbnail(activo.foto || undefined)
    .setDescription(
      `${E.dot} **Ciudadano:** <@${ciudadano.id}>\n` +
      `${E.dot} **Roblox:** [${activo.robloxName}](https://www.roblox.com/users/${activo.robloxId}/profile)\n` +
      `${E.dot} **Nivel:** ${activo.nivelLabel}\n` +
      `${E.money || ''} **Recompensa pagada:** ${fmt$(activo.monto)}\n` +
      `${E.dot} **Entregado por:** <@${cazador.id}>\n` +
      `${E.dot} **Confirmó:** <@${interaction.user.id}>\n` +
      `${E.dot} **Motivo original:** ${activo.motivo}`
    )
    .setTimestamp();

  const ref = await cartel(activo.canalId, interaction.client, activo.mensajeId);
  if (ref?.mensaje) {
    await ref.mensaje.edit({ content: `${E.tilde || '✅'} **Entregado** · <@${ciudadano.id}>`, embeds: [embed] }).catch(() => null);
  } else if (ref?.canal) {
    await ref.canal.send({ embeds: [embed] }).catch(() => null);
  }

  try {
    await cazador.send({
      embeds: [
        new EmbedBuilder()
          .setColor(PRIMARIO)
          .setTitle(`${E.money || ''} Recompensa de bounty`)
          .setDescription(
            `La policía confirmó la entrega de <@${ciudadano.id}>.\n` +
            `Se te acreditaron **${fmt$(activo.monto)}**. Saldo: **${fmt$(saldo)}**.`
          )
          .setTimestamp()
      ]
    });
  } catch {
    /* DM cerrado */
  }

  return interaction.editReply({
    content: `${E.tilde || '✅'} Pagaste **${fmt$(activo.monto)}** a <@${cazador.id}> por entregar a <@${ciudadano.id}>.`
  });
}

async function retirar(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const ciudadano = interaction.options.getUser('usuario');
  const motivo = String(interaction.options.getString('motivo') || '').trim().slice(0, 300);
  if (!ciudadano || !motivo) {
    return interaction.editReply({ content: `${E.cruz || '❌'} Datos inválidos.` });
  }

  const activo = await obtenerBountyActivo(ciudadano.id);
  if (!activo) {
    return interaction.editReply({ content: `${E.cruz || '❌'} <@${ciudadano.id}> no tiene un bounty activo.` });
  }

  await cerrarBountyActivo(ciudadano.id, {
    estado: 'RETIRADO',
    motivoRetiro: motivo,
    pagadoPor: interaction.user.id,
    fechaCierre: new Date().toISOString()
  });

  const embed = new EmbedBuilder()
    .setColor(ROJO_CRITICO)
    .setTitle(`${E.cruz || '❌'} Bounty retirado`)
    .setThumbnail(activo.foto || undefined)
    .setDescription(
      `${E.dot} **Ciudadano:** <@${ciudadano.id}>\n` +
      `${E.dot} **Roblox:** [${activo.robloxName}](https://www.roblox.com/users/${activo.robloxId}/profile)\n` +
      `${E.dot} **Nivel:** ${activo.nivelLabel}\n` +
      `${E.dot} **Recompensa:** no se pagó\n` +
      `${E.dot} **Retirado por:** <@${interaction.user.id}>\n` +
      `${E.dot} **Motivo:** ${motivo}`
    )
    .setTimestamp();

  const ref = await cartel(activo.canalId, interaction.client, activo.mensajeId);
  if (ref?.mensaje) {
    await ref.mensaje.edit({ content: `${E.cruz || '❌'} **Bounty retirado** · <@${ciudadano.id}>`, embeds: [embed] }).catch(() => null);
  }

  return interaction.editReply({
    content: `${E.tilde || '✅'} Bounty de <@${ciudadano.id}> retirado. No se pagó recompensa.`
  });
}

export function agregarGrupoBounty(builder) {
  return builder.addSubcommandGroup((group) =>
    group
      .setName('bounty')
      .setDescription('Recompensa del estado por un ciudadano de alto riesgo.')
      .addSubcommand((sub) =>
        sub
          .setName('emitir')
          .setDescription('Publica un bounty con la foto de Roblox del ciudadano.')
          .addUserOption((opt) =>
            opt.setName('usuario').setDescription('Ciudadano buscado, verificado con Bloxlink.').setRequired(true)
          )
          .addStringOption((opt) =>
            opt
              .setName('nivel')
              .setDescription('Nivel de la recompensa.')
              .setRequired(true)
              .addChoices(
                { name: 'Bajo — $25.000', value: 'bajo' },
                { name: 'Medio — $50.000', value: 'medio' },
                { name: 'Alto — $100.000', value: 'alto' }
              )
          )
          .addStringOption((opt) =>
            opt.setName('motivo').setDescription('Por qué la policía lo marca de alto riesgo.').setRequired(true).setMaxLength(300)
          )
      )
      .addSubcommand((sub) =>
        sub
          .setName('pagar')
          .setDescription('Confirma la entrega en comisaría y paga al que lo llevó.')
          .addUserOption((opt) =>
            opt.setName('usuario').setDescription('Ciudadano que tenía el bounty.').setRequired(true)
          )
          .addUserOption((opt) =>
            opt.setName('cazador').setDescription('Quien lo entregó en la comisaría.').setRequired(true)
          )
      )
      .addSubcommand((sub) =>
        sub
          .setName('retirar')
          .setDescription('Cancela un bounty activo sin pagar.')
          .addUserOption((opt) =>
            opt.setName('usuario').setDescription('Ciudadano con bounty activo.').setRequired(true)
          )
          .addStringOption((opt) =>
            opt.setName('motivo').setDescription('Por qué se retira.').setRequired(true).setMaxLength(300)
          )
      )
  );
}
