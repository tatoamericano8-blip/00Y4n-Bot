import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits
} from 'discord.js';
import { parseHex } from './emojis-recolor.js';

const ROL_ALTO_COMANDO = '1528870731629465752';

const ROLES_COLOR = [
  ['Quarantine', '1497233350904250411'],
  ['Supervisor Ejecutivo', '1451956429345919008'],
  ['Co-Fundador', '1451970781277061286'],
  ['Gerente de Staff', '1452684893850177587'],
  ['Senior Administrador', '1459387617484472644'],
  ['Supervisor', '1523815697329684610'],
  ['Server Administrador', '1528873980797390918'],
  ['Coordinador de Staff', '1528873412410216700'],
  ['AC Aprendiz', '1586503556784201758'],
  ['Líder de Staff', '1528871575581884477'],
  ['Senior Staff', '1523834523077447811'],
  ['Server Staff', '1498822180920889436'],
  ['Junior Staff', '1511139104912441434'],
  ['Staff Aprendiz', '1525910197934100510'],
  ['Antiguo Staff', '1539343028504891472'],
  ['Honorable', '1454573361219895518'],
  ['Equipo de promocion 00Y4n', '1452804529115369665'],
  ['Videógrafo', '1496219550583230546'],
  ['Fotógrafo', '1487897740737249443'],
  ['Swfl | Development', '1457062787493925004'],
  ['Videógrafo (en proceso)', '1498115396329537556'],
  ['Ganador Del Meet Raro-5', '1497286147964145846'],
  ['Ciudadano del Día', '1530287573547880581'],
  ['Miembro 00Y4n', '1451950096471162992'],
  ['Nuevo Ganador Del Meet-1', '1497285955122368672'],
  ['Encuentra Subs', '1501002062341607524'],
  ['Alquimista', '1451964848224338033'],
  ['Comediante', '1521317927884816524'],
  ['Server Contribuidor', '1565748527756484628'],
  ['Ciudadano(s)', '1506800624493269057'],
  ['Nivel 50', '1497299752860127423'],
  ['Nivel 30', '1497299716927520878'],
  ['Nivel 15', '1497299682269855847'],
  ['Nivel 10', '1497299642725957733'],
  ['Nivel 5', '1497299611923120249'],
  ['Nivel 1', '1497299483686473888'],
  ['Asia', '1454973054521446573'],
  ['Africa', '1459198248538345666'],
  ['Europa', '1462127875846176944'],
  ['America del norte', '1463547256384000200'],
  ['America del sur', '1465367862158950481'],
  ['Oceania', '1491456037923061854'],
  ['Carmeet', '1491458302993891358'],
  ['Roleplay', '1503763201274413056'],
  ['Video nuevo Sub', '1491464224604422144'],
  ['Swfl Info', '1503762551257825352'],
  ['Anuncios', '1500884820715241542'],
  ['Chat revividor', '1500884914948804838']
];

function partirLista(items, max = 900) {
  const bloques = [];
  let actual = '';
  for (const item of items) {
    const linea = '• ' + item;
    if (actual && (actual.length + linea.length + 1) > max) {
      bloques.push(actual);
      actual = '';
    }
    actual += (actual ? '\n' : '') + linea;
  }
  if (actual) bloques.push(actual);
  return bloques;
}

export async function cambiarColoresRoles(interaction) {
  if (!interaction.member?.roles?.cache?.has(ROL_ALTO_COMANDO)) {
    return interaction.reply({
      content: '⛔ Este subcomando es exclusivo de **Alto Comando**.',
      flags: MessageFlags.Ephemeral
    });
  }

  const color = parseHex(interaction.options.getString('hex'));
  if (!color) {
    return interaction.reply({
      content: 'El código de color no es válido. Ingresá un hexadecimal de 6 dígitos, por ejemplo `#C0392B`.',
      flags: MessageFlags.Ephemeral
    });
  }

  const botMember = interaction.guild.members.me;
  if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return interaction.reply({
      content: 'No puedo modificar los roles: necesito el permiso **Gestionar roles**.',
      flags: MessageFlags.Ephemeral
    });
  }

  await interaction.guild.roles.fetch();
  const encontrados = ROLES_COLOR
    .map(([nombre, id]) => ({ nombre, id, role: interaction.guild.roles.cache.get(id) }))
    .filter((item) => item.role);
  const inexistentes = ROLES_COLOR.filter(([, id]) => !interaction.guild.roles.cache.has(id));

  if (!encontrados.length) {
    return interaction.reply({
      content: 'No se encontró ninguno de los roles configurados en este servidor. No se modificó nada.',
      flags: MessageFlags.Ephemeral
    });
  }

  const lista = partirLista(encontrados.map(({ nombre }) => nombre));
  const embed = new EmbedBuilder()
    .setColor(color.hex)
    .setTitle('Revamp · Cambio masivo de colores')
    .setDescription(
      'Se aplicará el color indicado a los roles de esta lista.\n\n' +
      '**Nuevo color:** `' + color.hex + '`\n' +
      '**Roles encontrados:** ' + encontrados.length + '\n' +
      '**Roles no encontrados:** ' + inexistentes.length
    )
    .addFields(lista.map((value, index) => ({
      name: index === 0 ? 'Roles incluidos' : 'Continuación',
      value
    })))
    .setFooter({ text: 'Solo se modificarán los colores. Los demás ajustes de los roles no cambiarán.' });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('revamp_roles_color_confirmar')
      .setLabel('Confirmar cambio')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('revamp_roles_color_cancelar')
      .setLabel('Cancelar')
      .setStyle(ButtonStyle.Secondary)
  );

  await interaction.reply({
    embeds: [embed],
    components: [row],
    flags: MessageFlags.Ephemeral
  });

  const message = await interaction.fetchReply();
  let decision;
  try {
    decision = await message.awaitMessageComponent({
      time: 60_000,
      filter: (i) => i.user.id === interaction.user.id &&
        ['revamp_roles_color_confirmar', 'revamp_roles_color_cancelar'].includes(i.customId)
    });
  } catch {
    return interaction.editReply({
      content: '⌛ La confirmación expiró. No se modificó ningún rol.',
      embeds: [],
      components: []
    });
  }

  if (decision.customId === 'revamp_roles_color_cancelar') {
    return decision.update({
      content: 'Cambio cancelado. No se modificó ningún rol.',
      embeds: [],
      components: []
    });
  }

  await decision.update({
    content: 'Aplicando el color ' + color.hex + ' a los roles seleccionados…',
    embeds: [],
    components: []
  });

  let cambiados = 0;
  const fallidos = [];
  for (const item of encontrados) {
    try {
      if (!item.role.editable) {
        fallidos.push(item.nombre + ' (posición superior al bot)');
        continue;
      }
      await item.role.setColor(color.hex, 'Revamp de colores autorizada por ' + interaction.user.tag);
      cambiados++;
    } catch (error) {
      fallidos.push(item.nombre + ' (' + String(error?.message || 'error').slice(0, 100) + ')');
    }
  }

  const resultado = new EmbedBuilder()
    .setColor(fallidos.length ? '#E0A12B' : color.hex)
    .setTitle('Revamp · Resultado del cambio')
    .setDescription(
      '**Color solicitado:** `' + color.hex + '`\n' +
      '**Roles modificados:** ' + cambiados + '/' + encontrados.length + '\n' +
      '**Roles no encontrados:** ' + inexistentes.length + '\n' +
      '**Roles con errores:** ' + fallidos.length
    );

  if (fallidos.length) {
    resultado.addFields({
      name: 'No se pudieron modificar',
      value: fallidos.slice(0, 15).map((x) => '• ' + x).join('\n').slice(0, 1024)
    });
  }
  if (inexistentes.length) {
    resultado.addFields({
      name: 'IDs no encontrados',
      value: inexistentes.slice(0, 15).map(([nombre, id]) => '• ' + nombre + ' (`' + id + '`)').join('\n').slice(0, 1024)
    });
  }

  return interaction.editReply({ embeds: [resultado], content: null });
}
