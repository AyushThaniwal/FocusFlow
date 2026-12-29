import { Router } from 'express';
import { getTasks, postTask, putTask, removeTask } from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, taskBodyRules, taskQueryRules, taskUpdateRules } from './validators.js';

export const taskRouter = Router();

taskRouter.use(protect);
taskRouter.get('/', taskQueryRules, validate, getTasks);
taskRouter.post('/', taskBodyRules, validate, postTask);
taskRouter.put('/:id', taskUpdateRules, validate, putTask);
taskRouter.delete('/:id', idParam, validate, removeTask);
