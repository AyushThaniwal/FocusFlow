import { asyncHandler } from '../utils/asyncHandler.js';
import { parseTzOffset } from '../utils/dates.js';
import { getSummary } from '../services/dashboardService.js';
import { buildInsights } from '../services/insightService.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await getSummary(req.user, parseTzOffset(req.query.tzOffset));
  res.json({ success: true, data });
});

export const insights = asyncHandler(async (req, res) => {
  const data = await buildInsights(req.user, parseTzOffset(req.query.tzOffset));
  res.json({ success: true, data });
});
