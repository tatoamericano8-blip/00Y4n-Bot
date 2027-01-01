import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import StaffTrainingApplication from '../../models/StaffTrainingApplication.js';
import { Mutex } from './mutex.js';
import { logger } from './logger.js';

export const ROL_STAFF_APRENDIZ = '1525910197934100510';
export const ROL_JUNIOR_STAFF = '1511139104912441434';
export const ROL_ALTO_COMANDO = '1528870731629465752';
export const CANAL_EVALUACION_JUNIOR = '1532865290529145043';
export const CUESTIONARIO_TEXTO = 2;

const COLOR = 0x8ae6fa;
const HANDBOOK = 'https://00y4ninformacion.grok.me/handbook';

/** Cuestionario anterior. Sigue sirviendo si alguien lo dejó a medias con el botón. */
export const PREGUNTAS_V1 = [
  '¿Cuál es la diferencia entre advertir, kick de sesión y escalar a un superior? Dame un ejemplo de cada una.',
  'Un miembro te discute en chat porque lo sancionaste. ¿Cómo respondés sin pelear y sin perder autoridad?',
  '¿Qué información de staff no se puede filtrar fuera de los canales internos? Menciona al menos 3 ejemplos.',
  'Llega un ticket de denuncia sin pruebas. ¿Qué pedís antes de actuar?',
  'Explicá el flujo básico de una sesión: desde el inicio/votación hasta el cierre.',
  'El host no responde y la sesión se desordena. ¿Qué hacés vos como staff de apoyo?',
  'Un jugador hace FRP leve (ej. choca a propósito una vez). ¿Cómo lo manejás en el momento?',
  'Ves a alguien usando un vehículo restringido (Tier / Hyper / moto, etc.) sin boost ni permiso del host. ¿Cómo confirmás que no puede usarlo? ¿Qué le decís y qué sanción aplicás? ¿Cuándo lo resolvés vos y cuándo lo escalás?',
  'En un roleplay, antes de salir del spawn, ¿qué controla el checkpoint, en qué canal se hace y qué tiene que coincidir (patente, tier y tuneo)? ¿Qué hacés si no tiene tier y usa un auto con tier?',
  'Un booster con permiso válido usa un restringido, y otro sin boost usa el mismo tipo de auto. ¿Cómo tratás cada caso sin parecer arbitrario?',
  '¿Por qué es importante controlar vehículos restringidos en las sesiones de RP?',
  'Un miembro se queja de una multa o un arresto. ¿Dónde revisás la información y qué no debés prometer?',
  'Alguien pide una excepción a la regla porque “es amigo del owner”. ¿Qué respondés?',
  '¿Qué diferencia hay entre Staff Aprendiz y Junior Staff en autonomía y límites?',
  'Si no sabés cómo resolver algo, ¿a quién consultás y qué datos mínimos pasás (hechos, captura, lo que ya hiciste)?',
  'Si pasás a Junior: ¿entendés que filtrar info, abusar del rol o incumplir de forma reiterada puede terminar en baja del equipo?'
];

/**
 * Una pregunta, una idea del handbook. Cada grupo es un sinónimo: hay que
 * cumplir todos los grupos. Se responde escribiendo en el MD.
 */
export const PREGUNTAS = [
  {
    texto: 'Un caso de sesión, ¿a quién se le pregunta primero?',
    grupos: [['mas bajo', 'bajo comando', 'menor rango', 'rango bajo', 'de abajo']],
    pista: 'Al rango más bajo que pueda resolverlo. No va directo a Gerencia.'
  },
  {
    texto: '¿Un Staff Aprendiz puede abrir una sesión solo?',
    grupos: [['no']],
    pista: 'No. El Aprendiz asiste. No abre la sesión solo.'
  },
  {
    texto: '¿En qué idioma se escriben los anuncios, los tickets y el staff?',
    grupos: [['espanol', 'castellano']],
    pista: 'En español.'
  },
  {
    texto: '¿Se puede copiar afuera un mensaje o un audio de chat-staff?',
    grupos: [['no']],
    pista: 'No. Nada de chat-staff sale de la categoría staff.'
  },
  {
    texto: 'Escribí el texto con el que se abre un roleplay.',
    grupos: [['iniciando roleplay']],
    pista: 'Se escribe: Iniciando Roleplay. No es un slash.'
  },
  {
    texto: 'En esa apertura, ¿cuál es el ejemplo de reacciones y por debajo de qué número el bot no libera?',
    grupos: [['8', 'ocho'], ['6', 'seis']],
    pista: 'El ejemplo es +8. Con menos de 6 el bot no libera.'
  },
  {
    texto: 'Escribí el texto con el que se cierra un roleplay.',
    grupos: [['roleplay concluida', 'concluida']],
    pista: 'Se escribe: Roleplay concluida.'
  },
  {
    texto: 'Si ese cierre no entra, ¿qué comando usa Alto Comando y esa sesión suma cuota?',
    grupos: [['forzar'], ['no']],
    pista: '/forzar-cierre. Ese cierre no suma cuota.'
  },
  {
    texto: '¿Qué comando da el acceso anticipado, y quiénes entran?',
    grupos: [['fastpass'], ['boost'], ['staff'], ['servicio', 'publico']],
    pista: '/fastpass_swfl. Entran boosters, staff y Servicios Públicos.'
  },
  {
    texto: '¿Dónde se hace el checkpoint y con qué comando? No es el concesionario.',
    grupos: [['spawn'], ['checkpoint']],
    pista: 'En el spawn, con /checkpoint. En un carmeet no hay checkpoint.'
  },
  {
    texto: '¿En un carmeet hay checkpoint?',
    grupos: [['no']],
    pista: 'No. El checkpoint es solo de roleplay.'
  },
  {
    texto: 'En el spawn, ¿qué tres cosas mira el host?',
    grupos: [['patente'], ['tier'], ['tuneo', 'tune']],
    pista: 'Patente, tier y tuneo.'
  },
  {
    texto: '¿Qué se pone en la salida del spawn para ordenar los autos?',
    grupos: [['cono']],
    pista: 'Los conos, como en la foto del handbook. Si el spawn no coincide, puede ser staff strike.'
  },
  {
    texto: 'Una denuncia de ticket no trae captura ni testigo. ¿Qué se hace primero?',
    grupos: [['captura', 'prueba', 'testigo'], ['no sancion', 'no se sancion', 'pedir', 'pide', 'pido']],
    pista: 'Se pide la captura. Sin prueba no se sanciona.'
  },
  {
    texto: 'Pasarse apenas del límite anunciado, ¿qué se usa?',
    grupos: [['warn', 'aviso', 'advertencia']],
    pista: '-warn. El límite es el que se anunció en esa sesión.'
  },
  {
    texto: 'Chocar y huir, ¿qué se usa?',
    grupos: [['strike'], ['kick']],
    pista: '/strike y el /kick del servidor privado.'
  },
  {
    texto: 'Alguien se va del juego para no ser sancionado. ¿Qué corresponde?',
    grupos: [['blacklist', 'bloqueo', 'ban']],
    pista: '/sesion-blacklist o -ban, según el caso. No se decide en público.'
  },
  {
    texto: '¿Este servidor convierte marks en otra sanción?',
    grupos: [['no']],
    pista: 'No. No hay cuenta de marks.'
  },
  {
    texto: '¿Quién puede usar -ban, y qué sanción tiene el contenido sexual?',
    grupos: [['gerente'], ['ban']],
    pista: '-ban lo usa solo Gerente de Staff. El contenido sexual es ban.'
  },
  {
    texto: '¿Quién pone /staffstrike y qué pasa al llegar a 3?',
    grupos: [['alto comando'], ['evalua', 'no es automatica', 'no automatica']],
    pista: 'Solo Alto Comando. A los 3 se evalúa. La baja no es automática.'
  },
  {
    texto: '¿Cuánto vale 1 punto de cuota y qué día se reinicia?',
    grupos: [['1 hora', 'una hora', '60 minutos', '60 min'], ['domingo']],
    pista: '1 punto = 1 hora. 0.5 = 30 minutos. Se reinicia el domingo a las 22:00, hora de Argentina. La cantidad la marca el rol.'
  },
  {
    texto: '¿Cuántos días tiene el Aprendiz? Si no llega a la cuota o a la evaluación, ¿va a blacklist?',
    grupos: [['14', 'catorce'], ['no']],
    pista: '14 días. El bot le saca los roles de staff. No va a blacklist.'
  },
  {
    texto: '¿Hay un modelo o un color de auto obligatorio para el staff?',
    grupos: [['no']],
    pista: 'No. No hay unidad blanca ni modelo obligatorio.'
  },
  {
    texto: 'Un policía sin turno, ¿puede patrullar? ¿Qué comando necesita?',
    grupos: [['no'], ['turno']],
    pista: 'No. Patrulla solo con /turno entrar.'
  }
];

export const PREGUNTAS_ENTRENAMIENTO_JUNIOR = PREGUNTAS.map((pregunta) => pregunta.texto);

export function normalizarRespuesta(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tiene(texto, frase) {
  const normal = ` ${normalizarRespuesta(texto)} `;
  const buscada = normalizarRespuesta(frase);
  if (!buscada) return false;
  if (buscada.length <= 3 || /^\d+$/.test(buscada)) return normal.includes(` ${buscada} `);
  return normal.includes(buscada);
}

export function evaluarRespuesta(pregunta, texto) {
  const limpio = String(texto || '').trim();
  if (limpio.length < 1) return { ok: false, pista: 'Escribí la respuesta en este chat.' };
  const dudosa = normalizarRespuesta(limpio);
  if (['no se', 'nose', 'no lo se', 'ni idea'].includes(dudosa)) {
    return { ok: false, pista: pregunta.pista };
  }
  const falta = (pregunta.grupos || []).find((grupo) => !grupo.some((frase) => tiene(limpio, frase)));
  if (falta) return { ok: false, pista: pregunta.pista };
  return { ok: true };
}

export function embedPregunta(indice) {
  const pregunta = PREGUNTAS[indice];
  return new EmbedBuilder()
    .setColor(COLOR)
    .setTitle(`Entrenamiento Junior Staff · ${indice + 1}/${PREGUNTAS.length}`)
    .setDescription(`${pregunta.texto}\n\n[Handbook](${HANDBOOK})`)
    .setFooter({ text: 'Respondé escribiendo en este chat. Si cierra, llega la siguiente.' });
}

function embedIncorrecta(pista) {
  return new EmbedBuilder()
    .setColor(0xc94b55)
    .setTitle('Esa respuesta no cierra')
    .setDescription(`${pista}\n\nEscribí de nuevo, en este mismo chat.\n\n[Handbook](${HANDBOOK})`)
    .setFooter({ text: 'Formación interna · 00Y4n' });
}

export async function publicarEvaluacion(client, app) {
  const canal = await client.channels.fetch(CANAL_EVALUACION_JUNIOR).catch(() => null);
  if (!canal?.isTextBased()) return null;

  const preguntas = app.cuestionario === CUESTIONARIO_TEXTO ? PREGUNTAS : PREGUNTAS_V1.map((texto) => ({ texto }));
  const porEmbed = 4;
  const embeds = [];
  const grupos = Math.ceil(preguntas.length / porEmbed);
  for (let grupo = 0; grupo < grupos; grupo += 1) {
    const desde = grupo * porEmbed;
    const slice = preguntas.slice(desde, desde + porEmbed);
    const embed = new EmbedBuilder()
      .setColor(0xf1c40f)
      .setTitle(grupo === 0 ? 'Postulación a Junior Staff — Pendiente de evaluación' : `Postulación a Junior Staff — ${grupo + 1}/${grupos}`)
      .setFooter({ text: `00Y4n · Evaluación interna de Staff · ${grupo + 1}/${grupos}` });
    if (grupo === 0) embed.setTimestamp();
    if (grupo === 0) {
      embed.setDescription(
        `**Postulante:** <@!${app.userId}>\n**ID:** \`${app.userId}\`\n**Rango actual:** Staff Aprendiz\n**Sesión válida:** \`${app.stats?.sessionId || '—'}\`\n**Duración:** ${app.stats?.durationMin ?? '—'} minutos · **Pico de reacciones:** ${app.stats?.reactionsPeak ?? '—'}\n**Respuestas:** ${app.answers.length}/${preguntas.length}`
      );
    }
    embed.addFields(slice.map((pregunta, offset) => {
      const i = desde + offset;
      const escrita = String(app.answers[i] || 'Sin respuesta');
      return {
        name: `Pregunta ${i + 1}`,
        value: `**${pregunta.texto}**\n${escrita}`.slice(0, 1024),
        inline: false
      };
    }));
    embeds.push(embed);
  }

  const fila = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`junior_train_accept:${app._id}`)
      .setLabel('Aceptar')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`junior_train_reject:${app._id}`)
      .setLabel('Rechazar')
      .setStyle(ButtonStyle.Danger)
  );

  const mensaje = await canal.send({ embeds: embeds.slice(0, 10), components: [fila] });
  return mensaje.id;
}

export async function procesarRespuestaEntrenamiento(message) {
  if (!message || message.author?.bot || message.guild) return false;
  const texto = String(message.content || '').trim();
  if (!texto) return false;

  return Mutex.runExclusive(`junior-md:${message.author.id}`, async () => {
    const app = await StaffTrainingApplication.findOne({
      userId: message.author.id,
      status: 'in_progress',
      cuestionario: CUESTIONARIO_TEXTO
    });
    if (!app) return false;

    const indice = app.answers.length;
    const pregunta = PREGUNTAS[indice];
    if (!pregunta) return false;

    const juicio = evaluarRespuesta(pregunta, texto);
    if (!juicio.ok) {
      await message.reply({ embeds: [embedIncorrecta(juicio.pista)] }).catch((error) => {
        logger.error('No se pudo avisar una respuesta incorrecta del entrenamiento:', error);
      });
      return true;
    }

    app.answers.push(texto.slice(0, 1000));
    await app.save();

    if (app.answers.length < PREGUNTAS.length) {
      await message.channel.send({ embeds: [embedPregunta(app.answers.length)] });
      return true;
    }

    const reviewId = await publicarEvaluacion(message.client, app);
    if (!reviewId) {
      app.answers.pop();
      await app.save();
      await message.reply({ content: 'No pude enviarla a Alto Comando. Escribí esa última respuesta otra vez.' }).catch(() => null);
      return true;
    }

    app.status = 'submitted';
    app.submittedAt = new Date();
    app.reviewMessageId = reviewId;
    await app.save();
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x2ecc71)
          .setTitle('Evaluación enviada')
          .setDescription(`Quedaron las ${PREGUNTAS.length} respuestas. Alto Comando las revisa. El ascenso no es automático. La decisión llega por este MD.`)
          .setFooter({ text: '00Y4n · Formación interna del Staff' })
      ]
    });
    return true;
  });
}
