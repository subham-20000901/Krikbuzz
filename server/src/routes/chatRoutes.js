import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { send, recent } from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { matchIdParamRules } from '../validators/matchValidator.js';
import { chatRules } from '../validators/chatValidator.js';

const router = Router();

// Coarse IP guard in addition to the exact per-user 5 messages / 10s service limit.
const chatIpLimiter = rateLimit({
  windowMs: 10_000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many chat requests, please slow down' },
});

router.get('/:id/chat', matchIdParamRules, validate, recent);
router.post(
  '/:id/chat',
  protect,
  chatIpLimiter,
  [...matchIdParamRules, ...chatRules],
  validate,
  send
);

export default router;
