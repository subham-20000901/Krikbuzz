import { body } from 'express-validator';

export const chatRules = [
  body('text')
    .isString()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('Message text must be between 1 and 300 characters'),
];
