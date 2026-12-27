import { env } from '../config/env.js';

const GEMINI_TIMEOUT_MS = 8000;
const RATE_LIMIT_COOLDOWN_MS = 60_000;

// After HTTP 429, pause Gemini calls for one minute instead of hammering a
// quota-limited API on every ball. The cooldown is tied to the active key.
let rateLimitedKey = null;
let rateLimitedUntil = 0;

export function isAIAvailable() {
  if (!env.ai.geminiApiKey) return false;
  if (rateLimitedKey === env.ai.geminiApiKey && Date.now() < rateLimitedUntil) {
    return false;
  }
  return true;
}

/**
 * Single Gemini completion interface used by commentary, moderation and Ask the
 * Match. Callers degrade to deterministic stored-data fallbacks on failure.
 */
export async function generateCompletion({
  system = '',
  prompt,
  maxTokens = 200,
  temperature = 0.2,
  json = false,
}) {
  if (!env.ai.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  if (!isAIAvailable()) {
    throw new Error('Gemini rate limit cooldown active');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.ai.geminiModel)}:generateContent?key=${encodeURIComponent(env.ai.geminiApiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: system ? { parts: [{ text: system }] } : undefined,
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature,
        ...(json ? { responseMimeType: 'application/json' } : {}),
      },
    }),
  });
  if (!response.ok) {
    if (response.status === 429) {
      rateLimitedKey = env.ai.geminiApiKey;
      rateLimitedUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS;
      console.warn(
        'Gemini rate limit exceeded (HTTP 429). Pausing Gemini calls for 60 seconds; using deterministic fallbacks.'
      );
    }
    throw new Error(`Gemini HTTP ${response.status}`);
  }
  const data = await response.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('') || '';
  return text.trim();
}
