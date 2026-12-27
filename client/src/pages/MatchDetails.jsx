
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  MessageCircle,
  Radio,
  Sparkles,
  Trophy,
} from 'lucide-react';

import AskTheMatch from '../components/ai/AskTheMatch';
import BallFeed from '../components/commentary/BallFeed';
import FanChat from '../components/chat/FanChat';
import ErrorBanner from '../components/common/ErrorBanner';
import Spinner from '../components/common/Spinner';
import StatusBadge from '../components/common/StatusBadge';
import LeaderboardTable from '../components/leaderboard/LeaderboardTable';
import PredictionPanel from '../components/predictions/PredictionPanel';
import MatchStatsCard from '../components/scoreboard/MatchStatsCard';
import ScoreboardCard from '../components/scoreboard/ScoreboardCard';

import useMatchSocket from '../hooks/useMatchSocket';

import { fetchChat } from '../features/chat/chatSlice';
import { fetchLeaderboard } from '../features/leaderboard/leaderboardSlice';
import { fetchMatch } from '../features/matches/matchesSlice';
import { fetchMyPredictions } from '../features/predictions/predictionsSlice';
import { resetAi } from '../features/ai/aiSlice';

import { getMatchPresentation } from '../utils/matchPresentation';

const TABS = [
  { id: 'predictions', label: 'Predict', icon: Sparkles },
  { id: 'chat', label: 'Fan chat', icon: MessageCircle },
  { id: 'ask', label: 'Ask AI', icon: Bot },
  { id: 'leaderboard', label: 'Ranks', icon: Trophy },
];

const VIEWS = [
  { id: 'live', label: 'Commentary' },
  { id: 'stats', label: 'Scorecard' },
  { id: 'play', label: 'Play and chat' },
];

export default function MatchDetails() {
  const { matchId } = useParams();
  const dispatch = useDispatch();

  const token = useSelector((state) => state.auth.token);
  const userId = useSelector((state) => state.auth.user?.id);
  const match = useSelector((state) => state.matches.current);
  const currentStatus = useSelector((state) => state.matches.currentStatus);
  const currentError = useSelector((state) => state.matches.currentError);
  const liveMatch = useSelector((state) => state.scoreboard.match);
  const connected = useSelector((state) => state.app.socketConnected);

  const [view, setView] = useState('live');
  const [tab, setTab] = useState('predictions');
  const [opened, setOpened] = useState(['predictions']);

  useMatchSocket(matchId);

  useEffect(() => {
    if (!matchId) return;

    dispatch(fetchMatch(matchId));
    dispatch(fetchChat(matchId));
    dispatch(fetchLeaderboard(matchId));
    dispatch(resetAi());

    if (token) {
      dispatch(fetchMyPredictions(matchId));
    }
  }, [dispatch, matchId, token, userId]);

  const displayMatch =
    liveMatch?.matchId === matchId
      ? liveMatch
      : match?.matchId === matchId
        ? match
        : null;

  const title =
    getMatchPresentation(displayMatch)?.title || 'Match centre';

  const openTab = (id) => {
    setTab(id);

    setOpened((list) =>
      list.includes(id) ? list : [...list, id]
    );
  };

  const showOn = (id) =>
    view === id ? 'block' : 'hidden lg:block';

  const panels = {
    predictions: <PredictionPanel matchId={matchId} />,
    chat: <FanChat matchId={matchId} />,
    ask: <AskTheMatch matchId={matchId} />,
    leaderboard: (
      <div className="kb-card overflow-hidden">
        <h3 className="kb-panel-header text-sm font-bold text-white">
          Fan leaderboard
        </h3>
        <LeaderboardTable />
      </div>
    ),
  };

  return (
    <main className="w-full min-w-0 px-3 py-4 sm:px-5 sm:py-5 lg:px-7 xl:px-8 2xl:px-10">

      {/* Full-width match page container */}
      <div className="w-full min-w-0 space-y-5">

        {/* Page header */}
        <div className="flex flex-wrap items-center justify-between gap-3">

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 transition-colors hover:text-lime-300"
          >
            <ArrowLeft className="h-4 w-4" />
            All matches
          </Link>

          <StatusBadge
            connected={connected}
            label={connected ? 'Live updates on' : 'Reconnecting'}
          />

        </div>

        <h1 className="font-display text-xl font-extrabold text-white sm:text-2xl">
          {title}
        </h1>

        <ErrorBanner message={currentError} />

        {!displayMatch &&
        (currentStatus === 'loading' || currentStatus === 'idle') ? (

          <div className="kb-card p-8">
            <Spinner label="Loading match..." />
          </div>

        ) : !displayMatch ? (

          <div className="kb-card px-6 py-16 text-center">
            <Radio className="mx-auto mb-4 h-9 w-9 text-slate-400" />

            <h2 className="font-display text-xl font-bold text-white">
              Match not found
            </h2>

            <Link to="/" className="kb-btn-primary mt-5">
              Back to matches
            </Link>
          </div>

        ) : (

          /* Main responsive layout */
          <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_460px] 2xl:gap-7">

            {/* LEFT: Match information */}
            <section className="min-w-0 space-y-5">

              <ScoreboardCard match={displayMatch} />

              {/* Mobile and tablet view switcher */}
              <div
                role="group"
                aria-label="Choose what to see"
                className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-surface p-1 lg:hidden"
              >
                {VIEWS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={view === id}
                    onClick={() => setView(id)}
                    className={`rounded-lg px-1 py-2.5 text-xs font-bold transition-colors ${
                      view === id
                        ? 'bg-lime-400 text-ink'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Live commentary */}
              <div className={showOn('live')}>
                <BallFeed key={matchId} />
              </div>

              {/* Match scorecard */}
              <div className={showOn('stats')}>
                <MatchStatsCard match={displayMatch} />
              </div>

            </section>

            {/* RIGHT: Interactive panels */}
            <aside
              className={`min-w-0 space-y-4 lg:sticky lg:top-24 ${showOn('play')}`}
            >

              {/* Activity navigation */}
              <div
                role="tablist"
                aria-label="Match activities"
                className="grid grid-cols-4 gap-1 rounded-xl border border-line bg-surface p-1"
              >
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => openTab(id)}
                    className={`flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-3 text-xs font-bold transition-all ${
                      tab === id
                        ? 'bg-lime-400 text-ink'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Activity content */}
              {opened.map((id) => (
                <div
                  key={id}
                  role="tabpanel"
                  hidden={tab !== id}
                >
                  {panels[id]}
                </div>
              ))}

            </aside>

          </div>
        )}

      </div>
    </main>
  );
}
