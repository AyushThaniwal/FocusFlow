import mongoose from 'mongoose';
import { Distraction } from '../models/Distraction.js';
import { StudySession } from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';
import { DISTRACTION_LABELS } from '../utils/constants.js';
import { parseDateBound } from '../utils/dates.js';
import { present } from '../utils/present.js';

function categoryStats(rows) {
  const byCategory = rows
    .map((row) => ({
      category: row.category,
      label: DISTRACTION_LABELS[row.category] || row.category,
      count: row.count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return {
    byCategory,
    mostCommon: byCategory[0] || null,
    total: byCategory.reduce((sum, row) => sum + row.count, 0),
  };
}

function listFilter(userId, query, tzOffset) {
  const filter = { user: new mongoose.Types.ObjectId(String(userId)) };
  if (query.category) filter.category = query.category;
  if (query.session) {
    if (!mongoose.isValidObjectId(query.session)) throw new ApiError(400, 'Invalid session id');
    filter.session = new mongoose.Types.ObjectId(String(query.session));
  }
  const from = parseDateBound(query.from, tzOffset, false);
  const to = parseDateBound(query.to, tzOffset, true);
  if (from || to) {
    filter.occurredAt = {};
    if (from) filter.occurredAt.$gte = from;
    if (to) filter.occurredAt.$lte = to;
  }
  return filter;
}

export async function listDistractions(userId, query, tzOffset) {
  const filter = listFilter(userId, query, tzOffset);
  const limit = Math.min(Math.max(Number(query.limit) || 100, 1), 200);
  const [items, grouped] = await Promise.all([
    Distraction.find(filter).sort({ occurredAt: -1 }).limit(limit),
    Distraction.aggregate([
      { $match: filter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);
  return {
    items: items.map(present),
    stats: categoryStats(grouped.map((row) => ({ category: row._id, count: row.count }))),
  };
}

export async function createDistraction(userId, payload) {
  let sessionId = null;
  if (payload.session) {
    const session = await StudySession.findOne({ _id: payload.session, user: userId });
    if (!session) throw new ApiError(404, 'Study session not found');
    sessionId = session._id;
  }

  const distraction = await Distraction.create({
    user: userId,
    session: sessionId,
    category: payload.category,
    description: payload.description?.trim() || '',
    occurredAt: payload.occurredAt ? new Date(payload.occurredAt) : new Date(),
  });
  return present(distraction);
}

export async function deleteDistraction(userId, distractionId) {
  const distraction = await Distraction.findOneAndDelete({ _id: distractionId, user: userId });
  if (!distraction) throw new ApiError(404, 'Distraction not found');
  return { id: String(distraction._id) };
}

export async function distractionBreakdown(userId, since) {
  const rows = await Distraction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        ...(since ? { occurredAt: { $gte: since } } : {}),
      },
    },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  return rows.map((row) => ({
    category: row._id,
    label: DISTRACTION_LABELS[row._id] || row._id,
    count: row.count,
  }));
}
