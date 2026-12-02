import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import type { HistoryPeriod } from '../model/cardPeriod';
import { ratingKeys } from './usePlayerCard';

/**
 * The logged-in player's card history (US-18): the matches of the period they were rated in,
 * latest first, each with its own overall rating. While another period loads, the previous
 * list stays on screen.
 */
export function useCardHistory(sportCode: string, period: HistoryPeriod, enabled = true) {
  return useQuery({
    queryKey: ratingKeys.history(sportCode, period),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await api.GET('/api/me/card/history', {
          params: { query: { sportCode, period } },
        })
      ).data ?? null,
  });
}
