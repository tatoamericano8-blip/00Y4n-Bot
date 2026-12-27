import mongoose from 'mongoose';

const turnoPolicialSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    departamento: { type: String, default: 'policia' },
    sign: { type: String, default: '' },
    rango: { type: String, default: 'Policía' },
    sesion: { type: String, default: '' },
    resumen: { type: String, default: '' },
    notas: { type: String, default: '' },
    entrada: { type: Date, required: true },
    salida: { type: Date, default: null },
    abierta: { type: Boolean, default: true, index: true },
    cierre: { type: String, default: null },
    cerradoPor: { type: String, default: null }
  },
  { timestamps: true }
);

turnoPolicialSchema.index(
  { guildId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { abierta: true } }
);

export default mongoose.models.TurnoPolicial ||
  mongoose.model('TurnoPolicial', turnoPolicialSchema);
