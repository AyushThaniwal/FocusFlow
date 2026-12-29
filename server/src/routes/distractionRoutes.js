import { Router } from 'express';
import { getDistractions, postDistraction, removeDistraction } from '../controllers/distractionController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { distractionBodyRules, idParam } from './validators.js';

export const distractionRouter = Router();

distractionRouter.use(protect);
distractionRouter.get('/', getDistractions);
distractionRouter.post('/', distractionBodyRules, validate, postDistraction);
distractionRouter.delete('/:id', idParam, validate, removeDistraction);
