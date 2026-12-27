import { io } from 'socket.io-client';
import { store } from '../app/store';
import { setCommentaryDisplayMs, setSocketConnected } from '../features/app/appSlice';
import {
  hydrateBalls,
  receiveBall,
  resetBalls,
  setBallsError,
  updateCommentary,
} from '../features/balls/ballsSlice';
import { setScoreboard, applyBallSnapshot } from '../features/scoreboard/scoreboardSlice';
import { setLeaderboard } from '../features/leaderboard/leaderboardSlice';
import { fetchMyPredictions, setPredictionScored } from '../features/predictions/predictionsSlice';
import { receiveChatMessage } from '../features/chat/chatSlice';
import { matchesApi } from '../services/api';
import { WS_BASE_URL } from '../utils/format';

let socket = null;
let activeMatchId = null;
let catchUpPromise = null;

/**
 * REST catch-up when a live ball arrives with a sequence gap.
 * Fetches every missed ball from MongoDB in ascending order and reconciles the
 * scoreboard from an authoritative server snapshot.
 */
function runCatchUp(matchId, since) {
  if (catchUpPromise) return catchUpPromise;
  catchUpPromise = (async () => {
    try {
      const data = await matchesApi.ballsSince(matchId, since);
      store.dispatch(hydrateBalls(data.balls));
      const match = await matchesApi.get(matchId);
      store.dispatch(setScoreboard(match));
    } catch {
      store.dispatch(setBallsError('Unable to recover missed deliveries'));
    } finally {
      catchUpPromise = null;
    }
  })();
  return catchUpPromise;
}

/**
 * Dedicated Socket.IO client manager. Lives outside React components so
 * re-renders never create duplicate connections or listeners.
 *
 * Reconnection flow:
 *  - Socket.IO reconnects automatically with backoff.
 *  - On every `connect`, we emit `subscribe` with our latest received seq.
 *  - The server replays missed balls in order, and the `balls` slice ignores
 *    any seq <= lastSeq to guarantee no duplicate deliveries.
 */
export function connectMatchSocket(matchId) {
  if (socket && activeMatchId === matchId) return socket;
  disconnectMatchSocket();
  activeMatchId = matchId;

  const initialSeq = store.getState().balls.lastSeq || 0;
  socket = io(WS_BASE_URL, {
    path: '/ws',
    query: { matchId, since: initialSeq },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 3000,
  });

  socket.on('sync:config', (payload) => {
    store.dispatch(setCommentaryDisplayMs(payload?.commentaryDisplayMs));
  });

  socket.on('connect', () => {
    store.dispatch(setSocketConnected(true));
    const since = store.getState().balls.lastSeq || 0;
    socket?.emit('subscribe', { matchId, since });
  });

  socket.on('disconnect', () => {
    store.dispatch(setSocketConnected(false));
  });

  socket.on('connect_error', () => {
    store.dispatch(setSocketConnected(false));
  });

  socket.on('ball', async (payload) => {
    const currentSeq = store.getState().balls.lastSeq || 0;
    if (!payload || payload.seq <= currentSeq) return;

    if (payload.seq > currentSeq + 1) {
      await runCatchUp(matchId, currentSeq);
      if (payload.seq <= store.getState().balls.lastSeq) return;
    }

    store.dispatch(receiveBall(payload.ball));
    if (payload.scoreboard) {
      store.dispatch(applyBallSnapshot(payload.scoreboard));
    }
  });

  socket.on('sync:match', (match) => {
    if (!match) return;
    // A looped demo match starts a new sequence run; clear the old feed.
    if (match.currentSequence < (store.getState().balls.lastSeq || 0)) {
      store.dispatch(resetBalls());
    }
    store.dispatch(setScoreboard(match));
  });

  socket.on('match:update', (match) => {
    if (!match) return;
    store.dispatch(setScoreboard(match));
  });

  socket.on('commentary:update', (payload) => {
    store.dispatch(updateCommentary(payload));
  });

  socket.on('chat:message', (message) => {
    store.dispatch(receiveChatMessage(message));
  });

  socket.on('leaderboard:update', (payload) => {
    store.dispatch(setLeaderboard(payload?.leaderboard || []));
  });

  socket.on('prediction:scored', (payload) => {
    store.dispatch(setPredictionScored(payload));
    if (store.getState().auth.token) {
      store.dispatch(fetchMyPredictions(matchId));
    }
  });

  return socket;
}

export function disconnectMatchSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  activeMatchId = null;
  store.dispatch(setSocketConnected(false));
}
