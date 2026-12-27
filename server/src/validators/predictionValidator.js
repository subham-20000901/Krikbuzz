import { body } from 'express-validator';
import { PREDICTION_BUCKETS } from '../constants/cricket.js';

export const predictionRules = [
  body('innings').isInt({ min: 1, max: 2 }).withMessage('innings must be 1 or 2'),
  body('over').isInt({ min: 0, max: 100 }).withMessage('over must be a non-negative integer'),
  body('bucket')
    .isString()
    .isIn(PREDICTION_BUCKETS)
    .withMessage('bucket must be one of 0-5, 6-10, 11+'),
];
