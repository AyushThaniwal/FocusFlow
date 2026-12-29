import { body, param, query } from 'express-validator';
import { DISTRACTION_CATEGORIES, PRIORITIES, SESSION_TYPES, TASK_STATUSES } from '../utils/constants.js';

const passwordRule = body('password')
  .isString()
  .matches(/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/)
  .withMessage('Password must be 8–72 characters and include a letter and a number');

export const registerRules = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail({ gmail_remove_dots: false }),
  passwordRule,
];

export const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export const idParam = [param('id').isMongoId().withMessage('Invalid id')];

export const taskQueryRules = [
  query('status').optional().isIn(TASK_STATUSES),
  query('priority').optional().isIn(PRIORITIES),
];

export const taskBodyRules = [
  body('title').trim().isLength({ min: 2, max: 140 }).withMessage('Title must be 2–140 characters'),
  body('description').optional({ nullable: true }).isString().isLength({ max: 1000 }),
  body('subject').optional({ nullable: true }).isString().isLength({ max: 60 }),
  body('priority').optional().isIn(PRIORITIES),
  body('status').optional().isIn(TASK_STATUSES),
  body('deadline').optional({ nullable: true }).custom((value) => {
    if (value === null || value === '') return true;
    if (Number.isNaN(new Date(value).getTime())) throw new Error('Deadline must be a valid date');
    return true;
  }),
  body('estimatedMinutes').optional({ nullable: true }).custom((value) => {
    if (value === null || value === '') return true;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0 || n > 600) throw new Error('Estimated minutes must be between 0 and 600');
    return true;
  }),
];

export const taskUpdateRules = [
  ...idParam,
  body('title').optional().trim().isLength({ min: 2, max: 140 }),
  body('description').optional({ nullable: true }).isString().isLength({ max: 1000 }),
  body('subject').optional({ nullable: true }).isString().isLength({ max: 60 }),
  body('priority').optional().isIn(PRIORITIES),
  body('status').optional().isIn(TASK_STATUSES),
  body('deadline').optional({ nullable: true }).custom((value) => {
    if (value === null || value === '') return true;
    if (Number.isNaN(new Date(value).getTime())) throw new Error('Deadline must be a valid date');
    return true;
  }),
  body('estimatedMinutes').optional({ nullable: true }).custom((value) => {
    if (value === null || value === '') return true;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0 || n > 600) throw new Error('Estimated minutes must be between 0 and 600');
    return true;
  }),
];

export const sessionBodyRules = [
  body('type').isIn(SESSION_TYPES).withMessage('Invalid session type'),
  body('subject').optional({ nullable: true }).isString().isLength({ max: 60 }),
  body('plannedDurationSeconds').isInt({ min: 60, max: 10800 }).withMessage('Planned duration is out of range'),
  body('actualDurationSeconds').isInt({ min: 1, max: 10800 }).withMessage('Actual duration is out of range'),
  body('startedAt').isISO8601().withMessage('Start time is required'),
  body('endedAt').isISO8601().withMessage('End time is required'),
  body('concentrationRating').optional({ nullable: true }).custom((value) => {
    if (value === null || value === '') return true;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new Error('Rating must be an integer from 1 to 5');
    return true;
  }),
  body('task').optional({ nullable: true }).custom((value) => {
    if (value === null || value === '') return true;
    return /^[a-f\d]{24}$/i.test(String(value));
  }).withMessage('Invalid task id'),
  body('note').optional({ nullable: true }).isString().isLength({ max: 500 }),
  body('completeTask').optional().isBoolean(),
];

export const distractionBodyRules = [
  body('category').isIn(DISTRACTION_CATEGORIES).withMessage('Choose a distraction category'),
  body('description').optional({ nullable: true }).isString().isLength({ max: 300 }),
  body('occurredAt').optional().isISO8601(),
  body('session').optional({ nullable: true }).custom((value) => {
    if (value === null || value === '') return true;
    return /^[a-f\d]{24}$/i.test(String(value));
  }).withMessage('Invalid session id'),
];

export const profileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 60 }),
  body('email').optional().trim().isEmail().normalizeEmail({ gmail_remove_dots: false }),
  body('dailyGoalMinutes').optional().isInt({ min: 15, max: 720 }),
  body('weeklyGoalMinutes').optional().isInt({ min: 30, max: 5040 }),
  body('preferences.focusMinutes').optional().isInt({ min: 1, max: 180 }),
  body('preferences.shortBreakMinutes').optional().isInt({ min: 1, max: 60 }),
  body('preferences.longBreakMinutes').optional().isInt({ min: 1, max: 60 }),
  body('preferences.longBreakInterval').optional().isInt({ min: 2, max: 12 }),
];

export const passwordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .matches(/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/)
    .withMessage('New password must be 8–72 characters and include a letter and a number'),
];
