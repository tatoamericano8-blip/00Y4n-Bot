import { AttachmentBuilder, MessageFlags } from 'discord.js';
import { E } from '../../config/emojis.js';
import {
  bajarAdjunto,
  comoBuffer,
  extension,
  prepararArchivo,
  tieneArchivo
} from '../../utils/revampPack.js';

function denegado(interaction) {
  return interaction.reply({
    content: `${E.cruz || '❌'} Solo el **Equipo de Propietarios** puede usar \`/revamp\`.`,
    flags: MessageFlags.Ephemeral
  });
}

function archivoGuardado(nombre, mime, data) {
  return { nombre, mime, data };
}

async function leerImagen(interaction, opcion, modo) {
  const adjunto = interaction.options.getAttachment(opcion);
  const bajada = await bajarAdjunto(adjunto);
  const listo = await prepararArchivo(bajada.buffer, bajada.tipo, modo);
  return archivoGuardado(bajada.nombre, listo.mime, listo.data);
}

function marca(doc, campo) {
  return tieneArchivo(doc?.[campo]) ? 'Guardado' : 'No';
}

function adjuntar(files, campo, nombre) {
  const data = comoBuffer(campo?.data);
  if (!data) return;
  const limpio = String(nombre || 'imagen').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'imagen';
  files.push(new AttachmentBuilder(data, { name: `${limpio}.${extension(campo.mime)}` }));
}

export { denegado, archivoGuardado, leerImagen, marca, adjuntar };
