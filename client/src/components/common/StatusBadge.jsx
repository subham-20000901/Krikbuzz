const TONES = {
  live: 'bg-pitch-500/15 text-pitch-300 ring-1 ring-pitch-500/25',
  upcoming: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/25',
  completed: 'bg-white/[0.06] text-slate-300 ring-1 ring-white/10',
  reconnecting: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/25',
};

const DOT_TONES = {
  live: 'bg-pitch-400 animate-pulse',
  upcoming: 'bg-sky-400',
  completed: 'bg-slate-400',
  reconnecting: 'bg-amber-400',
};

export default function StatusBadge({ connected, label, status }) {
  const kind = status || (connected ? 'live' : 'reconnecting');
  const tone = TONES[kind] || TONES.reconnecting;
  const dot = DOT_TONES[kind] || DOT_TONES.reconnecting;
  const text = label || (kind === 'live' ? 'Live' : kind === 'reconnecting' ? 'Reconnecting' : kind);

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${tone}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {text}
    </span>
  );
}
