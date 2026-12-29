import { Router } from 'express';
import { insights, summary } from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

export const dashboardRouter = Router();

dashboardRouter.use(protect);
dashboardRouter.get('/summary', summary);
dashboardRouter.get('/insights', insights);
