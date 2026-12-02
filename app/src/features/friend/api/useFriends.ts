import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

export type Friend = components['schemas']['FriendResponse'];
export type FriendList = components['schemas']['FriendsResponse'];

export const friendKeys = {
  all: ['friend'] as const,
  list: () => [...friendKeys.all, 'list'] as const,
};

/** The logged-in player's friends, the requests they received and the ones they sent (#86). */
export function useFriends(enabled = true) {
  return useQuery({
    queryKey: friendKeys.list(),
    enabled,
    queryFn: async () =>
      (await api.GET('/api/me/friends')).data ?? { friends: [], incoming: [], outgoing: [] },
  });
}

/**
 * Asks a player to be friends, or accepts their request. Resolves with an error message, or null.
 */
export function useAddFriend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (playerId: string) => {
      const { response, error } = await api.PUT('/api/me/friends/{otherId}', {
        params: { path: { otherId: playerId } },
      });
      return response.ok ? null : (problemDetail(error) ?? 'La demande n’a pas pu être envoyée.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: friendKeys.all }),
  });
}

/** Declines a request, cancels one sent, or ends a friendship. */
export function useRemoveFriend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (playerId: string) => {
      const { response } = await api.DELETE('/api/me/friends/{otherId}', {
        params: { path: { otherId: playerId } },
      });
      return response.ok || response.status === 404 ? null : 'Ça n’a pas marché. Réessaie.';
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: friendKeys.all }),
  });
}
