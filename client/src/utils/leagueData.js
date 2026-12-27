
import { formatScheduled, getMatchPresentation } from './matchPresentation';
import { resolveTeam } from './teamLogos';

export const HERO_IMAGE = '/images/hero-gear.jpg';
export const STADIUM_IMAGE = '/images/stadium-night.jpg';

export const NAV_ITEMS = [
  { id: 'matches', label: 'Matches', to: '/' },
  { id: 'leaderboard', label: 'Leaderboard', to: '/leaderboard' },
];

function formatMatchDateTime(match, presentation) {
  if (presentation.scheduledAt) {
    const formatted = formatScheduled(presentation.scheduledAt);
    if (formatted) return formatted;
  }

  const raw = match.createdAt || match.updatedAt;

  if (raw) {
    const date = new Date(raw);

    if (!Number.isNaN(date.getTime())) {
      const day = date.toLocaleDateString([], {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });

      const time = date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      return `${day} · ${time}`;
    }
  }

  return 'Schedule to be announced';
}

export function buildFixtureCards(matches = []) {
  const presentations = matches
    .map(getMatchPresentation)
    .filter((presentation) => (
      presentation &&
      presentation.match &&
      presentation.match.matchId &&
      presentation.teams.length >= 2
    ));

  const upcoming = presentations
    .filter((presentation) => presentation.status === 'upcoming')
    .sort((a, b) => {
      const aTime = a.scheduledAt ? Date.parse(a.scheduledAt) : Infinity;
      const bTime = b.scheduledAt ? Date.parse(b.scheduledAt) : Infinity;
      return aTime - bTime;
    });

  const ordered = [
    ...presentations.filter((presentation) => presentation.status === 'live'),
    ...upcoming,
    ...presentations.filter((presentation) => presentation.status === 'completed'),
  ];

  return ordered.map((presentation) => {
    const match = presentation.match;

    return {
      key: `api-${match.matchId}`,
      matchId: match.matchId,
      teamA: presentation.teams[0],
      teamB: presentation.teams[1],
      status: presentation.status,
      demoFixture: Boolean(match.demoFixture),
      dateTime: formatMatchDateTime(match, presentation),
      venue: presentation.venue || 'Venue not announced',
      situation: presentation.situation || '',
      scoreboard: Array.isArray(match.scoreboard)
        ? match.scoreboard
        : [],
      result: match.result || match.outcome || '',
    };
  });
}

export function buildFeaturedTeams(matches = []) {
  const seen = new Set();
  const teams = [];

  for (const match of matches) {
    for (const team of match.teams || []) {
      const resolved = resolveTeam(team);

      if (!resolved.localLogo && !resolved.logoUrl) continue;

      const key = resolved.name.toLowerCase();

      if (seen.has(key)) continue;

      seen.add(key);
      teams.push(resolved);
    }
  }

  return teams.slice(0, 6);
}

export function buildTeamStandings(matches = []) {
  const byTeam = new Map();

  const keyFor = (team) =>
    String(team?.name || '').trim().toLowerCase();

  for (const match of matches) {
    const teams = Array.isArray(match.teams) ? match.teams : [];

    const scoreboard = Array.isArray(match.scoreboard)
      ? match.scoreboard
      : [];

    const resultText = String(match.result || match.outcome || '')
      .trim()
      .toLowerCase();

    for (const team of teams) {
      const key = keyFor(team);
      if (!key) continue;

      if (!byTeam.has(key)) {
        byTeam.set(key, {
          ...resolveTeam(team),
          played: 0,
          runs: 0,
          wins: 0,
          points: 0,
          live: false,
        });
      }

      const row = byTeam.get(key);

      // Upcoming matches are not counted as played.
      if (match.status !== 'upcoming') {
        row.played += 1;
      }

      if (match.status === 'live') {
        row.live = true;
      }

      if (
        match.status === 'completed' &&
        resultText.startsWith(key)
      ) {
        row.wins += 1;
        row.points += 2;
      }

      for (const innings of scoreboard) {
        if (
          String(innings.battingTeam || '').trim().toLowerCase() === key
        ) {
          row.runs += Number(innings.runs) || 0;
        }
      }
    }
  }

  return Array.from(byTeam.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.runs - a.runs ||
      a.name.localeCompare(b.name)
  );
}
