import mongoose from 'mongoose';

const overwriteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: Number, required: true },
    allow: { type: String, required: true },
    deny: { type: String, required: true }
  },
  { _id: false }
);

const canalSchema = new mongoose.Schema(
  {
    channelId: { type: String, required: true },
    nombre: { type: String, default: '' },
    categoria: { type: Boolean, default: false },
    overwrites: { type: [overwriteSchema], default: [] }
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
