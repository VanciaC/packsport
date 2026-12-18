import { shortDate } from './cardPeriod';

/** RG-09: a category shows from this many distinct raters. The API's `RatingCalculator.MIN_RATERS`. */
export const MIN_RATERS = 3;

/** What the card says of its match while it waits, from the card as the API sends it. */
type OneMatchCard = {
  period?: string;
  periodStart?: string | null;
  overall?: number | null;
  ratedBy?: number;
};

/**
 * #342: a one-match card ("Dernier match") whose match has ratings but no overall rating yet
 * (RG-09, RG-11), so it is never an empty card left unexplained. "Ta carte du 16 déc. se prépare ·
 * 1 votant sur 3. Ta note s'affiche dès 3 votants." Null when the card shows its rating, or has
 * no match.
 */
export function waitingRatersText(card: OneMatchCard): { title: string; detail: string } | null {
  const oneMatch = card.period === 'LAST_MATCH' || card.period === 'MATCH';
  if (!oneMatch || !card.periodStart || card.overall != null) return null;
  const raters = card.ratedBy ?? 0;
  const title = `Ta carte du ${shortDate(card.periodStart)} se prépare`;
  // Three raters or more, yet no overall: a category was rated by fewer of them.
  const detail =
    raters < MIN_RATERS
      ? `${raters} votant${raters > 1 ? 's' : ''} sur ${MIN_RATERS}. Ta note s’affiche dès ${MIN_RATERS} votants.`
      : `Ta note s’affiche quand chaque critère a reçu ${MIN_RATERS} votes.`;
  return { title, detail };
}
