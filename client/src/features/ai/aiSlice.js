import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { aiApi } from '../../services/api';
import { getErrorMessage } from '../../utils/format';

const initialState = {
  messages: [],
  loading: false,
  error: null,
};

export const askMatchQuestion = createAsyncThunk(
  'ai/ask',
  async ({ matchId, question }, { rejectWithValue }) => {
    try {
      const data = await aiApi.ask(matchId, question);
      return { question, ...data };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Unable to get an answer'));
    }
  }
);

const aiSlice = createSlice({
  name: 'ai',
  initialState,
  reducers: {
    clearAiError(state) {
      state.error = null;
    },
    resetAi(state) {
      return { ...initialState };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(askMatchQuestion.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(askMatchQuestion.fulfilled, (state, action) => {
        state.loading = false;
        state.messages.push({
          id: `${Date.now()}-${state.messages.length}`,
          question: action.payload.question,
          answer: action.payload.answer,
          source: action.payload.source,
        });
        if (state.messages.length > 40) state.messages.shift();
      })
      .addCase(askMatchQuestion.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearAiError, resetAi } = aiSlice.actions;
export default aiSlice.reducer;
