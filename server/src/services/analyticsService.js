import mongoose from 'mongoose';
import { StudySession } from '../models/StudySession.js';
import { Task } from '../models/Task.js';
import { calculateFocusScore } from './focusScore.js';
import { distractionBreakdown } from './distractionService.js';
import {
  addDays,
  eachDateKey,
  localDateKey,
  shortLabel,
  startOfLocalDay,
  startOfLocalMonth,
  startOfLocalWeek,
  weekdayLabel,
} from '../utils/dates.js';

function oid(id) {
  return new mongoose.Types.ObjectId(String(id));
}

export async function getAnalytics(user, tzOffset) {
  const userId = oid(user._id);
  const now = new Date();
  const todayStart = startOfLocalDay(now, tzOffset);
  const todayEnd = addDays(todayStart, 1);
  const rangeStart = addDays(todayStart, -29);
  const weekStart = startOfLocalWeek(now, tzOffset);
  const eightWeekStart = addDays(weekStart, -7 * 7);
  const monthStart = startOfLocalMonth(now, tzOffset);
  const previousMonthStart = startOfLocalMonth(addDays(monthStart, -1), tzOffset);
  const todayKey = localDateKey(now, tzOffset);

  const [dailyRows, subjectRows, monthRows, previousMonthRows, taskRows, weekSessions, distractions] = await Promise.all([
    StudySession.aggregate([
      { $match: { user: userId, type: 'focus', status: 'completed', startedAt: { $gte: rangeStart, $lt: todayEnd } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: { $dateAdd: { startDate: '$startedAt', unit: 'minute', amount: tzOffset } },
            },
          },
          seconds: { $sum: '$actualDurationSeconds' },
          sessions: { $sum: 1 },
          avgRating: { $avg: '$concentrationRating' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    StudySession.aggregate([
      { $match: { user: userId, type: 'focus', status: 'completed', startedAt: { $gte: rangeStart, $lt: todayEnd } } },
      {
        $group: {
          _id: { $cond: [{ $eq: ['$subject', ''] }, 'Unspecified', { $ifNull: ['$subject', 'Unspecified'] }] },
          seconds: { $sum: '$actualDurationSeconds' },
        },
      },
      { $sort: { seconds: -1 } },
    ]),
    StudySession.aggregate([
      { $match: { user: userId, type: 'focus', status: 'completed', startedAt: { $gte: monthStart, $lt: todayEnd } } },
      {
        $group: {
          _id: null,
          seconds: { $sum: '$actualDurationSeconds' },
          sessions: { $sum: 1 },
          avgRating: { $avg: '$concentrationRating' },
          days: { $addToSet: { $dateToString: { format: '%Y-%m-%d', date: { $dateAdd: { startDate: '$startedAt', unit: 'minute', amount: tzOffset } } } } },
        },
      },
    ]),
    StudySession.aggregate([
      { $match: { user: userId, type: 'focus', status: 'completed', startedAt: { $gte: previousMonthStart, $lt: monthStart } } },
      { $group: { _id: null, seconds: { $sum: '$actualDurationSeconds' } } },
    ]),
    Task.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    StudySession.find({
      user: user._id,
      type: 'focus',
      status: 'completed',
      startedAt: { $gte: weekStart, $lt: todayEnd },
    }).select('startedAt actualDurationSeconds plannedDurationSeconds concentrationRating').lean(),
    distractionBreakdown(user._id, rangeStart),
  ]);

  const dailyMap = new Map(dailyRows.map((row) => [row._id, row]));
  const daily = eachDateKey(localDateKey(rangeStart, tzOffset), todayKey).map((date) => {
    const row = dailyMap.get(date);
    return {
      date,
      label: weekdayLabel(date),
      dayLabel: shortLabel(date),
      minutes: row ? Math.round(row.seconds / 60) : 0,
      sessions: row?.sessions || 0,
      avgRating: row?.avgRating != null ? Math.round(row.avgRating * 10) / 10 : null,
    };
  });

  const weeklySessions = await StudySession.find({
    user: user._id,
    type: 'focus',
    status: 'completed',
    startedAt: { $gte: eightWeekStart, $lt: todayEnd },
  }).select('startedAt actualDurationSeconds').lean();

  const weekly = [];
  for (let index = 7; index >= 0; index -= 1) {
    const start = addDays(weekStart, -7 * index);
    const end = addDays(start, 7);
    const seconds = weeklySessions
      .filter((session) => session.startedAt >= start && session.startedAt < end)
      .reduce((sum, session) => sum + session.actualDurationSeconds, 0);
    weekly.push({
      weekStart: localDateKey(start, tzOffset),
      label: shortLabel(localDateKey(start, tzOffset)),
      minutes: Math.round(seconds / 60),
    });
  }

  const month = monthRows[0];
  const taskCounts = taskRows.reduce((map, row) => {
    map[row._id] = row.count;
    return map;
  }, {});
  const completed = taskCounts.completed || 0;
  const incomplete = (taskCounts.pending || 0) + (taskCounts.in_progress || 0);

  const focusMinutes = weekSessions.reduce((sum, session) => sum + session.actualDurationSeconds / 60, 0);
  const activeDays = new Set(weekSessions.map((session) => localDateKey(session.startedAt, tzOffset))).size;

  return {
    daily,
    weekly,
    monthly: {
      minutes: Math.round((month?.seconds || 0) / 60),
      sessions: month?.sessions || 0,
      avgRating: month?.avgRating != null ? Math.round(month.avgRating * 10) / 10 : null,
      activeDays: month?.days?.length || 0,
      previousMonthMinutes: Math.round((previousMonthRows[0]?.seconds || 0) / 60),
    },
    bySubject: subjectRows.map((row) => ({
      subject: row._id || 'Unspecified',
      minutes: Math.round(row.seconds / 60),
    })),
    tasks: { completed, incomplete },
    focusQuality: daily.filter((day) => day.avgRating != null).map((day) => ({
      date: day.date,
      label: day.dayLabel,
      avgRating: day.avgRating,
    })),
    distractions,
    focusScore: calculateFocusScore({
      focusMinutes,
      weeklyGoalMinutes: user.weeklyGoalMinutes,
      sessions: weekSessions,
      activeDays,
    }),
  };
}
