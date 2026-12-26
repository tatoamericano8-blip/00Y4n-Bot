import {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} from 'discord.js';
import { saveTicketData, incrementTicketCounter, getOpenTicketCountForUser } from '../../utils/database.js';
import { logger } from '../../utils/logger.js';
import { ES } from '../../config/emojisServicios.js';

const CATEGORY_TICKETS_SP = '1524139843729231932';
const COLOR_SP = 0x1a1a1a;
const MAX_TICKETS_ABIERTOS = 3;
/** Solo Staff de Servicios Públicos ve los tickets */
const ROLE_STAFF_SP = '1524139038251159602';
const GUILD_SP = '1497012276329451581';
/** Rol Policía — único que puede abrir entrenamiento policial */
const ROLE_POLICIA_SP = '1524129890721333499';
const ROLE_BOMBEROS_SP = '1524130487361343488';
const ROLE_EMS_SP = '1524129937580232864';
/** Desde Oficial I. El cadete se queda en la academia básica. */
const ROLES_OFICIAL_SP = [
  '1524130722720387132', // Oficial I
  '1524130786394116358', // Oficial II
  '1524130827212947636', // Oficial Senior
  '1524130860574445579', // Sargento
  '1524130968032776383', // Teniente
  '1524131080985116792', // Jefe Adjunto
  '1524131055479554088', // Capitán
  '1524131200728432681' // Jefe
];

const TIPOS = {
  asistencia_general: {
    label: 'Asistencia general',
    slug: 'asistencia',
    reason: 'Asistencia general — preguntas sobre Servicios Públicos',
    formato:
      '```\n' +
      '1) Motivo / duda:\n' +
      '2) Detalle:\n' +
      '3) Departamento (si aplica):\n' +
      '4) Capturas o evidencia (si aplica):\n' +
      '```\n' +
      'Completá este formato en tu próximo mensaje.\n' +
      `-# ${ES.warn} **No** uses este ticket para reportar a un miembro.`
  },
  reporte_departamento: {
    label: 'Reporte de departamento',
    slug: 'reporte',
    reason: 'Reporte de miembro de departamento',
    formato:
      '```\n' +
      '1) Miembro reportado (mención o ID):\n' +
      '2) Departamento:\n' +
      '3) Norma(s) infringida(s):\n' +
      '4) Qué hizo / contexto:\n' +
      '5) Fecha / hora aproximada:\n' +
      '6) Pruebas (capturas / clips):\n' +
      '```\n' +
      '**Sin pruebas es más difícil actuar.** Completá el formato.'
  },
  fastpass_departamento: {
    label: 'Fastpass de departamento',
    slug: 'fastpass',
    reason: 'Fastpass de departamento',
    formato:
      '```\n' +
      '1) Departamento al que aplicás:\n' +
      '2) Motivo del fastpass:\n' +
      '3) Experiencia previa (si hay):\n' +
      '4) Pruebas / capturas (si aplica):\n' +
      '```\n' +
      'Completá el formato para que el liderazgo pueda evaluar.\n' +
      `-# Si ya completaste \`/solicitud-departamento\` y pedís el **rol**, usá el ticket **Solicitud de rol**.`
  },
  solicitud_rol: {
    label: 'Solicitud de rol',
    slug: 'solicitud-rol',
    reason: 'Solicitud de rol — post /solicitud-departamento',
    formato:
      '**Formato de solicitud de rol:**\n' +
      '```\n' +
      'Ping:\n' +
      'Discord:\n' +
      'Roblox:\n' +
      'Zona horaria:\n' +
      'Fecha:\n' +
      'Departamento:\n' +
      'Pruebas:\n' +
      '```\n' +
      'Usá este ticket **después** de haber completado el formulario de \`/solicitud-departamento\` y de haber sido aceptado.\n' +
      'Completá el formato en tu próximo mensaje para tu roleo.'
  },
  entrenamiento_policial: {
    label: 'Solicitud de Entrenamiento Policial',
    slug: 'entrenamiento',
    reason: 'Academia básica — Departamento Policial de Sarasota',
    requiresRole: ROLE_POLICIA_SP,
    denyMsg:
      `${ES.cruz} Este tipo de ticket solo lo pueden abrir miembros con el rol de **Policía**.\n` +
      `-# Si creés que es un error, contactá al liderazgo del departamento.`,
    formato: null,
    buildGuia: buildEntrenamientoEmbeds
  },
  entrenamiento_oficial: {
    label: 'Solicitud de Entrenamiento de Oficial',
    slug: 'oficial',
    reason: 'Academia de oficial — persecución, escena y registro',
    requiresAnyRole: ROLES_OFICIAL_SP,
    denyMsg:
      `${ES.cruz} Este curso es desde **Oficial I**. El cadete sigue en la academia básica.\n` +
      `-# Si ya te ascendieron y no te aparece, avisá al liderazgo.`,
    formato: null,
    buildGuia: buildOficialEmbeds
  },
  entrenamiento_bomberos: {
    label: 'Solicitud de Entrenamiento de Bomberos',
    slug: 'bomberos',
    reason: 'Academia básica — SBRBS',
    requiresRole: ROLE_BOMBEROS_SP,
    denyMsg:
      `${ES.cruz} Este tipo de ticket solo lo pueden abrir miembros con el rol de **Bomberos**.\n` +
      `-# Si creés que es un error, contactá al liderazgo del departamento.`,
    formato: null,
    buildGuia: buildBomberosEmbeds
  },
  entrenamiento_ems: {
    label: 'Solicitud de Entrenamiento EMS',
    slug: 'ems',
    reason: 'Academia básica — Servicios de Emergencias Médicas',
    requiresRole: ROLE_EMS_SP,
    denyMsg:
      `${ES.cruz} Este tipo de ticket solo lo pueden abrir miembros con el rol de **EMS**.\n` +
      `-# Si creés que es un error, contactá al liderazgo del departamento.`,
    formato: null,
    buildGuia: buildEmsEmbeds
  }
};

/** Guía de entrenamiento (sin sign calls: van en preset /embed-send SP · Sign Calls). */
function buildEntrenamientoEmbeds() {
  const guia1 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.egpd} Entrenamiento básico — DPS Sarasota`)
    .setDescription(
      [
        `${ES.dot} **Duración:** ~20–30 min (lectura + respuestas)`,
        `${ES.dot} **Obligatorio** antes de sancionar solos.`,
        '',
        `${ES.flecha} **Objetivo**`,
        'Prioridades en patrulla, comandos del bot y actuación en situaciones comunes.',
        '',
        `${ES.warn} **Sin aprobación:** patrulla **acompañada** · **no** emitis antecedentes policiales solo.`,
        `${ES.tilde} **Con aprobación:** más autonomía según tu rango y normas del depto.`,
        '',
        `${ES.info} Las **sign calls** se explican en el canal <#1524118786817392670>. Leelas antes de responder el escenario 6.`
      ].join('\n')
    );

  const guia2 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.info} Guía corta de comandos`)
    .setDescription(
      [
        'Si no sabés el canal, preguntá en **dp salón** o a un superior.',
        '',
        '• `/perfil` — Información más completa del ciudadano (debes tener autorización del ciudadano para revisarla dentro de sesión)',
        '• `/multar` — Emitir multa',
        '• `/pagar-multa` — El civil paga',
        '• `/arrestar` — Arresto',
        '• `/orden` — Orden de arresto / restricción',
        '• `/licencia` — Licencia',
        '• `/historialArrestos` — Historial de arrestos',
        '',
        `${ES.flecha} Identificá → MDT si hace falta → sanción correcta → registrá si el protocolo lo pide.`,
        `${ES.warn} No inventes sanciones. Si dudás → superior o este ticket.`
      ].join('\n')
    );

  const guia3 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.check} Checklist`)
    .setDescription(
      [
        '□ Leí `#dp-información`',
        '□ Leí `#preguntas-frecuentes`',
        '□ Prioridades: RP general > situaciones activas > tráfico > operativos > trámites',
        '□ Comandos: Perfil, multa, arresto, orden, licencia',
        '□ Leí la guía de **Sign Calls**',
        '□ Sé dónde pedir ayuda (este ticket / superior / soporte)',
        '',
        'Escribí **listo** cuando completes el chequeo y los 6 escenarios de abajo.'
      ].join('\n')
    );

  const guia4 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.form} Escenarios (respondé 1 al 6)`)
    .setDescription(
      [
        'Respuestas cortas y en orden. Pasos claros.',
        '',
        '**1) Tráfico**',
        'Civil a alta velocidad cerca de zona escolar o de zona turística ; no se detiene a la primera señal. ¿Qué hacés, en orden?',
        '',
        '**2) MDT + multa**',
        'Detención por infracción menor. ¿Qué revisás antes de multar y cómo emitís la multa?',
        '',
        '**3) Arresto**',
        'Civil agresivo, no cumple órdenes legales, corresponde arresto. ¿Pasos? ¿Cuándo pedís respaldo?',
        '',
        '**4) Duda**',
        'No sabés si corresponde multa u orden. ¿Qué hacés en el momento?',
        '',
        '**5) Llamado dudoso**',
        'Despacho reporta robo en tienda. Al llegar el civil cambia la historia; no hay testigos ni daño visible. ¿Cómo procedés?',
        '',
        '**6) Radio / sign**',
        'Estás en servicio con tu sign. Sale un llamado prioritario cerca. ¿Qué avisás por radio y qué hacés después?',
        '',
        `${ES.flecha} **Aprobar:** checklist + 6 escenarios → (recomendado) 1 turno acompañado → supervisor confirma acá.`,
        `${ES.lock} Hasta aprobación: patrulla acompañado · no emitir antecedentes solo.`,
        '',
        `-# ${ES.egpd} DPS / SP 00Y4n`
      ].join('\n')
    )
    .setFooter({ text: 'Respondé en este canal. El staff revisará cuando pueda.' });

  return {
    grupoA: [guia1, guia2],
    grupoB: [guia3, guia4]
  };
}

function buildOficialEmbeds() {
  const guia1 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.egpd} Entrenamiento de oficial — DPS Sarasota`)
    .setDescription(
      [
        `${ES.dot} **Duración:** ~20–30 min (lectura + respuestas)`,
        `${ES.dot} Es el paso **después** de la academia básica. No la reemplaza.`,
        '',
        `${ES.flecha} **Objetivo**`,
        'Trabajar una parada, una escena y una persecución sin que se vea un freeroam.',
        '',
        `${ES.warn} **Sin aprobación:** no liderás una persecución ni una escena con varias unidades.`,
        `${ES.tilde} **Con aprobación:** tomás la escena según tu rango. El superior sigue mandando.`
      ].join('\n')
    );

  const guia2 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.info} Cómo se trabaja`)
    .setDescription(
      [
        '**Parada.** Un patrullero atrás, no enfrente. Te identificás, decís el motivo y no hablan tres a la vez. `/perfil` solo con autorización del civil.',
        '',
        '**Persecución.** Hay motivo: se fue, no una multa leve. Avisás sign, dirección y motivo. Se corta si hay peacetime y el host no abrió prioridad, si lo perdés de vista, o si el riesgo es absurdo. Tope: en peacetime no se persigue; sin peacetime **120 MPH**; en prioridad **145** salvo que el host diga otra cosa. Una unidad atrás. Otra corta solo si un superior lo indica.',
        '',
        '**Escena.** Una persona habla con el civil. El resto asegura. No se amontonan. Civiles afuera del perímetro.',
        '',
        '**Fuerza.** Orden verbal, esperás, control, arresto. No subís de nivel porque se puso rebelde en el chat. Arma solo si hay una amenaza real y un superior está al tanto.',
        '',
        '**Bomberos y EMS.** Policía asegura. Ellos trabajan el fuego o el herido. No te metés en el medio. Si hay heridos, pedís EMS y no los movés por moverlos.',
        '',
        '**Registro.** Lo que no quedó en `/multar`, `/arrestar` u `/orden` no existió. No inventes cargos. Si dudás, el código o un superior.'
      ].join('\n')
    );

  const guia3 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.check} Checklist`)
    .setDescription(
      [
        '□ Academia básica ya hecha',
        '□ Leí la guía de **Sign Calls**',
        '□ Sé cuándo se corta una persecución',
        '□ Sé quién habla en una escena',
        '□ Sé qué le dejo a bomberos y a EMS',
        '□ No sanciono de memoria: uso el código',
        '',
        'Escribí **listo** cuando completes el chequeo y los 6 escenarios de abajo.'
      ].join('\n')
    );

  const guia4 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.form} Escenarios (respondé 1 al 6)`)
    .setDescription(
      [
        'Respuestas cortas y en orden. Pasos claros.',
        '',
        '**1) Peacetime**',
        'Un civil no se detiene por una infracción leve y la sesión está en peacetime. ¿Perseguís? ¿Qué avisás?',
        '',
        '**2) Segunda unidad**',
        'Ya hay una unidad en la parada y llegás vos. ¿Dónde te ponés y quién habla?',
        '',
        '**3) Herido**',
        'El sospechoso sigue en el lugar y hay una persona herida en el piso. ¿Qué hacés primero y a quién llamás?',
        '',
        '**4) No baja**',
        'El civil no baja del auto. No amenaza. No obedece la primera orden. ¿Qué sigue, en orden?',
        '',
        '**5) Calle cortada**',
        'Bomberos te piden cortar la calle. ¿Qué hace policía y qué no hacés?',
        '',
        '**6) Sin superior**',
        'No está tu superior y no sabés si corresponde multa o arresto. ¿Qué hacés en el momento?',
        '',
        `${ES.flecha} **Aprobar:** checklist + 6 escenarios. Hasta entonces no liderás persecución ni escena con varias unidades.`,
        '',
        `-# ${ES.egpd} DPS / SP 00Y4n`
      ].join('\n')
    )
    .setFooter({ text: 'Respondé en este canal. El staff revisará cuando pueda.' });

  return {
    grupoA: [guia1, guia2],
    grupoB: [guia3, guia4]
  };
}

function buildBomberosEmbeds() {
  const guia1 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.alarm} Entrenamiento básico — SBRBS`)
    .setDescription(
      [
        `${ES.dot} **Duración:** ~20–30 min (lectura + respuestas)`,
        `${ES.dot} **Obligatorio** antes de trabajar una escena solo.`,
        '',
        `${ES.flecha} **Objetivo**`,
        'Llegar, mirar y trabajar el incendio o el rescate sin pisar a policía ni a EMS.',
        '',
        `${ES.warn} **Sin aprobación:** respondés acompañado. No entrás a una estructura solo ni mandás la escena.`,
        `${ES.tilde} **Con aprobación:** trabajás según tu rango. El que manda en la escena sigue siendo un superior.`,
        '',
        `${ES.info} Las **sign calls** (serie **F**) se explican en el canal <#1524118786817392670>.`
      ].join('\n')
    );

  const guia2 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.info} Orden al llegar`)
    .setDescription(
      [
        'No te tires encima de la escena. Frená y mirá: qué hay, si hay gente, si ya está policía.',
        '',
        'El camión no bloquea la única salida ni queda en el medio del carril porque sí.',
        '',
        'No entrás solo. Si no ves a tu compañero, no entrás.',
        '',
        'Policía hace el perímetro y las detenciones. Vos no arrestás.',
        '',
        'Heridos: lo que se ve. Sale, no responde, está atrapado. Después EMS. No inventes un diagnóstico.',
        '',
        'Radio: sign, ubicación y qué hay. Antes de meterte, avisá.'
      ].join('\n')
    );

  const guia3 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.check} Checklist`)
    .setDescription(
      [
        '□ Leí la info del departamento',
        '□ No entro solo',
        '□ Sé dónde dejo el camión',
        '□ Policía = perímetro. EMS = herido. Yo = incendio o rescate',
        '□ Aviso por radio antes de entrar',
        '□ Leí la guía de **Sign Calls**',
        '',
        'Escribí **listo** cuando completes el chequeo y los 6 escenarios de abajo.'
      ].join('\n')
    );

  const guia4 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.form} Escenarios (respondé 1 al 6)`)
    .setDescription(
      [
        'Respuestas cortas y en orden. Pasos claros.',
        '',
        '**1) Auto**',
        'Auto en la banquina, con fuego, conductor afuera. ¿Qué hacés, en orden?',
        '',
        '**2) Casa**',
        'Casa con humo. Una persona en la puerta dice que adentro hay alguien. ¿Entrás? ¿Con quién?',
        '',
        '**3) Choque**',
        'Una persona no puede salir del auto. Policía todavía no llegó. ¿Qué asegurás primero?',
        '',
        '**4) Alarma**',
        'Alarma en un comercio. No hay humo ni nadie. ¿Qué informás y qué no hacés?',
        '',
        '**5) Civil**',
        'Un civil se mete a ayudar. ¿Qué le decís? Si no obedece, ¿quién lo saca?',
        '',
        '**6) Radio**',
        'Llegás con tu sign. ¿Qué decís por radio y a quién le pedís que corte la calle?',
        '',
        `${ES.flecha} **Aprobar:** checklist + 6 escenarios. Hasta entonces no entrás solo ni mandás la escena.`,
        '',
        `-# ${ES.alarm} SBRBS / SP 00Y4n`
      ].join('\n')
    )
    .setFooter({ text: 'Respondé en este canal. El staff revisará cuando pueda.' });

  return {
    grupoA: [guia1, guia2],
    grupoB: [guia3, guia4]
  };
}

function buildEmsEmbeds() {
  const guia1 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.alarm} Entrenamiento básico — EMS`)
    .setDescription(
      [
        `${ES.dot} **Duración:** ~20–30 min (lectura + respuestas)`,
        `${ES.dot} **Obligatorio** antes de atender solo.`,
        '',
        `${ES.flecha} **Objetivo**`,
        'Llegar a un herido sin meterte en una escena que todavía no es segura.',
        '',
        `${ES.warn} **Sin aprobación:** vas acompañado. No entrás si hay pelea o disparos.`,
        `${ES.tilde} **Con aprobación:** atendés según tu rango. Si la escena no es segura, igual esperás a policía.`,
        '',
        `${ES.info} Las **sign calls** (serie **M**) se explican en el canal <#1524118786817392670>.`
      ].join('\n')
    );

  const guia2 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.info} Cómo se atiende`)
    .setDescription(
      [
        'Si hay pelea, disparos o alguien armado, no entrás. Avisás y esperás a policía.',
        '',
        'No diagnosticás enfermedades. Mirá si habla, si sangra, si responde y si puede moverse.',
        '',
        'Uno habla con el paciente. El otro mira alrededor. No hablen los dos a la vez.',
        '',
        'Los datos del paciente no van al chat general. Van en el ticket o al oficial que lleva la escena.',
        '',
        'Al pasar el paciente: qué le pasa, qué hiciste y si responde.',
        '',
        'Radio: sign, ubicación y qué hay.'
      ].join('\n')
    );

  const guia3 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.check} Checklist`)
    .setDescription(
      [
        '□ No entro si la escena no es segura',
        '□ No invento diagnósticos',
        '□ Una sola persona habla con el paciente',
        '□ No publico datos en el chat general',
        '□ Sé pasar el paciente',
        '□ Leí la guía de **Sign Calls**',
        '',
        'Escribí **listo** cuando completes el chequeo y los 6 escenarios de abajo.'
      ].join('\n')
    );

  const guia4 = new EmbedBuilder()
    .setColor(COLOR_SP)
    .setTitle(`${ES.form} Escenarios (respondé 1 al 6)`)
    .setDescription(
      [
        'Respuestas cortas y en orden. Pasos claros.',
        '',
        '**1) Dos heridos**',
        'Choque. Uno habla y el otro no responde. ¿A quién atendés primero?',
        '',
        '**2) Vereda**',
        'Persona inconsciente en la vereda. No hay policía. ¿Qué revisás antes de tocarla?',
        '',
        '**3) Oficial herido**',
        'Un oficial está herido y la escena sigue activa. ¿Entrás?',
        '',
        '**4) Se quiere ir**',
        'El paciente dice que está bien y se quiere ir. ¿Lo retenés?',
        '',
        '**5) Familiar**',
        'Un familiar grita y mueve al herido. ¿Qué hacés?',
        '',
        '**6) Salida**',
        'Te vas de la escena. ¿Qué decís por radio y qué le informás a policía?',
        '',
        `${ES.flecha} **Aprobar:** checklist + 6 escenarios. Hasta entonces no atendés solo ni entrás a una escena activa.`,
        '',
        `-# ${ES.alarm} EMS / SP 00Y4n`
      ].join('\n')
    )
    .setFooter({ text: 'Respondé en este canal. El staff revisará cuando pueda.' });

  return {
    grupoA: [guia1, guia2],
    grupoB: [guia3, guia4]
  };
}

function sanitizeUserSlug(user) {
  const base = (user?.username || user?.tag || String(user?.id || 'user'))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 20);
  return base || String(user?.id || 'user').slice(-6);
}

function staffRoleOverwrites() {
  return [{
    id: ROLE_STAFF_SP,
    allow: [
      PermissionFlagsBits.ViewChannel,
      PermissionFlagsBits.SendMessages,
      PermissionFlagsBits.AttachFiles,
      PermissionFlagsBits.ReadMessageHistory,
      PermissionFlagsBits.ManageMessages,
      PermissionFlagsBits.EmbedLinks
    ]
  }];
}

export default {
  id: 'embed_sp_soporte_menu',
  customId: 'embed_sp_soporte_menu',
  name: 'embed_sp_soporte_menu',

  async execute(interaction) {
    const tipoKey = interaction.values?.[0];
    const tipo = TIPOS[tipoKey];

    if (!tipo) {
      return interaction.reply({
        content: `${ES.cruz} Tipo de ticket inválido.`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (tipo.requiresAnyRole?.length) {
      const hasRole = tipo.requiresAnyRole.some(
        (id) => interaction.member?.roles?.cache?.has(id) === true
      );
      if (!hasRole) {
        return interaction.reply({
          content: tipo.denyMsg || `${ES.cruz} No tenés permiso para este tipo de ticket.`,
          flags: MessageFlags.Ephemeral
        });
      }
    } else if (tipo.requiresRole) {
      const hasRole =
        interaction.member?.roles?.cache?.has(tipo.requiresRole) === true;
      if (!hasRole) {
        return interaction.reply({
          content: tipo.denyMsg || `${ES.cruz} No tenés permiso para este tipo de ticket.`,
          flags: MessageFlags.Ephemeral
        });
      }
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const member = interaction.member;

    try {
      await guild.channels.fetch().catch(() => null);
      await guild.roles.fetch().catch(() => null);
    } catch {}

    try {
      const abiertos = await getOpenTicketCountForUser(guild.id, member.id).catch(() => 0);
      if (abiertos >= MAX_TICKETS_ABIERTOS) {
        return interaction.editReply({
          content:
            `${ES.cruz} Alcanzaste el máximo de tickets abiertos (**${MAX_TICKETS_ABIERTOS}**).\n` +
            `Cerrá uno antes de abrir otro.`
        });
      }

      let category = null;
      const catCh =
        guild.channels.cache.get(CATEGORY_TICKETS_SP) ||
        (await guild.channels.fetch(CATEGORY_TICKETS_SP).catch(() => null));
      if (catCh?.type === ChannelType.GuildCategory) category = catCh;

      let ticketNumber = String(Date.now()).slice(-4);
      try {
        ticketNumber = await incrementTicketCounter(guild.id);
      } catch (e) {
        logger.warn(`[embed_sp_soporte_menu] contador: ${e?.message}`);
      }

      const userSlug = sanitizeUserSlug(member.user);
      const channelName = `${tipo.slug}-${userSlug}`.toLowerCase().slice(0, 100);

      const overwrites = [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: member.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.EmbedLinks
          ]
        },
        ...staffRoleOverwrites()
      ];

      if (guild.members.me) {
        overwrites.push({
          id: guild.members.me.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ManageMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.AttachFiles
          ]
        });
      }

      let channel;
      try {
        channel = await guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          parent: category?.id,
          permissionOverwrites: overwrites,
          topic: `SP | ${tipo.label} | ${member.user.tag} | #${ticketNumber}`,
          reason: `Ticket SP: ${tipo.label} — ${member.user.tag}`
        });
      } catch (err1) {
        logger.warn(`[embed_sp_soporte_menu] create con parent: ${err1.message}`);
        channel = await guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          permissionOverwrites: overwrites,
          topic: `SP | ${tipo.label} | ${member.user.tag}`,
          reason: `Ticket SP (sin categoría): ${tipo.label}`
        });
      }

      const ticketData = {
        id: channel.id,
        userId: member.id,
        guildId: guild.id,
        createdAt: new Date().toISOString(),
        status: 'open',
        claimedBy: null,
        priority: 'none',
        reason: tipo.reason,
        tipo: tipoKey,
        origen: 'servicios_publicos'
      };
      await saveTicketData(guild.id, channel.id, ticketData).catch((e) => {
        logger.warn(`[embed_sp_soporte_menu] saveTicketData: ${e.message}`);
      });

      const embedMain = new EmbedBuilder()
        .setColor(COLOR_SP)
        .setTitle(`${ES.form} Ticket #${ticketNumber} — ${tipo.label}`)
        .setDescription(
          `${member}, gracias por abrir un ticket en **Servicios Públicos 00Y4n**.\n\n` +
            `${ES.flecha} **Motivo:** ${tipo.reason}`
        )
        .addFields(
          { name: `${ES.dot} Estado`, value: '🟢 Abierto', inline: true },
          { name: `${ES.dot} Reclamado por`, value: 'Sin reclamar', inline: true },
          {
            name: `${ES.dot} Creado`,
            value: `<t:${Math.floor(Date.now() / 1000)}:R>`,
            inline: true
          }
        )
        .setFooter({ text: 'División de Servicios Públicos | 00Y4n' })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_close')
          .setLabel('Cerrar ticket')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('🔒'),
        new ButtonBuilder()
          .setCustomId('ticket_claim')
          .setLabel('Reclamar')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('🙋')
      );

      if (typeof tipo.buildGuia === 'function') {
        const { grupoA, grupoB } = tipo.buildGuia();
        const msg1 = await channel.send({
          content: `${member}`,
          embeds: [embedMain, ...grupoA],
          components: [row]
        });
        await msg1.pin().catch(() => null);
        await channel.send({ embeds: grupoB }).catch((e) => {
          logger.warn(`[embed_sp_soporte_menu] 2º mensaje entrenamiento: ${e.message}`);
        });
      } else {
        const embedInstrucciones = new EmbedBuilder()
          .setColor(COLOR_SP)
          .setTitle(`${ES.info} Formato a completar — ${tipo.label}`)
          .setDescription(
            tipo.formato +
              `\n\n-# ${ES.egpd} El staff fue notificado. Respondé acá; no abras otro ticket por lo mismo.`
          );
        const msg = await channel.send({
          content: `${member}`,
          embeds: [embedMain, embedInstrucciones],
          components: [row]
        });
        await msg.pin().catch(() => null);
      }

      return interaction.editReply({
        content: `${ES.tilde} Ticket creado: ${channel}`
      });
    } catch (err) {
      logger.error('[embed_sp_soporte_menu] Error:', err);
      const detail = err?.rawError?.message || err?.message || 'error desconocido';
      return interaction.editReply({
        content:
          `${ES.cruz} No se pudo crear el ticket: **${detail}**\n` +
          `-# Revisá que el bot tenga **Gestionar canales** y **Ver canales** en la categoría de tickets.`
      });
    }
  },

  async run(client, interaction) {
    return this.execute(interaction, client);
  }
};
