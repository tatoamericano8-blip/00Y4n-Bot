import { EMOJI_DEF } from './emojis.js';
import { NEGOCIOS } from './negocios.js';

/**
 * Tienda del servidor 00Y4n — catálogo en español
 * Misma economía que /work (gestorEconomia)
 */

export const TIENDA_BANNER =
  'https://media.discordapp.net/attachments/1505017301089652898/1582480417938866357/Server_Tienda_Navidad_1.png?ex=6b22e73c&is=6b2195bc&hm=baa0130304e6db578eed785b124d0aa0c610da6f454921a89503b267bc84119b&format=webp&quality=lossless';

export const TIENDA_COLOR = 0xf25c5c;

/** Solo se puede usar /tienda en canales cuyo nombre sea exactamente este */
export const TIENDA_CANAL_NOMBRE = 'comandos';

export const ROLES_TIENDA = {
  seguro_regular: '1538284113532821637',
  seguro_lujo: '1538284038077415474',
  fastpass: '1503769793474597027',
  permiso_discapacidad: '1538284668703608833',
  licencia_conducir: '1529872838557962431',
  permiso_limusina: '1521300094710714568',
  permiso_deportes_motorizados: '1521298802198450298',
  permiso_vehiculos_hyper: '1521300052809617539',
  permiso_traileres_barcos: '1582587593931886753',
  permiso_armas: '1585745209268895775',
  casa_bay: '1585763958441377893',
  casa_villa_palma: '1585764034266009670',
  casa_montair: '1585764395815014530',
  casa_westwood: '1585764499695075338',
  // Negocios
  negocio_jeffs_pizza: '1585129486163378176',
  negocio_edys_guns: '1585129197582553149',
  negocio_club_mirage: '1585128919080894627',
  negocio_stillhaus: '1585128840722915550',
  negocio_sussys: '1585128287976558654',
  negocio_sunset: '1585128220355862649'
};

/**
 * type:
 *  - role          → compra otorga rol (una vez / permanente)
 *  - role_weekly   → seguro: rol + cobro semanal automático
 *  - consumable    → va al inventario, se usa con /tienda comer|fumar
 *  - gift          → va al inventario, se regala con /tienda regalar
 */
export const TIENDA_ITEMS = {
  permiso_discapacidad: {
    id: 'permiso_discapacidad',
    name: 'Permiso de estacionamiento para discapacitados',
    price: 350,
    category: 'permisos',
    type: 'role',
    roleId: ROLES_TIENDA.permiso_discapacidad,
    description: 'Permiso oficial de estacionamiento prioritario.'
  },
  seguro_regular: {
    id: 'seguro_regular',
    name: 'Seguro Regular',
    price: 750,
    category: 'permisos',
    type: 'role_weekly',
    roleId: ROLES_TIENDA.seguro_regular,
    weekly: 750,
    description: 'Cobertura estándar. -15% al pagar multas. Cobro $750 cada 7 días.'
  },
  seguro_lujo: {
    id: 'seguro_lujo',
    name: 'Seguro de Lujo',
    price: 1500,
    category: 'permisos',
    type: 'role_weekly',
    roleId: ROLES_TIENDA.seguro_lujo,
    weekly: 1500,
    description: 'Cobertura premium. -30% al pagar multas. Cobro $1.500 cada 7 días.'
  },
  fastpass: {
    id: 'fastpass',
    name: 'FastPass',
    price: 700000,
    category: 'permisos',
    type: 'role',
    roleId: ROLES_TIENDA.fastpass,
    description: 'Acceso prioritario a sesiones y eventos (rol FastPass).'
  },
  licencia_conducir: {
    id: 'licencia_conducir',
    name: 'Licencia de Conducir (Express)',
    price: 75000,
    category: 'permisos',
    type: 'role',
    roleId: ROLES_TIENDA.licencia_conducir,
    description: 'Vía express: obtenés la licencia de conducir SWFL sin rendir el examen teórico. Precio premium ($75.000).'
  },
  permiso_limusina: {
    id: 'permiso_limusina',
    name: 'Permiso de limusina',
    price: 400000,
    category: 'permisos',
    type: 'role',
    roleId: ROLES_TIENDA.permiso_limusina,
    description: 'Autorización para conducir limusinas en sesiones.'
  },
  permiso_deportes_motorizados: {
    id: 'permiso_deportes_motorizados',
    name: 'Deportes Motorizados',
    price: 650000,
    category: 'permisos',
    type: 'role',
    roleId: ROLES_TIENDA.permiso_deportes_motorizados,
    description:
      'Permite usar vehículos motorizados en sesiones de RP (motos y karts). Los karts solo con permiso del host de la sesión.'
  },
  permiso_vehiculos_hyper: {
    id: 'permiso_vehiculos_hyper',
    name: 'Permiso a Vehículos Baneados',
    price: 1250000,
    category: 'permisos',
    type: 'role',
    roleId: ROLES_TIENDA.permiso_vehiculos_hyper,
    description: 'Permite conducir vehículos baneados / restringidos de alto nivel durante las sesiones de RP.'
  },

  permiso_traileres_barcos: {
    id: 'permiso_traileres_barcos',
    name: 'Permiso para Traileres y Barcos',
    price: 9350,
    category: 'permisos',
    type: 'exam_role',
    roleId: ROLES_TIENDA.permiso_traileres_barcos,
    description: 'Requiere aprobar una evaluación teórica para recibir el permiso de trailer y navegación.'
  },

  permiso_armas: {
    id: 'permiso_armas',
    name: 'Permiso de armas de fuego',
    price: 12550,
    category: 'permisos',
    type: 'role',
    roleId: ROLES_TIENDA.permiso_armas,
    description: 'Autorización para portar y usar armas de fuego en rol. Sin este permiso, portar un arma en sesión puede ser sancionado.'
  },

  rosa: {
    id: 'rosa',
    name: 'Rosa',
    price: 10,
    category: 'regalos',
    type: 'gift',
    description: 'Una rosa para regalar a otro ciudadano.'
  },

  bolsa_bodega: {
    id: 'bolsa_bodega',
    name: 'Bolsa de bodega',
    price: 10,
    category: 'comida',
    type: 'consumable',
    consumeCmd: 'comer',
    description: 'Snack rápido de la bodega de la esquina.'
  },
  bandeja_cookout: {
    id: 'bandeja_cookout',
    name: 'Bandeja Cookout',
    price: 12,
    category: 'comida',
    type: 'consumable',
    consumeCmd: 'comer',
    description: 'Bandeja clásica de cookout.'
  },
  popeyes: {
    id: 'popeyes',
    name: 'Popeyes',
    price: 15,
    category: 'comida',
    type: 'consumable',
    consumeCmd: 'comer',
    description: 'Pollo frito estilo Popeyes.'
  },
  ramen: {
    id: 'ramen',
    name: 'Ramen',
    price: 5,
    category: 'comida',
    type: 'consumable',
    consumeCmd: 'comer',
    description: 'Un bowl de ramen caliente.'
  },
  sushi: {
    id: 'sushi',
    name: 'Sushi',
    price: 26,
    category: 'comida',
    type: 'consumable',
    consumeCmd: 'comer',
    description: 'Bandeja de sushi.'
  },
  langosta: {
    id: 'langosta',
    name: 'Langosta',
    price: 500,
    category: 'comida',
    type: 'consumable',
    consumeCmd: 'comer',
    description: 'Langosta de lujo.'
  },

  pack_newport: {
    id: 'pack_newport',
    name: 'Pack de Newport',
    price: 17,
    category: 'fuma',
    type: 'consumable',
    consumeCmd: 'fumar',
    description: 'Pack de cigarrillos Newport.'
  },
  shot_henny: {
    id: 'shot_henny',
    name: 'Shot de Henny',
    price: 12,
    category: 'fuma',
    type: 'consumable',
    consumeCmd: 'fumar',
    description: 'Un shot de Hennessy.'
  },
  joint: {
    id: 'joint',
    name: '1 Joint',
    price: 10,
    category: 'fuma',
    type: 'consumable',
    consumeCmd: 'fumar',
    description: 'Un joint para el momento.'
  },
  // ——— Negocios (1 dueño por local, varios por jugador) ———
  negocio_jeffs_pizza: {
    id: 'negocio_jeffs_pizza',
    name: "Negocio: Jeff's Pizza",
    price: 540000,
    category: 'negocios',
    type: 'role',
    unique: true,
    roleId: '1585129486163378176',
    negocioId: 'jeffs_pizza',
    description: "Propiedad de Jeff's Pizza. $540.000 · Expensas $75.000/sem · Bonus /recolectar $48.000 · hasta 2 empleados."
  },
  negocio_edys_guns: {
    id: 'negocio_edys_guns',
    name: "Negocio: Edy's Guns & Ammo",
    price: 780000,
    category: 'negocios',
    type: 'role',
    unique: true,
    roleId: '1585129197582553149',
    negocioId: 'edys_guns',
    description: "Propiedad de Edy's Guns & Ammo. $780.000 · Expensas $100.000/sem · Bonus /recolectar $64.000 · hasta 2 empleados."
  },
  negocio_club_mirage: {
    id: 'negocio_club_mirage',
    name: 'Negocio: Club Mirage',
    price: 900000,
    category: 'negocios',
    type: 'role',
    unique: true,
    roleId: '1585128919080894627',
    negocioId: 'club_mirage',
    description: 'Propiedad del Club Mirage. $900.000 · Expensas $120.000/sem · Bonus /recolectar $76.000 · hasta 2 empleados.'
  },
  negocio_stillhaus: {
    id: 'negocio_stillhaus',
    name: 'Negocio: Stillhaus Coffee',
    price: 420000,
    category: 'negocios',
    type: 'role',
    unique: true,
    roleId: '1585128840722915550',
    negocioId: 'stillhaus_coffee',
    description: 'Propiedad de Stillhaus Coffee. $420.000 · Expensas $60.000/sem · Bonus /recolectar $40.000 · hasta 2 empleados.'
  },
  negocio_sussys: {
    id: 'negocio_sussys',
    name: "Negocio: Sussy's",
    price: 480000,
    category: 'negocios',
    type: 'role',
    unique: true,
    roleId: '1585128287976558654',
    negocioId: 'sussys',
    description: "Propiedad de Sussy's. $480.000 · Expensas $65.000/sem · Bonus /recolectar $44.000 · hasta 2 empleados."
  },
  negocio_sunset: {
    id: 'negocio_sunset',
    name: 'Negocio: Sunset',
    price: 660000,
    category: 'negocios',
    type: 'role',
    unique: true,
    roleId: '1585128220355862649',
    negocioId: 'sunset',
    description: 'Propiedad Sunset. $660.000 · Expensas $90.000/sem · Bonus /recolectar $56.000 · Solo propietario.'
  },

  // ——— Casas del mapa (SWFL revamp). Varios ciudadanos pueden tener la misma. ———
  casa_bay: {
    id: 'casa_bay',
    name: 'Bay Residences',
    price: 450000,
    category: 'casas',
    type: 'house',
    roleId: ROLES_TIENDA.casa_bay,
    description: 'Departamento en la bahía. Título para reclamar esa vivienda en rol. Sin compra, ocuparla es infracción.'
  },
  casa_villa_palma: {
    id: 'casa_villa_palma',
    name: 'Villa Palma',
    price: 700000,
    category: 'casas',
    type: 'house',
    roleId: ROLES_TIENDA.casa_villa_palma,
    description: 'Villa Palma. Título de propiedad para usarla en rol. Ocuparla sin compra es infracción §220.'
  },
  casa_montair: {
    id: 'casa_montair',
    name: 'Montair',
    price: 1050000,
    category: 'casas',
    type: 'house',
    roleId: ROLES_TIENDA.casa_montair,
    description: 'Casa Montair. Título para reclamarla en sesión. Sin este título no se puede ocupar.'
  },
  casa_westwood: {
    id: 'casa_westwood',
    name: 'Westwood House',
    price: 1600000,
    category: 'casas',
    type: 'house',
    roleId: ROLES_TIENDA.casa_westwood,
    description: 'Westwood House, la vivienda más exclusiva. Título obligatorio para reclamarla en rol.'
  },

};

export const TIENDA_CATEGORIAS = [
  {
    id: 'permisos',
    label: 'Permisos y Seguros',
    emoji: { id: EMOJI_DEF.lista.id, name: EMOJI_DEF.lista.name },
    description: 'Seguros semanales, FastPass y permisos oficiales'
  },
  {
    id: 'regalos',
    label: 'Regalos',
    emoji: { id: EMOJI_DEF.gift.id, name: EMOJI_DEF.gift.name },
    description: 'Ítems para regalar a otros ciudadanos'
  },
  {
    id: 'comida',
    label: 'Comida',
    emoji: { id: EMOJI_DEF.comida.id, name: EMOJI_DEF.comida.name },
    description: 'Comida consumible del servidor'
  },
  {
    id: 'fuma',
    label: 'Fuma y Bebe',
    emoji: { id: EMOJI_DEF.cigarro.id, name: EMOJI_DEF.cigarro.name },
    description: 'Cigarrillos, joint y tragos'
  },
  {
    id: 'negocios',
    label: 'Negocios',
    emoji: { id: EMOJI_DEF.money.id, name: EMOJI_DEF.money.name },
    description: 'Locales únicos del mapa — 1 dueño, expensas semanales'
  },
  {
    id: 'casas',
    label: 'Casas',
    emoji: { id: EMOJI_DEF.llaves.id, name: EMOJI_DEF.llaves.name },
    description: 'Las 4 viviendas del mapa. Sin título no se pueden reclamar'
  }
];


/** Emoji de categoría para títulos de embed (string <:name:id>) */
export function emojiCategoriaTag(cat) {
  if (!cat?.emoji) return '';
  if (typeof cat.emoji === 'string') return cat.emoji;
  if (cat.emoji.id && cat.emoji.name) return `<:${cat.emoji.name}:${cat.emoji.id}>`;
  return '';
}

export function getItem(id) {
  return TIENDA_ITEMS[id] || null;
}

export function getItemsByCategory(categoryId) {
  return Object.values(TIENDA_ITEMS).filter((i) => i.category === categoryId);
}

export function formatMoney(n) {
  return `$${Number(n || 0).toLocaleString('es-AR')}`;
}
