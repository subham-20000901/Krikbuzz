import { Schema, model } from 'mongoose';
import { PREDICTION_BUCKETS } from '../constants/cricket.js';

const predictionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    matchId: { type: String, required: true },
    innings: { type: Number, required: true, min: 1 },
    over: { type: Number, required: true, min: 0 },
    bucket: { type: String, enum: PREDICTION_BUCKETS, required: true },
    /** Points awarded after the over finishes; computed only on the server. */
    points: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'correct', 'adjacent', 'wrong'],
      default: 'pending',
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Enforces one prediction per user per innings and over at the database level.
predictionSchema.index(
  { userId: 1, matchId: 1, innings: 1, over: 1 },
  { unique: true }
);
predictionSchema.index({ matchId: 1, over: 1, status: 1 });

export const Prediction = model('Prediction', predictionSchema);
