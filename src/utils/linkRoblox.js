/**
 * Acepta solo un enlace de servidor de Roblox (privado o de juego).
 * Rechaza Discord, acortadores y cualquier cosa que no sea roblox.com.
 */
export function esLinkServidorRoblox(raw) {
  let link = String(raw || '').trim();
  if (!link) return { ok: false, motivo: 'está vacío' };
  if (!/^https?:\/\//i.test(link)) link = `https://${link}`;

  let url;
  try {
    url = new URL(link);
  } catch {
    return { ok: false, motivo: 'no es una URL' };
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (host !== 'roblox.com' && !host.endsWith('.roblox.com')) {
    return { ok: false, motivo: 'no es un enlace de Roblox' };
  }

  const blob = `${url.pathname}${url.search}`.toLowerCase();
  const esServidor =
    blob.includes('privateserverlinkcode') ||
    blob.includes('/share') ||
    blob.includes('type=server') ||
    blob.includes('/games/') ||
    blob.includes('placeid') ||
    blob.includes('/join');

  if (!esServidor) {
    return { ok: false, motivo: 'es de Roblox, pero no es un servidor privado' };
  }

  return { ok: true, url: url.toString() };
}
