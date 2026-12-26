import {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags
} from 'discord.js';
import sharp from 'sharp';

const ROL_PERMITIDO = '1451956429345919008';
const SAT_MIN = 0.12;
const MAX_GIF_FRAMES = 48;

export function parseHex(hex) {
  const h = String(hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return { r, g, b, hex: '#' + h.toUpperCase(), short: h.toLowerCase(), ...rgbToHsl(r, g, b) };
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  const d = max - min;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = l - c / 2;
  return [
    Math.max(0, Math.min(255, Math.round((r + m) * 255))),
    Math.max(0, Math.min(255, Math.round((g + m) * 255))),
    Math.max(0, Math.min(255, Math.round((b + m) * 255)))
  ];
}

function esNeutro(hsl) {
  return hsl.s < SAT_MIN || hsl.l > 0.97 || hsl.l < 0.04;
}

/**
 * El color que más se repite queda en el hex elegido.
 * Si ya tiene luces y sombras, se conservan.
 * Si es un color plano, se le suma un degradado blanco de izquierda a derecha.
 * Blanco, negro y gris no se tocan.
 */
export function recolorRgba(src, width, height, target) {
  const luces = [];
  let minY = height;
  let maxY = -1;
  let minX = width;
  let maxX = -1;
  const n = src.length / 4;
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const a = src[i + 3];
    if (a < 16) continue;
    const hsl = rgbToHsl(src[i], src[i + 1], src[i + 2]);
    if (esNeutro(hsl)) continue;
    const y = Math.floor(p / width);
    const x = p % width;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (a >= 220) luces.push(hsl.l);
  }
  luces.sort((a, b) => a - b);
  const baseL = Math.max(0.08, luces.length ? luces[Math.floor(luces.length / 2)] : target.l);
  const p10 = luces.length ? luces[Math.floor(luces.length * 0.1)] : 0;
  const p90 = luces.length ? luces[Math.floor(luces.length * 0.9)] : 0;
  const plano = luces.length >= 12 && p90 - p10 < 0.07 && maxY >= minY;

  const [tr, tg, tb] = hslToRgb(target.h, target.s, target.l);
  const spanX = Math.max(1, maxX - minX);
  const out = Buffer.alloc(src.length);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const a = src[i + 3];
    out[i + 3] = a;
    if (a < 8) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      continue;
    }
    const hsl = rgbToHsl(src[i], src[i + 1], src[i + 2]);
    if (esNeutro(hsl)) {
      out[i] = src[i];
      out[i + 1] = src[i + 1];
      out[i + 2] = src[i + 2];
      continue;
    }
    let nr;
    let ng;
    let nb;
    if (plano) {
      const x = p % width;
      const t = Math.min(1, Math.max(0, (x - minX) / spanX));
      const blanco = Math.pow(1 - t, 1.45) * 0.75;
      nr = Math.round(tr + (255 - tr) * blanco);
      ng = Math.round(tg + (255 - tg) * blanco);
      nb = Math.round(tb + (255 - tb) * blanco);
    } else {
      const rel = hsl.l / baseL;
      const newL = Math.min(0.94, Math.max(0.08, target.l * rel));
      const newS = Math.min(1, target.s * (rel < 1 ? 1 : 0.9));
      [nr, ng, nb] = hslToRgb(target.h, newS, newL);
    }
    out[i] = nr;
    out[i + 1] = ng;
    out[i + 2] = nb;
  }
  return out;
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function formatearTiempo(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m <= 0) return r + 's';
  return m + 'm ' + String(r).padStart(2, '0') + 's';
}

export function parseEmojis(raw) {
  const out = [];
  const seen = new Set();
  const re = /<a?:([a-zA-Z0-9_]+):(\d{15,22})>/g;
  let m;
  while ((m = re.exec(String(raw || '')))) {
    if (seen.has(m[2])) continue;
    seen.add(m[2]);
    out.push({ name: m[1], id: m[2], animated: m[0].startsWith('<a:') });
  }
  return out;
}

function nombreEmoji(base, hexShort, existentes) {
  let limpio = String(base || 'emoji')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (limpio.length < 2) limpio = 'emoji';
  const suf = '_' + hexShort;
  let candidato = (limpio + suf).slice(0, 32);
  if (candidato.length < 2) candidato = ('e' + suf).slice(0, 32);
  let n = 1;
  let out = candidato;
  while (existentes.has(out)) {
    const extra = '_' + n;
    out = candidato.slice(0, Math.max(2, 32 - extra.length)) + extra;
    n++;
    if (n > 40) break;
  }
  existentes.add(out);
  return out;
}

export async function descargar(url, animado) {
  const headers = {
    'User-Agent': '00Y4nBot/1.0 (recolor)',
    Accept: 'image/gif,image/png,image/webp,image/*,*/*'
  };
  const urls = [];
  if (/^https?:\/\//i.test(url)) urls.push(url);
  else if (animado) {
    urls.push('https://cdn.discordapp.com/emojis/' + url + '.gif?size=128&quality=lossless');
    urls.push('https://cdn.discordapp.com/emojis/' + url + '.gif');
  } else {
    urls.push('https://cdn.discordapp.com/emojis/' + url + '.png?size=128');
    urls.push('https://cdn.discordapp.com/emojis/' + url + '.png');
    urls.push('https://cdn.discordapp.com/emojis/' + url + '.webp?size=128');
  }

  let ultimo = 'sin respuesta';
  for (const candidato of urls) {
    try {
      const ac = new AbortController();
      const to = setTimeout(() => ac.abort(), 12000);
      const res = await fetch(candidato, { headers, signal: ac.signal });
      clearTimeout(to);
      if (!res.ok) {
        ultimo = 'HTTP ' + res.status;
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 20) {
        ultimo = 'archivo vacio';
        continue;
      }
      const esGif = buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46;
      if (animado && !esGif) {
        ultimo = 'no es GIF';
        continue;
      }
      return { buffer: buf, animado: esGif && (animado || /\.gif(\?|$)/i.test(candidato)) };
    } catch (e) {
      ultimo = e.name === 'AbortError' ? 'timeout' : e.message || String(e);
    }
  }
  throw new Error('No se pudo descargar: ' + ultimo);
}

async function recolorEstatico(buffer, target) {
  const { data, info } = await sharp(buffer, { animated: false, pages: 1 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const painted = recolorRgba(Buffer.from(data), info.width, info.height, target);
  let img = sharp(painted, { raw: { width: info.width, height: info.height, channels: 4 } });
  if (info.width > 128 || info.height > 128) {
    img = img.resize(128, 128, { fit: 'inside', withoutEnlargement: true });
  }
  const png = await img.png().toBuffer();
  if (png.length > 256 * 1024) {
    return sharp(png).resize(96, 96, { fit: 'inside' }).png({ compressionLevel: 9 }).toBuffer();
  }
  return png;
}

async function recolorAnimado(buffer, target) {
  if (!(buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46)) {
    throw new Error('El archivo no es un GIF');
  }
  const meta = await sharp(buffer, { animated: true, pages: -1 }).metadata();
  let pages = Math.max(1, meta.pages || 1);
  if (pages > MAX_GIF_FRAMES) pages = MAX_GIF_FRAMES;
  let delays = Array.isArray(meta.delay) ? meta.delay.slice() : [];
  if (!delays.length) delays = Array(pages).fill(typeof meta.delay === 'number' ? meta.delay : 50);
  while (delays.length < pages) delays.push(50);
  delays = delays.slice(0, pages).map((d) => Math.max(20, Math.min(1000, d || 50)));

  const { data, info } = await sharp(buffer, { animated: true, pages, limitInputPixels: 268402689 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const frameW = info.width;
  const frameH = info.pageHeight || meta.pageHeight || info.height;
  const detected = Math.max(1, Math.round(info.height / frameH));
  const usePages = Math.min(pages, detected);
  const frames = [];
  for (let page = 0; page < usePages; page++) {
    const size = frameW * frameH * 4;
    const offset = page * size;
    const slice = data.subarray(offset, offset + size);
    if (slice.length < size) break;
    frames.push(recolorRgba(Buffer.from(slice), frameW, frameH, target));
  }
  if (!frames.length) throw new Error('No se pudieron leer los frames');

  const encode = async (list, w, h, colours) =>
    sharp(Buffer.concat(list), { raw: { width: w, height: h * list.length, channels: 4 } })
      .gif({
        pageHeight: h,
        delay: delays.slice(0, list.length),
        effort: 1,
        loop: meta.loop ?? 0,
        colours
      })
      .toBuffer();

  let out = await encode(frames, frameW, frameH, 128);
  if (out.length > 256 * 1024) {
    const scale = frameW > 64 ? 64 : frameW;
    const small = [];
    for (const fr of frames) {
      small.push(
        await sharp(fr, { raw: { width: frameW, height: frameH, channels: 4 } })
          .resize(scale, scale, { fit: 'fill' })
          .ensureAlpha()
          .raw()
          .toBuffer()
      );
    }
    out = await encode(small, scale, scale, 64);
  }
  if (out.length > 256 * 1024) {
    throw new Error('El GIF queda en ' + Math.round(out.length / 1024) + 'KB, Discord acepta hasta 256KB');
  }
  return out;
}

export async function procesar(buffer, target, animado) {
  if (animado) return { buffer: await recolorAnimado(buffer, target), animado: true };
  return { buffer: await recolorEstatico(buffer, target), animado: false };
}

async function previewLadoALado(antes, despues) {
  const size = 128;
  const gap = 10;
  const fit = async (buf) =>
    sharp(buf, { animated: false, pages: 1 })
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
  const left = await fit(antes);
  const right = await fit(despues);
  return sharp({
    create: {
      width: size * 2 + gap,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([
      { input: left, left: 0, top: 0 },
      { input: right, left: size + gap, top: 0 }
    ])
    .png()
    .toBuffer();
}

export default {
  data: new SlashCommandBuilder()
    .setName('recolor')
    .setDescription('Recolorea emojis o una imagen a un hex. El original no se borra.')
    .addStringOption((o) =>
      o
        .setName('hexcode')
        .setDescription('Color hex, por ejemplo #D94343')
        .setRequired(true)
        .setMaxLength(7)
    )
    .addStringOption((o) =>
      o
        .setName('emojis')
        .setDescription('Uno o más emojis custom del servidor')
        .setRequired(false)
        .setMaxLength(400)
    )
    .addAttachmentOption((o) =>
      o.setName('image').setDescription('Imagen para recolorear y subir como emoji').setRequired(false)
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

    const emojis = parseEmojis(interaction.options.getString('emojis'));
    const imagen = interaction.options.getAttachment('image');
    if (!emojis.length && !imagen) {
      return interaction.reply({
        content: 'Pasá uno o más emojis custom en `emojis`, o una imagen en `image`.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (interaction.options.getString('emojis') && !emojis.length) {
      return interaction.reply({
        content: 'Esos no son emojis custom. Pegá emojis del servidor, no los de Discord.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (imagen && imagen.contentType && !imagen.contentType.startsWith('image/')) {
      return interaction.reply({
        content: 'El archivo de `image` tiene que ser una imagen.',
        flags: MessageFlags.Ephemeral
      });
    }
    if (emojis.length + (imagen ? 1 : 0) > 40) {
      return interaction.reply({
        content: 'El máximo es **40** emojis por uso. Pasaste ' + (emojis.length + (imagen ? 1 : 0)) + '.',
        flags: MessageFlags.Ephemeral
      });
    }

    const inicio = Date.now();
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    await interaction.guild.emojis.fetch().catch(() => null);
    const existentes = new Set(
      [...interaction.guild.emojis.cache.values()].map((e) => e.name.toLowerCase())
    );

    const trabajos = emojis.map((e) => ({
      etiqueta: e.name,
      nombreBase: e.name,
      animado: e.animated,
      cargar: () => descargar(e.id, e.animated)
    }));
    if (imagen) {
      const base = String(imagen.name || 'emoji').replace(/\.[a-z0-9]+$/i, '');
      const animado = /gif/i.test(imagen.contentType || '') || /\.gif$/i.test(imagen.name || '');
      trabajos.push({
        etiqueta: imagen.name || 'imagen',
        nombreBase: base,
        animado,
        cargar: () => descargar(imagen.url, animado)
      });
    }

    let ok = 0;
    let fail = 0;
    const errores = [];

    for (let i = 0; i < trabajos.length; i++) {
      const job = trabajos[i];
      try {
        const desc = await job.cargar();
        const animado = job.animado || desc.animado;
        const proc = await procesar(desc.buffer, color, animado);
        const nombre = nombreEmoji(job.nombreBase, color.short, existentes);
        const creado = await interaction.guild.emojis.create({
          attachment: proc.buffer,
          name: nombre,
          reason: 'Recolor ' + color.hex + ' por ' + interaction.user.tag
        });
        interaction.guild.emojis.cache.set(creado.id, creado);

        const preview = await previewLadoALado(desc.buffer, proc.buffer);
        const archivo = 'recolor-' + creado.id + '.png';
        const embed = new EmbedBuilder()
          .setColor(color.hex)
          .setTitle('Recolored Emoji')
          .setDescription(
            color.hex +
              ' · ' +
              (proc.animado ? 'Animated' : 'Static') +
              ' · ID:\n`' +
              creado.id +
              '`\nRequested by <@' +
              interaction.user.id +
              '>'
          )
          .addFields({ name: 'Before → After', value: '\u200b' })
          .setImage('attachment://' + archivo)
          .setFooter({ text: 'Recolored · ' + formatearTiempo(Date.now() - inicio) });

        await interaction.channel.send({
          embeds: [embed],
          files: [{ attachment: preview, name: archivo }]
        });
        ok++;
      } catch (e) {
        fail++;
        errores.push(job.etiqueta + ': ' + String(e.message || e).slice(0, 140));
      }
      if (i < trabajos.length - 1) await sleep(1200);
    }

    const resumen = ['Listo. **' + ok + '** emoji' + (ok === 1 ? '' : 's') + ' nuevo' + (ok === 1 ? '' : 's') + '. Los originales siguen.'];
    if (fail) resumen.push('Fallaron **' + fail + '**:\n' + errores.slice(0, 8).join('\n'));
    await interaction.editReply({ content: resumen.join('\n') });
  }
};
