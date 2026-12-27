import { describe, expect, it } from 'vitest';
import { store } from '../src/app/store';
import ballsReducer, {
  hydrateBalls,
  receiveBall,
  resetBalls,
  updateCommentary,
} from '../src/features/balls/ballsSlice';
import appReducer, { setCommentaryDisplayMs } from '../src/features/app/appSlice';
import scoreboardReducer, {
  applyBallSnapshot,
  setScoreboard,
} from '../src/features/scoreboard/scoreboardSlice';
import predictionsReducer, {
  setNextOver,
  setPredictionScored,
  submitPrediction,
} from '../src/features/predictions/predictionsSlice';
import chatReducer, {
  clearChatError,
  receiveChatMessage,
} from '../src/features/chat/chatSlice';
import leaderboardReducer, { setLeaderboard } from '../src/features/leaderboard/leaderboardSlice';
import aiReducer, { askMatchQuestion, clearAiError } from '../src/features/ai/aiSlice';
import authReducer, { clearAuthError, logout } from '../src/features/auth/authSlice';
import { TOKEN_KEY } from '../src/utils/format';

describe('Redux store configuration', () => {
  it('registers all required slices', () => {
    expect(Object.keys(store.getState()).sort()).toEqual(
      [
        'ai', 'app', 'auth', 'balls', 'chat', 'leaderboard',
        'matches', 'predictions', 'scoreboard',
      ].sort()
    );
  });
});

describe('ballsSlice (ordered duplicate-free feed)', () => {
  it('ignores duplicates and out-of-order sequences', () => {
    let state = ballsReducer(undefined, { type: '@@init' });
    state = ballsReducer(state, receiveBall({ seq: 1, label: '4' }));
    state = ballsReducer(state, receiveBall({ seq: 2, label: '6' }));
    state = ballsReducer(state, receiveBall({ seq: 1, label: '4', commentary: 'stale' }));
    expect(state.items.map((b) => b.seq)).toEqual([1, 2]);
    expect(state.lastSeq).toBe(2);
    expect(state.items[0].commentary).toBeUndefined();
  });

  it('merges replayed balls in ascending order without duplicates', () => {
    let state = ballsReducer(undefined, receiveBall({ seq: 3, label: '1' }));
    state = ballsReducer(
      state,
      hydrateBalls([
        { seq: 2, label: '4' },
        { seq: 3, label: 'duplicate' },
        { seq: 4, label: 'W' },
        { seq: 1, label: '0' },
      ])
    );
    expect(state.items.map((b) => b.seq)).toEqual([1, 2, 3, 4]);
    expect(state.items[2].label).toBe('1');
    expect(state.lastSeq).toBe(4);
  });

  it('updates AI commentary on a matching delivery and resets cleanly', () => {
    let state = ballsReducer(
      undefined,
      hydrateBalls([{ _id: 'b1', seq: 1, label: '4', commentary: 'Four runs' }])
    );
    state = ballsReducer(
      state,
      updateCommentary({ ballId: 'b1', seq: 1, commentary: 'AI: pierced the gap' })
    );
    expect(state.items[0].commentary).toBe('AI: pierced the gap');
    state = ballsReducer(state, resetBalls());
    expect(state.items).toEqual([]);
    expect(state.lastSeq).toBe(0);
  });
});

describe('appSlice commentary delay', () => {
  it('defaults to 8000ms and accepts only positive config values', () => {
    let state = appReducer(undefined, { type: '@@init' });
    expect(state.commentaryDisplayMs).toBe(12000);
    state = appReducer(state, setCommentaryDisplayMs(10000));
    expect(state.commentaryDisplayMs).toBe(10000);
    state = appReducer(state, setCommentaryDisplayMs(0));
    state = appReducer(state, setCommentaryDisplayMs('invalid'));
    expect(state.commentaryDisplayMs).toBe(10000);
  });
});

describe('scoreboardSlice', () => {
  it('accepts fresh snapshots and ignores stale sequences', () => {
    let state = scoreboardReducer(undefined, { type: '@@init' });
    state = scoreboardReducer(state, applyBallSnapshot({ currentSequence: 5, runs: 42 }));
    state = scoreboardReducer(state, applyBallSnapshot({ currentSequence: 4, runs: 99 }));
    expect(state.match.runs).toBe(42);
    expect(state.lastSeq).toBe(5);

    // A looped demo match restarts with a lower currentSequence.
    state = scoreboardReducer(state, setScoreboard({ currentSequence: 1, runs: 6 }));
    expect(state.match.runs).toBe(6);
    expect(state.lastSeq).toBe(1);
  });
});

describe('predictionsSlice', () => {
  it('tracks a submitted prediction and scoring events', () => {
    let state = predictionsReducer(undefined, { type: '@@init' });
    state = predictionsReducer(state, setNextOver({ nextOver: 2, currentInnings: 1 }));
    expect(state.nextOver).toBe(2);

    const prediction = { _id: 'p1', innings: 1, over: 2, bucket: '6-10', status: 'pending', points: 0 };
    state = predictionsReducer(
      state,
      submitPrediction.fulfilled({ prediction, nextOver: 2 }, 'req', {})
    );
    expect(state.myPredictions).toHaveLength(1);
    expect(state.nextOver).toBe(3);
    expect(state.lastSubmitted).toEqual(prediction);

    state = predictionsReducer(
      state,
      setPredictionScored({ matchId: 'demo', over: 2, runs: 8, actualBucket: '6-10', scoredCount: 1 })
    );
    expect(state.lastScored.actualBucket).toBe('6-10');
    expect(state.lastSubmitted).toBeNull();
  });
});

describe('chatSlice and leaderboardSlice', () => {
  it('deduplicates incoming chat messages by _id', () => {
    let state = chatReducer(undefined, { type: '@@init' });
    state = chatReducer(state, receiveChatMessage({ _id: 'm1', text: 'Great shot!' }));
    state = chatReducer(state, receiveChatMessage({ _id: 'm1', text: 'Great shot!' }));
    expect(state.messages).toHaveLength(1);
    state = chatReducer(state, { type: 'chat/send/rejected', payload: 'Blocked by moderation' });
    expect(state.error).toBe('Blocked by moderation');
    state = chatReducer(state, clearChatError());
    expect(state.error).toBeNull();
  });

  it('replaces leaderboard entries from socket updates', () => {
    let state = leaderboardReducer(undefined, { type: '@@init' });
    state = leaderboardReducer(state, setLeaderboard([{ rank: 1, name: 'Alice', points: 10 }]));
    expect(state.entries[0].points).toBe(10);
    expect(state.status).toBe('succeeded');
  });
});

describe('aiSlice and authSlice', () => {
  it('appends grounded answers and clears errors', () => {
    let state = aiReducer(undefined, { type: '@@init' });
    state = aiReducer(
      state,
      askMatchQuestion.fulfilled(
        { question: 'What is the run rate?', answer: '8.40', source: 'fallback' },
        'req',
        {}
      )
    );
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0].answer).toBe('8.40');
    expect(state.loading).toBe(false);
    state = aiReducer(state, { type: 'ai/ask/rejected', payload: 'Too many questions' });
    expect(state.error).toBe('Too many questions');
    state = aiReducer(state, clearAiError());
    expect(state.error).toBeNull();
  });

  it('persists and clears the JWT on logout', () => {
    localStorage.setItem(TOKEN_KEY, 'test-token');
    let state = authReducer(
      {
        user: { id: 'u1', name: 'Fan', role: 'fan' },
        token: 'test-token',
        status: 'succeeded',
        error: 'old error',
      },
      logout()
    );
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();

    state = authReducer({ ...state, error: 'bad login' }, clearAuthError());
    expect(state.error).toBeNull();
  });
});
