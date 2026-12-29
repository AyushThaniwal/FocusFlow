import { Router } from 'express';
import { authRouter } from './authRoutes.js';
import { taskRouter } from './taskRoutes.js';
import { sessionRouter } from './sessionRoutes.js';
import { distractionRouter } from './distractionRoutes.js';
import { dashboardRouter } from './dashboardRoutes.js';
import { userRouter } from './userRoutes.js';

export const apiRouter = Router();

apiRouter.get('/health', (req, res) => {
  res.json({ success: true, service: 'focusflow-api' });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/tasks', taskRouter);
apiRouter.use('/sessions', sessionRouter);
apiRouter.use('/distractions', distractionRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/users', userRouter);
