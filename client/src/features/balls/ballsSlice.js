import { createSlice } from '@reduxjs/toolkit';

const MAX_FEED_SIZE = 200;

const initialState = {
  items: [],
  lastSeq: 0,
  status: 'idle',
  error: null,
};

/**
 * Ball feed is strictly ordered by `seq`. Ignoring any seq <= lastSeq makes
 * replay, live broadcast and REST catch-up idempotent (no duplicate deliveries).
 */
const ballsSlice = createSlice({
  name: 'balls',
  initialState,
  reducers: {
    receiveBall(state, action) {
      const ball = action.payload;
      if (!ball || ball.seq <= state.lastSeq) return;
      state.lastSeq = ball.seq;
      state.items.push(ball);
      if (state.items.length > MAX_FEED_SIZE) {
        state.items.splice(0, state.items.length - MAX_FEED_SIZE);
      }
      state.status = 'succeeded';
    },
    hydrateBalls(state, action) {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      const bySeq = new Map(state.items.map((ball) => [ball.seq, ball]));
      // Deduplicate by seq (not by lastSeq): a live ball may arrive before an
      // older REST replay resolves, so earlier missing balls must still merge.
      incoming.forEach((ball) => {
        if (!bySeq.has(ball.seq)) bySeq.set(ball.seq, ball);
      });
      const merged = [...bySeq.values()].sort((a, b) => a.seq - b.seq).slice(-MAX_FEED_SIZE);
      state.items = merged;
      state.lastSeq = merged.length
        ? Math.max(state.lastSeq, merged[merged.length - 1].seq)
        : state.lastSeq;
      state.status = 'succeeded';
    },
    updateCommentary(state, action) {
      const { ballId, seq, commentary } = action.payload || {};
      const target = state.items.find(
        (ball) => String(ball._id) === String(ballId) || ball.seq === seq
      );
      if (target) target.commentary = commentary;
    },
    resetBalls(state) {
      state.items = [];
      state.lastSeq = 0;
      state.status = 'idle';
      state.error = null;
    },
    setBallsError(state, action) {
      state.error = action.payload;
    },
  },
});

export const {
  receiveBall,
  hydrateBalls,
  updateCommentary,
  resetBalls,
  setBallsError,
} = ballsSlice.actions;
export default ballsSlice.reducer;
