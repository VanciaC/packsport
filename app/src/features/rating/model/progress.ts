import { signed, type HistoryPeriod } from './cardPeriod';

/** What the progress curve follows (US-31): the overall rating, or one radar category by code. */
export type ProgressMetric = 'OVERALL' | (string & {});

/** The part of a history row the curve reads. */
export type ProgressEntry = {
  playedAt?: string;
  overall?: number | null;
  locked?: boolean;
  categories?: readonly { code?: string; rating?: number | null }[];
};

/**
 * The values of the metric, oldest match first (the history comes latest first). A locked match
 * (RG-04) and a value hidden under 3 raters (RG-09) are left out: the curve only joins what the
 * player can see.
 */
export function progressSeries(
  entries: readonly ProgressEntry[],
  metric: ProgressMetric,
): number[] {
  return entries
    .filter((entry) => !entry.locked)
    .map((entry) =>
      metric === 'OVERALL'
        ? entry.overall
        : entry.categories?.find((category) => category.code === metric)?.rating,
    )
    .filter((value): value is number => value != null)
    .reverse();
}

/** The latest value minus the first of the period; null under two values. */
export function progressChange(series: readonly number[]): number | null {
  if (series.length < 2) return null;
  return Math.round((series[series.length - 1]! - series[0]!) * 10) / 10;
}

const OVER: Record<HistoryPeriod, string> = {
  ALL_TIME: 'depuis ton premier match noté',
  SEASON: 'depuis le début de la saison',
  LAST_30_DAYS: 'sur 30 jours',
};

/** "+0.6 sur 30 jours"; or why there is none yet. */
export function progressText(change: number | null, period: HistoryPeriod): string {
  if (change === null) return 'Deux matchs notés et ta courbe apparaît';
  return `${signed(change)} ${OVER[period]}`;
}
