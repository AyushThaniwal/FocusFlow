import { StudySession } from '../models/StudySession.js';
import { Distraction } from '../models/Distraction.js';
import { DISTRACTION_LABELS } from '../utils/constants.js';
import {
  addDays,
  computeStreak,
  localDateKey,
  localHour,
  periodForHour,
  startOfLocalWeek,
} from '../utils/dates.js';

function roundPct(value) {
  return Math.round(value);
}

export async function buildInsights(user, tzOffset) {
  const now = new Date();
  const since = addDays(startOfLocalDaySafe(now, tzOffset), -30);
  const weekStart = startOfLocalWeek(now, tzOffset);
  const lastWeekStart = addDays(weekStart, -7);
  const todayKey = localDateKey(now, tzOffset);

  const [sessions, distractions] = await Promise.all([
    StudySession.find({
      user: user._id,
      type: 'focus',
      status: 'completed',
      startedAt: { $gte: addDays(now, -120) },
    }).select('startedAt actualDurationSeconds subject concentrationRating').lean(),
    Distraction.find({
      user: user._id,
      occurredAt: { $gte: since },
    }).select('category').lean(),
  ]);

  const insights = [];
  const recent = sessions.filter((session) => session.startedAt >= since);

  const periodMinutes = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  recent.forEach((session) => {
    const period = periodForHour(localHour(session.startedAt, tzOffset));
    periodMinutes[period] += session.actualDurationSeconds / 60;
  });
  const bestPeriod = Object.entries(periodMinutes).sort((a, b) => b[1] - a[1])[0];
  if (bestPeriod && bestPeriod[1] >= 20) {
    insights.push({
      id: 'productive-period',
      tone: 'positive',
      text: `Your most productive study period is in the ${bestPeriod[0]}.`,
    });
  }

  const minutesBetween = (start, end) => sessions
    .filter((session) => session.startedAt >= start && (!end || session.startedAt < end))
    .reduce((sum, session) => sum + session.actualDurationSeconds / 60, 0);

  const thisWeekMinutes = minutesBetween(weekStart, null);
  const lastWeekMinutes = minutesBetween(lastWeekStart, weekStart);
  if (lastWeekMinutes >= 30) {
    const pct = roundPct(((thisWeekMinutes - lastWeekMinutes) / lastWeekMinutes) * 100);
    if (pct > 0) {
      insights.push({
        id: 'week-comparison',
        tone: 'positive',
        text: `You studied ${pct}% more this week than last week.`,
      });
    } else if (pct < 0) {
      insights.push({
        id: 'week-comparison',
        tone: 'neutral',
        text: `You studied ${Math.abs(pct)}% less this week than last week.`,
      });
    }
  }

  if (distractions.length >= 2) {
    const counts = distractions.reduce((map, item) => {
      map.set(item.category, (map.get(item.category) || 0) + 1);
      return map;
    }, new Map());
    const [topCategory, topCount] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topCount >= 2) {
      const label = DISTRACTION_LABELS[topCategory] || 'This category';
      insights.push({
        id: 'top-distraction',
        tone: 'attention',
        text: `${label} is your most frequently reported distraction.`,
      });
    }
  }

  if (user.weeklyGoalMinutes > 0 && thisWeekMinutes > 0) {
    const ratio = thisWeekMinutes / user.weeklyGoalMinutes;
    if (ratio >= 1) {
      insights.push({
        id: 'weekly-goal',
        tone: 'positive',
        text: 'You have reached your weekly study goal.',
      });
    } else if (ratio >= 0.8) {
      insights.push({
        id: 'weekly-goal',
        tone: 'positive',
        text: 'You are close to completing your weekly study goal.',
      });
    }
  }

  const streak = computeStreak(sessions.map((session) => localDateKey(session.startedAt, tzOffset)), todayKey);
  if (streak >= 3) {
    insights.push({
      id: 'streak',
      tone: 'positive',
      text: `You have a ${streak}-day study streak. Keep the chain going.`,
    });
  }

  const subjectMinutes = recent.reduce((map, session) => {
    const subject = session.subject?.trim() || 'Unspecified';
    map.set(subject, (map.get(subject) || 0) + session.actualDurationSeconds / 60);
    return map;
  }, new Map());
  const topSubject = [...subjectMinutes.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topSubject && topSubject[1] >= 20 && subjectMinutes.size >= 1) {
    insights.push({
      id: 'top-subject',
      tone: 'neutral',
      text: `${topSubject[0]} accounts for the most of your logged study time over the last 30 days.`,
    });
  }

  const ratings = recent.map((session) => session.concentrationRating).filter((rating) => Number.isFinite(rating));
  if (ratings.length >= 3) {
    const avg = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    if (avg >= 4) {
      insights.push({
        id: 'concentration-high',
        tone: 'positive',
        text: `Your concentration ratings averaged ${avg.toFixed(1)} out of 5 over recent sessions.`,
      });
    } else if (avg < 3) {
      insights.push({
        id: 'concentration-low',
        tone: 'attention',
        text: 'Your recent concentration ratings are below 3 out of 5. Shorter focus blocks may help.',
      });
    }
  }

  if (!insights.length) {
    insights.push({
      id: 'not-enough-data',
      tone: 'neutral',
      text: 'Complete a few study sessions to unlock insights based on your history.',
    });
  }

  return insights;
}

function startOfLocalDaySafe(date, tzOffset) {
  const shifted = new Date(date.getTime() + tzOffset * 60000);
  const midnightUtc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
  return new Date(midnightUtc - tzOffset * 60000);
}
