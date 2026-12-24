import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import { formatMoney } from '../../config/tiendaServer.js';
import { E } from '../../config/emojis.js';
import { PRIMARIO } from '../../utils/colores.js';
import {
  casasAlquilables,
  cortarContrato,
  listarOfertas,
  publicarOferta,
  rangoPrecio,
  retirarOferta,
  textoModo,
  tomarOferta
} from '../../utils/gestorAlquileres.js';

const casas = casasAlquilables();
const choices = casas.map((c) => ({ name: c.name.slice(0, 100), value: c.id }));

function casaPorId(id) {
  return casas.find((c) => c.id === id) || null;
}

function embed(desc) {
  return new EmbedBuilder()
    .setColor(PRIMARIO)
    .setDescription(desc)
    .setFooter({ text: 'Southwest Florida Comunidad 00Y4n' });
}

export default {
  data: new SlashCommandBuilder()
    .setName('alquiler')
    .setDescription('Publicar, tomar o cortar el alquiler de una casa que ya es tuya.')
    .addSubcommand((s) =>
      s
        .setName('publicar')
        .setDescription('Poner tu casa en alquiler. El precio lo elegís vos, dentro del tope.')
        .addStringOption((o) => o.setName('casa').setDescription('Casa de la que sos dueño').setRequired(true).addChoices(...choices))
        .addIntegerOption((o) =>
          o.setName('precio').setDescription('Monto del período (semana o pago único)').setRequired(true).setMinValue(1000).setMaxValue(5000000)
        )
        .addStringOption((o) =>
          o
            .setName('cobro')
            .setDescription('Cómo se paga')
            .setRequired(true)
            .addChoices(
              { name: 'Semanal (se renueva solo)', value: 'semanal' },
              { name: 'Pago único (dura 7 días)', value: 'unico' }
            )
        )
    )
    .addSubcommand((s) =>
      s
        .setName('retirar')
        .setDescription('Sacar tu publicación si todavía nadie la alquiló.')
        .addStringOption((o) => o.setName('casa').setDescription('Casa publicada').setRequired(true).addChoices(...choices))
    )
    .addSubcommand((s) =>
      s.setName('lista').setDescription('Ver las casas que están libres para alquilar.')
    )
    .addSubcommand((s) =>
      s
        .setName('tomar')
        .setDescription('Alquilar una casa publicada. Se paga el primer período al instante.')
        .addUserOption((o) => o.setName('dueno').setDescription('Dueño de la publicación').setRequired(true))
        .addStringOption((o) => o.setName('casa').setDescription('Casa').setRequired(true).addChoices(...choices))
    )
    .addSubcommand((s) =>
      s
        .setName('cortar')
        .setDescription('Terminar un contrato. Lo puede hacer el dueño o el inquilino. Sin reembolso.')
        .addStringOption((o) => o.setName('casa').setDescription('Casa del contrato').setRequired(true).addChoices(...choices))
        .addUserOption((o) => o.setName('usuario').setDescription('La otra persona, si tenés más de un contrato de esa casa').setRequired(false))
    )
    .addSubcommand((s) =>
      s
        .setName('verificar')
        .setDescription('Ver si alguien tiene una casa alquilada. Sirve para no aplicar la §220 de más.')
        .addUserOption((o) => o.setName('usuario').setDescription('Ciudadano a revisar').setRequired(false))
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (!interaction.guild || !interaction.member) {
      return interaction.editReply({ embeds: [embed(`${E.cruz} Este comando se usa dentro del servidor.`)] });
    }

    if (!choices.length) {
      return interaction.editReply({ embeds: [embed(`${E.cruz} No hay casas configuradas para alquilar.`)] });
    }

    if (sub === 'lista') {
      const ofertas = (await listarOfertas()).filter((o) => o.estado === 'disponible');
      if (!ofertas.length) {
        return interaction.editReply({ embeds: [embed(`${E.llaves} No hay casas publicadas ahora.`)] });
      }
      const lines = ofertas.slice(0, 20).map((o) => {
        const casa = casaPorId(o.casaId);
        return `${E.dot} **${casa?.name || o.casaId}** · ${textoModo(o)}\n> Dueño: <@${o.ownerId}>`;
      });
      const extra = ofertas.length > 20 ? `\n\n-# Hay ${ofertas.length - 20} publicaciones más.` : '';
      return interaction.editReply({
        embeds: [embed(`${E.llaves} **Casas en alquiler**\n\n${lines.join('\n')}${extra}\n\nPara entrar: \`/alquiler tomar\`.`)]
      });
    }

    if (sub === 'verificar') {
      const user = interaction.options.getUser('usuario') || interaction.user;
      const ofertas = await listarOfertas();
      const comoDueno = ofertas.filter((o) => String(o.ownerId) === user.id);
      const comoInquilino = ofertas.filter((o) => o.estado === 'alquilada' && String(o.tenantId) === user.id);
      const linea = (o) => {
        const casa = casaPorId(o.casaId);
        const nombre = casa?.name || o.casaId;
        if (o.estado === 'alquilada') return `${E.dot} **${nombre}** · inquilino <@${o.tenantId}> · ${textoModo(o)}`;
        return `${E.dot} **${nombre}** · publicada, sin inquilino · ${textoModo(o)}`;
      };
      const bloques = [];
      if (comoDueno.length) bloques.push(`**Como dueño**\n${comoDueno.map(linea).join('\n')}`);
      if (comoInquilino.length) {
        bloques.push(
          `**Como inquilino**\n${comoInquilino
            .map((o) => `${E.dot} **${casaPorId(o.casaId)?.name || o.casaId}** · dueño <@${o.ownerId}> · ${textoModo(o)}`)
            .join('\n')}\n-# Contrato vigente: puede ocupar la vivienda. No corresponde la infracción §220.`
        );
      }
      const desc = bloques.length
        ? `${E.llaves} <@${user.id}>\n\n${bloques.join('\n\n')}`
        : `${E.llaves} <@${user.id}> no tiene casas publicadas ni alquiladas.`;
      return interaction.editReply({ embeds: [embed(desc)] });
    }

    if (sub === 'publicar') {
      const casa = casaPorId(interaction.options.getString('casa'));
      const precio = interaction.options.getInteger('precio');
      const modo = interaction.options.getString('cobro');
      const res = await publicarOferta(interaction.member, casa, precio, modo);
      if (!res.ok) return interaction.editReply({ embeds: [embed(`${E.cruz} ${res.mensaje}`)] });
      const { min, max } = rangoPrecio(casa);
      await interaction.editReply({
        embeds: [embed(`${E.tilde} ${res.mensaje}\n${E.dot} Tope de esta casa: **${formatMoney(min)}** a **${formatMoney(max)}**.`)]
      });
      await interaction.channel?.send({
        embeds: [embed(
          `${E.llaves} <@${interaction.user.id}> ${res.actualizo ? 'actualizó' : 'publicó'} **${casa.name}**.\n${E.dot} ${textoModo(res.oferta)}\n${E.dot} Se toma con \`/alquiler tomar\`.`
        )]
      }).catch(() => null);
      return;
    }

    if (sub === 'retirar') {
      const casa = casaPorId(interaction.options.getString('casa'));
      const res = await retirarOferta(interaction.member, casa);
      return interaction.editReply({ embeds: [embed(`${res.ok ? E.tilde : E.cruz} ${res.mensaje}`)] });
    }

    if (sub === 'tomar') {
      const dueno = interaction.options.getUser('dueno');
      const casa = casaPorId(interaction.options.getString('casa'));
      if (!dueno || dueno.bot) {
        return interaction.editReply({ embeds: [embed(`${E.cruz} Elegí a un ciudadano, no a un bot.`)] });
      }
      const res = await tomarOferta(interaction.member, dueno.id, casa);
      if (!res.ok) return interaction.editReply({ embeds: [embed(`${E.cruz} ${res.mensaje}`)] });
      await interaction.editReply({
        embeds: [embed(
          `${E.tilde} ${res.mensaje}\n${E.dot} El rol de la casa sigue siendo del dueño.\n${E.dot} Mientras el contrato esté activo podés ocuparla: no corresponde la §220.\n${E.dot} Figura en \`/perfil\` → Inventario.`
        )]
      });
      try {
        const user = await interaction.client.users.fetch(dueno.id);
        await user.send({
          embeds: [embed(`${E.llaves} <@${interaction.user.id}> alquiló tu **${casa.name}**.\n${E.dot} ${textoModo(res.oferta)}\n${E.dot} El dinero ya está en tu saldo.`)]
        });
      } catch (_) {}
      await interaction.channel?.send({
        embeds: [embed(`${E.llaves} <@${interaction.user.id}> alquiló **${casa.name}** de <@${dueno.id}>.\n${E.dot} ${textoModo(res.oferta)}`)]
      }).catch(() => null);
      return;
    }

    if (sub === 'cortar') {
      const casa = casaPorId(interaction.options.getString('casa'));
      const otro = interaction.options.getUser('usuario');
      const res = await cortarContrato(interaction.member, casa, otro?.id || null);
      if (!res.ok) return interaction.editReply({ embeds: [embed(`${E.cruz} ${res.mensaje}`)] });
      await interaction.editReply({ embeds: [embed(`${E.tilde} ${res.mensaje}`)] });
      const otroId = String(res.ownerId) === interaction.user.id ? res.tenantId : res.ownerId;
      try {
        const user = await interaction.client.users.fetch(otroId);
        await user.send({
          embeds: [embed(`${E.llaves} <@${interaction.user.id}> cortó el alquiler de **${casa.name}**.\n${E.dot} No hay reembolso del período ya pago.`)]
        });
      } catch (_) {}
      await interaction.channel?.send({
        embeds: [embed(`${E.llaves} Se terminó el alquiler de **${casa.name}** entre <@${res.ownerId}> y <@${res.tenantId}>.`)]
      }).catch(() => null);
    }
  }
};
