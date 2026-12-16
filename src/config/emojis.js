/**
 * Registro central de emojis del server.
 * Prefijo actual: orange_*
 * Al renovar: actualiza name + id aca (o usa /emojis-sync).
 * Uso: import { E, em } from '../config/emojis.js'
 */

export const EMOJI_DEF = {
  logo: { name: 'LogoNuevoacolocar', id: '1582542435169341552' },

  // --- Estáticos orange_* (IDs del server 00Y4n) ---
  uno: { name: 'orange1', id: '1582394283019866192' },
  dos: { name: 'orange2', id: '1582394305140490310' },
  tres: { name: 'orange3', id: '1582394564763983975' },
  cuatro: { name: 'orange4', id: '1582394582849691808' },
  cinco: { name: 'orange5', id: '1582394611165429851' },
  auto: { name: 'orange_auto', id: '1582394631230980277' },
  bot: { name: 'orange_bot', id: '1582394808935256227' },
  carpeta: { name: 'orange_carpeta', id: '1582394829961297960' },
  cigarro: { name: 'orange_cigarro', id: '1582394855542493324' },
  comida: { name: 'orange_comida', id: '1582394069579989112' },
  corona: { name: 'orange_corona', id: '1582395379675172876' },
  cruz: { name: 'orange_cruz', id: '1582394261997887612' },
  dot: { name: 'orange_dot', id: '1582395138624196740' },
  esposas: { name: 'orange_esposas', id: '1582395402806755419' },
  faq: { name: 'orange_faq', id: '1582395422222196839' },
  flecha: { name: 'orange_flecha', id: '1582395095112491018' },
  flechasabajo: { name: 'orange_flechasabajo', id: '1582395442266902552' },
  form: { name: 'orange_form', id: '1582395663667433482' },
  hyperlink: { name: 'orange_hyperlink', id: '1582395706264526848' },
  id: { name: 'orange_id', id: '1582395726258901114' },
  jpuntderecha: { name: 'orange_jpuntderecha', id: '1582396250731315311' },
  llaves: { name: 'orange_llaves', id: '1582396274701893724' },
  lock: { name: 'orange_lock', id: '1582396297132908657' },
  candado: { name: 'orange_lock', id: '1582396297132908657' },
  lock_alt: { name: 'orange_lock', id: '1582396297132908657' },
  manual: { name: 'orange_manual', id: '1582396320176414810' },
  menos: { name: 'orange_menos', id: '1582395160925311037' },
  msj: { name: 'orange_mensaje', id: '1582396476703772763' },
  mensaje: { name: 'orange_mensaje', id: '1582396476703772763' },
  mitadestrella: { name: 'orange_mitadestrella', id: '1582396500905037925' },
  mochila: { name: 'orange_mochila', id: '1582396521238888508' },
  money: { name: 'orange_money', id: '1582396543502123058' },
  perfil: { name: 'orange_perfil', id: '1582394021362532464' },
  pin: { name: 'orange_pin', id: '1582408522119905371' },
  premio: { name: 'orange_premio', id: '1582408541401120798' },
  trofeo: { name: 'orange_premio', id: '1582408541401120798' },
  primer_puesto: { name: 'orange_primer_puesto', id: '1582410748150423785' },
  replican: { name: 'orange_replican', id: '1582395114771193959' },
  flechareplica: { name: 'orange_replican', id: '1582395114771193959' },
  roblox: { name: 'orange_roblox', id: '1582394046608056372' },
  saludo: { name: 'orange_saludo', id: '1582408500351467622' },
  ski: { name: 'orange_ski', id: '1582411840338792548' },
  skirojo: { name: 'skirojo', id: '1534988636460683385' },
  tiempo: { name: 'orange_tiempo', id: '1582411859129143347' },
  tilde: { name: 'orange_tilde', id: '1582394239457951774' },
  triostar: { name: 'orange_triostar', id: '1582411879182110891' },
  warn: { name: 'orange_warn', id: '1582412513616732180' },

  lista: { name: 'orange_pin', id: '1582408522119905371' },
  gift: { name: 'orange_premio', id: '1582408541401120798' },
  multa: { name: 'orangeticket', id: '1582571650443120822' },
  anuncio: { name: 'orange_saludo', id: '1582408500351467622' },
  checkpoint: { name: 'orange_tilde', id: '1582394239457951774' },
  // Sin orange_* equivalente en el pack del server → se mantienen
  staff_icon: { name: 'cielo_staff', id: '1562186876704784424' },
  staff_badge: { name: 'cielo_staff', id: '1562186876704784424' },

  // --- Revamp / extras ---
  blackjack: { name: 'orange_blackjack', id: '1582394788764712960' },
  herramental: { name: 'cielo_herramental', id: '1562201300450414593' },
  rosa: { name: 'orange_rosa', id: '1582408480436785172' },
  segundopuesto: { name: 'orange_segundopuesto', id: '1582410788071542975' },
  shot: { name: 'orange_shot', id: '1582410807927644251' },
  sombreroegresado: { name: 'cielo_sombreroegresado', id: '1548325979381043271' },
  egresado: { name: 'cielo_sombreroegresado', id: '1562186876704784424' },
  staff: { name: 'cielo_staff', id: '1562186876704784424' },
  stafftarjeta: { name: 'cielo_stafftarjeta', id: '1562186876704784424' },
  trofeoalas: { name: 'orange_trofeoalas', id: '1582411899092340796' },
  rating: { name: 'orange_rating', id: '1582410768572354561' },

  // --- Animados orange_* ---
  a2alas: { name: 'orange_2alas', id: '1582453191579275305', animated: true },
  aalas: { name: 'orange_2alas', id: '1582453191579275305', animated: true },
  aboost: { name: 'orange_aboost', id: '1582453212903116920', animated: true },
  aflecha: { name: 'orange_aflecha', id: '1582453234772222103', animated: true },
  abats: { name: 'orange_bats', id: '1582453258876616816', animated: true },
  abow2: { name: 'orange_bow2', id: '1582453280532070540', animated: true },
  abow: { name: 'orange_bow2', id: '1582453280532070540', animated: true },
  aconfeti: { name: 'orange_confeti', id: '1582453525189754892', animated: true },
  acoraexplota: { name: 'orange_coraexplota', id: '1582453559663001760', animated: true },
  acoraflotando: { name: 'orange_coraflotando', id: '1582453582568095864', animated: true },
  acoraflotante: { name: 'orange_coraflotando', id: '1582453582568095864', animated: true },
  adinero: { name: 'orange_dinero', id: '1582453609923350800', animated: true },
  dinero: { name: 'orange_dinero', id: '1582453609923350800', animated: true },
  aestrellitas: { name: 'orange_estrellaanimada', id: '1582453640591970415', animated: true },
  aestrellas: { name: 'orange_estrellas', id: '1582453660481356048', animated: true },
  aestrellasbri: { name: 'orange_estrellas', id: '1582453660481356048', animated: true },
  afloral: { name: 'orange_floral', id: '1561520545579663380', animated: true },
  aflores: { name: 'orange_floral', id: '1561520545579663380', animated: true },
  aflorexplota: { name: 'orange_florexplota', id: '1582453679003406370', animated: true },
  aflotacoras: { name: 'orange_flotacoras', id: '1582453705922453646', animated: true },
  amariposa2: { name: 'orange_mariposa2', id: '1582453726952693960', animated: true },
  amariposas: { name: 'orange_mariposas', id: '1582453750839123978', animated: true },
  anubes: { name: 'orange_nubes', id: '1582453770833494069', animated: true },
  anubes2: { name: 'orange_nubes', id: '1582453770833494069', animated: true },
  apunzantes: { name: 'orange_punzantes', id: '1582453797652013156', animated: true },
  atriocorazones: { name: 'orange_triocorazones', id: '1582454201554837695', animated: true },

  alerta: { name: 'orange_aflecha', id: '1582453234772222103', animated: true },
  acajatilde: { name: 'orange_tilde', id: '1582394239457951774' },
  acargando: { name: 'orange_confeti', id: '1582453525189754892', animated: true },
  acoradibujo: { name: 'orange_coraflotando', id: '1582453582568095864', animated: true },
  acorarotacion: { name: 'orange_coraexplota', id: '1582453559663001760', animated: true },
  nivel: { name: 'nivel', id: '1532515659269935256', animated: true }
};

export const E = Object.fromEntries(
  Object.entries(EMOJI_DEF).map(([key, def]) => {
    const tag = def.animated
      ? `<a:${def.name}:${def.id}>`
      : `<:${def.name}:${def.id}>`;
    return [key, tag];
  })
);

export function em(key) {
  return E[key] || '';
}

export function emById(id) {
  const found = Object.values(EMOJI_DEF).find((d) => d.id === String(id));
  if (!found) return '';
  return found.animated
    ? `<a:${found.name}:${found.id}>`
    : `<:${found.name}:${found.id}>`;
}

export function emGuild(guild, key) {
  const def = EMOJI_DEF[key];
  if (!def) return '';
  const cached = guild?.emojis?.cache?.find(
    (e) => e.name === def.name || e.id === def.id
  );
  if (cached) return cached.toString();
  return em(key);
}

export function previewRemapPrefix(oldPrefix, newPrefix) {
  const out = {};
  for (const [key, def] of Object.entries(EMOJI_DEF)) {
    if (!def.name.startsWith(oldPrefix)) {
      out[key] = { ...def };
      continue;
    }
    out[key] = {
      ...def,
      name: newPrefix + def.name.slice(oldPrefix.length)
    };
  }
  return out;
}
