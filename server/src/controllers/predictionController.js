import * as predictionService from '../services/predictionService.js';

export async function submit(req, res, next) {
  try {
    const result = await predictionService.submitPrediction(req.user._id, req.params.id, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function leaderboard(req, res, next) {
  try {
    const leaderboard = await predictionService.getLeaderboard(req.params.id);
    res.status(200).json({ leaderboard });
  } catch (error) {
    next(error);
  }
}

export async function myPredictions(req, res, next) {
  try {
    const result = await predictionService.getUserPredictions(req.user._id, req.params.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
