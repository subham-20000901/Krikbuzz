
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Crown,
  Flame,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';

import ErrorBanner from '../components/common/ErrorBanner';
import LeaderboardTable from '../components/leaderboard/LeaderboardTable';
import { fetchLeaderboard } from '../features/leaderboard/leaderboardSlice';

export default function Leaderboard() {
  const dispatch = useDispatch();

  const { entries, error } = useSelector(
    (state) => state.leaderboard
  );

  const liveMatch = useSelector(
    (state) => state.scoreboard.match
  );

  useEffect(() => {
    dispatch(fetchLeaderboard('demo'));
  }, [dispatch]);

  const leader = entries[0];

  const totalPoints = entries.reduce(
    (sum, row) => sum + (Number(row.points) || 0),
    0
  );

  const stats = [
    {
      label: 'Top Predictor',
      value: leader?.name || '—',
      icon: Crown,
      color: 'text-amber-400',
      background: 'bg-amber-400/10',
      border: 'border-amber-400/20',
    },
    {
      label: 'Fans on the Board',
      value: entries.length,
      icon: Users,
      color: 'text-lime-400',
      background: 'bg-lime-400/10',
      border: 'border-lime-400/20',
    },
    {
      label: 'Points Earned',
      value: totalPoints.toLocaleString(),
      icon: Flame,
      color: 'text-sky-400',
      background: 'bg-sky-400/10',
      border: 'border-sky-400/20',
    },
  ];

  return (
    <main className="w-full min-w-0 space-y-6 text-white sm:space-y-8">

      {/* PAGE HEADER */}
      <section className="relative overflow-hidden rounded-xl border border-line bg-[#0c100d] p-4 sm:p-6 lg:p-8">

        <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-lime-400/5 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

          <div className="flex min-w-0 items-start gap-3 sm:gap-4">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-400 sm:h-14 sm:w-14">
              <Trophy className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>

            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-lime-400 sm:text-[11px]">
                  Fan Standings
                </p>
              </div>

              <h1 className="font-display text-2xl font-black uppercase leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                Prediction
                <span className="block text-lime-400">
                  Leaderboard
                </span>
              </h1>

              <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-400 sm:text-sm">
                Track predictions, compete with fans and climb the rankings.
              </p>
            </div>

          </div>

          <Link
            to={`/match/${liveMatch?.matchId || 'demo'}`}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-lime-400 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#080b07] transition hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
          >
            Watch Live Match
            <ArrowRight size={15} />
          </Link>

        </div>

        <div className="relative mt-5 border-t border-line pt-4">
          <p className="text-[10px] leading-relaxed text-slate-400 sm:text-[11px]">
            <span className="font-semibold text-lime-400">Scoring:</span>
            {' '}Points are calculated server-side when each over completes — 10 for exact, 3 for adjacent.
          </p>
        </div>

      </section>

      {/* STATISTICS */}
      <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">

        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className={`group flex min-w-0 items-center gap-3 rounded-lg border border-line bg-surface p-4 transition-all duration-200 hover:border-[#4b5545] sm:p-5 ${
                index === 0 ? 'sm:col-span-1' : ''
              }`}
            >
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${stat.background} ${stat.border} ${stat.color}`}>
                <Icon size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {stat.label}
                </p>

                <p className="mt-1 truncate font-display text-xl font-extrabold text-white sm:text-2xl">
                  {stat.value}
                </p>
              </div>
            </div>
          );
        })}

      </section>

      {/* ERROR */}
      <ErrorBanner message={error} />

      {/* LEADERBOARD TABLE */}
      <section className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#0c100d] px-4 py-4 sm:px-6">

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Trophy size={16} className="shrink-0 text-lime-400" />

              <h2 className="truncate font-display text-sm font-bold uppercase tracking-wide text-white sm:text-base">
                {liveMatch?.title || 'Demo Match'}
              </h2>
            </div>

            <p className="mt-1 text-[10px] text-slate-400 sm:text-xs">
              Live fan standings for this match
            </p>
          </div>

          <button
            type="button"
            onClick={() => dispatch(fetchLeaderboard('demo'))}
            className="inline-flex shrink-0 items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-300 transition hover:border-lime-400/40 hover:text-lime-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
          >
            <RefreshCw size={13} />
            Refresh
          </button>

        </div>

        <div className="min-w-0">
          <LeaderboardTable />
        </div>

      </section>

    </main>
  );
}
