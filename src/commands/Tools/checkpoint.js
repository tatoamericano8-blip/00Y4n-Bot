import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits
} from 'discord.js';
import Vehiculo from '../../../models/Vehiculo.js';
import Sesion from '../../../models/Session.js';
import Checkpoint from '../../../models/Checkpoint.js';
import { clasificarVehiculoSesion } from '../../utils/clasificarVehiculoSesion.js';
import { BOOSTER_ROLES } from '../../utils/gestorTiersBooster.js';
import PermisoMatriculaExtra from '../../../models/PermisoMatriculaExtra.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';

const CANAL_CHECKPOINT = '1587509366536413397';
const ROL_STAFF = '1512120103771050005';

function esStaff(member) {
  return (
    member?.roles?.cache?.has(ROL_STAFF) ||
    member?.permissions?.has(PermissionFlagsBits.ManageMessages)
  );
}

async function sesionActiva(guildId) {
  return Sesion.findOne({ guildId, estado: 'activa', tipo: 'rp' }).sort({ fechaLanzamiento: -1, fechaInicio: -1 });
}

function tierDelVehiculo(aviso) {
  if (aviso === 'restringido') return 2;
  if (aviso === 'baneado') return 1;
  return 0;
}

async function tierDelMiembro(member) {
  if (member?.roles?.cache?.has(BOOSTER_ROLES.tier2)) return 2;
  if (member?.roles?.cache?.has(BOOSTER_ROLES.tier1)) return 1;
  const doc = await PermisoMatriculaExtra.findOne({
    guildId: member.guild.id,
    userId: member.id
  }).lean();
  const n = Number(doc?.boosterTier);
  return n === 1 || n === 2 ? n : 0;
}

function textoTier(n) {
  if (n === 2) return 'Tier 2';
  if (n === 1) return 'Tier 1';
  return 'sin tier';
}

function normPatente(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function autoDeLista(autos, patente) {
  const q = normPatente(patente);
  if (!q) return null;
  return autos.find((v) => normPatente(v.patente) === q) || null;
}

export default {
  data: new SlashCommandBuilder()
    .setName('checkpoint')
    .setDescription('Control de salida del roleplay: el vehículo con el que vas a rolear.')
    .addSubcommand((s) =>
      s
        .setName('hacer')
        .setDescription('Confirmá la patente con la que vas a salir del spawn.')
        .addStringOption((o) =>
          o
            .setName('patente')
            .setDescription('Matrícula de uno de tus vehículos registrados.')
            .setRequired(true)
            .setAutocomplete(true)
        )
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Staff: quién ya hizo el checkpoint de esta sesión.'))
    .addSubcommand((s) =>
      s
        .setName('ver')
        .setDescription('Staff: ver el checkpoint de una persona.')
        .addUserOption((o) => o.setName('usuario').setDescription('Miembro.').setRequired(true))
    )
    .addSubcommand((s) =>
      s
        .setName('quitar')
        .setDescription('Staff: borrar el checkpoint de una persona en esta sesión.')
        .addUserOption((o) => o.setName('usuario').setDescription('Miembro.').setRequired(true))
    ),

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused(true);
    if (focused?.name !== 'patente') return interaction.respond([]);
    const autos = await Vehiculo.find({ usuario_id: interaction.user.id }).limit(25).lean();
    const q = String(focused.value || '').toLowerCase();
    const choices = autos
      .filter((v) => `${v.patente} ${v.marca} ${v.modelo}`.toLowerCase().includes(q))
      .slice(0, 25)
      .map((v) => ({
        name: `${v.patente} — ${v.marca} ${v.modelo}`.slice(0, 100),
        value: String(v.patente).slice(0, 100)
      }));
    return interaction.respond(choices);
  },

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'hacer') return hacer(interaction);
    if (!esStaff(interaction.member)) {
      return interaction.reply({
        content: `${E.cruz || '❌'} La lista del checkpoint la revisa el staff.`,
        flags: MessageFlags.Ephemeral
      });
    }
    if (sub === 'lista') return lista(interaction);
    if (sub === 'ver') return ver(interaction);
    if (sub === 'quitar') return quitar(interaction);
  }
};

async function hacer(interaction) {
  if (interaction.channelId !== CANAL_CHECKPOINT) {
    return interaction.reply({
      content: `${E.cruz || '❌'} El checkpoint se hace en <#${CANAL_CHECKPOINT}>. Es solo para roleplay.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const sesion = await sesionActiva(interaction.guildId);
  if (!sesion) {
    return interaction.reply({
      content:
        `${E.cruz || '❌'} No hay un roleplay liberado. El checkpoint no se usa en carmeets. Se hace después de que el host abra el roleplay, antes de salir del spawn.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const autos = await Vehiculo.find({ usuario_id: interaction.user.id }).lean();
  if (!autos.length) {
    return interaction.reply({
      content:
        `${E.cruz || '❌'} No tenés un vehículo matriculado. Primero usá \`/matricular registrar\` y después volvé a hacer \`/checkpoint hacer\`.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const auto = autoDeLista(autos, interaction.options.getString('patente'));
  if (!auto) {
    return interaction.reply({
      content: `${E.cruz || '❌'} Esa patente no está a tu nombre. Elegila de la lista.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const aviso = clasificarVehiculoSesion(auto.marca, auto.modelo);
  if (aviso === 'no_manejable') {
    return interaction.reply({
      content:
        `${E.cruz || '❌'} **${auto.marca} ${auto.modelo}** no se puede usar en sesión. Elegí otro vehículo matriculado.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const tierMiembro = await tierDelMiembro(interaction.member);
  const tierAuto = tierDelVehiculo(aviso);
  if (tierAuto > tierMiembro) {
    const falta = tierMiembro === 0
      ? 'No tenés tier. El checkpoint solo pasa con un vehículo **sin tier**, y el tuneo tiene que ser el de un auto normal.'
      : `Tenés **${textoTier(tierMiembro)}**. Ese vehículo es **${textoTier(tierAuto)}** y no te corresponde.`;
    return interaction.reply({
      content: `${E.cruz || '❌'} ${falta}`,
      flags: MessageFlags.Ephemeral
    });
  }

  await Checkpoint.findOneAndUpdate(
    { guildId: interaction.guildId, sesionId: sesion.idInicio, userId: interaction.user.id },
    {
      patente: auto.patente,
      marca: auto.marca,
      modelo: auto.modelo,
      anio: auto.anio,
      color: auto.color,
      aviso,
      tierMiembro
    },
    { upsert: true, new: true }
  );

  const extra =
    aviso === 'baneado'
      ? `\n${E.warn || '⚠️'} Es un vehículo **Tier 1**. El host en el spawn confirma el tuneo y si te deja usarlo en esta sesión.`
      : aviso === 'restringido'
        ? `\n${E.warn || '⚠️'} Es un vehículo **Tier 2**. El host en el spawn confirma que el tuneo sea el de ese tier.`
        : tierMiembro === 0
          ? `\n${E.dot || '•'} Sin tier: el host revisa en el spawn que el tuneo no sea de un auto con tier.`
          : `\n${E.dot || '•'} ${textoTier(tierMiembro)}. El host revisa en el spawn que el tuneo corresponda.`;

  const tipo = 'Roleplay';
  return interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.tilde || '✅'} Checkpoint`)
        .setDescription(
          [
            `${E.dot || '•'} **Conductor:** <@${interaction.user.id}>`,
            `${E.dot || '•'} **Vehículo:** ${auto.marca} ${auto.modelo} · ${auto.color}`,
            `${E.dot || '•'} **Patente:** \`${auto.patente}\``,
            `${E.dot || '•'} **Sesión:** ${tipo}`,
            '',
            `Quedate en el spawn. El host compara la patente, el tier y el tuneo con lo que ve en el juego.${extra}`
          ].join('\n')
        )
        .setFooter({ text: 'Southwest Florida Comunidad 00Y4n' })
    ]
  });
}

async function lista(interaction) {
  const sesion = await sesionActiva(interaction.guildId);
  if (!sesion) {
    return interaction.reply({
      content: `${E.cruz || '❌'} No hay un roleplay activo. El checkpoint no se usa en carmeets.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const rows = await Checkpoint.find({ guildId: interaction.guildId, sesionId: sesion.idInicio })
    .sort({ updatedAt: 1 })
    .lean();
  const tipo = 'Roleplay';
  const cuerpo = rows.length
    ? rows
        .slice(0, 30)
        .map((r) => {
          const marca =
            r.aviso === 'baneado' ? ' · baneado' : r.aviso === 'restringido' ? ' · restringido' : '';
          return `${E.dot || '•'} <@${r.userId}> — \`${r.patente}\` ${r.marca} ${r.modelo} · ${textoTier(r.tierMiembro)}${marca}`;
        })
        .join('\n')
    : 'Nadie hizo el checkpoint todavía.';
  const resto = rows.length > 30 ? `\n…y ${rows.length - 30} más. Usá \`/checkpoint ver\`.` : '';
  return interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.manual || ''} Checkpoint — ${tipo}`)
        .setDescription(`${cuerpo}${resto}`.slice(0, 4000))
        .setFooter({ text: `${rows.length} en esta sesión` })
    ],
    flags: MessageFlags.Ephemeral
  });
}

async function ver(interaction) {
  const sesion = await sesionActiva(interaction.guildId);
  const usuario = interaction.options.getUser('usuario');
  if (!sesion) {
    return interaction.reply({
      content: `${E.cruz || '❌'} No hay un roleplay activo.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const row = await Checkpoint.findOne({
    guildId: interaction.guildId,
    sesionId: sesion.idInicio,
    userId: usuario.id
  }).lean();
  if (!row) {
    return interaction.reply({
      content: `${E.cruz || '❌'} <@${usuario.id}> todavía no hizo el checkpoint de esta sesión.`,
      flags: MessageFlags.Ephemeral
    });
  }
  return interaction.reply({
    content:
      `<@${usuario.id}> — \`${row.patente}\` · ${row.marca} ${row.modelo} · ${row.color} · ${textoTier(row.tierMiembro)}` +
      (row.aviso ? ` · **${row.aviso}**` : ''),
    flags: MessageFlags.Ephemeral
  });
}

async function quitar(interaction) {
  const sesion = await sesionActiva(interaction.guildId);
  const usuario = interaction.options.getUser('usuario');
  if (!sesion) {
    return interaction.reply({
      content: `${E.cruz || '❌'} No hay un roleplay activo.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const res = await Checkpoint.deleteOne({
    guildId: interaction.guildId,
    sesionId: sesion.idInicio,
    userId: usuario.id
  });
  return interaction.reply({
    content: res.deletedCount
      ? `${E.tilde || '✅'} Se borró el checkpoint de <@${usuario.id}>.`
      : `${E.cruz || '❌'} <@${usuario.id}> no tenía checkpoint en esta sesión.`,
    flags: MessageFlags.Ephemeral
  });
}
