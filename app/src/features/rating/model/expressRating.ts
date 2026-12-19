/**
 * The express rating (#374), without React so it can be unit tested: three buttons, "Moins
 * bien", "Comme d'hab" and "Mieux", each turned into one precise value per category. The values
 * sent and the median rules stay the same; only the way to pick them is faster.
 */
import {
  FAIR_PLAY_START_VALUE,
  radarAverage,
  type RatingCategory,
  type Scores,
  snapToScale,
  START_VALUE,
} from './rateMatch';

export type ExpressVote = 'worse' | 'usual' | 'better';

/** The three buttons, in the order they are shown. */
export const EXPRESS_VOTES: readonly { vote: ExpressVote; label: string }[] = [
  { vote: 'worse', label: 'Moins bien' },
  { vote: 'usual', label: 'Comme d’hab' },
  { vote: 'better', label: 'Mieux' },
];

/** How far "Mieux" and "Moins bien" move each radar category from the usual value: one point. */
export const EXPRESS_STEP = 1;

const SHIFT: Record<ExpressVote, number> = {
  worse: -EXPRESS_STEP,
  usual: 0,
  better: EXPRESS_STEP,
};

/**
 * "Comme d'hab": the player's card value in each category, brought onto the scale (7.3 gives
 * 7.5); a category the card does not show yet starts from the form's default, like before.
 */
export function usualScores(
  categories: readonly RatingCategory[],
  usual?: Readonly<Record<string, number>> | null,
): Scores {
  const scores: Scores = {};
  for (const category of categories) {
    const value = usual?.[category.code];
    scores[category.code] =
      value === undefined
        ? category.inRadar
          ? START_VALUE
          : FAIR_PLAY_START_VALUE
        : snapToScale(value);
  }
  return scores;
}

/**
 * The values one button gives: the usual ones, each radar category one step up ("Mieux") or
 * down ("Moins bien"), kept on the scale. Fair play stays at its usual value: it judges the
 * behaviour, not how well the player played.
 */
export function expressScores(
  categories: readonly RatingCategory[],
  usual: Readonly<Record<string, number>> | null | undefined,
  vote: ExpressVote,
): Scores {
  const base = usualScores(categories, usual);
  const scores: Scores = {};
  for (const category of categories) {
    const value = base[category.code]!;
    scores[category.code] = category.inRadar ? snapToScale(value + SHIFT[vote]) : value;
  }
  return scores;
}

/** The number shown on a button: the mean of the radar categories it gives. */
export function expressAverage(
  categories: readonly RatingCategory[],
  usual: Readonly<Record<string, number>> | null | undefined,
  vote: ExpressVote,
): number {
  return radarAverage(categories, expressScores(categories, usual, vote));
}

/**
 * "D'habitude 7,4": the mean of the player's card values over the radar, like the card's
 * overall rating; null until the card shows every radar category (RG-11).
 */
export function usualOverall(
  categories: readonly RatingCategory[],
  usual: Readonly<Record<string, number>> | null | undefined,
): number | null {
  const radar = categories.filter((category) => category.inRadar);
  if (radar.length === 0 || radar.some((category) => usual?.[category.code] === undefined)) {
    return null;
  }
  const sum = radar.reduce((total, category) => total + usual![category.code]!, 0);
  return Math.round((sum / radar.length) * 10) / 10;
}

/**
 * The player's match on their sheet: goals and assists, a missing one counting zero; null when
 * no stat was entered for them ("Pas de stats saisies").
 */
export function matchStats(
  stats: Readonly<Record<string, number>> | null | undefined,
): { goals: number; assists: number } | null {
  if (!stats || Object.keys(stats).length === 0) return null;
  return { goals: stats.GOALS ?? 0, assists: stats.ASSISTS ?? 0 };
}
