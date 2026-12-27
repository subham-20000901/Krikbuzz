
import { memo } from 'react';
import {
  Activity,
  BarChart3,
  Target,
  Users,
  TrendingUp,
} from 'lucide-react';

import { formatOvers } from '../../utils/format';
import { getMatchPresentation } from '../../utils/matchPresentation';
import TeamLogo from '../common/TeamLogo';

function StatTile({ label, value, accent = false }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#080c08]/70 p-3 transition-colors hover:border-white/[0.13]">
      <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-[11px]">
        {label}
      </p>

      <p
        className={`mt-1 font-mono text-lg font-extrabold tabular-nums sm:text-xl ${
          accent ? 'text-lime-300' : 'text-white'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function BatterStat({ label, batter }) {
  const strikeRate =
    batter && batter.balls > 0
      ? ((batter.runs / batter.balls) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="rounded-xl border border-white/[0.07] bg-[#080c08]/70 p-3 sm:p-3.5">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {label}
          </p>

          <p className="mt-1 truncate text-sm font-bold text-white">
            {batter?.name || '—'}
          </p>
        </div>

        {batter && (
          <div className="shrink-0 text-right">
            <p className="font-mono text-xl font-extrabold text-white">
              {batter.runs}
            </p>
            <p className="text-[10px] text-slate-400">
              {batter.balls} balls
            </p>
          </div>
        )}
      </div>

      {batter && (
        <div className="mt-3 grid grid-cols-4 gap-2 border-t border-white/[0.06] pt-3">
          <div>
            <p className="text-[9px] uppercase text-slate-500">4s</p>
            <p className="mt-1 font-mono text-xs font-bold text-white">
              {batter.fours ?? 0}
            </p>
          </div>

          <div>
            <p className="text-[9px] uppercase text-slate-500">6s</p>
            <p className="mt-1 font-mono text-xs font-bold text-white">
              {batter.sixes ?? 0}
            </p>
          </div>

          <div>
            <p className="text-[9px] uppercase text-slate-500">SR</p>
            <p className="mt-1 font-mono text-xs font-bold text-lime-300">
              {strikeRate}
            </p>
          </div>

          <div>
            <p className="text-[9px] uppercase text-slate-500">Status</p>
            <p className="mt-1 text-[10px] font-bold text-slate-300">
              {batter.balls > 0 ? 'Playing' : 'Yet to face'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHeading({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-4 flex min-w-0 items-center gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-lime-400/[0.08]">
        <Icon className="h-4 w-4 text-lime-400" />
      </div>

      <div className="min-w-0">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
          {title}
        </h4>

        {subtitle && (
          <p className="mt-0.5 truncate text-[10px] text-slate-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function MatchStatsCard({ match }) {
  const p = getMatchPresentation(match);

  if (!p) return null;

  const active = p.active;

  const scoreboard = Array.isArray(match.scoreboard)
    ? match.scoreboard
    : [];

  const bowler = active?.bowler;

  const bowlerOvers = bowler?.legalBalls
    ? (bowler.legalBalls / 6).toFixed(2)
    : '0.00';

  const economy =
    bowler?.legalBalls > 0
      ? (
          bowler.runsConceded /
          (bowler.legalBalls / 6)
        ).toFixed(2)
      : '0.00';

  return (
    <section className="kb-card min-w-0 overflow-hidden">

      {/* Main heading */}
      <div className="kb-panel-header flex-wrap gap-2 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-lime-400" />

          <h3 className="font-display text-sm font-bold text-white sm:text-base">
            Scorecard &amp; match statistics
          </h3>
        </div>

        <span className="text-[10px] text-slate-500 sm:text-xs">
          Live scoreboard data
        </span>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-px bg-white/[0.06] xl:grid-cols-2">

        {/* LEFT: Innings and match statistics */}
        <div className="min-w-0 bg-[#101510] p-4 sm:p-5 lg:p-6">

          <SectionHeading
            icon={Activity}
            title="Innings summary"
            subtitle="Team-wise performance"
          />

          {scoreboard.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-5 text-center">
              <p className="text-xs text-slate-400">
                Innings data will appear once play begins.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {scoreboard.map((innings) => {
                const team = p.teams.find(
                  (t) => t.name === innings.battingTeam
                );

                return (
                  <div
                    key={innings.innings}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#080c08]/70 p-3 transition-colors hover:border-white/[0.14]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0 rounded-md bg-white/[0.05] px-2 py-1 font-mono text-[10px] font-bold text-slate-400">
                        {innings.innings === 1
                          ? '1ST'
                          : innings.innings === 2
                            ? '2ND'
                            : `${innings.innings}TH`}
                      </span>

                      {team && (
                        <TeamLogo team={team} size="xs" />
                      )}

                      <span className="truncate text-xs font-bold text-white sm:text-sm">
                        {innings.battingTeam}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-extrabold text-white sm:text-base">
                        {innings.runs}/{innings.wickets}
                      </p>

                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {formatOvers(innings.legalBalls)} overs
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Match statistics */}
          <div className="mb-4 mt-6">
            <SectionHeading
              icon={TrendingUp}
              title="Match statistics"
              subtitle="Current match situation"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <StatTile
              label="Current RR"
              value={p.runRate.toFixed(2)}
              accent
            />

            <StatTile
              label="Extras"
              value={String(active?.extras ?? 0)}
            />

            <StatTile
              label="Overs limit"
              value={`${p.oversLimit}.0`}
            />

            {p.target !== null && (
              <>
                <StatTile
                  label="Target"
                  value={String(p.target)}
                  accent
                />

                <StatTile
                  label="Required RR"
                  value={
                    p.requiredRunRate !== null
                      ? p.requiredRunRate.toFixed(2)
                      : '—'
                  }
                />

                <StatTile
                  label="Balls left"
                  value={String(p.remainingBalls)}
                />
              </>
            )}
          </div>
        </div>

        {/* RIGHT: Batting and bowling */}
        <div className="min-w-0 bg-[#101510] p-4 sm:p-5 lg:p-6">

          {/* Batting */}
          <SectionHeading
            icon={Users}
            title="Batting scorecard"
            subtitle={active?.battingTeam || 'Current batting team'}
          />

          <div className="space-y-2">
            <BatterStat
              label="Striker"
              batter={active?.striker}
            />

            <BatterStat
              label="Non-striker"
              batter={active?.nonStriker}
            />
          </div>

          {/* Bowling */}
          <div className="mb-4 mt-6">
            <SectionHeading
              icon={Target}
              title="Bowling scorecard"
              subtitle={active?.bowlingTeam || 'Current bowling team'}
            />
          </div>

          {bowler ? (
            <div className="rounded-xl border border-white/[0.07] bg-[#080c08]/70 p-3 sm:p-4">

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Current bowler
                  </p>

                  <p className="mt-1 truncate text-sm font-bold text-white">
                    {bowler.name}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-mono text-xl font-extrabold text-white">
                    {bowler.wickets}/{bowler.runsConceded}
                  </p>

                  <p className="text-[10px] text-slate-500">
                    Wickets / Runs
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3">

                <div>
                  <p className="text-[10px] text-slate-500">
                    Overs
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-white">
                    {bowlerOvers}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-500">
                    Economy
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-lime-300">
                    {economy}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-500">
                    Maidens
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-white">
                    {bowler.maidens ?? 0}
                  </p>
                </div>

              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 p-5 text-center">
              <p className="text-xs text-slate-400">
                Bowling figures will appear after the first delivery.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default memo(MatchStatsCard);
