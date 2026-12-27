import { body } from 'express-validator';

export const askRules = [
  body('question')
    .isString()
    .trim()
    .isLength({ min: 3, max: 300 })
    .withMessage('Question must be between 3 and 300 characters'),
];
