/**
 * Cliente ligero de Bloxlink API (v4).
 * Usa BLOXLINK_API_KEY del entorno (Render).
 */
import { logger } from './logger.js';

const API_BASE = 'https://api.blox.link/v4/public';

function getApiKey() {
  return process.env.BLOXLINK_API_KEY || process.env.BLOXLINK_KEY || null;
}

/**
 * Discord → Roblox (scoped al guild).
 * @returns {{ ok: true, robloxId: string, raw: object } | { ok: false, reason: string, status?: number }}
 */
export async function discordToRoblox(guildId, discordUserId) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { ok: false, reason: 'missing_api_key' };
  }

  const url = `${API_BASE}/guilds/${guildId}/discord-to-roblox/${discordUserId}`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: apiKey }
    });

    if (res.status === 404) {
      return { ok: false, reason: 'not_linked', status: 404 };
    }

    if (res.status === 429) {
      return { ok: false, reason: 'rate_limited', status: 429 };
    }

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
      return { ok: false, reason: 'api_error', status: res.status, detail };
    }

    const data = await res.json();
    const robloxId = data.robloxID || data.robloxId || data.roblox_id || data.resolved?.roblox?.id || null;
    if (!robloxId) {
      return { ok: false, reason: 'not_linked', status: 200 };
    }

    return { ok: true, robloxId: String(robloxId), raw: data };
  } catch (err) {
    logger.error('[bloxlink] Error de red:', err?.message || err);
    return { ok: false, reason: 'network_error' };
  }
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
  return Boolean(getApiKey());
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
