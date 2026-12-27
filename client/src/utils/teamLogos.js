/**
 * Deterministic team-logo mapping.
 *
 * API match documents provide `teams: [{ name, shortName }]` but no logo URLs.
 * We resolve each team from its canonical name or short code to a locally hosted
 * crest so logos never depend on an external CDN or break offline. If the API
 * later supplies `team.logo` / `team.logoUrl`, that URL takes precedence and the
 * TeamLogo component falls back to the mapped crest (then initials) on error.
 */

const NAME_TO_SLUG = {
  // International teams
  india: 'india',
  'team india': 'india',
  australia: 'australia',
  'team australia': 'australia',
  england: 'england',
  pakistan: 'pakistan',
  'south africa': 'south-africa',
  'new zealand': 'new-zealand',
  'sri lanka': 'sri-lanka',
  bangladesh: 'bangladesh',
  afghanistan: 'afghanistan',
  'west indies': 'west-indies',
  ireland: 'ireland',
  zimbabwe: 'zimbabwe',
  netherlands: 'netherlands',
  scotland: 'scotland',
  nepal: 'nepal',
  'united states': 'united-states',
  'united states of america': 'united-states',
  usa: 'united-states',
  canada: 'canada',
  'united arab emirates': 'united-arab-emirates',
  uae: 'united-arab-emirates',
  namibia: 'namibia',
  oman: 'oman',
  'papua new guinea': 'papua-new-guinea',
  // IPL franchises
  'mumbai indians': 'mumbai-indians',
  'chennai super kings': 'chennai-super-kings',
  'royal challengers bengaluru': 'royal-challengers-bengaluru',
  'royal challengers bangalore': 'royal-challengers-bengaluru',
  'kolkata knight riders': 'kolkata-knight-riders',
  'sunrisers hyderabad': 'sunrisers-hyderabad',
  'delhi capitals': 'delhi-capitals',
  'delhi daredevils': 'delhi-capitals',
  'rajasthan royals': 'rajasthan-royals',
  'punjab kings': 'punjab-kings',
  'kings xi punjab': 'punjab-kings',
  'gujarat titans': 'gujarat-titans',
  'lucknow super giants': 'lucknow-super-giants',
};

const CODE_TO_SLUG = {
  IND: 'india',
  AUS: 'australia',
  ENG: 'england',
  PAK: 'pakistan',
  RSA: 'south-africa',
  SA: 'south-africa',
  NZ: 'new-zealand',
  NZL: 'new-zealand',
  SL: 'sri-lanka',
  BAN: 'bangladesh',
  BD: 'bangladesh',
  AFG: 'afghanistan',
  WI: 'west-indies',
  WIN: 'west-indies',
  IRL: 'ireland',
  ZIM: 'zimbabwe',
  NED: 'netherlands',
  SCO: 'scotland',
  NEP: 'nepal',
  USA: 'united-states',
  CAN: 'canada',
  UAE: 'united-arab-emirates',
  NAM: 'namibia',
  OMA: 'oman',
  PNG: 'papua-new-guinea',
  MI: 'mumbai-indians',
  CSK: 'chennai-super-kings',
  RCB: 'royal-challengers-bengaluru',
  KKR: 'kolkata-knight-riders',
  SRH: 'sunrisers-hyderabad',
  DC: 'delhi-capitals',
  DD: 'delhi-capitals',
  RR: 'rajasthan-royals',
  PBKS: 'punjab-kings',
  KXIP: 'punjab-kings',
  GT: 'gujarat-titans',
  LSG: 'lucknow-super-giants',
};

const normalize = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function getTeamInitials(name, shortName) {
  const code = String(shortName || '').trim().toUpperCase();
  if (code && code.length <= 5 && /^[A-Z0-9]+$/.test(code)) return code;
  const words = normalize(name).split(' ').filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.map((word) => word[0]).join('').slice(0, 4).toUpperCase();
}

export function getTeamSlug(team) {
  if (!team) return null;
  const name = normalize(typeof team === 'string' ? team : team.name);
  if (NAME_TO_SLUG[name]) return NAME_TO_SLUG[name];

  const code = String(team.shortName || team.code || '')
    .trim()
    .toUpperCase();
  if (CODE_TO_SLUG[code]) return CODE_TO_SLUG[code];

  // Fallback: first word of a compound name (e.g. "India A" -> "India").
  const firstWord = name.split(' ')[0];
  return NAME_TO_SLUG[firstWord] || null;
}

export function resolveTeam(team) {
  const value = typeof team === 'string' ? { name: team } : team || {};
  const slug = getTeamSlug(value);
  const name = value.name || value.shortName || 'Unknown team';
  const shortName = value.shortName || value.code || getTeamInitials(name);

  return {
    name,
    shortName,
    initials: getTeamInitials(name, shortName),
    logoUrl: value.logo || value.logoUrl || null,
    localLogo: slug ? `/logos/${slug}.svg` : null,
  };
}
