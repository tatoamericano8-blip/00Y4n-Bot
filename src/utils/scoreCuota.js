import {
  obtenerMetasPorRango,
  sesionesSemana,
  calcularPuntosSemana,
  cumplioCuotaHoras,
  textoRequisito
} from './metasCuota.js';
import { E } from '../config/emojis.js';

/**
 * Score semanal = horas acreditadas. 1 punto = 1 hora.
 */
export function calcularScore(cuotas = {}) {
  return calcularPuntosSemana(cuotas);
}

/**
 * ¿Cumplió la cuota de su rol?
 * cumplio = null → exento (LOA, Propietarios o Staff Aprendiz).
 */
export function evaluarCumplimiento(staffData, rangoNombre = '', roleIds = []) {
  const enLoa = staffData?.estado === 'LOA' || staffData?.loa?.activo === true;
  const cuota = obtenerMetasPorRango(rangoNombre, roleIds);
  const puntos = calcularPuntosSemana(staffData?.cuotas || {});

  if (enLoa) {
    return {
      cumplio: null,
      enLoa: true,
      motivo: 'En LOA — exento de cuota',
      puntos,
      meta: 0,
      cuota
    };
  }

  if (cuota.exento) {
    return {
      cumplio: null,
      enLoa: false,
      motivo: 'Equipo de Propietarios — exento de cuota',
      puntos,
      meta: 0,
      cuota
    };
  }

  if (cuota.entrenamiento) {
    return {
      cumplio: null,
      enLoa: false,
      motivo: 'Staff Aprendiz — la cuota es terminar el entrenamiento',
      puntos,
      meta: 0,
      cuota
    };
  }

  const ok = cumplioCuotaHoras(staffData?.cuotas || {}, cuota);
  return {
    cumplio: ok,
    enLoa: false,
    motivo: ok ? 'Cuota del rango cumplida' : `Falta la cuota de ${cuota.nombre}: ${textoRequisito(cuota)}`,
    puntos,
    meta: cuota.host,
    cuota
  };
}

/** ID de semana ISO (UTC) */
export function idSemanaActual() {
  const d = new Date();
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export const semanaIdActual = idSemanaActual;

export function textoScore(score) {
  const s = Number(score) || 0;
  if (s >= 5) return `🔥 ${s}`;
  if (s >= 2) return `${E.tilde || '✅'} ${s}`;
  if (s >= 1) return `🟡 ${s}`;
  return `🔴 ${s}`;
}

export { sesionesSemana };
