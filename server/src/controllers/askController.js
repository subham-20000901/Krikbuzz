import { askMatch } from '../ai/askService.js';

export async function ask(req, res, next) {
  try {
    const result = await askMatch(req.params.id, req.body.question);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
