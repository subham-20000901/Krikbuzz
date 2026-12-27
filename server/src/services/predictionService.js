import { Prediction } from '../models/Prediction.js';
import { User } from '../models/User.js';
import { BUCKET_INDEX, PREDICTION_BUCKETS } from '../constants/cricket.js';
import { ApiError } from '../utils/ApiError.js';
import { getIO, matchRoom } from '../sockets/index.js';
import { getMatch } from './matchService.js';

export const POINTS_CORRECT = 10;
export const POINTS_ADJACENT = 3;

export function bucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

/**
 * Prediction scoring:
 *  - exact bucket       -> 10 points ('correct')
 *  - adjacent bucket    ->  3 points ('adjacent')
 *  - non-adjacent bucket->  0 points ('wrong')
 * Buckets are ordinal: 0-5 < 6-10 < 11+.
 */
export function scorePrediction(bucket, actualBucket) {
  const distance = Math.abs(BUCKET_INDEX[bucket] - BUCKET_INDEX[actualBucket]);
  if (distance === 0) return { points: POINTS_CORRECT, status: 'correct' };
  if (distance === 1) return { points: POINTS_ADJACENT, status: 'adjacent' };
  return { points: 0, status: 'wrong' };
}

function emitLeaderboard(matchId) {
  const io = getIO();
  if (!io) return;
  getLeaderboard(matchId)
    .then((leaderboard) => {
      io.to(matchRoom(matchId)).emit('leaderboard:update', { matchId, leaderboard });
    })
    .catch(() => {});
}

/**
 * One prediction per user per (match, innings, over).
 * Predictions are locked as soon as the target over starts: only the upcoming
 * over (currentOver + 1) of the active innings can be predicted.
 */
export async function submitPrediction(userId, matchId, { innings, over, bucket }) {
  const match = await getMatch(matchId);
  const targetInnings = Number(innings);
  const targetOver = Number(over);

  if (targetInnings !== match.innings) {
    throw new ApiError(400, `Predictions are open for innings ${match.innings} only`);
  }

  const nextOver = match.currentOver + 1;
  if (targetOver < nextOver) {
    throw new ApiError(409, `Prediction locked: over ${targetOver} has already started`);
  }
  if (targetOver > nextOver) {
    throw new ApiError(400, `You can only predict the next over (over ${nextOver})`);
  }
  if (!PREDICTION_BUCKETS.includes(bucket)) {
    throw new ApiError(400, 'bucket must be 0-5, 6-10 or 11+');
  }

  try {
    const prediction = await Prediction.create({
      userId,
      matchId,
      innings: targetInnings,
      over: targetOver,
      bucket,
      points: 0,
      status: 'pending',
    });
    emitLeaderboard(matchId);
    return { prediction: prediction.toObject(), nextOver };
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'You already submitted a prediction for this over');
    }
    throw error;
  }
}

/** Score every pending prediction for a finished over using its actual run total. */
export async function scoreCompletedOver(matchId, { innings, over, runs }) {
  const pending = await Prediction.find({
    matchId,
    innings,
    over,
    status: 'pending',
  }).lean();
  if (pending.length === 0) return { scoredCount: 0, actualBucket: bucketForRuns(runs) };

  const actualBucket = bucketForRuns(runs);
  const operations = pending.map((prediction) => {
    const { points, status } = scorePrediction(prediction.bucket, actualBucket);
    return {
      updateOne: {
        filter: { _id: prediction._id, status: 'pending' },
        update: { $set: { points, status } },
      },
    };
  });

  await Prediction.bulkWrite(operations, { ordered: false });

  const io = getIO();
  if (io) {
    io.to(matchRoom(matchId)).emit('prediction:scored', {
      matchId,
      innings,
      over,
      runs,
      actualBucket,
      scoredCount: pending.length,
    });
  }
  emitLeaderboard(matchId);
  return { scoredCount: pending.length, actualBucket };
}

/** Aggregate persisted prediction points; scores can never be set from the client. */
export async function getLeaderboard(matchId) {
  await getMatch(matchId);
  const rows = await Prediction.aggregate([
    { $match: { matchId } },
    {
      $group: {
        _id: '$userId',
        points: { $sum: '$points' },
        correctPredictions: {
          $sum: { $cond: [{ $eq: ['$status', 'correct'] }, 1, 0] },
        },
        totalPredictions: { $sum: 1 },
      },
    },
    { $sort: { points: -1, correctPredictions: -1, totalPredictions: -1 } },
    {
      $lookup: {
        from: User.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    { $project: { _id: 0, userId: '$_id', name: '$user.name', points: 1, correctPredictions: 1, totalPredictions: 1 } },
  ]);

  return rows.map((row, index) => ({
    rank: index + 1,
    userId: String(row.userId),
    name: row.name || 'Unknown Fan',
    points: row.points,
    correctPredictions: row.correctPredictions,
    totalPredictions: row.totalPredictions,
  }));
}

export async function getUserPredictions(userId, matchId) {
  const match = await getMatch(matchId);
  const predictions = await Prediction.find({ userId, matchId })
    .sort({ over: -1 })
    .limit(20)
    .lean();
  return {
    predictions,
    currentInnings: match.innings,
    currentOver: match.currentOver,
    nextOver: match.currentOver + 1,
    locked: true,
  };
}
