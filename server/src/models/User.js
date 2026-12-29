import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const preferencesSchema = new mongoose.Schema(
  {
    focusMinutes: { type: Number, default: 25, min: 1, max: 180 },
    shortBreakMinutes: { type: Number, default: 5, min: 1, max: 60 },
    longBreakMinutes: { type: Number, default: 15, min: 1, max: 60 },
    longBreakInterval: { type: Number, default: 4, min: 2, max: 12 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    password: { type: String, required: true, minlength: 8, select: false },
    passwordChangedAt: { type: Date, select: false },
    dailyGoalMinutes: { type: Number, default: 120, min: 15, max: 720 },
    weeklyGoalMinutes: { type: Number, default: 840, min: 30, max: 5040 },
    preferences: { type: preferencesSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date();
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model('User', userSchema);
