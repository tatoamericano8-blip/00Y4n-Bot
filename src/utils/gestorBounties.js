import { getFromDb, setInDb } from './database.js';

const KEY = 'bounties:00y4n';

async function leer() {
  const data = await getFromDb(KEY, { activos: {}, historial: [] });
  if (!data || typeof data !== 'object') return { activos: {}, historial: [] };
  if (!data.activos || typeof data.activos !== 'object') data.activos = {};
  if (!Array.isArray(data.historial)) data.historial = [];
  return data;
}

async function guardar(data) {
  await setInDb(KEY, data);
}

export async function obtenerBountyActivo(usuarioId) {
  const data = await leer();
  return data.activos[String(usuarioId)] || null;
}

export async function guardarBountyActivo(bounty) {
  const data = await leer();
  data.activos[String(bounty.usuarioId)] = bounty;
  await guardar(data);
  return bounty;
}

export async function cerrarBountyActivo(usuarioId, patch) {
  const data = await leer();
  const id = String(usuarioId);
  const actual = data.activos[id];
  if (!actual || actual.estado !== 'ACTIVO') return null;
  const cerrado = { ...actual, ...patch, estado: patch.estado || 'PAGADO' };
  delete data.activos[id];
  data.historial.unshift(cerrado);
  data.historial = data.historial.slice(0, 80);
  await guardar(data);
  return cerrado;
}
