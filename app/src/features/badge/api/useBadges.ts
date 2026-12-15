import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

import type { Badge, BadgeFamily, BadgeTier, BadgeUnit } from '../model/badges';

type Raw = components['schemas']['BadgeResponse'];

export const badgeKeys = {
  all: ['badge'] as const,
  mine: (sportCode: string) => [...badgeKeys.all, 'mine', sportCode] as const,
  player: (playerId: string, sportCode: string) =>
    [...badgeKeys.all, 'player', playerId, sportCode] as const,
};

/** The generated type leaves every field optional: fill them once, here. */
const filled = (raw: Raw): Badge => ({
  code: raw.code ?? null,
  title: raw.title ?? '',
  family: (raw.family ?? 'SECRET') as BadgeFamily,
  level: raw.level ?? 0,
  levels: raw.levels ?? 1,
  tier: (raw.tier ?? null) as BadgeTier | null,
  unit: (raw.unit ?? 'COUNT') as BadgeUnit,
  goal: raw.goal ?? '',
  measure: raw.measure ?? null,
  next: raw.next ?? null,
  secret: raw.secret ?? false,
  atout: raw.atout ?? null,
  unlockedAt: raw.unlockedAt ?? null,
  isNew: raw.isNew ?? false,
  reason: raw.reason ?? null,
  comment: raw.comment ?? null,
  share: raw.share ?? null,
});

/**
 * US-35 (#56): every badge of the catalogue as I stand with it, progression first. Reading them
 * brings them up to date with my validated matches.
 */
export function useMyBadges(sportCode: string, enabled = true) {
  return useQuery({
    queryKey: badgeKeys.mine(sportCode),
    enabled,
    queryFn: async () => {
      const { data, response } = await api.GET('/api/me/badges', {
        params: { query: { sportCode } },
      });
      if (!data) throw new Error(`Badges failed: ${response.status}`);
      return data.map(filled);
    },
  });
}

/** A player's showcase on their profile: what they unlocked. Null for a guest or an unknown id. */
export function usePlayerBadges(playerId: string, sportCode: string) {
  return useQuery({
    queryKey: badgeKeys.player(playerId, sportCode),
    enabled: playerId !== '',
    queryFn: async () => {
      const { data, response } = await api.GET('/api/public/players/{playerId}/badges', {
        params: { path: { playerId }, query: { sportCode } },
      });
      if (response.status === 404) return null;
      if (!data) throw new Error(`Showcase failed: ${response.status}`);
      return data.map(filled);
    },
  });
}

/** I looked at my badges: the new ones are no longer news ("Du nouveau !"). */
export function useMarkBadgesSeen(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.PUT('/api/me/badges/seen', { params: { query: { sportCode } } });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: badgeKeys.mine(sportCode) }),
  });
}
