
import { memo } from 'react';
import { Activity, CircleDot } from 'lucide-react';
import { deliveryLabelTone } from '../../utils/format';

function DeliveryRow({ ball }) {
  const isWicket = ball.wicket;
  const isSix = ball.label === '6';
  const isFour = ball.label === '4';
  const isBoundary = isSix || isFour;

  const isSpecial = isWicket || isBoundary;

  return (
    <li
      className={`group relative flex gap-3 border-l-2 px-3 py-3.5 transition-colors duration-200 sm:gap-4 sm:px-5 ${
        isWicket
          ? 'border-l-rose-500 bg-rose-500/[0.035] hover:bg-rose-500/[0.07]'
          : isBoundary
            ? 'border-l-lime-400 bg-lime-400/[0.025] hover:bg-lime-400/[0.06]'
            : 'border-l-transparent hover:bg-white/[0.025]'
      }`}
    >
      {/* Delivery number and result */}
      <div className="flex w-11 shrink-0 flex-col items-center gap-1.5">

        <span
          className={`inline-flex h-9 min-w-9 items-center justify-center rounded-xl border px-1.5 font-mono text-sm font-extrabold transition-transform duration-200 group-hover:scale-105 ${deliveryLabelTone(ball.label)}`}
        >
          {ball.label}
        </span>

        <span className="font-mono text-[10px] font-medium tabular-nums text-slate-500 sm:text-xs">
          {ball.over}.{ball.ball}
        </span>

      </div>

      {/* Delivery details */}
      <div className="min-w-0 flex-1 py-0.5">

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">

          <p className="text-[11px] text-slate-400 sm:text-xs">
            {ball.bowler} to{' '}
            <span className="font-semibold text-slate-200">
              {ball.batsman}
            </span>
          </p>

          {isWicket && (
            <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-rose-400">
              <CircleDot className="h-2.5 w-2.5" />
              Wicket
            </span>
          )}

          {isSix && (
            <span className="rounded-md border border-lime-400/20 bg-lime-400/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-lime-300">
              Six
            </span>
          )}

          {isFour && (
            <span className="rounded-md border border-sky-400/20 bg-sky-400/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-sky-300">
              Four
            </span>
          )}

        </div>

        {ball.commentary && (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {ball.commentary}
          </p>
        )}

        {isSpecial && (
          <div className="mt-2 flex items-center gap-1.5">
            <Activity
              className={`h-3 w-3 ${
                isWicket ? 'text-rose-400' : 'text-lime-400'
              }`}
            />

            <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
              {isWicket ? 'Key moment' : 'Boundary scored'}
            </span>
          </div>
        )}

      </div>
    </li>
  );
}

export default memo(DeliveryRow);
