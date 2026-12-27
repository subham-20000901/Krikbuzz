
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  MapPin,
  Radio,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  Activity,
} from 'lucide-react';

import TeamLogo from '../common/TeamLogo';

function TeamScore({ team, isUpcoming, isLive }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border bg-[#0b0e0b] p-2.5 transition-all duration-300 sm:h-16 sm:w-16 ${
        isLive
          ? 'border-lime-400/30 shadow-[0_0_18px_rgba(163,230,53,0.08)]'
          : 'border-line group-hover:border-[#4b5545]'
      }`}>
        <TeamLogo team={team} size="md" />
      </div>

      <span className="w-full truncate px-1 font-display text-xs font-bold uppercase tracking-wide text-white sm:text-[13px]">
        {team.name}
      </span>

      {!isUpcoming && team.runs !== null && team.runs !== undefined && (
        <div className="mt-0.5">
          <p className="font-display text-xl font-extrabold leading-none tracking-tight text-white sm:text-2xl">
            {team.runs}
            <span className="text-lime-400">
              /{team.wickets ?? 0}
            </span>
          </p>

          <p className="mt-1.5 font-mono text-[10px] font-medium tracking-wider text-slate-400">
            {team.overs ?? '0'} OV
          </p>
        </div>
      )}
    </div>
  );
}

export default function MatchCard({ card }) {
  const isLive = card.status === 'live';
  const isCompleted = card.status === 'completed';
  const isUpcoming = card.status === 'upcoming';

  const actionLabel = isLive
    ? 'Watch Live'
    : isCompleted
      ? 'View Result'
      : 'Match Preview';

  return (
    <article
      className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-lg border bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
        isLive
          ? 'border-lime-400/35 hover:border-lime-400/70 hover:shadow-lime-400/5'
          : 'border-line hover:border-[#4b5545]'
      }`}
    >

      {/* Match header */}
      <div className="flex min-h-[44px] items-center justify-between gap-2 border-b border-line bg-[#0c100d] px-3 py-2.5 sm:px-4">

        <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[10px] font-medium uppercase tracking-wider text-slate-400 sm:text-[11px]">
          <CalendarDays size={13} className="shrink-0" />
          <span className="truncate">{card.dateTime}</span>
        </span>

        {card.demoFixture && (
          <span
            title="Sample match fixture"
            className="shrink-0 rounded border border-lime-400/20 bg-lime-400/5 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-lime-400"
          >
            Demo
          </span>
        )}

        {isLive && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-lime-400/25 bg-lime-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-lime-400 sm:text-[10px]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-400 shadow-[0_0_6px_rgba(163,230,53,0.8)]" />
            Live
          </span>
        )}

        {isUpcoming && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-400 sm:text-[10px]">
            <Clock3 size={12} />
            Upcoming
          </span>
        )}

        {isCompleted && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400 sm:text-[10px]">
            <CheckCircle2 size={12} />
            Completed
          </span>
        )}

      </div>

      {/* Teams and score */}
      <div className="flex flex-1 flex-col px-3 py-5 sm:px-4 sm:py-6">

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 sm:gap-2">

          <TeamScore
            team={card.teamA}
            isUpcoming={isUpcoming}
            isLive={isLive}
          />

          <div className="flex min-w-8 flex-col items-center justify-center self-center sm:min-w-10">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-lime-400/20 bg-lime-400/5 font-display text-[10px] font-black italic text-lime-400 sm:h-9 sm:w-9 sm:text-xs">
              VS
            </span>

            <span className="mt-1.5 font-mono text-[8px] uppercase tracking-wider text-slate-600">
              {isLive ? 'Live' : isCompleted ? 'Final' : 'Match'}
            </span>
          </div>

          <TeamScore
            team={card.teamB}
            isUpcoming={isUpcoming}
            isLive={isLive}
          />

        </div>

        <div className="mt-auto">

          {/* Match situation */}
          {!isUpcoming && (
            <div className="mt-5 flex min-h-[40px] items-center rounded-md border border-line bg-[#0b0e0b] px-3 py-2.5">

              {card.situation ? (
                <p className="flex min-w-0 items-start gap-2 text-[10px] leading-relaxed text-slate-300 sm:text-[11px]">
                  {isLive && (
                    <Activity
                      size={13}
                      className="mt-0.5 shrink-0 text-lime-400"
                    />
                  )}

                  <span className="break-words">{card.situation}</span>
                </p>
              ) : (
                <span className="text-[10px] text-slate-500 sm:text-[11px]">
                  Match information unavailable
                </span>
              )}

            </div>
          )}

          {/* Completed result */}
          {isCompleted && card.result && (
            <p className="mt-2 text-center text-[10px] font-semibold leading-relaxed text-lime-300 sm:text-[11px]">
              {card.result}
            </p>
          )}

        </div>

      </div>

      {/* Venue and action */}
      <div className="border-t border-line bg-[#0c100d] px-3 py-3 sm:px-4">

        <p className="flex min-w-0 items-center gap-1.5 text-[10px] text-slate-400 sm:text-[11px]">
          <MapPin size={12} className="shrink-0" />

          <span className="truncate">
            {card.venue || 'Venue not announced'}
          </span>
        </p>

        <Link
          to={`/match/${card.matchId}`}
          className={`mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 sm:text-[11px] sm:tracking-[0.14em] ${
            isLive
              ? 'bg-lime-400 text-[#080b07] hover:bg-lime-300'
              : 'border border-line bg-surface text-slate-300 hover:border-lime-400/50 hover:bg-lime-400/5 hover:text-lime-300'
          }`}
        >
          {isLive ? (
            <Radio size={13} />
          ) : (
            <ArrowUpRight size={13} />
          )}

          {actionLabel}
        </Link>

      </div>

    </article>
  );
}
