import { MessageFlags, EmbedBuilder } from 'discord.js';
import { getPreset } from '../../config/embedPresets/index.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';

const LINK_SERVICIOS_PUBLICOS = 'https://discord.gg/xSvp5y6Fy';
const LINK_PAGINA = 'https://00y4ninformacion.grok.me';

async function buildBoostVentajas() {
  const star = E.mitadestrella || E.corona;
  const vehiculos = getPreset('vehiculos-restringidos');
  const vehiculosPayload = vehiculos ? await vehiculos.build() : { embeds: [] };

  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.mitadestrella || E.corona} __**Beneficios de Boostear**__`)
        .setDescription(
          `> __**Southwest Florida 00Y4n, Beneficios de boostear el servidor**__ ${E.aflotacoras || E.dot}\n\n` +
            `**Tier 1 — Seguidor (1 Boost)**\n` +
            `${star}: Permiso de imágenes\n` +
            `${star}: Prioridad en soporte por tickets\n` +
            `${star}: Rol de colaborador del servidor\n` +
            `${star}: Excepción de vehículos baneados\n` +
            `${star}: +2 espacios de registro de vehículos\n\n` +
            `**Tier 2 — Booster de Élite (2+ Boosts)**\n` +
            `Incluye todos los beneficios del Tier 1, además de:\n` +
            `${star}: Acceso anticipado a sesiones de Roleplay (FastPass)\n` +
            `${star}: Espacios ilimitados de registro de vehículos\n` +
            `${star}: Exención total de tarifas de registro vehicular (No hace falta tenerlo registrado)\n` +
            `${star}: Derecho a retirar tu auto confiscado una vez al mes gratis\n` +
            `${star}: Excepción de vehículos Restringidos (requiere aprobación del Host)\n` +
            `${star}: Solicitar el uso de un vehículo baneado poco común por sesión (requiere aprobación del Host)\n` +
            `${star}: Sugerencias e ideas de sesiones directamente al Alto Comando\n` +
            `${star}: Un aviso de cortesía por FRP (una sola vez; luego se aplica la moderación normal)\n` +
            `${star}: Acceso a sorteos y eventos exclusivos para Boosters\n` +
            `${star}: Adelantos exclusivos y previews de próximas actualizaciones\n\n` +
            `-# ¡Gracias por apoyar a 00Y4n! ${E.aflotacoras || E.dot}`
        )
        .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' }),
      ...vehiculosPayload.embeds
    ]
  };
}

async function buildRobloxComunidad() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.roblox} Roblox Comunidad`)
        .setDescription(
          `${E.dot} Debés hacer clic [aquí](https://www.roblox.com/es/communities/292739785/Clan-00Y4n#!/about) para acceder a la comunidad de Roblox de **Southwest Florida 00Y4n.**`
        )
        .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' })
    ]
  };
}

async function buildServiciosPublicos() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.estrella || E.corona || E.dot} Servidor de Servicios Públicos`)
        .setDescription(
          `${E.flecha} **División de Servicios Públicos 00Y4n** — departamentos de emergencia (policía, SEM, bomberos y más) vinculados al roleplay de Southwest Florida.\n\n` +
            `${E.dot} Para unirte al servidor de **Servicios Públicos**, hacé clic [**aquí**](${LINK_SERVICIOS_PUBLICOS}).\n\n` +
            `${E.dot} Una vez adentro vas a encontrar información, postulaciones y el soporte de departamentos.\n\n` +
            `-# Invitación: ${LINK_SERVICIOS_PUBLICOS}`
        )
        .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' })
    ]
  };
}

async function buildPaginaComunidad() {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.hyperlink || E.flecha || E.dot} Página de la comunidad`)
        .setDescription(
          `${E.dot} Debés hacer clic [aquí](${LINK_PAGINA}) para entrar a la página de **Southwest Florida 00Y4n.**\n\n` +
            `-# ${LINK_PAGINA}`
        )
        .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' })
    ]
  };
}

export default {
  name: 'embed_instructivo_menu',

  async execute(interaction) {
    const value = interaction.values?.[0];
    if (!value) {
      return interaction.reply({
        content: E.cruz + ' Opción inválida.',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    let payload;
    try {
      if (value === 'boost_ventajas') {
        payload = await buildBoostVentajas();
      } else if (value === 'roblox_comunidad') {
        payload = await buildRobloxComunidad();
      } else if (value === 'servicios_publicos') {
        payload = await buildServiciosPublicos();
      } else if (value === 'pagina_comunidad') {
        payload = await buildPaginaComunidad();
      } else {
        const preset = getPreset(value);
        if (!preset) {
          return interaction.editReply({
            content: E.cruz + ` Sección \`${value}\` no configurada aún.`
          });
        }
        payload = await preset.build({ interaction });
      }
    } catch (e) {
      console.error('[embed_instructivo_menu]', e);
      return interaction.editReply({
        content: E.cruz + ` Error: ${e?.message || e}`
      });
    }

    const embeds = payload?.embeds || [];
    return interaction.editReply({
      embeds: embeds.slice(0, 10),
      components: []
    });
  }
};
