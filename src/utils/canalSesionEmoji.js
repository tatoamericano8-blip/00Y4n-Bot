/**
 * Marca visual en el nombre del canal mientras hay sesión (/inicio).
 * Un solo emoji unicode (Discord no admite custom en nombres de canal).
 */
export const EMOJI_CANAL_SESION = '🟢';

function yaTieneEmoji(nombre = '') {
  return String(nombre).startsWith(EMOJI_CANAL_SESION);
}

export function nombreSinEmojiSesion(nombre = '') {
  let n = String(nombre || '');
  if (n.startsWith(EMOJI_CANAL_SESION)) {
    n = n.slice(EMOJI_CANAL_SESION.length);
    // limpia separadores opcionales tras el emoji
    n = n.replace(/^[｜|·\-–—\s]+/, '');
  }
  return n;
}

/**
 * Prefija 🟢 al canal donde se inició la votación.
 */
export async function marcarCanalSesionActiva(channel) {
  if (!channel || typeof channel.setName !== 'function') return false;
  try {
    const actual = channel.name || '';
    if (yaTieneEmoji(actual)) return true;
    const base = nombreSinEmojiSesion(actual);
    const nuevo = `${EMOJI_CANAL_SESION}${base}`.slice(0, 100);
    if (nuevo === actual) return true;
    await channel.setName(nuevo, 'Sesión iniciada — marca de canal');
    return true;
  } catch (e) {
    console.warn('[canalSesionEmoji] No se pudo marcar canal:', e?.message || e);
    return false;
  }
}

/**
 * Quita el 🟢 del canal al cerrar / forzar cierre / auto-cierre.
 */
export async function desmarcarCanalSesionActiva(channel) {
  if (!channel || typeof channel.setName !== 'function') return false;
  try {
    const actual = channel.name || '';
    if (!yaTieneEmoji(actual)) return true;
    const nuevo = nombreSinEmojiSesion(actual).slice(0, 100) || actual;
    if (nuevo === actual) return true;
    await channel.setName(nuevo, 'Sesión cerrada — quitar marca de canal');
    return true;
  } catch (e) {
    console.warn('[canalSesionEmoji] No se pudo desmarcar canal:', e?.message || e);
    return false;
  }
}
