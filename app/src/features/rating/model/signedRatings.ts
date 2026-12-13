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
