/**
 * ============================================================
 *  COLORES CENTRALIZADOS DEL BOT 00Y4n (servidor principal RP)
 * ============================================================
 *
 *  CAMBIAR EL COLOR DE MARCA:
 *    1. Editá SOLO PRIMARIO abajo.
 *    2. Redeploy / reiniciá el bot.
 *
 *  Qué sigue a PRIMARIO:
 *    • Embeds de marca del server principal
 *    • Éxito / confirmación / dinero OK
 *    • Info, sesiones, economía UI, moderación “normal”
 *
 *  Qué es crítico (rojo único, no muy fuerte):
 *    • Error, strike, denegado, peligro → ROJO_CRITICO
 *
 *  Avisos (amarillo, aparte):
 *    • LOA / pendiente / advertencia
 *
 *  Servicios Públicos:
 *    • NO usan PRIMARIO. Sus embeds van con COLOR_SP (#1a1a1a)
 *      en presets/menus SP. El parche no los toca.
 * ============================================================
 */

/** ★ Color principal de marca 00Y4n (RP) — CAMBIÁ SOLO ESTA LÍNEA ★ */
export const PRIMARIO = '#F25C5C';

/**
 * Degradado de las imágenes de /bolsa mercado, /bolsa noticias, /lote y /metricas.
 * Cambiá solo este hex. El fundido hacia blanco se calcula solo.
 * No cambia textos, cards ni los verdes/rojos de subida y bajada.
 */
export const BOLSA_DEGRADE = '#F25C5C';

/** Aclara un hex hacia blanco. t = 0 es el color, t = 1 es blanco. */
export function aclararHex(hex, haciaBlanco) {
  const raw = String(hex || '').replace('#', '').trim();
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n) || full.length !== 6) return BOLSA_DEGRADE;
  const t = Math.min(1, Math.max(0, Number(haciaBlanco) || 0));
  const ch = (c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0');
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** Rojo crítico unificado (suave, no agresivo) */
export const ROJO_CRITICO = '#ed4245';

/** Semánticos */
export const CRITICO = {
  /** Éxito / confirmación / dinero OK → marca */
  exito: PRIMARIO,
  /** Error / strike / denegado → un solo rojo */
  error: ROJO_CRITICO,
  /** Aviso / LOA / pendiente */
  advertencia: '#faa61a',
  strike: ROJO_CRITICO,
  loa: '#fee75c',
  bomberos: ROJO_CRITICO,
  ems: PRIMARIO,
};

/** Alias legibles para embeds */
export const COLORES = {
  primario: PRIMARIO,
  secundario: PRIMARIO,

  exito: CRITICO.exito,
  error: CRITICO.error,
  advertencia: CRITICO.advertencia,
  info: PRIMARIO,

  moderacion: PRIMARIO,
  strike: CRITICO.strike,
  loa: CRITICO.loa,

  economia: PRIMARIO,
  dinero: CRITICO.exito,

  sesion: PRIMARIO,

  policia: PRIMARIO,
  bomberos: CRITICO.bomberos,
  ems: CRITICO.ems,

  /** Solo referencia: SP no debe usar PRIMARIO */
  serviciosPublicos: '#1a1a1a',
};

/**
 * @param {string} [clave='primario']
 */
export function colorEmbed(clave = 'primario') {
  if (typeof clave === 'string' && clave.startsWith('#')) return clave;
  return COLORES[clave] || COLORES.primario;
}

export default COLORES;
