
import { memo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bot,
  Send,
  Sparkles,
  User,
  MessageSquare,
  Database,
} from 'lucide-react';

import EmptyState from '../common/EmptyState';
import ErrorBanner from '../common/ErrorBanner';
import Spinner from '../common/Spinner';

import {
  askMatchQuestion,
  clearAiError,
} from '../../features/ai/aiSlice';

const SUGGESTIONS = [
  'Who is the top scorer?',
  'How many runs has the current batsman scored?',
  'How many wickets have fallen?',
  'What is the current run rate?',
  'How many overs are remaining?',
];

function AskTheMatch({ matchId }) {
  const dispatch = useDispatch();

  const { messages, loading, error } = useSelector(
    (state) => state.ai
  );

  const [question, setQuestion] = useState('');

  const ask = (text) => {
    const trimmed = text.trim();

    if (!trimmed || loading || !matchId) return;

    dispatch(
      askMatchQuestion({
        matchId,
        question: trimmed,
      })
    )
      .unwrap()
      .then(() => setQuestion(''))
      .catch(() => {});
  };

  return (
    <section className="kb-card flex h-[480px] min-h-0 flex-col overflow-hidden sm:h-[520px]">

      {/* Header */}
      <div className="kb-panel-header">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pitch-500/10">
            <Bot className="h-5 w-5 text-pitch-400" />
          </span>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">
              Ask the Match
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Your AI cricket assistant
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-pitch-500/20 bg-pitch-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-pitch-300">
          <Sparkles className="h-3 w-3" />
          Grounded AI
        </span>
      </div>

      {/* Conversation */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-navy-950/20 px-3 py-4 sm:px-4">

        {messages.length === 0 ? (
          <div className="space-y-5">

            {/* Welcome */}
            <div className="py-3 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-pitch-500/20 bg-pitch-500/10">
                <Bot className="h-7 w-7 text-pitch-400" />
              </span>

              <h4 className="mt-3 text-sm font-semibold text-white">
                What would you like to know?
              </h4>

              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Ask anything about this match. I'll find the answer using
                available scoreboard data.
              </p>

              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1.5 text-[10px] text-slate-400">
                <Database className="h-3 w-3 text-pitch-400" />
                Answers based on stored match data
              </div>
            </div>

            {/* Suggestions */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5 text-pitch-400" />

                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">
                  Suggested questions
                </p>
              </div>

              <div className="space-y-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => ask(suggestion)}
                    disabled={loading}
                    className="group flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-950/50 px-3 py-3 text-left transition-all duration-200 hover:border-pitch-500/30 hover:bg-pitch-500/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="text-xs leading-relaxed text-slate-300 transition group-hover:text-pitch-200">
                      {suggestion}
                    </span>

                    <Send className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-pitch-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (

          /* Messages */
          messages.map((item) => (
            <div key={item.id} className="space-y-3">

              {/* User message */}
              <div className="flex items-start justify-end gap-2">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-pitch-500/15 px-3.5 py-2.5 ring-1 ring-pitch-500/20">
                  <p className="break-words text-xs leading-relaxed text-pitch-50">
                    {item.question}
                  </p>
                </div>

                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                </span>
              </div>

              {/* AI response */}
              <div className="flex items-start gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pitch-500/10">
                  <Bot className="h-3.5 w-3.5 text-pitch-400" />
                </span>

                <div className="min-w-0 max-w-[88%] rounded-2xl rounded-tl-sm bg-navy-800/90 px-3.5 py-3 ring-1 ring-white/5">
                  <p className="break-words text-xs leading-relaxed text-slate-200">
                    {item.answer}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 border-t border-white/5 pt-2">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        item.source === 'ai'
                          ? 'bg-pitch-400'
                          : 'bg-slate-400'
                      }`}
                    />

                    <span className="text-[10px] text-slate-400">
                      {item.source === 'ai'
                        ? 'AI · Grounded in stored data'
                        : 'From stored match data'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-start gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pitch-500/10">
              <Bot className="h-3.5 w-3.5 text-pitch-400" />
            </span>

            <div className="min-w-0 rounded-2xl rounded-tl-sm bg-navy-800/90 px-3 py-2 ring-1 ring-white/5">
              <Spinner
                label="Checking match data..."
                className="!py-2"
              />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-white/10 bg-navy-900/70 p-3 sm:p-4">

        <ErrorBanner
          message={error}
          onDismiss={() => dispatch(clearAiError())}
        />

        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
        >
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-navy-950/70 p-1.5 transition focus-within:border-pitch-500/40 focus-within:ring-2 focus-within:ring-pitch-500/10">

            <input
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={300}
              placeholder="Ask about score, batters, run rate..."
              className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-white outline-none placeholder:text-slate-500"
              aria-label="Ask the Match question"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              aria-label="Ask question"
              className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-pitch-500 px-3 text-white transition hover:bg-pitch-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />

              <span className="hidden text-xs font-semibold sm:inline">
                Ask
              </span>
            </button>
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-500">
            Answers are based on available match data.
          </p>
        </form>
      </div>
    </section>
  );
}

export default memo(AskTheMatch);
