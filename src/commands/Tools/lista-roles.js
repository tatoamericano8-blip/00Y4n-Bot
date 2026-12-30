import { AttachmentBuilder, ChannelType, MessageFlags, SlashCommandBuilder } from 'discord.js';

const ROL_ALTO_COMANDO = '1528870731629465752';

function nombreDe(cosa) {
  const nombre = cosa?.name;
  return (typeof nombre === 'string' && nombre.trim() ? nombre : 'sin nombre').replace(/```/g, '\'\'\'');
}

function marcarCanal(canal) {
  try {
    if (typeof canal.isVoiceBased === 'function' && canal.isVoiceBased()) {
      return canal.type === ChannelType.GuildStageVoice ? 'escenario' : 'voz';
    }
    if (canal.type === ChannelType.GuildAnnouncement) return 'anuncio';
    if (canal.type === ChannelType.GuildForum || canal.type === ChannelType.GuildMedia) return 'foro';
    if (typeof canal.isTextBased === 'function' && canal.isTextBased()) return 'texto';
  } catch {
    return 'otro';
  }
  return 'otro';
}

function lineaCanal(canal) {
  return `  [${marcarCanal(canal)}] ${nombreDe(canal)} | ${canal.id}`;
}

function ordenar(lista) {
  return lista.sort((a, b) => {
    const pa = Number(a.rawPosition) || 0;
    const pb = Number(b.rawPosition) || 0;
    return pa - pb || nombreDe(a).localeCompare(nombreDe(b), 'es');
  });
}

function canalesUtiles(coleccion) {
  return [...coleccion.values()].filter((canal) => {
    if (!canal || typeof canal.id !== 'string') return false;
    if (typeof canal.isThread === 'function' && canal.isThread()) return false;
    return true;
  });
}

function armarCanales(guild, canales) {
  const lista = canalesUtiles(canales);
  const idsCategoria = new Set(
    lista.filter((canal) => canal.type === ChannelType.GuildCategory).map((canal) => canal.id)
  );
  const sueltos = ordenar(
    lista.filter((canal) => canal.type !== ChannelType.GuildCategory && (!canal.parentId || !idsCategoria.has(canal.parentId)))
  );
  const categorias = ordenar(lista.filter((canal) => canal.type === ChannelType.GuildCategory));

  const lineas = [];
  if (sueltos.length) {
    lineas.push('[sin categoría]');
    lineas.push(...sueltos.map(lineaCanal));
    lineas.push('');
  }

  for (const categoria of categorias) {
    lineas.push(`[categoría] ${nombreDe(categoria)} | ${categoria.id}`);
    const hijos = ordenar(lista.filter((canal) => canal.parentId === categoria.id));
    lineas.push(...hijos.map(lineaCanal));
    lineas.push('');
  }

  const canalesContados = lista.filter((canal) => canal.type !== ChannelType.GuildCategory).length;
  return {
    total: canalesContados,
    contenido: [
      `LISTA DE CANALES — ${nombreDe(guild)}`,
      `Canales: ${canalesContados} · Categorías: ${categorias.length}`,
      'Formato: [tipo] nombre | id',
      '',
      ...lineas
    ].join('\n').trimEnd() + '\n'
  };
}

function partir(texto, max) {
  const lineas = texto.split('\n');
  const trozos = [];
  let actual = '';
  for (const linea of lineas) {
    const pieza = linea.length > max ? linea.slice(0, max) : linea;
    if (actual && actual.length + pieza.length + 1 > max) {
      trozos.push(actual);
      actual = pieza;
    } else {
      actual = actual ? `${actual}\n${pieza}` : pieza;
    }
  }
  if (actual) trozos.push(actual);
  return trozos.length ? trozos : [''];
}

async function responder(interaction, resumen, contenido, archivoNombre) {
  const archivo = new AttachmentBuilder(Buffer.from(contenido, 'utf8'), { name: archivoNombre });
  try {
    await interaction.editReply({ content: resumen, files: [archivo] });
    return;
  } catch (error) {
    console.error('[lista-roles] No se pudo adjuntar el archivo:', error);
  }

  const trozos = partir(contenido, 1700);
  await interaction.editReply({
    content: `${resumen}\n\`\`\`\n${trozos[0]}\n\`\`\``
  });
  for (const trozo of trozos.slice(1)) {
    await interaction.followUp({
      content: `\`\`\`\n${trozo}\n\`\`\``,
      flags: MessageFlags.Ephemeral
    });
  }
}

export default {
  data: new SlashCommandBuilder()
    .setName('lista-roles')
    .setDescription('Lista roles o canales del servidor, con nombre e ID, listos para copiar.')
    .addSubcommand((sub) =>
      sub.setName('roles').setDescription('Todos los roles con su ID.')
    )
    .addSubcommand((sub) =>
      sub.setName('canales').setDescription('Texto, voz y categorías, con nombre e ID.')
    ),

  async execute(interaction) {
    if (!interaction.member?.roles?.cache?.has(ROL_ALTO_COMANDO)) {
      return interaction.reply({
        content: 'Solo **Alto Comando** puede utilizar este comando.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const sub = interaction.options.getSubcommand();

    try {
      if (sub === 'canales') {
        let canales = interaction.guild.channels.cache;
        try {
          const frescos = await interaction.guild.channels.fetch();
          if (frescos?.size) canales = frescos;
        } catch (error) {
          console.error('[lista-roles] channels.fetch:', error);
        }
        const { total, contenido } = armarCanales(interaction.guild, canales);
        return responder(
          interaction,
          `Lista de canales generada. **${total}** canales, con categorías.\nFormato: \`[tipo] nombre | id\``,
          contenido,
          'lista-canales-00Y4n.txt'
        );
      }

      let roles = interaction.guild.roles.cache;
      try {
        const frescos = await interaction.guild.roles.fetch();
        if (frescos?.size) roles = frescos;
      } catch (error) {
        console.error('[lista-roles] roles.fetch:', error);
      }
      const lista = [...roles.values()]
        .filter((role) => role && typeof role.id === 'string')
        .sort((a, b) => (Number(b.position) || 0) - (Number(a.position) || 0) || nombreDe(a).localeCompare(nombreDe(b), 'es'));
      const contenido = [
        `LISTA COMPLETA DE ROLES — ${nombreDe(interaction.guild)}`,
        `Total: ${lista.length} roles`,
        '',
        ...lista.map((role) => `${role.id === interaction.guild.id ? '@everyone' : nombreDe(role)} | ${role.id}`)
      ].join('\n');
      return responder(
        interaction,
        `Lista de roles generada. **${lista.length}** roles.\nFormato: \`Nombre del rol | ID\``,
        contenido,
        'lista-roles-00Y4n.txt'
      );
    } catch (error) {
      console.error('[lista-roles] Error:', error);
      const detalle = String(error?.message || error).slice(0, 300);
      return interaction.editReply(`No se pudo generar la lista. No es un permiso.\n\`${detalle}\``);
    }
  }
};
