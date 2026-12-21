/**
 * #193: the history of "Mes matchs" narrowed to one of my teams or one place, besides the filter
 * by result. Pure, without React.
 */
import { sideLabel } from './matchDisplay';

type SideLike = { name?: string | null; teamId?: string | null };

type MatchLike = {
  mySide?: 'A' | 'B' | null;
  sideA?: SideLike | null;
  sideB?: SideLike | null;
  location?: string | null;
};

/** `all`, or a team's id, or `none` for the matches played without a team. */
export type TeamScope = string;
/** `all`, or a place as `placeKey` writes it, or `none` for the matches without a place. */
export type PlaceScope = string;

export type Scope = { team: TeamScope; place: PlaceScope };

export const ALL_SCOPE: Scope = { team: 'all', place: 'all' };

export type ScopeOption = { value: string; label: string; detail: string };

/** The team I played for in the match, with the name of my side; null without one. */
export function myTeam(match: MatchLike): { id: string; name: string } | null {
  if (!match.mySide) return null;
  const side = match.mySide === 'A' ? match.sideA : match.sideB;
  return side?.teamId ? { id: side.teamId, name: sideLabel(side.name, match.mySide) } : null;
}

/**
 * A place as one key, whatever its case or spaces: "Le Five, Créteil" and "le five,  créteil"
 * are the same place. A centre of the list is always written the same (#89).
 */
export function placeKey(location: string | null | undefined): string {
  return (location ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr-FR');
}

export function inScope(match: MatchLike, scope: Scope): boolean {
  const team = myTeam(match)?.id ?? 'none';
  const place = placeKey(match.location) || 'none';
  return (
    (scope.team === 'all' || scope.team === team) &&
    (scope.place === 'all' || scope.place === place)
  );
}

/**
 * The choices of one filter, the most played first, each with how many matches: `all` and then
 * the values; "Sans équipe" or "Sans lieu" last. Empty when there is only one value: no filter
 * to offer.
 */
function options(
  values: readonly { key: string; label: string }[],
  all: string,
  none: string,
): ScopeOption[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const { key, label } of values) {
    const entry = counts.get(key);
    if (entry) entry.count += 1;
    else counts.set(key, { label: key === 'none' ? none : label, count: 1 });
  }
  if (counts.size < 2) return [];
  const sorted = [...counts.entries()].sort(([a, x], [b, y]) =>
    a === 'none' ? 1 : b === 'none' ? -1 : y.count - x.count || x.label.localeCompare(y.label),
  );
  return [
    { value: 'all', label: all, detail: String(values.length) },
    ...sorted.map(([value, { label, count }]) => ({ value, label, detail: String(count) })),
  ];
}

/** "Toutes les équipes", then each team I played for; nothing when all my matches share one. */
export function teamOptions(matches: readonly MatchLike[]): ScopeOption[] {
  return options(
    matches.map((match) => {
      const team = myTeam(match);
      return team ? { key: team.id, label: team.name } : { key: 'none', label: '' };
    }),
    'Toutes les équipes',
    'Sans équipe',
  );
}

/** "Tous les lieux", then each place, as first written; nothing when all my matches share one. */
export function placeOptions(matches: readonly MatchLike[]): ScopeOption[] {
  return options(
    matches.map((match) => {
      const key = placeKey(match.location);
      return key
        ? { key, label: match.location!.trim().replace(/\s+/g, ' ') }
        : { key: 'none', label: '' };
    }),
    'Tous les lieux',
    'Sans lieu',
  );
}
