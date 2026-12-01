import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

export const playerKeys = {
  all: ['player'] as const,
  search: (query: string) => [...playerKeys.all, 'search', query] as const,
};

/** Below this many characters, a search would find half the players: wait for more. */
export const SEARCH_MIN = 2;

/**
 * Players with an account matching `query` (GET /api/players?q=): a part of the nickname or
 * real name, or the start of a handle ("Zizou#K7"). Nothing is asked under two characters.
 */
export function usePlayerSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: playerKeys.search(q.toLowerCase()),
    enabled: q.length >= SEARCH_MIN,
    staleTime: 30_000,
    queryFn: async () => (await api.GET('/api/players', { params: { query: { q } } })).data ?? [],
  });
}
