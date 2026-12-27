import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { E } from '../../config/emojis.js';
import {
  ROLE_EQUIPO_PROPIETARIOS,
  cooldownSesionActivo,
  eximirCooldownSesion
} from '../../utils/cooldownSesiones.js';

const ROL_GERENTE = '1452684893850177587';
const ROL_ALTO = '1528870731629465752';
const COMANDO = 'inicio_swfl';

export default {
  data: new SlashCommandBuilder()
    .setName('sacar-cooldown')
    .setDescription('Le saca a un staff el cooldown para iniciar una sesión.')
    .addUserOption((o) =>
      o.setName('usuario').setDescription('Staff al que se le saca el cooldown de inicio.').setRequired(true)
    ),

  async execute(interaction) {
    const member = interaction.member;
    const puede =
      member.roles.cache.has(ROL_GERENTE) ||
      member.roles.cache.has(ROL_ALTO) ||
      member.roles.cache.has(ROLE_EQUIPO_PROPIETARIOS);
    if (!puede) {
      return interaction.reply({
        content: E.cruz + ' Solo **Gerente de Staff**, **Alto Comando** o **Equipo de Propietarios** puede sacar ese cooldown.',
        flags: MessageFlags.Ephemeral
      });
    }

    const usuario = interaction.options.getUser('usuario');
    const objetivo = await interaction.guild.members.fetch(usuario.id).catch(() => null);
    if (!objetivo) {
      return interaction.reply({
        content: E.cruz + ' Ese usuario no está en el servidor.',
        flags: MessageFlags.Ephemeral
      });
    }

    const until = cooldownSesionActivo(interaction.guildId, COMANDO);
    eximirCooldownSesion(interaction.guildId, COMANDO, usuario.id);

    const cuando = until ? ` El cooldown del servidor seguía hasta <t:${Math.floor(until / 1000)}:R>.` : ' Ahora no había un cooldown activo; igual puede iniciar.';
    return interaction.reply({
      content:
        (E.tilde || '') +
        ` <@${usuario.id}> ya puede iniciar sesión.` +
        cuando +
        ' Los demás staff siguen con el cooldown.',
      flags: MessageFlags.Ephemeral
    });
  }
};
