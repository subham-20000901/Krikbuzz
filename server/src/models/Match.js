import { Schema, model } from 'mongoose';
import { MATCH_STATUS } from '../constants/cricket.js';

const teamSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true, maxlength: 5 },
  },
  { _id: false }
);

const batterSchema = new Schema(
  {
    name: { type: String, required: true },
    runs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
    out: { type: Boolean, default: false },
  },
  { _id: false }
);

const bowlerSchema = new Schema(
  {
    name: { type: String, required: true },
    runsConceded: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    maidens: { type: Number, default: 0 },
  },
  { _id: false }
);

const inningsScoreSchema = new Schema(
  {
    innings: { type: Number, required: true },
    battingTeam: { type: String, required: true },
    bowlingTeam: { type: String, required: true },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
    extras: { type: Number, default: 0 },
    runRate: { type: Number, default: 0 },
    striker: { type: batterSchema, default: null },
    nonStriker: { type: batterSchema, default: null },
    bowler: { type: bowlerSchema, default: null },
    /** Over index currently in progress. */
    currentOver: { type: Number, default: 0 },
    /** Legal balls bowled inside currentOver (0..5). */
    ballsInOver: { type: Number, default: 0 },
    /** Runs (including extras) conceded in currentOver, used for over predictions. */
    overRuns: { type: Number, default: 0 },
    recentDeliveries: { type: [String], default: [] },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const matchSchema = new Schema(
  {
    matchId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    venue: { type: String, default: 'Krikbuzz Arena' },
    series: { type: String, default: '' },
    scheduledAt: { type: Date, default: null },
    demoFixture: { type: Boolean, default: false },
    status: {
      type: String,
      enum: MATCH_STATUS,
      default: 'live',
      index: true,
    },
    teams: { type: [teamSchema], required: true },
    /** Current innings number (1 or 2). */
    innings: { type: Number, default: 1, min: 1 },
    totalInnings: { type: Number, default: 2 },
    oversLimit: { type: Number, default: 20 },
    /** Full per-innings scoreboard; the last element is the active innings. */
    scoreboard: { type: [inningsScoreSchema], default: [] },
    /** Over index currently in progress for the active innings. */
    currentOver: { type: Number, default: 0 },
    /** Last issued delivery sequence number; incremented atomically per ball. */
    currentSequence: { type: Number, default: 0, min: 0 },
    // Denormalized active-innings fields for quick listing and API consumers.
    currentBattingTeam: { type: String, default: '' },
    currentBowlingTeam: { type: String, default: '' },
    currentBatsman: { type: String, default: '' },
    currentBowler: { type: String, default: '' },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    runRate: { type: Number, default: 0 },
    /** Controls whether the automatic demo simulator is running. */
    simulatorEnabled: { type: Boolean, default: true },
    /** Lease fields prevent duplicate simulators across multiple server processes. */
    simulatorLeaseOwner: { type: String, default: null },
    simulatorLeaseExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Match = model('Match', matchSchema);
