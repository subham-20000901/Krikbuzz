import { param, query } from 'express-validator';

export const matchIdParamRules = [
  param('id')
    .isString()
    .trim()
    .isLength({ min: 1, max: 64 })
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('Invalid match identifier'),
];

export const ballsQueryRules = [
  query('since')
    .optional()
    .isInt({ min: 0 })
    .withMessage('since must be a non-negative integer'),
];
