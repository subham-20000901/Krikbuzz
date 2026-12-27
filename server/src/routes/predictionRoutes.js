import { Router } from 'express';
import { submit, leaderboard, myPredictions } from '../controllers/predictionController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { matchIdParamRules } from '../validators/matchValidator.js';
import { predictionRules } from '../validators/predictionValidator.js';

const router = Router();

router.get('/:id/leaderboard', matchIdParamRules, validate, leaderboard);
router.get('/:id/predictions', protect, matchIdParamRules, validate, myPredictions);
router.post(
  '/:id/predictions',
  protect,
  [...matchIdParamRules, ...predictionRules],
  validate,
  submit
);

export default router;
