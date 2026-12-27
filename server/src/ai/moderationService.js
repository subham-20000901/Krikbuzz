import { ApiError } from '../utils/ApiError.js';
import { generateCompletion, isAIAvailable } from './provider.js';

/**
 * Baseline abuse filter that always runs, even when no AI key is configured.
 * This guarantees clearly abusive content is never silently allowed just
 * because the AI provider is unavailable. AI moderation adds semantic coverage
 * on top of these deterministic rules.
 */
const BLOCKED_TERMS = [
  'fuck', 'fuk', 'fck', 'fuckoff', 'motherfucker',
  'shit', 'bitch', 'bastard', 'asshole', 'arsehole',
  'cunt', 'dick', 'dickhead', 'prick', 'piss off',
  'idiot', 'moron', 'stupid', 'loser', 'scumbag',
  'nigger', 'nigga', 'faggot', 'retard', 'kike', 'chink',
  'kill yourself', 'kys', 'go die',
  'terrorist', 'rape', 'rapist',
];

const OBSCURED_SEPARATORS = /[^a-z0-9]+/g;

function normalizeForMatching(text) {
  return text
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/[@$!*]/g, '')
    .replace(OBSCURED_SEPARATORS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Detects clearly abusive content including common obfuscation attempts. */
export function isClearlyAbusive(text) {
  const compact = normalizeForMatching(text);
  const tokens = compact.split(' ');
  const joinedNoSpaces = tokens.join('');

  for (const term of BLOCKED_TERMS) {
    const normalizedTerm = term.replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/\s/.test(normalizedTerm)) {
      if (compact.includes(normalizedTerm)) return true;
    } else if (
      tokens.some((token) => token === normalizedTerm || token.startsWith(normalizedTerm) || token.endsWith(normalizedTerm)) ||
      joinedNoSpaces.includes(normalizedTerm)
    ) {
      return true;
    }
  }
  return false;
}

const MODERATION_SYSTEM = `You are a chat moderator for a family-friendly live cricket platform.
Block abusive, hateful, harassing, threatening, sexually explicit, or heavily spammed messages.
Allow normal cricket discussion, banter about teams/players, and excitement.
Respond ONLY with JSON: {"allowed": true|false, "reason": "short reason if blocked"}.`;

/**
 * Returns { allowed, reason, source }. Falls back deterministically when the AI
 * provider is unavailable or returns an unparseable response.
 */
export async function moderateText(text) {
  if (isClearlyAbusive(text)) {
    return {
      allowed: false,
      reason: 'Message blocked by chat moderation: abusive or inappropriate language',
      source: 'fallback',
    };
  }

  if (!isAIAvailable()) {
    return { allowed: true, source: 'fallback' };
  }

  try {
    const raw = await generateCompletion({
      system: MODERATION_SYSTEM,
      prompt: `Moderate this fan chat message: ${JSON.stringify(text)}`,
      maxTokens: 120,
      temperature: 0,
      json: true,
    });
    const decision = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ''));
    if (decision.allowed === false) {
      return {
        allowed: false,
        reason: decision.reason || 'Message blocked by chat moderation',
        source: 'ai',
      };
    }
    return { allowed: true, source: 'ai' };
  } catch {
    // Baseline filter already ran above; non-abusive messages remain allowed.
    return { allowed: true, source: 'fallback' };
  }
}

export async function assertMessageAllowed(text) {
  const verdict = await moderateText(text);
  if (!verdict.allowed) {
    throw new ApiError(422, verdict.reason);
  }
  return verdict;
}
