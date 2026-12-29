import {
  SlashCommandBuilder,
  EmbedBuilder,
  AttachmentBuilder,
  MessageFlags
} from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../../config/emojis.js';
import {
  PAPELES,
  OWNER_ROLE_ID,
  formatPlata,
  titulo,
  vistaPiso,
  vistaGaraje,
  vistaPizarra,
  ofertar,
  llevar,
  soltar,
  tickLote
} from '../../utils/gestorLote.js';
import { renderLoteGaraje, renderLotePizarra } from '../../utils/renderLote.js';
import { buildLotePisoPayload } from '../../utils/lotePanel.js';

export default {
  data: new SlashCommandBuilder()
    .setName('lote')
    .setDescription('Lote de usados de 00Y4n. Carteles, ofertas y garaje.')
    .addSubcommand((s) => s.setName('piso').setDescription('Ver los autos que están en la fila.'))
    .addSubcommand((s) =>
      s
        .setName('ofertar')
        .setDescription('Regatear un auto. Si la oferta llega, es tuyo.')
        .addStringOption((o) =>
          o
            .setName('codigo')
            .setDescription('Número del auto, por ejemplo 1842')
            .setRequired(true)
            .setAutocomplete(true)
        )
        .addIntegerOption((o) =>
          o
            .setName('monto')
            .setDescription('Lo que ofrecés, sin los papeles')
            .setRequired(true)
            .setMinValue(1000)
            .setMaxValue(2000000)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('llevar')
        .setDescription('Pagar el cartel y llevártelo, sin regatear.')
        .addStringOption((o) =>
          o
            .setName('codigo')
            .setDescription('Número del auto')
            .setRequired(true)
            .setAutocomplete(true)
        )
    )
    .addSubcommand((s) => s.setName('garaje').setDescription('Los autos que compraste y lo que te dan hoy.'))
    .addSubcommand((s) =>
      s
        .setName('soltar')
        .setDescription('Venderle un auto de tu garaje al lote.')
        .addStringOption((o) =>
          o
            .setName('codigo')
            .setDescription('Número del auto en tu garaje')
            .setRequired(true)
            .setAutocomplete(true)
        )
    )
    .addSubcommand((s) => s.setName('pizarra').setDescription('Qué entró, qué bajó y qué se fue en la última vuelta.'))
    .addSubcommand((s) =>
      s.setName('mover').setDescription('Propietarios: mover la fila ahora, sin esperar 5 minutos.')
    ),

  async autocomplete(interaction) {
    const sub = interaction.options.getSubcommand(false);
    const focused = interaction.options.getFocused(true);
    const q = String(focused?.value || '').replace('#', '').toLowerCase();
    if (focused?.name !== 'codigo') return interaction.respond([]);

    if (sub === 'soltar') {
      const garage = await vistaGaraje(interaction.user.id);
      const choices = garage
        .filter((c) => `${c.id} ${c.modelo}`.toLowerCase().includes(q))
        .slice(0, 25)
        .map((c) => ({
          name: `#${c.id} — ${titulo(c)} · te dan ${formatPlata(c.valor)}`.slice(0, 100),
          value: String(c.id)
        }));
      return interaction.respond(choices);
    }

    const { cars } = await vistaPiso();
    const choices = cars
      .filter((c) => `${c.id} ${c.modelo} ${c.anio}`.toLowerCase().includes(q))
      .slice(0, 25)
      .map((c) => ({
        name: `#${c.id} — ${titulo(c)} · ${formatPlata(c.pedido)}`.slice(0, 100),
        value: String(c.id)
      }));
    return interaction.respond(choices);
  },

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'piso') {
      await interaction.deferReply();
      return interaction.editReply(await buildLotePisoPayload(0));
    }

    if (sub === 'ofertar') {
      await interaction.deferReply();
      const res = await ofertar(
        interaction.user.id,
        interaction.options.getString('codigo'),
        interaction.options.getInteger('monto')
      );
      if (!res.ok) {
        return interaction.editReply({ content: `${E.cruz || '❌'} ${res.error}` });
      }
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.auto || ''} Oferta aceptada`)
        .setDescription(
          `**#${res.car.id}** · ${titulo(res.car)}\n` +
            `${res.car.color} · ${res.car.nota}\n\n` +
            `**Oferta:** ${formatPlata(res.offer)}\n` +
            `**Papeles:** ${formatPlata(res.papeles)}\n` +
            `**Total:** ${formatPlata(res.total)}\n` +
            `**Saldo:** ${formatPlata(res.saldo)}`
        )
        .setFooter({ text: 'No es un auto de la sesión. Mirá /lote garaje.' })
        .setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    }

    if (sub === 'llevar') {
      await interaction.deferReply();
      const res = await llevar(interaction.user.id, interaction.options.getString('codigo'));
      if (!res.ok) {
        return interaction.editReply({ content: `${E.cruz || '❌'} ${res.error}` });
      }
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.auto || ''} Te lo llevaste`)
        .setDescription(
          `Pagaste el cartel de **#${res.car.id}** · ${titulo(res.car)}.\n` +
            `${res.car.color} · ${res.car.nota}\n\n` +
            `**Total con papeles:** ${formatPlata(res.total)}\n` +
            `**Saldo:** ${formatPlata(res.saldo)}`
        )
        .setFooter({ text: 'El cartel no se regatea. Para eso está /lote ofertar.' })
        .setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    }

    if (sub === 'garaje') {
      await interaction.deferReply();
      const cars = await vistaGaraje(interaction.user.id);
      if (!cars.length) {
        return interaction.editReply({
          content: `${E.dot || '•'} El garaje está vacío. Mirá \`/lote piso\` y ofertá, o pagá un cartel con \`/lote llevar\`.`
        });
      }
      const png = await renderLoteGaraje(cars);
      const file = new AttachmentBuilder(png, { name: 'lote_garaje.png' });
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.auto || ''} Garaje — ${interaction.user.username}`)
        .setDescription(`Hasta 3 autos. Lo que te dan hoy se mueve cada 5 minutos.\nPapeles de compra: ${formatPlata(PAPELES)}.`)
        .setImage('attachment://lote_garaje.png')
        .setFooter({ text: '/lote soltar · código del auto' })
        .setTimestamp();
      return interaction.editReply({ embeds: [embed], files: [file] });
    }

    if (sub === 'soltar') {
      await interaction.deferReply();
      const res = await soltar(interaction.user.id, interaction.options.getString('codigo'));
      if (!res.ok) {
        return interaction.editReply({ content: `${E.cruz || '❌'} ${res.error}` });
      }
      const diff = res.valor - res.pagado;
      const signo = diff > 0 ? '+' : diff < 0 ? '−' : '';
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.dinero || ''} El lote se lo quedó`)
        .setDescription(
          `**#${res.car.id}** · ${titulo(res.car)}\n\n` +
            `**Te dan:** ${formatPlata(res.valor)}\n` +
            `**Habías pagado:** ${formatPlata(res.pagado)}\n` +
            `**Diferencia:** ${signo}${formatPlata(Math.abs(diff))}\n` +
            `**Saldo:** ${formatPlata(res.saldo)}`
        )
        .setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    }

    if (sub === 'pizarra') {
      await interaction.deferReply();
      const { events } = await vistaPizarra();
      const png = await renderLotePizarra(events);
      const file = new AttachmentBuilder(png, { name: 'lote_pizarra.png' });
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.auto || ''} Pizarra del lote`)
        .setDescription('Lo que hizo la fila en la última vuelta. Un cartel barato se lo puede llevar otro.')
        .setImage('attachment://lote_pizarra.png')
        .setFooter({ text: 'Se actualiza cada 5 minutos' })
        .setTimestamp();
      return interaction.editReply({ embeds: [embed], files: [file] });
    }

    if (sub === 'mover') {
      const member = interaction.member;
      const has = member?.roles?.cache?.has(OWNER_ROLE_ID) || member?.permissions?.has?.('Administrator');
      if (!has) {
        return interaction.reply({
          content: `${E.cruz || '❌'} Solo el **Equipo de Propietarios** puede mover la fila a mano.`,
          flags: MessageFlags.Ephemeral
        });
      }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const { events } = await tickLote();
      const png = await renderLotePizarra(events);
      const file = new AttachmentBuilder(png, { name: 'lote_pizarra.png' });
      const embed = new EmbedBuilder()
        .setColor(PRIMARIO)
        .setTitle(`${E.tilde || ''} Fila movida`)
        .setDescription('Los carteles ya cambiaron. El resto lo ve en `/lote piso` y `/lote pizarra`.')
        .setImage('attachment://lote_pizarra.png')
        .setTimestamp();
      return interaction.editReply({ embeds: [embed], files: [file] });
    }
  }
};
