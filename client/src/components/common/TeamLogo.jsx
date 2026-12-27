import { useEffect, useMemo, useState } from 'react';
import { resolveTeam } from '../../utils/teamLogos';

const SIZE_CLASSES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-[12px]',
  md: 'h-12 w-12 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-16 w-16 text-lg sm:h-20 sm:w-20 sm:text-xl',
};

/**
 * Renders the correct crest for a team using the deterministic logo map.
 * API-provided logo URLs take priority; any load failure gracefully steps down
 * to the local crest and finally to the team's initials (never a broken image).
 */
export default function TeamLogo({ team, size = 'md', className = '' }) {
  const resolved = useMemo(
    () => (team && 'localLogo' in team ? team : resolveTeam(team)),
    [team]
  );
  const [failedSrc, setFailedSrc] = useState(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [resolved.logoUrl, resolved.localLogo]);

  const src =
    resolved.logoUrl && failedSrc !== resolved.logoUrl
      ? resolved.logoUrl
      : resolved.localLogo && failedSrc !== resolved.localLogo
        ? resolved.localLogo
        : null;

  const dimension = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[3px] border border-line bg-[#0d0f0b] shadow-sm ${dimension} ${className}`}
      title={resolved.name}
      aria-label={`${resolved.name} logo`}
    >
      {src ? (
        <img
          src={src}
          alt={`${resolved.name} logo`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="h-[86%] w-[86%] object-contain"
        />
      ) : (
        <span className="font-display font-extrabold tracking-wide text-slate-200">
          {resolved.initials}
        </span>
      )}
    </span>
  );
}
