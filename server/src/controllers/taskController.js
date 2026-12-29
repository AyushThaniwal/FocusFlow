import { asyncHandler } from '../utils/asyncHandler.js';
import { createTask, deleteTask, listTasks, updateTask } from '../services/taskService.js';

export const getTasks = asyncHandler(async (req, res) => {
  const data = await listTasks(req.user._id, req.query);
  res.json({ success: true, data });
});

export const postTask = asyncHandler(async (req, res) => {
  const data = await createTask(req.user._id, req.body);
  res.status(201).json({ success: true, data });
});

export const putTask = asyncHandler(async (req, res) => {
  const data = await updateTask(req.user._id, req.params.id, req.body);
  res.json({ success: true, data });
});

export const removeTask = asyncHandler(async (req, res) => {
  const data = await deleteTask(req.user._id, req.params.id);
  res.json({ success: true, data, message: 'Task deleted' });
});
