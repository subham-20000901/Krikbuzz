import { ChatMessage } from '../models/ChatMessage.js';
import { ApiError } from '../utils/ApiError.js';
import { assertMessageAllowed } from '../ai/moderationService.js';
import { getIO, matchRoom } from '../sockets/index.js';
import { getMatch } from './matchService.js';

export const CHAT_RATE_LIMIT_MAX = 5;
export const CHAT_RATE_LIMIT_WINDOW_MS = 10_000;

/** Strip markup and control characters before storing or broadcasting chat text. */
export function sanitizeChatText(raw) {
  return String(raw || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function getRecentMessages(matchId, limit = 50) {
  await getMatch(matchId);
  return ChatMessage.find({ matchId }).sort({ createdAt: -1 }).limit(limit).lean().then((rows) => rows.reverse());
}

/**
 * Send a chat message:
 *  1. Sanitize user-generated content.
 *  2. AI + deterministic moderation (422 and no persistence when blocked).
 *  3. Durable per-user rate limit: 5 messages / 10 seconds (MongoDB backed so
 *     it works across multiple server instances).
 *  4. Persist to MongoDB, then broadcast only to that match's Socket.IO room.
 */
export async function sendMessage(userId, userName, matchId, rawText) {
  await getMatch(matchId);
  const text = sanitizeChatText(rawText);
  if (!text) throw new ApiError(400, 'Message text cannot be empty');
  if (text.length > 300) throw new ApiError(400, 'Message cannot exceed 300 characters');

  await assertMessageAllowed(text);

  const since = new Date(Date.now() - CHAT_RATE_LIMIT_WINDOW_MS);
  const recentCount = await ChatMessage.countDocuments({
    userId,
    createdAt: { $gte: since },
  });
  if (recentCount >= CHAT_RATE_LIMIT_MAX) {
    throw new ApiError(429, 'Message rate limit exceeded: max 5 messages per 10 seconds');
  }

  const message = await ChatMessage.create({
    userId,
    userName: String(userName).trim().slice(0, 60),
    matchId,
    text,
  });
  const payload = message.toObject();

  const io = getIO();
  if (io) io.to(matchRoom(matchId)).emit('chat:message', payload);

  return payload;
}
