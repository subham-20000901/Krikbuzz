
import { memo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  MessageSquareText,
  Pause,
  Play,
  Radio,
  ChevronDown,
} from 'lucide-react';

import EmptyState from '../common/EmptyState';
import Spinner from '../common/Spinner';
import DeliveryRow from './DeliveryRow';
import useCommentaryFeed from '../../hooks/useCommentaryFeed';
import { deliveryLabelTone } from '../../utils/format';

const PAGE_SIZE = 24;

const FILTERS = [
  { id: 'all', label: 'All balls', match: () => true },
  { id: 'wickets', label: 'Wickets', match: (ball) => ball.wicket },
  {
    id: 'boundaries',
    label: 'Fours and sixes',
    match: (ball) => ball.label === '4' || ball.label === '6',
  },
];

/** Newest-first balls split into consecutive overs. */
function groupByOver(balls) {
  const groups = [];

  balls.forEach((ball) => {
    const key = `${ball.innings}-${ball.over}`;
    const last = groups[groups.length - 1];

    if (last?.key === key) {
      last.balls.push(ball);
    } else {
      groups.push({ key, balls: [ball] });
    }
  });

  return groups;
}

function LatestBall({ ball }) {
  return (
    <div
      key={ball.seq}
      aria-live="polite"
      className="kb-new-ball relative overflow-hidden border-b border-line bg-gradient-to-r from-lime-400/[0.09] via-lime-400/[0.035] to-transparent p-4 sm:p-5 lg:p-6"
    >
      <div className="absolute bottom-0 left-0 top-0 w-[3px] bg-lime-400" />

      <div className="flex items-start gap-3 sm:gap-5">

        {/* Delivery result */}
        <div className="flex shrink-0 flex-col items-center gap-2">
          <span
            className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 font-display text-2xl font-extrabold sm:h-[68px] sm:w-[68px] sm:text-3xl ${deliveryLabelTone(ball.label)}`}
          >
            {ball.label}
          </span>

          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-lime-400">
            <Radio className="h-3 w-3" />
            Latest
          </span>
        </div>

        {/* Commentary */}
        <div className="min-w-0 flex-1">

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400 sm:text-xs">
            <span className="font-mono font-semibold text-lime-300">
              Over {ball.over}.{ball.ball}
            </span>

            <span className="text-slate-600">·</span>

            <span>{ball.bowler}</span>

            <span className="text-slate-600">to</span>

            <span className="font-semibold text-white">
              {ball.batsman}
            </span>
          </div>

          <p className="mt-2 text-sm font-medium leading-relaxed text-white sm:text-base lg:text-lg">
            {ball.commentary || 'Commentary is on the way.'}
          </p>

          {ball.teamOvers && (
            <div className="mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-lime-400/15 bg-black/20 px-3 py-2">
              <span className="text-xs font-bold text-lime-300">
                {ball.battingTeam} {ball.teamRuns}/{ball.teamWickets}
              </span>

              <span className="text-[11px] text-slate-400">
                After {ball.teamOvers} overs
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterButton({ item, active, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
        active
          ? 'border-lime-400 bg-lime-400 text-ink shadow-[0_0_15px_rgba(163,230,53,0.12)]'
          : 'border-line bg-white/[0.02] text-slate-300 hover:border-lime-400/40 hover:bg-white/[0.04]'
      }`}
    >
      {item.label}
    </button>
  );
}

function BallFeed() {
  const status = useSelector((state) => state.balls.status);
  const error = useSelector((state) => state.balls.error);

  const {
    deliveries,
    waiting,
    paused,
    togglePause,
    jumpToLive,
  } = useCommentaryFeed();

  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const [latest, ...older] = deliveries;

  const activeFilter = FILTERS.find((item) => item.id === filter);

  const matching = (
    filter === 'all' ? older : deliveries
  ).filter(activeFilter.match);

  return (
    <section
      aria-label="Live commentary"
      className="kb-card min-w-0 overflow-hidden"
    >

      {/* Section header */}
      <div className="kb-panel-header flex-wrap gap-3 px-4 py-4 sm:px-5">

        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-lime-400/15 bg-lime-400/[0.08]">
            <MessageSquareText className="h-4 w-4 text-lime-400" />
          </div>

          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white sm:text-lg">
              Live commentary
            </h2>

            <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
              Ball-by-ball match updates
            </p>
          </div>
        </div>

        {latest && (
          <button
            type="button"
            onClick={togglePause}
            aria-pressed={paused}
            className="kb-btn-ghost !gap-2 !px-3 !py-2 text-xs"
          >
            {paused ? (
              <Play className="h-3.5 w-3.5" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}

            {paused ? 'Resume' : 'Pause'}
          </button>
        )}
      </div>

      {/* Error message */}
      {error && (
        <p className="border-b border-line bg-amber-400/[0.04] px-4 py-3 text-xs text-amber-300 sm:px-5 sm:text-sm">
          {error}
        </p>
      )}

      {!latest ? (
        <div className="p-5 sm:p-8">
          {status === 'idle' || status === 'loading' ? (
            <Spinner label="Loading commentary..." />
          ) : (
            <EmptyState
              icon={MessageSquareText}
              title="No balls bowled yet"
              description="Commentary appears here as soon as play starts."
            />
          )}
        </div>
      ) : (
        <>
          {/* Latest delivery */}
          <LatestBall ball={latest} />

          {/* New deliveries notification */}
          {paused && waiting > 0 && (
            <button
              type="button"
              onClick={jumpToLive}
              className="flex w-full items-center justify-center gap-2 border-b border-lime-400/20 bg-lime-400 px-4 py-3 text-xs font-bold text-ink transition-colors hover:bg-lime-300 sm:text-sm"
            >
              <Radio className="h-4 w-4" />

              Show {waiting} new {waiting === 1 ? 'ball' : 'balls'}
            </button>
          )}

          {/* Delivery filters */}
          <div className="border-b border-line bg-[#0b100b]/70 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Filter
                </span>

                <div className="flex min-w-0 gap-2 overflow-x-auto">
                  {FILTERS.map((item) => (
                    <FilterButton
                      key={item.id}
                      item={item}
                      active={filter === item.id}
                      onClick={() => {
                        setFilter(item.id);
                        setLimit(PAGE_SIZE);
                      }}
                    />
                  ))}
                </div>
              </div>

              <span className="hidden text-[10px] text-slate-500 sm:block">
                {matching.length} deliveries
              </span>
            </div>
          </div>

          {/* Delivery list */}
          {matching.length === 0 ? (
            <div className="px-4 py-10 text-center sm:py-14">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.04]">
                <MessageSquareText className="h-5 w-5 text-slate-500" />
              </div>

              <p className="text-sm font-semibold text-slate-300">
                No deliveries found
              </p>

              <p className="mt-1 text-xs text-slate-500">
                No balls available for this filter yet.
              </p>
            </div>
          ) : (
            groupByOver(matching.slice(0, limit)).map((group) => (
              <div key={group.key}>

                {/* Over heading */}
                <div className="flex items-center justify-between border-y border-line bg-surface px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-white">
                      Over {group.balls[0].over + 1}
                    </span>

                    <span className="rounded-md bg-white/[0.05] px-2 py-1 text-[10px] font-medium text-slate-400">
                      Innings {group.balls[0].innings}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-500">
                    {group.balls.length} balls
                  </span>
                </div>

                {/* Individual deliveries */}
                <ul className="divide-y divide-white/[0.06]">
                  {group.balls.map((ball) => (
                    <DeliveryRow
                      key={ball.seq}
                      ball={ball}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}

          {/* Load older deliveries */}
          {matching.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((current) => current + PAGE_SIZE)}
              className="flex w-full items-center justify-center gap-2 border-t border-line px-4 py-4 text-xs font-bold text-lime-300 transition-colors hover:bg-white/[0.04] sm:text-sm"
            >
              <ChevronDown className="h-4 w-4" />
              Show older balls
            </button>
          )}
        </>
      )}
    </section>
  );
}

export default memo(BallFeed);
