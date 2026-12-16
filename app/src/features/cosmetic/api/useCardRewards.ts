import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useMyBadges } from '@/features/badge';
import { ratingKeys } from '@/features/rating';
import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';
import { DEFAULT_SETTINGS } from '@/shared/theme/cardArt';

import type { CardReward, MyCardLook, MyCardRewards, RewardKind } from '../model/cardRewards';

const DEFAULT = 'CLASSIC';

export const cosmeticKeys = {
  all: ['cosmetic'] as const,
  mine: (sportCode: string) => [...cosmeticKeys.all, 'mine', sportCode] as const,
  favourites: (sportCode: string) => [...cosmeticKeys.all, 'favourites', sportCode] as const,
};

/** The generated type leaves every field optional: fill them once, here. */
const filled = (raw: components['schemas']['CardRewardResponse']): CardReward => ({
  kind: (raw.kind ?? 'BACKGROUND') as RewardKind,
  code: raw.code ?? DEFAULT,
  title: raw.title ?? '',
  goal: raw.goal ?? '',
  unlocked: raw.unlocked ?? false,
  measure: raw.measure ?? 0,
  target: raw.target ?? 1,
  isNew: raw.isNew ?? false,
});

export const filledLook = (raw?: components['schemas']['CardLook']): MyCardLook => ({
  background: raw?.background ?? DEFAULT,
  frame: raw?.frame ?? DEFAULT,
  accent: raw?.accent ?? DEFAULT,
  aura: raw?.aura ?? DEFAULT,
  ratingShape: raw?.ratingShape ?? DEFAULT,
  ratingStyle: raw?.ratingStyle ?? DEFAULT,
  ratingNumber: raw?.ratingNumber ?? DEFAULT,
  settings: { ...DEFAULT_SETTINGS, ...raw?.settings },
});

/**
 * US-62 (#300): the rewards that customise my card and the look I picked. They follow from my
 * badges as last read, so it waits for those: the latest match counts.
 */
export function useCardRewards(sportCode: string) {
  const badges = useMyBadges(sportCode);
  return useQuery({
    queryKey: cosmeticKeys.mine(sportCode),
    enabled: badges.isSuccess,
    queryFn: async (): Promise<MyCardRewards> => {
      const { data, response } = await api.GET('/api/me/card-rewards', {
        params: { query: { sportCode } },
      });
      if (!data) throw new Error(`Card rewards failed: ${response.status}`);
      return {
        look: filledLook(data.look),
        rewards: (data.rewards ?? []).map(filled),
      };
    },
  });
}

/** Saves the look of my card: everything that shows it changes at once, and back if it fails. */
export function useChangeCardLook(sportCode: string) {
  const queryClient = useQueryClient();
  const key = cosmeticKeys.mine(sportCode);
  return useMutation({
    // One after the other: two quick picks must be saved in their order.
    scope: { id: 'card-look' },
    mutationFn: async (look: MyCardLook) => {
      const { response } = await api.PUT('/api/me/card-look/{sportCode}', {
        params: { path: { sportCode } },
        body: look,
      });
      if (!response.ok) throw new Error(`Card look failed: ${response.status}`);
    },
    onMutate: async (look) => {
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<MyCardRewards>(key, (current) => current && { ...current, look });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
    // Every card of mine on screen wears it: "Mon Pack", a match, my profile.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ratingKeys.all }),
  });
}

/** I looked at my rewards: the new ones are no longer news ("Du nouveau !"). */
export function useMarkCardRewardsSeen(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.PUT('/api/me/card-rewards/seen', { params: { query: { sportCode } } });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cosmeticKeys.mine(sportCode) }),
  });
}
