import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} from 'discord.js';
import {
  parseHex,
  parseEmojis,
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

function reservarNombre(base, existentes) {
  const candidato = limpiarNombre(base);
  if (existentes.has(candidato)) return null;
  existentes.add(candidato);
  return candidato;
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

async function juntarPorPrefijo(client, prefijo) {
  const p = prefijo.toLowerCase();
  const vistos = new Set();
  const out = [];
  for (const guild of client.guilds.cache.values()) {
    const lista = await guild.emojis.fetch().catch(() => null);
    if (!lista) continue;
    for (const emoji of lista.values()) {
      if (vistos.has(emoji.id)) continue;
      if (!emoji.name?.toLowerCase().startsWith(p)) continue;
      vistos.add(emoji.id);
      out.push({ name: emoji.name, id: emoji.id, animated: !!emoji.animated });
    }
  }
  return out;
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
    const pedazos = partir(content, 1900);
    for (const pedazo of pedazos) {
      const enviado = await canal.send({ content: pedazo }).catch(() => null);
      if (enviado) continue;
      await interaction.followUp({ content: pedazo, flags: MessageFlags.Ephemeral }).catch(() => null);
    }
    return;
  }
  await interaction.followUp({ content: content.slice(0, 1900), flags: MessageFlags.Ephemeral }).catch(() => null);
}

export default {
  data: new SlashCommandBuilder()
    .setName('revamp-emoji')
    .setDescription('Copia emojis de otros servidores y los recolorea. Lotes de 40.')
    .addStringOption((o) =>
      o.setName('hexcode').setDescription('Color hex, por ejemplo #D94343').setRequired(true).setMaxLength(7)
    )
    .addStringOption((o) =>
      o
        .setName('emojis')
        .setDescription('Emojis custom de cualquier servidor, separados por espacio')
        .setRequired(false)
        .setMaxLength(4000)
    )
    .addStringOption((o) =>
      o
        .setName('prefijo')
        .setDescription('Prefijo actual a cambiar. Por defecto orange_')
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
    .addBooleanOption((o) =>
      o
        .setName('todos')
        .setDescription('Toma todos los emojis con ese prefijo, de este servidor y de los otros donde está el bot')
        .setRequired(false)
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
    const todos = interaction.options.getBoolean('todos') === true;
    const pegados = parseEmojis(interaction.options.getString('emojis'));
    if (interaction.options.getString('emojis') && !pegados.length) {
      return interaction.reply({
        content: 'Esos no son emojis custom. Pegá emojis de un servidor, no los de Discord.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (!pegados.length && !todos) {
      return interaction.reply({
        content: 'Pegá los emojis en `emojis`, o activá `todos` para tomar los que empiecen con `' + prefijo + '`.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (enCurso.has(interaction.guildId)) {
      return interaction.reply({
        content: 'Ya hay un revamp corriendo en este servidor. Esperá a que termine el lote.',
        flags: MessageFlags.Ephemeral
      });
    }

    enCurso.add(interaction.guildId);
    const inicio = Date.now();
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const vistos = new Set(pegados.map((e) => e.id));
      const trabajos = pegados.slice();
      if (todos) {
        const extra = await juntarPorPrefijo(interaction.client, prefijo);
        for (const emoji of extra) {
          if (vistos.has(emoji.id)) continue;
          vistos.add(emoji.id);
          trabajos.push(emoji);
        }
      }
      if (!trabajos.length) {
        await interaction.editReply({
          content: 'No encontré emojis con el prefijo `' + prefijo + '` en los otros servidores del bot.'
        });
        return;
      }

      await interaction.guild.emojis.fetch().catch(() => null);
      const existentes = new Set(
        [...interaction.guild.emojis.cache.values()].map((e) => e.name.toLowerCase())
      );

      const lotes = Math.ceil(trabajos.length / LOTE);
      await interaction.editReply({
        content:
          'Van **' +
          trabajos.length +
          '** emojis, de a **' +
          LOTE +
          '**. ' +
          (lotes > 1 ? 'Entre lote y lote espera **30 minutos** para que Discord no bloquee la subida. ' : '') +
          'El recolor es el mismo de `/recolor`. Los originales no se borran.'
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
          const destino = aplicarPrefijo(job.name, prefijo, nuevo);
          const nombre = reservarNombre(destino, existentes);
          if (!nombre) {
            ya++;
            continue;
          }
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

        const nro = lote + 1;
        const lineas = [
          '**Lote ' + nro + '/' + lotes + '** · ' + color.hex + (nuevo ? ' · `' + prefijo + '` → `' + nuevo + '`' : '')
        ];
        if (creados.length) lineas.push(creados.join(' '));
        if (!creados.length) lineas.push('En este lote no se subió ninguno.');
        await avisar(interaction, lineas.join('\n'));
        if (lleno) break;
      }

      const cierre = [
        'Listo. **' + ok + '** nuevos. **' + ya + '** ya estaban. Fallaron **' + fail + '**.',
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
};
