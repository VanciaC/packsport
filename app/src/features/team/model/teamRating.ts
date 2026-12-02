/**
 * The collective rating of a side (US-55): its criteria in French, the order the sides are shown
 * in, and the values the sliders start from. Pure logic, without React.
 */

export const TEAM_RATING_MIN = 1;
export const TEAM_RATING_MAX = 10;
export const TEAM_RATING_STEP = 0.5;
/** Where a slider starts before the player moves it: "Correct". */
export const TEAM_RATING_START = 6;
/** RG-09: a criterion shows from three raters, so nobody can work out who gave what. */
export const MIN_TEAM_RATERS = 3;

/** The API names the criteria in English; the code is stable, so it is the key. */
const FRENCH: Record<string, string> = {
  COHESION: 'Cohésion',
  COMMUNICATION: 'Communication',
  SPIRIT: 'État d’esprit',
  ORGANISATION: 'Organisation',
};

/** "SPIRIT" → "État d’esprit"; a criterion this map does not know keeps the API's name. */
export function criterionName(code: string | undefined, apiName?: string | null): string {
  return (code && FRENCH[code]) || apiName?.trim() || code || '?';
}

export type TeamScores = Record<string, number>;

/** What the player already gave this side, else the starting value of each criterion. */
export function startingTeamScores(
  categories: readonly { code?: string }[],
  given?: Readonly<Record<string, number>> | null,
): TeamScores {
  const scores: TeamScores = {};
  for (const { code } of categories) {
    if (!code) continue;
    const previous = given?.[code];
    scores[code] =
      previous === undefined
        ? TEAM_RATING_START
        : Math.round(
            Math.min(TEAM_RATING_MAX, Math.max(TEAM_RATING_MIN, previous)) / TEAM_RATING_STEP,
          ) * TEAM_RATING_STEP;
  }
  return scores;
}

/** The player's own side first, then the other one (US-55); A then B for someone who did not play. */
export function sidesInOrder<T extends { side?: 'A' | 'B' }>(
  sides: readonly T[],
  mySide: 'A' | 'B' | null | undefined,
): T[] {
  return [...sides].sort((a, b) => rank(a.side, mySide) - rank(b.side, mySide));
}

function rank(side: 'A' | 'B' | undefined, mySide: 'A' | 'B' | null | undefined): number {
  if (mySide && side === mySide) return 0;
  return side === 'A' ? 1 : 2;
}

/** "7,5" with a French comma; "–" while fewer than three players rated (RG-09). */
export function formatTeamScore(value: number | null | undefined): string {
  if (value === null || value === undefined) return '–';
  return (Math.round(value * 10) / 10).toFixed(1).replace('.', ',');
}

/** "Pas encore de vote", "1 votant", "4 votants". */
export function ratersText(count: number): string {
  if (count === 0) return 'Pas encore de vote';
  return `${count} votant${count > 1 ? 's' : ''}`;
}
