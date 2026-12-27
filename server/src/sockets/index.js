import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { env } from '../config/env.js';
import { getBallsSince, getMatch } from '../services/matchService.js';

let io = null;
let redisClients = [];

export const matchRoom = (matchId) => `match:${matchId}`;

const normalizeSince = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
};

/**
 * Initialize the single Socket.IO hub mounted on the /ws path.
 * Rooms are keyed by matchId so broadcasts only reach fans watching that match.
 * When REDIS_URL is configured, the Redis adapter lets multiple Node instances
 * share rooms and broadcasts; otherwise the app works fully standalone.
 */
export async function initSocketServer(httpServer) {
  if (io) return io;

  io = new Server(httpServer, {
    path: '/ws',
    cors: {
      origin: env.clientOrigins,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingInterval: 10000,
    pingTimeout: 20000,
  });

  if (env.redisUrl) {
    try {
      const pubClient = createClient({ url: env.redisUrl });
      const subClient = pubClient.duplicate();
      await Promise.all([pubClient.connect(), subClient.connect()]);
      io.adapter(createAdapter(pubClient, subClient));
      redisClients = [pubClient, subClient];
    } catch (error) {
      console.warn('[ws] Redis unavailable, continuing with in-memory adapter:', error.message);
      redisClients = [];
    }
  }

  io.on('connection', handleConnection);
  return io;
}

/**
 * Sequence-based replay on connect/reconnect:
 *  1. Join the match room immediately (synchronously) so no live ball is missed.
 *  2. Query persisted balls with seq > since in ascending order (paged).
 *  3. Emit each ball as the same `ball` message used for live deliveries;
 *     clients deduplicate by seq.
 *  4. Send a fresh scoreboard snapshot (`sync:match`) so the client is exact
 *     even if a live delivery overlapped with the replay query.
 */
async function replayAndSubscribe(socket, matchId, since) {
  if (!matchId) {
    return { ok: false, error: 'matchId is required', replayed: 0, since: 0 };
  }

  // Join synchronously before any DB awaits so a delivery generated immediately
  // after the client's `connect` event can never miss this socket.
  if (socket.data.matchId && socket.data.matchId !== matchId) {
    socket.leave(matchRoom(socket.data.matchId));
  }
  socket.data.matchId = matchId;
  socket.join(matchRoom(matchId));

  let match;
  try {
    match = await getMatch(matchId);
  } catch {
    return { ok: false, error: 'Match not found', replayed: 0, since };
  }

  let cursor = since;
  let replayed = 0;
  for (;;) {
    const { balls } = await getBallsSince(matchId, cursor, 500);
    if (balls.length === 0) break;

    for (const ball of balls) {
      if (ball.seq <= cursor) continue; // defensive duplicate guard
      socket.emit('ball', {
        type: 'ball',
        seq: ball.seq,
        matchId,
        ball,
      });
      cursor = ball.seq;
      replayed += 1;
    }
    if (balls.length < 500) break;
  }

  socket.data.lastSeq = Math.max(socket.data.lastSeq || 0, cursor);

  // Fetch a fresh snapshot after replay to cover the replay/broadcast overlap.
  const latestMatch = await getMatch(matchId);
  socket.emit('sync:match', latestMatch);

  return {
    ok: true,
    matchId,
    since: cursor,
    replayed,
    currentSeq: latestMatch.currentSequence,
  };
}

function handleConnection(socket) {
  const requestedMatchId = String(socket.handshake.query.matchId || '').trim();
  const requestedSince = normalizeSince(socket.handshake.query.since);

  socket.data.matchId = requestedMatchId || null;
  socket.data.lastSeq = requestedSince;

  // Tell the client how long to display each ball's commentary (default 8000ms)
  // before any replayed or live balls arrive.
  socket.emit('sync:config', {
    commentaryDisplayMs: env.commentaryDisplayMs,
    simulatorIntervalMs: env.simulatorIntervalMs,
  });

  if (requestedMatchId) {
    replayAndSubscribe(socket, requestedMatchId, requestedSince).catch((error) => {
      console.error('[ws] initial replay failed:', error.message);
      socket.emit('sync:error', { message: 'Unable to sync match state' });
    });
  }

  // Reconnecting clients call subscribe with their last received sequence number.
  socket.on('subscribe', async (payload = {}, ack) => {
    const matchId = String(payload.matchId || socket.data.matchId || '').trim();
    const since = normalizeSince(payload.since ?? socket.data.lastSeq);
    try {
      const result = await replayAndSubscribe(socket, matchId, since);
      if (typeof ack === 'function') ack(result);
    } catch (error) {
      console.error('[ws] subscribe replay failed:', error.message);
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'Unable to sync match state', replayed: 0, since });
      }
    }
  });

  socket.on('disconnect', () => {
    if (socket.data.matchId) {
      socket.leave(matchRoom(socket.data.matchId));
    }
  });
}

export function getIO() {
  return io;
}

export async function closeSocketServer() {
  if (io) {
    await new Promise((resolve) => io.close(resolve));
    io = null;
  }
  await Promise.all(
    redisClients.map((client) => client.disconnect().catch(() => {}))
  );
  redisClients = [];
}
