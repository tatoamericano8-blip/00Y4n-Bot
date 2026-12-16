import { AttachmentBuilder, MessageFlags } from 'discord.js';

const ROL_ALTO_COMANDO = '1524139038251159602';

export default {
  data: {
    name: 'lista-roles',
    description: 'Genera una lista de todos los roles del servidor junto con sus IDs.'
  },

  async execute(interaction) {
    if (!interaction.member?.roles?.cache?.has(ROL_ALTO_COMANDO)) {
      return interaction.reply({
        content: '⛔ Solo los miembros de **Alto Comando** pueden utilizar este comando.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const roles = await interaction.guild.roles.fetch();

      const lista = roles
        .sort((a, b) => b.position - a.position || a.name.localeCompare(b.name, 'es'))
        .map(role => {
          const nombre = role.id === interaction.guild.id ? '@everyone' : role.name;
          return `${nombre} | ${role.id}`;
        });

      const contenido = [
        `LISTA COMPLETA DE ROLES — ${interaction.guild.name}`,
        `Total: ${lista.length} roles`,
        '',
        ...lista
      ].join('\n');

      const archivo = new AttachmentBuilder(
        Buffer.from(contenido, 'utf8'),
        { name: 'lista-roles-00Y4n.txt', description: 'Todos los roles del servidor con sus IDs.' }
      );

      return interaction.editReply({
        content: `📋 **Lista completa de roles generada.**\nSe encontraron **${lista.length} roles**. Descargá el archivo adjunto para copiar los nombres y sus IDs.\nFormato: \`Nombre del rol | ID\``,
        files: [archivo]
      });
    } catch (error) {
      console.error('[lista-roles] Error al obtener roles:', error);
      return interaction.editReply('❌ No se pudo generar la lista de roles. Revisá que el bot tenga acceso a los roles del servidor e intentá nuevamente.');
    }
  }
};
