import {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder
} from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

const FOOTER = 'Departamentos Internos · Southwest Florida 00Y4n';
const dot = E.dot || '•';

export default {
  id: 'departamentos_staff',
  label: 'Departamentos Internos de Staff',
  description: 'Presentación y responsabilidades de Administración, Asuntos Internos y Gestión de Personal',

  build() {
    const intro = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.staff || E.corona || ''} Departamentos Internos · 00Y4n`)
      .setDescription([
        'Los **Departamentos Internos de 00Y4n** organizan y supervisan áreas específicas del funcionamiento de la comunidad.',
        '',
        'Cada departamento tiene responsabilidades delimitadas y trabaja en coordinación con Equipo de Propietarios y Alto Comando.',
        '',
        `${dot} Elegí una sección en el menú para conocer sus funciones y alcance.`,
        '',
        '-# La pertenencia a un departamento es por selección y autorización de la dirección. Este sistema no reemplaza la jerarquía general del servidor.'
      ].join('\n'))
      .setFooter({ text: FOOTER });

    const menu = new StringSelectMenuBuilder()
      .setCustomId('embed_departamentos_staff_menu')
      .setPlaceholder('Departamentos internos · Elegí una sección')
      .setMinValues(1)
      .setMaxValues(1)
      .addOptions(
        {
          label: 'Administración',
          value: 'administracion',
          description: 'Organización, desarrollo y operaciones',
          emoji: '🏛️'
        },
        {
          label: 'Asuntos Internos',
          value: 'asuntos_internos',
          description: 'Conducta, investigaciones y responsabilidad',
          emoji: '⚖️'
        },
        {
          label: 'Gestión de Personal',
          value: 'gestion_personal',
          description: 'Actividad, cuotas, ascensos y formación',
          emoji: '📁'
        }
      );

    return {
      embeds: [intro],
      components: [new ActionRowBuilder().addComponents(menu)]
    };
  }
};

export function buildDepartamentosStaffEmbeds(value) {
  const map = {
    administracion: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle('🏛️ Departamento de Administración')
        .setDescription([
          'El **Departamento de Administración** es responsable de la organización, el desarrollo y el funcionamiento general de **Southwest Florida 00Y4n** y sus espacios asociados.',
          '',
          `${dot} Su objetivo principal es mantener una estructura clara, asegurar que los servidores y sistemas funcionen correctamente e identificar oportunidades de mejora.`,
          '',
          '**Responsabilidades principales**',
          `${dot} Coordinar revamps, reorganizaciones y proyectos generales de la comunidad.`,
          `${dot} Mantener y actualizar documentación, recursos administrativos y procedimientos internos.`,
          `${dot} Revisar la estructura de canales, roles, permisos y sistemas del servidor.`,
          `${dot} Detectar problemas operativos y proponer mejoras para el bot y las herramientas de 00Y4n.`,
          `${dot} Coordinar iniciativas entre áreas y atender asuntos que puedan afectar la estabilidad de la comunidad.`,
          `${dot} Supervisar que las áreas y subdepartamentos cumplan sus funciones de manera ordenada y consistente.`,
          '',
          '**Alcance:** Administración coordina y propone cambios organizativos. Los cambios de alto impacto, permisos sensibles y decisiones de dirección requieren autorización de Equipo de Propietarios.'
        ].join('\n'))
        .setFooter({ text: FOOTER })
    ],
    asuntos_internos: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle('⚖️ Departamento de Asuntos Internos')
        .setDescription([
          'El **Departamento de Asuntos Internos** supervisa la conducta, la responsabilidad y el cumplimiento de las normas por parte del equipo de Staff de 00Y4n.',
          '',
          `${dot} Su propósito es asegurar que el personal cumpla sus funciones de manera justa, responsable y profesional, sin favoritismos ni abuso de autoridad.`,
          '',
          '**Responsabilidades principales**',
          `${dot} Revisar reportes y denuncias relacionadas con la conducta del Staff.`,
          `${dot} Investigar posibles faltas, abuso de autoridad, filtraciones o incumplimientos de procedimientos.`,
          `${dot} Recopilar y evaluar pruebas, testimonios y registros pertinentes antes de emitir una recomendación.`,
          `${dot} Analizar conflictos internos y posibles inconsistencias en la aplicación de las normas.`,
          `${dot} Supervisar el desempeño y el cumplimiento de las directrices establecidas.`,
          `${dot} Recomendar advertencias, formación adicional, cambios de rango o medidas disciplinarias cuando corresponda.`,
          '',
          '**Alcance:** Asuntos Internos debe actuar con imparcialidad y confidencialidad. No debe adelantar conclusiones ni aplicar medidas fuera de las facultades que le haya otorgado la dirección. Las decisiones disciplinarias de mayor gravedad quedan sujetas a Alto Comando y/o Equipo de Propietarios.'
        ].join('\n'))
        .setFooter({ text: FOOTER })
    ],
    gestion_personal: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle('📁 Departamento de Gestión de Personal')
        .setDescription([
          'El **Departamento de Gestión de Personal** es un área dependiente de Administración, encargada del seguimiento y la organización del equipo de Staff.',
          '',
          `${dot} Su función es mantener un equipo activo, preparado y correctamente informado, y asegurar que los procesos internos se apliquen de forma consistente.`,
          '',
          '**Responsabilidades principales**',
          `${dot} Supervisar la actividad del Staff y el cumplimiento de las cuotas correspondientes.`,
          `${dot} Gestionar avisos de inactividad, solicitudes de ausencia (LOA) y sus vencimientos.`,
          `${dot} Revisar solicitudes de ascenso, apelaciones y evaluaciones de desempeño.`,
          `${dot} Coordinar procesos de ingreso, formación y seguimiento de Staff Aprendiz y Junior Staff.`,
          `${dot} Detectar necesidades de capacitación y proponer instancias de entrenamiento.`,
          `${dot} Mantener actualizados los registros internos relacionados con el personal.`,
          '',
          '**Alcance:** Gestión de Personal puede revisar, organizar y elevar recomendaciones. Las promociones, remociones y excepciones de cuota deben respetar los permisos y aprobaciones establecidos por la dirección de 00Y4n.'
        ].join('\n'))
        .setFooter({ text: FOOTER })
    ]
  };

  return map[value] || [];
}
