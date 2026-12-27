import { Schema, model } from 'mongoose';
import { EXTRA_TYPES } from '../constants/cricket.js';

const ballSchema = new Schema(
  {
    matchId: { type: String, required: true },
    innings: { type: Number, required: true, min: 1 },
    /** Over index (0-based) in which the delivery was bowled. */
    over: { type: Number, required: true, min: 0 },
    /** Legal-ball slot within the over (1..6); extras keep the current slot. */
    ball: { type: Number, required: true, min: 1, max: 6 },
    /** Monotonically increasing per-match delivery sequence used for replay. */
    seq: { type: Number, required: true, min: 1 },
    batsman: { type: String, required: true, trim: true },
    bowler: { type: String, required: true, trim: true },
    /** Total team runs off this delivery (batsmanRuns + extraRuns). */
    runs: { type: Number, required: true, min: 0 },
    batsmanRuns: { type: Number, required: true, min: 0 },
    /** Extra runs conceded (0 for a clean delivery). */
    extras: { type: Number, required: true, min: 0, default: 0 },
    extraType: { type: String, enum: EXTRA_TYPES, default: 'none' },
    wicket: { type: Boolean, default: false },
    /** False for wides and no-balls; overs count legal balls only. */
    isLegal: { type: Boolean, required: true, index: true },
    /** Short scorecard label such as '4', 'W', 'Wd', 'Nb1'. */
    label: { type: String, required: true },
    /** Team score immediately after this delivery, so paced/replayed commentary stays in sync. */
    teamRuns: { type: Number, default: 0 },
    teamWickets: { type: Number, default: 0 },
    teamOvers: { type: String, default: '' },
    battingTeam: { type: String, default: '' },
    commentary: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Unique sequence per match guarantees no duplicate deliveries under replay or concurrency.
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
// Covers GET /api/matches/:id/balls?since=:seq with ascending ordered scans.
ballSchema.index({ matchId: 1, seq: -1 });
ballSchema.index({ matchId: 1, createdAt: -1 });

export const Ball = model('Ball', ballSchema);
