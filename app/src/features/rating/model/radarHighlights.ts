import type { RadarLine } from './myCard';

/** How a category moved: up, down, or not measurably (null, or less than a tenth). */
export type Trend = 'up' | 'down' | 'flat';

/** #360: the way a category's rating went over the period, from its rounded change. */
export function lineTrend(change: number | null): Trend {
  if (change === null || Math.abs(change) < 0.05) return 'flat';
  return change > 0 ? 'up' : 'down';
}

/** One category put forward under the chart, with its branch to select. */
export type Highlight = { index: number; line: RadarLine };

/** How many strengths, rises and falls to put forward: enough to read in a glance. */
const SHOWN = 2;

/**
 * #360: what stands out on the chart: the strengths (the best ratings shown), the categories
 * that rose most and those that fell most over the period. Only categories rated by at least
 * three players (RG-16); a category may be a strength and a rise at once.
 */
export function radarHighlights(lines: readonly RadarLine[]): {
  strengths: Highlight[];
  rising: Highlight[];
  falling: Highlight[];
} {
  const shown = lines
    .map((line, index) => ({ index, line }))
    .filter(({ line }) => line.shown && line.value !== null);
  const byChange = (trend: Trend) =>
    shown
      .filter(({ line }) => lineTrend(line.change) === trend)
      .sort((a, b) => Math.abs(b.line.change ?? 0) - Math.abs(a.line.change ?? 0))
      .slice(0, SHOWN);
  return {
    strengths: [...shown].sort((a, b) => (b.line.value ?? 0) - (a.line.value ?? 0)).slice(0, SHOWN),
    rising: byChange('up'),
    falling: byChange('down'),
  };
}
