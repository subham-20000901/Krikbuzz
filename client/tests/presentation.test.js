import { describe, expect, it } from 'vitest';
import { getTeamInitials, getTeamSlug, resolveTeam } from '../src/utils/teamLogos';
import { formatCountdown, getMatchPresentation, groupMatchesByStatus } from '../src/utils/matchPresentation';

describe('team logo mapping', () => {
  it('maps international teams by name and short code to the correct crest', () => {
    expect(getTeamSlug({ name: 'India', shortName: 'IND' })).toBe('india');
    expect(getTeamSlug({ name: 'Australia', shortName: 'AUS' })).toBe('australia');
    expect(getTeamSlug({ name: 'South Africa', shortName: 'RSA' })).toBe('south-africa');
    expect(resolveTeam({ name: 'New Zealand', shortName: 'NZ' }).localLogo).toBe('/logos/new-zealand.svg');
    expect(getTeamSlug({ name: 'Pakistan', shortName: 'PAK' })).toBe('pakistan');
    expect(getTeamSlug({ name: 'England', shortName: 'ENG' })).toBe('england');
  });

  it('maps IPL franchises including historical aliases', () => {
    expect(getTeamSlug({ name: 'Mumbai Indians', shortName: 'MI' })).toBe('mumbai-indians');
    expect(getTeamSlug({ name: 'Chennai Super Kings', shortName: 'CSK' })).toBe('chennai-super-kings');
    expect(getTeamSlug({ name: 'Royal Challengers Bangalore', shortName: 'RCB' })).toBe('royal-challengers-bengaluru');
    expect(getTeamSlug({ name: 'Kings XI Punjab', shortName: 'KXIP' })).toBe('punjab-kings');
    expect(getTeamSlug({ name: 'Delhi Daredevils', shortName: 'DD' })).toBe('delhi-capitals');
  });

  it('prefers API logo URLs and falls back to initials for unknown teams', () => {
    const withUrl = resolveTeam({ name: 'India', shortName: 'IND', logo: 'https://example.com/ind.png' });
    expect(withUrl.logoUrl).toBe('https://example.com/ind.png');
    expect(withUrl.localLogo).toBe('/logos/india.svg');

    const unknown = resolveTeam({ name: 'Krikbuzz XI', shortName: 'KBX' });
    expect(unknown.localLogo).toBeNull();
    expect(unknown.initials).toBe('KBX');
    expect(getTeamInitials('Mumbai Indians')).toBe('MI');
  });
});

describe('match presentation', () => {
  const liveMatch = {
    matchId: 'demo',
    title: 'India vs Australia',
    venue: 'Krikbuzz Live Arena',
    status: 'live',
    teams: [
      { name: 'India', shortName: 'IND' },
      { name: 'Australia', shortName: 'AUS' },
    ],
    innings: 2,
    oversLimit: 20,
    runs: 120,
    wickets: 4,
    runRate: 8.57,
    scoreboard: [
      { innings: 1, battingTeam: 'India', runs: 185, wickets: 6, legalBalls: 120, runRate: 9.25 },
      { innings: 2, battingTeam: 'Australia', runs: 120, wickets: 4, legalBalls: 84, runRate: 8.57, extras: 3 },
    ],
  };

  it('derives both team scores, target and required run rate from scoreboard data', () => {
    const p = getMatchPresentation(liveMatch);
    expect(p.teams[0].runs).toBe(185);
    expect(p.teams[0].wickets).toBe(6);
    expect(p.teams[0].overs).toBe('20.0');
    expect(p.teams[1].runs).toBe(120);
    expect(p.teams[1].batting).toBe(true);
    expect(p.target).toBe(186);
    expect(p.needed).toBe(66);
    expect(p.remainingBalls).toBe(36);
    expect(p.requiredRunRate.toFixed(2)).toBe('11.00');
    expect(p.situation).toContain('Need 66 off 36 balls');
  });

  it('groups matches by status and never invents results or schedules', () => {
    const upcoming = { ...liveMatch, matchId: 'u1', status: 'upcoming', scoreboard: [] };
    const completed = {
      ...liveMatch,
      matchId: 'c1',
      status: 'completed',
      result: 'India won by 12 runs',
      scoreboard: [liveMatch.scoreboard[0]],
    };
    const groups = groupMatchesByStatus([liveMatch, upcoming, completed]);
    expect(groups.live).toHaveLength(1);
    expect(groups.upcoming).toHaveLength(1);
    expect(groups.completed).toHaveLength(1);
    expect(groups.upcoming[0].situation).toBe('Schedule to be announced');
    expect(groups.completed[0].situation).toBe('India won by 12 runs');
    expect(formatCountdown(null)).toBe('');
  });
});
