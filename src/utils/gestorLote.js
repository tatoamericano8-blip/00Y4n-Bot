/**
 * Lote 00Y4n — fila de usados en US 41.
 * No son acciones: cada auto es uno solo, con cartel, piso de oferta y papeles.
 * El cartel se mueve solo cada 5 minutos. El color de la imagen sale de BOLSA_DEGRADE.
 */
import { getFromDb, setInDb } from './database.js';
import { obtenerSaldo, agregarSaldo, restarSaldoExacto } from './gestorEconomia.js';
import { logger } from './logger.js';

export const TICK_MS = 5 * 60 * 1000;
export const LOTE_SIZE = 12;
export const PAGE_SIZE = 4;
export const MAX_GARAJE = 3;
export const PAPELES = 850;
export const OWNER_ROLE_ID = '1528877296977711256';

const PISO_KEY = 'lote:piso';
const PREV_KEY = 'lote:prev';
const CALOR_KEY = 'lote:calor';
const META_KEY = 'lote:meta';
const SEQ_KEY = 'lote:seq';
const DUENOS_KEY = 'lote:duenos';

const MODELOS = [
  { nombre: 'Honda Civic', clase: 'sedán', base: 62000 },
  { nombre: 'Toyota Corolla', clase: 'sedán', base: 64000 },
  { nombre: 'Toyota Camry', clase: 'sedán', base: 78000 },
  { nombre: 'Honda Accord', clase: 'sedán', base: 80000 },
  { nombre: 'Nissan Altima', clase: 'sedán', base: 52000 },
  { nombre: 'Hyundai Elantra', clase: 'sedán', base: 46000 },
  { nombre: 'Mazda 3', clase: 'sedán', base: 58000 },
  { nombre: 'Volkswagen Jetta', clase: 'sedán', base: 44000 },
  { nombre: 'Chevrolet Malibu', clase: 'sedán', base: 50000 },
  { nombre: 'Ford Fusion', clase: 'sedán', base: 42000 },
  { nombre: 'Nissan Sentra', clase: 'sedán', base: 40000 },
  { nombre: 'Hyundai Sonata', clase: 'sedán', base: 54000 },
  { nombre: 'Kia K5', clase: 'sedán', base: 56000 },
  { nombre: 'Lexus ES', clase: 'sedán', base: 132000 },
  { nombre: 'Mercedes C300', clase: 'sedán', base: 128000 },
  { nombre: 'Audi A4', clase: 'sedán', base: 126000 },
  { nombre: 'BMW 330i', clase: 'sedán', base: 124000 },
  { nombre: 'Tesla Model 3', clase: 'sedán', base: 176000 },
  { nombre: 'Honda Fit', clase: 'hatch', base: 32000 },
  { nombre: 'Kia Soul', clase: 'hatch', base: 36000 },
  { nombre: 'Toyota Prius', clase: 'hatch', base: 68000 },
  { nombre: 'Volkswagen Golf', clase: 'hatch', base: 60000 },
  { nombre: 'Mini Cooper', clase: 'hatch', base: 74000 },
  { nombre: 'Mazda MX-5', clase: 'coupé', base: 86000 },
  { nombre: 'Dodge Charger', clase: 'coupé', base: 96000 },
  { nombre: 'Dodge Challenger', clase: 'coupé', base: 108000 },
  { nombre: 'Chevrolet Camaro', clase: 'coupé', base: 112000 },
  { nombre: 'Ford Mustang', clase: 'coupé', base: 118000 },
  { nombre: 'Nissan Frontier', clase: 'pickup', base: 88000 },
  { nombre: 'Ford Ranger', clase: 'pickup', base: 98000 },
  { nombre: 'Chevrolet Colorado', clase: 'pickup', base: 102000 },
  { nombre: 'Chevrolet Silverado', clase: 'pickup', base: 136000 },
  { nombre: 'GMC Sierra', clase: 'pickup', base: 146000 },
  { nombre: 'Ford F-150', clase: 'pickup', base: 148000 },
  { nombre: 'Toyota Tacoma', clase: 'pickup', base: 152000 },
  { nombre: 'Ram 1500', clase: 'pickup', base: 154000 },
  { nombre: 'Chevrolet Trax', clase: 'SUV', base: 48000 },
  { nombre: 'Jeep Compass', clase: 'SUV', base: 70000 },
  { nombre: 'Ford Escape', clase: 'SUV', base: 72000 },
  { nombre: 'Chevrolet Equinox', clase: 'SUV', base: 74000 },
  { nombre: 'Kia Sportage', clase: 'SUV', base: 76000 },
  { nombre: 'Hyundai Tucson', clase: 'SUV', base: 78000 },
  { nombre: 'Nissan Rogue', clase: 'SUV', base: 82000 },
  { nombre: 'Volkswagen Tiguan', clase: 'SUV', base: 84000 },
  { nombre: 'Subaru Forester', clase: 'SUV', base: 86000 },
  { nombre: 'Subaru Outback', clase: 'SUV', base: 90000 },
  { nombre: 'Mazda CX-5', clase: 'SUV', base: 92000 },
  { nombre: 'Honda CR-V', clase: 'SUV', base: 98000 },
  { nombre: 'Toyota RAV4', clase: 'SUV', base: 104000 },
  { nombre: 'Ford Explorer', clase: 'SUV', base: 112000 },
  { nombre: 'Honda Pilot', clase: 'SUV', base: 118000 },
  { nombre: 'Toyota Highlander', clase: 'SUV', base: 122000 },
  { nombre: 'Jeep Grand Cherokee', clase: 'SUV', base: 128000 },
  { nombre: 'Ford Bronco', clase: 'SUV', base: 134000 },
  { nombre: 'Toyota 4Runner', clase: 'SUV', base: 136000 },
  { nombre: 'Acura MDX', clase: 'SUV', base: 138000 },
  { nombre: 'Jeep Wrangler', clase: 'SUV', base: 142000 },
  { nombre: 'Lexus RX', clase: 'SUV', base: 158000 },
  { nombre: 'Chevrolet Tahoe', clase: 'SUV', base: 168000 },
  { nombre: 'Tesla Model Y', clase: 'SUV', base: 172000 },
  { nombre: 'Dodge Grand Caravan', clase: 'van', base: 38000 },
  { nombre: 'Chrysler Pacifica', clase: 'van', base: 70000 },
  { nombre: 'Honda Odyssey', clase: 'van', base: 96000 },
  { nombre: 'Toyota Sienna', clase: 'van', base: 98000 }
];

const NOTAS = [
  { texto: 'Un solo dueño', firme: 0.93 },
  { texto: 'Service al día', firme: 0.91 },
  { texto: 'Título limpio', firme: 0.92 },
  { texto: 'Llantas nuevas', firme: 0.9 },
  { texto: 'Interior impecable', firme: 0.91 },
  { texto: 'Muchos dueños', firme: 0.8 },
  { texto: 'Olor a cigarrillo', firme: 0.82 },
  { texto: 'Golpe en el paragolpes', firme: 0.76 },
  { texto: 'Luz de airbag', firme: 0.74 },
  { texto: 'Viene de subasta', firme: 0.72 }
];

const COLORES = ['blanco', 'negro', 'gris', 'azul', 'rojo', 'verde', 'plateado', 'beige'];

function garajeKey(userId) {
  return `lote:garaje:${String(userId)}`;
}

export function formatPlata(n) {
  const v = Math.round(Number(n) || 0);
  return `$${v.toLocaleString('es-AR')}`;
}

function redondo(n) {
  return Math.max(8000, Math.round(Number(n) / 50) * 50);
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function elegir(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function titulo(car) {
  return `${car.anio} ${car.modelo}`;
}

export function justoDe(car, calor = 0) {
  const anioF = 0.7 + (Number(car.anio) - 2009) * 0.03;
  const millasF = 1 - Math.min(0.4, Number(car.millas) / 380000);
  const c = 1 + clamp(Number(calor) || 0, -0.14, 0.14);
  return redondo(Number(car.base) * anioF * millasF * c);
}

function valorReventa(car, calor) {
  const firme = Number(car.firme) || 0.85;
  const factor = 0.7 + firme * 0.22;
  return redondo(justoDe(car, calor) * factor);
}

let chain = Promise.resolve();
function enSerie(fn) {
  const run = chain.then(() => fn());
  chain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function siguienteId(existentes) {
  let seq = Number(await getFromDb(SEQ_KEY, 1800)) || 1800;
  let id = '';
  do {
    seq += 1;
    id = String(seq);
  } while (existentes.has(id));
  await setInDb(SEQ_KEY, seq);
  return id;
}

async function fabricar(existentes) {
  const modelo = elegir(MODELOS);
  const nota = elegir(NOTAS);
  const anio = 2010 + Math.floor(Math.random() ** 0.75 * 14);
  const edad = Math.max(1, 2024 - anio);
  const millas = Math.round((6000 + edad * (8000 + Math.random() * 12000)) / 100) * 100;
  const car = {
    id: await siguienteId(existentes),
    modelo: modelo.nombre,
    clase: modelo.clase,
    base: modelo.base,
    anio,
    millas,
    color: elegir(COLORES),
    nota: nota.texto,
    firme: nota.firme,
    ruedas: 0
  };
  const justo = justoDe(car, 0);
  car.justo = justo;
  car.pedido = redondo(justo * (0.98 + Math.random() * 0.08));
  car.piso = Math.min(car.pedido, redondo(car.pedido * nota.firme));
  return car;
}

async function leerPiso() {
  const data = await getFromDb(PISO_KEY, null);
  return Array.isArray(data) ? data : [];
}

async function guardarPiso(cars) {
  await setInDb(PISO_KEY, cars);
}

async function ensurePisoInner() {
  let cars = await leerPiso();
  cars = cars.filter((c) => c && c.id && c.modelo && c.pedido);
  const ids = new Set(cars.map((c) => String(c.id)));
  let llegaron = [];
  while (cars.length < LOTE_SIZE) {
    const nuevo = await fabricar(ids);
    ids.add(nuevo.id);
    cars.push(nuevo);
    llegaron.push(nuevo);
  }
  if (cars.length > LOTE_SIZE) cars = cars.slice(0, LOTE_SIZE);
  await guardarPiso(cars);
  return { cars, llegaron };
}

async function getCalor() {
  const data = await getFromDb(CALOR_KEY, null);
  return data && typeof data === 'object' ? data : {};
}

async function getGarajeInner(userId) {
  const data = await getFromDb(garajeKey(userId), null);
  return Array.isArray(data) ? data : [];
}

async function guardarGaraje(userId, cars) {
  const uid = String(userId);
  await setInDb(garajeKey(uid), cars);
  const duenos = await getFromDb(DUENOS_KEY, []);
  const lista = Array.isArray(duenos) ? duenos.map(String) : [];
  if (cars.length && !lista.includes(uid)) {
    lista.push(uid);
    await setInDb(DUENOS_KEY, lista);
  }
  if (!cars.length && lista.includes(uid)) {
    await setInDb(
      DUENOS_KEY,
      lista.filter((id) => id !== uid)
    );
  }
}

function moverCartel(car, calor) {
  const c = calor[car.modelo] || 0;
  const justo = justoDe(car, c);
  let pedido = Number(car.pedido) + (justo - Number(car.pedido)) * 0.35;
  const sit = car.ruedas >= 2 ? Math.min(0.18, (car.ruedas - 1) * 0.02) : 0;
  pedido = redondo(pedido * (1 - sit));
  pedido = clamp(pedido, redondo(justo * 0.62), redondo(justo * 1.12));
  const piso = Math.min(pedido, redondo(pedido * (Number(car.firme) || 0.85)));
  return { pedido, piso, justo };
}

export function tickLote() {
  return enSerie(async () => {
    const { cars } = await ensurePisoInner();
    const prev = {};
    for (const car of cars) prev[car.id] = car.pedido;
    await setInDb(PREV_KEY, prev);

    const calor = await getCalor();
    const modelos = new Set(cars.map((c) => c.modelo));
    for (const nombre of modelos) {
      const actual = Number(calor[nombre]) || 0;
      calor[nombre] = clamp(actual * 0.9 + (Math.random() - 0.5) * 0.04, -0.14, 0.14);
    }
    await setInDb(CALOR_KEY, calor);

    const events = [];
    const quedan = [];
    for (const car of cars) {
      car.ruedas = (Number(car.ruedas) || 0) + 1;
      const antes = prev[car.id];
      const next = moverCartel(car, calor);
      car.pedido = next.pedido;
      car.piso = next.piso;
      car.justo = next.justo;

      const barato = car.pedido < car.justo * 0.9;
      const seVa = (barato && Math.random() < 0.2) || Math.random() < 0.05;
      if (seVa) {
        events.push({
          tipo: 'sefue',
          id: car.id,
          titulo: titulo(car),
          razon: barato ? 'Alguien lo llevó' : 'El dueño lo retiró',
          pedido: antes
        });
        continue;
      }
      if (antes && car.pedido <= antes - 1000) {
        events.push({ tipo: 'bajo', id: car.id, titulo: titulo(car), de: antes, a: car.pedido });
      } else if (antes && car.pedido >= antes + 1000) {
        events.push({ tipo: 'subio', id: car.id, titulo: titulo(car), de: antes, a: car.pedido });
      }
      quedan.push(car);
    }

    const ids = new Set(quedan.map((c) => String(c.id)));
    while (quedan.length < LOTE_SIZE) {
      const nuevo = await fabricar(ids);
      ids.add(nuevo.id);
      quedan.push(nuevo);
      events.push({
        tipo: 'llego',
        id: nuevo.id,
        titulo: titulo(nuevo),
        pedido: nuevo.pedido,
        nota: nuevo.nota
      });
    }

    await guardarPiso(quedan);

    const duenos = await getFromDb(DUENOS_KEY, []);
    for (const uid of Array.isArray(duenos) ? duenos : []) {
      const garage = await getGarajeInner(uid);
      if (!garage.length) continue;
      let dirty = false;
      for (const car of garage) {
        const valor = valorReventa(car, Number(calor[car.modelo]) || 0);
        if (valor !== car.valor) {
          car.valor = valor;
          dirty = true;
        }
      }
      if (dirty) await setInDb(garajeKey(uid), garage);
    }

    const recorte = events.slice(0, 8);
    await setInDb(META_KEY, { lastTick: Date.now(), events: recorte });
    return { cars: quedan, events: recorte };
  });
}

export function vistaPiso() {
  return enSerie(async () => {
    const { cars } = await ensurePisoInner();
    const prev = await getFromDb(PREV_KEY, {});
    return { cars, prev: prev && typeof prev === 'object' ? prev : {} };
  });
}

export function vistaGaraje(userId) {
  return enSerie(() => getGarajeInner(userId));
}

export function vistaPizarra() {
  return enSerie(async () => {
    await ensurePisoInner();
    const meta = await getFromDb(META_KEY, null);
    return {
      events: Array.isArray(meta?.events) ? meta.events : [],
      lastTick: meta?.lastTick || null
    };
  });
}

async function cobrar(userId, total, motivo) {
  return restarSaldoExacto(userId, total, { tipo: 'EGRESO', motivo });
}

function tomarAuto(cars, id) {
  const limpio = String(id || '').replace('#', '').trim();
  const idx = cars.findIndex((c) => String(c.id) === limpio);
  if (idx < 0) return null;
  const [car] = cars.splice(idx, 1);
  return car;
}

export function ofertar(userId, id, monto) {
  return enSerie(async () => {
    const offer = Math.round(Number(monto));
    if (!Number.isFinite(offer) || offer < 1000) {
      return { ok: false, error: 'La oferta tiene que ser un número de plata.' };
    }
    const { cars } = await ensurePisoInner();
    const car = cars.find((c) => String(c.id) === String(id || '').replace('#', '').trim());
    if (!car) return { ok: false, error: 'Ese auto ya no está en la fila.' };
    if (offer > car.pedido) {
      return {
        ok: false,
        error: `El cartel de **#${car.id}** dice ${formatPlata(car.pedido)}. Una oferta tiene que ser menor. Si querés pagar el cartel, usá \`/lote llevar\`.`
      };
    }
    const garage = await getGarajeInner(userId);
    if (garage.length >= MAX_GARAJE) {
      return { ok: false, error: `En el garaje entran ${MAX_GARAJE} autos. Soltá uno con \`/lote soltar\` antes de llevar otro.` };
    }
    if (offer < car.piso * 0.88) {
      return { ok: false, error: `Por **#${car.id}** esa oferta ni la miran. El ${titulo(car)} sigue en la fila.` };
    }
    if (offer < car.piso) {
      return {
        ok: false,
        contra: car.piso,
        error: `No llega. Si subís a **${formatPlata(car.piso)}** por el **#${car.id}**, lo piensan. Papeles aparte: ${formatPlata(PAPELES)}.`
      };
    }

    const total = offer + PAPELES;
    const pago = await cobrar(userId, total, `Lote oferta #${car.id} ${titulo(car)}`);
    if (!pago.ok) {
      const saldo = await obtenerSaldo(userId);
      return {
        ok: false,
        error: `No alcanza. La oferta es ${formatPlata(offer)} más ${formatPlata(PAPELES)} de papeles (${formatPlata(total)}). Tenés ${formatPlata(saldo)}.`
      };
    }

    const fresco = await leerPiso();
    const sacado = tomarAuto(fresco, car.id);
    if (!sacado) {
      await agregarSaldo(userId, total, { tipo: 'INGRESO', motivo: `Lote reintegro #${car.id}` });
      return { ok: false, error: 'Se fue mientras cerrabas la oferta. Te devolví la plata.' };
    }
    await guardarPiso(fresco);
    const calor = await getCalor();
    const propio = {
      ...sacado,
      pagado: total,
      valor: valorReventa(sacado, Number(calor[sacado.modelo]) || 0)
    };
    garage.push(propio);
    await guardarGaraje(userId, garage);
    const reposicion = await fabricar(new Set(fresco.map((c) => String(c.id))));
    fresco.push(reposicion);
    await guardarPiso(fresco);
    return { ok: true, car: propio, offer, papeles: PAPELES, total, saldo: pago.saldo };
  });
}

export function llevar(userId, id) {
  return enSerie(async () => {
    const { cars } = await ensurePisoInner();
    const car = cars.find((c) => String(c.id) === String(id || '').replace('#', '').trim());
    if (!car) return { ok: false, error: 'Ese auto ya no está en la fila.' };
    const garage = await getGarajeInner(userId);
    if (garage.length >= MAX_GARAJE) {
      return { ok: false, error: `En el garaje entran ${MAX_GARAJE} autos. Soltá uno con \`/lote soltar\` antes de llevar otro.` };
    }
    const total = car.pedido + PAPELES;
    const pago = await cobrar(userId, total, `Lote cartel #${car.id} ${titulo(car)}`);
    if (!pago.ok) {
      const saldo = await obtenerSaldo(userId);
      return {
        ok: false,
        error: `No alcanza para el cartel. Son ${formatPlata(car.pedido)} más ${formatPlata(PAPELES)} de papeles (${formatPlata(total)}). Tenés ${formatPlata(saldo)}.`
      };
    }
    const fresco = await leerPiso();
    const sacado = tomarAuto(fresco, car.id);
    if (!sacado) {
      await agregarSaldo(userId, total, { tipo: 'INGRESO', motivo: `Lote reintegro #${car.id}` });
      return { ok: false, error: 'Alguien se lo llevó primero. Te devolví la plata.' };
    }
    await guardarPiso(fresco);
    const calor = await getCalor();
    const propio = {
      ...sacado,
      pagado: total,
      valor: valorReventa(sacado, Number(calor[sacado.modelo]) || 0)
    };
    garage.push(propio);
    await guardarGaraje(userId, garage);
    const reposicion = await fabricar(new Set(fresco.map((c) => String(c.id))));
    fresco.push(reposicion);
    await guardarPiso(fresco);
    return { ok: true, car: propio, papeles: PAPELES, total, saldo: pago.saldo };
  });
}

export function soltar(userId, id) {
  return enSerie(async () => {
    const garage = await getGarajeInner(userId);
    const limpio = String(id || '').replace('#', '').trim();
    const idx = garage.findIndex((c) => String(c.id) === limpio);
    if (idx < 0) return { ok: false, error: 'Ese auto no está en tu garaje.' };
    const [car] = garage.splice(idx, 1);
    const calor = await getCalor();
    const valor = valorReventa(car, Number(calor[car.modelo]) || 0);
    car.valor = valor;
    const saldo = await agregarSaldo(userId, valor, {
      tipo: 'INGRESO',
      motivo: `Lote venta #${car.id} ${titulo(car)}`
    });
    await guardarGaraje(userId, garage);
    return { ok: true, car, valor, pagado: Number(car.pagado) || 0, saldo };
  });
}

let tickStarted = false;
export function startLoteTicker() {
  if (tickStarted) return;
  tickStarted = true;
  ensurePisoInner().catch((e) => logger.warn('[lote] ensure:', e.message));
  setInterval(() => {
    tickLote().catch((e) => logger.warn('[lote] tick:', e.message));
  }, TICK_MS);
  try {
    logger.info('[lote] Fila de usados iniciada (cada 5 min)');
  } catch (_) {}
}
