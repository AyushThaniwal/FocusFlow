import mongoose from 'mongoose';
import { DISTRACTION_CATEGORIES } from '../utils/constants.js';

const distractionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'StudySession', default: null },
    category: { type: String, enum: DISTRACTION_CATEGORIES, required: true },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    occurredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

distractionSchema.index({ user: 1, occurredAt: -1 });
distractionSchema.index({ user: 1, category: 1 });
distractionSchema.index({ session: 1 });

export const Distraction = mongoose.model('Distraction', distractionSchema);
