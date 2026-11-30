import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { ratingKeys } from './usePlayerCard';

/**
 * The logged-in player's latest self-assessment next to the others' view, per category
 * (US-30). Only for "me": a self-assessment is personal. The cache is cleared on sign-out,
 * so the next player never sees it.
 */
export function useCardComparison(sportCode: string) {
  return useQuery({
    queryKey: ratingKeys.comparison(sportCode),
    queryFn: async () =>
      (await api.GET('/api/me/card/comparison', { params: { query: { sportCode } } })).data ?? null,
  });
}
