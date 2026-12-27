
import { Link } from 'react-router-dom';
import { ArrowUpRight, Shield } from 'lucide-react';
import TeamLogo from '../common/TeamLogo';

export default function FeaturedTeams({ teams = [], matchId }) {
  return (
    <section id="teams" className="scroll-mt-20">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-lime-400">
              Match Centre
            </span>
          </div>

          <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white sm:text-2xl">
            Teams in Action
          </h2>
        </div>

        <span className="rounded-md border border-line bg-surface px-2.5 py-1.5 font-mono text-[11px] tracking-wider text-slate-400">
          {String(teams.length).padStart(2, '0')} TEAMS
        </span>
      </div>

      {teams.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {teams.map((team) => (
            <Link
              key={team.name}
              to={`/match/${matchId}`}
              title={`View ${team.name} in the match centre`}
              className="group relative flex min-h-[132px] flex-col items-center justify-center gap-3 overflow-hidden rounded-lg border border-line bg-surface p-4 text-center transition-all duration-200 hover:border-lime-400/50 hover:bg-[#11170f]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(181,255,53,0.09),transparent_70%)] opacity-0 transition-opacity group-hover:opacity-100"
              />

              <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-line bg-[#0b0e0b] transition-colors group-hover:border-lime-400/40">
                <TeamLogo team={team} size="sm" />
              </div>

              <div className="relative flex w-full items-center justify-center gap-1.5">
                <span className="truncate font-display text-xs font-bold uppercase tracking-wide text-slate-200 transition-colors group-hover:text-lime-300">
                  {team.name}
                </span>
                <ArrowUpRight
                  size={13}
                  className="shrink-0 text-slate-500 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lime-400"
                />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface/50 px-4 py-8 text-center">
          <Shield size={24} className="mb-2 text-slate-500" />
          <p className="text-sm font-medium text-slate-300">
            No teams to display
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Teams will appear when match data is available.
          </p>
        </div>
      )}
    </section>
  );
}
