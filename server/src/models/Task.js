import mongoose from 'mongoose';
import { PRIORITIES, TASK_STATUSES } from '../utils/constants.js';

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    subject: { type: String, trim: true, maxlength: 60, default: 'General' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: TASK_STATUSES, default: 'pending' },
    deadline: { type: Date, default: null },
    estimatedMinutes: { type: Number, min: 0, max: 600, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, status: 1, priority: 1 });
taskSchema.index({ user: 1, deadline: 1 });

export const Task = mongoose.model('Task', taskSchema);
