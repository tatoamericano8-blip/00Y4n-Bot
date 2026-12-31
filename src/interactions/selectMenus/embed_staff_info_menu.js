import { MessageFlags, EmbedBuilder } from 'discord.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';

const bloque = (texto) => '```\n' + texto.trim() + '\n```';

function buildNormas() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.warn} Normas del staff`)
        .setDescription(
          [
            `${E.dot || '•'} **1. No se filtra la categoría staff.** Un mensaje, un formato o un audio de un canal de voz staff ya es falta. Si se comprueba, puede terminar en baja.`,
            `${E.dot || '•'} **2. Conducta.** Respeto con civiles y con el staff. No se arma drama ni se discute un interno en público. Amenazas, incitar daño o discriminación es sanción.`,
            `${E.dot || '•'} **3. Profesionalismo.** En un ticket, en una sesión y cuando estás a cargo se habla claro y con calma. En chat-staff se puede hablar normal. Con la comunidad, no.`,
            `${E.dot || '•'} **4. Eventos especiales.** Un roleplay o evento que no sea la sesión normal no se hostea sin permiso de **Alto Comando**.`,
            `${E.dot || '•'} **5. Canales y favoritismo.** No se charla de más en un canal que no es para eso. No se prioriza a un amigo ni se mira para otro lado. Eso puede ser baja.`,
            `${E.dot || '•'} **6. Control de la sesión.** El host la tiene que tener ordenada. Si se le va de las manos, hay sanción y queda mal el servidor.`,
            '',
            `Lo que no está escrito y igual está mal, también se sanciona. Ante la duda, se pregunta en chat-staff antes de improvisar.`
          ].join('\n')
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildCanales() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.msj || E.manual} Canales de staff`)
        .setDescription(
          [
            `${E.dot || '•'} **chat-staff** — Charla interna. No se copia afuera.`,
            `${E.dot || '•'} **coordinación-hosts** — Armar la sesión, dudas de host y formatos.`,
            `${E.dot || '•'} **staff-cuotas** — Cuotas, ausencias y lo que cargue Gerencia.`,
            `${E.dot || '•'} **asistencia** — Tickets de la comunidad.`,
            '',
            `Los logs los mira Alto Comando. No se reenvían.`,
            `Un kick o un ban grave no se resuelve en un canal público. Se pasa por asistencia o a Alto Comando. \`-ban\`, \`-massban\` y \`-masskick\` siguen siendo solo **Gerente de Staff**.`
          ].join('\n')
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildComandosSesion() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.auto || E.flecha} Comandos de sesión`)
        .setDescription(
          [
            `El número de reacciones lo escribe el host. El bot no libera la sesión si hay menos de **6**. El ejemplo de siempre es +8.`,
            `Inicio, \`/comienzo-rp\`, \`/comienzo-meet\` y \`/reingreso\` tienen **30 minutos** de cooldown. Lo salta Equipo de Propietarios. A un staff se lo saca con \`/sacar-cooldown\`.`,
            '',
            `${E.dot || '•'} **Inicio** — texto, no es un slash.`,
            `\`Iniciando Roleplay. +8 reacciones requeridas\``,
            `\`Iniciando Carmeet. +8 reacciones requeridas\``,
            `${E.dot || '•'} **Acceso anticipado** — \`/fastpass_swfl\` \`acceso\`. Entran boosters, staff y Servicios Públicos.`,
            `${E.dot || '•'} **Liberar roleplay** — \`/comienzo-rp\` con \`acceso\`, \`limite_velocidad\` (60 a 85 MPH), \`peacetime\` (Estricto, Normal o Desactivado) y \`servicios_emergencia\` (Activos o Inactivos).`,
            `${E.dot || '•'} **Liberar carmeet** — \`/comienzo-meet\` con \`acceso\`, \`tematica\`, \`ubicacion\` y \`spots_duracion\`.`,
            `${E.dot || '•'} **Host o co-host** — \`/host_swfl\` \`tipo\` \`usuario\`.`,
            `${E.dot || '•'} **Dejar el puesto** — \`/finalizar_host\` \`rol\` (Host, Co-Host o Supervisor).`,
            `${E.dot || '•'} **Supervisor** — \`/supervisar_swfl\`. Solo Alto Comando.`,
            `${E.dot || '•'} **Reingreso** — \`/reingreso\` \`reacciones\` \`acceso\`. El aviso espera esas reacciones. No hay un comando aparte para “pedir reacciones”.`,
            `${E.dot || '•'} **Link regenerado** — \`/regenerar\` \`link\`. A los tres minutos de liberar, el link anterior deja de servir.`,
            `${E.dot || '•'} **Sacar a alguien de esa sesión** — \`/kick\` dentro de SWFL. No hay un barraje solo de esa sesión en Discord.`,
            `${E.dot || '•'} **Cierre** — texto.`,
            `\`Roleplay concluida.\` o \`Carmeet concluida.\``,
            `Si hace falta, se agrega la nota en la misma línea.`
          ].join('\n')
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildFormatos() {
  const velocidad = '[60 / 65 / 70 / 75 / 80 / 85]';
  const paz = '[Estricto / Normal / Desactivado]';
  const servicios = '[Activos / Inactivos]';
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.manual} Formatos — acceso y liberación`)
        .setDescription(
          [
            `Se escriben en el chat del juego. El cartel de arriba, con la velocidad y el peacetime, va con \`/bannersay\`. No se pasa al siguiente aviso hasta terminar el checkpoint en la tabla del juego y el recorrido de vehículos baneados.`,
            '',
            `**Acceso anticipado** — después de \`/fastpass_swfl\`.`,
            bloque(`:n Bienvenidos, Acceso Anticipado. Estacionen y esperen las indicaciones del staff.`),
            `**Liberación.**`,
            bloque(`:n Estacionen. Estas son las reglas de la sesión de hoy. El límite es ${velocidad} MPH. Peacetime: ${paz}. Servicios de emergencia: ${servicios}. Lean la información de roleplay antes de jugar. Las normas se cumplen toda la sesión.`),
            bloque(`:n El staff va a recorrer los vehículos baneados y va a hacer el checkpoint. Revisen las normas de la sesión y la lista de vehículos.`),
            bloque(`:n Acceso Anticipado, boosters, staff fuera de servicio y Servicios Públicos ya pueden empezar.`),
            bloque(`:n Ya pueden salir del concesionario con orden. Buena sesión.`),
            bloque(`:n Sigan lo que se anunció. Si no, se los puede sacar de la sesión. El vehículo se spawnea en la casa o en el concesionario.`)
          ].join('\n')
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' }),
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.manual} Formatos — reingreso y cierre`)
        .setDescription(
          [
            `El reingreso sale cada quince minutos, según las reacciones de \`/reingreso\`. No se pasa el link por privado.`,
            '',
            bloque(`:n Bienvenidos al reingreso. Cuando terminen el checkpoint pueden avanzar. El vehículo tiene que estar registrado.`),
            bloque(`:n El host verifica el checkpoint antes de que salgan. Si salen sin hacerlo, los puede hacer volver.`),
            bloque(`:n Límite: ${velocidad} MPH. Peacetime: ${paz}. Servicios de emergencia: ${servicios}.`),
            '',
            `**Cierre.** En Discord se escribe \`Roleplay concluida.\` o \`Carmeet concluida.\`. En el juego:`,
            bloque(`:m La sesión de Southwest Florida Comunidad 00Y4n terminó. Gracias por venir. Los esperamos en la próxima.`),
            `Si el texto no cierra la sesión, Alto Comando usa \`/forzar-cierre\`. Ese cierre no suma cuota.`
          ].join('\n')
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildAltoComando() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.corona || E.manual} Alto Comando`)
        .setDescription(
          [
            `${E.dot || '•'} \`/strike\` — falta formal. Se elige la regulación y el motivo. Lo puede usar el staff.`,
            `${E.dot || '•'} No hay un comando de “infracción” aparte. La falta formal es \`/strike\`. El aviso leve es \`-warn\`.`,
            `${E.dot || '•'} \`/sesion-suspender aplicar\` — saca a alguien de las sesiones por días (1 a 15, si no se pone son 3). \`remover\` lo levanta. Solo Alto Comando.`,
            `${E.dot || '•'} \`/sesion-blacklist añadir\` — bloqueo permanente de sesiones. \`remover\` lo saca. Solo Alto Comando.`,
            `${E.dot || '•'} \`/supervisar_swfl\` — anuncia quién supervisa la sesión. Solo Alto Comando.`,
            `${E.dot || '•'} \`/forzar-cierre\` — cierra una sesión que no se pudo cerrar por texto. No suma cuota. Solo Alto Comando.`,
            `${E.dot || '•'} \`/sacar-cooldown\` — le deja iniciar sesión a un staff que está en cooldown. Gerente de Staff, Alto Comando o Equipo de Propietarios.`,
            `${E.dot || '•'} \`/restringir\` — quita roles y pone Restringido. No es de Alto Comando: lo usa **Equipo de Propietarios**.`,
            '',
            `Ban, massban y masskick siguen en Gerente de Staff.`
          ].join('\n')
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildVehiculos() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.auto || E.manual} Vehículos en sesión`)
        .setDescription(
          [
            `No hay una unidad blanca obligatoria para el staff.`,
            '',
            `${E.dot || '•'} Host y co-host usan un vehículo civil que no esté baneado, ni restringido sin el permiso que pide la lista.`,
            `${E.dot || '•'} La lista que vale es la de vehículos baneados y restringidos del servidor. Un baneado sin esa autorización es strike.`,
            `${E.dot || '•'} Policía, bomberos y EMS usan la unidad del departamento solo con el turno abierto (\`/turno entrar\`). Sin turno, no se patrulla.`,
            `${E.dot || '•'} El límite de la sesión y el peacetime se dejan arriba con \`/bannersay\`. No se anuncia un número que \`/comienzo-rp\` no tenga cargado.`
          ].join('\n')
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildModeracion() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.warn} Moderación`)
        .setDescription(
          `- \`-warn @usuario motivo\` — aviso leve\n` +
            `- \`/warnings\` — ver warns\n` +
            `- \`/strike\` — falta grave o reiterada\n` +
            `- \`/delstrike\` — quitar strike\n` +
            `- \`-mute @usuario 1h\` · \`-unmute @usuario\` — silencio\n` +
            `- \`-kick @usuario\` — expulsar\n` +
            `- \`-ban\`, \`-massban\` y \`-masskick\` — solo Gerente de Staff\n` +
            `- \`/purge\` — borrar mensajes\n` +
            `- \`/modlogs\` — historial\n\n` +
            `**Orden:** warn → mute → strike → kick/ban.\n` +
            `Motivo claro siempre. Si dudás en algo grave, consultá.`
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildCuotas() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.tilde || E.mitadestrella} Cuotas`)
        .setDescription(
          `-# \`/staff-perfil\` — **tu progreso semanal** (cuota, sesiones, tickets)\n\n` +
            `**La cuota se aprueba por el rol.** 1 punto = 1 hora. 0.5 = 30 minutos.\n` +
            `Quedás **aprobado** con las horas de host de tu rango, **o** con las horas de co-host. De Coordinador de Staff para arriba, la vía de co-host también pide 1 hora de supervisión.\n` +
            `Tickets y tiempo de servicio no aprueban. Equipo de Propietarios está exento. Staff Aprendiz aprueba terminando el entrenamiento. El estado está en \`/staff-perfil\`.`
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildComandosSwfl() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.manual} Comandos básicos de SWFL`)
        .setDescription(
          `### \`/bannersay\` [Color] [Mensaje]\n` +
            `Cartel explicativo arriba de la pantalla.\n\n` +
            `### \`/announce\` [all / usuario]\n` +
            `Anuncios importantes.\n\n` +
            `### \`/kick\` [user] · \`/ban\` [user] · \`/unban\` [user]\n` +
            `Expulsar / banear / desbanear del privado.\n\n` +
            `### \`/time\`\n` +
            `Modificar la hora del servidor.\n\n` +
            `### \`/track\` [all / user]\n` +
            `Ver el user original sobre cada jugador.\n\n` +
            `### \`/pausetime\`\n` +
            `Pausar el tiempo (solo si hace falta).\n\n` +
            `### \`/refresh\` [me / user]\n` +
            `Mata y reaparece; útil por bugs de estado o invisibilidad.\n\n` +
            `### \`/kill\` [me / user]\n` +
            `Elimina a un jugador.\n\n` +
            `### \`/fly\` [me / user]\n` +
            `Permite volar.\n\n` +
            `### \`/bring\` [user]\n` +
            `Trae al usuario a tu ubicación (más estable que TP).\n\n` +
            `-# Todo Host debe conocer estos comandos en el privado.`
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

function buildRolesStaff() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.staff || E.corona || E.manual} Roles staff`)
        .setDescription(
          `**Supervisor Ejecutivo** — Máxima autoridad operativa. Dirección, cambios grandes, conflictos altos, última palabra en sanciones graves.\n\n` +
            `**Co-Fundador** — Autoridad de fundación. Decisiones estratégicas y respaldo al liderazgo.\n\n` +
            `**Equipo de Propietarios** — Dueños / dirección. Control total (Discord + visión). Supervisan línea 00Y4n.\n\n` +
            `**Gerente de Staff** — Responsable del equipo. Contrata, evalúa, organiza. Nexo dirección ↔ staff diario.\n\n` +
            `**Senior Administrador** — Admin avanzada. Temas sensibles, sanciones pesadas, apoyo a Gerencia.\n\n` +
            `**Supervisor** — Supervisa rendimiento en sesiones y Discord. Corrige, reporta, protocolos.\n\n` +
            `**Server Administrator** — Permisos amplios. Config, moderación fuerte, situaciones que superan al staff regular.\n\n` +
            `**Coordinador de Staff** — Turnos, cobertura, comunicación interna. Orden operativo del equipo.\n\n` +
            `**Alto Comando** — Núcleo de liderazgo. Decisiones importantes, casos serios, respaldo a la estructura.\n\n` +
            `**Staff de la semana** — Reconocimiento, no jerarquía. No suma autoridad solo.\n\n` +
            `**Líder de Staff** — Lidera en sesiones. Guía a Senior/Server/Junior; responde a Coordinación / AC.\n\n` +
            `**Senior Staff** — Experimentado. Mentoría a juniors y casos que el base no resuelve solo.\n\n` +
            `**Server Staff** — Operativo principal. Moderación Discord/sesiones y soporte al liderazgo.\n\n` +
            `**Junior Staff** — En consolidación. Tareas básicas, menos autonomía; reporta lo que no puede resolver.\n\n` +
            `**Staff Aprendiz** — Entrada. Observa, asiste y practica bajo supervisión. No decisiones graves solo.`
        )
        .setFooter({ text: 'Manual de Staff 00Y4n' })
    ]
  };
}

export default {
  name: 'embed_staff_info_menu',

  async execute(interaction) {
    const value = interaction.values?.[0];
    if (!value) {
      return interaction.reply({
        content: E.cruz + ' Opción inválida.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    let payload;
    switch (value) {
      case 'normas':
        payload = buildNormas();
        break;
      case 'canales':
        payload = buildCanales();
        break;
      case 'comandos_sesion':
        payload = buildComandosSesion();
        break;
      case 'formatos':
        payload = buildFormatos();
        break;
      case 'alto_comando':
        payload = buildAltoComando();
        break;
      case 'vehiculos':
        payload = buildVehiculos();
        break;
      case 'moderacion':
        payload = buildModeracion();
        break;
      case 'cuotas':
        payload = buildCuotas();
        break;
      case 'comandos_swfl':
        payload = buildComandosSwfl();
        break;
      case 'roles_staff':
        payload = buildRolesStaff();
        break;
      default:
        payload = null;
    }

    if (!payload?.embeds?.length) {
      return interaction.editReply({
        content: E.cruz + ` Sección \`${value}\` no configurada.`
      });
    }

    return interaction.editReply({
      embeds: payload.embeds,
      components: []
    });
  }
};
