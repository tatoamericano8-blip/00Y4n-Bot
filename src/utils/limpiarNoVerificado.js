import { logger } from './logger.js';

export const ROL_CIUDADANO = '1506800624493269057';
export const ROL_NO_VERIFICADO = '1451970007247618163';
const GUILD_00Y4N = '1451939725308067842';

/** Si ya es Ciudadano, no puede seguir con No verificado. */
export async function quitarNoVerificadoSiCiudadano(member) {
  if (!member?.roles?.cache || member.user?.bot) return false;
  if (!member.roles.cache.has(ROL_CIUDADANO)) return false;
  if (!member.roles.cache.has(ROL_NO_VERIFICADO)) return false;
  await member.roles.remove(ROL_NO_VERIFICADO, 'Ya tiene Ciudadano: está verificado');
  return true;
}

/** Recorre el servidor y limpia a quien ya tenga los dos roles. */
export async function barrerNoVerificados(client) {
  const guild =
    client.guilds.cache.get(GUILD_00Y4N) ||
    (await client.guilds.fetch(GUILD_00Y4N).catch(() => null));
  if (!guild) return 0;

  const members = await guild.members.fetch().catch(() => null);
  if (!members) return 0;

  let n = 0;
  for (const member of members.values()) {
    if (!member.roles.cache.has(ROL_CIUDADANO) || !member.roles.cache.has(ROL_NO_VERIFICADO)) continue;
    try {
      await member.roles.remove(ROL_NO_VERIFICADO, 'Ya tiene Ciudadano: está verificado');
      n += 1;
      await new Promise((r) => setTimeout(r, 400));
    } catch (error) {
      logger.warn(`[no-verificado] No se pudo quitar a ${member.id}: ${error.message}`);
    }
  }
  return n;
}
