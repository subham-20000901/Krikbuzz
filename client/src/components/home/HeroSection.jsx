
import { Link } from 'react-router-dom';
import { ArrowRight, Radio } from 'lucide-react';
import { HERO_IMAGE } from '../../utils/leagueData';

export default function HeroSection({ liveMatch }) {
  const matchId = liveMatch?.match?.matchId;

  return (
    <section className="relative isolate min-h-[320px] w-full overflow-hidden border-b border-line bg-[#080a07] sm:min-h-[350px] lg:min-h-[390px] xl:min-h-[420px]">

      {/* Background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_48%,rgba(163,230,53,0.16),transparent_55%)]"
      />

      {/* Cricket background image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sm:left-[16%] lg:left-[24%] xl:left-[28%]"
      >
        <img
          src={HERO_IMAGE}
          alt=""
          className="h-full w-full object-cover object-[68%_center] opacity-45 sm:object-[65%_center] sm:opacity-70 lg:object-right lg:opacity-90"
          loading="eager"
          fetchPriority="high"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#080a07] via-[#080a07]/85 to-[#080a07]/20 sm:to-transparent" />

        <div className="absolute inset-0 bg-gradient-to-t from-[#080a07] via-transparent to-[#080a07]/35" />
      </div>

      {/* Decorative glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-lime-400/10 blur-[100px] sm:h-80 sm:w-80 sm:blur-[110px]"
      />

      {/* Hero content */}
      <div className="kb-gutter relative z-10 flex min-h-[320px] items-center py-7 sm:min-h-[350px] sm:py-8 lg:min-h-[390px] lg:py-9 xl:min-h-[420px]">

        <div className="w-full max-w-[620px]">

          {/* Eyebrow */}
          <div className="mb-5 flex items-center gap-3 sm:mb-6">
            <span className="h-[2px] w-7 shrink-0 bg-lime-400 sm:w-10" />

            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime-400 sm:text-[11px] sm:tracking-[0.28em] md:text-xs">
              KRIKBUZZ LIVE · YOUR MATCH CENTRE
            </p>
          </div>

          {/* Heading */}
          <h1 className="kb-heading max-w-[620px] text-[clamp(2.75rem,7vw,5rem)] leading-[0.88] tracking-[-0.045em]">
            FOLLOW
            <br />
            <span className="text-white">EVERY</span>
            <br />
            <span className="italic text-lime-400">BALL.</span>
          </h1>

          {/* Description */}
          <p className="mt-4 max-w-[440px] text-xs leading-6 text-[#b0b5a9] sm:mt-5 sm:text-sm sm:leading-7">
            Stay connected to every moment of the game.
            Follow live scores, track ball-by-ball commentary
            and get closer to the action with AI-powered match insights.
          </p>

          {/* CTA buttons */}
          <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6 sm:gap-4">

            <Link
              to="/#schedule"
              className="group inline-flex min-h-11 items-center justify-center gap-2 bg-lime-400 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#080a07] transition duration-300 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080a07] sm:gap-3 sm:px-7 sm:py-3.5 sm:text-xs"
            >
              Explore Matches

              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>

            {matchId && (
              <Link
                to={`/match/${matchId}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 border border-white/20 bg-white/5 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur-sm transition hover:border-lime-400 hover:text-lime-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 sm:gap-3 sm:px-7 sm:py-3.5 sm:text-xs"
              >
                <Radio className="h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                Watch Live
              </Link>
            )}

          </div>

          {/* Live match indicator */}
          {matchId && (
            <Link
              to={`/match/${matchId}`}
              className="mt-5 inline-flex max-w-full items-center gap-2 border-l-2 border-lime-400 pl-3 transition hover:border-white sm:mt-6 sm:gap-3 sm:pl-4"
            >
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-60" />

                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lime-400" />
              </span>

              <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.12em] text-lime-400 sm:tracking-[0.15em]">
                Live Now
              </span>

              <span className="truncate text-[11px] text-[#b0b5a9] sm:text-xs">
                {liveMatch.title}
                {liveMatch.situation ? ` · ${liveMatch.situation}` : ''}
              </span>
            </Link>
          )}

        </div>
      </div>

      {/* Bottom decorative line */}
      <div className="absolute bottom-0 left-0 h-[2px] w-1/3 bg-lime-400" />

    </section>
  );
}
