import { StudySession } from '../models/StudySession.js';
import { Task } from '../models/Task.js';
import { Distraction } from '../models/Distraction.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, parseDateBound } from '../utils/dates.js';
import { present } from '../utils/present.js';

export async function listSessions(userId, query, tzOffset) {
  const filter = { user: userId };
  if (query.type) filter.type = query.type;
  if (query.subject) filter.subject = new RegExp(escapeRegex(query.subject), 'i');

  const from = parseDateBound(query.from, tzOffset, false);
  const to = parseDateBound(query.to, tzOffset, true);
  if (from || to) {
    filter.startedAt = {};
    if (from) filter.startedAt.$gte = from;
    if (to) filter.startedAt.$lte = to;
  }

  const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 100);
  const sessions = await StudySession.find(filter)
    .sort({ startedAt: -1 })
    .limit(limit)
    .populate('task', 'title subject');

  let bySession = new Map();
  if (query.includeDistractions === 'true' && sessions.length) {
    const distractions = await Distraction.find({
      user: userId,
      session: { $in: sessions.map((session) => session._id) },
    }).sort({ occurredAt: 1 });
    bySession = distractions.reduce((map, item) => {
      const key = String(item.session);
      const list = map.get(key) || [];
      list.push(present(item));
      map.set(key, list);
      return map;
    }, new Map());
  }

  return sessions.map((session) => {
    const presented = present(session);
    if (query.includeDistractions === 'true') {
      presented.distractions = bySession.get(presented.id) || [];
    }
    return presented;
  });
}

export async function createSession(userId, payload) {
  const startedAt = new Date(payload.startedAt);
  const endedAt = new Date(payload.endedAt);
  if (Number.isNaN(startedAt.getTime()) || Number.isNaN(endedAt.getTime()) || endedAt < startedAt) {
    throw new ApiError(400, 'Session end time must be after the start time');
  }
  if (payload.actualDurationSeconds < 1) {
    throw new ApiError(400, 'A session needs at least one second of recorded time');
  }

  let taskId = null;
  if (payload.task) {
    const task = await Task.findOne({ _id: payload.task, user: userId });
    if (!task) throw new ApiError(404, 'Task not found');
    taskId = task._id;
    if (payload.completeTask) {
      task.status = 'completed';
      await task.save();
    }
  }

  const session = await StudySession.create({
    user: userId,
    task: taskId,
    type: payload.type,
    subject: payload.subject?.trim() || '',
    plannedDurationSeconds: payload.plannedDurationSeconds,
    actualDurationSeconds: payload.actualDurationSeconds,
    startedAt,
    endedAt,
    status: 'completed',
    concentrationRating: payload.type === 'focus' ? payload.concentrationRating ?? null : null,
    note: payload.note?.trim() || '',
  });

  const populated = await session.populate('task', 'title subject');
  return present(populated);
}
