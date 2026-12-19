import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

/** Cache keys of the news rows marked done (#394). */
export const newsDoneKeys = {
  all: ['news-done'] as const,
};

const NONE: ReadonlySet<string> = new Set();

/**
 * #394: the keys of the news rows the player marked done (GET /api/me/news/done), on any of their
 * devices: the panels and the counts leave those rows out.
 */
export function useNewsDone(): ReadonlySet<string> {
  const { data } = useQuery({
    queryKey: newsDoneKeys.all,
    queryFn: async () => new Set((await api.GET('/api/me/news/done')).data?.keys ?? []),
  });
  return data ?? NONE;
}

/**
 * #394: "Marquer comme fait" (POST /api/me/news/done). The row goes at once; if the server
 * refuses, it comes back with the next read.
 */
export function useMarkNewsDone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (key: string) => {
      const { response } = await api.POST('/api/me/news/done', { body: { key } });
      if (!response.ok) throw new Error(`News done: ${response.status}`);
    },
    onMutate: (key) => {
      queryClient.setQueryData<ReadonlySet<string>>(newsDoneKeys.all, (keys) =>
        new Set(keys ?? []).add(key),
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: newsDoneKeys.all }),
  });
}
