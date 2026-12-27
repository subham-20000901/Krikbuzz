import { Link } from 'react-router-dom';

export default function LeagueLogo({ compact = false }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2 whitespace-nowrap sm:gap-3" aria-label="Krikbuzz Live — Home">
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center border border-lime-400/40 bg-[#0d1009]">
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          {/* Minimal league shield */}
          <path
            d="M20 2.5 35 7v12.5c0 9-6.3 15.2-15 18-8.7-2.8-15-9-15-18V7L20 2.5Z"
            fill="none"
            stroke="#B5FF35"
            strokeWidth="1.4"
          />
          {/* Crossed cricket bats */}
          <path d="M12.2 27.8 25.6 11.4" stroke="#B5FF35" strokeWidth="2.3" strokeLinecap="square" />
          <path d="M27.8 27.8 14.4 11.4" stroke="#B5FF35" strokeWidth="2.3" strokeLinecap="square" />
          <path d="M11.1 29 13.4 26.6M28.9 29 26.6 26.6" stroke="#B5FF35" strokeWidth="1.6" />
          {/* Red cricket ball */}
          <circle cx="20" cy="20.5" r="3.6" fill="#D62828" stroke="#050604" strokeWidth="0.8" />
          <path d="M18.4 18.2c1.2 1.4 1.8 3.4 1.4 4.9" stroke="#f5e6d3" strokeWidth="0.65" fill="none" />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block font-display text-[1.2rem] font-extrabold uppercase tracking-[0.04em] text-white sm:text-[1.75rem]">
          Krikbuzz <span className="text-lime-400">Live</span>
        </span>
        {!compact && (
          <span className="mt-1 hidden sm:block text-[11px] font-semibold uppercase tracking-[0.28em] text-[#6e7468]">
            Official Cricket League
          </span>
        )}
      </span>
    </Link>
  );
}
