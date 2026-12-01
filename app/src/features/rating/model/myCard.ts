import type { components } from '@/shared/api/schema';

import { categoryLabel } from './categoryLabel';
import { signed } from './cardPeriod';

type PlayerCard = components['schemas']['PlayerCardResponse'];
type Comparison = components['schemas']['ViewComparisonResponse'];

/** One branch of the radar and its tile: the others' view next to the player's own. */
export type RadarLine = {
  code: string;
  name: string;
  short: string;
  /** Raw card value out of 10, for the chart; null under three raters (RG-09). */
  value: number | null;
  /** The same, rounded as the card shows it. */
  rating: number | null;
  raterCount: number;
  /** False while fewer than three players rated it: the branch is greyed out (RG-16). */
  shown: boolean;
  /** The latest self-assessment (RG-15); null if there is none. */
  selfValue: number | null;
  selfRating: number | null;
  /** Self minus others, rounded: positive when the player rates themselves higher. */
  gapRating: number | null;
  /** Evolution over 30 days, rounded (RG-17); null while it cannot be measured. */
  change: number | null;
};

/**
 * One line per radar category, in the card's order (RG-12). The card is the source of the
 * branches; the comparison only adds the self side, matched by category code, so a missing
 * or late comparison never hides a branch.
 */
export function radarLines(card: PlayerCard, comparison?: Comparison | null): RadarLine[] {
  const self = new Map((comparison?.categories ?? []).map((line) => [line.code, line]));
  return (card.categories ?? []).map((category) => {
    const code = category.code ?? '';
    const mine = self.get(code);
    return {
      code,
      ...categoryLabel(code, category.name),
      value: category.value ?? null,
      rating: category.rating ?? null,
      raterCount: category.raterCount ?? 0,
      shown: category.shown ?? false,
      selfValue: mine?.selfValue ?? null,
      selfRating: mine?.selfRating ?? null,
      gapRating: mine?.gapRating ?? null,
      change: category.change ?? null,
    };
  });
}

/** True when the player has made at least one self-assessment: the toggle is worth showing. */
export function hasSelfView(lines: readonly RadarLine[]): boolean {
  return lines.some((line) => line.selfValue !== null);
}

/** "+1.4", "−0.5", "0.0": the sign is always written, with a real minus sign. */
export function formatGap(gap: number): string {
  return signed(gap);
}

/**
 * The branch selected when the card opens (#142): the player's strongest category, the highest
 * shown value; the first one on a tie, and the first branch when none is shown yet.
 */
export function strongestIndex(lines: readonly RadarLine[]): number {
  let best = 0;
  let bestValue = -Infinity;
  lines.forEach((line, index) => {
    if (line.shown && line.value !== null && line.value > bestValue) {
      best = index;
      bestValue = line.value;
    }
  });
  return best;
}
