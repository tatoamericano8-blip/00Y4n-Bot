import { EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

const FOOTER = 'Southwest Florida Comunidad 00Y4n';
const d = () => E.dot || '•';

function embed(title, description) {
  return new EmbedBuilder().setColor(PRIMARIO).setTitle(title).setDescription(description).setFooter({ text: FOOTER });
}

function linea(texto) {
  return '```\nbannersay green ' + texto + '\n```';
}

export default {
  id: 'staff_info',
  label: 'Staff Información',
  description: 'Manual completo del staff, en embeds',

  build() {
    const intro = embed(
      `${E.aestrellas || ''} Southwest Florida 00Y4n — Información de Staff`,
      [
        `Saludos, y felicitaciones por formar parte del staff de **00Y4n**. En este canal está cada norma y cada dato del equipo. Hay que leerlo y seguirlo. No hacerlo puede terminar en una advertencia o en la baja.`,
        '',
        `**Normas del staff**`,
        '',
        `**Norma 1: No filtrar lo del staff**`,
        `Pasar cualquier cosa de la categoría staff es una falta, aunque sea un solo mensaje. Si se comprueba, puede terminar en la baja. Incluye los audios de los canales de voz del staff.`,
        '',
        `**Norma 2: Conducta**`,
        `El trato con civiles y con el resto del staff se mantiene respetuoso. No se arma drama ni se discute un interno en público. Amenazas, incitar daño o discriminación es sanción.`,
        '',
        `**Norma 3: Profesionalismo**`,
        `En un ticket, en una sesión y cuando se está a cargo, se habla claro y con calma. En chat-staff se puede hablar normal. Con la comunidad, no.`,
        '',
        `**Norma 4: Eventos especiales**`,
        `Un roleplay o evento que no sea la sesión normal no se hostea sin permiso de **Alto Comando**.`,
        '',
        `**Norma 5: Canales y favoritismo**`,
        `Charlar de más en un canal que no es para eso puede ser advertencia. Priorizar a un amigo, o mirar para otro lado, está prohibido y puede terminar en la baja.`,
        '',
        `**Norma 6: Control de la sesión**`,
        `El host tiene que tener la sesión ordenada. Si se le va de las manos, hay sanción y queda mal el servidor.`,
        '',
        `El sentido común también cuenta. Lo que no está escrito y igual está mal, se sanciona.`
      ].join('\n')
    );

    const canales = embed(
      'Canales de staff',
      [
        `${d()} **chat-staff** — Charla interna del staff. No se copia afuera.`,
        `${d()} **coordinación-hosts** — Armar la sesión, dudas de host y estos formatos.`,
        `${d()} **staff-cuotas** — Cuotas, ausencias y lo que cargue Gerencia.`,
        `${d()} **asistencia** — Tickets de la comunidad.`,
        '',
        `Los logs los mira Alto Comando. No se reenvían.`,
        `Un kick o un ban grave no se resuelve en público. Se pasa por asistencia o a Alto Comando. \`-ban\`, \`-massban\` y \`-masskick\` son solo **Gerente de Staff**.`
      ].join('\n')
    );

    const comandos = embed(
      'Comandos de sesión',
      [
        `El número de reacciones lo escribe el host. El bot no libera la sesión si hay menos de **6**. El ejemplo de siempre es +8.`,
        `Inicio, \`/comienzo-rp\`, \`/comienzo-meet\` y \`/reingreso\` tienen **30 minutos** de cooldown. Lo salta Equipo de Propietarios. A un staff se lo saca con \`/sacar-cooldown\`.`,
        '',
        `${d()} **Inicio** — texto, no es un slash.`,
        `\`Iniciando Roleplay. +8 reacciones requeridas\``,
        `\`Iniciando Carmeet. +8 reacciones requeridas\``,
        `${d()} **Acceso anticipado** — \`/fastpass_swfl\` con el link. Entran boosters, staff y Servicios Públicos.`,
        `${d()} **Liberar roleplay** — \`/comienzo-rp\` con link, límite (60 a 85 MPH), peacetime (Estricto, Normal o Desactivado) y servicios de emergencia (Activos o Inactivos).`,
        `${d()} **Liberar carmeet** — \`/comienzo-meet\` con link, temática, ubicación y spots.`,
        `${d()} **Host o co-host** — \`/host_swfl\` con el tipo y el usuario.`,
        `${d()} **Dejar el puesto** — \`/finalizar_host\` (Host, Co-Host o Supervisor).`,
        `${d()} **Supervisor** — \`/supervisar_swfl\`. Solo Alto Comando.`,
        `${d()} **Reingreso** — \`/reingreso\` con las reacciones y el link. El aviso espera esas reacciones.`,
        `${d()} **Link regenerado** — \`/regenerar\` con el link nuevo. A los tres minutos de liberar, el anterior deja de servir.`,
        `${d()} **Sacar a alguien de esa sesión** — \`/kick\` dentro de SWFL.`,
        `${d()} **Cierre** — \`Roleplay concluida.\` o \`Carmeet concluida.\` Si hace falta, la nota va en la misma línea.`
      ].join('\n')
    );

    const alto = embed(
      'Alto Comando',
      [
        `${d()} \`/strike\` — falta formal. Se elige la regulación y el motivo. Lo puede usar el staff.`,
        `${d()} No hay un comando de infracción aparte. La falta formal es \`/strike\`. El aviso leve es \`-warn\`.`,
        `${d()} \`/sesion-suspender aplicar\` — fuera de las sesiones por días (1 a 15; si no se pone, son 3). \`remover\` lo levanta. Solo Alto Comando.`,
        `${d()} \`/sesion-blacklist añadir\` — bloqueo permanente de sesiones. \`remover\` lo saca. Solo Alto Comando.`,
        `${d()} \`/supervisar_swfl\` y \`/forzar-cierre\` — solo Alto Comando. El cierre forzado no suma cuota.`,
        `${d()} \`/sacar-cooldown\` — Gerente de Staff, Alto Comando o Equipo de Propietarios.`,
        `${d()} \`/restringir\` — lo usa **Equipo de Propietarios**, no Alto Comando.`
      ].join('\n')
    );

    const vehiculos = embed(
      'Vehículos en sesión',
      [
        `No hay una unidad blanca obligatoria para el staff.`,
        '',
        `${d()} Host y co-host usan un vehículo civil que no esté baneado, ni restringido sin el permiso que pide la lista.`,
        `${d()} La lista que vale es la de vehículos baneados y restringidos del servidor. Un baneado sin esa autorización es strike.`,
        `${d()} Policía, bomberos y EMS usan la unidad del departamento solo con el turno abierto (\`/turno entrar\`). Sin turno, no se patrulla.`,
        `${d()} El límite y el peacetime del cartel tienen que ser los mismos que se cargaron en \`/comienzo-rp\`.`
      ].join('\n')
    );

    const formatosA = embed(
      'Formatos — acceso anticipado y liberación',
      [
        `Se mandan en el juego con \`bannersay green\`. En un roleplay, el miembro hace \`/checkpoint hacer\` en <#1587509366536413397> con su patente y no sale del spawn hasta que el host lo vea en \`/checkpoint lista\`. En un carmeet no hay checkpoint. El recorrido de vehículos baneados se hace antes del siguiente aviso.`,
        `En los corchetes se pone el dato real de esa sesión.`,
        '',
        `**Acceso anticipado** — después de \`/fastpass_swfl\`.`,
        linea('Bienvenidos, Acceso Anticipado. Estacionen y esperen las indicaciones del staff.'),
        `**Liberación.**`,
        linea('Estacionen. Estas son las reglas de la sesión de hoy. El límite es [60 / 65 / 70 / 75 / 80 / 85] MPH. Peacetime: [Estricto / Normal / Desactivado]. Servicios de emergencia: [Activos / Inactivos]. Lean la información de roleplay antes de jugar. Las normas se cumplen toda la sesión.'),
        linea('Antes de salir del spawn, hagan /checkpoint en Discord con la patente del auto. Tiene que corresponder a su tier y al tuneo. Sin eso, el host los hace volver.'),
        linea('Acceso Anticipado, boosters, staff fuera de servicio y Servicios Públicos ya pueden empezar.'),
        linea('Ya pueden salir del spawn con orden. Buena sesión.'),
        linea('Sigan lo que se anunció. Si no, se los puede sacar de la sesión. El vehículo se saca en el spawn.')
      ].join('\n')
    );

    const formatosB = embed(
      'Formatos — reingreso y cierre',
      [
        `El reingreso sale cada quince minutos, según las reacciones de \`/reingreso\`. No se pasa el link por privado.`,
        '',
        linea('Bienvenidos al reingreso. Hagan /checkpoint con la patente del vehículo y esperen al host. Sin matrícula no se pasa.'),
        linea('El host verifica en el spawn la patente, el tier y el tuneo. Si no corresponde, los hace volver.'),
        linea('Límite: [60 / 65 / 70 / 75 / 80 / 85] MPH. Peacetime: [Estricto / Normal / Desactivado]. Servicios de emergencia: [Activos / Inactivos].'),
        '',
        `**Cierre.** En Discord: \`Roleplay concluida.\` o \`Carmeet concluida.\` En el juego:`,
        linea('La sesión de Southwest Florida Comunidad 00Y4n terminó. Gracias por venir. Los esperamos en la próxima.'),
        `Si el texto no cierra la sesión, Alto Comando usa \`/forzar-cierre\`. Ese cierre no suma cuota.`
      ].join('\n')
    );

    return {
      embeds: [intro, canales, comandos, alto, vehiculos, formatosA, formatosB]
    };
  }
};
