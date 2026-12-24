/**
 * Negocios comprables 00Y4n (mapa Sarasota / revamp)
 * - 1 dueño por local (rol propietario único en el server)
 * - Un jugador puede tener varios negocios
 * - Hasta 2 empleados por negocio (si hay rol de empleado)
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
 *  maxEmployees?: number,
 *  description: string
 * }>} */
export const NEGOCIOS = {
  jeffs_pizza: {
    id: 'jeffs_pizza',
    name: "Jeff's Pizza",
    price: 540_000,
    weekly: 90_000,
    collectBonus: 31_200,
    ownerRoleId: '1585129486163378176',
    maxEmployees: 2,
    employeeRoleId: '1585129784462024766',
    description: "Pizzería local. Hasta 2 empleados. Expensas $90.000/sem. Bonus /recolectar $31.200."
  },
  edys_guns: {
    id: 'edys_guns',
    name: "Edy's Guns & Ammo",
    price: 780_000,
    weekly: 120_000,
    collectBonus: 41_600,
    ownerRoleId: '1585129197582553149',
    maxEmployees: 2,
    employeeRoleId: '1585129843413094524',
    description: 'Armería. Hasta 2 empleados. Expensas $120.000/sem. Bonus /recolectar $41.600.'
  },
  club_mirage: {
    id: 'club_mirage',
    name: 'Club Mirage',
    price: 900_000,
    weekly: 144_000,
    collectBonus: 49_400,
    ownerRoleId: '1585128919080894627',
    maxEmployees: 2,
    employeeRoleId: '1585129945741529168',
    description: 'Club nocturno. Hasta 2 empleados. Expensas $144.000/sem. Bonus /recolectar $49.400.'
  },
  stillhaus_coffee: {
    id: 'stillhaus_coffee',
    name: 'Stillhaus Coffee',
    price: 420_000,
    weekly: 72_000,
    collectBonus: 26_000,
    ownerRoleId: '1585128840722915550',
    maxEmployees: 2,
    employeeRoleId: '1585130026972741755',
    description: 'Cafetería. Hasta 2 empleados. Expensas $72.000/sem. Bonus /recolectar $26.000.'
  },
  sussys: {
    id: 'sussys',
    name: "Sussy's",
    price: 480_000,
    weekly: 78_000,
    collectBonus: 28_600,
    ownerRoleId: '1585128287976558654',
    maxEmployees: 2,
    employeeRoleId: '1585130065723662446',
    description: "Local Sussy's. Hasta 2 empleados. Expensas $78.000/sem. Bonus /recolectar $28.600."
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset',
    price: 660_000,
    weekly: 108_000,
    collectBonus: 36_400,
    ownerRoleId: '1585128220355862649',
    employeeRoleId: null,
    description: 'Negocio Sunset. Solo propietario. Expensas $108.000/sem. Bonus /recolectar $36.400.'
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
