import { asyncHandler } from '../utils/asyncHandler.js';
import { parseTzOffset } from '../utils/dates.js';
import { getAnalytics } from '../services/analyticsService.js';
import { createSession, listSessions } from '../services/sessionService.js';

export const getSessions = asyncHandler(async (req, res) => {
  const data = await listSessions(req.user._id, req.query, parseTzOffset(req.query.tzOffset));
  res.json({ success: true, data });
});

export const postSession = asyncHandler(async (req, res) => {
  const data = await createSession(req.user._id, req.body);
  res.status(201).json({ success: true, data });
});

export const getSessionAnalytics = asyncHandler(async (req, res) => {
  const data = await getAnalytics(req.user, parseTzOffset(req.query.tzOffset));
  res.json({ success: true, data });
});
