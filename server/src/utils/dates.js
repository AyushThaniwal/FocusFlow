export function parseTzOffset(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < -14 * 60 || n > 14 * 60) return 0;
  return Math.trunc(n);
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * 86400000);
}

export function startOfLocalDay(date, tzOffsetMinutes) {
  const shifted = new Date(date.getTime() + tzOffsetMinutes * 60000);
  const midnightUtc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
  return new Date(midnightUtc - tzOffsetMinutes * 60000);
}

export function startOfLocalMonth(date, tzOffsetMinutes) {
  const shifted = new Date(date.getTime() + tzOffsetMinutes * 60000);
  const utc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), 1);
  return new Date(utc - tzOffsetMinutes * 60000);
}

export function startOfLocalWeek(date, tzOffsetMinutes) {
  const start = startOfLocalDay(date, tzOffsetMinutes);
  const shifted = new Date(start.getTime() + tzOffsetMinutes * 60000);
  const day = shifted.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  return addDays(start, -diff);
}

export function localDateKey(date, tzOffsetMinutes) {
  const shifted = new Date(date.getTime() + tzOffsetMinutes * 60000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey, days) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function eachDateKey(startKey, endKey) {
  const keys = [];
  let cursor = startKey;
  while (cursor <= endKey && keys.length < 400) {
    keys.push(cursor);
    cursor = shiftDateKey(cursor, 1);
  }
  return keys;
}

export function localHour(date, tzOffsetMinutes) {
  const shifted = new Date(date.getTime() + tzOffsetMinutes * 60000);
  return shifted.getUTCHours();
}

export function periodForHour(hour) {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function weekdayLabel(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function shortLabel(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

export function computeStreak(dateKeys, todayKey) {
  const set = new Set(dateKeys);
  let cursor = todayKey;
  if (!set.has(cursor)) {
    cursor = shiftDateKey(cursor, -1);
    if (!set.has(cursor)) return 0;
  }
  let streak = 0;
  while (set.has(cursor) && streak < 5000) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function parseDateBound(value, tzOffsetMinutes, endOfDay) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    const localStart = new Date(Date.UTC(year, month - 1, day) - tzOffsetMinutes * 60000);
    return endOfDay ? new Date(localStart.getTime() + 86400000 - 1) : localStart;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
