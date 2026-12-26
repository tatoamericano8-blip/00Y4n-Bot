import { PermissionFlagsBits } from 'discord.js';
import { createEmbed } from './embeds.js';
import { logger } from './logger.js';
import { E } from '../config/emojis.js';
import { ModerationService } from '../services/moderationService.js';
import { WarningService } from '../services/warningService.js';
import { logModerationAction } from './moderation.js';
import { checkRateLimit } from './rateLimiter.js';

const ROL_GERENTE = '1452684893850177587';
const ROL_STAFF = '1512120103771050005';
const SOLO_GERENTE = new Set(['ban', 'massban', 'masskick']);
const COMANDOS = new Set(['ban', 'kick', 'warn', 'timeout', 'unban', 'untimeout', 'massban', 'masskick']);

const USO = {
  ban: '`-ban @usuario motivo`\nOpcional: `dias:1` a `dias:7` para borrar mensajes de esos días.',
  kick: '`-kick @usuario motivo`\nEl motivo es opcional.',
  warn: '`-warn @usuario motivo`\nEl motivo es obligatorio.',
  timeout: '`-timeout @usuario 30m motivo`\nDuración: `5m`, `1h`, `6h`, `1d`, `1sem`. El motivo es opcional.',
  untimeout: '`-untimeout @usuario motivo`\nEl motivo es opcional.',
  unban: '`-unban @usuario motivo`\nTambién vale el ID si no está en el servidor. El motivo es opcional.',
  massban: '`-massban @usuario @usuario motivo`\nHasta 20. Opcional: `dias:1` a `dias:7`.',
  masskick: '`-masskick @usuario @usuario motivo`\nHasta 20. El motivo es opcional.'
};

function embed(titulo, descripcion, color) {
  return createEmbed({
    title: titulo,
    description: descripcion,
    color,
    timestamp: true
  });
}

async function avisar(message, titulo, descripcion, color) {
  await message.channel.send({
    embeds: [embed(titulo, descripcion, color)],
    allowedMentions: { parse: [] }
  }).catch(() => null);
}

function textoError(error) {
  const raw = String(error?.userMessage || error?.message || '');
  if (/equal or higher role than you/i.test(raw)) return 'No podés accionar a alguien con un rol igual o más alto que el tuyo.';
  if (/equal or higher role than me/i.test(raw)) return 'No puedo accionar a ese usuario. El rol del bot está por debajo.';
  if (/not currently banned/i.test(raw)) return 'Ese usuario no está baneado.';
  if (/not currently timed out/i.test(raw)) return 'Ese usuario no está silenciado.';
  if (/cannot timeout|cannot kick|cannot ban|do not have permission/i.test(raw)) return 'No pude hacerlo. Revisá que el rol del bot esté por encima.';
  return raw || 'No se pudo completar.';
}

function extraer(texto) {
  const ids = [];
  const re = /<@!?(\d{17,20})>|\b(\d{17,20})\b/g;
  let m;
  while ((m = re.exec(texto))) ids.push(m[1] || m[2]);
  const unicos = [];
  for (const id of ids) if (!unicos.includes(id)) unicos.push(id);
  const resto = texto
    .replace(/<@!?\d{17,20}>/g, ' ')
    .replace(/\b\d{17,20}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { ids: unicos, resto };
}

function sacarDias(texto) {
  const m = String(texto || '').match(/\bdias\s*[:=]?\s*([0-7])\b/i);
  if (!m) return { dias: 0, texto: String(texto || '').trim() };
  return {
    dias: Number(m[1]),
    texto: texto.replace(m[0], ' ').replace(/\s+/g, ' ').trim()
  };
}

function sacarDuracion(texto) {
  const m = String(texto || '').match(/^(\d+)\s*(minutos|minuto|mins|min|semanas|semana|sem|horas|hora|dias|días|dia|día|m|h|d|s)\b\s*/i);
  if (!m) return null;
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  let ms = 0;
  let unidad = 'minutos';
  if (u === 'm' || u.startsWith('min')) {
    ms = n * 60 * 1000;
    unidad = n === 1 ? 'minuto' : 'minutos';
  } else if (u === 'h' || u.startsWith('hora')) {
    ms = n * 60 * 60 * 1000;
    unidad = n === 1 ? 'hora' : 'horas';
  } else if (u === 'd' || u.startsWith('dia') || u.startsWith('dí')) {
    ms = n * 24 * 60 * 60 * 1000;
    unidad = n === 1 ? 'día' : 'días';
  } else {
    ms = n * 7 * 24 * 60 * 60 * 1000;
    unidad = n === 1 ? 'semana' : 'semanas';
  }
  const max = 28 * 24 * 60 * 60 * 1000;
  if (!Number.isFinite(ms) || ms < 60 * 1000 || ms > max) {
    return { error: 'La duración va de 1 minuto a 28 días.' };
  }
  return { ms, display: n + ' ' + unidad, resto: texto.slice(m[0].length).trim() };
}

async function usuarioDe(client, id) {
  return client.users.fetch(id).catch(() => null);
}

export async function intentarModeracionPorTexto(message) {
  const crudo = String(message.content || '').trim();
  const encontrado = crudo.match(/^-([a-z]+)\b\s*([\s\S]*)$/i);
  if (!encontrado) return false;
  const comando = encontrado[1].toLowerCase();
  if (!COMANDOS.has(comando)) return false;

  if (!message.member) {
    message.member = await message.guild.members.fetch(message.author.id).catch(() => null);
  }
  const esGerente = message.member?.roles?.cache?.has(ROL_GERENTE);
  const esStaff = message.member?.roles?.cache?.has(ROL_STAFF);
  if (!esGerente && !esStaff) return false;

  if (SOLO_GERENTE.has(comando) && !esGerente) {
    await avisar(message, 'Moderación', 'Eso solo lo puede usar **Gerente de Staff**.', 'error');
    return true;
  }

  const resto = encontrado[2].trim();
  if (!resto) {
    await avisar(message, comando, USO[comando], 'primary');
    return true;
  }

  try {
    const hecho = await ejecutar(message, comando, resto);
    if (hecho) await message.delete().catch(() => null);
  } catch (error) {
    logger.error('Error en moderación por texto (' + comando + '):', error);
    await avisar(message, 'Moderación', textoError(error), 'error');
  }
  return true;
}

async function ejecutar(message, comando, resto) {
  const { ids, resto: sinIds } = extraer(resto);
  const { dias, texto } = sacarDias(sinIds);
  const motivo = texto || '';
  const me = message.guild.members.me;

  if (comando === 'ban' || comando === 'massban' || comando === 'unban') {
    if (!me?.permissions?.has(PermissionFlagsBits.BanMembers)) {
      await avisar(message, 'Moderación', 'El bot necesita el permiso **Banear miembros**.', 'error');
      return false;
    }
  }
  if (comando === 'kick' || comando === 'masskick') {
    if (!me?.permissions?.has(PermissionFlagsBits.KickMembers)) {
      await avisar(message, 'Moderación', 'El bot necesita el permiso **Expulsar miembros**.', 'error');
      return false;
    }
  }
  if (comando === 'timeout' || comando === 'untimeout') {
    if (!me?.permissions?.has(PermissionFlagsBits.ModerateMembers)) {
      await avisar(message, 'Moderación', 'El bot necesita el permiso **Moderar miembros**.', 'error');
      return false;
    }
  }

  if (comando === 'ban') return unUsuario(message, ids, motivo, dias);
  if (comando === 'kick') return unKick(message, ids, motivo);
  if (comando === 'warn') return unWarn(message, ids, motivo);
  if (comando === 'timeout') return unTimeout(message, ids, motivo || sinIds);
  if (comando === 'untimeout') return unUntimeout(message, ids, motivo);
  if (comando === 'unban') return unUnban(message, ids, motivo);
  if (comando === 'massban') return unMassBan(message, ids, motivo, dias);
  if (comando === 'masskick') return unMassKick(message, ids, motivo);
  return false;
}

async function unUsuario(message, ids, motivo, dias) {
  if (ids.length !== 1) {
    await avisar(message, 'Ban', USO.ban, 'error');
    return false;
  }
  const id = ids[0];
  if (id === message.author.id) throw new Error('No podés banearte a vos mismo.');
  if (id === message.client.user.id) throw new Error('No podés banear al bot.');
  const user = await usuarioDe(message.client, id);
  if (!user) throw new Error('No encontré a ese usuario.');
  const reason = motivo || 'Sin motivo especificado';
  const result = await ModerationService.banUser({
    guild: message.guild,
    user,
    moderator: message.member,
    reason,
    deleteDays: dias
  });
  const extra = dias ? '\n**Mensajes borrados:** ' + dias + ' día' + (dias === 1 ? '' : 's') : '';
  await avisar(
    message,
    'Ban',
    `**${user.tag}** fue baneado.\n**Motivo:** ${reason}\n**Caso:** #${result.caseId}${extra}`,
    'error'
  );
  return true;
}

async function unKick(message, ids, motivo) {
  if (ids.length !== 1) {
    await avisar(message, 'Kick', USO.kick, 'error');
    return false;
  }
  const id = ids[0];
  if (id === message.author.id) throw new Error('No podés expulsarte a vos mismo.');
  if (id === message.client.user.id) throw new Error('No podés expulsar al bot.');
  const member = await message.guild.members.fetch(id).catch(() => null);
  if (!member) throw new Error('Ese usuario no está en el servidor.');
  const reason = motivo || 'Sin motivo especificado';
  const result = await ModerationService.kickUser({
    guild: message.guild,
    member,
    moderator: message.member,
    reason
  });
  await avisar(
    message,
    'Kick',
    `**${member.user.tag}** fue expulsado.\n**Motivo:** ${reason}\n**Caso:** #${result.caseId}`,
    'warning'
  );
  return true;
}

async function unWarn(message, ids, motivo) {
  if (ids.length !== 1 || !motivo) {
    await avisar(message, 'Warn', USO.warn, 'warning');
    return false;
  }
  const id = ids[0];
  if (id === message.author.id) throw new Error('No podés advertirte a vos mismo.');
  const member = await message.guild.members.fetch(id).catch(() => null);
  if (!member) throw new Error('Ese usuario no está en el servidor.');
  const result = await WarningService.addWarning({
    guildId: message.guild.id,
    userId: id,
    moderatorId: message.author.id,
    reason: motivo,
    timestamp: Date.now()
  });
  if (!result?.success) throw new Error('No se pudo guardar la advertencia.');
  const total = result.totalCount;
  await logModerationAction({
    client: message.client,
    guild: message.guild,
    event: {
      action: 'User Warned',
      target: `${member.user.tag} (${id})`,
      executor: `${message.author.tag} (${message.author.id})`,
      reason: motivo,
      metadata: {
        userId: id,
        moderatorId: message.author.id,
        totalWarns: total,
        warningNumber: total,
        warningId: result.id
      }
    }
  });
  await avisar(
    message,
    'Warn',
    `**${member.user.tag}** fue advertido.\n**Motivo:** ${motivo}\n**Total:** ${total}`,
    'warning'
  );
  member.send(
    `Recibiste una advertencia en **${message.guild.name}**.\n**Motivo:** ${motivo}\n**Total:** ${total}`
  ).catch(() => null);
  return true;
}

async function unTimeout(message, ids, textoOriginal) {
  const { resto } = extraer(textoOriginal);
  const duracion = sacarDuracion(resto);
  if (ids.length !== 1 || !duracion || duracion.error) {
    await avisar(message, 'Timeout', duracion?.error || USO.timeout, 'primary');
    return false;
  }
  const id = ids[0];
  if (id === message.author.id) throw new Error('No podés silenciarte a vos mismo.');
  if (id === message.client.user.id) throw new Error('No podés silenciar al bot.');
  const member = await message.guild.members.fetch(id).catch(() => null);
  if (!member) throw new Error('Ese usuario no está en el servidor.');
  const reason = duracion.resto || 'Sin motivo especificado';
  const result = await ModerationService.timeoutUser({
    guild: message.guild,
    member,
    moderator: message.member,
    durationMs: duracion.ms,
    reason
  });
  await avisar(
    message,
    'Timeout',
    `**${member.user.tag}** quedó silenciado por **${duracion.display}**.\n**Motivo:** ${reason}\n**Caso:** #${result.caseId}`,
    'primary'
  );
  return true;
}

async function unUntimeout(message, ids, motivo) {
  if (ids.length !== 1) {
    await avisar(message, 'Untimeout', USO.untimeout, 'primary');
    return false;
  }
  const member = await message.guild.members.fetch(ids[0]).catch(() => null);
  if (!member) throw new Error('Ese usuario no está en el servidor.');
  const reason = motivo || 'Timeout removido por un moderador';
  await ModerationService.removeTimeoutUser({
    guild: message.guild,
    member,
    moderator: message.member,
    reason
  });
  await avisar(
    message,
    'Untimeout',
    `Se le sacó el silencio a **${member.user.tag}**.\n**Motivo:** ${reason}`,
    'success'
  );
  return true;
}

async function unUnban(message, ids, motivo) {
  if (ids.length !== 1) {
    await avisar(message, 'Unban', USO.unban, 'success');
    return false;
  }
  const user = await usuarioDe(message.client, ids[0]);
  if (!user) throw new Error('No encontré a ese usuario.');
  const reason = motivo || 'Sin motivo especificado';
  const result = await ModerationService.unbanUser({
    guild: message.guild,
    user,
    moderator: message.member,
    reason
  });
  await avisar(
    message,
    'Unban',
    `**${user.tag}** fue desbaneado.\n**Motivo:** ${reason}\n**Caso:** #${result.caseId}`,
    'success'
  );
  return true;
}

async function unMassBan(message, ids, motivo, dias) {
  if (!ids.length) {
    await avisar(message, 'Massban', USO.massban, 'error');
    return false;
  }
  if (ids.length > 20) {
    await avisar(message, 'Massban', 'El máximo es **20** usuarios.', 'error');
    return false;
  }
  const permitido = await checkRateLimit('massban_' + message.author.id, 3, 60000);
  if (!permitido) {
    await avisar(message, 'Massban', 'Esperá un minuto antes de otro massban.', 'warning');
    return false;
  }
  if (ids.includes(message.author.id) || ids.includes(message.client.user.id)) {
    throw new Error('No podés incluirte a vos ni al bot.');
  }
  const reason = motivo || 'Mass ban';
  const seconds = dias * 24 * 60 * 60;
  const ok = [];
  const mal = [];
  const salteados = [];
  for (const id of ids) {
    try {
      const user = await usuarioDe(message.client, id);
      if (!user) {
        mal.push(id + ': no existe');
        continue;
      }
      const member = await message.guild.members.fetch(id).catch(() => null);
      if (member && message.guild.ownerId !== message.author.id && member.roles.highest.position >= message.member.roles.highest.position) {
        salteados.push(user.tag + ': rol igual o más alto');
        continue;
      }
      await message.guild.members.ban(id, { reason, deleteMessageSeconds: seconds });
      ok.push(user.tag);
      await logModerationAction({
        client: message.client,
        guild: message.guild,
        event: {
          action: 'Member Banned',
          target: `${user.tag} (${user.id})`,
          executor: `${message.author.tag} (${message.author.id})`,
          reason: reason + ' (Mass Ban)',
          metadata: { userId: user.id, moderatorId: message.author.id, massBan: true, permanent: true }
        }
      });
    } catch (error) {
      mal.push(id + ': ' + textoError(error).slice(0, 80));
    }
  }
  await avisar(message, 'Massban', resumen('Baneados', ok, salteados, mal, reason, dias), ok.length ? 'error' : 'warning');
  return true;
}

async function unMassKick(message, ids, motivo) {
  if (!ids.length) {
    await avisar(message, 'Masskick', USO.masskick, 'warning');
    return false;
  }
  if (ids.length > 20) {
    await avisar(message, 'Masskick', 'El máximo es **20** usuarios.', 'error');
    return false;
  }
  const permitido = await checkRateLimit('masskick_' + message.author.id, 3, 60000);
  if (!permitido) {
    await avisar(message, 'Masskick', 'Esperá un minuto antes de otro masskick.', 'warning');
    return false;
  }
  if (ids.includes(message.author.id) || ids.includes(message.client.user.id)) {
    throw new Error('No podés incluirte a vos ni al bot.');
  }
  const reason = motivo || 'Mass kick';
  const ok = [];
  const mal = [];
  const salteados = [];
  for (const id of ids) {
    try {
      const member = await message.guild.members.fetch(id).catch(() => null);
      if (!member) {
        mal.push(id + ': no está en el servidor');
        continue;
      }
      if (message.guild.ownerId !== message.author.id && member.roles.highest.position >= message.member.roles.highest.position) {
        salteados.push(member.user.tag + ': rol igual o más alto');
        continue;
      }
      if (!member.kickable) {
        salteados.push(member.user.tag + ': el bot no puede expulsarlo');
        continue;
      }
      await member.kick(reason);
      ok.push(member.user.tag);
      await logModerationAction({
        client: message.client,
        guild: message.guild,
        event: {
          action: 'Member Kicked',
          target: `${member.user.tag} (${member.id})`,
          executor: `${message.author.tag} (${message.author.id})`,
          reason: reason + ' (Mass Kick)',
          metadata: { userId: member.id, moderatorId: message.author.id, massKick: true }
        }
      });
    } catch (error) {
      mal.push(id + ': ' + textoError(error).slice(0, 80));
    }
  }
  await avisar(message, 'Masskick', resumen('Expulsados', ok, salteados, mal, reason, 0), ok.length ? 'warning' : 'error');
  return true;
}

function resumen(titulo, ok, salteados, mal, motivo, dias) {
  const lineas = ['**Motivo:** ' + motivo];
  if (dias) lineas.push('**Mensajes borrados:** ' + dias + ' día' + (dias === 1 ? '' : 's'));
  if (ok.length) lineas.push('\n' + (E.tilde || '') + ' **' + titulo + ' (' + ok.length + '):** ' + ok.join(', '));
  if (salteados.length) lineas.push('\n**Salteados (' + salteados.length + '):**\n' + salteados.map((x) => '• ' + x).join('\n'));
  if (mal.length) lineas.push('\n' + (E.cruz || '') + ' **Fallaron (' + mal.length + '):**\n' + mal.map((x) => '• ' + x).join('\n'));
  return lineas.join('\n').slice(0, 3900);
}
