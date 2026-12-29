import { asyncHandler } from '../utils/asyncHandler.js';
import { toPublicUser } from '../utils/present.js';
import { setAuthCookie } from '../utils/tokens.js';
import { changePassword, updateProfile } from '../services/userService.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: toPublicUser(req.user) });
});

export const putProfile = asyncHandler(async (req, res) => {
  const user = await updateProfile(req.user._id, req.body);
  res.json({ success: true, user });
});

export const putPassword = asyncHandler(async (req, res) => {
  const result = await changePassword(req.user._id, req.body);
  setAuthCookie(res, result.token);
  res.json({ success: true, user: result.user });
});
