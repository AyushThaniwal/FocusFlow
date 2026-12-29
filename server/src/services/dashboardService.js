import mongoose from 'mongoose';
import { StudySession } from '../models/StudySession.js';
import { Task } from '../models/Task.js';
import { calculateFocusScore } from './focusScore.js';
import { present } from '../utils/present.js';
import {
  addDays,
  computeStreak,
  eachDateKey,
  localDateKey,
  shiftDateKey,
  startOfLocalDay,
  startOfLocalWeek,
  weekdayLabel,
} from '../utils/dates.js';

function oid(id) {
  return new mongoose.Types.ObjectId(String(id));
}

export async function getSummary(user, tzOffset) {
  const userId = oid(user._id);
  const now = new Date();
  const todayStart = startOfLocalDay(now, tzOffset);
  const todayEnd = addDays(todayStart, 1);
  const weekStart = startOfLocalWeek(now, tzOffset);
  const chartStart = addDays(todayStart, -6);
  const todayKey = localDateKey(now, tzOffset);

  const [lifetime, today, chartRows, recent, upcoming, weekSessions, streakStamps] = await Promise.all([
    StudySession.aggregate([
      { $match: { user: userId, type: 'focus', status: 'completed' } },
      { $group: { _id: null, seconds: { $sum: '$actualDurationSeconds' } } },
    ]),
    StudySession.aggregate([
      { $match: { user: userId, type: 'focus', status: 'completed', startedAt: { $gte: todayStart, $lt: todayEnd } } },
      { $group: { _id: null, count: { $sum: 1 }, seconds: { $sum: '$actualDurationSeconds' } } },
    ]),
    StudySession.aggregate([
      { $match: { user: userId, type: 'focus', status: 'completed', startedAt: { $gte: chartStart, $lt: todayEnd } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: { $dateAdd: { startDate: '$startedAt', unit: 'minute', amount: tzOffset } },
            },
          },
          seconds: { $sum: '$actualDurationSeconds' },
        },
      },
    ]),
    StudySession.find({ user: user._id, status: 'completed' })
      .sort({ startedAt: -1 })
      .limit(5)
      .populate('task', 'title subject'),
    Task.find({ user: user._id, status: { $ne: 'completed' } }).sort({ deadline: 1, createdAt: -1 }).limit(5),
    StudySession.find({
      user: user._id,
      type: 'focus',
      status: 'completed',
      startedAt: { $gte: weekStart, $lt: todayEnd },
    }).select('startedAt actualDurationSeconds plannedDurationSeconds concentrationRating').lean(),
    StudySession.find({ user: user._id, type: 'focus', status: 'completed' }).select('startedAt').lean(),
  ]);

  const totalSeconds = lifetime[0]?.seconds || 0;
  const todaySeconds = today[0]?.seconds || 0;
  const todayCount = today[0]?.count || 0;
  const chartMap = new Map(chartRows.map((row) => [row._id, Math.round(row.seconds / 60)]));
  const weeklyChart = eachDateKey(shiftDateKey(todayKey, -6), todayKey).map((date) => ({
    date,
    label: weekdayLabel(date),
    minutes: chartMap.get(date) || 0,
  }));

  const focusMinutes = weekSessions.reduce((sum, session) => sum + session.actualDurationSeconds / 60, 0);
  const activeDays = new Set(weekSessions.map((session) => localDateKey(session.startedAt, tzOffset))).size;
  const focusScore = calculateFocusScore({
    focusMinutes,
    weeklyGoalMinutes: user.weeklyGoalMinutes,
    sessions: weekSessions,
    activeDays,
  });

  const streak = computeStreak(streakStamps.map((session) => localDateKey(session.startedAt, tzOffset)), todayKey);
  const dailyGoalMinutes = user.dailyGoalMinutes;
  const todayMinutes = Math.round(todaySeconds / 60);

  return {
    totalStudyHours: Math.round((totalSeconds / 3600) * 10) / 10,
    totalStudyMinutes: Math.round(totalSeconds / 60),
    todayCompletedSessions: todayCount,
    todayStudyMinutes: todayMinutes,
    dailyGoalMinutes,
    dailyGoalProgress: dailyGoalMinutes > 0 ? Math.min(todayMinutes / dailyGoalMinutes, 1) : 0,
    weeklyStudyMinutes: Math.round(focusMinutes),
    weeklyGoalMinutes: user.weeklyGoalMinutes,
    weeklyGoalProgress: user.weeklyGoalMinutes > 0 ? Math.min(focusMinutes / user.weeklyGoalMinutes, 1) : 0,
    streak,
    focusScore,
    recentSessions: recent.map(present),
    upcomingTasks: upcoming.map(present),
    weeklyChart,
  };
}
