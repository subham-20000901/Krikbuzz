import { env } from '../config/env.js';
import { Match } from '../models/Match.js';
import { getIO, matchRoom } from '../sockets/index.js';
import { ApiError } from '../utils/ApiError.js';
import { DEMO_MATCH_ID, LEGAL_BALLS_PER_OVER } from '../constants/cricket.js';
import {
  buildInitialInnings,
  denormalize,
  getMatch,
  recordDelivery,
} from './matchService.js';
import { generateDelivery } from '../simulators/deliveryGenerator.js';
import { scheduleCommentaryEnrichment } from '../ai/commentaryService.js';

// Keep the lease alive across at least one full interval plus a little slack.
const LEASE_TTL_MS = Math.max(8000, env.simulatorIntervalMs + 2000);
const MAX_WICKETS = 10;

// Serialize delivery generation inside one Node process so overlapping timer
// ticks and admin step requests cannot interleave their scoreboard reads.
let stepQueue = Promise.resolve();
function serialize(task) {
  const run = stepQueue.then(task, task);
  stepQueue = run.catch(() => {});
  return run;
}

/** Broadcast one ball to everyone in its match room using a single emit. */
export function broadcastBall(matchId, seq, ball, matchSnapshot) {
  const io = getIO();
  if (!io) return;
  io.to(matchRoom(matchId)).emit('ball', {
    type: 'ball',
    seq,
    matchId,
    ball,
    // Server-computed snapshot allows clients to reconcile exact scores after
    // reconnect instead of re-implementing cricket rules in the browser.
    scoreboard: matchSnapshot,
  });
}

export function broadcastMatchState(matchId, match) {
  const io = getIO();
  if (io) io.to(matchRoom(matchId)).emit('match:update', match);
}

/**
 * End an innings at 20 overs (120 legal balls) or 10 wickets, then start the
 * second innings or loop back to the first. Sequence numbers are never reset.
 */
export async function advanceInningsIfComplete(match) {
  const state = match.scoreboard?.[match.scoreboard.length - 1];
  if (!state) return false;

  const maxLegalBalls = match.oversLimit * LEGAL_BALLS_PER_OVER;
  const inningsComplete =
    state.legalBalls >= maxLegalBalls || state.wickets >= MAX_WICKETS;
  if (!inningsComplete) return false;

  const teams = match.teams;
  if (match.innings < match.totalInnings) {
    const nextInnings = match.innings + 1;
    const nextState = buildInitialInnings({ teams, innings: nextInnings });
    const updated = await Match.findOneAndUpdate(
      { matchId: match.matchId },
      {
        $set: {
          innings: nextInnings,
          scoreboard: [...match.scoreboard, nextState],
          status: 'live',
          ...denormalize({ scoreboard: [...match.scoreboard, nextState] }, nextState),
        },
      },
      { new: true }
    );
    broadcastMatchState(match.matchId, updated.toObject());
    return true;
  }

  // Loop the demo match endlessly while keeping currentSequence monotonic.
  const firstState = buildInitialInnings({ teams, innings: 1 });
  const updated = await Match.findOneAndUpdate(
    { matchId: match.matchId },
    {
      $set: {
        innings: 1,
        scoreboard: [firstState],
        status: 'live',
        ...denormalize({ scoreboard: [firstState] }, firstState),
      },
    },
    { new: true }
  );
  broadcastMatchState(match.matchId, updated.toObject());
  return true;
}

/** Generate, persist and broadcast exactly one delivery. */
export function generateNextBall(matchId, { force = false } = {}) {
  return serialize(async () => {
    const match = await Match.findOne({ matchId });
    if (!match) throw new ApiError(404, 'Match not found');
    if (!force && !match.simulatorEnabled) return null;

    await advanceInningsIfComplete(match);
    const activeMatch = await Match.findOne({ matchId });
    const delivery = generateDelivery(activeMatch);
    const result = await recordDelivery(matchId, delivery);
    broadcastBall(matchId, result.seq, result.ball, result.match);
    // Fire-and-forget: AI commentary enrichment never blocks live broadcasting.
    scheduleCommentaryEnrichment(result.ball, result.match);

    // Score next-over predictions as soon as the over legally completes.
    if (result.completedOver) {
      const { scoreCompletedOver } = await import('./predictionService.js');
      await scoreCompletedOver(matchId, result.completedOver);
    }
    return result;
  });
}

/**
 * Distributed simulator lease stored on the Match document. Only the instance
 * holding an unexpired lease generates a ball, preventing duplicate simulators
 * when multiple server processes share the same MongoDB database.
 */
export async function acquireSimulatorLease(instanceId, matchId = DEMO_MATCH_ID) {
  const now = new Date();
  const doc = await Match.findOneAndUpdate(
    {
      matchId,
      $or: [
        { simulatorLeaseOwner: null },
        { simulatorLeaseOwner: instanceId },
        { simulatorLeaseExpiresAt: { $lt: now } },
      ],
    },
    {
      $set: {
        simulatorLeaseOwner: instanceId,
        simulatorLeaseExpiresAt: new Date(Date.now() + LEASE_TTL_MS),
      },
    },
    { new: true }
  );
  return Boolean(doc && doc.simulatorLeaseOwner === instanceId);
}

export async function tickDemoMatch(instanceId) {
  const match = await Match.findOne({ matchId: DEMO_MATCH_ID });
  if (!match || !match.simulatorEnabled) return false;
  if (!(await acquireSimulatorLease(instanceId))) return false;
  await generateNextBall(DEMO_MATCH_ID);
  return true;
}

/** Admin control endpoint logic; all mutations are persisted in MongoDB. */
export async function controlSimulation(matchId, { action = 'step', count = 1 } = {}) {
  await getMatch(matchId);
  const safeCount = Math.min(Math.max(Number(count) || 1, 1), 12);

  switch (action) {
    case 'step': {
      const results = [];
      for (let i = 0; i < safeCount; i += 1) {
        results.push(await generateNextBall(matchId, { force: true }));
      }
      const latest = await getMatch(matchId);
      return { ok: true, action, generated: results.length, seq: latest.currentSequence, match: latest };
    }
    case 'start': {
      const match = await Match.findOneAndUpdate(
        { matchId },
        { $set: { simulatorEnabled: true } },
        { new: true }
      ).lean();
      return { ok: true, action, seq: match.currentSequence, match };
    }
    case 'stop': {
      const match = await Match.findOneAndUpdate(
        { matchId },
        { $set: { simulatorEnabled: false } },
        { new: true }
      ).lean();
      return { ok: true, action, seq: match.currentSequence, match };
    }
    case 'reset': {
      const existing = await Match.findOne({ matchId });
      const firstState = buildInitialInnings({ teams: existing.teams, innings: 1 });
      // currentSequence deliberately preserved so live clients never see a reset seq.
      const match = await Match.findOneAndUpdate(
        { matchId },
        {
          $set: {
            innings: 1,
            scoreboard: [firstState],
            status: 'live',
            ...denormalize({ scoreboard: [firstState] }, firstState),
          },
        },
        { new: true }
      ).lean();
      broadcastMatchState(matchId, match);
      return { ok: true, action, seq: match.currentSequence, match };
    }
    default:
      throw new ApiError(400, 'action must be one of step, start, stop, reset');
  }
}
