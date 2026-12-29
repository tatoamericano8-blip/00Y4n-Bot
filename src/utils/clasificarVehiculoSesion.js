function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

const NO_MANEJABLES = [
  'vespertilio',
  'velocita',
  'asturcon',
  'cavalo',
  'spritzer 900',
  'spritzer gt9',
  'corsair sr6',
  'dayton striker'
];

const BANEADOS = [
  'stratton ridge',
  'summit',
  'york magnus',
  'warden razor',
  'hessen r2',
  'hessen r3',
  'hessen r4',
  'hessen g5',
  'shinrai coupe',
  'veltor',
  'tatsuma roadster',
  'aero st',
  'tatsuma fish',
  'reisewagen',
  'bayerlein 430',
  'dallinger'
];

const RESTRINGIDOS = [
  'endrratti',
  '950f',
  'corsair',
  'bayerlein 630',
  'magnus spec',
  'lecour',
  'york prototype',
  'contender',
  'dayton manta',
  'y-70',
  '420r',
  'hikari',
  'canuple',
  'calyx',
  'regency sport',
  'daisen',
  'zouka',
  'racetech',
  'vallier',
  'six shooter'
];

function tocar(texto, lista) {
  return lista.find((n) => texto.includes(n)) || '';
}

/** '' | 'no_manejable' | 'baneado' | 'restringido' */
export function clasificarVehiculoSesion(marca, modelo) {
  const texto = norm(`${marca} ${modelo}`);
  if (tocar(texto, NO_MANEJABLES)) return 'no_manejable';
  if (tocar(texto, BANEADOS)) return 'baneado';
  if (tocar(texto, RESTRINGIDOS)) return 'restringido';
  return '';
}
