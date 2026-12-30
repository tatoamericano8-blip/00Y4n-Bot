import mongoose from 'mongoose';

const cambioSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: Number, required: true },
    existia: { type: Boolean, default: false },
    vista: { type: String, enum: ['allow', 'deny', 'neutral'], default: 'neutral' },
    allow: { type: String, default: undefined },
    deny: { type: String, default: undefined }
  },
  { _id: false }
);

const canalSchema = new mongoose.Schema(
  {
    channelId: { type: String, required: true },
    nombre: { type: String, default: '' },
    categoria: { type: Boolean, default: false },
    cambios: { type: [cambioSchema], default: [] },
    overwrites: { type: [cambioSchema], default: [] }
  },
  { _id: false }
);

const revampSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, unique: true },
    activo: { type: Boolean, default: false },
    iniciadoPor: { type: String, default: null },
    canales: { type: [canalSchema], default: [] }
  },
  { timestamps: true }
);

export default mongoose.models.Revamp || mongoose.model('Revamp', revampSchema);
