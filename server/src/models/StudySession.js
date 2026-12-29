import mongoose from 'mongoose';
import { SESSION_TYPES } from '../utils/constants.js';

const studySessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    type: { type: String, enum: SESSION_TYPES, required: true },
    subject: { type: String, trim: true, maxlength: 60, default: '' },
    plannedDurationSeconds: { type: Number, required: true, min: 60, max: 10800 },
    actualDurationSeconds: { type: Number, required: true, min: 0, max: 10800 },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    status: { type: String, enum: ['completed', 'abandoned'], default: 'completed' },
    concentrationRating: { type: Number, min: 1, max: 5, default: null },
    note: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

studySessionSchema.index({ user: 1, startedAt: -1 });
studySessionSchema.index({ user: 1, type: 1, status: 1, startedAt: -1 });

export const StudySession = mongoose.model('StudySession', studySessionSchema);
