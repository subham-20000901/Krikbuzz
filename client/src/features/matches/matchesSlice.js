import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { matchesApi } from '../../services/api';
import { getErrorMessage } from '../../utils/format';

const initialState = {
  list: [],
  listStatus: 'idle',
  listError: null,
  current: null,
  currentStatus: 'idle',
  currentError: null,
};

export const fetchMatches = createAsyncThunk('matches/list', async (_, { rejectWithValue }) => {
  try {
    const data = await matchesApi.list();
    return data.matches;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Unable to load matches'));
  }
});

export const fetchMatch = createAsyncThunk(
  'matches/get',
  async (matchId, { rejectWithValue }) => {
    try {
      const data = await matchesApi.get(matchId);
      return data.match;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Unable to load match'));
    }
  }
);

const matchesSlice = createSlice({
  name: 'matches',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMatches.pending, (state) => {
        state.listStatus = 'loading';
        state.listError = null;
      })
      .addCase(fetchMatches.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.list = action.payload;
      })
      .addCase(fetchMatches.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.listError = action.payload;
      })
      .addCase(fetchMatch.pending, (state) => {
        state.currentStatus = 'loading';
        state.currentError = null;
      })
      .addCase(fetchMatch.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchMatch.rejected, (state, action) => {
        state.currentStatus = 'failed';
        state.currentError = action.payload;
      });
  },
});

export default matchesSlice.reducer;
