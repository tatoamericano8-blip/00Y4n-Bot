import { EmbedBuilder, MessageFlags } from 'discord.js';
import mongoose from 'mongoose';
import Sesion from '../../models/Session.js';
import Staff from '../../models/Staff.js';
import { E } from '../config/emojis.js';
import { PRIMARIO, ROJO_CRITICO } from './colores.js';
import { calcularPuntosSemana, obtenerMetasPorRango, horasActividad, textoRequisito, progresoCuota } from './metasCuota.js';
import { huboFastPassDesde } from './gestorFastPass.js';
import { cerrarSesionSinCuota } from './cierreSesionAutomatico.js';
import { esLinkServidorRoblox } from './linkRoblox.js';

export const CANAL_STAFF_CHAT = '1512650126928380065';
const ROL_APRENDIZ = '1525910197934100510';
const ROL_ALTO_COMANDO = '1528870731629465752';

const MIN_REACCIONES = 6;
const CANCELAR_MS = 15 * 60 * 1000;
const RECORDATORIO_MS = 20 * 60 * 1000;
const AVISO_2H = 2 * 60 * 60 * 1000;
const AVISO_3H = 3 * 60 * 60 * 1000;
const TOPE_RECORDATORIOS_MS = 6 * 60 * 60 * 1000;

export { esLinkServidorRoblox };

function menciones(sesion) {
  const ids = [sesion?.hostId, sesion?.coHostId, sesion?.supervisorId].filter(Boolean);
  return [...new Set(ids.map(String))].map((id) => `<@${id}>`).join(' ');
}

function focoDe(tipo) {
  if (tipo === 'meet') {
    return (
      `${E.dot} **Car Meet.** Orden en el lugar. Sin drift que no haga falta. Si hay temática, se cumple. Los tuneos tienen que ser realistas.`
    );
  }
  return (
    `${E.dot} **Roleplay.** Lo que se corta es el FRP grave, el antirol a propósito y el mal manejo repetido. Una falla suelta se advierte. Si se repite o es a propósito, se actúa.`
  );
}

async function lineaCuota(client, guildId, userId) {
  try {
    const guild = await client.guilds.fetch(String(guildId)).catch(() => null);
    const member = guild ? await guild.members.fetch(String(userId)).catch(() => null) : null;
    const roleIds = member?.roles?.cache ? [...member.roles.cache.keys()] : [];
    const cuota = obtenerMetasPorRango('', roleIds);
    if (cuota.exento || cuota.entrenamiento) return '';
    const staff = await Staff.findOne({ guildId: String(guildId), userId: String(userId) }).lean();
    if (progresoCuota(staff?.cuotas || {}, cuota) >= 1) return '';
    const h = horasActividad(staff?.cuotas || {});
    const pts = calcularPuntosSemana(staff?.cuotas || {});
    return `\n${E.tiempo || ''} Cuota de **${cuota.nombre}:** ${textoRequisito(cuota)}.\nLlevás host ${h.host} h · co-host ${h.cohost} h · supervisión ${h.supervision} h (**${pts}** pts, 1 pt = 1 h).`;
  } catch {
    return '';
  }
}

async function esAprendiz(client, guildId, userId) {
  try {
    const guild = await client.guilds.fetch(String(guildId));
    const member = await guild.members.fetch(String(userId));
    return member.roles.cache.has(ROL_APRENDIZ);
  } catch {
    return false;
  }
}

async function enviarStaff(client, content, embed) {
  const canal = await client.channels.fetch(CANAL_STAFF_CHAT).catch(() => null);
  if (!canal?.isTextBased?.()) return false;
  await canal.send({
    content: content || undefined,
    embeds: embed ? [embed] : undefined,
    allowedMentions: { parse: ['users'] }
  }).catch(() => null);
  return true;
}

async function avisarAltoComando(client, guildId, embed) {
  const guild = await client.guilds.fetch(String(guildId)).catch(() => null);
  if (!guild) return;
  const role = await guild.roles.fetch(ROL_ALTO_COMANDO).catch(() => null);
  if (!role) return;
  if (role.members.size === 0) await guild.members.fetch().catch(() => null);
  for (const member of role.members.values()) {
    if (member.user?.bot) continue;
    await member.send({ embeds: [embed] }).catch(() => null);
  }
}

export async function alIniciarSesion(client, sesion, hostMember) {
  if (!sesion?.hostId) return;
  const tipoTxt = sesion.tipo === 'meet' ? 'Car Meet' : 'Roleplay';
  const aprendiz = hostMember?.roles?.cache?.has(ROL_APRENDIZ)
    || (await esAprendiz(client, sesion.guildId, sesion.hostId));
  const cuota = await lineaCuota(client, sesion.guildId, sesion.hostId);

  const cuerpo = [
    `${E.flecha} **Orden de la sesión**`,
    `${E.dot} 1. Esperá reacciones. Con **${MIN_REACCIONES}** ya se puede lanzar. Si a los **15 minutos** no llegan, se cancela sola y no suma cuota.`,
    `${E.dot} 2. \`/fastpass_swfl\` con el link del servidor privado, **antes** de soltar el comienzo. Es el acceso anticipado de boosters y staff.`,
    `${E.dot} 3. \`/comienzo-rp\` o \`/comienzo-meet\` con **${MIN_REACCIONES}** reacciones. El co-host es opcional: no hace falta, pero ayuda mucho. Se asigna con \`/host\`. Si hay supervisor, entra con \`/supervisar\`.`,
    `${E.dot} 4. Si hay FRP y hay alguien que no puede entrar, \`/blacklist_swfl\`. Le bloquea la entrada solo a esta sesión.`,
    `${E.dot} 5. \`/reingreso\` es para el que llega tarde y no tiene el link. Pide reacciones y publica un acceso nuevo. Va más o menos cada 15 minutos. No se pasa el link por MD.`,
    `${E.dot} 6. \`/regenerar\` si el link se filtró o dejó de funcionar. Apaga el botón anterior y publica el nuevo, así el viejo no sirve.`,
    `${E.dot} 7. Al terminar, escribí \`Roleplay concluida.\` o \`Carmeet concluida.\`. Si hay notas, van después del punto. Si el host no puede, Alto Comando usa \`/forzar-cierre\`.`,
    '',
    focoDe(sesion.tipo),
    `${E.dot} Durante la sesión se avisa acá cada 20 minutos: vehículos baneados, el \`bannersay\` (cartel de arriba: velocidad máxima, peacetime y lo demás) y el orden.`,
    aprendiz
      ? `\n${E.warn || ''} **Estás hosteando como Aprendiz.** Podés hacerlo solo. Seguí este orden y no pases el link por privado. Un caso grave (FRP a propósito, antirol o una sanción) no lo decidas solo: preguntá en este chat antes de actuar.`
      : '',
    cuota
  ].filter(Boolean).join('\n');

  const embed = new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.manual || ''} Inicio de ${tipoTxt}`)
    .setDescription(cuerpo.slice(0, 4000));

  await enviarStaff(client, menciones(sesion), embed);
}

function textoRecordatorio(sesion, n) {
  const comandos = [
    `${E.dot} FRP y alguien que no puede seguir adentro: \`/blacklist_swfl\`.`,
    `${E.dot} El que llega tarde entra con \`/reingreso\`. No le pases el link por MD.`,
    `${E.dot} Link filtrado o vencido: \`/regenerar\`. El botón viejo deja de servir.`
  ];
  const tema = sesion?.tipo === 'meet' && sesion.tematica
    ? `\n${E.dot} Temática de esta meet: **${String(sesion.tematica).slice(0, 80)}**. Se cumple.`
    : '';
  return [
    `${E.dot} Revisá **vehículos baneados**. Sin el permiso correspondiente no se usan, aunque el jugador discuta.`,
    `${E.dot} Actualizá el **bannersay**. Es el cartel de arriba: velocidad máxima, peacetime y lo demás. El que entra ahora no vio el anuncio de Discord.`,
    `${focoDe(sesion.tipo)}${tema}`,
    comandos[n % comandos.length]
  ].join('\n');
}

export async function alLanzarSesion(client, idInicio) {
  const sesion = await Sesion.findOne({ idInicio: String(idInicio) }).catch(() => null);
  if (!sesion) return;
  const hizoFast = await huboFastPassDesde(sesion.guildId, sesion.fechaInicio || new Date());
  if (hizoFast || sesion.coach?.fastpassAvisado) return;
  sesion.coach = sesion.coach || {};
  sesion.coach.fastpassAvisado = true;
  await sesion.save().catch(() => null);
  const embed = new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.warn || ''} Faltó el FastPass`)
    .setDescription(
      `${E.dot} La sesión se liberó **sin** \`/fastpass_swfl\`.\n` +
        `${E.dot} Boosters y staff no tuvieron el acceso anticipado.\n` +
        `${E.dot} En la próxima, el FastPass va **antes** de \`/comienzo-rp\` o \`/comienzo-meet\`.`
    );
  await enviarStaff(client, menciones(sesion), embed);
}

export async function alCerrarSesion(client, sesion, { forzado = false } = {}) {
  if (!sesion?.hostId || sesion.coach?.debriefHecho) return;
  if (sesion._id) {
    const claimed = await Sesion.findOneAndUpdate(
      { _id: sesion._id, 'coach.debriefHecho': { $ne: true } },
      { $set: { 'coach.debriefHecho': true } },
      { new: true }
    ).catch(() => null);
    if (!claimed) return;
    sesion = claimed;
  }
  const tipoTxt = sesion.tipo === 'meet' ? 'Car Meet' : 'Roleplay';
  const minutos = Number(sesion.duracionMinutos) || 0;
  const pico = Number(sesion.reaccionesPico) || (sesion.reacciones || []).length || 0;
  const reingresos = Array.isArray(sesion.reinvitaciones) ? sesion.reinvitaciones.length : 0;
  const llego = minutos >= 15 && pico >= MIN_REACCIONES;
  const faltas = [];
  if (llego) {
    if (!sesion.coach?.fastpassAvisado) {
      const hizo = await huboFastPassDesde(sesion.guildId, sesion.fechaInicio || 0).catch(() => true);
      if (!hizo) faltas.push('No se usó `/fastpass_swfl`.');
    } else {
      faltas.push('Se lanzó sin `/fastpass_swfl`.');
    }
    if (minutos >= 25 && reingresos === 0) {
      faltas.push('No hubo `/reingreso`. Los que llegaron tarde no tenían forma ordenada de entrar.');
    }
  }
  let cierreTxt;
  if (forzado) {
    cierreTxt = `${E.cruz} Fue un **cierre forzado**. No suma cuota.`;
  } else if (!llego) {
    const reaccionTxt = pico === 1 ? '**1** reacción' : `**${pico}** reacciones`;
    const tiempoTxt = minutos > 0 ? `**${minutos} min**` : 'sin duración registrada';
    cierreTxt =
      `${E.cruz} **No fue un cierre normal.** Duró ${tiempoTxt} y el inicio tuvo ${reaccionTxt}.\n` +
      `${E.dot} Para contarla como sesión hacen falta al menos **${MIN_REACCIONES}** reacciones y **15 min**. Quedó corto, así que no se evalúa el FastPass ni el reingreso.`;
  } else {
    cierreTxt = `${E.dot} Cierre normal.`;
  }
  const cuota = await lineaCuota(client, sesion.guildId, sesion.hostId);
  const embed = new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.tilde || ''} Cierre de ${tipoTxt}`)
    .setDescription(
      [
        `${E.dot} **Duración:** ${minutos ? `${minutos} min` : 'no registrada'}`,
        `${E.dot} **Reacciones en el inicio:** ${pico}`,
        cierreTxt,
        faltas.length ? `\n${E.warn || ''} **Para la próxima**\n${faltas.map((f) => `${E.dot} ${f}`).join('\n')}` : '',
        cuota
      ].filter(Boolean).join('\n').slice(0, 4000)
    );
  await enviarStaff(client, menciones(sesion), embed);
}

const avisosLinkHC = new Map();

export async function rechazarLink(interaction, raw, motivo) {
  await interaction.reply({
    content:
      `${E.cruz || '❌'} Ese link no se puede usar (${motivo}). El comando **no se ejecutó**.\n` +
      `Tiene que ser un servidor de **roblox.com**: \`privateServerLinkCode\`, \`/share\` o \`/games/\`.`,
    flags: MessageFlags.Ephemeral
  });
  const quien = interaction.user?.id;
  const ahora = Date.now();
  const ultimo = quien ? avisosLinkHC.get(quien) || 0 : 0;
  if (quien && ahora - ultimo < 10 * 60 * 1000) return;
  if (quien) avisosLinkHC.set(quien, ahora);
  const embed = new EmbedBuilder()
    .setColor(ROJO_CRITICO)
    .setTitle(`${E.cruz || ''} Link rechazado`)
    .setDescription(
      `${E.dot} <@${quien}> intentó publicar un link que no es un servidor de Roblox.\n` +
        `${E.dot} **Comando:** \`/${interaction.commandName}\`\n` +
        `${E.dot} **Motivo:** ${motivo}\n` +
        `${E.dot} **Texto:** \`${String(raw || '').slice(0, 180).replace(/`/g, '')}\``
    );
  await enviarStaff(interaction.client, quien ? `<@${quien}>` : '', embed);
  if (interaction.guildId) await avisarAltoComando(interaction.client, interaction.guildId, embed);
}

async function contarReacciones(client, sesion) {
  let n = Math.max(
    Array.isArray(sesion.reacciones) ? sesion.reacciones.length : 0,
    Number(sesion.reaccionesPico) || 0
  );
  if (!sesion.channelId || !sesion.idInicio) return n;
  const canal = await client.channels.fetch(sesion.channelId).catch(() => null);
  const msg = canal && (await canal.messages.fetch(sesion.idInicio).catch(() => null));
  if (!msg) return n;
  for (const reac of msg.reactions.cache.values()) {
    let bots = 1;
    try {
      const users = await reac.users.fetch();
      bots = users.filter((u) => u.bot).size;
    } catch { /* el bot reacciona al publicar el inicio */ }
    n = Math.max(n, Math.max(0, (reac.count || 0) - bots));
  }
  return n;
}

async function cancelarPorReacciones(client, sesion, cantidad) {
  const claimed = await Sesion.findOneAndUpdate(
    {
      _id: sesion._id,
      estado: 'esperando_reacciones',
      'coach.cancelando': { $ne: true }
    },
    { $set: { 'coach.cancelando': true, 'coach.debriefHecho': true } }
  );
  if (!claimed) return;

  let channel = null;
  if (sesion.channelId) {
    channel = await client.channels.fetch(sesion.channelId).catch(() => null);
    if (channel?.isTextBased?.() && sesion.idInicio) {
      const msg = await channel.messages.fetch(sesion.idInicio).catch(() => null);
      if (msg) await msg.delete().catch(() => null);
    }
  }

  await cerrarSesionSinCuota(claimed, {
    motivo: `No llegó a ${MIN_REACCIONES} reacciones en 15 minutos (había ${cantidad}).`,
    channel,
    client
  });

  const embed = new EmbedBuilder()
    .setColor(ROJO_CRITICO)
    .setTitle(`${E.cruz || ''} Inicio cancelado`)
    .setDescription(
      `${E.dot} No llegó a **${MIN_REACCIONES}** reacciones en 15 minutos. Había **${cantidad}**.\n` +
        `${E.dot} Se canceló sola. **No suma cuota.**\n` +
        `${E.dot} Cuando haya gente, se vuelve a abrir escribiendo el inicio en el canal.`
    );
  await enviarStaff(client, menciones(sesion), embed);
}

async function recordarActiva(client, sesion) {
  const inicio = new Date(sesion.fechaLanzamiento || sesion.fechaInicio || Date.now()).getTime();
  const ya = Date.now() - inicio;
  const coach = sesion.coach || {};
  const set = {};

  let avisoFuerte = false;
  if (ya >= AVISO_3H && !coach.aviso3h) {
    avisoFuerte = true;
    set['coach.aviso3h'] = true;
    const embed = new EmbedBuilder()
      .setColor(ROJO_CRITICO)
      .setTitle(`${E.tiempo || ''} Llevan más de 3 horas`)
      .setDescription(
        `${E.dot} La sesión sigue abierta.\n` +
          `${E.dot} Si ya terminó: \`Roleplay concluida.\` o \`Carmeet concluida.\`.\n` +
          `${E.dot} Si el host no puede: Alto Comando, \`/forzar-cierre\`.`
      );
    await enviarStaff(client, menciones(sesion), embed);
    if (sesion.guildId) await avisarAltoComando(client, sesion.guildId, embed);
  } else if (ya >= AVISO_2H && !coach.aviso2h) {
    avisoFuerte = true;
    set['coach.aviso2h'] = true;
    const embed = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.tiempo || ''} Llevan 2 horas`)
      .setDescription(
        `${E.dot} Si la sesión ya cerró en el juego, escribí \`Roleplay concluida.\` o \`Carmeet concluida.\`.\n` +
          `${E.dot} Si sigue, actualizá el bannersay (velocidad, peacetime y lo demás) y seguí el orden.`
      );
    await enviarStaff(client, menciones(sesion), embed);
  }

  const ultimo = coach.ultimoRecordatorio ? new Date(coach.ultimoRecordatorio).getTime() : 0;
  if (!avisoFuerte && ya >= RECORDATORIO_MS && ya < TOPE_RECORDATORIOS_MS && Date.now() - ultimo >= RECORDATORIO_MS) {
    const n = Number(coach.recordatorios) || 0;
    set['coach.ultimoRecordatorio'] = new Date();
    set['coach.recordatorios'] = n + 1;
    const embed = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.manual || ''} Recordatorio de sesión`)
      .setDescription(textoRecordatorio(sesion, n));
    await enviarStaff(client, menciones(sesion), embed);
  }

  if (Object.keys(set).length) {
    await Sesion.updateOne({ _id: sesion._id }, { $set: set }).catch(() => null);
  }
}

export async function reaccionesDelInicio(client, sesion) {
  return contarReacciones(client, sesion || {});
}

const MINIMO_PARA_LANZAR = MIN_REACCIONES;
export { MINIMO_PARA_LANZAR };

export async function tickEntrenador(client) {
  if (mongoose.connection.readyState !== 1) return;
  const ahora = Date.now();
  const abiertas = await Sesion.find({
    estado: { $in: ['esperando_reacciones', 'activa'] }
  }).limit(20);

  for (const sesion of abiertas) {
    try {
      if (sesion.estado === 'esperando_reacciones') {
        const edad = ahora - new Date(sesion.fechaInicio || 0).getTime();
        if (edad >= CANCELAR_MS) {
          const n = await contarReacciones(client, sesion);
          if (n < MIN_REACCIONES) await cancelarPorReacciones(client, sesion, n);
        }
        continue;
      }
      await recordarActiva(client, sesion);
    } catch (error) {
      console.error('[entrenador]', error?.message || error);
    }
  }
}

export function iniciarEntrenadorStaff(client) {
  const correr = () => {
    tickEntrenador(client).catch((error) => {
      console.error('[entrenador] tick:', error?.message || error);
    });
  };
  setTimeout(correr, 30000);
  setInterval(correr, 60 * 1000);
}
