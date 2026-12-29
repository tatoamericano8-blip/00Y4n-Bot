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
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';

const CANAL_COMANDOS = '1505615426305130657';
const ROL_STAFF = '1512120103771050005';

function esStaff(member) {
  return (
    member?.roles?.cache?.has(ROL_STAFF) ||
    member?.permissions?.has(PermissionFlagsBits.ManageMessages)
  );
}

async function sesionActiva(guildId) {
  return Sesion.findOne({ guildId, estado: 'activa' }).sort({ fechaLanzamiento: -1, fechaInicio: -1 });
}

function autoDeLista(autos, patente) {
  const q = String(patente || '').trim().toLowerCase();
  return autos.find((v) => String(v.patente).toLowerCase() === q) || null;
}

export default {
  data: new SlashCommandBuilder()
    .setName('checkpoint')
    .setDescription('Control de salida de la sesión: el vehículo con el que vas a rolear.')
    .addSubcommand((s) =>
      s
        .setName('hacer')
        .setDescription('Confirmá la patente con la que vas a salir del concesionario.')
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
  if (interaction.channelId !== CANAL_COMANDOS) {
    return interaction.reply({
      content: `${E.cruz || '❌'} El checkpoint se hace en <#${CANAL_COMANDOS}>.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const sesion = await sesionActiva(interaction.guildId);
  if (!sesion) {
    return interaction.reply({
      content:
        `${E.cruz || '❌'} No hay una sesión liberada. El checkpoint se hace después de que el host abra la sesión, antes de salir del concesionario.`,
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

  await Checkpoint.findOneAndUpdate(
    { guildId: interaction.guildId, sesionId: sesion.idInicio, userId: interaction.user.id },
    {
      patente: auto.patente,
      marca: auto.marca,
      modelo: auto.modelo,
      anio: auto.anio,
      color: auto.color,
      aviso
    },
    { upsert: true, new: true }
  );

  const extra =
    aviso === 'baneado'
      ? `\n${E.warn || '⚠️'} Este modelo está **baneado**. No salgas hasta que el host te autorice.`
      : aviso === 'restringido'
        ? `\n${E.warn || '⚠️'} Este modelo está **restringido**. No salgas hasta que el host confirme que podés usarlo.`
        : '';

  const tipo = sesion.tipo === 'meet' ? 'Carmeet' : 'Roleplay';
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
            `Quedate estacionado. El host compara esto con el juego antes de dejarte salir.${extra}`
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
      content: `${E.cruz || '❌'} No hay una sesión activa para revisar.`,
      flags: MessageFlags.Ephemeral
    });
  }
  const rows = await Checkpoint.find({ guildId: interaction.guildId, sesionId: sesion.idInicio })
    .sort({ updatedAt: 1 })
    .lean();
  const tipo = sesion.tipo === 'meet' ? 'Carmeet' : 'Roleplay';
  const cuerpo = rows.length
    ? rows
        .slice(0, 30)
        .map((r) => {
          const marca =
            r.aviso === 'baneado' ? ' · baneado' : r.aviso === 'restringido' ? ' · restringido' : '';
          return `${E.dot || '•'} <@${r.userId}> — \`${r.patente}\` ${r.marca} ${r.modelo}${marca}`;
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
      content: `${E.cruz || '❌'} No hay una sesión activa.`,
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
      `<@${usuario.id}> — \`${row.patente}\` · ${row.marca} ${row.modelo} · ${row.color}` +
      (row.aviso ? ` · **${row.aviso}**` : ''),
    flags: MessageFlags.Ephemeral
  });
}

async function quitar(interaction) {
  const sesion = await sesionActiva(interaction.guildId);
  const usuario = interaction.options.getUser('usuario');
  if (!sesion) {
    return interaction.reply({
      content: `${E.cruz || '❌'} No hay una sesión activa.`,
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
