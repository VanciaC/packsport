import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { accountKeys } from './queryKeys';

/** The logged-in player: name, handle, email and whether it is confirmed (GET /api/me). */
export function useMe() {
  return useQuery({
    queryKey: accountKeys.me(),
    queryFn: async () => (await api.GET('/api/me')).data ?? null,
  });
}
