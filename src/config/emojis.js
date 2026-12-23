/**
 * Registro central de emojis del server.
 * Prefijo actual: orange_*
 * Al renovar: actualiza name + id acá.
 * Uso: import { E, em } from '../config/emojis.js'
 */

export const EMOJI_DEF = {
  // Logo (sin recambio en el lote nuevo — se mantiene)
  logo: { name: 'LogoNuevoacolocar', id: '1582542435169341552' },

  // --- Estáticos ---
  uno: { name: 'orange1', id: '1585366454113538178' },
  dos: { name: 'orange2', id: '1585370957302734998' },
  tres: { name: 'orange3', id: '1585370978312134736' },
  cuatro: { name: 'orange4', id: '1585370998931333220' },
  cinco: { name: 'orange5', id: '1585371020196577420' },
  auto: { name: 'orange_auto', id: '1585371374489309194' },
  bat: { name: 'orange_bat', id: '1585371292071100476' },
  blackjack: { name: 'orange_blackjack', id: '1585371331266875513' },
  bot: { name: 'orange_bot', id: '1585371438934790225' },
  carpeta: { name: 'orange_carpeta', id: '1585372158241017917' },
  comida: { name: 'orange_comida', id: '1585372094416551977' },
  corona: { name: 'orange_corona', id: '1585371910848516288' },
  cruz: { name: 'orange_cruz', id: '1585371890321457406' },
  dot: { name: 'orange_dot', id: '1585371984479518904' },
  esposas: { name: 'orange_esposas', id: '1585371933808009518' },
  faq: { name: 'orange_faq', id: '1585372006906470421' },
  form: { name: 'orange_form', id: '1585372117497548881' },
  hazard: { name: 'orange_hazard', id: '1585401728449253376' },
  hojas: { name: 'orange_hojas', id: '1585372243200970832' },
  hyperlink: { name: 'orange_hyperlink', id: '1585372263040155658' },
  id: { name: 'orange_id', id: '1585372178512089181' },
  jpuntderecha: { name: 'orange_jpuntderecha', id: '1585401614997397655' },
  llaves: { name: 'orange_llaves', id: '1585372224158703708' },
  lock: { name: 'orange_lock', id: '1585381553582641152' },
  candado: { name: 'orange_lock', id: '1585381553582641152' },
  lock_alt: { name: 'orange_lock', id: '1585381553582641152' },
  manual: { name: 'orange_manual', id: '1585372200230322176' },
  menos: { name: 'orange_menos', id: '1585371961083559946' },
  msj: { name: 'orange_mensaje', id: '1585401239687004292' },
  mensaje: { name: 'orange_mensaje', id: '1585401239687004292' },
  mercado: { name: 'orange_mercado', id: '1585401525268779018' },
  mitadestrella: { name: 'orange_mitadestrella', id: '1585401503504670731' },
  money: { name: 'orange_money', id: '1585401266844991558' },
  multa: { name: 'orange_multa', id: '1585401595015864331' },
  perfil: { name: 'orange_perfil', id: '1585401331487866972' },
  pin: { name: 'orange_pin', id: '1585371121773973638' },
  premio: { name: 'orange_premio', id: '1585371271007310055' },
  trofeo: { name: 'orange_premio', id: '1585371271007310055' },
  primer_puesto: { name: 'orange_primerpuesto', id: '1585372029555572881' },
  rating: { name: 'orange_rating', id: '1585401351435853884' },
  replican: { name: 'orange_replican', id: '1585401369957769447' },
  flechareplica: { name: 'orange_replican', id: '1585401369957769447' },
  roblox: { name: 'orange_roblox', id: '1585401391537721394' },
  rosa: { name: 'orange_rosa', id: '1585401411380838602' },
  saludo: { name: 'orange_saludo', id: '1585401683289055264' },
  segundopuesto: { name: 'orange_segundopuesto', id: '1585401440413814815' },
  shot: { name: 'orange_shot', id: '1585401458759565422' },
  ski: { name: 'orange_ski', id: '1585401478686838794' },
  tiempo: { name: 'orange_tiempo', id: '1585371415937421554' },
  tilde: { name: 'orange_tilde', id: '1585371394076844122' },
  triostar: { name: 'orange_triostar', id: '1585371185334452286' },
  trofeoalas: { name: 'orange_trofeoalas', id: '1585401572920131605' },
  warn: { name: 'orange_warn', id: '1585366453882716200' },

  // Flechas (nombres de emoji en Discord)
  flecha: { name: 'orangearrow', id: '1585371225444720690' },
  flechasabajo: { name: 'orangearrowsdown', id: '1585371249247260754' },

  // Aliases de UI
  lista: { name: 'orange_pin', id: '1585371121773973638' },
  gift: { name: 'orange_premio', id: '1585371271007310055' },
  anuncio: { name: 'orange_saludo', id: '1585401683289055264' },
  checkpoint: { name: 'orange_tilde', id: '1585371394076844122' },

  // Remaps: emojis que ya no existen en el lote nuevo → sustitutos
  cigarro: { name: 'orange_shot', id: '1585401458759565422' }, // era orange_cigarro → shot
  mochila: { name: 'orange_carpeta', id: '1585372158241017917' }, // era orange_mochila → carpeta
  skirojo: { name: 'orange_ski', id: '1585401478686838794' }, // era skirojo → ski
  herramental: { name: 'orange_llaves', id: '1585372224158703708' }, // era cielo_herramental → llaves
  staff: { name: 'orange_corona', id: '1585371910848516288' }, // era cielo_staff → corona
  staff_icon: { name: 'orange_corona', id: '1585371910848516288' },
  staff_badge: { name: 'orange_corona', id: '1585371910848516288' },
  stafftarjeta: { name: 'orange_corona', id: '1585371910848516288' },
  sombreroegresado: { name: 'orange_corona', id: '1585371910848516288' },
  egresado: { name: 'orange_corona', id: '1585371910848516288' },
  nivel: { name: 'orange_estrellas', id: '1585371081332756531', animated: true }, // era nivel → estrellas animadas

  // --- Animados ---
  a2alas: { name: 'orange_2alas', id: '1585401704994840727', animated: true },
  aalas: { name: 'orange_2alas', id: '1585401704994840727', animated: true },
  aboost: { name: 'orange_aboost', id: '1585405598374174801', animated: true },
  aflecha: { name: 'orange_aflecha', id: '1585401287296553162', animated: true },
  alerta: { name: 'orange_aflecha', id: '1585401287296553162', animated: true },
  abow2: { name: 'orange_bow2', id: '1585401307341267016', animated: true },
  abow: { name: 'orange_bow2', id: '1585401307341267016', animated: true },
  aconfeti: { name: 'orange_confeti', id: '1585401549880959186', animated: true },
  acargando: { name: 'orange_confeti', id: '1585401549880959186', animated: true },
  acoraexplota: { name: 'orange_coraexplota', id: '1585371165709443185', animated: true },
  acorarotacion: { name: 'orange_coraexplota', id: '1585371165709443185', animated: true },
  adinero: { name: 'orange_dinero', id: '1585401646052278323', animated: true },
  dinero: { name: 'orange_dinero', id: '1585401646052278323', animated: true },
  aestrellitas: { name: 'orange_estrellaanimada', id: '1585371205106671837', animated: true },
  aestrellas: { name: 'orange_estrellas', id: '1585371081332756531', animated: true },
  aestrellasbri: { name: 'orange_estrellas', id: '1585371081332756531', animated: true },
  aflorexplota: { name: 'orange_florexplota', id: '1585371143613718528', animated: true },
  aflotacoras: { name: 'orange_flotacoras', id: '1585372073914802308', animated: true },
  agirasoles: { name: 'orange_girasoles', id: '1585371058951950368', animated: true },
  amariposa2: { name: 'orange_mariposa2', id: '1585371038483751012', animated: true },
  amariposas: { name: 'orange_mariposas', id: '1585371352439988427', animated: true },
  anubes: { name: 'orange_nubes', id: '1585371102408872026', animated: true },
  anubes2: { name: 'orange_nubes', id: '1585371102408872026', animated: true },
  apunzantes: { name: 'orange_punzantes', id: '1585372051731128440', animated: true },
  abats: { name: 'orangebats', id: '1585371311075623013', animated: true },

  // Remaps animados eliminados del lote
  acoraflotando: { name: 'orange_flotacoras', id: '1585372073914802308', animated: true },
  acoraflotante: { name: 'orange_flotacoras', id: '1585372073914802308', animated: true },
  acoradibujo: { name: 'orange_flotacoras', id: '1585372073914802308', animated: true },
  afloral: { name: 'orange_girasoles', id: '1585371058951950368', animated: true },
  aflores: { name: 'orange_girasoles', id: '1585371058951950368', animated: true },
  atriocorazones: { name: 'orange_flotacoras', id: '1585372073914802308', animated: true },
  acajatilde: { name: 'orange_tilde', id: '1585371394076844122' }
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
