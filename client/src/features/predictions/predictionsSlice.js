import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { predictionsApi } from '../../services/api';
import { getErrorMessage } from '../../utils/format';

const initialState = {
  myPredictions: [],
  nextOver: 1,
  currentInnings: 1,
  submitting: false,
  error: null,
  lastSubmitted: null,
  lastScored: null,
  status: 'idle',
};

export const fetchMyPredictions = createAsyncThunk(
  'predictions/mine',
  async (matchId, { rejectWithValue }) => {
    try {
      return await predictionsApi.mine(matchId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Unable to load predictions'));
    }
  }
);

export const submitPrediction = createAsyncThunk(
  'predictions/submit',
  async ({ matchId, innings, over, bucket }, { rejectWithValue }) => {
    try {
      return await predictionsApi.submit(matchId, { innings, over, bucket });
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Unable to submit prediction'));
    }
  }
);

const predictionsSlice = createSlice({
  name: 'predictions',
  initialState,
  reducers: {
    setPredictionScored(state, action) {
      state.lastScored = action.payload;
      state.lastSubmitted = null;
    },
    setNextOver(state, action) {
      state.nextOver = action.payload.nextOver;
      state.currentInnings = action.payload.currentInnings;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyPredictions.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.myPredictions = action.payload.predictions;
        state.nextOver = action.payload.nextOver;
        state.currentInnings = action.payload.currentInnings;
      })
      .addCase(fetchMyPredictions.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(submitPrediction.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(submitPrediction.fulfilled, (state, action) => {
        state.submitting = false;
        state.myPredictions.unshift(action.payload.prediction);
        state.nextOver = action.payload.nextOver + 1;
        state.lastSubmitted = action.payload.prediction;
      })
      .addCase(submitPrediction.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      });
  },
});

export const {
  setPredictionScored,
  setNextOver,
} = predictionsSlice.actions;
export default predictionsSlice.reducer;
