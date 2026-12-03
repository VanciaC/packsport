import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

/** A center found, its fields filled (the generated type leaves them all optional). */
export type Center = {
  id: string;
  name: string;
  city: string;
  postalCode: string | null;
  pitchCount: number;
};

const toCenter = (found: components['schemas']['CenterResponse']): Center => ({
  id: found.id ?? '',
  name: found.name ?? '',
  city: found.city ?? '',
  postalCode: found.postalCode ?? null,
  pitchCount: found.pitchCount ?? 1,
});

export const centerKeys = {
  all: ['center'] as const,
  search: (query: string) => [...centerKeys.all, 'search', query] as const,
};

/** The centers matching `query` (#89); nothing is asked while it is null. */
export function useCenterSearch(query: string | null) {
  return useQuery({
    queryKey: centerKeys.search(query ?? ''),
    enabled: query !== null,
    // The list barely changes: once a week.
    staleTime: 60 * 60 * 1000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.GET('/api/centers', { params: { query: { query: query ?? '' } } });
      return (data ?? []).map(toCenter);
    },
  });
}
