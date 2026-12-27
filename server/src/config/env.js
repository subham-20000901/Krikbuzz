import dotenv from 'dotenv';

dotenv.config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

// Balls arrive slightly slower than the screen reveals them, so viewers have
// time to read and no queue builds up.
const DEFAULT_SIMULATOR_INTERVAL_MS = 15000;
const DEFAULT_COMMENTARY_DISPLAY_MS = 12000;

export const resolveSimulatorIntervalMs = (value) =>
  toNumber(value, DEFAULT_SIMULATOR_INTERVAL_MS);

export const resolveCommentaryDisplayMs = (value) =>
  toNumber(value, DEFAULT_COMMENTARY_DISPLAY_MS);

const nodeEnv = process.env.NODE_ENV || 'development';

// In development, localhost and 127.0.0.1 are distinct CORS origins even though
// they point to the same machine. Allow both so either local URL works.
const withDevLoopbacks = (origins) => {
  if (nodeEnv !== 'development') return origins;
  const expanded = origins.flatMap((origin) => {
    try {
      const url = new URL(origin);
      if (url.hostname === 'localhost') url.hostname = '127.0.0.1';
      else if (url.hostname === '127.0.0.1') url.hostname = 'localhost';
      else return [origin];
      return [origin, url.origin];
    } catch {
      return [origin];
    }
  });
  return [...new Set(expanded)];
};

// Never run production without a real JWT secret.
if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required in production');
}

export const env = {
  nodeEnv,
  port: toNumber(process.env.PORT, 5000),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/krikbuzz',
  jwtSecret:
    process.env.JWT_SECRET || 'krikbuzz-development-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Local development admin bootstrap credentials; override in real deployments.
  adminEmail: process.env.ADMIN_EMAIL || 'admin@krikbuzz.local',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientOrigins: withDevLoopbacks(
    (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  ),
  // Configurable delivery cadence; defaults to 15 seconds, a little longer than the display dwell.
  simulatorIntervalMs: resolveSimulatorIntervalMs(process.env.SIMULATOR_INTERVAL_MS),
  // Minimum time each ball's commentary stays on screen on clients (sent via sync:config).
  commentaryDisplayMs: resolveCommentaryDisplayMs(process.env.COMMENTARY_DISPLAY_MS),
  ai: {
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  },
  redisUrl: process.env.REDIS_URL || '',
};
