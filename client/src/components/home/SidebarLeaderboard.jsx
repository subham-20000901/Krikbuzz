
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy, Crown } from 'lucide-react';
import TeamLogo from '../common/TeamLogo';

export default function SidebarLeaderboard({ standings = [], topFan }) {
  return (
    <section id="leaderboard" className="scroll-mt-24">
      <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-lime-400">
              Team Performance
            </span>
          </div>

          <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white sm:text-2xl">
            Match Standings
          </h2>
        </div>

        <Trophy size={19} className="text-lime-400" aria-hidden="true" />
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        {standings.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-9 text-center">
            <Trophy size={24} className="text-slate-500" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-300">
              Standings unavailable
            </p>
            <p className="text-xs text-slate-400">
              Team rankings will appear when match data is loaded.
            </p>
          </div>
        ) : (
          <table className="w-full table-fixed text-left">
            <thead>
              <tr className="border-b border-line bg-[#0c100d] text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                <th className="w-9 py-3 pl-3 font-semibold">#</th>
                <th className="py-3 pl-1 font-semibold">Team</th>
                <th className="w-8 py-3 text-right font-semibold">M</th>
                <th className="w-12 py-3 text-right font-semibold">Runs</th>
                <th className="w-11 py-3 pr-3 text-right font-semibold">Pts</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-line/65">
              {standings.map((row, index) => (
                <tr
                  key={row.name}
                  className="transition-colors hover:bg-white/[0.03]"
                >
                  <td className="py-3 pl-3">
                    <span
                      className={`font-mono text-xs font-bold ${
                        index === 0 ? 'text-lime-400' : 'text-slate-400'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </td>

                  <td className="min-w-0 py-2.5 pl-1">
                    <div className="flex items-center gap-2">
                      <TeamLogo team={row} size="xs" />
                      <span
                        title={row.name}
                        className="truncate font-display text-xs font-bold uppercase tracking-wide text-slate-200"
                      >
                        {row.shortName}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 text-right font-mono text-[12px] text-slate-400">
                    {row.played}
                  </td>

                  <td className="py-3 text-right font-mono text-[12px] text-slate-400">
                    {row.runs}
                  </td>

                  <td className="py-3 pr-3 text-right font-display text-sm font-extrabold text-lime-400">
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <Link
          to="/leaderboard"
          className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-3 transition-colors hover:border-lime-400/40 hover:bg-[#11170f]"
        >
          <span className="text-xs font-semibold text-slate-300">
            View Fan Leaderboard
          </span>

          <ArrowRight
            size={15}
            className="text-lime-400"
            aria-hidden="true"
          />
        </Link>

        {topFan && (
          <div className="flex items-center gap-3 rounded-lg border border-lime-400/20 bg-lime-400/[0.05] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime-400/10">
              <Crown size={17} className="text-lime-400" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Top Predictor
              </p>
              <p className="truncate text-sm font-bold text-white">
                {topFan.name}
              </p>
            </div>

            <span className="shrink-0 font-mono text-sm font-bold text-lime-400">
              {topFan.points} pts
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
