import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  match: null,
  lastSeq: 0,
  status: 'idle',
};

const scoreboardSlice = createSlice({
  name: 'scoreboard',
  initialState,
  reducers: {
    setScoreboard(state, action) {
      const incoming = action.payload;
      if (!incoming) return;
      // A looping match resets currentSequence lower than the previous run;
      // accept the fresh snapshot in that case, otherwise ignore stale data.
      if (state.match && incoming.currentSequence < state.match.currentSequence) {
        state.lastSeq = 0;
      }
      state.match = incoming;
      state.lastSeq = Math.max(state.lastSeq, incoming.currentSequence || 0);
      state.status = 'succeeded';
    },
    applyBallSnapshot(state, action) {
      const incoming = action.payload;
      if (!incoming || incoming.currentSequence <= state.lastSeq) return;
      state.match = incoming;
      state.lastSeq = incoming.currentSequence;
      state.status = 'succeeded';
    },
  },
});

export const { setScoreboard, applyBallSnapshot } =
  scoreboardSlice.actions;
export default scoreboardSlice.reducer;
