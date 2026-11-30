import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

export const sportKeys = {
  all: ['sport'] as const,
  detail: (code: string) => [...sportKeys.all, code] as const,
};

/**
 * A sport's configuration: formats, rating categories (fair play has `inRadar: false`),
 * stats (spec §7.11). Screens build their forms and charts from it, never from a
 * hard-coded list. Rarely changes, so it stays fresh for the whole session.
 */
export function useSport(code: string) {
  return useQuery({
    queryKey: sportKeys.detail(code),
    staleTime: Infinity,
    queryFn: async () =>
      (await api.GET('/api/sports/{code}', { params: { path: { code } } })).data ?? null,
  });
}
