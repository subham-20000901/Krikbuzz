import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play, RotateCcw, ShieldCheck, StepForward } from 'lucide-react';
import ErrorBanner from '../components/common/ErrorBanner';
import Spinner from '../components/common/Spinner';
import { adminApi } from '../services/api';
import { getErrorMessage } from '../utils/format';

const ACTIONS = [
  { id: 'step', label: 'Generate balls', icon: StepForward },
  { id: 'start', label: 'Resume auto-sim', icon: Play },
  { id: 'stop', label: 'Pause auto-sim', icon: Pause },
  { id: 'reset', label: 'Reset demo match', icon: RotateCcw },
];

export default function AdminDashboard() {
  const { user } = useSelector((state) => state.auth);
  const [matchId, setMatchId] = useState('demo');
  const [action, setAction] = useState('step');
  const [count, setCount] = useState(1);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await adminApi.simulatorStatus(matchId));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load simulator status'));
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleControl = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = action === 'step' ? { action, count: Number(count) || 1 } : { action };
      const response = await adminApi.simulate(matchId, payload);
      setResult(response);
      await loadStatus();
    } catch (err) {
      setError(getErrorMessage(err, 'Simulation request failed'));
    } finally {
      setBusy(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="kb-card mx-auto max-w-md p-6 text-center">
        <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-amber-400" />
        <h1 className="font-display text-2xl font-bold text-white">Admin access required</h1>
        <p className="mt-2 text-sm text-slate-400">
          Only admin accounts can control the match simulation engine.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold text-white">
          <ShieldCheck className="h-7 w-7 text-pitch-400" /> Admin Simulation Console
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Server-side admin role required. Control the always-live demo match and verify real-time
          broadcasts across connected clients.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <div className="kb-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Simulator status</h2>
            <p className="text-xs text-slate-400">Singleton backend timer with MongoDB lease</p>
          </div>
          {loading ? (
            <Spinner label="Checking..." className="!py-0" />
          ) : (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                status?.running
                  ? 'bg-pitch-500/15 text-pitch-300'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {status?.running ? `Running · ${status.intervalMs}ms` : 'Paused'}
            </span>
          )}
        </div>
        <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-slate-400">Match</dt>
            <dd className="mt-0.5 font-mono text-slate-200">{status?.matchId || matchId}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Instance</dt>
            <dd className="mt-0.5 truncate font-mono text-slate-200">
              {status?.instanceId || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Started</dt>
            <dd className="mt-0.5 font-mono text-slate-200">
              {status?.startedAt ? new Date(status.startedAt).toLocaleTimeString() : '—'}
            </dd>
          </div>
        </dl>
      </div>

      <form onSubmit={handleControl} className="kb-card space-y-4 p-5">
        <h2 className="text-sm font-semibold text-white">Control simulation</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="admin-match" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Match ID
            </label>
            <input
              id="admin-match"
              value={matchId}
              onChange={(e) => setMatchId(e.target.value)}
              className="kb-input font-mono"
            />
          </div>
          <div>
            <label htmlFor="admin-count" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Balls to generate (step only)
            </label>
            <input
              id="admin-count"
              type="number"
              min={1}
              max={12}
              value={count}
              disabled={action !== 'step'}
              onChange={(e) => setCount(e.target.value)}
              className="kb-input disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-slate-300">Action</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ACTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setAction(id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-semibold transition ${
                  action === id
                    ? 'border-pitch-500 bg-pitch-500/15 text-pitch-300'
                    : 'border-white/10 bg-navy-950/50 text-slate-300 hover:border-white/25'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={busy} className="kb-btn-primary w-full">
          {busy ? 'Applying...' : `Run: ${action}`}
        </button>

        {result && (
          <div className="rounded-lg border border-pitch-500/30 bg-pitch-500/10 p-3 text-xs text-pitch-200">
            <p className="font-semibold">Action completed</p>
            <p className="mt-1 font-mono text-[12px]">{JSON.stringify(result)}</p>
          </div>
        )}

        <Link
          to={`/match/${matchId}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-pitch-400 hover:underline"
        >
          Open live match <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </form>
    </div>
  );
}
