import mongoose from 'mongoose';

const checkpointSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    sesionId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    patente: { type: String, required: true },
    marca: { type: String, default: '' },
    modelo: { type: String, default: '' },
    anio: { type: String, default: '' },
    color: { type: String, default: '' },
    aviso: { type: String, default: '' },
    tierMiembro: { type: Number, default: 0 }
  },
  { timestamps: true }
);

checkpointSchema.index({ guildId: 1, sesionId: 1, userId: 1 }, { unique: true });

export default mongoose.models.Checkpoint || mongoose.model('Checkpoint', checkpointSchema);
