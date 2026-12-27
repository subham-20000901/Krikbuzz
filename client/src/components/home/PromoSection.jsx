
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  MessageSquareText,
  Radio,
  Sparkles,
  Activity,
} from 'lucide-react';
import { STADIUM_IMAGE } from '../../utils/leagueData';

const HIGHLIGHTS = [
  {
    icon: Radio,
    title: 'Live Scores',
    desc: 'Follow every run, wicket and over in real time.',
  },
  {
    icon: MessageSquareText,
    title: 'Ball-by-Ball',
    desc: 'Stay connected with every moment of the match.',
  },
  {
    icon: Sparkles,
    title: 'AI Match Insights',
    desc: 'Get match insights and ask questions with AI.',
  },
];

export default function PromoSection() {
  return (
    <section
      id="about"
      className="scroll-mt-20 grid grid-cols-1 overflow-hidden border-t border-line lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]"
    >
      {/* Stadium experience */}
      <div className="relative min-h-[320px] overflow-hidden border-b border-line sm:min-h-[340px] lg:min-h-[360px] lg:border-b-0 lg:border-r">
        <img
          src={STADIUM_IMAGE}
          alt="Floodlit cricket stadium at night"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-75 [filter:saturate(0.8)_contrast(1.1)]"
          loading="lazy"
          decoding="async"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#080b08] via-[#080b08]/80 to-[#080b08]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080b08] via-transparent to-[#080b08]/30" />

        <div className="kb-gutter relative z-10 flex h-full flex-col justify-center py-8 sm:py-10">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-lime-400" />

            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-lime-400">
              The Cricket Experience
            </p>
          </div>

          <h2 className="mt-4 max-w-xl font-display text-[clamp(2.25rem,5vw,3.75rem)] font-black uppercase leading-[0.92] tracking-tight text-white sm:mt-5">
            Never Miss
            <br />
            <span className="italic text-lime-400">A Moment.</span>
          </h2>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            From the first ball to the final wicket, stay connected to
            everything happening on the cricket field.
          </p>

          <div className="mt-7 grid max-w-2xl grid-cols-1 gap-5 border-t border-white/15 pt-5 sm:grid-cols-3 sm:gap-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
              <div key={title}>
                <Icon size={19} className="text-lime-400" aria-hidden="true" />

                <h3 className="mt-3 font-display text-sm font-bold uppercase tracking-wide text-white">
                  {title}
                </h3>

                <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Match centre CTA */}
      <div className="kb-gutter flex flex-col justify-center bg-surface py-8 sm:py-9 lg:py-10">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={15} className="text-lime-400" />

            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-lime-400">
              Your Match Centre
            </p>
          </div>

          <h3 className="mt-5 font-display text-[2rem] font-black uppercase leading-[0.95] tracking-tight text-white sm:text-[2.25rem]">
            Cricket.
            <br />
            <span className="italic text-lime-400">Live & Closer.</span>
          </h3>

          <p className="mt-4 max-w-sm text-xs leading-[1.8] text-slate-400">
            Follow live matches, explore detailed commentary and discover
            insights with AI-powered match assistance.
          </p>
        </div>

        <Link
          to="/#schedule"
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-md bg-lime-400 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#080b07] transition hover:bg-lime-300 sm:max-w-xs lg:max-w-none"
        >
          Explore Matches
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
