/**
 * Cuota semanal por rol.
 * 1 punto = 1 hora. 0.5 puntos = 30 minutos.
 * El crédito guardado sigue siendo 2 h = 1.0; acá se pasa a horas.
 *
 * Se aprueba con UNA de las dos vías del rango:
 *   host durante las horas pedidas
 *   o co-host durante las horas pedidas (+ supervisión, si el rango la pide)
 */

const HORAS_POR_CREDITO = 2;

/** De mayor a menor. Si el miembro tiene varios, gana el primero. */
export const CUOTAS_POR_ROL = [
  { id: '1528877296977711256', nombre: 'Equipo de Propietarios', exento: true },
  { id: '1452684893850177587', nombre: 'Gerente de Staff', host: 2, cohost: 3, supervision: 1 },
  { id: '1459387617484472644', nombre: 'Senior Administrador', host: 2, cohost: 3, supervision: 1 },
  { id: '1523815697329684610', nombre: 'Supervisor', host: 2, cohost: 4, supervision: 1 },
  { id: '1528873980797390918', nombre: 'Server Administrador', host: 2, cohost: 4, supervision: 1 },
  { id: '1528873412410216700', nombre: 'Coordinador de Staff', host: 3, cohost: 4, supervision: 1 },
  { id: '1586503556784201758', nombre: 'AC Aprendiz', host: 3, cohost: 4, supervision: 1 },
  { id: '1528870731629465752', nombre: 'Alto Comando', host: 3, cohost: 4, supervision: 1 },
  { id: '1528871575581884477', nombre: 'Líder de Staff', host: 4, cohost: 3.5, supervision: 0 },
  { id: '1523834523077447811', nombre: 'Senior Staff', host: 4, cohost: 3.5, supervision: 0 },
  { id: '1498822180920889436', nombre: 'Server Staff', host: 5, cohost: 4.5, supervision: 0 },
  { id: '1511139104912441434', nombre: 'Junior Staff', host: 5, cohost: 5.5, supervision: 0 },
  { id: '1525910197934100510', nombre: 'Staff Aprendiz', entrenamiento: true }
];

const DEFAULT_CUOTA = { nombre: 'Staff', host: 5, cohost: 5.5, supervision: 0 };

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function redondear(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function textoHoras(n) {
  const v = redondear(n);
  if (!Number.isFinite(v) || v <= 0) return '0 h';
  const h = Math.floor(v + 1e-9);
  const min = Math.round((v - h) * 60);
  if (h && min) return `${h} h ${min} min`;
  if (!h && min) return `${min} min`;
  return `${h} h`;
}

export function textoRequisito(cuota) {
  if (!cuota || cuota.exento) return 'Exento de cuota';
  if (cuota.entrenamiento) return 'Terminar el entrenamiento dentro del plazo';
  const host = textoHoras(cuota.host);
  const cohost = textoHoras(cuota.cohost);
  if (cuota.supervision > 0) {
    return `${host} de host, o ${cohost} de co-host + ${textoHoras(cuota.supervision)} de supervisión`;
  }
  return `${host} de host, o ${cohost} de co-host`;
}

/**
 * @param {string} [rangoNombre]
 * @param {string[]|Iterable<string>} [roleIds]
 */
export function obtenerMetasPorRango(rangoNombre, roleIds = []) {
  const ids = new Set([...(roleIds || [])].map(String));
  for (const cuota of CUOTAS_POR_ROL) {
    if (ids.has(cuota.id)) return cuota;
  }
  const nombre = normalizar(rangoNombre);
  if (nombre) {
    for (const cuota of CUOTAS_POR_ROL) {
      if (nombre.includes(normalizar(cuota.nombre))) return cuota;
    }
  }
  return { ...DEFAULT_CUOTA, nombre: String(rangoNombre || '').trim() || DEFAULT_CUOTA.nombre };
}

/** Horas reales de la semana a partir del crédito (2 h = 1.0). */
export function horasActividad(cuotas = {}) {
  return {
    host: redondear((Number(cuotas.sesionesOrganizadas) || 0) * HORAS_POR_CREDITO),
    cohost: redondear((Number(cuotas.sesionesCohost) || 0) * HORAS_POR_CREDITO),
    supervision: redondear((Number(cuotas.sesionesSupervisadas) || 0) * HORAS_POR_CREDITO),
    ajuste: redondear(Number(cuotas.puntosAjuste) || 0)
  };
}

export function sesionesSemana(cuotas = {}) {
  return redondear(
    (Number(cuotas.sesionesOrganizadas) || 0) +
      (Number(cuotas.sesionesCohost) || 0) +
      (Number(cuotas.sesionesSupervisadas) || 0)
  );
}

/** Puntos = horas de host + co-host + supervisión + ajuste manual. 1 punto = 1 hora. */
export function calcularPuntosSemana(cuotas = {}) {
  const h = horasActividad(cuotas);
  return redondear(h.host + h.cohost + h.supervision + h.ajuste);
}

export function desglosePuntos(cuotas = {}) {
  const h = horasActividad(cuotas);
  const tkt = Number(cuotas.ticketsCerrados) || 0;
  return {
    host: h.host,
    cohost: h.cohost,
    sup: h.supervision,
    tkt,
    ajuste: h.ajuste,
    ptsHost: h.host,
    ptsCohost: h.cohost,
    ptsSup: h.supervision,
    ptsTkt: 0,
    ptsAjuste: h.ajuste,
    total: calcularPuntosSemana(cuotas)
  };
}

/**
 * 0 a 1+. 1 = ya cumplió alguna de las dos vías.
 */
export function progresoCuota(cuotas = {}, cuota = DEFAULT_CUOTA) {
  if (!cuota || cuota.exento || cuota.entrenamiento) return 1;
  const h = horasActividad(cuotas);
  const host = cuota.host > 0 ? (h.host + h.ajuste) / cuota.host : 1;
  const cohost = cuota.cohost > 0 ? (h.cohost + h.ajuste) / cuota.cohost : 1;
  const sup = cuota.supervision > 0 ? h.supervision / cuota.supervision : 1;
  return redondear(Math.max(host, Math.min(cohost, sup)));
}

export function cumplioCuotaHoras(cuotas = {}, cuota = DEFAULT_CUOTA) {
  if (!cuota || cuota.exento || cuota.entrenamiento) return true;
  const h = horasActividad(cuotas);
  const hostOk = h.host + h.ajuste + 1e-9 >= cuota.host;
  const cohostOk =
    h.cohost + h.ajuste + 1e-9 >= cuota.cohost &&
    h.supervision + 1e-9 >= (cuota.supervision || 0);
  return hostOk || cohostOk;
}
