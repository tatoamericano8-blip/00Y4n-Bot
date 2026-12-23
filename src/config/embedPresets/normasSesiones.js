import { EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

/**
 * Preset unificado y compacto:
 * - Roleplay Normas (sesiones)
 * - Normas de conducción P1 + P2
 * Todas las reglas siguen vigentes; texto condensado para legibilidad.
 */
const BANNER =
  'https://media.discordapp.net/attachments/1505017301089652898/1582513744037154877/Roleplay_Regulaciones_Navidad_1.png?ex=6b230646&is=6b21b4c6&hm=a03176716b7542cf3153850317e14f23d9f71feaa52e7de19f77635cc304aa8d&format=webp&quality=lossless';

export default {
  id: 'normas_sesiones',
  label: 'Normas de Sesiones (completo)',
  description: 'Reglas de sesión + conducción (unificado y compacto)',

  build() {
    const c = PRIMARIO;
    const d = E.dot || '•';
    const f = E.flecha || '›';

    const banner = new EmbedBuilder().setColor(c).setImage(BANNER);

    const intro = new EmbedBuilder()
      .setColor(c)
      .setTitle(`${E.manual || ''} 00Y4n · Normas de sesiones`)
      .setDescription(
        [
          'Reglamento **unificado** de roleplay y conducción en sesión.',
          'Objetivo: tránsito **realista, ordenado y jugable**.',
          '',
          `${d} Si el **host** publica un límite distinto al inicio, **ese número manda**.`,
          `${d} Host, co-host y staff tienen la **última palabra** en sesión.`,
          `${d} Seguir en la sesión implica aceptar la versión vigente de estas normas.`
        ].join('\n')
      );

    const sesion = new EmbedBuilder()
      .setColor(c)
      .setTitle(`${E.lista || E.carpeta || ''} Normas de la sesión`)
      .setDescription(
        [
          `${d} **1.** Respetá host/staff y el resto de jugadores. Sin toxicidad, acoso ni discriminaciones.`,
          `${d} **2.** No FRP: nada de acciones absurdas o que rompan el rol a propósito.`,
          `${d} **3.** No RDM / VDM: no matar ni atropellar sin motivo de rol válido.`,
          `${d} **4.** No metagaming ni powergaming.`,
          `${d} **5.** No filtrar links de sesión (leakers/intrusos → reportar al staff).`,
          `${d} **6.** Vehículos restringidos / baneados: solo con permiso, boost o autorización del host.`,
          `${d} **7.** Motos, karts, limusinas e hyper: según permisos de tienda / host. Sin autorización = sanción.`,
          `${d} **8.** No interrumpir operativos ni escenas policiales/EMS sin motivo IC.`,
          `${d} **9.** Voice y chat: sin spam, sin gritos constantes, sin romper inmersión.`,
          `${d} **10.** Si te expulsan **con** sanción, no reingreses hasta que staff lo autorice.`,
          `${d} **11.** No suplantar staff ni fuerzas de seguridad. Postulación: \`/solicitud-departamento\`.`,
          `${d} **12.** Licencias: activa / revocada / restablecida / suspendida. Multas: \`/multar\` · pago: \`/pagar-multa\`.`,
          `${d} **13.** 5 multas relevantes pueden llevar a revocación de licencia.`,
          `${d} **14.** Conducción imprudente reiterada (choques, semáforos, antirol) se sanciona, sobre todo en PT estricto/normal.`,
          `${d} **15.** Peacetime lo define el host. Velocidades orientativas abajo.`,
          `${d} **16.** Dudas o reportes: ticket / staff en Discord.`
        ].join('\n')
      );

    const conduccion = new EmbedBuilder()
      .setColor(c)
      .setTitle(`${E.auto || ''} Conducción · Términos, peacetime y velocidades`)
      .setDescription(
        [
          `**FRP:** acción poco realista o que ignore el rol. **Velocidad FRP:** límite del server en **MPH**.`,
          `**Intruso/leaker:** quien no debería estar en la sesión → avisá al staff.`,
          `**Prio:** prioridad policial/EMS. En prio respetá la escena; no te cuelgues sin rol.`,
          '',
          `**Peacetime (PT)** — lo define host/staff:`,
          `• **Estricto** → tope orientativo **75 MPH** · máximo control`,
          `• **Normal** → **85 MPH** · tránsito ordenado`,
          `• **Sin PT** → **120 MPH** · más acción`,
          `En prioridad: tope orientativo **145 MPH** salvo indicación del host. En PT: **1 prio a la vez** · cooldown **~5 min**.`,
          '',
          `**Logística del vehículo**`,
          `• Mantené control del auto; no uses bugs de física a propósito.`,
          `• Luces/señales cuando corresponda; no bloquees vías sin rol.`,
          `• Estacioná con sentido (no en medio de la calle sin motivo).`,
          `• Trailers/barcos: hace falta el **permiso** correspondiente; sin él puede haber multa.`
        ].join('\n')
      );

    const carretera = new EmbedBuilder()
      .setColor(c)
      .setTitle(`${E.flecha || ''} Carretera, intersecciones y clima`)
      .setDescription(
        [
          `**Carriles y adelantamientos**`,
          `• Circulá por tu carril; no zigzaguees ni cortes sin necesidad.`,
          `• Al cambiar de carril, respetá distancia (desync del juego ~0,5–1,5 s).`,
          `• No adelantes por banquina ni por contramano.`,
          '',
          `**Intersecciones y semáforos**`,
          `• Rojo = detenete. No te comas el semáforo “porque no había nadie”.`,
          `• En cruces sin semáforo: cede el paso con lógica (quien ya está cruzando / derecha según escena).`,
          `• Peatones y emergencias: priorizá cuando el rol lo pida.`,
          '',
          `**Clima y condiciones**`,
          `• Lluvia, niebla o de noche: bajá la velocidad y aumentá distancia.`,
          `• Nieve / hielo: priorizá control; si el host pide neumáticos Snow u otra regla, se cumple.`,
          '',
          `**Accidentes**`,
          `• Si chocás: no escapes del rol. Intercambiá datos / seguro si la escena lo pide.`,
          `• Daño a propiedad pública: reportalo en rol (municipio / policía según escena).`,
          `• No uses el choque para RDM ni para arruinar operativos.`
        ].join('\n')
      );

    const frp = new EmbedBuilder()
      .setColor(c)
      .setTitle(`${E.warn || E.cruz || ''} Imprudencia, FRP y sanciones`)
      .setDescription(
        [
          `**Se considera imprudencia / FRP de manejo (ejemplos):**`,
          `• Ignorar semáforos o PT de forma reiterada`,
          `• Carreras no autorizadas en PT estricto/normal`,
          `• Atropellos sin rol, “trolleos” con el auto, spawnear encima de gente`,
          `• Usar vehículos restringidos sin permiso`,
          `• Romper escenas policiales/EMS con el auto`,
          '',
          `**Sanciones posibles:** warn · kick de sesión · suspensión de eventos · multas IC · sanciones mayores según el caso.`,
          '',
          `${d} El host puede **restringir cualquier vehículo** en su sesión si genera FRP o rompe el ambiente.`,
          `${d} Staff puede actuar aunque no haya “código exacto”: el criterio es realismo y orden de la sesión.`,
          '',
          `*Normas vigentes · Southwest Florida Comunidad 00Y4n*`
        ].join('\n')
      )
      .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });

    return { embeds: [banner, intro, sesion, conduccion, carretera, frp] };
  }
};
