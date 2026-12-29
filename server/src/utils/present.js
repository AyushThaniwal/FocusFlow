export function present(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: false }) : { ...doc };
  if (obj._id) obj.id = String(obj._id);
  delete obj._id;
  delete obj.__v;
  delete obj.password;
  if (obj.user) obj.user = String(obj.user);
  if (obj.task && typeof obj.task === 'object') obj.task = present(obj.task);
  else if (obj.task) obj.task = String(obj.task);
  if (obj.session && typeof obj.session === 'object') obj.session = String(obj.session._id || obj.session);
  return obj;
}

export function toPublicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    dailyGoalMinutes: user.dailyGoalMinutes,
    weeklyGoalMinutes: user.weeklyGoalMinutes,
    preferences: {
      focusMinutes: user.preferences?.focusMinutes ?? 25,
      shortBreakMinutes: user.preferences?.shortBreakMinutes ?? 5,
      longBreakMinutes: user.preferences?.longBreakMinutes ?? 15,
      longBreakInterval: user.preferences?.longBreakInterval ?? 4,
    },
    createdAt: user.createdAt,
  };
}
