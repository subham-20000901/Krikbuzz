import { Router } from 'express';
import { simulate, simulatorStatus } from '../controllers/simulatorController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { matchIdParamRules } from '../validators/matchValidator.js';
import { simulateRules } from '../validators/simulatorValidator.js';

const router = Router();

// Admin-only: fans can watch and chat, but never control the match engine.
router.post(
  '/:id/simulate',
  protect,
  authorize('admin'),
  [...matchIdParamRules, ...simulateRules],
  validate,
  simulate
);
router.get(
  '/:id/simulator-status',
  protect,
  authorize('admin'),
  matchIdParamRules,
  validate,
  simulatorStatus
);

export default router;
