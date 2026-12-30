import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  status: {
    type: String,
    enum: ['in_progress', 'submitted', 'processing_accept', 'processing_reject', 'accepted', 'rejected'],
    default: 'in_progress',
    index: true
  },
  answers: { type: [String], default: [] },
  cuestionario: { type: Number, default: 1 },
  stats: {
    sessionId: String,
    durationMin: Number,
    reactionsPeak: Number
  },
  reviewChannelId: String,
  reviewMessageId: String,
  reviewerId: String,
  submittedAt: Date,
  decidedAt: Date
}, { timestamps: true });

schema.index({ guildId: 1, userId: 1, status: 1 });

export default mongoose.models.StaffTrainingApplication ||
  mongoose.model('StaffTrainingApplication', schema);
