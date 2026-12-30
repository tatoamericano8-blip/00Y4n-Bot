function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Años, espacios y variantes de escritura no cambian el modelo. */
function compact(s) {
  let t = norm(s);
  t = t.replace(/\btalladega\b/g, 'talledega');
  t = t.replace(/\bbayerlien\b/g, 'bayerlein');
  t = t.replace(/\bahlren\b/g, 'ahleran');
  t = t.replace(/\bleggerezza\b/g, 'leggrezza');
  t = t.replace(/\b([a-z]{1,2})\s+(\d+)\b/g, '$1$2');
  t = t.replace(/\b(\d+)\s+([a-z]{1,2})\b/g, '$1$2');
  t = t.replace(/\bspec\s+(\d)\b/g, 'spec$1');
  t = t.replace(/\b(19|20)\d{2}\b/g, ' ');
  t = t.replace(/\b(kit|edition)\b/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}

function tokens(s) {
  return compact(s).split(' ').filter(Boolean);
}

/** Tier 1: un boost. El nombre es el de la normativa, sin año. */
const TIER1 = [
  'APX Magnus Spec3',
  'Akimura Zeta Rega',
  'Bayerlein 630S GTB',
  'Bayerlein 630W GTB',
  'Caldera Vallier T Obsidian',
  'Daisen Araski Oni',
  'Daisen Oni',
  'Dayton Striker',
  'Dayton Manta',
  'Dayton Striker Widebody',
  'Dayton Contender',
  'Dayton Striker Talledega',
  'Dayton Contender Widebody',
  'Dayton Contender RXT',
  'Hessen R3 Time Attack',
  'Hessen R3 GT',
  'Hessen R3',
  'Hessen R4',
  'Hessen R4 Estate',
  'Hessen R2',
  'Italica Asturcon',
  'Italica Volpe',
  'Kazuno Strata RX',
  'Plywood Bovina Six Shooter',
  'Spritzer Cavalo',
  'Spritzer 900 Cavalo',
  'Stratton Stallion',
  'Stratton Corsair Blackstar',
  'Stratton Stallion STX',
  'Stratton Corsair',
  'Stratton Corsair Solare',
  'Terra Appalachian Outlaw',
  'Ton Whirlpool',
  'Ton Monsoon',
  'York Magnus Allison',
  'York Magnus R',
  'York Warden Razor',
  'York Allison Magnus 420R',
  'York Allison Magnus 520R'
];

/** Tier 2: dos boosts. También puede usar los de Tier 1. */
const TIER2 = [
  'APX Magnus Spec5',
  'Bayerlein 250 DTM',
  'Bayerlein 250',
  'Bayerlein 630XL GTB',
  'Daisen Oni Taikyo RZ',
  'Dallinger XP',
  'Dallinger S1',
  'Dallinger S1X',
  'Dayton Manta R',
  'Dayton Manta X',
  'Endrratti 950F',
  'Hessen R3 Streichen',
  'Hessen R2 LWC',
  'Italica Vespertilio',
  'Italica Vespertilio Corsa',
  'Italica Asturcon Leggrezza',
  'Italica Velocita',
  'Italica Velocita Corsa',
  'Kazuno Strata RX Rally',
  'Shinrai Coupe',
  'Spritzer Cavalo GTR',
  'Spritzer Cavalo GTR Aero',
  'Spritzer GT9',
  'Spritzer GT9 Reisewagen',
  'Spritzer GT9 Ursprung',
  'Spritzer GT9 ZA',
  'Spritzer 900 Speed',
  'Stratton Stallion Barnfind',
  'Stratton Corsair Time Attack',
  'Stratton Corsair SR6',
  'Stratton Corsair SR6 Blackstar',
  'Stratton Corsair SR6 Track Pack',
  'York Sentinel Ice Truck',
  'York Prototype 70',
  'York Y70'
];

/** No se usan en roleplay, ni con boost. */
const NO_MANEJABLES = [
  'Ahleran Fajder Ultimate',
  'Dallinger XP GTP',
  'Dayton Contender RXT 1320',
  'Endrratti 345 GT',
  'Italica IT1',
  'Lemille Lecour',
  'Lemille Lecour Lumiere',
  'Marina Goods Kart',
  'Smelvin Karts RX 250',
  'Stratton Azrael',
  'York Magnus 520R Defcon'
];

function entradas(nombres, tipo) {
  return nombres.map((nombre) => ({ tipo, tok: tokens(nombre) }));
}

const LISTA = [
  ...entradas(NO_MANEJABLES, 'no_manejable'),
  ...entradas(TIER2, 'restringido'),
  ...entradas(TIER1, 'baneado')
].sort((a, b) => b.tok.length - a.tok.length);

function contiene(texto, necesarios) {
  const set = new Set(texto);
  return necesarios.every((t) => set.has(t));
}

/**
 * '' libre · 'baneado' Tier 1 · 'restringido' Tier 2 · 'no_manejable' prohibido.
 * Solo coincide el modelo de la normativa. Una palabra suelta no marca el auto.
 * Gana el nombre más largo, así Corsair SR6 no cae como Corsair.
 */
export function clasificarVehiculoSesion(marca, modelo) {
  const texto = tokens(`${marca} ${modelo}`);
  if (!texto.length) return '';
  const hit = LISTA.find((item) => contiene(texto, item.tok));
  if (hit) return hit.tipo;
  const plano = compact(`${marca} ${modelo}`);
  if (/\bdrag\b/.test(plano) || /\btime ?attack\b/.test(plano)) return 'no_manejable';
  return '';
}
