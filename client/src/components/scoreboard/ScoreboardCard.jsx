
import { memo } from 'react';
import {
  Activity,
  ArrowLeftRight,
  CircleDot,
  MapPin,
  Target,
  Users,
  CalendarDays,
  Trophy,
  Zap,
} from 'lucide-react';

import {
  deliveryLabelTone,
  formatOvers,
} from '../../utils/format';

import {
  formatScheduled,
  getMatchPresentation,
} from '../../utils/matchPresentation';

import TeamLogo from '../common/TeamLogo';

function TeamScore({ team, status }) {
  const hasScore =
    status !== 'upcoming' &&
    team.runs !== null &&
    team.runs !== undefined;

  const isBatting = team.batting && status === 'live';

  return (
    <div
      className={`relative flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-xl border p-3 transition-colors sm:p-4 ${
        isBatting
          ? 'border-lime-400/30 bg-lime-400/[0.07]'
          : 'border-white/[0.07] bg-[#080c08]/70'
      }`}
    >
      {isBatting && (
        <>
          <div className="absolute bottom-0 left-0 top-0 w-[3px] bg-lime-400" />
          <div className="pointer-events-none absolute right-0 top-0 h-20 w-20 rounded-full bg-lime-400/[0.04] blur-2xl" />
        </>
      )}

      <div className="relative flex min-w-0 items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border p-1 sm:h-12 sm:w-12 ${
            isBatting
              ? 'border-lime-400/20 bg-lime-400/[0.08]'
              : 'border-white/10 bg-black/30'
          }`}
        >
          <TeamLogo team={team} size="lg" />
        </div>

        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[11px]">
            {team.shortName}

            {isBatting && (
              <span className="inline-flex items-center gap-1 text-lime-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-400" />
                Batting
              </span>
            )}
          </p>

          <h3 className="mt-1 truncate font-display text-base font-bold leading-tight text-white sm:text-lg lg:text-xl">
            {team.name}
          </h3>
        </div>
      </div>

      <div className="relative shrink-0 text-right">
        {hasScore ? (
          <>
            <p className="font-display text-2xl font-extrabold leading-none tracking-tight text-white sm:text-3xl">
              {team.runs}
              <span className="text-slate-400">
                /{team.wickets ?? 0}
              </span>
            </p>

            <p className="mt-1.5 font-mono text-[10px] text-slate-400 sm:text-xs">
              {team.overs ?? '0.0'} OV
            </p>
          </>
        ) : (
          <p className="text-xs font-medium text-slate-400">
            {status === 'upcoming' ? 'Yet to play' : 'Yet to bat'}
          </p>
        )}
      </div>
    </div>
  );
}

function BatterRow({ label, batter, active = false }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[11px]">
          {active && (
            <CircleDot
              className="h-3 w-3 text-lime-400"
              aria-hidden="true"
            />
          )}
          {label}
        </p>

        <p className="mt-1 truncate text-sm font-semibold text-white">
          {batter?.name || '—'}
        </p>
      </div>

      {batter ? (
        <p className="shrink-0 text-right">
          <span className="font-mono text-sm font-bold text-white">
            {batter.runs}
          </span>

          <span className="ml-1 text-xs text-slate-400">
            ({batter.balls})
          </span>
        </p>
      ) : (
        <span className="text-xs text-slate-500">—</span>
      )}
    </div>
  );
}

function DetailPanel({ title, icon: Icon, children, className = '' }) {
  return (
    <div
      className={`min-w-0 rounded-xl border border-white/[0.07] bg-[#0d120d] p-3 sm:p-4 ${className}`}
    >
      <p className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-[11px]">
        <Icon className="h-4 w-4 shrink-0 text-lime-400" />
        {title}
      </p>

      {children}
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="group min-w-0 rounded-xl border border-white/[0.08] bg-black/25 px-3 py-3 transition-colors hover:border-lime-400/20 hover:bg-lime-400/[0.03] sm:px-4">
      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[11px]">
        {label}
      </p>

      <p className="mt-1.5 truncate font-mono text-base font-bold text-white sm:text-lg">
        {value}
      </p>
    </div>
  );
}

function ScoreboardCard({ match }) {
  const p = getMatchPresentation(match);

  if (!p) return null;

  const active = p.active;
  const recent = active?.recentDeliveries || [];

  const live = p.status === 'live';
  const upcoming = p.status === 'upcoming';
  const completed = p.status === 'completed';
  const hasStarted = !upcoming;

  const remainingOvers =
    p.remainingBalls > 0
      ? `${Math.floor(p.remainingBalls / 6)}.${p.remainingBalls % 6}`
      : '0.0';

  const stats = [];

  if (hasStarted) {
    stats.push(
      { label: 'Run Rate', value: p.runRate.toFixed(2) },
      { label: 'Extras', value: String(active?.extras ?? 0) },
      { label: 'Overs', value: `${p.overs} / ${p.oversLimit}.0` }
    );

    if (p.target !== null) {
      stats.push(
        { label: 'Target', value: String(p.target) },
        {
          label: 'Required Rate',
          value:
            p.requiredRunRate !== null
              ? p.requiredRunRate.toFixed(2)
              : '—',
        }
      );
    }
  }

  const scheduled = upcoming
    ? formatScheduled(p.scheduledAt)
    : '';

  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101510] shadow-xl">

      {/* Scoreboard Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#172117] via-[#101810] to-[#0b100b] p-3 sm:p-5 lg:p-6">

        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-lime-400/[0.035] blur-3xl" />

        {/* Status and Venue */}
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${
                live
                  ? 'border-red-500/25 bg-red-500/10 text-red-400'
                  : completed
                    ? 'border-white/10 bg-white/5 text-slate-400'
                    : 'border-lime-400/20 bg-lime-400/5 text-lime-400'
              }`}
            >
              {live && (
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
                  <span className="relative h-2 w-2 rounded-full bg-red-400" />
                </span>
              )}

              {p.status}
            </span>

            {p.format && (
              <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 sm:text-[11px]">
                {p.format}
              </span>
            )}
          </div>

          {p.venue && (
            <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-400 sm:text-xs">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="break-words">{p.venue}</span>
            </p>
          )}
        </div>

        {/* Innings Context */}
        {hasStarted && (
          <div className="relative mt-5 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-lime-400 sm:text-xs">
            <Activity className="h-3.5 w-3.5" />

            {completed ? 'Final Scorecard' : `Innings ${p.innings}`}

            {active?.battingTeam && !completed && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">
                  {active.battingTeam} batting
                </span>
              </>
            )}
          </div>
        )}

        {/* Upcoming Match */}
        {upcoming && (
          <div className="relative mt-5 flex items-center gap-2 text-xs font-semibold text-lime-400">
            <CalendarDays className="h-4 w-4" />
            {scheduled || 'Schedule to be announced'}
          </div>
        )}

        {/* Teams */}
        <div className="relative mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {p.teams[0] && (
            <TeamScore team={p.teams[0]} status={p.status} />
          )}

          {p.teams[1] && (
            <TeamScore team={p.teams[1]} status={p.status} />
          )}
        </div>

        {/* Match Statistics */}
        {stats.length > 0 && (
          <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {stats.map((stat) => (
              <StatCard
                key={stat.label}
                label={stat.label}
                value={stat.value}
              />
            ))}
          </div>
        )}

        {/* Chase Situation */}
        {live && p.target !== null && (
          <div className="relative mt-4 overflow-hidden rounded-xl border border-lime-400/15 bg-lime-400/[0.06] p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-lime-400/10">
                  <Zap className="h-4 w-4 text-lime-400" />
                </span>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Chase situation
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-200">
                    {active?.battingTeam || p.match.currentBattingTeam} need
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="font-display text-2xl font-extrabold leading-none text-white">
                  {p.needed}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Runs required
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-lime-400/10 pt-3 text-xs text-slate-300">
              <span className="font-mono font-bold text-white">
                {p.remainingBalls}
              </span>
              balls remaining

              <span className="text-slate-500">·</span>

              <span className="font-mono font-bold text-white">
                {remainingOvers}
              </span>
              overs remaining
            </div>
          </div>
        )}

        {/* Result */}
        {completed && p.result && (
          <div className="relative mt-4 flex items-start gap-3 rounded-xl border border-lime-400/15 bg-lime-400/[0.06] px-4 py-3">
            <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-lime-400">
                Match Result
              </p>

              <p className="mt-1 text-sm font-semibold text-white">
                {p.result}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Match Details */}
      {hasStarted ? (
        <div className="grid grid-cols-1 gap-px bg-white/[0.06] sm:grid-cols-2 xl:grid-cols-3">

          {/* Batters */}
          <DetailPanel title="At the Crease" icon={Users}>
            <div className="space-y-4">
              <BatterRow
                label="Striker"
                batter={active?.striker}
                active
              />

              <div className="border-t border-white/[0.06]" />

              <BatterRow
                label="Non-striker"
                batter={active?.nonStriker}
              />
            </div>
          </DetailPanel>

          {/* Bowler */}
          <DetailPanel title="Current Bowler" icon={Target}>
            {active?.bowler ? (
              <div>
                <p className="text-sm font-bold text-white">
                  {active.bowler.name}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
                  <span>
                    <span className="font-mono font-bold text-white">
                      {active.bowler.wickets}
                    </span>{' '}
                    Wkts
                  </span>

                  <span>
                    <span className="font-mono font-bold text-white">
                      {active.bowler.runsConceded}
                    </span>{' '}
                    Runs
                  </span>

                  <span>
                    <span className="font-mono font-bold text-white">
                      {formatOvers(active.bowler.legalBalls)}
                    </span>{' '}
                    Ov
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Awaiting bowler details
              </p>
            )}

            <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-400">
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />

              <span className="truncate">
                Bowling:{' '}
                <span className="font-semibold text-slate-200">
                  {active?.bowlingTeam ||
                    p.match.currentBowlingTeam ||
                    '—'}
                </span>
              </span>
            </div>
          </DetailPanel>

          {/* Recent Deliveries */}
          <DetailPanel
            title="Recent Deliveries"
            icon={Activity}
            className="sm:col-span-2 xl:col-span-1"
          >
            {recent.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {recent.slice(-12).map((label, index) => (
                  <span
                    key={`${label}-${index}`}
                    className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-1.5 font-mono text-xs font-bold ${deliveryLabelTone(label)}`}
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No deliveries available yet.
              </p>
            )}

            <p className="mt-3 text-[11px] text-slate-400">
              Latest delivery on the right
            </p>
          </DetailPanel>
        </div>
      ) : (
        <div className="flex items-center gap-3 bg-[#0d120d] px-5 py-5">
          <CalendarDays className="h-5 w-5 shrink-0 text-lime-400" />

          <div>
            <p className="text-xs font-semibold text-white">
              Match hasn't started yet
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Match updates and scorecard information will appear here.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default memo(ScoreboardCard);
