import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { DEFAULT_PERIOD, type CardPeriod } from '../model/cardPeriod';

export const ratingKeys = {
  all: ['rating'] as const,
  card: (playerId: string, sportCode: string, period: CardPeriod) =>
    [...ratingKeys.all, 'card', playerId, sportCode, period] as const,
  comparison: (sportCode: string) => [...ratingKeys.all, 'comparison', 'me', sportCode] as const,
  toRate: () => [...ratingKeys.all, 'to-rate', 'me'] as const,
  news: (sportCode: string) => [...ratingKeys.all, 'news', 'me', sportCode] as const,
};

/**
 * A player's card for one sport (US-29): overall rating, one line per category, fair play.
 * Values are null while fewer than three players have rated them (RG-09). Waits for the
 * player id, which comes from /api/me. `period` (RG-18) keeps the matches played since its
 * start; while another period loads, the previous card stays on screen.
 */
export function usePlayerCard(
  playerId: string | undefined,
  sportCode: string,
  period: CardPeriod = DEFAULT_PERIOD,
) {
  return useQuery({
    queryKey: ratingKeys.card(playerId ?? '', sportCode, period),
    enabled: playerId !== undefined,
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await api.GET('/api/players/{playerId}/card', {
          params: { path: { playerId: playerId! }, query: { sportCode, period } },
        })
      ).data ?? null,
  });
}
