import { useSelector } from 'react-redux';
import { Crown, Medal, Trophy } from 'lucide-react';
import EmptyState from '../common/EmptyState';
import Spinner from '../common/Spinner';

const RANK_STYLES = {
  1: {
    row: 'bg-amber-500/[0.08] hover:bg-amber-500/[0.12]',
    badge: 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40',
    icon: Crown,
  },
  2: {
    row: 'bg-slate-300/[0.05] hover:bg-slate-300/[0.08]',
    badge: 'bg-slate-300/15 text-slate-200 ring-1 ring-slate-300/30',
    icon: Medal,
  },
  3: {
    row: 'bg-orange-500/[0.06] hover:bg-orange-500/[0.1]',
    badge: 'bg-orange-500/15 text-orange-300 ring-1 ring-orange-400/30',
    icon: Medal,
  },
};

export default function LeaderboardTable() {
  const { entries, status, error } = useSelector((state) => state.leaderboard);

  if (status === 'loading' || status === 'idle') return <Spinner label="Loading leaderboard..." />;
  if (error) return <p className="p-4 text-xs text-rose-300">{error}</p>;
  if (entries.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          icon={Trophy}
          title="Leaderboard is empty"
          description="Be the first fan to predict the next over and earn points."
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full table-auto text-left text-sm">
        <thead>
          <tr className="border-b border-white/10 bg-navy-950/30 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:text-[12px]">
            <th className="w-20 px-3 py-3 sm:w-28 sm:px-6">Rank</th>
            <th className="px-3 py-3 sm:px-6">Fan</th>
            <th className="px-3 py-3 text-right sm:px-6">Correct</th>
            <th className="px-3 py-3 text-right sm:px-6">Points</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">
          {entries.map((row) => {
            const style = RANK_STYLES[row.rank];
            const Icon = style?.icon;
            return (
              <tr
                key={row.userId}
                className={`transition-colors ${style ? style.row : 'hover:bg-white/[0.02]'}`}
              >
                <td className="px-3 py-3 sm:px-6">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs font-bold ${
                      style ? style.badge : 'text-slate-400'
                    }`}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                    #{row.rank}
                  </span>
                </td>
                <td className="max-w-0 px-3 py-3 sm:px-6">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 font-display text-xs font-bold uppercase text-slate-300">
                      {String(row.name || '?').slice(0, 2)}
                    </span>
                    <span className="truncate font-semibold text-white">{row.name}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs text-slate-300 sm:px-6 sm:text-sm">
                  {row.correctPredictions ?? 0}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-base font-bold text-pitch-300 sm:px-6 sm:text-lg">
                  {row.points}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
