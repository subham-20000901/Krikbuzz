import { DEMO_SQUADS } from '../constants/cricket.js';

/**
 * Realistic T20 delivery outcome distribution. Probabilities sum to 1.
 * Kept in one table so the simulator's behaviour is easy to tune.
 */
const OUTCOMES = [
  { type: 'dot', probability: 0.30 },
  { type: 'run1', probability: 0.27 },
  { type: 'run2', probability: 0.12 },
  { type: 'run3', probability: 0.025 },
  { type: 'four', probability: 0.145 },
  { type: 'six', probability: 0.065 },
  { type: 'wicket', probability: 0.035 },
  { type: 'wide', probability: 0.035 },
  { type: 'noball', probability: 0.015 },
  { type: 'bye', probability: 0.01 },
  { type: 'legbye', probability: 0.01 },
];

function pickOutcome(rng) {
  const roll = rng();
  let cumulative = 0;
  for (const outcome of OUTCOMES) {
    cumulative += outcome.probability;
    if (roll < cumulative) return outcome.type;
  }
  return 'dot';
}

function nextFromSquad(squad, currentName, offset = 1) {
  const unique = [...new Set(squad)];
  if (unique.length === 0) return currentName;
  const currentIndex = unique.indexOf(currentName);
  return unique[(currentIndex + offset + unique.length) % unique.length];
}

/**
 * Build the next delivery input using the stored match state only.
 * `nextBowler` and `newBatsman` are precomputed so cricketService can apply
 * over completions and dismissals without reaching into squad metadata.
 */
export function generateDelivery(match, { rng = Math.random } = {}) {
  const state = match.scoreboard?.[match.scoreboard.length - 1];
  const battingTeam = state?.battingTeam || match.currentBattingTeam;
  const bowlingTeam = state?.bowlingTeam || match.currentBowlingTeam;
  const battingSquad = DEMO_SQUADS[battingTeam] || [state?.striker?.name, state?.nonStriker?.name];
  const bowlingSquad = DEMO_SQUADS[bowlingTeam] || [state?.bowler?.name];
  const currentBowler = state?.bowler?.name || match.currentBowler;

  const outcome = pickOutcome(rng);
  const delivery = {
    extraType: 'none',
    batsmanRuns: 0,
    extraRuns: 0,
    wicket: false,
    nextBowler: nextFromSquad(bowlingSquad, currentBowler, 1),
  };

  switch (outcome) {
    case 'run1':
      delivery.batsmanRuns = 1;
      break;
    case 'run2':
      delivery.batsmanRuns = 2;
      break;
    case 'run3':
      delivery.batsmanRuns = 3;
      break;
    case 'four':
      delivery.batsmanRuns = 4;
      break;
    case 'six':
      delivery.batsmanRuns = 6;
      break;
    case 'wicket': {
      delivery.wicket = true;
      const used = new Set([state?.striker?.name, state?.nonStriker?.name]);
      const available = (battingSquad || []).filter((name) => name && !used.has(name));
      const index = available.length > 0 ? (state?.wickets || 0) % available.length : -1;
      delivery.newBatsman = index >= 0 ? available[index] : 'New Batter';
      break;
    }
    case 'wide':
      delivery.extraType = 'wide';
      delivery.extraRuns = rng() < 0.85 ? 1 : 5; // occasional wide that runs to the boundary
      break;
    case 'noball':
      delivery.extraType = 'noball';
      delivery.batsmanRuns = rng() < 0.4 ? (rng() < 0.7 ? 4 : 2) : 0;
      delivery.extraRuns = 1;
      break;
    case 'bye':
    case 'legbye':
      delivery.extraType = outcome;
      delivery.extraRuns = rng() < 0.8 ? 1 : 2;
      break;
    default:
      break;
  }

  return delivery;
}
