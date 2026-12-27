import { formatOvers } from './format';
import { resolveTeam } from './teamLogos';

const STATUSES = new Set(['upcoming', 'live', 'completed']);

function parseScheduledDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatScheduled(value) {
  const date = parseScheduledDate(value);
  if (!date) return '';
  const day = date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}

export function formatCountdown(value, now = Date.now()) {
  const date = parseScheduledDate(value);
  if (!date) return '';
  const diff = date.getTime() - now;
  if (diff <= 0) return 'Starting now';
  const minutes = Math.floor(diff / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `Starts in ${days}d ${hours}h`;
  if (hours > 0) return `Starts in ${hours}h ${mins}m`;
  if (mins > 0) return `Starts in ${mins}m`;
  return 'Starting soon';
}

function teamsFromTitle(title) {
  const parts = String(title || '').split(/\s+vs\.?\s+/i);
  if (parts.length !== 2) return [];
  return parts.map((name) => resolveTeam(name.trim()));
}

/**
 * Builds a complete, display-ready view of a match strictly from API fields.
 * Optional richer fields (series, scheduledAt, result, team.logo) are honoured
 * when present and never fabricated when absent.
 */
export function getMatchPresentation(match) {
  if (!match) return null;

  const scoreboard = Array.isArray(match.scoreboard) ? match.scoreboard : [];
  const active = scoreboard[scoreboard.length - 1] || null;
  const firstInnings = scoreboard[0] || null;
  const status = STATUSES.has(match.status) ? match.status : 'live';
  const oversLimit = Number(match.oversLimit) || 20;
  const teams = (Array.isArray(match.teams) && match.teams.length
    ? match.teams
    : teamsFromTitle(match.title)
  ).map(resolveTeam);

  const inningsForTeam = (team) => {
    if (!team) return null;
    const entries = scoreboard.filter(
      (s) =>
        s.battingTeam === team.name ||
        s.battingTeam === team.shortName ||
        s.battingTeam === team.initials
    );
    return entries[entries.length - 1] || null;
  };

  const teamRows = teams.map((team) => {
    const innings = inningsForTeam(team);
    return {
      ...team,
      runs: innings ? innings.runs : null,
      wickets: innings ? innings.wickets : null,
      overs: innings ? formatOvers(innings.legalBalls) : null,
      runRate: innings ? innings.runRate : null,
      batting: Boolean(active && active.battingTeam === team.name),
    };
  });

  const chasing = status !== 'upcoming' && active && firstInnings && active.innings >= 2;
  const target = chasing ? firstInnings.runs + 1 : null;
  const needed = target !== null ? Math.max(0, target - (active.runs || 0)) : null;
  const remainingBalls = Math.max(0, oversLimit * 6 - (active?.legalBalls || 0));
  const requiredRunRate =
    needed !== null && remainingBalls > 0 ? needed / (remainingBalls / 6) : null;

  const runRate = Number(active?.runRate ?? match.runRate ?? 0) || 0;
  const innings = active?.innings ?? match.innings ?? 1;
  const overs = formatOvers(active?.legalBalls ?? 0);
  const result = match.result || match.outcome || null;
  const scheduledAt = match.scheduledAt || match.startTime || match.date || null;

  let situation = '';
  if (status === 'upcoming') {
    situation = formatScheduled(scheduledAt) || 'Schedule to be announced';
  } else if (status === 'completed') {
    situation = result || 'Match completed';
  } else if (target !== null) {
    const chase = `Need ${needed} off ${remainingBalls} balls`;
    const rrr = requiredRunRate !== null ? ` · RRR ${requiredRunRate.toFixed(2)}` : '';
    situation = `${chase}${rrr}`;
  } else {
    situation = `CRR ${runRate.toFixed(2)} · ${overs} ov`;
  }

  return {
    match,
    status,
    title: match.title || teamRows.map((t) => t.name).join(' vs '),
    venue: match.venue || '',
    series: match.series || match.competition || match.tournament || null,
    matchNumber: match.matchNumber || match.matchNo || null,
    format: match.format || (oversLimit === 20 ? 'T20' : oversLimit === 50 ? 'ODI' : `${oversLimit} OVERS`),
    scheduledAt,
    result,
    oversLimit,
    innings,
    active,
    firstInnings,
    teams: teamRows,
    runs: match.runs ?? active?.runs ?? 0,
    wickets: match.wickets ?? active?.wickets ?? 0,
    runRate,
    overs,
    target,
    needed,
    remainingBalls,
    requiredRunRate,
    situation,
  };
}

export function groupMatchesByStatus(matches = []) {
  const groups = { live: [], upcoming: [], completed: [] };
  for (const match of matches) {
    const status = STATUSES.has(match.status) ? match.status : 'live';
    groups[status].push(getMatchPresentation(match));
  }
  return groups;
}
