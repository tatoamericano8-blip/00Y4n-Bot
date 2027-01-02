import {
  SlashCommandBuilder
} from 'discord.js';
import { esEquipoPropietarios } from '../../utils/cooldownSesiones.js';
import { denegado } from './revamp-helpers.js';
import { guardar, ver, quitar, aplicar } from './revamp-ops.js';
import { emojiCategorias } from '../../utils/revampEmojiCategorias.js';
import { cambiarColoresRoles } from './revamp-color-roles.js';

export default {
  data: new SlashCommandBuilder()
    .setName('revamp')
    .setDescription('Revamp: guardar/aplicar piezas y emoji de categorías. Solo Equipo de Propietarios.')
    .setDMPermission(false)
    .addSubcommandGroup((grupo) =>
      grupo
        .setName('guardar')
        .setDescription('Guarda una pieza de la revamp. No la aplica.')
        .addSubcommand((sub) =>
          sub
            .setName('color')
            .setDescription('Guarda el hex de la revamp.')
            .addStringOption((o) =>
              o.setName('hex').setDescription('Color, por ejemplo #D94343').setRequired(true).setMaxLength(7)
            )
        )
        .addSubcommand((sub) =>
          sub
            .setName('bot-avatar')
            .setDescription('Guarda el avatar nuevo del bot.')
            .addAttachmentOption((o) => o.setName('archivo').setDescription('Imagen del avatar').setRequired(true))
        )
        .addSubcommand((sub) =>
          sub
            .setName('bot-banner')
            .setDescription('Guarda el banner nuevo del bot.')
            .addAttachmentOption((o) => o.setName('archivo').setDescription('Imagen del banner').setRequired(true))
        )
        .addSubcommand((sub) =>
          sub
            .setName('icono')
            .setDescription('Guarda el icono nuevo del servidor.')
            .addAttachmentOption((o) => o.setName('archivo').setDescription('Imagen del icono').setRequired(true))
        )
        .addSubcommand((sub) =>
          sub
            .setName('banner')
            .setDescription('Guarda el banner nuevo del servidor.')
            .addAttachmentOption((o) => o.setName('archivo').setDescription('Imagen del banner').setRequired(true))
        )
        .addSubcommand((sub) =>
          sub
            .setName('imagen')
            .setDescription('Guarda una imagen de referencia. No se publica.')
            .addAttachmentOption((o) => o.setName('archivo').setDescription('Imagen').setRequired(true))
            .addStringOption((o) =>
              o.setName('nombre').setDescription('Nombre corto, para reconocerla').setRequired(true).setMaxLength(32)
            )
        )
        .addSubcommand((sub) =>
          sub
            .setName('emojis')
            .setDescription('Guarda qué emojis se van a recolorear. No los crea.')
            .addStringOption((o) =>
              o
                .setName('nuevo_prefijo')
                .setDescription('Prefijo de los emojis nuevos')
                .setRequired(true)
                .setMaxLength(20)
            )
            .addStringOption((o) =>
              o.setName('prefijo').setDescription('Prefijo actual. Por defecto orange_').setRequired(false).setMaxLength(20)
            )
        )
    )
    .addSubcommand((sub) => sub.setName('ver').setDescription('Muestra lo guardado. No aplica nada.'))
    .addSubcommand((sub) =>
      sub
        .setName('quitar')
        .setDescription('Saca una pieza guardada. No toca el bot ni el servidor.')
        .addStringOption((o) =>
          o
            .setName('pieza')
            .setDescription('Qué sacar')
            .setRequired(true)
            .addChoices(
              { name: 'Color', value: 'color' },
              { name: 'Avatar del bot', value: 'avatar' },
              { name: 'Banner del bot', value: 'banner-bot' },
              { name: 'Icono del servidor', value: 'icono' },
              { name: 'Banner del servidor', value: 'banner' },
              { name: 'Imágenes', value: 'imagenes' },
              { name: 'Plan de emojis', value: 'emojis' },
              { name: 'Todo lo guardado', value: 'todo' }
            )
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('aplicar')
        .setDescription('Aplica lo guardado. Hay que escribir APLICAR.')
        .addStringOption((o) =>
          o
            .setName('parte')
            .setDescription('Qué aplicar')
            .setRequired(true)
            .addChoices(
              { name: 'Bot', value: 'bot' },
              { name: 'Servidor', value: 'servidor' },
              { name: 'Emojis', value: 'emojis' },
              { name: 'Todo', value: 'todo' }
            )
        )
        .addStringOption((o) =>
          o.setName('confirmar').setDescription('Escribí APLICAR').setRequired(true).setMaxLength(12)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('emoji-categorias')
        .setDescription('Reemplaza el emoji del nombre de todas las categorías. No toca canales.')
        .addStringOption((o) =>
          o
            .setName('emoji')
            .setDescription('Emoji nuevo para las categorías')
            .setRequired(true)
            .setMaxLength(32)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('color-roles')
        .setDescription('Cambia el color de la lista de roles de la revamp. Solo Alto Comando.')
        .addStringOption((o) =>
          o
            .setName('hex')
            .setDescription('Nuevo color hexadecimal, por ejemplo #C0392B')
            .setRequired(true)
            .setMaxLength(7)
        )
    ),

  async execute(interaction) {
    const grupo = interaction.options.getSubcommandGroup(false);
    const sub = interaction.options.getSubcommand();

    // Este subcomando tiene una autorización propia: Alto Comando.
    // El resto de /revamp conserva el permiso original de Equipo de Propietarios.
    if (!grupo && sub === 'color-roles') return cambiarColoresRoles(interaction);

    if (!esEquipoPropietarios(interaction.member)) return denegado(interaction);
    if (grupo === 'guardar') return guardar(interaction, sub);
    if (sub === 'ver') return ver(interaction);
    if (sub === 'quitar') return quitar(interaction);
    if (sub === 'aplicar') return aplicar(interaction);
    if (sub === 'emoji-categorias') return emojiCategorias(interaction);
  }
};
