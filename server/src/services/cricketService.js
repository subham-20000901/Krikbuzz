import {
  ILLEGAL_EXTRA_TYPES,
  LEGAL_BALLS_PER_OVER,
} from '../constants/cricket.js';

const round2 = (value) => Math.round(value * 100) / 100;

/** Run rate is runs per 6 legal deliveries; illegal balls never inflate it. */
export function calculateRunRate(runs, legalBalls) {
  return legalBalls > 0 ? round2(runs / (legalBalls / LEGAL_BALLS_PER_OVER)) : 0;
}

export function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / LEGAL_BALLS_PER_OVER)}.${legalBalls % LEGAL_BALLS_PER_OVER}`;
}

export const createBatter = (name) => ({
  name,
  runs: 0,
  balls: 0,
  fours: 0,
  sixes: 0,
  out: false,
});

export const createBowler = (name) => ({
  name,
  runsConceded: 0,
  legalBalls: 0,
  wickets: 0,
  maidens: 0,
});

/** Build a fresh innings scoreboard entry with opening batters and bowler. */
export function createInningsState({
  innings = 1,
  battingTeam,
  bowlingTeam,
  strikerName,
  nonStrikerName,
  bowlerName,
}) {
  return {
    innings,
    battingTeam,
    bowlingTeam,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: 0,
    runRate: 0,
    striker: createBatter(strikerName),
    nonStriker: createBatter(nonStrikerName),
    bowler: createBowler(bowlerName),
    currentOver: 0,
    ballsInOver: 0,
    overRuns: 0,
    recentDeliveries: [],
    completed: false,
  };
}

const plain = (value) =>
  value && typeof value.toObject === 'function' ? value.toObject() : structuredClone(value);

/**
 * Apply one delivery to the active innings and return both the new scoreboard
 * state and the persisted-ball fields.
 *
 * Cricket rules enforced here:
 *  - Wides and no-balls are illegal: runs are added, legalBalls/ballsInOver do not change.
 *  - Overs complete only after 6 legal balls, followed by strike rotation and a new over.
 *  - Run rate and overs are derived exclusively from legalBalls.
 *  - Odd runs rotate strike; a wicket replaces the striker with the incoming batter.
 */
export function applyDelivery(match, delivery = {}) {
  const scoreboard = plain(match.scoreboard || []);
  let state = scoreboard[scoreboard.length - 1];

  if (!state) {
    state = createInningsState({
      innings: match.innings || 1,
      battingTeam: match.currentBattingTeam,
      bowlingTeam: match.currentBowlingTeam,
      strikerName: match.currentBatsman,
      nonStrikerName: 'Batter',
      bowlerName: match.currentBowler,
    });
    scoreboard.push(state);
  } else {
    state = plain(state);
    scoreboard[scoreboard.length - 1] = state;
  }

  const facedBy = state.striker.name;
  const bowledBy = state.bowler.name;
  const extraType = delivery.extraType || 'none';
  const isLegal = !ILLEGAL_EXTRA_TYPES.includes(extraType);
  const wicket = Boolean(delivery.wicket);

  // Wides never credit the batter; no-balls and byes/leg-byes can carry bat runs.
  const batsmanRuns = extraType === 'wide' ? 0 : Math.max(0, Math.floor(Number(delivery.batsmanRuns) || 0));
  const minimumExtra = extraType === 'wide' || extraType === 'noball' ? 1 : 0;
  const extraRuns = Math.max(minimumExtra, Math.floor(Number(delivery.extraRuns) || 0));
  const totalRuns = batsmanRuns + extraRuns;

  const ballInOver = state.ballsInOver + 1;
  const label = buildDeliveryLabel({ extraType, batsmanRuns, extraRuns, wicket });

  const striker = plain(state.striker);
  const bowler = plain(state.bowler);

  state.runs += totalRuns;
  state.extras += extraRuns;
  state.overRuns += totalRuns;
  bowler.runsConceded += totalRuns;

  if (isLegal) {
    state.legalBalls += 1;
    state.ballsInOver += 1;
    bowler.legalBalls += 1;
    striker.balls += 1;
  }

  striker.runs += batsmanRuns;
  if (batsmanRuns === 4) striker.fours += 1;
  if (batsmanRuns === 6) striker.sixes += 1;

  const overCompleted = isLegal && state.ballsInOver === LEGAL_BALLS_PER_OVER;
  // Capture the completed over's runs before the end-of-over reset so over
  // predictions can be scored against the exact runs conceded in that over.
  const completedOver = overCompleted
    ? { innings: state.innings, over: state.currentOver, runs: state.overRuns }
    : null;
  const scoredRunsRotateStrike =
    batsmanRuns % 2 === 1 ||
    (extraType === 'bye' || extraType === 'legbye' ? extraRuns % 2 === 1 : false);

  if (wicket) {
    striker.out = true;
    state.wickets += 1;
    bowler.wickets += 1;
    // The incoming batter replaces the dismissed striker; non-striker stays put.
    // Strike rotation from runs does not apply on a wicket ball.
    state.striker = createBatter(delivery.newBatsman || 'New Batter');
  } else {
    state.striker = striker;
    // Runs rotate strike on every legal/illegal run-scoring delivery. On the
    // last ball of an over this swap is cancelled by the end-of-over rotation below.
    if (scoredRunsRotateStrike) {
      const temp = state.striker;
      state.striker = state.nonStriker;
      state.nonStriker = temp;
    }
  }

  state.bowler = bowler;

  if (overCompleted) {
    // End of over: rotate strike and start the next over with a fresh ball count.
    if (!wicket) {
      const temp = state.striker;
      state.striker = state.nonStriker;
      state.nonStriker = temp;
    }
    if (bowler.runsConceded === 0) bowler.maidens += 1;
    state.currentOver += 1;
    state.ballsInOver = 0;
    state.overRuns = 0;
    if (delivery.nextBowler) {
      state.bowler = createBowler(delivery.nextBowler);
    }
  }

  state.runRate = calculateRunRate(state.runs, state.legalBalls);
  state.recentDeliveries = [...(state.recentDeliveries || []), label].slice(-14);

  const ballData = {
    innings: state.innings,
    over: state.currentOver - (overCompleted ? 1 : 0),
    ball: ballInOver,
    batsman: facedBy,
    bowler: bowledBy,
    runs: totalRuns,
    batsmanRuns,
    extras: extraRuns,
    extraType,
    wicket,
    isLegal,
    label,
  };

  const matchUpdate = {
    innings: state.innings,
    scoreboard,
    currentOver: state.currentOver,
    currentBattingTeam: state.battingTeam,
    currentBowlingTeam: state.bowlingTeam,
    currentBatsman: state.striker.name,
    currentBowler: state.bowler.name,
    runs: state.runs,
    wickets: state.wickets,
    runRate: state.runRate,
  };

  return { ballData, matchUpdate, overCompleted, completedOver, inningsState: state };
}

function buildDeliveryLabel({ extraType, batsmanRuns, extraRuns, wicket }) {
  if (wicket) return 'W';
  if (extraType === 'wide') return extraRuns > 1 ? `Wd${extraRuns}` : 'Wd';
  if (extraType === 'noball') return batsmanRuns > 0 ? `Nb${batsmanRuns}` : 'Nb';
  if (extraType === 'bye') return `${extraRuns}b`;
  if (extraType === 'legbye') return `${extraRuns}lb`;
  return String(batsmanRuns);
}

/**
 * Deterministic commentary derived strictly from actual delivery fields.
 * Used immediately at ball creation and as the fallback when the AI provider
 * is unavailable; it never invents player names or match statistics.
 */
export function fallbackCommentary(ball) {
  if (ball.wicket) {
    return 'Big breakthrough! The batter has been dismissed.';
  }
  if (ball.extraType === 'wide') {
    return ball.extras > 1
      ? `Wide ball, ${ball.extras} extras conceded.`
      : 'That is called a wide — an extra run to the batting side.';
  }
  if (ball.extraType === 'noball') {
    return ball.batsmanRuns > 0
      ? `No-ball! The batter scores ${ball.batsmanRuns} run${ball.batsmanRuns === 1 ? '' : 's'} off the bat, plus the penalty extra.`
      : 'No-ball! The bowler oversteps and concedes an extra run.';
  }
  if (ball.batsmanRuns === 6) {
    return "That's a massive hit! The batter sends it over the boundary for six.";
  }
  if (ball.batsmanRuns === 4) {
    return 'Cracked away to the boundary! Four runs.';
  }
  if (ball.batsmanRuns === 3) {
    return 'Great running between the wickets brings three runs.';
  }
  if (ball.batsmanRuns === 2) {
    return 'A well-taken couple of runs into the gap.';
  }
  if (ball.batsmanRuns === 1) {
    return 'A quick single taken to keep the scoreboard moving.';
  }
  if (ball.extraType === 'bye' || ball.extraType === 'legbye') {
    return `${ball.extras} ${ball.extraType === 'bye' ? 'bye' : 'leg-bye'} extra${ball.extras === 1 ? '' : 's'} as the batters scamper through.`;
  }
  return 'Dot ball — tight bowling and a solid defensive reply.';
}
