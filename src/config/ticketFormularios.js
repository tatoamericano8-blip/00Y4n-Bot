/**
 * Formularios de apertura de ticket (modal Discord).
 * Máx. 5 campos por tipo. Labels ≤ 45 caracteres.
 */
export const FORMULARIOS_TICKET = {
  soporte_general: {
    label: 'Soporte general',
    reason: 'Soporte general — dudas, reglas, sesiones, economía, perks',
    tituloModal: 'Soporte general',
    campos: [
      {
        id: 'pregunta',
        label: 'Pregunta / consulta',
        style: 'paragraph',
        required: true,
        placeholder: '¿Qué necesitás o qué duda tenés?',
        maxLength: 1024,
        minLength: 10
      },
      {
        id: 'extra',
        label: 'Información extra',
        style: 'paragraph',
        required: true,
        placeholder: 'Canal, sesión, contexto u otra info útil',
        maxLength: 1024,
        minLength: 5
      }
    ]
  },

  reportar_miembro: {
    label: 'Reportar miembro',
    reason: 'Reportar miembro (ciudadano)',
    tituloModal: 'Reportar miembro',
    campos: [
      {
        id: 'usuario',
        label: 'Usuario reportado (mención o ID)',
        style: 'short',
        required: true,
        placeholder: '@usuario o ID de Discord',
        maxLength: 100
      },
      {
        id: 'reglas',
        label: 'Regla(s) infringida(s)',
        style: 'short',
        required: true,
        placeholder: 'Ej: RDM, Fail RP, toxicidad…',
        maxLength: 200
      },
      {
        id: 'contexto',
        label: 'Qué hizo / contexto',
        style: 'paragraph',
        required: true,
        placeholder: 'Contá qué pasó con el mayor detalle posible',
        maxLength: 1024,
        minLength: 15
      },
      {
        id: 'pruebas',
        label: 'Pruebas (links o descripción)',
        style: 'paragraph',
        required: false,
        placeholder: 'Links de clips/capturas o dónde las vas a subir',
        maxLength: 1024
      },
      {
        id: 'canal',
        label: 'Canal, sesión u hora aprox.',
        style: 'short',
        required: false,
        placeholder: 'Ej: #chat-rp · sesión de ayer 21:00',
        maxLength: 150
      }
    ]
  },

  reportar_staff: {
    label: 'Reportar staff o host',
    reason: 'Reportar staff o host',
    tituloModal: 'Reportar staff / host',
    campos: [
      {
        id: 'staff',
        label: 'Staff/host reportado (mención o ID)',
        style: 'short',
        required: true,
        placeholder: '@staff o ID',
        maxLength: 100
      },
      {
        id: 'que',
        label: 'Qué hizo mal',
        style: 'paragraph',
        required: true,
        placeholder: 'Abuso, incumplimiento, mala praxis…',
        maxLength: 1024,
        minLength: 15
      },
      {
        id: 'contexto',
        label: 'Fecha y contexto',
        style: 'paragraph',
        required: true,
        placeholder: 'Cuándo y en qué situación ocurrió',
        maxLength: 1024
      },
      {
        id: 'pruebas',
        label: 'Pruebas (links o descripción)',
        style: 'paragraph',
        required: false,
        placeholder: 'Capturas, clips o cómo las vas a aportar',
        maxLength: 1024
      },
      {
        id: 'donde',
        label: '¿Discord o en sesión?',
        style: 'short',
        required: false,
        placeholder: 'Discord / Sesión / Ambos',
        maxLength: 50
      }
    ]
  },

  app_fotografo: {
    label: 'Aplicación fotógrafo',
    reason: 'Aplicación — Fotógrafo',
    tituloModal: 'Aplicación fotógrafo',
    campos: [
      {
        id: 'experiencia',
        label: 'Experiencia en fotografía',
        style: 'paragraph',
        required: true,
        placeholder: 'Años, estilo, equipos, servidores previos…',
        maxLength: 1024,
        minLength: 15
      },
      {
        id: 'ejemplos',
        label: 'Ejemplos de trabajo (links)',
        style: 'paragraph',
        required: true,
        placeholder: 'Portfolio, Drive, Imgur, etc.',
        maxLength: 1024
      },
      {
        id: 'disponibilidad',
        label: 'Disponibilidad aproximada',
        style: 'short',
        required: true,
        placeholder: 'Ej: tardes y fines de semana',
        maxLength: 150
      },
      {
        id: 'porque',
        label: '¿Por qué querés unirte a media?',
        style: 'paragraph',
        required: true,
        placeholder: 'Motivación para el equipo de media',
        maxLength: 1024
      }
    ]
  },

  app_videografo: {
    label: 'Aplicación videógrafo',
    reason: 'Aplicación — Videógrafo',
    tituloModal: 'Aplicación videógrafo',
    campos: [
      {
        id: 'experiencia',
        label: 'Experiencia en videografía',
        style: 'paragraph',
        required: true,
        placeholder: 'Edición, grabación, software, proyectos…',
        maxLength: 1024,
        minLength: 15
      },
      {
        id: 'ejemplos',
        label: 'Ejemplos de trabajo (links)',
        style: 'paragraph',
        required: true,
        placeholder: 'YouTube, Drive, portfolio…',
        maxLength: 1024
      },
      {
        id: 'disponibilidad',
        label: 'Disponibilidad aproximada',
        style: 'short',
        required: true,
        placeholder: 'Ej: noches entre semana',
        maxLength: 150
      },
      {
        id: 'porque',
        label: '¿Por qué querés unirte a media?',
        style: 'paragraph',
        required: true,
        placeholder: 'Motivación para el equipo de media',
        maxLength: 1024
      }
    ]
  },

  staff_fastpass: {
    label: 'Staff FastPass',
    reason: 'Staff FastPass — postulación prioritaria',
    tituloModal: 'Staff FastPass',
    campos: [
      {
        id: 'server',
        label: 'Server y cantidad de miembros',
        style: 'short',
        required: true,
        placeholder: 'Nombre del server + miembros (ej. 1.2k)',
        maxLength: 150
      },
      {
        id: 'prueba',
        label: 'Prueba (rol, captura, link)',
        style: 'paragraph',
        required: true,
        placeholder: 'Link o descripción de la prueba del server 1k+',
        maxLength: 1024
      },
      {
        id: 'experiencia',
        label: 'Experiencia como staff',
        style: 'paragraph',
        required: true,
        placeholder: 'Roles, tiempo, responsabilidades…',
        maxLength: 1024,
        minLength: 15
      },
      {
        id: 'porque',
        label: '¿Por qué FastPass en 00Y4n?',
        style: 'paragraph',
        required: true,
        placeholder: 'Por qué querés staff prioritario acá',
        maxLength: 1024
      }
    ]
  }
};
