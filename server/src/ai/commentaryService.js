import { Ball } from '../models/Ball.js';
import { AICommentary } from '../models/AICommentary.js';
import { fallbackCommentary } from '../services/cricketService.js';
import { getIO, matchRoom } from '../sockets/index.js';
import { generateCompletion, isAIAvailable } from './provider.js';

// Keep a small bounded queue so AI enrichment runs one delivery at a time in
// exact seq order; older updates can never overtake newer ones.
const MAX_QUEUED_COMMENTARY = 5;
let commentaryQueue = Promise.resolve();
let queuedCount = 0;

const COMMENTARY_SYSTEM = `You are a live cricket commentator.
Write exactly ONE short line (maximum 25 words) describing the delivery.
Use ONLY the facts given in the JSON delivery data.
Never invent runs, wickets, player names, dismissal types, statistics, or events.
Do not mention any numbers that are not in the delivery data.
No hashtags, no markdown, no score recap.`;

/** Build a prompt strictly from persisted ball fields and current score context. */
export function buildCommentaryPrompt(ball, match) {
  const groundedFacts = {
    batsman: ball.batsman,
    bowler: ball.bowler,
    runs: ball.runs,
    batsmanRuns: ball.batsmanRuns,
    extras: ball.extras,
    extraType: ball.extraType,
    wicket: ball.wicket,
    isLegal: ball.isLegal,
    label: ball.label,
    innings: ball.innings,
    over: ball.over,
    ballInOver: ball.ball,
    teamScore: match ? `${match.runs}/${match.wickets}` : undefined,
  };
  return {
    system: COMMENTARY_SYSTEM,
    prompt: `Write one line of commentary for this delivery using only these facts:\n${JSON.stringify(groundedFacts)}`,
  };
}

/**
 * Async AI enrichment. Called fire-and-forget AFTER the ball is broadcast so
 * commentary generation can never delay the live scoreboard.
 */
export async function enrichBallCommentary(ball, matchSnapshot = null) {
  if (!isAIAvailable()) return null;
  try {
    const { system, prompt } = buildCommentaryPrompt(ball, matchSnapshot);
    const raw = await generateCompletion({
      system,
      prompt,
      maxTokens: 60,
      temperature: 0.5,
    });
    const commentary = raw.replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!commentary) return null;

    await Promise.all([
      AICommentary.findOneAndUpdate(
        { ballId: ball._id },
        { $set: { matchId: ball.matchId, ballSeq: ball.seq, commentary, source: 'ai' } },
        { upsert: true }
      ),
      Ball.updateOne({ _id: ball._id }, { $set: { commentary } }),
    ]);

    const io = getIO();
    if (io) {
      io.to(matchRoom(ball.matchId)).emit('commentary:update', {
        ballId: ball._id,
        seq: ball.seq,
        commentary,
        source: 'ai',
      });
    }
    return commentary;
  } catch {
    // Keep the deterministic fallback already stored on the ball.
    return null;
  }
}

/** Non-blocking scheduler invoked by the simulator for every delivery. */
export function scheduleCommentaryEnrichment(ball, matchSnapshot = null) {
  if (!isAIAvailable() || queuedCount >= MAX_QUEUED_COMMENTARY) return;
  queuedCount += 1;
  commentaryQueue = commentaryQueue
    .then(() => enrichBallCommentary(ball, matchSnapshot))
    .catch(() => {})
    .finally(() => {
      queuedCount -= 1;
    });
}

export { fallbackCommentary };
