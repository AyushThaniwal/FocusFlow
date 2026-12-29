import { asyncHandler } from '../utils/asyncHandler.js';
import { toPublicUser } from '../utils/present.js';
import { clearAuthCookie, setAuthCookie } from '../utils/tokens.js';
import { loginUser, registerUser } from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  setAuthCookie(res, result.token);
  res.status(201).json({ success: true, user: result.user });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  setAuthCookie(res, result.token);
  res.json({ success: true, user: result.user });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: toPublicUser(req.user) });
});
