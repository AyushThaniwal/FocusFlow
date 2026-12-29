import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../utils/tokens.js';

export async function protect(req, res, next) {
  try {
    let token = req.cookies?.token;
    const header = req.headers.authorization;
    if (!token && header?.startsWith('Bearer ')) {
      token = header.slice(7).trim();
    }
    if (!token) throw new ApiError(401, 'Authentication required');

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('+passwordChangedAt');
    if (!user) throw new ApiError(401, 'User no longer exists');

    if (user.passwordChangedAt) {
      const changedAt = parseInt(user.passwordChangedAt.getTime() / 1000, 10);
      if (decoded.iat < changedAt) {
        throw new ApiError(401, 'Password was changed. Please log in again.');
      }
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    next(new ApiError(401, 'Invalid or expired token'));
  }
}
