import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';

import { matchKeys } from './useMyMatches';

/**
 * The manager of a side adds a guest to it before kickoff (#210): someone without the app.
 * Resolves with an error message, or null.
 */
export function useAddMatchGuest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      matchId,
      side,
      name,
    }: {
      matchId: string;
      side: 'A' | 'B';
      name: string;
    }) => {
      const { response, error } = await api.POST('/api/matches/{matchId}/sides/{side}/guests', {
        params: { path: { matchId, side } },
        body: { name: name.trim() },
      });
      return response.ok ? null : (problemDetail(error) ?? 'L’invité n’a pas pu être ajouté.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKeys.all }),
  });
}

/** The manager of a side takes out a player who won't come (#210). Resolves with an error message, or null. */
export function useRemoveMatchPlayer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, playerId }: { matchId: string; playerId: string }) => {
      const { response, error } = await api.DELETE('/api/matches/{matchId}/players/{playerId}', {
        params: { path: { matchId, playerId } },
      });
      return response.ok ? null : (problemDetail(error) ?? 'Ça n’a pas marché. Réessaie.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKeys.all }),
  });
}
