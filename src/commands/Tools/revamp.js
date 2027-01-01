import {
  AttachmentBuilder,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} from 'discord.js';
import { esEquipoPropietarios } from '../../utils/cooldownSesiones.js';
import { parseHex } from './emojis-recolor.js';
import { ejecutarRevampEmoji } from './revamp-emoji.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';
import {
  aplicarIdentidad,
  bajarAdjunto,
  comoBuffer,
  docDe,
  extension,
  guardarCampo,
  guardarImagen,
  prepararArchivo,
  tieneArchivo
} from '../../utils/revampPack.js';


const EMOJI_CAT_RE =
  /<a?:\w+:\d+>|(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\uFE0E)?(?:\u200D(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\uFE0E)?)*/gu;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Quita el emoji de la categoría y pone el nuevo en el mismo lugar; si no había, al inicio. */
function reemplazarEmojiCategoria(nombre, emojiNuevo) {
  const original = String(nombre || '');
  const emoji = String(emojiNuevo || '').trim();
  if (!emoji) return original;

  EMOJI_CAT_RE.lastIndex = 0;
  const match = EMOJI_CAT_RE.exec(original);
  if (!match) {
    return `${emoji} ${original}`.replace(/\s{2,}/g, ' ').trim();
  }

  const antes = original.slice(0, match.index);
  const despues = original.slice(match.index + match[0].length).replace(EMOJI_CAT_RE, '');
  return `${antes}${emoji}${despues}`.replace(/\s{2,}/g, ' ').trim();
}

function denegado(interaction) {
  return interaction.reply({
    content: `${E.cruz || '❌'} Solo el **Equipo de Propietarios** puede usar \`/revamp\`.`,
    flags: MessageFlags.Ephemeral
  });
}
