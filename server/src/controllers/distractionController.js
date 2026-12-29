import { asyncHandler } from '../utils/asyncHandler.js';
import { parseTzOffset } from '../utils/dates.js';
import { createDistraction, deleteDistraction, listDistractions } from '../services/distractionService.js';

export const getDistractions = asyncHandler(async (req, res) => {
  const result = await listDistractions(req.user._id, req.query, parseTzOffset(req.query.tzOffset));
  res.json({ success: true, data: result.items, stats: result.stats });
});

export const postDistraction = asyncHandler(async (req, res) => {
  const data = await createDistraction(req.user._id, req.body);
  res.status(201).json({ success: true, data });
});

export const removeDistraction = asyncHandler(async (req, res) => {
  const data = await deleteDistraction(req.user._id, req.params.id);
  res.json({ success: true, data, message: 'Distraction deleted' });
});
