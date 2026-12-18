import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

export type Friend = components['schemas']['FriendResponse'];
export type FriendList = components['schemas']['FriendsResponse'];
export type PlayerMet = components['schemas']['PlayerMetResponse'];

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

/** #358: the players met in matches, not friends yet: suggested on the friends page. */
export function useFriendSuggestions() {
  return useQuery({
    queryKey: [...friendKeys.all, 'suggestions'] as const,
    queryFn: async () => (await api.GET('/api/me/friend-suggestions')).data ?? [],
  });
}

/**
 * Asks a player to be friends, or accepts their request. Resolves with an error message, or null.
 *
 * @param onFriends #357: called with the new friend when the two just became friends (a request
 *                  accepted, or asking someone who had asked), once the list knows them
 */
export function useAddFriend(onFriends?: (friend: Friend) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (playerId: string) => {
      const before = queryClient.getQueryData<FriendList>(friendKeys.list());
      const wasFriend = (before?.friends ?? []).some((friend) => friend.playerId === playerId);
      const { data, response, error } = await api.PUT('/api/me/friends/{otherId}', {
        params: { path: { otherId: playerId } },
      });
      if (!response.ok) return problemDetail(error) ?? 'La demande n’a pas pu être envoyée.';
      await queryClient.invalidateQueries({ queryKey: friendKeys.all });
      if (data?.status === 'FRIEND' && !wasFriend && onFriends) {
        const list = queryClient.getQueryData<FriendList>(friendKeys.list());
        const friend = (list?.friends ?? []).find((candidate) => candidate.playerId === playerId);
        onFriends(friend ?? { playerId });
      }
      return null;
    },
  });
}

/** #357: the requests I sent that were accepted, seen: "Du nouveau !" no longer shows them. */
export function useMarkAcceptancesSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.POST('/api/me/friends/acceptances/seen');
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
