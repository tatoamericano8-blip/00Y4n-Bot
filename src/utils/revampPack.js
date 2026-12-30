import sharp from 'sharp';
import RevampPreparacion from '../../models/RevampPreparacion.js';

const MAX_IMAGENES = 6;
const MAX_GIF = 8_000_000;

export function comoBuffer(data) {
  if (!data) return null;
  if (Buffer.isBuffer(data)) return data.length ? data : null;
  if (data.buffer) {
    const buf = Buffer.from(data.buffer);
    return buf.length ? buf : null;
  }
  return null;
}

export function tieneArchivo(archivo) {
  return Boolean(comoBuffer(archivo?.data));
}

function esGif(buffer, tipo) {
  if (/gif/i.test(String(tipo || ''))) return true;
  const marca = buffer.subarray(0, 6).toString('ascii');
  return marca === 'GIF87a' || marca === 'GIF89a';
}

export async function prepararArchivo(buffer, tipo, modo) {
  if (!buffer?.length) throw new Error('El archivo está vacío.');
  if (!/^image\//i.test(String(tipo || '')) && !esGif(buffer, tipo)) {
    throw new Error('Tiene que ser una imagen.');
  }
  if (esGif(buffer, tipo) && buffer.length <= MAX_GIF && (modo === 'avatar' || modo === 'icono')) {
    return { data: buffer, mime: 'image/gif' };
  }

  let imagen = sharp(buffer, { animated: false }).rotate();
  if (modo === 'avatar' || modo === 'icono') {
    imagen = imagen.resize(512, 512, { fit: 'cover' });
  } else if (modo === 'banner') {
    imagen = imagen.resize(1920, 1080, { fit: 'cover' });
  } else {
    imagen = imagen.resize(1280, 1280, { fit: 'inside', withoutEnlargement: true });
  }
  const data = await imagen.png({ compressionLevel: 9 }).toBuffer();
  if (data.length > 9_000_000) throw new Error('La imagen sigue siendo muy pesada.');
  return { data, mime: 'image/png' };
}

export async function bajarAdjunto(attachment) {
  if (!attachment?.url) throw new Error('Falta el archivo.');
  const respuesta = await fetch(attachment.url);
  if (!respuesta.ok) throw new Error('No pude descargar el archivo.');
  const buffer = Buffer.from(await respuesta.arrayBuffer());
  return {
    buffer,
    tipo: attachment.contentType || respuesta.headers.get('content-type') || '',
    nombre: attachment.name || 'imagen'
  };
}

export async function docDe(guildId) {
  return RevampPreparacion.findOne({ guildId });
}

export async function guardarCampo(guildId, userId, campos) {
  return RevampPreparacion.findOneAndUpdate(
    { guildId },
    { $set: { guildId, ...campos, actualizadoPor: userId } },
    { upsert: true, new: true }
  );
}

export async function guardarImagen(guildId, userId, archivo) {
  const doc = await docDe(guildId);
  const lista = (doc?.imagenes || []).filter((item) => item.nombre !== archivo.nombre);
  if (lista.length >= MAX_IMAGENES) {
    throw new Error(`Ya hay ${MAX_IMAGENES} imágenes. Sacalas con \`/revamp quitar\` antes de sumar otra.`);
  }
  lista.push(archivo);
  return guardarCampo(guildId, userId, { imagenes: lista });
}

export function extension(mime) {
  return mime === 'image/gif' ? 'gif' : 'png';
}

export async function aplicarIdentidad(client, guild, doc, parte, motivo) {
  const ok = [];
  const fallos = [];
  const bot = parte === 'bot' || parte === 'todo';
  const servidor = parte === 'servidor' || parte === 'todo';

  if (bot) {
    const avatar = comoBuffer(doc.avatarBot?.data);
    const banner = comoBuffer(doc.bannerBot?.data);
    if (!avatar && !banner) fallos.push('Bot: no hay avatar ni banner guardados.');
    if (avatar) {
      try {
        await client.user.setAvatar(avatar);
        ok.push('Avatar del bot');
      } catch (error) {
        fallos.push(`Avatar del bot: ${error?.message || error}`);
      }
    }
    if (banner) {
      try {
        await client.user.setBanner(banner);
        ok.push('Banner del bot');
      } catch (error) {
        fallos.push(`Banner del bot: ${error?.message || error}`);
      }
    }
  }

  if (servidor) {
    const icono = comoBuffer(doc.iconoServidor?.data);
    const banner = comoBuffer(doc.bannerServidor?.data);
    if (!icono && !banner) fallos.push('Servidor: no hay icono ni banner guardados.');
    if (icono) {
      try {
        await guild.setIcon(icono, motivo);
        ok.push('Icono del servidor');
      } catch (error) {
        fallos.push(`Icono del servidor: ${error?.message || error}`);
      }
    }
    if (banner) {
      try {
        await guild.setBanner(banner, motivo);
        ok.push('Banner del servidor');
      } catch (error) {
        fallos.push(`Banner del servidor: ${error?.message || error}`);
      }
    }
  }

  return { ok, fallos };
}
