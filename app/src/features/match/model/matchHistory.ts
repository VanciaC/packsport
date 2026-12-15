/**
 * "Mes matchs", sorted out (fix front): the matches grouped by month, the latest first, each month
 * with its record, and a filter by result. Pure, without React.
 */
import { outcome } from './matchDisplay';

/** What the list shows: every match, those still without a score, or one result. */
export type HistoryFilter = 'all' | 'pending' | 'win' | 'draw' | 'loss';

type MatchLike = {
  playedAt?: string | null;
  score?: readonly { sideA?: number; sideB?: number }[] | null;
  mySide?: 'A' | 'B' | null;
};

/** Where one match falls: no score yet, or its result for the player. */
export function matchKind<T extends MatchLike>(match: T): Exclude<HistoryFilter, 'all'> {
  const result = outcome(match.score, match.mySide);
  if (result === 'Victoire') return 'win';
  if (result === 'Défaite') return 'loss';
  if (result === 'Nul') return 'draw';
  return 'pending';
}

/** The matches the filter keeps, in their order. */
export function filterMatches<T extends MatchLike>(matches: readonly T[], filter: HistoryFilter) {
  return filter === 'all' ? [...matches] : matches.filter((match) => matchKind(match) === filter);
}

/** How many matches each filter would keep, for the counts on the chips. */
export function filterCounts<T extends MatchLike>(
  matches: readonly T[],
): Record<HistoryFilter, number> {
  const counts = { all: matches.length, pending: 0, win: 0, draw: 0, loss: 0 };
  for (const match of matches) counts[matchKind(match)] += 1;
  return counts;
}

export const FILTERS: readonly { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'pending', label: 'Sans score' },
  { value: 'win', label: 'Victoires' },
  { value: 'draw', label: 'Nuls' },
  { value: 'loss', label: 'Défaites' },
];

/** The filters to offer, with their counts: one with no match is left out, except "Tous". */
export function filterOptions<T extends MatchLike>(
  matches: readonly T[],
): { value: HistoryFilter; label: string; detail: string }[] {
  const counts = filterCounts(matches);
  return FILTERS.filter(({ value }) => value === 'all' || counts[value] > 0).map((option) => ({
    ...option,
    detail: String(counts[option.value]),
  }));
}

/** Which way the list comes in when the filter changes: 1 from the right, -1 from the left. */
export function filterDirection(from: HistoryFilter, to: HistoryFilter): 1 | -1 {
  const place = (filter: HistoryFilter) => FILTERS.findIndex(({ value }) => value === filter);
  return place(to) >= place(from) ? 1 : -1;
}

export type MonthGroup<T> = {
  /** "2026-12": stable, to remember which months are open. */
  key: string;
  /** "Décembre 2026", or "Décembre" in the current year. */
  label: string;
  matches: T[];
  record: { win: number; draw: number; loss: number };
};

const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long' });

/**
 * The matches by month of play, in the player's time zone, latest month first; inside a month
 * the order given (the API's, latest first). A match without a date goes to "Sans date", last.
 */
export function groupByMonth<T extends MatchLike>(
  matches: readonly T[],
  now: Date = new Date(),
): MonthGroup<T>[] {
  const groups = new Map<string, MonthGroup<T>>();
  for (const match of matches) {
    const date = match.playedAt ? new Date(match.playedAt) : null;
    const key = date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      : 'none';
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        label: date ? monthLabel(date, now) : 'Sans date',
        matches: [],
        record: { win: 0, draw: 0, loss: 0 },
      };
      groups.set(key, group);
    }
    group.matches.push(match);
    const kind = matchKind(match);
    if (kind !== 'pending') group.record[kind] += 1;
  }
  return [...groups.values()].sort((a, b) =>
    a.key === 'none' ? 1 : b.key === 'none' ? -1 : b.key.localeCompare(a.key),
  );
}

function monthLabel(date: Date, now: Date) {
  const month = MONTH.format(date);
  const name = month.charAt(0).toUpperCase() + month.slice(1);
  return date.getFullYear() === now.getFullYear() ? name : `${name} ${date.getFullYear()}`;
}
