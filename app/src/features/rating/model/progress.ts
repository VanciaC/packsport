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

/** One match of the progress chart: when, and each metric's value (null while hidden). */
export type ProgressPoint = { playedAt: string; values: Record<string, number | null> };

/**
 * The chart's matches, oldest first, each with the value of every metric asked for: OVERALL or a
 * category code. A locked match (RG-04) is left out; a value hidden under 3 raters (RG-09) is
 * null, so its line skips that match. A match where every metric is hidden is left out too.
 */
export function progressPoints(
  entries: readonly ProgressEntry[],
  metrics: readonly ProgressMetric[],
): ProgressPoint[] {
  return entries
    .filter((entry) => !entry.locked && entry.playedAt)
    .map((entry) => ({
      playedAt: entry.playedAt!,
      values: Object.fromEntries(
        metrics.map((metric) => [
          metric,
          (metric === 'OVERALL'
            ? entry.overall
            : entry.categories?.find((category) => category.code === metric)?.rating) ?? null,
        ]),
      ),
    }))
    .filter((point) => Object.values(point.values).some((value) => value !== null))
    .reverse();
}

/**
 * The vertical scale of the chart: whole points around the values shown, at least two points
 * high so a small change still shows, within 0 to 10. A line every point, every two above four.
 */
export function progressScale(values: readonly number[]): {
  low: number;
  high: number;
  ticks: number[];
} {
  if (values.length === 0) return { low: 0, high: 10, ticks: [0, 2, 4, 6, 8, 10] };
  let low = Math.max(0, Math.floor(Math.min(...values) - 0.25));
  let high = Math.min(10, Math.ceil(Math.max(...values) + 0.25));
  if (high - low < 2) {
    if (high < 10) high += 1;
    if (high - low < 2) low -= 1;
  }
  const step = high - low > 4 ? 2 : 1;
  low -= (high - low) % step === 0 ? 0 : 1;
  low = Math.max(0, low);
  const ticks: number[] = [];
  for (let tick = high; tick >= low; tick -= step) ticks.unshift(tick);
  return { low: ticks[0]!, high, ticks };
}

/**
 * Which matches get their date under the chart: the first, the last, and evenly spread ones in
 * between, at most `max` (from the chart's width), so the dates never overlap.
 */
export function dateTickIndices(count: number, max: number): number[] {
  if (count <= 0) return [];
  if (count === 1 || max <= 1) return [count - 1];
  const shown = Math.min(count, max);
  const indices = Array.from({ length: shown }, (_, index) =>
    Math.round((index * (count - 1)) / (shown - 1)),
  );
  return [...new Set(indices)];
}

/**
 * The lines the chart draws, and the one leading: its value is the big one, its line on top.
 * No line at all is allowed: the focus is then null.
 */
export type ProgressSelection = { visible: ProgressMetric[]; focus: ProgressMetric | null };

/**
 * A tap on a legend entry: a hidden metric is added and leads; a shown one is taken away, and
 * the lead goes to the last one left, or to none when it was the only line.
 */
export function toggleMetric(
  selection: ProgressSelection,
  metric: ProgressMetric,
): ProgressSelection {
  if (!selection.visible.includes(metric)) {
    return { visible: [...selection.visible, metric], focus: metric };
  }
  const visible = selection.visible.filter((shown) => shown !== metric);
  return {
    visible,
    focus: selection.focus === metric ? (visible[visible.length - 1] ?? null) : selection.focus,
  };
}
