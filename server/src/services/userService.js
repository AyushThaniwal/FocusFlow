import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { toPublicUser } from '../utils/present.js';
import { signToken } from '../utils/tokens.js';

export async function updateProfile(userId, payload) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  if (payload.name) user.name = payload.name.trim();
  if (payload.email && payload.email.toLowerCase() !== user.email) {
    const taken = await User.findOne({ email: payload.email.toLowerCase() });
    if (taken) throw new ApiError(409, 'An account with that email already exists');
    user.email = payload.email.toLowerCase();
  }
  if (payload.dailyGoalMinutes != null) user.dailyGoalMinutes = payload.dailyGoalMinutes;
  if (payload.weeklyGoalMinutes != null) user.weeklyGoalMinutes = payload.weeklyGoalMinutes;
  if (payload.preferences) {
    const current = typeof user.preferences?.toObject === 'function' ? user.preferences.toObject() : { ...user.preferences };
    user.preferences = { ...current, ...payload.preferences };
    user.markModified('preferences');
  }

  await user.save();
  return toPublicUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new ApiError(404, 'User not found');

  const matches = await user.comparePassword(currentPassword);
  if (!matches) throw new ApiError(400, 'Current password is incorrect');
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'Choose a new password that is different from the current one');
  }

  user.password = newPassword;
  await user.save();
  const token = signToken(user._id.toString());
  return { user: toPublicUser(user), token };
}
