import { Router } from 'express';
import { getSessionAnalytics, getSessions, postSession } from '../controllers/sessionController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sessionBodyRules } from './validators.js';

export const sessionRouter = Router();

sessionRouter.use(protect);
sessionRouter.get('/analytics', getSessionAnalytics);
sessionRouter.get('/', getSessions);
sessionRouter.post('/', sessionBodyRules, validate, postSession);
