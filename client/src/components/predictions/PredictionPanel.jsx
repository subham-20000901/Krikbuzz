
import { memo, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  Sparkles,
  Trophy,
  Target,
  ArrowRight,
} from 'lucide-react';

import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';

import {
  fetchMyPredictions,
  setNextOver,
  submitPrediction,
} from '../../features/predictions/predictionsSlice';

const BUCKETS = ['0-5', '6-10', '11+'];

function PredictionPanel({ matchId }) {
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);
  const match = useSelector((state) => state.scoreboard.match);

  const {
    myPredictions,
    nextOver,
    currentInnings,
    submitting,
    error,
    lastSubmitted,
    lastScored,
  } = useSelector((state) => state.predictions);

  const [selected, setSelected] = useState('6-10');

  const innings = match?.innings || currentInnings || 1;
  const upcomingOver = match ? match.currentOver + 1 : nextOver;

  const currentPrediction = myPredictions.find(
    (p) => p.innings === innings && p.over === upcomingOver
  );

  const alreadyPredicted = Boolean(currentPrediction);
  const locked = !user || alreadyPredicted || submitting;

  useEffect(() => {
    if (match) {
      dispatch(
        setNextOver({
          nextOver: match.currentOver + 1,
          currentInnings: match.innings,
        })
      );
    }
  }, [match?.currentOver, match?.innings, dispatch]);

  const handleSubmit = () => {
    if (!matchId || locked) return;

    dispatch(
      submitPrediction({
        matchId,
        innings,
        over: upcomingOver,
        bucket: selected,
      })
    )
      .unwrap()
      .catch(() => {
        dispatch(fetchMyPredictions(matchId));
      });
  };

  const getStatusStyles = (status) => {
    switch (status) {
      case 'correct':
        return 'bg-pitch-500/15 text-pitch-300 border-pitch-500/20';
      case 'adjacent':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      case 'wrong':
        return 'bg-rose-500/10 text-rose-300 border-rose-500/20';
      default:
        return 'bg-white/5 text-slate-400 border-white/10';
    }
  };

  return (
    <div className="space-y-4">

      {/* Prediction Card */}
      <section className="kb-card overflow-hidden">

        <div className="kb-panel-header flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pitch-500/10">
              <Sparkles className="h-4 w-4 text-pitch-400" />
            </span>

            <div>
              <h3 className="text-sm font-semibold text-white">
                Next-over prediction
              </h3>
              <p className="text-[11px] text-slate-500">
                Predict the runs and earn points
              </p>
            </div>
          </div>

          <span className="rounded-lg border border-pitch-500/20 bg-pitch-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-pitch-300">
            Inn {innings} <span className="mx-1 text-pitch-500/50">/</span> Over {upcomingOver}
          </span>
        </div>

        <div className="space-y-4 p-4 sm:p-5">

          {/* Prediction Rules */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              Pick how many runs will be scored in the upcoming over.
              Your prediction locks when the over starts.
            </p>

            <div className="flex items-center gap-2 text-[11px]">
              <span className="rounded-md bg-pitch-500/10 px-2 py-1 font-semibold text-pitch-300">
                Exact: 10 pts
              </span>
              <span className="rounded-md bg-amber-500/10 px-2 py-1 font-semibold text-amber-300">
                Adjacent: 3 pts
              </span>
            </div>
          </div>

          {/* Last Scored */}
          {lastScored && (
            <div className="flex items-start gap-3 rounded-xl border border-pitch-500/20 bg-pitch-500/[0.07] p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pitch-500/15">
                <Trophy className="h-4 w-4 text-pitch-400" />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-semibold text-pitch-200">
                  Over {lastScored.over} completed
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {lastScored.runs} runs scored
                  <span className="text-slate-500"> · </span>
                  Actual bucket: {lastScored.actualBucket}
                </p>
                <p className="mt-1 text-[11px] text-pitch-300/80">
                  {lastScored.scoredCount} prediction
                  {lastScored.scoredCount === 1 ? '' : 's'} scored
                </p>
              </div>
            </div>
          )}

          <ErrorBanner message={error} />

          {/* Not Logged In */}
          {!user ? (
            <div className="rounded-xl border border-white/10 bg-navy-950/50 px-4 py-6 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white/5">
                <Lock className="h-5 w-5 text-slate-400" />
              </span>

              <h4 className="mt-3 text-sm font-semibold text-white">
                Sign in to predict
              </h4>

              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Make your prediction, earn points and climb the leaderboard.
              </p>

              <Link
                to="/login"
                className="kb-btn-primary mt-4 inline-flex items-center justify-center gap-2 !py-2.5 text-xs"
              >
                Login to predict
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

          ) : alreadyPredicted ? (

            /* Already Predicted */
            <div className="rounded-xl border border-pitch-500/25 bg-pitch-500/[0.07] p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pitch-500/15">
                  <CheckCircle2 className="h-5 w-5 text-pitch-400" />
                </span>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-pitch-100">
                    Prediction successfully locked
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Your prediction for over {upcomingOver} is:
                  </p>

                  <p className="mt-2 inline-flex rounded-lg border border-pitch-500/20 bg-pitch-500/10 px-3 py-1.5 text-sm font-bold text-pitch-300">
                    {currentPrediction?.bucket} runs
                  </p>

                  <p className="mt-2 text-[11px] text-slate-500">
                    Points will be awarded when the over finishes.
                  </p>
                </div>
              </div>
            </div>

          ) : (

            /* Prediction Selection */
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">
                  Choose your prediction
                </p>
                <span className="text-[10px] text-slate-500">
                  Select one option
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {BUCKETS.map((bucket) => {
                  const isSelected = selected === bucket;

                  return (
                    <button
                      key={bucket}
                      type="button"
                      onClick={() => setSelected(bucket)}
                      aria-pressed={isSelected}
                      className={`group relative overflow-hidden rounded-xl border px-2 py-4 text-center transition-all duration-200 sm:px-3 ${
                        isSelected
                          ? 'border-pitch-500/70 bg-pitch-500/[0.13] text-pitch-300 shadow-glow'
                          : 'border-white/10 bg-navy-950/50 text-slate-300 hover:border-white/25 hover:bg-white/[0.04]'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute right-2 top-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-pitch-400" />
                        </span>
                      )}

                      <span className="block font-display text-2xl font-bold leading-none sm:text-3xl">
                        {bucket}
                      </span>

                      <span className="mt-2 block text-[10px] font-semibold uppercase tracking-wider text-current/60">
                        Runs
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={locked}
                className="kb-btn-primary mt-4 flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Submitting prediction...
                  </>
                ) : (
                  <>
                    <Target className="h-4 w-4" />
                    Lock in {selected}
                  </>
                )}
              </button>

              {lastSubmitted && (
                <p className="mt-3 text-center text-xs text-pitch-300">
                  <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                  Prediction submitted for over {lastSubmitted.over}.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* My Predictions */}
      <section className="kb-card overflow-hidden">

        <div className="kb-panel-header">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
              <Trophy className="h-4 w-4 text-amber-400" />
            </span>

            <div>
              <h3 className="text-sm font-semibold text-white">
                My predictions
              </h3>
              <p className="text-[11px] text-slate-500">
                Your prediction history
              </p>
            </div>
          </div>

          {myPredictions.length > 0 && (
            <span className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-400">
              {myPredictions.length} total
            </span>
          )}
        </div>

        {myPredictions.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No predictions yet"
              description="Your picks and earned points will appear here."
            />
          </div>
        ) : (
          <ul className="max-h-64 divide-y divide-white/5 overflow-y-auto">
            {myPredictions.slice(0, 8).map((prediction) => (
              <li
                key={prediction._id}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5">
                    <Target className="h-4 w-4 text-slate-400" />
                  </span>

                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">
                      Innings {prediction.innings} · Over {prediction.over}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {prediction.bucket} runs
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide ${getStatusStyles(
                    prediction.status
                  )}`}
                >
                  {prediction.status === 'pending'
                    ? 'Pending'
                    : `${prediction.points} pts`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default memo(PredictionPanel);
