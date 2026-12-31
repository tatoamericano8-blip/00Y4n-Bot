/**
 * Cliente ligero de Bloxlink API (v4).
 * Usa BLOXLINK_API_KEY del entorno (Render).
 */
import { logger } from './logger.js';

const API_BASE = 'https://api.blox.link/v4/public';
// Key de servidor con la que /perfil consultaba antes. La de Render está devolviendo 500.
const KEY_SERVIDOR = 'e47f3929-9be2-4179-82b1-e53b4a9a6538';

function claves() {
  const env = process.env.BLOXLINK_API_KEY || process.env.BLOXLINK_KEY || '';
  const lista = [KEY_SERVIDOR];
  if (env && env !== KEY_SERVIDOR) lista.push(env);
  return lista;
}

async function consultar(apiKey, guildId, discordUserId) {
  const url = `${API_BASE}/guilds/${guildId}/discord-to-roblox/${discordUserId}`;
  let ultimo = { ok: false, reason: 'api_error', detail: 'Internal Server Error' };

  for (let intento = 0; intento < 3; intento++) {
    const res = await fetch(url, { headers: { Authorization: apiKey } });
    if (res.status === 404) return { ok: false, reason: 'not_linked', status: 404 };
    if (res.status === 429) return { ok: false, reason: 'rate_limited', status: 429 };

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let detail = '';
      try {
        detail = JSON.parse(text)?.error || '';
      } catch {
        detail = text.slice(0, 180);
      }
      logger.warn(`[bloxlink] HTTP ${res.status} para ${discordUserId}: ${String(detail).slice(0, 200)}`);
      if (/guild id does not match/i.test(detail)) {
        return { ok: false, reason: 'guild_mismatch', status: res.status, detail };
      }
      if (/user not found/i.test(detail)) {
        return { ok: false, reason: 'not_linked', status: res.status, detail };
      }
      if (/invalid api key/i.test(detail)) {
        return { ok: false, reason: 'invalid_key', status: res.status, detail };
      }
      ultimo = { ok: false, reason: 'api_error', status: res.status, detail };
      if (res.status >= 500 && intento < 2) {
        await new Promise((resolve) => setTimeout(resolve, 700));
        continue;
      }
      return ultimo;
    }

    const data = await res.json();
    const robloxId = data.robloxID || data.robloxId || data.roblox_id || data.resolved?.roblox?.id || null;
    if (!robloxId) return { ok: false, reason: 'not_linked', status: 200 };
    return { ok: true, robloxId: String(robloxId), raw: data };
  }

  return ultimo;
}

/**
 * Discord → Roblox (scoped al guild).
 * Prueba primero la key que ya funcionaba. Si esa falla, prueba la de Render.
 */
export async function discordToRoblox(guildId, discordUserId) {
  const keys = claves();
  let ultimo = { ok: false, reason: 'missing_api_key' };

  for (const apiKey of keys) {
    try {
      const resultado = await consultar(apiKey, guildId, discordUserId);
      if (resultado.ok || resultado.reason === 'not_linked' || resultado.reason === 'rate_limited') {
        return resultado;
      }
      ultimo = resultado;
    } catch (err) {
      logger.error('[bloxlink] Error de red:', err?.message || err);
      ultimo = { ok: false, reason: 'network_error' };
    }
  }

  return ultimo;
}

/**
 * Datos públicos de un usuario Roblox.
 * @returns {{ name: string, displayName: string, smartName: string } | null}
 */
export async function obtenerUsuarioRoblox(robloxId) {
  try {
    const res = await fetch(`https://users.roblox.com/v1/users/${robloxId}`);
    if (!res.ok) return null;
    const data = await res.json();
    const name = data.name || String(robloxId);
    const displayName = data.displayName || name;
    // smart-name ≈ displayName (como en Bloxlink)
    return { name, displayName, smartName: displayName };
  } catch {
    return null;
  }
}

export function tieneApiKeyBloxlink() {
  return claves().length > 0;
}

const HEADSHOT_FALLBACK = 'https://images.rbxcdn.com/60882e79603edcd5911b7f92025edcc6.png';

/** URL directa del headshot de Roblox (la API devuelve JSON, no la imagen). */
export async function obtenerHeadshotRoblox(robloxId) {
  try {
    const url = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxId}&size=420x420&format=Png&isCircular=false`;
    const res = await fetch(url);
    if (!res.ok) return HEADSHOT_FALLBACK;
    const data = await res.json();
    return data?.data?.[0]?.imageUrl || HEADSHOT_FALLBACK;
  } catch {
    return HEADSHOT_FALLBACK;
  }
}
