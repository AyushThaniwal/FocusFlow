import { Router } from 'express';
import { getProfile, putPassword, putProfile } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { passwordRules, profileRules } from './validators.js';

export const userRouter = Router();

userRouter.use(protect);
userRouter.get('/profile', getProfile);
userRouter.put('/profile', profileRules, validate, putProfile);
userRouter.put('/change-password', passwordRules, validate, putPassword);
