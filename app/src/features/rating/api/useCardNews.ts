import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { cardNewsLabel, type CardNews } from '../model/cardNews';
import { ratingKeys } from './usePlayerCard';

/**
 * What reached the logged-in player's card since they last looked at it (US-59, #188): feeds
 * the badge on "Mon Pack" and the new match card shown face down. Rating someone refreshes it
 * (every rating query is invalidated then), since rating can unlock a match (RG-04).
 */
export function useCardNews(sportCode: string, enabled = true) {
  return useQuery({
    queryKey: ratingKeys.news(sportCode),
    enabled,
    queryFn: async (): Promise<CardNews> => {
      const { data } = await api.GET('/api/me/card/news', { params: { query: { sportCode } } });
      return { newRatings: data?.newRatings ?? 0, newMatchCard: data?.newMatchCard ?? false };
    },
  });
}

/** What the "NEW" sticker on "Mon Pack" stands for (tab bar and sidebar); null hides it. */
export function useCardNewsLabel(sportCode: string, enabled = true): string | null {
  return cardNewsLabel(useCardNews(sportCode, enabled).data);
}

/**
 * The player looked at "Dernier match" (or turned the new card over): nothing is new any more.
 * The badge goes at once, without waiting for the answer.
 */
export function useMarkCardSeen(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.PUT('/api/me/card/seen', { params: { query: { sportCode } } });
    },
    onMutate: () => {
      queryClient.setQueryData<CardNews>(ratingKeys.news(sportCode), {
        newRatings: 0,
        newMatchCard: false,
      });
    },
  });
}
