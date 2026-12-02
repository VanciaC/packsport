import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

import { fullHandle } from '../model/handle';

export type FoundPlayer = components['schemas']['PlayerResponse'];

export const playerKeys = {
  all: ['player'] as const,
  byHandle: (handle: string) => [...playerKeys.all, 'handle', handle.toLowerCase()] as const,
};

/**
 * The player with an account whose full handle is typed ("Hugo#K7Q"), or null when nobody has it
 * (GET /api/players/by-handle). Asked only once the handle is complete: there is no search by a
 * part of a name (US-60).
 */
export function usePlayerByHandle(text: string) {
  const handle = fullHandle(text);
  return {
    handle,
    ...useQuery({
      queryKey: playerKeys.byHandle(handle ?? ''),
      enabled: handle !== null,
      staleTime: 30_000,
      queryFn: async () =>
        (await api.GET('/api/players/by-handle', { params: { query: { handle: handle! } } }))
          .data ?? null,
    }),
  };
}
