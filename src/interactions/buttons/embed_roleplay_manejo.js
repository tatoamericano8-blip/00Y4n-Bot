import { EmbedBuilder, MessageFlags } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../../config/emojis.js';

/**
 * Botón del preset Roleplay Manejo.
 * customId: embed_roleplay_manejo:esenciales
 */
function buildEsenciales() {
  return new EmbedBuilder()
    .setColor(PRIMARIO)
    .setTitle(`${E.manual || E.llaves || ''} Esenciales de conducción`)
    .setDescription(
      `${E.dot || '•'} Se recomienda tener **licencia**, **matrícula** y **seguro** activos. Sin eso, la policía puede multarte, citarte o **incautar** el vehículo en sesión.\n\n` +
        `${E.flecha || '→'} **Licencia de conducir**\n` +
        `Rendirme el teórico con \`/licencia examen\`, después tramitala con \`/licencia tramitar\`. Estado: \`/licencia estado\`. También existe la vía express en \`/tienda abrir\` → Permisos y Seguros.\n\n` +
        `${E.flecha || '→'} **Matricular un vehículo**\n` +
        `Usá \`/matricular registrar\` en el canal de comandos (marca, modelo, año, color y patente).\n\n` +
        `${E.flecha || '→'} **Seguro**\n` +
        `Comprá Seguro Regular o de Lujo en \`/tienda abrir\` → **Permisos y Seguros**. Da descuento al pagar multas y se renueva cada 7 días.\n\n` +
        `${E.flecha || '→'} **Permiso para tráileres y barcos** *(nuevo)*\n` +
        `1. Compralo en \`/tienda abrir\` → Permisos y Seguros (**$9.350**).\n` +
        `2. Rendié la evaluación con \`/permiso-nautico examen\` (aprobás con **4/5**).\n` +
        `3. Al aprobar recibís el rol y podés usar **tráileres y embarcaciones** en sesión de forma autorizada.\n` +
        `Sin el permiso, el staff puede sancionarte por uso no autorizado.\n\n` +
        `${E.dot || '•'} Ante duda en sesión: preguntá al **host** o abrí ticket de soporte.`
    )
    .setFooter({ text: 'Southwest Florida Comunidad 00Y4n' });
}

export default {
  name: 'embed_roleplay_manejo',
  customId: 'embed_roleplay_manejo',

  async execute(interaction, client, args = []) {
    let value = Array.isArray(args) ? args[0] : args;
    if (!value && interaction.customId?.includes(':')) {
      value = interaction.customId.split(':').slice(1).join(':');
    }

    if (value !== 'esenciales') {
      return interaction.reply({
        content: `${E.cruz || '❌'} Opción inválida.`,
        flags: MessageFlags.Ephemeral
      });
    }

    return interaction.reply({
      embeds: [buildEsenciales()],
      flags: MessageFlags.Ephemeral
    });
  },

  async run(client, interaction) {
    return this.execute(interaction, client);
  }
};
