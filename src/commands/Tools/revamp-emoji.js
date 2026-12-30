import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} from 'discord.js';
import {
  parseHex,
  descargar,
  procesar,
  sleep,
  formatearTiempo
} from './emojis-recolor.js';

const ROL_PERMITIDO = '1451956429345919008';
const LOTE = 40;
const PAUSA_LOTE = 30 * 60 * 1000;
const PAUSA_EMOJI = 1200;
const enCurso = new Set();

function limpiarNombre(nombre) {
  let limpio = String(nombre || 'emoji')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (limpio.length < 2) limpio = 'emoji';
  return limpio.slice(0, 32);
}

function aplicarPrefijo(nombre, prefijo, nuevo) {
  const original = String(nombre || '');
  const p = String(prefijo || '').trim().toLowerCase();
  if (!p || !nuevo || !original.toLowerCase().startsWith(p)) return limpiarNombre(original);
  let resto = original.slice(p.length);
  let pref = String(nuevo).trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!pref) return limpiarNombre(original);
  if (p.endsWith('_') && !pref.endsWith('_') && resto && !resto.startsWith('_')) pref += '_';
  return limpiarNombre(pref + resto);
}

async function crearEmoji(guild, data) {
  for (let intento = 0; intento < 4; intento++) {
    try {
      return await guild.emojis.create(data);
    } catch (e) {
      const retry = Number(e?.rawError?.retry_after ?? 0);
      const lib = Number(e?.retryAfter ?? 0);
      const limitado = e?.status === 429 || e?.code === 429 || retry > 0 || lib > 0 || /rate limit/i.test(String(e?.message || ''));
      if (limitado && intento < 3) {
        const ms = retry > 0 ? retry * 1000 : lib > 1000 ? lib : lib > 0 ? lib * 1000 : 60_000;
        await sleep(ms + 1000);
        continue;
      }
      if (e?.code === 30008 || /maximum number of emojis/i.test(String(e?.message || ''))) {
        const err = new Error('El servidor llegó al máximo de emojis.');
        err.lleno = true;
        throw err;
      }
      throw e;
    }
  }
  throw new Error('Discord sigue limitando la subida de emojis.');
}

function partir(texto, max) {
  const trozos = [];
  let actual = '';
  for (const parte of texto.split(' ')) {
    const suma = actual ? actual + ' ' + parte : parte;
    if (suma.length > max) {
      if (actual) trozos.push(actual);
      actual = parte;
    } else actual = suma;
  }
  if (actual) trozos.push(actual);
  return trozos;
}

async function avisar(interaction, content) {
  const canal = interaction.channel;
  if (canal?.isTextBased?.()) {
    for (const pedazo of partir(content, 1900)) {
      const enviado = await canal.send({ content: pedazo }).catch(() => null);
      if (!enviado) {
        await interaction.followUp({ content: pedazo, flags: MessageFlags.Ephemeral }).catch(() => null);
      }
    }
    return;
  }
  await interaction.followUp({ content: content.slice(0, 1900), flags: MessageFlags.Ephemeral }).catch(() => null);
}

export default {
  data: new SlashCommandBuilder()
    .setName('revamp-emoji')
    .setDescription('Recolorea los emojis de este servidor que empiecen con un prefijo.')
    .addStringOption((o) =>
      o.setName('hexcode').setDescription('Color hex, por ejemplo #D94343').setRequired(true).setMaxLength(7)
    )
    .addStringOption((o) =>
      o
        .setName('prefijo')
        .setDescription('Prefijo de los emojis de este servidor. Por defecto orange_')
        .setRequired(false)
        .setMaxLength(20)
    )
    .addStringOption((o) =>
      o
        .setName('nuevo_prefijo')
        .setDescription('Reemplaza el prefijo. Lo que sigue del nombre queda igual')
        .setRequired(false)
        .setMaxLength(20)
    )
    .setDefaultMemberPermissions(null),

  async execute(interaction) {
    if (!interaction.member.roles.cache.has(ROL_PERMITIDO)) {
      return interaction.reply({
        content: 'Acceso denegado. Este comando es exclusivo del rol **Supervisor Ejecutivo**.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageGuildExpressions)) {
      return interaction.reply({
        content: 'El bot necesita el permiso **Gestionar expresiones** (emojis).',
        flags: MessageFlags.Ephemeral
      });
    }

    const color = parseHex(interaction.options.getString('hexcode'));
    if (!color) {
      return interaction.reply({
        content: 'Color inválido. Usá un hex de 6 dígitos, por ejemplo `#D94343`.',
        flags: MessageFlags.Ephemeral
      });
    }

    const prefijo = (interaction.options.getString('prefijo') || 'orange_').trim().toLowerCase();
    const nuevo = interaction.options.getString('nuevo_prefijo');
    if (!nuevo) {
      return interaction.reply({
        content: 'Pasá `nuevo_prefijo`. Si no, el nombre queda igual y ese emoji ya existe en este servidor.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (enCurso.has(interaction.guildId)) {
      return interaction.reply({
        content: 'Ya hay un revamp corriendo en este servidor. Esperá a que termine el lote.',
        flags: MessageFlags.Ephemeral
      });
    }

    return ejecutarRevampEmoji(interaction, color, prefijo, nuevo);
  }
};

export async function ejecutarRevampEmoji(interaction, color, prefijo, nuevo) {
  if (enCurso.has(interaction.guildId)) {
    const content = 'Ya hay un revamp de emojis corriendo en este servidor. Esperá a que termine el lote.';
    if (interaction.deferred || interaction.replied) return interaction.editReply({ content });
    return interaction.reply({ content, flags: MessageFlags.Ephemeral });
  }

  enCurso.add(interaction.guildId);
  const inicio = Date.now();
  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  }

  try {
      const lista = await interaction.guild.emojis.fetch().catch(() => null);
      const trabajos = [...(lista?.values() || [])]
        .filter((emoji) => emoji.name?.toLowerCase().startsWith(prefijo))
        .map((emoji) => ({ name: emoji.name, id: emoji.id, animated: !!emoji.animated }));

      if (!trabajos.length) {
        await interaction.editReply({
          content: 'En este servidor no hay emojis que empiecen con `' + prefijo + '`.'
        });
        return;
      }

      const existentes = new Set(trabajos.map((e) => e.name.toLowerCase()));
      for (const emoji of lista.values()) existentes.add(emoji.name.toLowerCase());

      const lotes = Math.ceil(trabajos.length / LOTE);
      await interaction.editReply({
        content:
          'En este servidor hay **' +
          trabajos.length +
          '** emojis con `' +
          prefijo +
          '`. Van de a **' +
          LOTE +
          '**' +
          (lotes > 1 ? ' y entre lote y lote espera **30 minutos**' : '') +
          '. El recolor es el de `/recolor`. Los originales se quedan.'
      });

      let ok = 0;
      let fail = 0;
      let ya = 0;
      const errores = [];
      let lleno = false;

      for (let lote = 0; lote < lotes; lote++) {
        if (lleno) break;
        if (lote > 0) {
          await avisar(
            interaction,
            'Lote **' +
              lote +
              '/' +
              lotes +
              '** listo. Quedan **' +
              (trabajos.length - lote * LOTE) +
              '**. Sigo en 30 minutos.'
          );
          await sleep(PAUSA_LOTE);
        }

        const grupo = trabajos.slice(lote * LOTE, lote * LOTE + LOTE);
        const creados = [];
        for (let i = 0; i < grupo.length; i++) {
          const job = grupo[i];
          const nombre = aplicarPrefijo(job.name, prefijo, nuevo);
          if (!nombre || nombre === job.name.toLowerCase() || existentes.has(nombre)) {
            ya++;
            continue;
          }
          existentes.add(nombre);
          try {
            const desc = await descargar(job.id, job.animated);
            const proc = await procesar(desc.buffer, color, job.animated || desc.animado);
            const creado = await crearEmoji(interaction.guild, {
              attachment: proc.buffer,
              name: nombre,
              reason: 'Revamp ' + color.hex + ' por ' + interaction.user.tag
            });
            interaction.guild.emojis.cache.set(creado.id, creado);
            creados.push((creado.animated ? '<a:' : '<:') + creado.name + ':' + creado.id + '>');
            ok++;
          } catch (e) {
            existentes.delete(nombre);
            if (e?.lleno) {
              lleno = true;
              fail++;
              errores.push(job.name + ': ' + e.message);
              break;
            }
            fail++;
            errores.push(job.name + ': ' + String(e.message || e).slice(0, 140));
          }
          if (i < grupo.length - 1) await sleep(PAUSA_EMOJI);
        }

        const lineas = [
          '**Lote ' + (lote + 1) + '/' + lotes + '** · ' + color.hex + ' · `' + prefijo + '` → `' + nuevo + '`'
        ];
        lineas.push(creados.length ? creados.join(' ') : 'En este lote no se subió ninguno.');
        await avisar(interaction, lineas.join('\n'));
        if (lleno) break;
      }

      const cierre = [
        'Listo. **' + ok + '** nuevos en este servidor. **' + ya + '** ya estaban. Fallaron **' + fail + '**.',
        'Tardó ' + formatearTiempo(Date.now() - inicio) + '.'
      ];
      if (lleno) cierre.push('Se cortó porque el servidor llegó al máximo de emojis.');
      if (errores.length) cierre.push(errores.slice(0, 10).join('\n'));
      await avisar(interaction, cierre.join('\n'));
      await interaction.editReply({ content: 'Terminó. El detalle está en el canal.' }).catch(() => null);
  } finally {
    enCurso.delete(interaction.guildId);
  }
}

