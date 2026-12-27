import { Router } from 'express';
import { getMatch, getBalls, listMatches } from '../controllers/matchController.js';
import { ballsQueryRules, matchIdParamRules } from '../validators/matchValidator.js';
import validate from '../middleware/validate.js';

const router = Router();

router.get('/', listMatches);
router.get('/:id', matchIdParamRules, validate, getMatch);
router.get('/:id/balls', [...matchIdParamRules, ...ballsQueryRules], validate, getBalls);

export default router;
