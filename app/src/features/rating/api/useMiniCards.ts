import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

import { ratingKeys } from './usePlayerCard';

export type MiniCard = components['schemas']['MiniCardResponse'];

/** How many players the API takes at once. */
const PART = 50;

/**
 * The cards of several players in small (US-73, #331), by player id, read together. A guest has
 * none. The same players in another order are the same cards.
 */
export function useMiniCards(playerIds: readonly string[], sportCode: string) {
  const ids = [...new Set(playerIds)].sort();
  return useQuery({
    queryKey: ratingKeys.miniCards(sportCode, ids),
    enabled: ids.length > 0,
    queryFn: async (): Promise<Record<string, MiniCard>> => {
      const parts = Array.from({ length: Math.ceil(ids.length / PART) }, (_, part) =>
        ids.slice(part * PART, (part + 1) * PART),
      );
      const cards = await Promise.all(
        parts.map(async (part) => {
          const { data, response } = await api.GET('/api/players/mini-cards', {
            params: { query: { sportCode, ids: part } },
          });
          if (!data) throw new Error(`Mini cards failed: ${response.status}`);
          return data;
        }),
      );
      return Object.fromEntries(cards.flat().map((card) => [card.playerId ?? '', card]));
    },
  });
}
