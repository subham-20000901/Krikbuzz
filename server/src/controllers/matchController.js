import * as matchService from '../services/matchService.js';

export async function listMatches(_req, res, next) {
  try {
    const matches = await matchService.listMatches();
    res.status(200).json({ matches });
  } catch (error) {
    next(error);
  }
}

export async function getMatch(req, res, next) {
  try {
    const match = await matchService.getMatch(req.params.id);
    res.status(200).json({ match });
  } catch (error) {
    next(error);
  }
}

export async function getBalls(req, res, next) {
  try {
    const since = Number(req.query.since || 0);
    const result = await matchService.getBallsSince(req.params.id, since);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
