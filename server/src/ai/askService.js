import { Ball } from '../models/Ball.js';
import { formatOvers } from '../services/cricketService.js';
import { getMatch } from '../services/matchService.js';
import { generateCompletion, isAIAvailable } from './provider.js';

const ASK_SYSTEM = `You are "Ask the Match", a cricket statistics assistant.
Answer using ONLY the stored match facts provided as JSON.
Rules:
- Never invent runs, wickets, player names, overs, run rates, or match events.
- Never use numbers that do not appear in the JSON facts.
- If the answer is not present in the JSON facts, reply exactly: "That information is unavailable in the stored match data."
- Keep answers to 1-2 short factual sentences.`;

const UNAVAILABLE = 'That information is unavailable in the stored match data.';
const NO_DATA = 'Match data is currently unavailable — no deliveries have been recorded yet.';

/** Collect relevant statistics from MongoDB before any LLM call (AI grounding). */
export async function getStoredMatchFacts(matchId) {
  const match = await getMatch(matchId);
  const state = match.scoreboard?.[match.scoreboard.length - 1] || null;
  const totalBalls = await Ball.countDocuments({ matchId });
  const lastBall = totalBalls > 0
    ? await Ball.findOne({ matchId }).sort({ seq: -1 }).lean()
    : null;

  const legalBalls = state?.legalBalls ?? 0;
  const maxLegalBalls = (match.oversLimit || 20) * 6;
  const remainingLegalBalls = Math.max(0, maxLegalBalls - legalBalls);
  const battersAtCrease = [state?.striker, state?.nonStriker].filter(Boolean);
  const topScorer = [...battersAtCrease].sort((a, b) => b.runs - a.runs)[0] || null;

  return {
    matchId: match.matchId,
    title: match.title,
    status: match.status,
    innings: match.innings,
    totalInnings: match.totalInnings,
    oversLimit: match.oversLimit,
    maxWickets: 10,
    runs: state?.runs ?? match.runs,
    wickets: state?.wickets ?? match.wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate: state?.runRate ?? match.runRate,
    extras: state?.extras ?? 0,
    battingTeam: state?.battingTeam ?? match.currentBattingTeam,
    bowlingTeam: state?.bowlingTeam ?? match.currentBowlingTeam,
    striker: state?.striker || null,
    nonStriker: state?.nonStriker || null,
    bowler: state?.bowler || null,
    topScorerAtCrease: topScorer,
    remainingLegalBalls,
    remainingOvers: formatOvers(remainingLegalBalls),
    totalBallsRecorded: totalBalls,
    lastDelivery: lastBall
      ? { label: lastBall.label, runs: lastBall.runs, wicket: lastBall.wicket, seq: lastBall.seq }
      : null,
    recentDeliveries: state?.recentDeliveries || [],
    inningsSummaries: (match.scoreboard || []).map((entry) => ({
      innings: entry.innings,
      battingTeam: entry.battingTeam,
      runs: entry.runs,
      wickets: entry.wickets,
      legalBalls: entry.legalBalls,
      overs: formatOvers(entry.legalBalls),
      runRate: entry.runRate,
    })),
    note: 'Only current batters at the crease have individual scorecards stored; dismissed batters are not tracked.',
  };
}

/** Deterministic answers generated strictly from stored facts (fallback / no AI key). */
export function answerFromFacts(question, facts) {
  const q = question.toLowerCase();

  if (/status|live|match over/.test(q)) {
    return `${facts.title} is currently ${facts.status}.`;
  }
  if (facts.totalBallsRecorded === 0) return NO_DATA;

  if (/top scorer|highest score|leading run|best batter|most runs/.test(q)) {
    const batter = facts.topScorerAtCrease;
    if (!batter) return UNAVAILABLE;
    return `${batter.name} is the top scorer among the current batters with ${batter.runs} run${batter.runs === 1 ? '' : 's'} from ${batter.balls} ball${batter.balls === 1 ? '' : 's'}. Individual scores of dismissed batters are not stored.`;
  }

  if (/current batsman|current batter|striker|how many runs has/.test(q)) {
    const striker = facts.striker;
    if (!striker) return UNAVAILABLE;
    return `${striker.name} is on strike with ${striker.runs} run${striker.runs === 1 ? '' : 's'} from ${striker.balls} ball${striker.balls === 1 ? '' : 's'}.`;
  }

  if (/wicket|dismiss|out/.test(q)) {
    return `${facts.wickets} wicket${facts.wickets === 1 ? '' : 's'} have fallen in innings ${facts.innings} (${facts.battingTeam}).`;
  }

  if (/run rate|rrr|required rate/.test(q)) {
    return `The current run rate is ${facts.runRate} runs per over.`;
  }

  if (/over.*(remaining|left)|remaining.*over|balls.*left/.test(q)) {
    return `${facts.remainingOvers} over${facts.remainingOvers === '1.0' ? '' : 's'} (${facts.remainingLegalBalls} legal balls) remain in the ${facts.oversLimit}-over innings.`;
  }

  if (/bowler|bowling/.test(q)) {
    const bowler = facts.bowler;
    if (!bowler) return UNAVAILABLE;
    return `${bowler.name} has conceded ${bowler.runsConceded} run${bowler.runsConceded === 1 ? '' : 's'} in ${formatOvers(bowler.legalBalls)} overs with ${bowler.wickets} wicket${bowler.wickets === 1 ? '' : 's'}.`;
  }

  if (/last ball|last delivery|recent ball|recent delivery/.test(q)) {
    if (!facts.lastDelivery) return UNAVAILABLE;
    return `The most recent delivery was ${facts.lastDelivery.label} (${facts.lastDelivery.runs} run${facts.lastDelivery.runs === 1 ? '' : 's'}${facts.lastDelivery.wicket ? ', wicket' : ''}).`;
  }

  if (/score|runs|overs/.test(q)) {
    return `${facts.battingTeam} are ${facts.runs}/${facts.wickets} after ${facts.overs} overs in innings ${facts.innings}.`;
  }

  return UNAVAILABLE;
}

/** Reject LLM answers containing numbers or full player names not present in stored facts. */
function isGrounded(answer, facts) {
  const serialized = JSON.stringify(facts);
  const allowedNumbers = new Set(serialized.match(/\d+(?:\.\d+)?/g) || []);
  const answerNumbers = answer.match(/\d+(?:\.\d+)?/g) || [];
  if (answerNumbers.some((num) => !allowedNumbers.has(num))) return false;

  const knownStrings = [
    facts.title,
    facts.battingTeam,
    facts.bowlingTeam,
    facts.striker?.name,
    facts.nonStriker?.name,
    facts.bowler?.name,
  ].filter(Boolean);
  const knownWords = new Set(knownStrings.join(' ').split(/\s+/));
  const capitalisedNames = answer.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b/g) || [];
  for (const name of capitalisedNames) {
    if (knownStrings.includes(name)) continue;
    if (name.split(' ').every((word) => knownWords.has(word))) continue;
    return false;
  }
  return true;
}

/**
 * Answer a fan's question using stored MongoDB data only. If no AI provider is
 * configured or its output fails the grounding check, a deterministic answer
 * built from the same stored facts is returned instead of inventing statistics.
 */
export async function askMatch(matchId, question) {
  const facts = await getStoredMatchFacts(matchId);
  const fallback = answerFromFacts(question, facts);

  if (!isAIAvailable()) {
    return { answer: fallback, source: 'fallback' };
  }

  try {
    const raw = await generateCompletion({
      system: ASK_SYSTEM,
      prompt: `Stored match facts:\n${JSON.stringify(facts)}\n\nFan question: ${question}`,
      maxTokens: 160,
      temperature: 0,
    });
    const answer = raw.replace(/\s+/g, ' ').trim();
    if (!answer || !isGrounded(answer, facts)) {
      return { answer: fallback, source: 'fallback' };
    }
    return { answer, source: 'ai' };
  } catch {
    return { answer: fallback, source: 'fallback' };
  }
}
