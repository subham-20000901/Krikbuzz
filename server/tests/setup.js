// Test isolation: ignore AI credentials and simulator overrides from a
// developer's local .env so tests deterministically exercise the Gemini-only
// stored-data fallbacks, default cadence and stubbed requests.
// dotenv.config() never overwrites keys already present in process.env.
process.env.GEMINI_API_KEY = '';
process.env.GEMINI_MODEL = '';
process.env.SIMULATOR_INTERVAL_MS = '8000';
process.env.COMMENTARY_DISPLAY_MS = '8000';
