
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RefreshCw } from 'lucide-react';

import ErrorBanner from '../components/common/ErrorBanner';
import Spinner from '../components/common/Spinner';

import FeaturedTeams from '../components/home/FeaturedTeams';
import HeroSection from '../components/home/HeroSection';
import MatchCard from '../components/home/MatchCard';
import PromoSection from '../components/home/PromoSection';
import SidebarLeaderboard from '../components/home/SidebarLeaderboard';

import { fetchLeaderboard } from '../features/leaderboard/leaderboardSlice';
import { fetchMatches } from '../features/matches/matchesSlice';

import { groupMatchesByStatus } from '../utils/matchPresentation';

import {
  buildFeaturedTeams,
  buildFixtureCards,
  buildTeamStandings,
} from '../utils/leagueData';

export default function Home() {
  const dispatch = useDispatch();

  const { list, listStatus, listError } = useSelector(
    (state) => state.matches
  );

  const { entries: fanStandings } = useSelector(
    (state) => state.leaderboard
  );

  useEffect(() => {
    dispatch(fetchMatches());
    dispatch(fetchLeaderboard('demo'));
  }, [dispatch]);

  const groups = groupMatchesByStatus(list);

  const primaryMatchId =
    groups.live[0]?.match.matchId ||
    list[0]?.matchId ||
    'demo';

  const fixtures = buildFixtureCards(list);
  const featuredTeams = buildFeaturedTeams(list);
  const teamStandings = buildTeamStandings(list);

  const topFan = fanStandings[0] || null;

  const isLoading =
    (listStatus === 'idle' || listStatus === 'loading') &&
    list.length === 0;

  const handleRefresh = () => {
    dispatch(fetchMatches());
    dispatch(fetchLeaderboard(primaryMatchId));
  };

  return (
    <main className="min-h-screen w-full min-w-0 overflow-x-clip bg-ink text-white">

      {/* HERO */}
      <HeroSection liveMatch={groups.live[0] || null} />

      {/* MAIN HOMEPAGE LAYOUT */}
      <div className="grid w-full min-w-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] 2xl:grid-cols-[minmax(0,1fr)_380px]">

        {/* LEFT CONTENT COLUMN */}
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:border-r lg:border-line">

          {/* MATCH CENTRE */}
          <section
            id="schedule"
            className="order-1 kb-gutter min-w-0 scroll-mt-24 border-b border-line py-6 sm:py-7 lg:order-none lg:border-b-0 lg:py-8"
          >

            {/* SECTION HEADING */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">

              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lime-400" />

                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-lime-400">
                    Live Cricket · Match Centre
                  </p>
                </div>

                <h2 className="font-display text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
                  Matches
                </h2>

                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                  Follow live action, upcoming fixtures and match results.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={listStatus === 'loading'}
                title="Refresh matches and leaderboard"
                className="inline-flex shrink-0 items-center gap-2 rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-300 transition duration-200 hover:border-lime-400/50 hover:text-lime-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
              >
                <RefreshCw
                  size={13}
                  className={listStatus === 'loading' ? 'animate-spin' : ''}
                  aria-hidden="true"
                />
                Refresh
              </button>

            </div>

            {/* ERROR */}
            <ErrorBanner message={listError} />

            {/* MATCHES - EXISTING DESIGN PRESERVED */}
            {isLoading ? (

              <div className="min-h-[180px] border border-line bg-surface">
                <Spinner label="Loading matches..." />
              </div>

            ) : fixtures.length > 0 ? (

              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {fixtures.map((card) => (
                  <MatchCard
                    key={card.key}
                    card={card}
                  />
                ))}
              </div>

            ) : (

              <div className="rounded-lg border border-dashed border-line bg-surface/50 px-4 py-8 text-center sm:px-5 sm:py-10">

                <p className="font-display text-base font-bold uppercase text-slate-300 sm:text-lg">
                  No Matches Available
                </p>

                <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
                  There are no matches to display right now. Please check again later.
                </p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={listStatus === 'loading'}
                  className="mt-4 text-[11px] font-bold uppercase tracking-wider text-lime-400 transition hover:text-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
                >
                  Refresh Matches
                </button>

              </div>

            )}

          </section>

          {/* CRICKET EXPERIENCE */}
          <div className="order-3 min-w-0 lg:order-none">
            <PromoSection />
          </div>

        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="order-2 kb-gutter min-w-0 space-y-5 bg-[#080a07] py-6 sm:py-7 lg:order-none lg:space-y-6 lg:py-8">

          <FeaturedTeams
            teams={featuredTeams}
            matchId={primaryMatchId}
          />

          <div className="border-t border-line pt-5 lg:pt-6">
            <SidebarLeaderboard
              standings={teamStandings}
              topFan={topFan}
            />
          </div>

        </aside>

      </div>

    </main>
  );
}
