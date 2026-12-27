import { createSlice } from '@reduxjs/toolkit';

/**
 * UI-only state shared across the application (e.g. live socket health).
 * Server/match data lives in its own feature slices so that unrelated UI
 * updates never trigger scoreboard re-renders.
 */
const initialState = {
  socketConnected: false,
  // Server-configured dwell time per ball commentary (COMMENTARY_DISPLAY_MS).
  commentaryDisplayMs: 12000,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setSocketConnected(state, action) {
      state.socketConnected = action.payload;
    },
    setCommentaryDisplayMs(state, action) {
      const value = Number(action.payload);
      if (Number.isFinite(value) && value > 0) {
        state.commentaryDisplayMs = Math.floor(value);
      }
    },
  },
});

export const {
  setSocketConnected,
  setCommentaryDisplayMs,
} = appSlice.actions;
export default appSlice.reducer;
