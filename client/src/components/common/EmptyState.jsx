export default function EmptyState({ title, description, icon: Icon = null, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-navy-950/30 px-5 py-7 text-center ${className}`}>
      {Icon && (
        <span className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-slate-400">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <p className="text-sm font-semibold text-slate-200">{title}</p>
      {description && <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">{description}</p>}
    </div>
  );
}
