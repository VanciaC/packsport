import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { DEFAULT_PERIOD, type CardPeriod, type HistoryPeriod } from '../model/cardPeriod';

export const ratingKeys = {
  all: ['rating'] as const,
  card: (playerId: string, sportCode: string, period: CardPeriod, matchId?: string) =>
    [...ratingKeys.all, 'card', playerId, sportCode, period, matchId ?? null] as const,
  history: (sportCode: string, period: HistoryPeriod) =>
    [...ratingKeys.all, 'history', 'me', sportCode, period] as const,
  comparison: (sportCode: string) => [...ratingKeys.all, 'comparison', 'me', sportCode] as const,
  toRate: () => [...ratingKeys.all, 'to-rate', 'me'] as const,
  news: (sportCode: string) => [...ratingKeys.all, 'news', 'me', sportCode] as const,
};

/**
 * The card of one match (US-18): that match's ratings only, compared with the match before.
 * Null when there is none: the player was not rated in it, or it is still locked (RG-04).
 */
export function useMatchCard(playerId: string | undefined, sportCode: string, matchId: string) {
  return useQuery({
    queryKey: ratingKeys.card(playerId ?? '', sportCode, 'MATCH', matchId),
    enabled: playerId !== undefined && matchId !== '',
    queryFn: async () => {
      const { data, response } = await api.GET('/api/players/{playerId}/card', {
        params: {
          path: { playerId: playerId! },
          query: { sportCode, period: 'MATCH', matchId },
        },
      });
      if (response.status === 404) return null;
      if (!data) throw new Error(`Match card failed: ${response.status}`);
      return data;
    },
  });
}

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
