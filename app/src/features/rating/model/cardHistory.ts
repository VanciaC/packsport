import { formatRating, HIDDEN_VALUE } from './cardDisplay';
import { shortDate, signed, type HistoryPeriod } from './cardPeriod';
import { MIN_RATERS } from './cardWaiting';

/** One row of the card history as the API gives it (US-18). */
export type HistoryEntry = {
  matchId?: string;
  playedAt?: string;
  location?: string | null;
  side?: 'A' | 'B';
  ownName?: string | null;
  opponentName?: string | null;
  score?: readonly { sideA?: number; sideB?: number }[];
  result?: 'WIN' | 'DRAW' | 'LOSS' | null;
  overall?: number | null;
  locked?: boolean;
  /** #343: distinct players whose ratings of the match count; 0 while locked or unrated. */
  raters?: number;
  /** The player's own stats in the match (goals, assists). */
  stats?: readonly { code?: string; value?: number }[];
  /** Whether the player was man of the match in it; null if they hide it. */
  manOfTheMatch?: boolean | null;
};

const WHEN: Record<HistoryPeriod, string> = {
  ALL_TIME: 'joués',
  SEASON: 'cette saison',
  LAST_30_DAYS: 'sur 30 jours',
};

/** "4 matchs sur 30 jours", "1 match cette saison", "12 matchs joués" (#343: rated or not). */
export function historyCount(count: number, period: HistoryPeriod): string {
  const matches = count > 1 ? `${count} matchs` : `${count} match`;
  // "joués" agrees with the number.
  const when = period === 'ALL_TIME' && count <= 1 ? 'joué' : WHEN[period];
  return `${matches} ${when}`;
}

export type ResultTone = 'win' | 'draw' | 'loss';

/** What a row of the history shows, ready to print. */
export type HistoryRow = {
  matchId: string;
  /** "18 nov." */
  date: string;
  /** "contre Les Bleus", "contre Équipe B" without a free name. */
  opponent: string;
  /** The player's side first: "3 – 2"; null without a score. */
  score: string | null;
  result: { label: 'Victoire' | 'Nul' | 'Défaite'; tone: ResultTone } | null;
  /** "7.4", or the card's dash while hidden (RG-09) or locked (RG-04). */
  rating: string;
  locked: boolean;
  /**
   * #343: what a match without its rating waits for, "1 votant sur 3", or "Pas encore de note";
   * null once the rating shows, or while locked.
   */
  waiting: string | null;
  /** Whether the match has a card to open: some rating counts in it (#343). */
  hasCard: boolean;
  /** Read out for the whole row. */
  spoken: string;
};

export const RESULTS = {
  WIN: { label: 'Victoire', tone: 'win' },
  DRAW: { label: 'Nul', tone: 'draw' },
  LOSS: { label: 'Défaite', tone: 'loss' },
} as const;

export function historyRow(entry: HistoryEntry): HistoryRow {
  const other = entry.side === 'A' ? 'B' : 'A';
  const opponent = `contre ${entry.opponentName?.trim() || `Équipe ${other}`}`;
  const score = ownScore(entry);
  const result = entry.result ? RESULTS[entry.result] : null;
  const date = entry.playedAt ? shortDate(entry.playedAt) : '';
  const rating = entry.locked ? HIDDEN_VALUE : formatRating(entry.overall);
  const raters = entry.raters ?? 0;
  const waiting =
    entry.locked || entry.overall != null
      ? null
      : raters === 0
        ? 'Pas encore de note'
        : // Three raters or more, yet no rating: a criterion was rated by fewer of them.
          raters < MIN_RATERS
          ? `${raters} votant${raters > 1 ? 's' : ''} sur ${MIN_RATERS}`
          : 'Pas encore assez de notes';
  const said = entry.locked
    ? 'notes verrouillées, note des joueurs pour les voir'
    : waiting
      ? `en attente de notes, ${waiting.toLowerCase()}`
      : `note ${rating} sur 10`;
  return {
    matchId: entry.matchId ?? '',
    date,
    opponent,
    score,
    result,
    rating,
    locked: entry.locked ?? false,
    waiting,
    hasCard: !entry.locked && raters > 0,
    spoken: [date, opponent, result?.label, score, said].filter(Boolean).join(', '),
  };
}

/** Goals of each side over the periods (one in football), the player's side first. */
export function ownScore(entry: HistoryEntry): string | null {
  const periods = entry.score ?? [];
  if (periods.length === 0) return null;
  const a = periods.reduce((sum, period) => sum + (period.sideA ?? 0), 0);
  const b = periods.reduce((sum, period) => sum + (period.sideB ?? 0), 0);
  const [mine, theirs] = entry.side === 'A' ? [a, b] : [b, a];
  return `${mine} – ${theirs}`;
}

/** A shown rating: the row is neither locked nor hidden under 3 raters (RG-09). */
function shownRating(entry: HistoryEntry): number | null {
  return entry.locked || entry.overall == null ? null : entry.overall;
}

/**
 * Each match's rating against the match rated before it in the list, which is latest first: +0.4
 * when it went up. Null when either rating is not shown, or for the oldest match.
 */
export function ratingChanges(entries: readonly HistoryEntry[]): (number | null)[] {
  return entries.map((entry, index) => {
    const rating = shownRating(entry);
    const previous = entries.slice(index + 1).find((older) => shownRating(older) !== null);
    if (rating === null || !previous) return null;
    // The ratings have one decimal: round away the float noise of the difference.
    return Math.round((rating - shownRating(previous)!) * 10) / 10;
  });
}

/** "+0.4 sur le match d’avant", "0.0 sur le match d’avant"; null without a change. */
export function changeText(change: number | null): string | null {
  return change === null ? null : `${signed(change)} sur le match d’avant`;
}

/** The top of the history: how many matches, the average and best rating, the ratings in order. */
export type HistorySummary = {
  count: number;
  /** Over the shown ratings; null without any. */
  average: number | null;
  best: number | null;
  /** The shown ratings, oldest first, for the bars. */
  ratings: number[];
};

export function historySummary(entries: readonly HistoryEntry[]): HistorySummary {
  const ratings = entries
    .map(shownRating)
    .filter((rating): rating is number => rating !== null)
    .reverse();
  if (ratings.length === 0) return { count: entries.length, average: null, best: null, ratings };
  const sum = ratings.reduce((total, rating) => total + rating, 0);
  return {
    count: entries.length,
    average: Math.round((sum / ratings.length) * 10) / 10,
    best: Math.max(...ratings),
    ratings,
  };
}
