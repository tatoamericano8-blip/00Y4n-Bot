/**
 * Negocios comprables 00Y4n (mapa Sarasota / revamp)
 * - 1 dueño por local (rol propietario único en el server)
 * - Un jugador puede tener varios negocios
 * - 1 empleado por negocio (si hay rol de empleado)
 * - Expensas semanales automáticas
 */
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** @type {Record<string, {
 *  id: string,
 *  name: string,
 *  price: number,
 *  weekly: number,
 *  collectBonus: number,
 *  ownerRoleId: string,
 *  employeeRoleId: string|null,
 *  description: string
 * }>} */
export const NEGOCIOS = {
  jeffs_pizza: {
    id: 'jeffs_pizza',
    name: "Jeff's Pizza",
    price: 2_500_000,
    weekly: 75_000,
    collectBonus: 3_000,
    ownerRoleId: '1585129486163378176',
    employeeRoleId: '1585129784462024766',
    description: "Pizzería local. 1 empleado. Expensas semanales $75.000."
  },
  edys_guns: {
    id: 'edys_guns',
    name: "Edy's Guns & Ammo",
    price: 3_500_000,
    weekly: 100_000,
    collectBonus: 4_000,
    ownerRoleId: '1585129197582553149',
    employeeRoleId: '1585129843413094524',
    description: 'Armería. 1 empleado. Expensas semanales $100.000.'
  },
  club_mirage: {
    id: 'club_mirage',
    name: 'Club Mirage',
    price: 4_000_000,
    weekly: 120_000,
    collectBonus: 4_500,
    ownerRoleId: '1585128919080894627',
    employeeRoleId: '1585129945741529168',
    description: 'Club nocturno. 1 empleado. Expensas semanales $120.000.'
  },
  stillhaus_coffee: {
    id: 'stillhaus_coffee',
    name: 'Stillhaus Coffee',
    price: 2_000_000,
    weekly: 60_000,
    collectBonus: 2_500,
    ownerRoleId: '1585128840722915550',
    employeeRoleId: '1585130026972741755',
    description: 'Cafetería. 1 empleado. Expensas semanales $60.000.'
  },
  sussys: {
    id: 'sussys',
    name: "Sussy's",
    price: 2_200_000,
    weekly: 65_000,
    collectBonus: 2_800,
    ownerRoleId: '1585128287976558654',
    employeeRoleId: '1585130065723662446',
    description: "Local Sussy's. 1 empleado. Expensas semanales $65.000."
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset',
    price: 3_000_000,
    weekly: 90_000,
    collectBonus: 3_500,
    ownerRoleId: '1585128220355862649',
    employeeRoleId: null,
    description: 'Negocio Sunset. Sin cupo de empleado configurado. Expensas semanales $90.000.'
  }
};

export function getNegocio(id) {
  return NEGOCIOS[id] || null;
}

export function listNegocios() {
  return Object.values(NEGOCIOS);
}

export function getNegocioByOwnerRole(roleId) {
  const rid = String(roleId);
  return listNegocios().find((n) => n.ownerRoleId === rid) || null;
}

export function getNegocioByEmployeeRole(roleId) {
  const rid = String(roleId);
  return listNegocios().find((n) => n.employeeRoleId && n.employeeRoleId === rid) || null;
}
