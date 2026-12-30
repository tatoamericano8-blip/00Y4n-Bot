import {
  ChannelType,
  OverwriteType,
  PermissionFlagsBits,
  PermissionsBitField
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

function negarVista(allow, deny) {
  const permitido = new PermissionsBitField(allow);
  const denegado = new PermissionsBitField(deny);
  permitido.remove(VER);
  denegado.add(VER);
  return { allow: permitido.bitfield, deny: denegado.bitfield };
}

function permitirVista(allow, deny) {
  const permitido = new PermissionsBitField(allow);
  const denegado = new PermissionsBitField(deny);
  permitido.add(VER);
  denegado.remove(VER);
  return { allow: permitido.bitfield, deny: denegado.bitfield };
}

export function serializarOverwrites(channel) {
  return [...channel.permissionOverwrites.cache.values()].map((ow) => ({
    id: ow.id,
    type: ow.type,
    allow: ow.allow.bitfield.toString(),
    deny: ow.deny.bitfield.toString()
  }));
}

/** Niega Ver canal a quien lo ve. El bot conserva la vista para poder devolverla. */
export function overwritesBloqueados(channel, guild, botId) {
  const mapa = new Map();
  for (const ow of channel.permissionOverwrites.cache.values()) {
    mapa.set(ow.id, {
      id: ow.id,
      type: ow.type,
      allow: ow.allow.bitfield,
      deny: ow.deny.bitfield
    });
  }

  const negarRol = (id) => {
    const prev = mapa.get(id) || { id, type: OverwriteType.Role, allow: 0n, deny: 0n };
    const bits = negarVista(prev.allow, prev.deny);
    mapa.set(id, { id, type: OverwriteType.Role, allow: bits.allow, deny: bits.deny });
  };

  negarRol(guild.id);
  for (const role of guild.roles.cache.values()) {
    if (role.id === guild.id) continue;
    const prev = mapa.get(role.id);
    const ve =
      role.permissions.has(VER) ||
      role.permissions.has(PermissionFlagsBits.Administrator) ||
      (prev && new PermissionsBitField(prev.allow).has(VER));
    if (ve) negarRol(role.id);
  }

  for (const [id, ow] of [...mapa.entries()]) {
    if (ow.type !== OverwriteType.Member || id === botId) continue;
    if (!new PermissionsBitField(ow.allow).has(VER)) continue;
    const bits = negarVista(ow.allow, ow.deny);
    mapa.set(id, { id, type: OverwriteType.Member, allow: bits.allow, deny: bits.deny });
  }

  const bot = mapa.get(botId) || { id: botId, type: OverwriteType.Member, allow: 0n, deny: 0n };
  const botBits = permitirVista(bot.allow, bot.deny);
  mapa.set(botId, {
    id: botId,
    type: OverwriteType.Member,
    allow: botBits.allow,
    deny: botBits.deny
  });

  return [...mapa.values()];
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
    if (!canal || typeof canal.permissionOverwrites?.set !== 'function') {
      ausentes.push(id);
      continue;
    }
    preparados.push({
      canal,
      channelId: canal.id,
      nombre: canal.name || id,
      categoria: canal.type === ChannelType.GuildCategory,
      overwrites: serializarOverwrites(canal)
    });
  }

  return { preparados, ausentes };
}

export function datosGuardados(preparados) {
  return preparados.map((item) => ({
    channelId: item.channelId,
    nombre: item.nombre,
    categoria: item.categoria,
    overwrites: item.overwrites
  }));
}

export async function aplicarBloqueo(guild, botId, preparados) {
  const ordenados = [
    ...preparados.filter((item) => !item.categoria),
    ...preparados.filter((item) => item.categoria)
  ];
  const fallos = [];
  let bloqueados = 0;

  for (const item of ordenados) {
    try {
      const nuevos = overwritesBloqueados(item.canal, guild, botId);
      await item.canal.permissionOverwrites.set(nuevos, RAZON_BLOQUEO);
      bloqueados += 1;
    } catch (error) {
      fallos.push(`${item.nombre}: ${error?.message || error}`);
    }
    await pausa(350);
  }

  return { bloqueados, fallos };
}

export async function restaurarCanales(guild, guardados) {
  const lista = [...guardados].sort((a, b) => Number(a.categoria) - Number(b.categoria));
  const fallos = [];
  let devueltos = 0;

  for (const item of lista) {
    const canal = await canalDe(guild, item.channelId);
    if (!canal || typeof canal.permissionOverwrites?.set !== 'function') {
      fallos.push(`${item.nombre || item.channelId}: el canal ya no está`);
      continue;
    }
    try {
      await canal.permissionOverwrites.set(
        (item.overwrites || []).map((ow) => ({
          id: ow.id,
          type: ow.type,
          allow: BigInt(ow.allow || '0'),
          deny: BigInt(ow.deny || '0')
        })),
        RAZON_RESTAURAR
      );
      devueltos += 1;
    } catch (error) {
      fallos.push(`${canal.name || item.channelId}: ${error?.message || error}`);
    }
    await pausa(350);
  }

  return { devueltos, fallos };
}
