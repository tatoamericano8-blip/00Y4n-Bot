import instructivo from './instructivo.js';
import reglasDiscord from './reglasDiscord.js';
import serverTienda from './serverTienda.js';
import faq from './faq.js';
import roleplayManejo from './roleplayManejo.js';
import guiaRoleplay from './guiaRoleplay.js';
import guiaCarmeet from './guiaCarmeet.js';
import chatRoleplay from './chatRoleplay.js';
import staffInfo from './staffInfo.js';
import departamentosStaff from './departamentosStaff.js';
import cuotaRequisitos from './cuotaRequisitos.js';
import checkpoint from './checkpoint.js';
import altoComandoInfo from './altoComandoInfo.js';
import serviciosPublicosInfo from './serviciosPublicosInfo.js';
import serviciosPublicosSoporte from './serviciosPublicosSoporte.js';
import serviciosPublicosBienvenida from './serviciosPublicosBienvenida.js';
import serviciosPublicosFaq from './serviciosPublicosFaq.js';
import serviciosPublicosDeptoPolicial from './serviciosPublicosDeptoPolicial.js';
import serviciosPublicosSignCalls from './serviciosPublicosSignCalls.js';
import sorteos from './sorteos.js';
import alianzas from './alianzas.js';
import vehiculosRestringidos from './vehiculosRestringidos.js';
import panelTickets from './panelTickets.js';
import mapaRoleplayEspecial from './mapaRoleplayEspecial.js';
import entrenamientoJunior from './entrenamientoJunior.js';
import normasSesiones from './normasSesiones.js';
import verificacionBloxlink from './verificacionBloxlink.js';

/** @type {Array<{ id: string, label: string, description?: string, build: Function }>} */
export const EMBED_PRESETS = [
  instructivo,
  reglasDiscord,
  serverTienda,
  faq,
  
  roleplayManejo,
  guiaRoleplay,
  guiaCarmeet,
  chatRoleplay,

  staffInfo,
  departamentosStaff,
  cuotaRequisitos,
  checkpoint,
  altoComandoInfo,
  serviciosPublicosInfo,
  serviciosPublicosSoporte,
  serviciosPublicosBienvenida,
  serviciosPublicosFaq,
  serviciosPublicosDeptoPolicial,
  serviciosPublicosSignCalls,
  sorteos,
  alianzas,
  vehiculosRestringidos,
  panelTickets,
  mapaRoleplayEspecial,
  entrenamientoJunior,
  normasSesiones,
  verificacionBloxlink
];

export function getPreset(id) {
  return EMBED_PRESETS.find((p) => p.id === id) || null;
}

export function listPresetChoices() {
  // Discord acepta 25 opciones. El mapa queda fuera del menú para que entre la cuota.
  const fueraDelMenu = new Set(['mapa_roleplay_especial', 'instructivo']);
  const todos = EMBED_PRESETS
    .filter((p) => !fueraDelMenu.has(p.id))
    .map((p) => ({
      name: String(p.label || p.id).slice(0, 100),
      value: p.id
    }));
  const cuota = todos.filter((c) => c.value === 'cuota_requisitos');
  const resto = todos.filter((c) => c.value !== 'cuota_requisitos');
  return [...cuota, ...resto].slice(0, 25);
}
