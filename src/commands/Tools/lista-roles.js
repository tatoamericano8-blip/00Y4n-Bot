import { AttachmentBuilder, ChannelType, MessageFlags, SlashCommandBuilder } from 'discord.js';

const ROL_ALTO_COMANDO = '1528870731629465752';

function marcarCanal(canal) {
  if (canal.isVoiceBased()) return canal.type === ChannelType.GuildStageVoice ? 'escenario' : 'voz';
  if (canal.type === ChannelType.GuildAnnouncement) return 'anuncio';
  if (canal.type === ChannelType.GuildForum) return 'foro';
  if (canal.isTextBased()) return 'texto';
  return 'otro';
}

function lineaCanal(canal) {
  return `  [${marcarCanal(canal)}] ${canal.name} | ${canal.id}`;
}

function armarCanales(guild, canales) {
  const lista = [...canales.values()].filter((canal) => !canal.isThread());
  const sueltos = lista
    .filter((canal) => !canal.parentId && canal.type !== ChannelType.GuildCategory)
    .sort((a, b) => a.rawPosition - b.rawPosition || a.name.localeCompare(b.name, 'es'));
  const categorias = lista
    .filter((canal) => canal.type === ChannelType.GuildCategory)
    .sort((a, b) => a.rawPosition - b.rawPosition || a.name.localeCompare(b.name, 'es'));

  const lineas = [];
  if (sueltos.length) {
    lineas.push('[sin categoría]');
    lineas.push(...sueltos.map(lineaCanal));
    lineas.push('');
  }

  for (const categoria of categorias) {
    lineas.push(`[categoría] ${categoria.name} | ${categoria.id}`);
    const hijos = lista
      .filter((canal) => canal.parentId === categoria.id)
      .sort((a, b) => a.rawPosition - b.rawPosition || a.name.localeCompare(b.name, 'es'));
    lineas.push(...hijos.map(lineaCanal));
    lineas.push('');
  }

  const canalesContados = lista.filter((canal) => canal.type !== ChannelType.GuildCategory).length;
  return {
    total: canalesContados,
    contenido: [
      `LISTA DE CANALES — ${guild.name}`,
      `Canales: ${canalesContados} · Categorías: ${categorias.length}`,
      'Formato: [tipo] nombre | id',
      '',
      ...lineas
    ].join('\n').trimEnd() + '\n'
  };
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
        const canales = await interaction.guild.channels.fetch();
        const { total, contenido } = armarCanales(interaction.guild, canales);
        const archivo = new AttachmentBuilder(Buffer.from(contenido, 'utf8'), {
          name: 'lista-canales-00Y4n.txt',
          description: 'Canales de texto, de voz y categorías, con sus IDs.'
        });
        return interaction.editReply({
          content: `Lista de canales generada. **${total}** canales, con categorías.\nFormato: \`[tipo] nombre | id\``,
          files: [archivo]
        });
      }

      const roles = await interaction.guild.roles.fetch();
      const lista = roles
        .sort((a, b) => b.position - a.position || a.name.localeCompare(b.name, 'es'))
        .map((role) => {
          const nombre = role.id === interaction.guild.id ? '@everyone' : role.name;
          return `${nombre} | ${role.id}`;
        });
      const contenido = [
        `LISTA COMPLETA DE ROLES — ${interaction.guild.name}`,
        `Total: ${lista.length} roles`,
        '',
        ...lista
      ].join('\n');
      const archivo = new AttachmentBuilder(Buffer.from(contenido, 'utf8'), {
        name: 'lista-roles-00Y4n.txt',
        description: 'Todos los roles del servidor con sus IDs.'
      });
      return interaction.editReply({
        content: `Lista de roles generada. **${lista.length}** roles.\nFormato: \`Nombre del rol | ID\``,
        files: [archivo]
      });
    } catch (error) {
      console.error('[lista-roles] Error:', error);
      return interaction.editReply('No se pudo generar la lista. Revisá que el bot pueda ver los canales y los roles, e intentá de nuevo.');
    }
  }
};
