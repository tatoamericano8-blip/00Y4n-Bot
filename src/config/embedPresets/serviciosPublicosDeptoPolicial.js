import { EmbedBuilder } from 'discord.js';

/** Color barra embed — tema oscuro Servicios Públicos */
const COLOR_SP = 0x1a1a1a;

const BANNER_POLICIA =
  'https://media.discordapp.net/attachments/1555969515890810970/1558306417335599104/Departamento_Policial_de_Sarasota.png?ex=6acaf571&is=6ac9a3f1&hm=ea3677567ef3bfeaec27b164ffe48f81aae353f098f1d13ddeed0d5a323828a5&format=webp&quality=lossless';

/**
 * Anuncios de reclutamiento de los tres departamentos de Servicios Públicos.
 * Se publican juntos desde el preset existente para conservar un único acceso.
 */
export default {
  id: 'sp_depto_policial',
  label: 'SP · Departamentos (Policía, Bomberos y EMS)',
  description: 'Anuncios de reclutamiento de Policía, Bomberos SBRBS y EMS',

  build() {
    const policia = new EmbedBuilder()
      .setColor(COLOR_SP)
      .setTitle('Únete al Departamento de Policía de Sarasota')
      .setDescription(
        [
          '• ¿Querés llevar tu experiencia de roleplay al siguiente nivel? El **Departamento de Policía de Sarasota** está comprometido a ofrecer sesiones de aplicación de la ley de alta calidad y realistas dentro de la comunidad de **Servicios Públicos 00Y4n**.',
          '',
          '• Nuestro departamento se apoya en un equipo de liderazgo sólido que fomenta un entorno profesional y de apoyo. Tanto si sos nuevo en el roleplay como si sos un supervisor experimentado, acá vas a encontrar un lugar donde la guía, el trabajo en equipo y el crecimiento son prioritarios.',
          '',
          '**El DPS ofrece:**',
          '• Sesiones de patrulla realistas e inmersivas',
          '• Liderazgo dedicado y cercano',
          '• Una comunidad dispuesta a ayudar',
          '• Academia de entrenamiento gratuita, disponible en cualquier momento con instructores activos',
          '',
          '📣 **Reclutando ahora:**',
          '• Buscamos reclutas nuevos con ganas de aprender y supervisores experimentados listos para liderar.',
          '',
          'Si estás listo para formar parte de un departamento que valora el realismo, el profesionalismo y la comunidad, el **Departamento de Policía de Sarasota** es el lugar para vos.',
          '',
          'Completá el formulario oficial con el comando **`/solicitud-departamento`**.'
        ].join('\\n')
      )
      .setImage(BANNER_POLICIA)
      .setFooter({ text: 'Servicios Públicos 00Y4n · Departamento de Policía de Sarasota' });

    const bomberos = new EmbedBuilder()
      .setColor(COLOR_SP)
      .setTitle('Únete al Servicio de Bomberos y Rescate de Bonita Springs')
      .setDescription(
        [
          '• ¿Te interesa formar parte de un equipo dedicado a la respuesta ante emergencias y al servicio de la comunidad? El **Servicio de Bomberos y Rescate de Bonita Springs (SBRBS)** busca miembros comprometidos con un roleplay organizado, responsable y realista.',
          '',
          '• El departamento promueve el trabajo en equipo, la disciplina, la capacitación y el desarrollo dentro de su estructura de mando. No necesitás tener experiencia previa: podés incorporarte como cadete y aprender junto a personal capacitado.',
          '',
          '**El SBRBS ofrece:**',
          '• Operativos y respuestas a emergencias dentro del roleplay',
          '• Entrenamiento y acompañamiento para nuevos integrantes',
          '• Trabajo coordinado entre unidades y rangos',
          '• Oportunidades de crecimiento dentro del departamento',
          '',
          '📣 **Reclutando ahora:**',
          '• Buscamos cadetes, bomberos y miembros con capacidad de asumir responsabilidades de liderazgo.',
          '',
          'Si querés contribuir al equipo y representar al SBRBS con profesionalismo, esta es tu oportunidad.',
          '',
          'Completá el formulario oficial con el comando **`/solicitud-departamento`**.'
        ].join('\\n')
      )
      .setFooter({ text: 'Servicios Públicos 00Y4n · SBRBS' });

    const ems = new EmbedBuilder()
      .setColor(COLOR_SP)
      .setTitle('Únete a los Servicios de Emergencias Médicas')
      .setDescription(
        [
          '• ¿Te gustaría participar en un departamento enfocado en la atención y asistencia durante emergencias? **EMS** busca integrantes responsables, atentos y dispuestos a trabajar en equipo para ofrecer un roleplay médico ordenado y realista.',
          '',
          '• El departamento brinda orientación y capacitación para que cada integrante pueda desarrollarse progresivamente, respetando los procedimientos internos y la cadena de mando.',
          '',
          '**EMS ofrece:**',
          '• Atención y asistencia médica dentro del roleplay',
          '• Entrenamiento y acompañamiento para nuevos integrantes',
          '• Coordinación con Bomberos y Policía durante incidentes',
          '• Oportunidades de crecimiento y especialización dentro del departamento',
          '',
          '📣 **Reclutando ahora:**',
          '• Buscamos nuevos cadetes, técnicos en emergencias médicas y personal con experiencia para fortalecer el equipo.',
          '',
          'Si te interesa colaborar, aprender y formar parte de un equipo comprometido con la comunidad, EMS es tu lugar.',
          '',
          'Completá el formulario oficial con el comando **`/solicitud-departamento`**.'
        ].join('\\n')
      )
      .setFooter({ text: 'Servicios Públicos 00Y4n · Emergency Medical Services' });

    return {
      embeds: [policia, bomberos, ems],
      components: []
    };
  }
};
