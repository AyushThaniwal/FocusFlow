import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { toPublicUser } from '../utils/present.js';
import { signToken } from '../utils/tokens.js';

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError(409, 'An account with that email already exists');

  const user = await User.create({
    name: name.trim(),
    email,
    password,
  });
  const token = signToken(user._id.toString());
  return { user: toPublicUser(user), token };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +passwordChangedAt');
  if (!user) throw new ApiError(401, 'Invalid email or password');

  const matches = await user.comparePassword(password);
  if (!matches) throw new ApiError(401, 'Invalid email or password');

  const token = signToken(user._id.toString());
  return { user: toPublicUser(user), token };
}
