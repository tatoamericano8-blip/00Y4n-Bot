import {
  ChannelType,
  OverwriteType,
  PermissionFlagsBits
} from 'discord.js';

const VER = PermissionFlagsBits.ViewChannel;

/** Canales del revamp. Se ocultan. No se borran. */
export const CANALES_REVAMP = [
  '1524918723926822972',
  '1516590524725989437',
  '1540355602704764968',
  '1578078830835400934',
  '1501732514320875580',
  '1506437861862543542',
  '1528928307066962101',
  '1506437961019953223',
  '1501739933495201925',
  '1587509366536413397',
  '1508577061646766272',
  '1452056353567801529',
  '1582453786650214530',
  '1452644461745148049',
  '1491248427085070548',
  '1521266083338653837',
  '1535464924044599448',
  '1558311079560347658',
  '1529175493029531738',
  '1578147559971495978',
  '1451939726230683751',
  '1451939726230683753',
  '1505615426305130657',
  '1452010392200151071',
  '1452015810607583253',
  '1496992035343958188',
  '1567324411529400420',
  '1451939726230683752',
  '1515851188204212294',
  '1517326557247705159',
  '1517173814595948635',
  '1528869886971871354',
  '1451942817403371722',
  '1568397523482316941',
  '1451942721722777680',
  '1451943968769179679',
  '1452012910514667590',
  '1451942179877687399',
  '1517707574642868314',
  '1574577891889385613',
  '1579988676392521781',
  '1584353309542715532',
  '1584573515347267704',
  '1584571390055551119',
  '1584578826552344606',
  '1587510481214636165',
  '1584578494623387648',
  '1584578671929204897'
];

const RAZON_BLOQUEO = 'Revamp 00Y4n: bloquear la vista. El canal no se elimina.';
const RAZON_RESTAURAR = 'Revamp 00Y4n: devolver la vista de los canales.';

function estadoVista(ow) {
  if (!ow) return 'neutral';
  if (ow.allow?.has?.(VER) || (ow.allow?.bitfield & VER) === VER) return 'allow';
  if (ow.deny?.has?.(VER) || (ow.deny?.bitfield & VER) === VER) return 'deny';
  return 'neutral';
}

/** Solo los que hoy pueden ver. No incluye roles que ya no ven, ni administradores. */
export function objetivosDeVista(channel, guild) {
  const objetivos = new Map();
  const sumar = (id, type, ow) => {
    if (!id || objetivos.has(id)) return;
    objetivos.set(id, {
      id,
      type,
      existia: Boolean(ow),
      vista: estadoVista(ow)
    });
  };

  const everyoneOw = channel.permissionOverwrites.cache.get(guild.id);
  if (estadoVista(everyoneOw) !== 'deny') {
    sumar(guild.id, OverwriteType.Role, everyoneOw);
  }

  for (const role of guild.roles.cache.values()) {
    if (role.id === guild.id) continue;
    if (role.permissions?.has?.(PermissionFlagsBits.Administrator)) continue;
    const ow = channel.permissionOverwrites.cache.get(role.id);
    if (estadoVista(ow) === 'deny') continue;
    const elRolDaVista = Boolean(role.permissions?.has?.(VER));
    const elCanalDaVista = estadoVista(ow) === 'allow';
    if (elRolDaVista || elCanalDaVista) sumar(role.id, OverwriteType.Role, ow);
  }

  for (const ow of channel.permissionOverwrites.cache.values()) {
    if (ow.type !== OverwriteType.Member) continue;
    if (estadoVista(ow) !== 'allow') continue;
    sumar(ow.id, OverwriteType.Member, ow);
  }

  return [...objetivos.values()];
}

function pausa(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function canalDe(guild, id) {
  return guild.channels.fetch(id).catch(() => null);
}

export async function prepararCanales(guild) {
  await guild.roles.fetch().catch(() => null);
  const preparados = [];
  const ausentes = [];

  for (const id of CANALES_REVAMP) {
    const canal = await canalDe(guild, id);
    if (!canal?.permissionOverwrites?.edit) {
      ausentes.push(id);
      continue;
    }
    preparados.push({
      canal,
      channelId: canal.id,
      nombre: canal.name || id,
      categoria: canal.type === ChannelType.GuildCategory,
      cambios: objetivosDeVista(canal, guild)
    });
  }

  return { preparados, ausentes };
}

export function datosGuardados(preparados) {
  return preparados.map((item) => ({
    channelId: item.channelId,
    nombre: item.nombre,
    categoria: item.categoria,
    cambios: item.cambios
  }));
}

async function negarSoloVista(canal, cambio) {
  await canal.permissionOverwrites.edit(
    cambio.id,
    { ViewChannel: false },
    { type: cambio.type, reason: RAZON_BLOQUEO }
  );
}

async function devolverSoloVista(canal, cambio) {
  if (!cambio.existia) {
    const ow = canal.permissionOverwrites.cache.get(cambio.id);
    const soloLaVista = ow && ow.allow.bitfield === 0n && ow.deny.bitfield === VER;
    if (soloLaVista) {
      await canal.permissionOverwrites.delete(cambio.id, RAZON_RESTAURAR);
      return;
    }
  }
  const valor = cambio.vista === 'allow' ? true : cambio.vista === 'deny' ? false : null;
  await canal.permissionOverwrites.edit(
    cambio.id,
    { ViewChannel: valor },
    { type: cambio.type, reason: RAZON_RESTAURAR }
  );
}

export async function aplicarBloqueo(_guild, _botId, preparados) {
  const ordenados = [
    ...preparados.filter((item) => !item.categoria),
    ...preparados.filter((item) => item.categoria)
  ];
  const fallos = [];
  let bloqueados = 0;

  for (const item of ordenados) {
    try {
      for (const cambio of item.cambios || []) {
        await negarSoloVista(item.canal, cambio);
      }
      bloqueados += 1;
    } catch (error) {
      fallos.push(`${item.nombre}: ${error?.message || error}`);
    }
    await pausa(250);
  }

  return { bloqueados, fallos };
}

export async function restaurarCanales(guild, guardados) {
  const lista = [...guardados].sort((a, b) => Number(a.categoria) - Number(b.categoria));
  const fallos = [];
  let devueltos = 0;

  for (const item of lista) {
    const canal = await canalDe(guild, item.channelId);
    if (!canal?.permissionOverwrites?.edit) {
      fallos.push(`${item.nombre || item.channelId}: el canal ya no está`);
      continue;
    }
    try {
      if (item.overwrites?.length && !item.cambios?.length) {
        await canal.permissionOverwrites.set(
          item.overwrites.map((ow) => ({
            id: ow.id,
            type: ow.type,
            allow: BigInt(ow.allow || '0'),
            deny: BigInt(ow.deny || '0')
          })),
          RAZON_RESTAURAR
        );
      } else {
        for (const cambio of item.cambios || []) {
          await devolverSoloVista(canal, cambio);
        }
      }
      devueltos += 1;
    } catch (error) {
      fallos.push(`${canal.name || item.channelId}: ${error?.message || error}`);
    }
    await pausa(250);
  }

  return { devueltos, fallos };
}
