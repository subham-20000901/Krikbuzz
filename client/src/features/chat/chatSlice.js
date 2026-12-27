import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { chatApi } from '../../services/api';
import { getErrorMessage } from '../../utils/format';

const initialState = {
  messages: [],
  status: 'idle',
  sending: false,
  error: null,
};

export const fetchChat = createAsyncThunk('chat/fetch', async (matchId, { rejectWithValue }) => {
  try {
    const data = await chatApi.recent(matchId);
    return data.messages;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Unable to load chat'));
  }
});

export const sendChatMessage = createAsyncThunk(
  'chat/send',
  async ({ matchId, text }, { rejectWithValue }) => {
    try {
      const data = await chatApi.send(matchId, text);
      return data.message;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Unable to send message'));
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    receiveChatMessage(state, action) {
      const message = action.payload;
      if (!message?._id) return;
      if (state.messages.some((m) => m._id === message._id)) return;
      state.messages.push(message);
      if (state.messages.length > 150) state.messages.shift();
    },
    clearChatError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchChat.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchChat.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const seen = new Set(state.messages.map((m) => m._id));
        state.messages = [...action.payload, ...state.messages.filter((m) => !seen.has(m._id))];
      })
      .addCase(fetchChat.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(sendChatMessage.pending, (state) => {
        state.sending = true;
        state.error = null;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.sending = false;
        if (!state.messages.some((m) => m._id === action.payload._id)) {
          state.messages.push(action.payload);
        }
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.sending = false;
        state.error = action.payload;
      });
  },
});

export const { receiveChatMessage, clearChatError } = chatSlice.actions;
export default chatSlice.reducer;
