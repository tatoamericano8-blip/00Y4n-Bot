import {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder
} from 'discord.js';
import { ES, EMOJI_DEF_SERVICIOS } from '../emojisServicios.js';

const COLOR_SP = 0x1a1a1a;

const BANNER_URL =
  'https://media.discordapp.net/attachments/1555969515890810970/1555969575982596228/Servicios_Publicos_Soporte_1.png?ex=6ac27517&is=6ac12397&hm=df0a92f1c19e2143b752602057adcca33917974d2b47dd6c1b0fd19e2f50e9b8&format=webp&quality=lossless';

function optEmoji(key) {
  const d = EMOJI_DEF_SERVICIOS[key];
  if (!d?.id) return undefined;
  return { id: d.id, name: d.name, animated: !!d.animated };
}

/**
 * Preset: Soporte / Tickets — División de Servicios Públicos | 00Y4n
 */
export default {
  id: 'servicios_publicos_soporte',
  label: 'SP · Soporte / Tickets',
  description: 'Panel de ayuda y tipos de ticket de Servicios Públicos',

  build() {
    const banner = new EmbedBuilder().setColor(COLOR_SP).setImage(BANNER_URL);

    const cuerpo = new EmbedBuilder()
      .setColor(COLOR_SP)
      .setTitle(`${ES.form} Servicios Públicos 00Y4n — Ayuda y Soporte`)
      .setDescription(
        `${ES.dot} **¡Bienvenido al directorio de soporte de Servicios Públicos 00Y4n!** ` +
          `En este canal podés solicitar asistencia, como una **Consulta general** o un **Reporte de departamento**. ` +
          `Si tenés algún problema dentro del servidor, no dudes en abrir un ticket abajo.\n\n` +
          `${ES.flecha} **Asistencia general:**\n` +
          `${ES.dot} Usá este ticket de soporte para hacer **preguntas** sobre Servicios Públicos. ` +
          `**No** sirve para reportar a alguien; para eso hay otro tipo de ticket.\n\n` +
          `${ES.flecha} **Reporte de departamento:**\n` +
          `${ES.dot} Usalo para reportar a un **miembro de departamento** que pueda estar incumpliendo las normas. ` +
          `Reuní pruebas si hace falta para que el liderazgo del departamento actúe según la gravedad.\n\n` +
          `${ES.flecha} **Fastpass de departamento:**\n` +
          `${ES.dot} Usalo para enviar un **fastpass** de departamento.\n\n` +
          `${ES.flecha} **Solicitud de rol:**\n` +
          `${ES.dot} Usalo **después** de completar el formulario de \`/solicitud-departamento\` y de haber sido aceptado para pedir el rol ` +
          `correspondiente en el servidor del departamento.\n\n` +
          `${ES.flecha} **Solicitud de entrenamiento policial:**\n` +
          `${ES.dot} Solo para miembros con rol de **Policía**. Academia básica del Departamento Policial ` +
          `(checklist, comandos y escenarios). Sin aprobación no se sanciona solo.\n\n` +
          `${ES.flecha} **Solicitud de entrenamiento de oficial:**\n` +
          `${ES.dot} Desde **Oficial I**. Persecución, escena, fuerza y trabajo con bomberos y EMS. ` +
          `Sin aprobación no se lidera una persecución ni una escena con varias unidades.\n\n` +
          `${ES.flecha} **Solicitud de entrenamiento de bomberos:**\n` +
          `${ES.dot} Solo para miembros con rol de **Bomberos**. Academia básica del SBRBS. ` +
          `Sin aprobación no se entra solo a una escena.\n\n` +
          `${ES.flecha} **Solicitud de entrenamiento EMS:**\n` +
          `${ES.dot} Solo para miembros con rol de **EMS**. Academia básica médica. ` +
          `Sin aprobación no se atiende solo ni se entra a una escena activa.\n\n` +
          `${ES.egpd} **Servicios Públicos 00Y4n** ${ES.lock}`
      );

    const menu = new StringSelectMenuBuilder()
      .setCustomId('embed_sp_soporte_menu')
      .setPlaceholder('Elegí un tipo de ticket...')
      .addOptions(
        {
          label: 'Asistencia general',
          description: 'Preguntas sobre Servicios Públicos',
          value: 'asistencia_general',
          emoji: optEmoji('faq') || optEmoji('info')
        },
        {
          label: 'Reporte de departamento',
          description: 'Reportar a un miembro de departamento',
          value: 'reporte_departamento',
          emoji: optEmoji('warn') || optEmoji('form')
        },
        {
          label: 'Fastpass de departamento',
          description: 'Enviar un fastpass de departamento',
          value: 'fastpass_departamento',
          emoji: optEmoji('singlekey') || optEmoji('star')
        },
        {
          label: 'Solicitud de rol',
          description: 'Tras /solicitud-departamento — pedir el rol',
          value: 'solicitud_rol',
          emoji: optEmoji('form') || optEmoji('check')
        },
        {
          label: 'Solicitud de Entrenamiento Policial',
          description: 'Academia básica DPS (solo rol Policía)',
          value: 'entrenamiento_policial',
          emoji: optEmoji('egpd') || optEmoji('form')
        },
        {
          label: 'Solicitud de Entrenamiento de Oficial',
          description: 'Persecución y escena. Desde Oficial I',
          value: 'entrenamiento_oficial',
          emoji: optEmoji('egpd') || optEmoji('form')
        },
        {
          label: 'Solicitud de Entrenamiento de Bomberos',
          description: 'Academia básica SBRBS (solo rol Bomberos)',
          value: 'entrenamiento_bomberos',
          emoji: optEmoji('alarm') || optEmoji('form')
        },
        {
          label: 'Solicitud de Entrenamiento EMS',
          description: 'Academia básica médica (solo rol EMS)',
          value: 'entrenamiento_ems',
          emoji: optEmoji('alarm') || optEmoji('form')
        }
      );

    return {
      embeds: [banner, cuerpo],
      components: [new ActionRowBuilder().addComponents(menu)]
    };
  }
};
