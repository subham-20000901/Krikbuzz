
import { memo, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  MessageCircle,
  Send,
  Radio,
  Users,
} from 'lucide-react';

import EmptyState from '../common/EmptyState';
import ErrorBanner from '../common/ErrorBanner';
import Spinner from '../common/Spinner';

import {
  clearChatError,
  sendChatMessage,
} from '../../features/chat/chatSlice';

import { formatTime } from '../../utils/format';

function FanChat({ matchId }) {
  const dispatch = useDispatch();

  const { messages, status, sending, error } = useSelector(
    (state) => state.chat
  );

  const { user, token } = useSelector((state) => state.auth);

  const [text, setText] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;

    if (list) {
      list.scrollTo({
        top: list.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages.length]);

  const handleSend = (event) => {
    event.preventDefault();

    const trimmed = text.trim();

    if (!trimmed || sending || !matchId || !token) return;

    dispatch(sendChatMessage({ matchId, text: trimmed }))
      .unwrap()
      .then(() => setText(''))
      .catch(() => {});
  };

  return (
    <section className="kb-card flex h-[480px] min-h-0 flex-col overflow-hidden sm:h-[520px]">

      {/* Header */}
      <div className="kb-panel-header">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pitch-500/10">
            <MessageCircle className="h-4 w-4 text-pitch-400" />
          </span>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">
              Fan chat
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Match discussion room
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-pitch-500/20 bg-pitch-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-pitch-300">
          <Radio className="h-3 w-3" />
          Live room
        </span>
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        role="log"
        aria-label="Fan chat messages"
        aria-live="polite"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-navy-950/20 px-3 py-4 sm:px-4"
      >
        {status === 'loading' || status === 'idle' ? (
          <Spinner label="Loading chat..." />
        ) : messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            description="Be the first fan to react to the action."
          />
        ) : (
          messages.map((message) => {
            const mine =
              user && String(message.userId) === String(user.id);

            return (
              <div
                key={message._id}
                className={`flex flex-col ${
                  mine ? 'items-end' : 'items-start'
                }`}
              >
                {/* User and timestamp */}
                <div
                  className={`mb-1.5 flex items-center gap-2 text-[10px] ${
                    mine ? 'flex-row-reverse' : ''
                  }`}
                >
                  <span
                    className={`font-semibold ${
                      mine ? 'text-pitch-300' : 'text-slate-300'
                    }`}
                  >
                    {mine ? 'You' : message.userName}
                  </span>

                  <span className="text-slate-500">
                    {formatTime(message.createdAt)}
                  </span>
                </div>

                {/* Message bubble */}
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[82%] ${
                    mine
                      ? 'rounded-tr-sm bg-pitch-500/15 text-pitch-50 ring-1 ring-pitch-500/20'
                      : 'rounded-tl-sm bg-navy-800/90 text-slate-200 ring-1 ring-white/5'
                  }`}
                >
                  <p className="break-words text-xs leading-relaxed">
                    {message.text}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Chat input */}
      <div className="border-t border-white/10 bg-navy-900/70 p-3 sm:p-4">

        <ErrorBanner
          message={error}
          onDismiss={() => dispatch(clearChatError())}
        />

        {!token ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-950/50 px-3 py-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="text-xs text-slate-400">
                Sign in to join the conversation.
              </span>
            </div>

            <Link
              to="/login"
              className="text-xs font-semibold text-pitch-400 transition hover:text-pitch-300"
            >
              Login →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSend}>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-navy-950/70 p-1.5 transition focus-within:border-pitch-500/40 focus-within:ring-2 focus-within:ring-pitch-500/10">
              <input
                type="text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={300}
                placeholder="Cheer for your team..."
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-white outline-none placeholder:text-slate-500"
                aria-label="Chat message"
              />

              <button
                type="submit"
                disabled={sending || !text.trim()}
                aria-label="Send message"
                className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-pitch-500 px-3 text-white transition hover:bg-pitch-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span className="hidden text-xs font-semibold sm:inline">
                  {sending ? 'Sending' : 'Send'}
                </span>
              </button>
            </div>

            <div className="mt-2 flex justify-between px-1 text-[10px] text-slate-500">
              <span>Keep it friendly. Enjoy the match!</span>
              <span>{text.length}/300</span>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

export default memo(FanChat);
