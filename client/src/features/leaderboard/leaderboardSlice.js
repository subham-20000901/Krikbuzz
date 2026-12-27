import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { predictionsApi } from '../../services/api';
import { getErrorMessage } from '../../utils/format';

const initialState = {
  entries: [],
  status: 'idle',
  error: null,
};

export const fetchLeaderboard = createAsyncThunk(
  'leaderboard/fetch',
  async (matchId, { rejectWithValue }) => {
    try {
      const data = await predictionsApi.leaderboard(matchId);
      return data.leaderboard;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Unable to load leaderboard'));
    }
  }
);

const leaderboardSlice = createSlice({
  name: 'leaderboard',
  initialState,
  reducers: {
    setLeaderboard(state, action) {
      state.entries = action.payload || [];
      state.status = 'succeeded';
      state.error = null;
    },
    resetLeaderboard(state) {
      return { ...initialState };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaderboard.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchLeaderboard.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.entries = action.payload;
      })
      .addCase(fetchLeaderboard.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      });
  },
});

export const { setLeaderboard, resetLeaderboard } = leaderboardSlice.actions;
export default leaderboardSlice.reducer;
