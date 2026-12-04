/**
 * How a team's page reads (US-10, US-11), without React: its form, record and goal difference,
 * the order of its roster and its roles.
 */

export type MatchResult = 'WIN' | 'DRAW' | 'LOSS';

/** The letter of a result in the form strip: "V", "N", "D". */
export function formLetter(result: MatchResult): string {
  return { WIN: 'V', DRAW: 'N', LOSS: 'D' }[result];
}

/** The full word, read by screen readers and in the recent matches. */
export function resultWord(result: MatchResult): string {
  return { WIN: 'Victoire', DRAW: 'Nul', LOSS: 'Défaite' }[result];
}

export type Record = { wins?: number; draws?: number; losses?: number };

/** How many matches the record adds up. */
export function playedCount({ wins = 0, draws = 0, losses = 0 }: Record): number {
  return wins + draws + losses;
}

/** "3V · 1N · 2D"; null before the first match with a score. */
export function recordLine(record: Record): string | null {
  if (playedCount(record) === 0) return null;
  const { wins = 0, draws = 0, losses = 0 } = record;
  return `${wins}V · ${draws}N · ${losses}D`;
}

/** "+4", "−2", "0": the sign always shows, with a real minus. */
export function goalDifference(goalsFor = 0, goalsAgainst = 0): string {
  const difference = goalsFor - goalsAgainst;
  if (difference > 0) return `+${difference}`;
  if (difference < 0) return `−${-difference}`;
  return '0';
}

export type TeamRole = 'CAPTAIN' | 'MANAGER' | 'MEMBER';

/** The part of a member the roster reads. */
export type RosterMember = {
  playerId?: string;
  displayName?: string;
  role?: TeamRole;
  guest?: boolean;
};

/** "Capitaine", "Responsable", "Membre" (US-10). */
export function roleLabel(role: TeamRole | null | undefined): string {
  if (role === 'CAPTAIN') return 'Capitaine';
  if (role === 'MANAGER') return 'Responsable';
  return 'Membre';
}

/** The captain and the managers run the team: roster, invitations, crest, name, colour. */
export function manages(role: TeamRole | null | undefined): boolean {
  return role === 'CAPTAIN' || role === 'MANAGER';
}

/** The captain, then the managers, then the players, then the guests; by name in each group. */
export function sortRoster<T extends RosterMember>(members: readonly T[]): T[] {
  const rank = (member: RosterMember) =>
    member.role === 'CAPTAIN' ? 0 : member.role === 'MANAGER' ? 1 : member.guest ? 3 : 2;
  return [...members].sort(
    (a, b) => rank(a) - rank(b) || (a.displayName ?? '').localeCompare(b.displayName ?? '', 'fr'),
  );
}

/** How many managers the team has, the captain left out. */
export function managerCount(members: readonly RosterMember[]): number {
  return members.filter((member) => member.role === 'MANAGER').length;
}

const DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

/** "20 nov.", in the player's time zone. */
export function matchDay(playedAt: string | null | undefined): string {
  return playedAt ? DAY.format(new Date(playedAt)) : '';
}

/**
 * "Mes équipes" in two groups: the teams the player runs (captain or manager) and the ones they
 * play in, each in the order the API gives.
 */
export function splitByRole<T extends { myRole?: TeamRole }>(
  teams: readonly T[],
): { managed: T[]; played: T[] } {
  return {
    managed: teams.filter((team) => manages(team.myRole)),
    played: teams.filter((team) => !manages(team.myRole)),
  };
}
