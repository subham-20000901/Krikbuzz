import { configureStore } from '@reduxjs/toolkit';
import appReducer from '../features/app/appSlice';
import authReducer from '../features/auth/authSlice';
import matchesReducer from '../features/matches/matchesSlice';
import scoreboardReducer from '../features/scoreboard/scoreboardSlice';
import ballsReducer from '../features/balls/ballsSlice';
import predictionsReducer from '../features/predictions/predictionsSlice';
import leaderboardReducer from '../features/leaderboard/leaderboardSlice';
import chatReducer from '../features/chat/chatSlice';
import aiReducer from '../features/ai/aiSlice';

export const store = configureStore({
  reducer: {
    app: appReducer,
    auth: authReducer,
    matches: matchesReducer,
    scoreboard: scoreboardReducer,
    balls: ballsReducer,
    predictions: predictionsReducer,
    leaderboard: leaderboardReducer,
    chat: chatReducer,
    ai: aiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActionPaths: ['meta.arg', 'payload.socket'],
      },
    }),
});
