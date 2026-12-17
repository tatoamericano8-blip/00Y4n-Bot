import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits
} from 'discord.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';

/** Servidores */
const GUILD_RP = '1451939725308067842';
const GUILD_SP = '1497012276329451581';

/** Roles — server principal (RP) */
const ROL_POLICIA_RP = '1529146302783422706';
const ROL_SERVICIOS_PUBLICOS_RP = '1529147327078469781';

/** Roles — server Servicios Públicos */
const ROL_POLICIA_SP = '1524129890721333499';
const ROL_CADETE_SP = '1524130691762094381';
const ROL_ADMIN_SP = '1524139038251159602';

/** Log en SP */
const CANAL_LOG_SP = '1524178805374320821';

/**
 * Serie → { letter (nick), label (rango legible), esCadete }
 * Nick: LETTER + número  (ej. B3, A1, SV2)
 */
const SERIES = {
  boy: { letter: 'B', label: 'Cadete', esCadete: true, radio: 'Boy' },
  adam: { letter: 'A', label: 'Oficial', esCadete: false, radio: 'Adam' },
  tom: { letter: 'T', label: 'Tráfico', esCadete: false, radio: 'Tom' },
  david: { letter: 'DV', label: 'Investigación', esCadete: false, radio: 'David' },
  sargento: { letter: 'SG', label: 'Sargento', esCadete: false, radio: 'Sargento' },
  supervisor: { letter: 'SV', label: 'Supervisor', esCadete: false, radio: 'Supervisor' },
  command: { letter: 'C', label: 'Command', esCadete: false, radio: 'Command' },
  despacho: { letter: 'DP', label: 'Despacho', esCadete: false, radio: 'Despacho' }
};

/** Prefijo de sign en nick: B3 - / SV1 - / SG2 - etc. */
const RE_SIGN_PREFIX = /^(?:[A-Z]{1,3}\d+)\s*[-–|]\s*/i;

function puedeUsar(member) {
  if (!member) return false;
  if (member.permissions?.has(PermissionFlagsBits.Administrator)) return true;
  return member.roles.cache.has(ROL_ADMIN_SP);
}

function nombreBase(member) {
  const raw =
    member.nickname ||
    member.displayName ||
    member.user?.globalName ||
    member.user?.username ||
    'Ciudadano';
  return raw.replace(RE_SIGN_PREFIX, '').trim() || member.user?.username || 'Ciudadano';
}

function nickConSign(letter, num, base) {
  const nick = `${letter}${num} - ${base}`;
  return nick.slice(0, 32); // límite Discord
}

function dmCadete(displayName, signRadio) {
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
    `No utilices sign de otro oficial. No inventes numeración: te la asigna un superior.`,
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

function dmOficial(displayName, rango, signRadio) {
  return [
    `## 00Y4n | Comando de Servicios Públicos`,
    `Saludos, **${displayName}**. Confirmamos la aceptación / actualización del puesto.`,
    ``,
    `- Departamento: **Policía del Condado de Sarasota**`,
    `- Rango: **${rango}**`,
    `- Sign call: **${signRadio}**`,
    ``,
    `### Recordatorios`,
    `• Revisá #dp-información, #dp-signs-calls y #dp-anuncios.`,
    `• No uses la sign de otro oficial ni inventes numeración.`,
    `• En radio, cedé el canal a la unidad de mayor jerarquía.`,
    `• Registrá turnos en #dp-turnos-registro cuando corresponda.`,
    ``,
    `Atentamente,`,
    `**Comando de Servicios Públicos | 00Y4n**`
  ].join('\n');
}

function dmAprobacionAdam(displayName, signRadio, supervisor) {
  const numero = signRadio.split('-').at(-1);
  return [
    '## 00Y4n | Comando de Servicios Públicos',
    '**Aprobación de entrenamiento — Policía del Condado de Sarasota**',
    `Saludos, **${displayName}**. Confirmamos que aprobaste el entrenamiento policial. A partir de este momento tu rango queda actualizado a **Oficial** y tu sign call a **${signRadio}**.`,
    '',
    '## - 1. Cambio de estado',
    `**Antes:** Cadete (Boy-${numero}) — patrulla acompañado, sin multas ni arrestos autónomos.`,
    `**Ahora:** Oficial (${signRadio}) — podés operar con mayor autonomía, siempre bajo las normas del departamento.`,
    '',
    '## - 2. Multas (citaciones)',
    'Ya podés emitir multas con el sistema del servidor (/multar).',
    'Usá solo los códigos del Código Penal de Sarasota.',
    'Una falta = una multa. No apiles varios códigos por el mismo hecho.',
    'Necesitás evidencia razonable (observación, clip o captura).',
    '**Código de infracciones:** lectura obligatoria. [Abrir Código de Infracciones del Departamento Policial de Sarasota](https://onedrive.live.com/personal/6037cf805bc4303f/_layouts/15/doc2.aspx?resid=0e94a8b5-3bd2-4fd3-ba13-04098c4a44f4&cid=6037cf805bc4303f).',
    '',
    '## - 3. Arrestos y órdenes de arresto',
    'No emitas arrestos ni órdenes de arresto por tu cuenta sin coordinación.',
    'Antes de detener o pedir orden:',
    '• Contactá Despacho o un superior (Sargento / Supervisor / Command).',
    '• Explicá la situación y la causa.',
    '• Procedé solo cuando te autoricen o te indiquen el procedimiento.',
    '',
    '## - 4. Acompañamiento a cadetes (obligatorio)',
    'Los Cadetes (Boy) no pueden:',
    '• Conducir su propia patrulla.',
    '• Emitir multas.',
    '• Emitir arrestos ni antecedentes solos.',
    '',
    `Como Oficial (${signRadio}), si hay un cadete en turno:`,
    '• Debe ir acompañado (vos u otro oficial aprobado).',
    '• Vos sos el responsable de la unidad y de las decisiones de sanción.',
    '• El cadete observa, asiste y reporta; no lidera el procedimiento.',
    '',
    '## - 5. Radio y procedimiento',
    `• Identificate siempre con tu sign: **${signRadio}**.`,
    '• Cedé el canal a unidades de mayor jerarquía.',
    '• No uses la sign de otro oficial.',
    '• Ante duda operativa: consultá a Supervisor / Command / Despacho.',
    '',
    '## - 6. Canales a mantener al día',
    '#dp-información',
    '#dp-signs-calls',
    '#dp-anuncios',
    '#dp-turnos-registro',
    '**Código Penal de Sarasota / Código de infracciones**',
    '',
    'Confirmá en este MD (o en el ticket de entrenamiento) que leíste este mensaje y el código de infracciones.',
    '',
    'Atentamente,',
    '**Comando de Servicios Públicos | 00Y4n**',
    '',
    `— Supervisor / Entrenador: **${supervisor}**`,
    '-# DPS Sarasota · SP 00Y4n'
  ].join('\n');
}

async function setNickSafe(member, nick) {
  try {
    await member.setNickname(nick, 'Aprobar licencia / sign call SP');
    return true;
  } catch {
    return false;
  }
}

async function addRolesSafe(member, roleIds) {
  const ok = [];
  const fail = [];
  for (const id of roleIds) {
    try {
      if (!member.roles.cache.has(id)) {
        await member.roles.add(id, 'Aprobar licencia policial SP');
      }
      ok.push(id);
    } catch {
      fail.push(id);
    }
  }
  return { ok, fail };
}

async function removeRolesSafe(member, roleIds) {
  for (const id of roleIds) {
    try {
      if (member.roles.cache.has(id)) {
        await member.roles.remove(id, 'Promoción: quita Cadete');
      }
    } catch {
      /* ignore */
    }
  }
}

/** Roles por departamento y rango en ambos servidores. */
const DEPARTAMENTOS = {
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

export default {
  data: new SlashCommandBuilder()
    .setName('aprobar-licencia')
    .setDescription('Aprueba el ingreso o rango de Policía, Bomberos o EMS.')
    .addUserOption((o) =>
      o.setName('usuario').setDescription('Miembro a aprobar').setRequired(true)
    )
    .addStringOption((o) =>
      o.setName('departamento').setDescription('Departamento al que se incorpora').setRequired(true)
        .addChoices(
          { name: 'Policía', value: 'policia' },
          { name: 'Bomberos (SBRBS)', value: 'bomberos' },
          { name: 'EMS', value: 'ems' }
        )
    )
    .addStringOption((o) =>
      o.setName('rango').setDescription('Rango que se le asignará').setRequired(true)
        .addChoices(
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
        )
    )
    .addStringOption((o) =>
      o.setName('serie').setDescription('Solo Policía: serie de sign call').setRequired(false)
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
    .addIntegerOption((o) =>
      o.setName('numero').setDescription('Número de sign call (1–99). Policía, Bomberos y EMS.').setRequired(false)
        .setMinValue(1).setMaxValue(99)
    ),

  async execute(interaction) {
    if (!puedeUsar(interaction.member)) {
      return interaction.reply({
        content: (E.cruz || '❌') + ' Solo **Administración de Servicios Públicos** puede usar este comando.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser('usuario', true);
    const departamentoKey = interaction.options.getString('departamento', true);
    const rangoValue = interaction.options.getString('rango', true);
    const [rangoDepartamento, rangoKey] = rangoValue.split(':');
    const departamento = DEPARTAMENTOS[departamentoKey];
    const rango = departamento?.rangos?.[rangoKey];

    if (!departamento || rangoDepartamento !== departamentoKey || !rango) {
      return interaction.editReply({ content: (E.cruz || '❌') + ' El departamento o rango seleccionado no es válido.' });
    }
    if (targetUser.bot) {
      return interaction.editReply({ content: (E.cruz || '❌') + ' No podés aprobar a un bot.' });
    }

    const serieKey = interaction.options.getString('serie');
    const numero = interaction.options.getInteger('numero');
    let serie = null;
    let signRadio = null;
    let nick = null;

    if (departamentoKey === 'policia') {
      if (!serieKey || !numero) {
        return interaction.editReply({ content: (E.warn || '⚠️') + ' Para Policía tenés que indicar **serie** y **número** de sign call.' });
      }
      serie = SERIES[serieKey];
      if (!serie) return interaction.editReply({ content: (E.cruz || '❌') + ' Serie de sign inválida.' });
      signRadio = `${serie.radio}-${numero}`;
    }

    const client = interaction.client;
    const guildRp = await client.guilds.fetch(GUILD_RP).catch(() => null);
    const guildSp = await client.guilds.fetch(GUILD_SP).catch(() => null);
    if (!guildRp || !guildSp) {
      return interaction.editReply({ content: (E.cruz || '❌') + ' El bot debe estar presente en los servidores RP y Servicios Públicos.' });
    }

    const [memberRp, memberSp] = await Promise.all([
      guildRp.members.fetch(targetUser.id).catch(() => null),
      guildSp.members.fetch(targetUser.id).catch(() => null)
    ]);
    if (!memberRp || !memberSp) {
      const falta = !memberRp && !memberSp ? 'RP y Servicios Públicos' : (!memberRp ? 'RP' : 'Servicios Públicos');
      return interaction.editReply({ content: (E.cruz || '❌') + ` El usuario debe pertenecer a ambos servidores. No se realizó ningún cambio; falta en: ${falta}.` });
    }

    const base = nombreBase(memberRp);
    if (departamentoKey === 'policia') {
      if (!serieKey || !numero) {
        return interaction.editReply({ content: (E.warn || '⚠️') + ' Para Policía tenés que indicar serie y número de sign call.' });
      }
      serie = SERIES[serieKey];
      if (!serie) return interaction.editReply({ content: (E.cruz || '❌') + ' Serie de sign inválida.' });
      signRadio = `${serie.radio}-${numero}`;
      nick = nickConSign(serie.letter, numero, base);
    } else {
      if (!numero) {
        return interaction.editReply({ content: (E.warn || '⚠️') + ` Para ${departamentoKey === 'bomberos' ? 'Bomberos' : 'EMS'} tenés que indicar el número de sign call.` });
      }
      const prefix = departamentoKey === 'bomberos' ? 'F' : 'M';
      signRadio = `${prefix}${numero}`;
      nick = nickConSign(prefix, numero, base);
    }

    const rolesRp = [ROL_SERVICIOS_PUBLICOS_RP, departamento.rolGeneralRP, rango.rp];
    const rolesSp = [departamento.rolGeneralSP, rango.sp];
    const [resultRp, resultSp] = await Promise.all([
      addRolesSafe(memberRp, rolesRp),
      addRolesSafe(memberSp, rolesSp)
    ]);
    const notas = [];
    if (resultRp.fail.length) notas.push(`RP: no se pudieron asignar estos roles: ${resultRp.fail.join(', ')}.`);
    if (resultSp.fail.length) notas.push(`Servicios Públicos: no se pudieron asignar estos roles: ${resultSp.fail.join(', ')}.`);

    if (departamentoKey === 'policia') {
      if (serie.esCadete) {
        const { fail } = await addRolesSafe(memberSp, [ROL_CADETE_SP]);
        if (fail.length) notas.push(`Servicios Públicos: no se pudo asignar el rol adicional de Cadete (${fail.join(', ')}).`);
      } else {
        await removeRolesSafe(memberSp, [ROL_CADETE_SP]);
      }
    }

    const [nickRpOk, nickSpOk] = await Promise.all([
      setNickSafe(memberRp, nick),
      setNickSafe(memberSp, nick)
    ]);
    if (!nickRpOk) notas.push('RP: no se pudo cambiar el apodo (jerarquía / permisos).');
    if (!nickSpOk) notas.push('Servicios Públicos: no se pudo cambiar el apodo (jerarquía / permisos).');

    let dmOk = false;
    const esAprobacionAdam =
      departamentoKey === 'policia' &&
      rangoKey === 'oficial_i' &&
      serieKey === 'adam';

    try {
      let mensajeDm;
      if (esAprobacionAdam) {
        const supervisor = interaction.member?.displayName || interaction.user.globalName || interaction.user.username;
        mensajeDm = dmAprobacionAdam(base, signRadio, supervisor);
      } else {
        mensajeDm = [
          '## 00Y4n | Confirmación de ingreso departamental',
          `Saludos, **${base}**. Se confirmó tu incorporación / actualización de rango.`,
          '',
          `- Departamento: **${departamento.nombre}**`,
          `- Rango asignado: **${rango.nombre}**`,
          `- Sign call: **${signRadio}**`,
          '',
          '### Próximos pasos',
          '• Revisá los canales informativos y reglamentos correspondientes a tu departamento.',
          '• Respetá la cadena de mando y los procedimientos operativos.',
          '• Solicitá capacitación a un superior antes de realizar funciones para las que todavía no estés habilitado.',
          '',
          '**Southwest Florida 00Y4n | Servicios Públicos**'
        ].join('\\n');
      }
      await targetUser.send({ content: mensajeDm });
      dmOk = true;
    } catch {
      notas.push('No se pudo enviar el MD (mensajes privados cerrados).');
    }

    try {
      const logCh = guildSp
        ? ((await guildSp.channels.fetch(CANAL_LOG_SP).catch(() => null)) || guildSp.channels.cache.get(CANAL_LOG_SP))
        : null;
      if (logCh?.isTextBased?.()) {
        const logEmbed = new EmbedBuilder()
          .setColor(PRIMARIO)
          .setTitle(`${E.tilde || '✅'} Incorporación departamental aprobada`)
          .setDescription([
            `${E.dot || '•'} **Usuario:** <@${targetUser.id}> (ID: ${targetUser.id})`,
            `${E.dot || '•'} **Departamento:** ${departamento.nombre}`,
            `${E.dot || '•'} **Rango:** ${rango.nombre}`,
            `${E.dot || '•'} **Sign call:** ${signRadio} → ${nick}`,
            `${E.dot || '•'} **Aprobado por:** <@${interaction.user.id}>`,
            dmOk ? 'MD: enviado' : 'MD: no enviado'
          ].filter(Boolean).join('\n'))
          .setTimestamp()
          .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });
        await logCh.send({ embeds: [logEmbed] }).catch(() => null);
      }
    } catch {}

    const embed = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.tilde || '✅'} Incorporación aprobada`)
      .setDescription([
        `${E.dot || '•'} **Usuario:** <@${targetUser.id}>`,
        `${E.dot || '•'} **Departamento:** ${departamento.nombre}`,
        `${E.dot || '•'} **Rango:** ${rango.nombre}`,
        `${E.dot || '•'} **Rol general RP:** <@&${departamento.rolGeneralRP}>`,
        `${E.dot || '•'} **Rol general Servicios Públicos:** <@&${departamento.rolGeneralSP}>`,
        `${E.dot || '•'} **Servicios Públicos (RP):** <@&${ROL_SERVICIOS_PUBLICOS_RP}>`,
        signRadio ? `${E.dot || '•'} **Sign call:** ${signRadio}` : null,
        signRadio ? `${E.dot || '•'} **Apodo:** \`${nick}\`` : null,
        dmOk ? `${E.dot || '•'} MD de ingreso enviado` : `${E.warn || '⚠️'} MD no enviado`
      ].filter(Boolean).join('\n'))
      .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });

    if (notas.length) embed.addFields({ name: 'Notas', value: notas.map(n => `• ${n}`).join('\n').slice(0, 1024) });
    return interaction.editReply({ embeds: [embed] });
  }
};
