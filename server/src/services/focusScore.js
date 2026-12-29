/**
 * Focus Score is a transparent productivity heuristic from 0 to 100.
 * It is not a scientific, medical, or clinical measure of attention.
 *
 * Window: the current local week (Monday–Sunday), using the caller's timezone offset.
 * Only completed focus sessions are included.
 *
 * Components and default weights:
 * - Goal progress (30): focus minutes this week / weekly goal, capped at 100%.
 * - Plan adherence (25): average of min(actual / planned, 1) across this week's focus sessions.
 * - Concentration (25): average self-reported rating / 5. Omitted when no session was rated,
 *   and the remaining weights are rescaled so the score still spans 0–100.
 * - Consistency (20): distinct local days with a completed focus session / 7.
 *
 * If there are no completed focus sessions this week, the score is 0.
 */

export const FOCUS_SCORE_WEIGHTS = {
  goal: 30,
  adherence: 25,
  concentration: 25,
  consistency: 20,
};

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function calculateFocusScore({ focusMinutes, weeklyGoalMinutes, sessions, activeDays }) {
  const note = 'Focus Score is a productivity heuristic calculated from your own study logs. It is not a scientifically validated measure of attention.';

  if (!sessions.length) {
    return {
      score: 0,
      components: [
        { key: 'goal', label: 'Study time vs weekly goal', weight: 30, ratio: 0, points: 0 },
        { key: 'adherence', label: 'Actual vs planned duration', weight: 25, ratio: 0, points: 0 },
        { key: 'concentration', label: 'Self-reported concentration', weight: 25, ratio: 0, points: 0 },
        { key: 'consistency', label: 'Days studied this week', weight: 20, ratio: 0, points: 0 },
      ],
      note,
    };
  }

  const parts = [];
  const goalRatio = weeklyGoalMinutes > 0 ? Math.min(focusMinutes / weeklyGoalMinutes, 1) : 0;
  parts.push({ key: 'goal', label: 'Study time vs weekly goal', weight: FOCUS_SCORE_WEIGHTS.goal, ratio: goalRatio });

  const adherenceValues = sessions
    .filter((session) => session.plannedDurationSeconds > 0)
    .map((session) => Math.min(session.actualDurationSeconds / session.plannedDurationSeconds, 1));
  if (adherenceValues.length) {
    parts.push({
      key: 'adherence',
      label: 'Actual vs planned duration',
      weight: FOCUS_SCORE_WEIGHTS.adherence,
      ratio: average(adherenceValues),
    });
  }

  const ratings = sessions
    .map((session) => session.concentrationRating)
    .filter((rating) => Number.isFinite(rating));
  if (ratings.length) {
    parts.push({
      key: 'concentration',
      label: 'Self-reported concentration',
      weight: FOCUS_SCORE_WEIGHTS.concentration,
      ratio: average(ratings) / 5,
    });
  }

  parts.push({
    key: 'consistency',
    label: 'Days studied this week',
    weight: FOCUS_SCORE_WEIGHTS.consistency,
    ratio: Math.min(activeDays / 7, 1),
  });

  const weightSum = parts.reduce((sum, part) => sum + part.weight, 0);
  const rawPoints = parts.map((part) => (part.ratio * part.weight * 100) / weightSum);
  const score = Math.round(rawPoints.reduce((sum, value) => sum + value, 0));
  const components = parts.map((part, index) => ({
    ...part,
    points: Math.round(rawPoints[index]),
  }));

  return { score, components, note };
}
