import { body } from 'express-validator';

export const simulateRules = [
  body('action')
    .optional()
    .isIn(['step', 'start', 'stop', 'reset'])
    .withMessage('action must be step, start, stop or reset'),
  body('count')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('count must be between 1 and 12'),
];
