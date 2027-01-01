import {
  AttachmentBuilder,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits
} from 'discord.js';
import { parseHex } from './emojis-recolor.js';
import { ejecutarRevampEmoji } from './revamp-emoji.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';
import {
  aplicarIdentidad,
  docDe,
  extension,
  guardarCampo,
  guardarImagen,
  prepararArchivo,
  tieneArchivo,
  bajarAdjunto,
  comoBuffer
} from '../../utils/revampPack.js';
import { denegado, archivoGuardado, leerImagen, marca, adjuntar } from './revamp-helpers.js';

async function guardar(interaction, sub) {
  try {
    if (sub === 'color') {
      const color = parseHex(interaction.options.getString('hex'));
      if (!color) {
        return interaction.reply({
          content: 'Color inválido. Usá un hex de 6 dígitos, por ejemplo `#D94343`.',
          flags: MessageFlags.Ephemeral
        });
      }
      await guardarCampo(interaction.guildId, interaction.user.id, { hex: color.hex });
      return interaction.reply({
        content: `${E.tilde || '✅'} Color **${color.hex}** guardado. Todavía no se aplicó.`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'emojis') {
      const doc = await docDe(interaction.guildId);
      if (!doc?.hex) {
        return interaction.reply({
          content: 'Primero guardá el color con `/revamp guardar color`.',
          flags: MessageFlags.Ephemeral
        });
      }
      const prefijo = (interaction.options.getString('prefijo') || 'orange_').trim().toLowerCase();
      const nuevo = interaction.options.getString('nuevo_prefijo').trim().toLowerCase();
      await guardarCampo(interaction.guildId, interaction.user.id, {
        prefijoEmoji: prefijo,
        nuevoPrefijoEmoji: nuevo
      });
      return interaction.reply({
        content: `${E.tilde || '✅'} Plan de emojis guardado: \`${prefijo}\` → \`${nuevo}\` en **${doc.hex}**. No se creó ninguno.`,
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const modos = {
      'bot-avatar': ['avatar', 'avatarBot', 'Avatar del bot'],
      'bot-banner': ['banner', 'bannerBot', 'Banner del bot'],
      icono: ['icono', 'iconoServidor', 'Icono del servidor'],
      banner: ['banner', 'bannerServidor', 'Banner del servidor']
    };
    if (sub === 'imagen') {
      const nombre = interaction.options.getString('nombre').trim().slice(0, 32);
      const archivo = await leerImagen(interaction, 'archivo', 'imagen');
      archivo.nombre = nombre || archivo.nombre;
      await guardarImagen(interaction.guildId, interaction.user.id, archivo);
      return interaction.editReply(`${E.tilde || '✅'} Imagen **${archivo.nombre}** guardada. No se publicó.`);
    }

    const [modo, campo, etiqueta] = modos[sub];
    const archivo = await leerImagen(interaction, 'archivo', modo);
    await guardarCampo(interaction.guildId, interaction.user.id, { [campo]: archivo });
    return interaction.editReply(`${E.tilde || '✅'} ${etiqueta} guardado. Todavía no se aplicó.`);
  } catch (error) {
    const texto = `${E.cruz || '❌'} ${error?.message || 'No se pudo guardar.'}`;
    if (interaction.deferred || interaction.replied) return interaction.editReply(texto);
    return interaction.reply({ content: texto, flags: MessageFlags.Ephemeral });
  }
}

async function ver(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const doc = await docDe(interaction.guildId);
  if (!doc) {
    return interaction.editReply('No hay nada guardado para la revamp.');
  }

  const imagenes = (doc.imagenes || []).map((item) => item.nombre).filter(Boolean);
  const embed = new EmbedBuilder()
    .setColor(doc.hex || PRIMARIO)
    .setTitle('Revamp guardada')
    .setDescription('Nada de esto está aplicado. Los canales no se tocan.')
    .addFields(
      { name: 'Color', value: doc.hex || 'No', inline: true },
      { name: 'Avatar del bot', value: marca(doc, 'avatarBot'), inline: true },
      { name: 'Banner del bot', value: marca(doc, 'bannerBot'), inline: true },
      { name: 'Icono del servidor', value: marca(doc, 'iconoServidor'), inline: true },
      { name: 'Banner del servidor', value: marca(doc, 'bannerServidor'), inline: true },
      {
        name: 'Emojis',
        value: doc.prefijoEmoji
          ? `\`${doc.prefijoEmoji}\` → \`${doc.nuevoPrefijoEmoji}\``
          : 'No',
        inline: true
      },
      { name: 'Imágenes', value: imagenes.length ? imagenes.join(', ').slice(0, 1000) : 'No' }
    );

  const files = [];
  adjuntar(files, doc.avatarBot, 'bot-avatar');
  adjuntar(files, doc.bannerBot, 'bot-banner');
  adjuntar(files, doc.iconoServidor, 'servidor-icono');
  adjuntar(files, doc.bannerServidor, 'servidor-banner');
  for (const imagen of doc.imagenes || []) adjuntar(files, imagen, imagen.nombre || 'imagen');

  try {
    return await interaction.editReply({ embeds: [embed], files });
  } catch {
    return interaction.editReply({
      embeds: [embed],
      content: 'Está guardado. La vista previa no entró en el mensaje.'
    });
  }
}

async function quitar(interaction) {
  const pieza = interaction.options.getString('pieza');
  const doc = await docDe(interaction.guildId);
  if (!doc) {
    return interaction.reply({
      content: 'No hay nada guardado.',
      flags: MessageFlags.Ephemeral
    });
  }
  const campos = {
    color: { hex: null },
    avatar: { avatarBot: null },
    'banner-bot': { bannerBot: null },
    icono: { iconoServidor: null },
    banner: { bannerServidor: null },
    imagenes: { imagenes: [] },
    emojis: { prefijoEmoji: null, nuevoPrefijoEmoji: null },
    todo: {
      hex: null,
      avatarBot: null,
      bannerBot: null,
      iconoServidor: null,
      bannerServidor: null,
      imagenes: [],
      prefijoEmoji: null,
      nuevoPrefijoEmoji: null
    }
  };
  await guardarCampo(interaction.guildId, interaction.user.id, campos[pieza]);
  return interaction.reply({
    content: `${E.tilde || '✅'} Se sacó de lo guardado. El bot y el servidor quedaron como están.`,
    flags: MessageFlags.Ephemeral
  });
}

async function aplicar(interaction) {
  const confirmar = interaction.options.getString('confirmar').trim().toUpperCase();
  if (confirmar !== 'APLICAR') {
    return interaction.reply({
      content: 'No se aplicó nada. Para confirmar, escribí `APLICAR` en confirmar.',
      flags: MessageFlags.Ephemeral
    });
  }

  const parte = interaction.options.getString('parte');
  const doc = await docDe(interaction.guildId);
  if (!doc) {
    return interaction.reply({
      content: 'No hay nada guardado para aplicar.',
      flags: MessageFlags.Ephemeral
    });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const lineas = [];

  if (parte === 'bot' || parte === 'todo') {
    const resultado = await aplicarIdentidad(
      interaction.client,
      interaction.guild,
      doc,
      'bot',
      `Revamp aplicada por ${interaction.user.tag}`
    );
    if (resultado.ok.length) lineas.push(`Aplicado: ${resultado.ok.join(', ')}.`);
    if (resultado.fallos.length) lineas.push(resultado.fallos.join('\n'));
  }

  if (parte === 'servidor' || parte === 'todo') {
    if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageGuild)) {
      lineas.push('Servidor: el bot necesita **Gestionar servidor**.');
    } else {
      const resultado = await aplicarIdentidad(
        interaction.client,
        interaction.guild,
        doc,
        'servidor',
        `Revamp aplicada por ${interaction.user.tag}`
      );
      if (resultado.ok.length) lineas.push(`Aplicado: ${resultado.ok.join(', ')}.`);
      if (resultado.fallos.length) lineas.push(resultado.fallos.join('\n'));
    }
  }

  const quiereEmojis = parte === 'emojis' || parte === 'todo';
  if (!quiereEmojis) {
    return interaction.editReply(lineas.join('\n') || 'No había nada para aplicar.');
  }

  if (!doc.hex || !doc.nuevoPrefijoEmoji) {
    lineas.push('Emojis: falta el color o el prefijo nuevo. Guardalos antes.');
    return interaction.editReply(lineas.join('\n'));
  }
  if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageGuildExpressions)) {
    lineas.push('Emojis: el bot necesita **Gestionar expresiones**.');
    return interaction.editReply(lineas.join('\n'));
  }

  if (lineas.length) {
    await interaction.followUp({
      content: lineas.join('\n'),
      flags: MessageFlags.Ephemeral
    });
  }
  const color = parseHex(doc.hex);
  return ejecutarRevampEmoji(
    interaction,
    color,
    doc.prefijoEmoji || 'orange_',
    doc.nuevoPrefijoEmoji
  );
}

export { guardar, ver, quitar, aplicar };
