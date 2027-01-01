import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { esEquipoPropietarios } from '../../utils/cooldownSesiones.js';
import { E } from '../../config/emojis.js';

const EMOJI_CAT_RE =
  /<a?:\w+:\d+>|(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\uFE0E)?(?:\u200D(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\uFE0E)?)*/gu;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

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

export default {
  data: new SlashCommandBuilder()
    .setName('revamp-emoji-categorias')
    .setDescription('Reemplaza el emoji del nombre de todas las categorías. No toca canales.')
    .setDMPermission(false)
    .addStringOption((o) =>
      o.setName('emoji').setDescription('Emoji nuevo para las categorías').setRequired(true).setMaxLength(32)
    ),

  async execute(interaction) {
    if (!esEquipoPropietarios(interaction.member)) {
      return interaction.reply({
        content: `${E.cruz || '❌'} Solo el **Equipo de Propietarios** puede usar este comando.`,
        flags: MessageFlags.Ephemeral
      });
    }

    const emoji = interaction.options.getString('emoji', true).trim();
    if (!emoji) {
      return interaction.reply({
        content: `${E.cruz || '❌'} Pasá un emoji válido.`,
        flags: MessageFlags.Ephemeral
      });
    }

    const me = interaction.guild.members.me;
    if (!me?.permissions?.has(PermissionFlagsBits.ManageChannels)) {
      return interaction.reply({
        content: `${E.cruz || '❌'} El bot necesita **Gestionar canales** para renombrar categorías.`,
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const categorias = [...interaction.guild.channels.cache.values()].filter(
      (c) => c.type === ChannelType.GuildCategory
    );

    const cambios = [];
    const errores = [];
    let sinCambio = 0;

    for (const cat of categorias) {
      const nuevo = reemplazarEmojiCategoria(cat.name, emoji);
      if (nuevo === cat.name) {
        sinCambio++;
        continue;
      }
      if (nuevo.length > 100) {
        errores.push('`' + cat.name + '` → nombre > 100 caracteres');
        continue;
      }
      try {
        await cat.setName(nuevo, 'revamp-emoji-categorias por ' + interaction.user.tag);
        cambios.push('`' + cat.name + '` → `' + nuevo + '`');
        await sleep(350);
      } catch (e) {
        errores.push('`' + cat.name + '`: ' + String(e?.message || e).slice(0, 120));
      }
    }

    const lineas = [
      (E.tilde || '✅') + ' **Emoji de categorías:** ' + emoji,
      'Actualizadas: **' + cambios.length + '** · Sin cambio: **' + sinCambio + '** · Total: **' + categorias.length + '**'
    ];
    if (cambios.length) {
      lineas.push('', ...cambios.slice(0, 20));
      if (cambios.length > 20) lineas.push('… y ' + (cambios.length - 20) + ' más');
    }
    if (errores.length) {
      lineas.push('', '**Errores:**', ...errores.slice(0, 8));
    }

    return interaction.editReply({ content: lineas.join('\n').slice(0, 2000) });
  }
};
