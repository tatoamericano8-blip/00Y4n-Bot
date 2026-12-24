import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } from 'discord.js';
import { E, EMOJI_DEF } from '../config/emojis.js';
import { PRIMARIO, ROJO_CRITICO } from './colores.js';
import { getFromDb, setInDb } from './database.js';

export const GUILD_RP = '1451939725308067842';
export const GUILD_SP = '1497012276329451581';

const ROL_SERVICIOS_PUBLICOS_RP = '1529147327078469781';
const ROL_CADETE_SP = '1524130691762094381';
export const ROL_ADMIN_SP = '1524139038251159602';
export const CANAL_LOG_SP = '1524178805374320821';

const KEY_SIGNOS = 'depto:signos';

export const SERIES = {
  boy: { letter: 'B', label: 'Cadete', esCadete: true, radio: 'Boy' },
  adam: { letter: 'A', label: 'Oficial', esCadete: false, radio: 'Adam' },
  tom: { letter: 'T', label: 'Tráfico', esCadete: false, radio: 'Tom' },
  david: { letter: 'DV', label: 'Investigación', esCadete: false, radio: 'David' },
  sargento: { letter: 'SG', label: 'Sargento', esCadete: false, radio: 'Sargento' },
  supervisor: { letter: 'SV', label: 'Supervisor', esCadete: false, radio: 'Supervisor' },
  command: { letter: 'C', label: 'Command', esCadete: false, radio: 'Command' },
  despacho: { letter: 'DP', label: 'Despacho', esCadete: false, radio: 'Despacho' }
};

const LETRAS_POR_DEPTO = {
  policia: ['DV', 'SG', 'SV', 'DP', 'B', 'A', 'T', 'C'],
  bomberos: ['F'],
  ems: ['M']
};

const RE_SIGN_PREFIX = /^(?:DV|SG|SV|DP|[BATCFM])\d+\s*[-–|]\s*/i;

function tienePrefijoDe(nick, departamentoKey) {
  const letters = LETRAS_POR_DEPTO[departamentoKey] || [];
  return letters.some((letter) => new RegExp(`^${letter}\\d+\\s*[-–|]`, 'i').test(nick || ''));
}

export const DEPARTAMENTOS = {
  policia: {
    nombre: 'Departamento Policial del Condado de Sarasota',
    rolGeneralRP: '1529146302783422706',
    rolGeneralSP: '1524129890721333499',
    rangos: {
      jefe: { nombre: 'DP - Jefe Policial', rp: '1560318680850628728', sp: '1524131200728432681' },
      capitan: { nombre: 'DP - Capitán', rp: '1560318522330972180', sp: '1524131055479554088' },
      jefe_adjunto: { nombre: 'DP - Jefe Adjunto Policial', rp: '1560318457101422703', sp: '1524131080985116792' },
      teniente: { nombre: 'DP - Teniente', rp: '1582829113931075644', sp: '1524130968032776383' },
      sargento: { nombre: 'DP - Sargento', rp: '1560318237076488202', sp: '1524130860574445579' },
      oficial_senior: { nombre: 'DP - Oficial Senior', rp: '1560318190410801192', sp: '1524130827212947636' },
      oficial_ii: { nombre: 'DP - Oficial II', rp: '1560318144029917335', sp: '1524130786394116358' },
      oficial_i: { nombre: 'DP - Oficial I', rp: '1560318081874796645', sp: '1524130722720387132' },
      cadete: { nombre: 'DP - Cadete', rp: '1560318027050909736', sp: '1524130691762094381' }
    }
  },
  bomberos: {
    nombre: 'Sarasota Bay Regional Fire & Rescue Services',
    rolGeneralRP: '1582819988857950388',
    rolGeneralSP: '1524130487361343488',
    rangos: {
      jefe: { nombre: 'SBRBS - Jefe de Bomberos', rp: '1582823789811470447', sp: '1524132941402214642' },
      capitan: { nombre: 'SBRBS - Capitán Bombero', rp: '1582829010944270506', sp: '1524132872640790719' },
      teniente: { nombre: 'SBRBS - Teniente Bombero', rp: '1582823916206821446', sp: '1524132851782779103' },
      sargento: { nombre: 'SBRBS - Sargento Bombero', rp: '1582823961597575300', sp: '1524132835731050708' },
      cabo: { nombre: 'SBRBS - Cabo Bombero', rp: '1582823987447205990', sp: '1524132811659935865' },
      senior: { nombre: 'SBRBS - Bombero Senior', rp: '1582824025254793256', sp: '1524132779972104293' },
      oficial: { nombre: 'SBRBS - Bombero Oficial', rp: '1582824059681378355', sp: '1524132751710748732' },
      cadete: { nombre: 'SBRBS - Cadete Bombero', rp: '1582824120389992721', sp: '1524132080487760072' }
    }
  },
  ems: {
    nombre: 'Servicios de Emergencias Médicas',
    rolGeneralRP: '1529146197338620015',
    rolGeneralSP: '1524129937580232864',
    rangos: {
      director: { nombre: 'EMS - Director Médico', rp: '1582824322186223786', sp: '1524133579679076493' },
      coordinador: { nombre: 'EMS - Coordinador Médico', rp: '1582824387286011914', sp: '1524133526616805376' },
      supervisor: { nombre: 'EMS - Supervisor Médico', rp: '1582824427412787280', sp: '1524133462532034610' },
      paramedico: { nombre: 'EMS - Paramédico', rp: '1582824450510950470', sp: '1524133432731500624' },
      tem: { nombre: 'EMS - Técnico en Emergencias Médicas (TEM)', rp: '1582824479317561434', sp: '1524133407565545532' },
      cadete: { nombre: 'EMS - Cadete Médico', rp: '1582824532115333161', sp: '1524133350770606350' }
    }
  }
};

const locks = new Map();

async function withLock(key, fn) {
  while (locks.get(key)) {
    try { await locks.get(key); } catch { /* ignore */ }
  }
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  locks.set(key, pending);
  try {
    return await fn();
  } finally {
    locks.delete(key);
    release();
  }
}

export async function esAdminDepartamentos(interaction) {
  const member = interaction.member;
  if (!member) return false;
  if (member.permissions?.has?.(PermissionFlagsBits.Administrator)) return true;
  if (member.roles?.cache?.has(ROL_ADMIN_SP)) return true;
  const sp = await interaction.client.guilds.fetch(GUILD_SP).catch(() => null);
  const enSp = sp ? await sp.members.fetch(interaction.user.id).catch(() => null) : null;
  return Boolean(enSp?.roles?.cache?.has(ROL_ADMIN_SP));
}

export function filaRevisionSolicitud(departamentoKey, userId) {
  const tilde = EMOJI_DEF.tilde;
  const cruz = EMOJI_DEF.cruz;
  const aprobar = new ButtonBuilder()
    .setCustomId(`depto_aprobar:${departamentoKey}:${userId}`)
    .setLabel('Aprobar')
    .setStyle(ButtonStyle.Success);
  const rechazar = new ButtonBuilder()
    .setCustomId(`depto_rechazar:${departamentoKey}:${userId}`)
    .setLabel('Rechazar')
    .setStyle(ButtonStyle.Danger);
  if (tilde?.id) aprobar.setEmoji({ id: tilde.id, name: tilde.name, animated: !!tilde.animated });
  if (cruz?.id) rechazar.setEmoji({ id: cruz.id, name: cruz.name, animated: !!cruz.animated });
  return [new ActionRowBuilder().addComponents(aprobar, rechazar)];
}

function nombreBase(member) {
  const raw = member?.nickname || member?.displayName || member?.user?.globalName || member?.user?.username || 'Ciudadano';
  return raw.replace(RE_SIGN_PREFIX, '').trim() || member?.user?.username || 'Ciudadano';
}

function nickConSign(letter, num, base) {
  return `${letter}${num} - ${base}`.slice(0, 32);
}

function numeroEnNick(member, letter) {
  const nick = member?.nickname || '';
  const match = nick.match(new RegExp(`^${letter}(\\d+)\\s*[-–|]`, 'i'));
  return match ? Number(match[1]) : null;
}

async function miembrosDe(guild) {
  if (!guild) return [];
  try {
    const col = await guild.members.fetch();
    return [...col.values()];
  } catch {
    return [...guild.members.cache.values()];
  }
}

async function siguienteNumero(client, letter) {
  const stored = await getFromDb(KEY_SIGNOS, {});
  const data = stored && typeof stored === 'object' ? stored : {};
  let max = Number(data[letter]) || 0;
  const re = new RegExp(`^${letter}(\\d+)\\s*[-–|]`, 'i');
  for (const gid of [GUILD_RP, GUILD_SP]) {
    const guild = await client.guilds.fetch(gid).catch(() => null);
    const miembros = await miembrosDe(guild);
    for (const m of miembros) {
      const match = (m.nickname || '').match(re);
      if (match) max = Math.max(max, Number(match[1]));
    }
  }
  const next = max + 1;
  if (next > 99) return null;
  data[letter] = next;
  await setInDb(KEY_SIGNOS, data);
  return next;
}

async function addRolesSafe(member, roleIds) {
  const fail = [];
  for (const id of roleIds) {
    if (!id) continue;
    try {
      if (!member.roles.cache.has(id)) await member.roles.add(id, 'Departamento 00Y4n');
    } catch {
      fail.push(id);
    }
  }
  return fail;
}

async function removeRolesSafe(member, roleIds) {
  const fail = [];
  for (const id of roleIds) {
    if (!id) continue;
    try {
      if (member.roles.cache.has(id)) await member.roles.remove(id, 'Departamento 00Y4n');
    } catch {
      fail.push(id);
    }
  }
  return fail;
}

async function setNickSafe(member, nick) {
  try {
    await member.setNickname(nick, 'Sign call departamento 00Y4n');
    return true;
  } catch {
    return false;
  }
}

function dmCadetePolicia(displayName, signRadio) {
  return [
    `## 00Y4n | Comando de Servicios Públicos`,
    `Saludos, **${displayName}**. Confirmamos la aceptación del puesto.`,
    ``,
    `- Departamento: **Policía del Condado de Sarasota**`,
    `- Rango: **Cadete**`,
    `- Sign call: **${signRadio}**`,
    ``,
    `### Instrucciones de ingreso`,
    `Antes de operar en sesión, debés completar lo siguiente:`,
    ``,
    `## 1. Lectura obligatoria`,
    `#dp-información — estructura, normas y operación del departamento`,
    `#dp-anuncios — comunicados vigentes`,
    `#dp-ajustes — configuración y lineamientos internos`,
    `#dp-signs-calls — jerarquía de radio y uso de sign calls`,
    `#preguntas-frecuentes`,
    ``,
    `## 2. Sign calls`,
    `Como Cadete tu designación es **${signRadio}** hasta aprobar el entrenamiento.`,
    `No utilices sign de otro oficial. No inventes numeración: te la asignó el sistema según el siguiente número libre.`,
    ``,
    `## 3. Limitaciones de Cadete`,
    `• **Patrullás acompañado**`,
    `• No **emitís antecedentes** ni **sanciones de forma autónoma**`,
    `• Ante duda operativa, cedés el canal a la unidad de mayor jerarquía`,
    `• El entrenamiento se solicita en #dp-solicitudes-entrenamiento`,
    ``,
    `## 4. Registro de actividad`,
    `Cuando hagas turno, usá la plantilla de #dp-turnos-registro:`,
    '```',
    'Oficial:',
    'Rango:',
    'Sesión: (fecha y host)',
    'Hora entrada:',
    'Hora salida:',
    'Resumen breve:',
    'Notas:',
    '```',
    ``,
    `## 5. Canales de uso`,
    `#dp-chat — comunicación interna`,
    `#dp-reportes — novedades / incidentes`,
    `#dp-salón — voz del departamento`,
    ``,
    `Revisá el material indicado y reportá en este MD cuando hayas leído **información** + **signs-calls**.`,
    ``,
    `Atentamente,`,
    `**Comando de Servicios Públicos | 00Y4n**`
  ].join('\n');
}

function dmCadeteGeneral(displayName, departamento, rango, signRadio) {
  return [
    `## 00Y4n | Comando de Servicios Públicos`,
    `Saludos, **${displayName}**. Confirmamos la aceptación del puesto.`,
    ``,
    `- Departamento: **${departamento}**`,
    `- Rango: **${rango}**`,
    `- Sign call: **${signRadio}**`,
    ``,
    `Antes de operar en sesión:`,
    `• Leé la información y los anuncios de tu departamento.`,
    `• Usá solo tu sign **${signRadio}**. No uses la de otro ni cambies el número.`,
    `• Operá acompañado hasta que un superior te habilite.`,
    `• Ante una duda, cedé el procedimiento a la unidad de mayor jerarquía.`,
    ``,
    `Atentamente,`,
    `**Comando de Servicios Públicos | 00Y4n**`
  ].join('\n');
}

function dmAscenso(displayName, departamento, rango, signRadio, supervisor) {
  return [
    `## 00Y4n | Comando de Servicios Públicos`,
    `Saludos, **${displayName}**. Se confirmó tu ascenso / cambio de rango.`,
    ``,
    `- Departamento: **${departamento}**`,
    `- Rango: **${rango}**`,
    `- Sign call: **${signRadio}**`,
    ``,
    `• Usá únicamente esta sign. La anterior queda fuera de servicio.`,
    `• Respetá la cadena de mando y los procedimientos de tu nuevo rango.`,
    `• Si el rango te habilita a sancionar o a conducir una unidad, hacelo con el código y la evidencia correspondiente.`,
    ``,
    `Atentamente,`,
    `**Comando de Servicios Públicos | 00Y4n**`,
    `— ${supervisor}`
  ].join('\n');
}

function dmAprobacionAdam(displayName, signRadio, supervisor) {
  return [
    '## 00Y4n | Comando de Servicios Públicos',
    '**Aprobación de entrenamiento — Policía del Condado de Sarasota**',
    `Saludos, **${displayName}**. Confirmamos que aprobaste el entrenamiento policial. A partir de este momento tu rango queda actualizado a **Oficial** y tu sign call a **${signRadio}**.`,
    '',
    '## - 1. Cambio de estado',
    '**Antes:** Cadete — patrulla acompañado, sin multas ni arrestos autónomos.',
    `**Ahora:** Oficial (${signRadio}) — podés operar con mayor autonomía, siempre bajo las normas del departamento.`,
    '',
    '## - 2. Multas (citaciones)',
    'Ya podés emitir multas con el sistema del servidor (/multar).',
    'Usá solo los códigos del Código Penal de Sarasota.',
    'Una falta = una multa. No apiles varios códigos por el mismo hecho.',
    'Necesitás evidencia razonable (observación, clip o captura).',
    '**Código de infracciones:** [Abrir Código de Infracciones del Departamento Policial de Sarasota](https://onedrive.live.com/personal/6037cf805bc4303f/_layouts/15/doc2.aspx?resid=0e94a8b5-3bd2-4fd3-ba13-04098c4a44f4&cid=6037cf805bc4303f).',
    '',
    '## - 3. Arrestos y órdenes de arresto',
    'No emitas arrestos ni órdenes de arresto por tu cuenta sin coordinación.',
    'Antes de detener o pedir orden, contactá Despacho o un superior y procedé solo cuando te indiquen.',
    '',
    '## - 4. Acompañamiento a cadetes',
    'Los Cadetes (Boy) no conducen su propia patrulla ni emiten multas o arrestos solos.',
    `Como Oficial (${signRadio}), si hay un cadete en turno, va acompañado y vos respondés por la unidad.`,
    '',
    '## - 5. Radio',
    `Identificate siempre como **${signRadio}**. Cedé el canal a la unidad de mayor jerarquía.`,
    '',
    'Confirmá en este MD que leíste este mensaje y el código de infracciones.',
    '',
    'Atentamente,',
    '**Comando de Servicios Públicos | 00Y4n**',
    `— ${supervisor}`
  ].join('\n');
}

function dmRechazo(departamento) {
  return [
    `## 00Y4n | Comando de Servicios Públicos`,
    `Tu solicitud para **${departamento}** no fue aceptada en esta convocatoria.`,
    ``,
    `Podés volver a postularte más adelante con \`/solicitud-departamento\`, cuando cumplas lo que el departamento pide.`,
    ``,
    `Atentamente,`,
    `**Comando de Servicios Públicos | 00Y4n**`
  ].join('\n');
}

function dmDespido(displayName, departamento, motivo) {
  return [
    `## 00Y4n | Comando de Servicios Públicos`,
    `**${displayName}**, quedás fuera de **${departamento}**.`,
    ``,
    `Se retiraron los roles del departamento y tu sign call dejó de estar en servicio.`,
    motivo ? `Motivo: ${motivo}` : null,
    ``,
    `Atentamente,`,
    `**Comando de Servicios Públicos | 00Y4n**`
  ].filter((l) => l !== null).join('\n');
}

async function enviarDm(user, content) {
  try {
    await user.send({ content: content.slice(0, 2000) });
    return true;
  } catch {
    return false;
  }
}

async function logSp(client, embed) {
  const guild = await client.guilds.fetch(GUILD_SP).catch(() => null);
  const canal = guild ? await guild.channels.fetch(CANAL_LOG_SP).catch(() => null) : null;
  if (canal?.isTextBased?.()) await canal.send({ embeds: [embed] }).catch(() => null);
}

function letraInicial(departamentoKey, serieKey) {
  if (departamentoKey === 'policia') return SERIES[serieKey]?.letter || null;
  if (departamentoKey === 'bomberos') return 'F';
  if (departamentoKey === 'ems') return 'M';
  return null;
}

function radioDe(departamentoKey, serieKey, numero) {
  if (departamentoKey === 'policia') {
    const serie = SERIES[serieKey];
    return serie ? `${serie.radio}-${numero}` : null;
  }
  const letter = letraInicial(departamentoKey, serieKey);
  return letter ? `${letter}${numero}` : null;
}

export async function asignarRango(client, {
  targetUser,
  departamentoKey,
  rangoKey,
  serieKey = null,
  conservarNumero = false,
  actorUser,
  ingreso = false
}) {
  const departamento = DEPARTAMENTOS[departamentoKey];
  const rango = departamento?.rangos?.[rangoKey];
  if (!departamento || !rango) return { ok: false, error: 'Departamento o rango inválido.' };
  if (targetUser.bot) return { ok: false, error: 'No se puede asignar a un bot.' };
  if (departamentoKey === 'policia' && !SERIES[serieKey]) {
    return { ok: false, error: 'Para Policía tenés que indicar la serie de sign call.' };
  }

  const letter = letraInicial(departamentoKey, serieKey);
  if (!letter) return { ok: false, error: 'No hay serie para ese departamento.' };

  return withLock(letter, async () => {
    const guildRp = await client.guilds.fetch(GUILD_RP).catch(() => null);
    const guildSp = await client.guilds.fetch(GUILD_SP).catch(() => null);
    if (!guildRp || !guildSp) return { ok: false, error: 'El bot no está en los dos servidores.' };

    const [memberRp, memberSp] = await Promise.all([
      guildRp.members.fetch(targetUser.id).catch(() => null),
      guildSp.members.fetch(targetUser.id).catch(() => null)
    ]);
    if (!memberRp || !memberSp) {
      const falta = !memberRp && !memberSp ? 'RP y Servicios Públicos' : (!memberRp ? 'RP' : 'Servicios Públicos');
      return { ok: false, error: `Tiene que estar en los dos servidores. Falta: ${falta}.` };
    }

    if (ingreso) {
      const ya = Object.values(departamento.rangos).some((r) => memberRp.roles.cache.has(r.rp) || memberSp.roles.cache.has(r.sp));
      if (ya) return { ok: false, error: 'Ya pertenece a ese departamento. Para cambiar el rango usá /aprobar-licencia ascender.' };
    }

    let numero = conservarNumero ? (numeroEnNick(memberRp, letter) || numeroEnNick(memberSp, letter)) : null;
    if (!numero) numero = await siguienteNumero(client, letter);
    if (!numero) return { ok: false, error: `La serie ${letter} llegó al número 99.` };

    const base = nombreBase(memberRp);
    const nick = nickConSign(letter, numero, base);
    const signRadio = radioDe(departamentoKey, serieKey, numero);
    const serie = departamentoKey === 'policia' ? SERIES[serieKey] : null;

    const otrosRp = Object.entries(departamento.rangos).filter(([k]) => k !== rangoKey).map(([, r]) => r.rp);
    const otrosSp = Object.entries(departamento.rangos).filter(([k]) => k !== rangoKey).map(([, r]) => r.sp);
    const notas = [];

    const failQuitaRp = await removeRolesSafe(memberRp, otrosRp);
    const failQuitaSp = await removeRolesSafe(memberSp, otrosSp);
    if (failQuitaRp.length || failQuitaSp.length) notas.push('No se pudo quitar algún rango anterior.');

    const failRp = await addRolesSafe(memberRp, [ROL_SERVICIOS_PUBLICOS_RP, departamento.rolGeneralRP, rango.rp]);
    const failSp = await addRolesSafe(memberSp, [departamento.rolGeneralSP, rango.sp]);
    if (failRp.length) notas.push('RP: no se pudo dar algún rol inicial.');
    if (failSp.length) notas.push('Servicios Públicos: no se pudo dar algún rol inicial.');

    if (departamentoKey === 'policia') {
      if (serie?.esCadete) {
        const fail = await addRolesSafe(memberSp, [ROL_CADETE_SP]);
        if (fail.length) notas.push('No se pudo dar el rol de Cadete en Servicios Públicos.');
      } else {
        await removeRolesSafe(memberSp, [ROL_CADETE_SP]);
      }
    }

    const nickRpOk = await setNickSafe(memberRp, nick);
    const nickSpOk = await setNickSafe(memberSp, nick);
    if (!nickRpOk) notas.push('RP: no se pudo cambiar el apodo.');
    if (!nickSpOk) notas.push('Servicios Públicos: no se pudo cambiar el apodo.');

    const supervisor = actorUser?.globalName || actorUser?.username || 'Comando';
    let texto;
    if (ingreso && departamentoKey === 'policia' && rangoKey === 'cadete') texto = dmCadetePolicia(base, signRadio);
    else if (ingreso) texto = dmCadeteGeneral(base, departamento.nombre, rango.nombre, signRadio);
    else if (departamentoKey === 'policia' && rangoKey === 'oficial_i' && serieKey === 'adam') texto = dmAprobacionAdam(base, signRadio, supervisor);
    else texto = dmAscenso(base, departamento.nombre, rango.nombre, signRadio, supervisor);

    const dmOk = await enviarDm(targetUser, texto);

    await logSp(client, new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.tilde || '✅'} ${ingreso ? 'Ingreso' : 'Ascenso'} departamental`)
      .setDescription([
        `${E.dot || '•'} **Usuario:** <@${targetUser.id}>`,
        `${E.dot || '•'} **Departamento:** ${departamento.nombre}`,
        `${E.dot || '•'} **Rango:** ${rango.nombre}`,
        `${E.dot || '•'} **Sign:** ${signRadio} → \`${nick}\``,
        `${E.dot || '•'} **Por:** <@${actorUser.id}>`,
        dmOk ? 'MD: enviado' : 'MD: no enviado'
      ].join('\n'))
      .setTimestamp());

    return { ok: true, signRadio, nick, dmOk, notas, rango, departamento, base };
  });
}

export async function rechazarSolicitud(targetUser, departamentoNombre) {
  const dmOk = await enviarDm(targetUser, dmRechazo(departamentoNombre));
  return { dmOk };
}

export async function despedirMiembro(client, { targetUser, departamentoKey, motivo, actorUser }) {
  const departamento = DEPARTAMENTOS[departamentoKey];
  if (!departamento) return { ok: false, error: 'Departamento inválido.' };

  const guildRp = await client.guilds.fetch(GUILD_RP).catch(() => null);
  const guildSp = await client.guilds.fetch(GUILD_SP).catch(() => null);
  if (!guildRp || !guildSp) return { ok: false, error: 'El bot no está en los dos servidores.' };

  const [memberRp, memberSp] = await Promise.all([
    guildRp.members.fetch(targetUser.id).catch(() => null),
    guildSp.members.fetch(targetUser.id).catch(() => null)
  ]);
  if (!memberRp && !memberSp) return { ok: false, error: 'Ese usuario no está en ninguno de los dos servidores.' };

  const rangosRp = Object.values(departamento.rangos).map((r) => r.rp);
  const rangosSp = Object.values(departamento.rangos).map((r) => r.sp);
  const notas = [];

  if (memberRp) {
    const fail = await removeRolesSafe(memberRp, [departamento.rolGeneralRP, ...rangosRp]);
    if (fail.length) notas.push('RP: no se pudo quitar algún rol.');
    const sigueEnOtro = Object.entries(DEPARTAMENTOS).some(([key, dep]) => key !== departamentoKey && memberRp.roles.cache.has(dep.rolGeneralRP));
    if (!sigueEnOtro) await removeRolesSafe(memberRp, [ROL_SERVICIOS_PUBLICOS_RP]);
    const original = memberRp.nickname || '';
    if (tienePrefijoDe(original, departamentoKey)) {
      const ok = await setNickSafe(memberRp, nombreBase(memberRp).slice(0, 32));
      if (!ok) notas.push('RP: no se pudo limpiar el apodo.');
    }
  } else notas.push('No está en el servidor RP.');

  if (memberSp) {
    const extra = departamentoKey === 'policia' ? [ROL_CADETE_SP] : [];
    const fail = await removeRolesSafe(memberSp, [departamento.rolGeneralSP, ...rangosSp, ...extra]);
    if (fail.length) notas.push('Servicios Públicos: no se pudo quitar algún rol.');
    const originalSp = memberSp.nickname || '';
    if (tienePrefijoDe(originalSp, departamentoKey)) {
      const ok = await setNickSafe(memberSp, nombreBase(memberSp).slice(0, 32));
      if (!ok) notas.push('Servicios Públicos: no se pudo limpiar el apodo.');
    }
  } else notas.push('No está en el servidor de Servicios Públicos.');

  const nombre = memberRp ? nombreBase(memberRp) : (targetUser.globalName || targetUser.username);
  const dmOk = await enviarDm(targetUser, dmDespido(nombre, departamento.nombre, motivo));

  await logSp(client, new EmbedBuilder()
    .setColor(ROJO_CRITICO)
    .setTitle(`${E.cruz || '❌'} Despido departamental`)
    .setDescription([
      `${E.dot || '•'} **Usuario:** <@${targetUser.id}>`,
      `${E.dot || '•'} **Departamento:** ${departamento.nombre}`,
      `${E.dot || '•'} **Motivo:** ${motivo}`,
      `${E.dot || '•'} **Por:** <@${actorUser.id}>`,
      dmOk ? 'MD: enviado' : 'MD: no enviado'
    ].join('\n'))
    .setTimestamp());

  return { ok: true, dmOk, notas, departamento };
}
