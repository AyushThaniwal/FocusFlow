export const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const TASK_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

export const DISTRACTIONS = [
  { value: 'social_media', label: 'Social Media' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'noise', label: 'Noise' },
  { value: 'personal', label: 'Personal' },
  { value: 'other', label: 'Other' },
];

export const SESSION_LABELS = {
  focus: 'Focus',
  short_break: 'Short break',
  long_break: 'Long break',
};

export function labelFor(list, value) {
  return list.find((item) => item.value === value)?.label || value;
}
