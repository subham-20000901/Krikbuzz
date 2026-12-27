import { Ball } from '../models/Ball.js';
import { Match } from '../models/Match.js';
import { ApiError } from '../utils/ApiError.js';
import {
  DEFAULT_OVERS_LIMIT,
  DEMO_MATCH_ID,
  DEMO_SQUADS,
  DEMO_TEAMS,
} from '../constants/cricket.js';
import {
  applyDelivery,
  createInningsState,
  fallbackCommentary,
  formatOvers,
} from './cricketService.js';

const DEMO_FIXTURES = [
  {
    matchId: 'demo-fixture-ind-pak',
    title: 'India vs Pakistan',
    teams: [
      { name: 'India', shortName: 'IND' },
      { name: 'Pakistan', shortName: 'PAK' },
    ],
    daysFromNow: 1,
  },
  {
    matchId: 'demo-fixture-eng-sa',
    title: 'England vs South Africa',
    teams: [
      { name: 'England', shortName: 'ENG' },
      { name: 'South Africa', shortName: 'RSA' },
    ],
    daysFromNow: 3,
  },
  {
    matchId: 'demo-fixture-nz-sl',
    title: 'New Zealand vs Sri Lanka',
    teams: [
      { name: 'New Zealand', shortName: 'NZ' },
      { name: 'Sri Lanka', shortName: 'SL' },
    ],
    daysFromNow: 5,
  },
  {
    matchId: 'demo-fixture-ban-afg',
    title: 'Bangladesh vs Afghanistan',
    teams: [
      { name: 'Bangladesh', shortName: 'BAN' },
      { name: 'Afghanistan', shortName: 'AFG' },
    ],
    daysFromNow: 7,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildInitialInnings({ teams, innings = 1 }) {
  const battingTeam = teams[(innings - 1) % teams.length];
  const bowlingTeam = teams[innings % teams.length];
  const squad = DEMO_SQUADS[battingTeam.name] || [battingTeam.name, 'Batter'];
  const bowlingSquad = DEMO_SQUADS[bowlingTeam.name] || [bowlingTeam.name];
  return createInningsState({
    innings,
    battingTeam: battingTeam.name,
    bowlingTeam: bowlingTeam.name,
    strikerName: squad[0],
    nonStrikerName: squad[1],
    bowlerName: bowlingSquad[bowlingSquad.length - 1],
  });
}

export function denormalize(match, inningsState) {
  return {
    innings: inningsState.innings,
    currentOver: inningsState.currentOver,
    currentBattingTeam: inningsState.battingTeam,
    currentBowlingTeam: inningsState.bowlingTeam,
    currentBatsman: inningsState.striker.name,
    currentBowler: inningsState.bowler.name,
    runs: inningsState.runs,
    wickets: inningsState.wickets,
    runRate: inningsState.runRate,
    scoreboard: match.scoreboard,
  };
}

/** Idempotent demo match creation so GET /api/matches always has live data. */
export async function ensureDemoMatch() {
  const existing = await Match.findOne({ matchId: DEMO_MATCH_ID });
  if (existing) return existing;

  const firstInnings = buildInitialInnings({ teams: DEMO_TEAMS, innings: 1 });
  const match = new Match({
    matchId: DEMO_MATCH_ID,
    title: `${DEMO_TEAMS[0].name} vs ${DEMO_TEAMS[1].name}`,
    venue: 'Krikbuzz Live Arena',
    status: 'live',
    teams: DEMO_TEAMS,
    innings: 1,
    totalInnings: 2,
    oversLimit: DEFAULT_OVERS_LIMIT,
    scoreboard: [firstInnings],
    simulatorEnabled: true,
    ...denormalize({ scoreboard: [firstInnings] }, firstInnings),
  });

  try {
    await match.save();
    return match;
  } catch (error) {
    // Another process may have created the demo match simultaneously.
    if (error.code === 11000) return Match.findOne({ matchId: DEMO_MATCH_ID });
    throw error;
  }
}

export async function ensureDemoFixtures(now = new Date()) {
  await Promise.all(
    DEMO_FIXTURES.map(({ daysFromNow, ...fixture }) =>
      Match.updateOne(
        { matchId: fixture.matchId },
        {
          $set: {
            ...fixture,
            venue: 'Krikbuzz Demo Ground',
            series: 'Krikbuzz Demo League',
            status: 'upcoming',
            scheduledAt: new Date(now.getTime() + daysFromNow * DAY_MS),
            demoFixture: true,
            simulatorEnabled: false,
          },
        },
        { upsert: true }
      )
    )
  );
}

export async function listMatches() {
  return Match.find({}).sort({ status: 1, createdAt: -1 }).lean();
}

export async function getMatch(matchId) {
  const match = await Match.findOne({ matchId }).lean();
  if (!match) throw new ApiError(404, 'Match not found');
  return match;
}

// Matches the number of balls the client keeps in memory.
const RECENT_BALLS = 200;

/**
 * Sequence-based replay query: returns every delivery after `since` in ascending
 * sequence order. Used both by REST replay and Socket.IO reconnection.
 */
export async function getBallsSince(matchId, since = 0, limit = 1000) {
  await getMatch(matchId);
  // A new viewer (since = 0) only needs recent history, not the whole match.
  if (since <= 0) {
    const recent = await Ball.find({ matchId })
      .sort({ seq: -1 })
      .limit(Math.min(limit, RECENT_BALLS))
      .lean();
    return { balls: recent.reverse() };
  }
  const balls = await Ball.find({ matchId, seq: { $gt: since } })
    .sort({ seq: 1 })
    .limit(limit)
    .lean();
  return { balls };
}

/**
 * Persist one delivery and advance the scoreboard atomically.
 *
 * The `currentSequence` $inc on Match is the single source of sequence numbers:
 * it gives every ball a unique, monotonically increasing `seq` even if multiple
 * requests (simulator + admin simulate endpoint) race. The final match update is
 * guarded by `currentSequence: seq` so a stale calculation can never overwrite
 * a newer scoreboard.
 */
export async function recordDelivery(matchId, delivery = {}) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const match = await Match.findOneAndUpdate(
      { matchId },
      { $inc: { currentSequence: 1 } },
      { new: true }
    );
    if (!match) throw new ApiError(404, 'Match not found');

    const seq = match.currentSequence;
    const { ballData, matchUpdate, overCompleted, completedOver } = applyDelivery(match, delivery);
    const commentary = delivery.commentary || fallbackCommentary(ballData);

    try {
      const updatedMatch = await Match.findOneAndUpdate(
        { matchId, currentSequence: seq },
        matchUpdate,
        { new: true }
      );

      if (!updatedMatch) {
        // A newer delivery already claimed the sequence; retry with the next seq.
        continue;
      }

      const activeInnings = updatedMatch.scoreboard[updatedMatch.scoreboard.length - 1];
      const ball = await Ball.create({
        ...ballData,
        matchId,
        seq,
        commentary,
        teamRuns: activeInnings.runs,
        teamWickets: activeInnings.wickets,
        teamOvers: formatOvers(activeInnings.legalBalls),
        battingTeam: activeInnings.battingTeam,
      });

      return {
        ball: ball.toObject(),
        match: updatedMatch.toObject(),
        seq,
        overCompleted,
        completedOver,
      };
    } catch (error) {
      if (error.code === 11000) continue; // duplicate seq -> take next sequence
      throw error;
    }
  }

  throw new ApiError(503, 'Unable to record delivery, please retry');
}
