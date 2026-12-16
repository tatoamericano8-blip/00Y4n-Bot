import PermisoMatriculaExtra from '../../models/PermisoMatriculaExtra.js';

export const BOOSTER_ROLES = {
  tier1: '1582768956002013265',
  imagePermission: '1497267873943388321',
  tier2: '1582768998049648660',
  fastPass: '1503769793474597027'
};

export async function aplicarTierBooster(member, tier) {
  if (!member?.guild || ![1, 2].includes(Number(tier))) {
    throw new Error('Miembro o Tier inválido.');
  }

  const nivel = Number(tier);
  const addRoles = nivel === 1
    ? [BOOSTER_ROLES.tier1, BOOSTER_ROLES.imagePermission]
    : [BOOSTER_ROLES.tier2, BOOSTER_ROLES.fastPass];
  const removeRoles = nivel === 1
    ? [BOOSTER_ROLES.tier2, BOOSTER_ROLES.fastPass]
    : [BOOSTER_ROLES.tier1, BOOSTER_ROLES.imagePermission];

  await member.roles.remove(removeRoles).catch(() => null);
  await member.roles.add(addRoles);

  await PermisoMatriculaExtra.findOneAndUpdate(
    { guildId: member.guild.id, userId: member.id },
    { $set: { boosterTier: nivel } },
    { upsert: true, new: true }
  );

  return nivel;
}

export async function retirarTierBooster(member) {
  if (!member?.guild) return;

  await member.roles.remove(Object.values(BOOSTER_ROLES)).catch(() => null);
  await PermisoMatriculaExtra.findOneAndUpdate(
    { guildId: member.guild.id, userId: member.id },
    { $set: { boosterTier: null } },
    { upsert: true, new: true }
  );
}
