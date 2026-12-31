import { EmbedBuilder } from 'discord.js';
import Staff from '../../models/Staff.js';
import StaffLog from '../../models/StaffLog.js';
import StaffTrainingApplication from '../../models/StaffTrainingApplication.js';
import { logger } from './logger.js';
import { programarRefreshClasificacion } from './clasificacionStaffLive.js';

const ROL_APRENDIZ = '1525910197934100510';
const CANAL_LOG = '1505015805891579934';
const DIAS = 14;
const MS_DIA = 24 * 60 * 60 * 1000;

const ROLES_A_QUITAR = [
  '1512120103771050005',
  '1532459272690991318',
  '1528870664612614184',
  '1528064574727786506',
  '1452684893850177587',
  '1459387617484472644',
  '1523815697329684610',
  '1528873980797390918',
  '1528873412410216700',
  '1528870731629465752',
  '1528871575581884477',
  '1523834523077447811',
  '1498822180920889436',
  '1511139104912441434',
  '1525910197934100510',
  '1528871157057454090',
  '1532457181696364544',
  '1532457243315011806',
  '1532457348818272506'
];

export async function revisarPlazoAprendices(client) {
  let sacados = 0;
  for (const guild of client.guilds.cache.values()) {
    if (!guild.roles.cache.has(ROL_APRENDIZ)) continue;
    const staffs = await Staff.find({ guildId: guild.id, estado: 'ACTIVO' }).lean(false);
    for (const staff of staffs) {
      const hecho = await revisarUno(client, guild, staff);
      if (hecho) sacados += 1;
    }
    if (sacados) {
      try { programarRefreshClasificacion(client, guild.id); } catch (_) {}
    }
  }
  if (sacados) logger.info(`[APRENDIZ] Dados de baja por plazo de ${DIAS} días: ${sacados}`);
  return sacados;
}

async function revisarUno(client, guild, staff) {
  const desde = staff.aprendizDesde || staff.ingreso;
  if (!desde) return false;
  const inicio = new Date(desde);
  if (Date.now() - inicio.getTime() < DIAS * MS_DIA) return false;

  const member = await guild.members.fetch(staff.userId).catch(() => null);
  if (!member?.roles?.cache?.has(ROL_APRENDIZ)) return false;

  const evaluacion = await StaffTrainingApplication.exists({
    guildId: guild.id,
    userId: staff.userId,
    status: { $in: ['submitted', 'processing_accept', 'processing_reject', 'accepted'] }
  });
  if (evaluacion) return false;

  const motivo =
    `Pasaron ${DIAS} días desde que entraste como Staff Aprendiz y no terminaste la evaluación de Junior Staff. ` +
    'Esa es tu cuota. Por eso quedás fuera del staff.';

  for (const roleId of ROLES_A_QUITAR) {
    if (!member.roles.cache.has(roleId)) continue;
    await member.roles.remove(roleId).catch(() => null);
  }

  staff.estado = 'DESPEDIDO';
  staff.despido = {
    fecha: new Date(),
    motivo,
    realizadoPor: client.user?.id || 'sistema',
    blacklist: false
  };
  if (staff.loa) staff.loa.activo = false;
  await staff.save();

  try {
    await StaffLog.create({
      guildId: guild.id,
      tipo: 'DESPIDO',
      targetUserId: staff.userId,
      executorId: client.user?.id || staff.userId,
      detalles: { motivo, automatico: true, plazoDias: DIAS }
    });
  } catch (_) {}

  const cuando = Math.floor(inicio.getTime() / 1000);
  await member.send({
    embeds: [
      new EmbedBuilder()
        .setColor('#ed4245')
        .setTitle('Saliste del staff')
        .setDescription(
          `En **${guild.name}** tu plazo de Staff Aprendiz se venció.\n\n` +
            `Entraste el <t:${cuando}:D>. Eran ${DIAS} días para terminar la evaluación de Junior Staff. Esa es la cuota del Aprendiz.\n\n` +
            `**Por qué:** no terminaste la evaluación.\n\n` +
            'Los roles de staff fueron retirados. No quedaste en la blacklist.'
        )
        .setFooter({ text: '00Y4n' })
        .setTimestamp()
    ]
  }).catch(() => null);

  const canal =
    guild.channels.cache.get(CANAL_LOG) ||
    (await guild.channels.fetch(CANAL_LOG).catch(() => null));
  if (canal?.isTextBased?.()) {
    await canal.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#ed4245')
          .setTitle('Baja de Staff Aprendiz')
          .setDescription(
            `> **Usuario:** <@${staff.userId}> (\`${staff.userId}\`)\n` +
              `> **Tipo:** Despedido\n` +
              `> **Motivo:** ${motivo}\n` +
              `> **Ingreso como aprendiz:** <t:${cuando}:F>\n` +
              `> **Ejecutado por:** el sistema, al cumplirse el plazo de ${DIAS} días\n` +
              '> **Blacklist:** No'
          )
          .setTimestamp()
      ]
    }).catch(() => null);
  }
  return true;
}
