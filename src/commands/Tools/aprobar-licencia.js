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

export default {
  data: new SlashCommandBuilder()
    .setName('aprobar-licencia')
    .setDescription('Aprueba / asigna licencia policial: roles, sign call y apodo en RP + SP.')
    .addUserOption((o) =>
      o.setName('usuario').setDescription('Miembro a aprobar').setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName('serie')
        .setDescription('Serie de sign call')
        .setRequired(true)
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
      o
        .setName('numero')
        .setDescription('Número de la sign (ej. 1 → B1, A3, etc.)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(99)
    ),

  async execute(interaction) {
    if (!puedeUsar(interaction.member)) {
      return interaction.reply({
        content:
          (E.cruz || '❌') +
          ' Solo **Administración de Servicios Públicos** puede usar este comando.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const targetUser = interaction.options.getUser('usuario', true);
    const serieKey = interaction.options.getString('serie', true);
    const numero = interaction.options.getInteger('numero', true);
    const serie = SERIES[serieKey];

    if (!serie) {
      return interaction.editReply({
        content: (E.cruz || '❌') + ' Serie de sign inválida.'
      });
    }

    if (targetUser.bot) {
      return interaction.editReply({
        content: (E.cruz || '❌') + ' No podés aprobar a un bot.'
      });
    }

    const client = interaction.client;
    const guildRp = await client.guilds.fetch(GUILD_RP).catch(() => null);
    const guildSp = await client.guilds.fetch(GUILD_SP).catch(() => null);

    if (!guildRp || !guildSp) {
      return interaction.editReply({
        content:
          (E.cruz || '❌') +
          ' El bot no está en ambos servidores (RP y Servicios Públicos).'
      });
    }

    const memberRp = await guildRp.members.fetch(targetUser.id).catch(() => null);
    const memberSp = await guildSp.members.fetch(targetUser.id).catch(() => null);

    if (!memberRp && !memberSp) {
      return interaction.editReply({
        content:
          (E.cruz || '❌') +
          ' El usuario no está en el servidor principal ni en Servicios Públicos.'
      });
    }

    const base =
      (memberSp && nombreBase(memberSp)) ||
      (memberRp && nombreBase(memberRp)) ||
      targetUser.globalName ||
      targetUser.username;

    const letter = serie.letter;
    const nick = nickConSign(letter, numero, base);
    const signRadio = `${serie.radio}-${numero}`;

    const notas = [];

    // —— Roles RP ——
    if (memberRp) {
      const { fail } = await addRolesSafe(memberRp, [
        ROL_POLICIA_RP,
        ROL_SERVICIOS_PUBLICOS_RP
      ]);
      if (fail.length) {
        notas.push(`RP: no se pudieron asignar algunos roles (${fail.join(', ')}).`);
      }
      const nickOk = await setNickSafe(memberRp, nick);
      if (!nickOk) notas.push('RP: no se pudo cambiar el apodo (jerarquía / permisos).');
    } else {
      notas.push('Usuario **no está** en el servidor principal (RP).');
    }

    // —— Roles SP ——
    if (memberSp) {
      if (serie.esCadete) {
        const { fail } = await addRolesSafe(memberSp, [ROL_POLICIA_SP, ROL_CADETE_SP]);
        if (fail.length) {
          notas.push(`SP: no se pudieron asignar algunos roles (${fail.join(', ')}).`);
        }
      } else {
        const { fail } = await addRolesSafe(memberSp, [ROL_POLICIA_SP]);
        if (fail.length) {
          notas.push(`SP: no se pudo asignar Policía (${fail.join(', ')}).`);
        }
        await removeRolesSafe(memberSp, [ROL_CADETE_SP]);
      }
      const nickOk = await setNickSafe(memberSp, nick);
      if (!nickOk) notas.push('SP: no se pudo cambiar el apodo (jerarquía / permisos).');
    } else {
      notas.push('Usuario **no está** en el servidor de Servicios Públicos.');
    }

    // —— DM ——
    let dmOk = false;
    try {
      const texto = serie.esCadete
        ? dmCadete(base, signRadio)
        : dmOficial(base, serie.label, signRadio);
      await targetUser.send({ content: texto });
      dmOk = true;
    } catch {
      notas.push('No se pudo enviar el MD (DMs cerrados).');
    }

    // —— Log SP ——
    try {
      const logCh =
        (await guildSp.channels.fetch(CANAL_LOG_SP).catch(() => null)) ||
        guildSp.channels.cache.get(CANAL_LOG_SP);
      if (logCh?.isTextBased?.()) {
        const logEmbed = new EmbedBuilder()
          .setColor(PRIMARIO)
          .setTitle(`${E.tilde || '✅'} Licencia policial aprobada`)
          .setDescription(
            [
              `${E.dot || '•'} **Usuario:** <@${targetUser.id}> (\`${targetUser.id}\`)`,
              `${E.dot || '•'} **Rango:** ${serie.label}`,
              `${E.dot || '•'} **Sign:** **${signRadio}** → nick \`${nick}\``,
              `${E.dot || '•'} **Aprobado por:** <@${interaction.user.id}>`,
              dmOk ? `${E.dot || '•'} MD: enviado` : `${E.dot || '•'} MD: no enviado`
            ].join('\n')
          )
          .setTimestamp()
          .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });
        await logCh.send({ embeds: [logEmbed] }).catch(() => null);
      }
    } catch {
      /* ignore log errors */
    }

    const embed = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.tilde || '✅'} Licencia aprobada`)
      .setDescription(
        [
          `${E.dot || '•'} **Usuario:** <@${targetUser.id}>`,
          `${E.dot || '•'} **Rango:** ${serie.label}`,
          `${E.dot || '•'} **Sign call:** **${signRadio}**`,
          `${E.dot || '•'} **Apodo:** \`${nick}\``,
          `${E.dot || '•'} **Roles RP:** Policía + Servicios Públicos`,
          serie.esCadete
            ? `${E.dot || '•'} **Roles SP:** Policía + Cadete`
            : `${E.dot || '•'} **Roles SP:** Policía (Cadete removido si existía)`,
          dmOk
            ? `${E.dot || '•'} MD de ingreso enviado`
            : `${E.warn || '⚠️'} MD no enviado`
        ].join('\n')
      )
      .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });

    if (notas.length) {
      embed.addFields({
        name: 'Notas',
        value: notas.map((n) => `• ${n}`).join('\n').slice(0, 1024)
      });
    }

    return interaction.editReply({ embeds: [embed] });
  }
};
