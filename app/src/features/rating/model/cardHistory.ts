import { formatRating, HIDDEN_VALUE } from './cardDisplay';
import { shortDate, type HistoryPeriod } from './cardPeriod';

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
};

const WHEN: Record<HistoryPeriod, string> = {
  ALL_TIME: 'notés',
  SEASON: 'cette saison',
  LAST_30_DAYS: 'sur 30 jours',
};

/** "4 matchs sur 30 jours", "1 match cette saison", "12 matchs notés". */
export function historyCount(count: number, period: HistoryPeriod): string {
  const matches = count > 1 ? `${count} matchs` : `${count} match`;
  // "notés" agrees with the number.
  const when = period === 'ALL_TIME' && count <= 1 ? 'noté' : WHEN[period];
  return `${matches} ${when}`;
}

/** The link under the period on "Ma carte": "4 matchs sur 30 jours · Voir l’historique". */
export function historyLink(count: number, period: HistoryPeriod): string {
  return `${historyCount(count, period)} · Voir l’historique`;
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
  /** Read out for the whole row. */
  spoken: string;
};

const RESULTS = {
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
  const said = entry.locked
    ? 'notes verrouillées, note des joueurs pour les voir'
    : entry.overall == null
      ? 'pas encore assez de notes'
      : `note ${rating} sur 10`;
  return {
    matchId: entry.matchId ?? '',
    date,
    opponent,
    score,
    result,
    rating,
    locked: entry.locked ?? false,
    spoken: [date, opponent, result?.label, score, said].filter(Boolean).join(', '),
  };
}

/** Goals of each side over the periods (one in football), the player's side first. */
function ownScore(entry: HistoryEntry): string | null {
  const periods = entry.score ?? [];
  if (periods.length === 0) return null;
  const a = periods.reduce((sum, period) => sum + (period.sideA ?? 0), 0);
  const b = periods.reduce((sum, period) => sum + (period.sideB ?? 0), 0);
  const [mine, theirs] = entry.side === 'A' ? [a, b] : [b, a];
  return `${mine} – ${theirs}`;
}
