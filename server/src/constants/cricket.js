export const ROLES = Object.freeze(['fan', 'admin']);

export const MATCH_STATUS = Object.freeze(['upcoming', 'live', 'completed']);

export const PREDICTION_BUCKETS = Object.freeze(['0-5', '6-10', '11+']);
export const BUCKET_INDEX = Object.freeze({ '0-5': 0, '6-10': 1, '11+': 2 });

export const LEGAL_BALLS_PER_OVER = 6;
export const DEFAULT_OVERS_LIMIT = 20;

export const EXTRA_TYPES = Object.freeze(['none', 'wide', 'noball', 'bye', 'legbye']);

// Wides and no-balls are illegal deliveries: they add runs but do not consume a legal ball.
export const ILLEGAL_EXTRA_TYPES = Object.freeze(['wide', 'noball']);

export const DEMO_MATCH_ID = 'demo';

export const DEMO_TEAMS = Object.freeze([
  { name: 'India', shortName: 'IND' },
  { name: 'Australia', shortName: 'AUS' },
]);

// Realistic squad lists used only to populate player metadata for the simulator.
export const DEMO_SQUADS = Object.freeze({
  India: ['R. Sharma', 'S. Gill', 'V. Kohli', 'S. Yadav', 'H. Pandya', 'R. Jadeja'],
  Australia: ['D. Warner', 'T. Head', 'S. Smith', 'M. Marsh', 'G. Maxwell', 'P. Cummins'],
});
