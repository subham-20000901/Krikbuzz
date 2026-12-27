import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { ask } from '../controllers/askController.js';
import validate from '../middleware/validate.js';
import { matchIdParamRules } from '../validators/matchValidator.js';
import { askRules } from '../validators/askValidator.js';

const router = Router();

const askLimiter = rateLimit({
  windowMs: 10_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many questions, please slow down' },
});

router.post('/:id/ask', askLimiter, [...matchIdParamRules, ...askRules], validate, ask);

export default router;
