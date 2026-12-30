import mongoose from 'mongoose';

const archivoSchema = new mongoose.Schema(
  {
    nombre: { type: String, default: '' },
    mime: { type: String, default: 'image/png' },
    data: { type: Buffer, default: null }
  },
  { _id: false }
);

const revampPreparacionSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, unique: true },
    hex: { type: String, default: null },
    avatarBot: { type: archivoSchema, default: null },
    bannerBot: { type: archivoSchema, default: null },
    iconoServidor: { type: archivoSchema, default: null },
    bannerServidor: { type: archivoSchema, default: null },
    imagenes: { type: [archivoSchema], default: [] },
    prefijoEmoji: { type: String, default: null },
    nuevoPrefijoEmoji: { type: String, default: null },
    actualizadoPor: { type: String, default: null }
  },
  { timestamps: true }
);

export default mongoose.models.RevampPreparacion ||
  mongoose.model('RevampPreparacion', revampPreparacionSchema);
