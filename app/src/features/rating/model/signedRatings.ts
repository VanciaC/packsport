import type { components } from '@/shared/api/schema';

import { formatRating } from './cardDisplay';
import { categoryLabel } from './categoryLabel';

type SignedRating = components['schemas']['SignedRatingResponse'];

/** "Hugo t’a donné 7.5" (US-58): who signed and their overall, as the card shows ratings. */
export function signedRatingTitle(rating: SignedRating): string {
  return `${rating.raterName ?? 'Un joueur'} t’a donné ${formatRating(rating.overall)}`;
}

/** One category a signer gave, in the sport's order: French name, short form and value. */
export type SignedScoreRow = { code: string; name: string; short: string; value: string };

export function signedScoreRows(rating: SignedRating): SignedScoreRow[] {
  return (rating.scores ?? []).map((score) => ({
    code: score.code ?? '',
    ...categoryLabel(score.code, undefined),
    value: formatRating(score.value),
  }));
}

/** How many signers the front of the card names before "+N" (#222). */
export const SIGNERS_NAMED = 2;

/**
 * Under the overall rating on the front of the card (#222): "Signé par Bob", "Signé par Bob et
 * Chloé", then "Signé par Bob, Chloé +2". Null without a signer: the card shows nothing and
 * does not flip.
 */
export function signersLabel(ratings: { raterName?: string }[]): string | null {
  const names = ratings.map((rating) => rating.raterName ?? 'Un joueur');
  if (names.length === 0) return null;
  if (names.length <= SIGNERS_NAMED) return `Signé par ${names.join(' et ')}`;
  return `Signé par ${names.slice(0, SIGNERS_NAMED).join(', ')} +${names.length - SIGNERS_NAMED}`;
}
