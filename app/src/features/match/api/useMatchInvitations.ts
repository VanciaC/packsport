import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

import { matchKeys } from './useMyMatches';

export type MatchInvitation = components['schemas']['ReceivedMatchInvitationResponse'];

const invitationsKey = () => [...matchKeys.all, 'invitations'] as const;

/** The invitations to a match the player can still answer (US-54), latest first. */
export function useMatchInvitations(enabled = true) {
  return useQuery({
    queryKey: invitationsKey(),
    enabled,
    queryFn: async () => (await api.GET('/api/me/match-invitations')).data ?? [],
  });
}

type Invite = { matchId: string; playerId: string; side: 'A' | 'B' };

/** Invites a friend to a side (US-54). Resolves with an error message, or null. */
export function useInviteToMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, playerId, side }: Invite) => {
      const { response, error } = await api.PUT('/api/matches/{matchId}/invitations/{playerId}', {
        params: { path: { matchId, playerId } },
        body: { side },
      });
      return response.ok ? null : (problemDetail(error) ?? 'L’invitation n’a pas pu être envoyée.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKeys.all }),
  });
}

/** Invites a player who is not a friend, by their full handle, to a side (US-54, US-60). */
export function useInviteToMatchByHandle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      matchId,
      handle,
      side,
    }: Omit<Invite, 'playerId'> & { handle: string }) => {
      const { response, error } = await api.POST('/api/matches/{matchId}/invitations', {
        params: { path: { matchId } },
        body: { handle, side },
      });
      return response.ok ? null : (problemDetail(error) ?? 'L’invitation n’a pas pu être envoyée.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKeys.all }),
  });
}

/** The player who invited, or the creator, takes an invitation back. */
export function useCancelMatchInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, playerId }: Omit<Invite, 'side'>) => {
      const { response, error } = await api.DELETE(
        '/api/matches/{matchId}/invitations/{playerId}',
        { params: { path: { matchId, playerId } } },
      );
      return response.ok || response.status === 404
        ? null
        : (problemDetail(error) ?? 'Ça n’a pas marché. Réessaie.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKeys.all }),
  });
}

/** Accepts an invitation (join the side), or declines it. Resolves with an error message, or null. */
export function useAnswerMatchInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, accept }: { matchId: string; accept: boolean }) => {
      const params = { params: { path: { matchId } } };
      const { response, error } = accept
        ? await api.PUT('/api/me/match-invitations/{matchId}', params)
        : await api.DELETE('/api/me/match-invitations/{matchId}', params);
      if (response.ok) return null;
      if (response.status === 404) return 'Cette invitation n’existe plus.';
      return problemDetail(error) ?? 'Ta réponse n’a pas pu être envoyée. Réessaie.';
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKeys.all }),
  });
}
