import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/dates.js';
import { present } from '../utils/present.js';

function buildFilter(userId, query) {
  const filter = { user: userId };
  if (query.status) filter.status = query.status;
  if (query.active === 'true') filter.status = { $ne: 'completed' };
  if (query.priority) filter.priority = query.priority;
  if (query.subject) filter.subject = new RegExp(escapeRegex(query.subject), 'i');
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { subject: pattern }];
  }
  return filter;
}

export async function listTasks(userId, query) {
  const tasks = await Task.find(buildFilter(userId, query)).sort({ status: 1, deadline: 1, createdAt: -1 });
  return tasks.map(present);
}

export async function createTask(userId, payload) {
  const task = await Task.create({
    user: userId,
    title: payload.title.trim(),
    description: payload.description?.trim() || '',
    subject: payload.subject?.trim() || 'General',
    priority: payload.priority || 'medium',
    status: payload.status || 'pending',
    deadline: payload.deadline || null,
    estimatedMinutes: payload.estimatedMinutes ?? null,
  });
  return present(task);
}

export async function updateTask(userId, taskId, payload) {
  const task = await Task.findOne({ _id: taskId, user: userId });
  if (!task) throw new ApiError(404, 'Task not found');

  const fields = ['title', 'description', 'subject', 'priority', 'status', 'deadline', 'estimatedMinutes'];
  fields.forEach((field) => {
    if (payload[field] !== undefined) {
      task[field] = typeof payload[field] === 'string' ? payload[field].trim() : payload[field];
    }
  });
  if (payload.deadline === '' || payload.deadline === null) task.deadline = null;
  if (payload.estimatedMinutes === '' || payload.estimatedMinutes === null) task.estimatedMinutes = null;
  await task.save();
  return present(task);
}

export async function deleteTask(userId, taskId) {
  const task = await Task.findOneAndDelete({ _id: taskId, user: userId });
  if (!task) throw new ApiError(404, 'Task not found');
  return { id: String(task._id) };
}
