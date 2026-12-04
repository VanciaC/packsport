import type { TeamColorCode } from '@/shared/theme';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

export type TeamDetails = components['schemas']['TeamDetailsResponse'];
export type TeamInvitation = components['schemas']['ReceivedTeamInvitationResponse'];

export const teamKeys = {
  all: ['team'] as const,
  mine: () => [...teamKeys.all, 'mine'] as const,
  invitations: () => [...teamKeys.all, 'invitations'] as const,
};

/** The teams the logged-in player belongs to (#86), each with its members and, for a captain, who is invited. */
export function useMyTeams() {
  return useQuery({
    queryKey: teamKeys.mine(),
    queryFn: async () => (await api.GET('/api/me/teams')).data ?? [],
  });
}

/** The invitations into a team the player has not answered, latest first (#86). */
export function useTeamInvitations(enabled = true) {
  return useQuery({
    queryKey: teamKeys.invitations(),
    enabled,
    queryFn: async () => (await api.GET('/api/me/team-invitations')).data ?? [],
  });
}

/**
 * Creates a team, whose creator becomes captain (US-07). Resolves with the new team's id, or an
 * error message.
 */
export function useCreateTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      sportCode,
      name,
      color,
    }: {
      sportCode: string;
      name: string;
      /** One of the ten team colours (US-07), or none. */
      color?: TeamColorCode | null;
    }): Promise<{ id: string | null; error: string | null }> => {
      const { data, response, error } = await api.POST('/api/teams', {
        body: { sportCode, name, color: color ?? undefined },
      });
      return response.ok
        ? { id: data?.id ?? null, error: null }
        : { id: null, error: problemDetail(error) ?? 'L’équipe n’a pas pu être créée.' };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

type TeamPlayer = { teamId: string; playerId: string };

/** A captain invites a friend (#86). Resolves with an error message, or null. */
export function useInviteToTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teamId, playerId }: TeamPlayer) => {
      const { response, error } = await api.PUT('/api/teams/{id}/invitations/{playerId}', {
        params: { path: { id: teamId, playerId } },
      });
      return response.ok ? null : (problemDetail(error) ?? 'L’invitation n’a pas pu être envoyée.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/** A captain invites a player who is not a friend, by their full handle (US-60). */
export function useInviteToTeamByHandle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teamId, handle }: { teamId: string; handle: string }) => {
      const { response, error } = await api.POST('/api/teams/{id}/invitations', {
        params: { path: { id: teamId } },
        body: { handle },
      });
      return response.ok ? null : (problemDetail(error) ?? 'L’invitation n’a pas pu être envoyée.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/**
 * A captain adds a guest, someone without the app, by name (US-52): no invitation, they join
 * straight away and are picked again for the team's matches.
 */
export function useAddTeamGuest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teamId, name }: { teamId: string; name: string }) => {
      const { response, error } = await api.POST('/api/teams/{id}/guests', {
        params: { path: { id: teamId } },
        body: { name },
      });
      return response.ok ? null : (problemDetail(error) ?? 'L’invité n’a pas pu être ajouté.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/** A captain takes a member, a guest or a player, out of the team (US-10). */
export function useRemoveTeamMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teamId, playerId }: TeamPlayer) => {
      const { response, error } = await api.DELETE('/api/teams/{id}/members/{playerId}', {
        params: { path: { id: teamId, playerId } },
      });
      return response.ok || response.status === 404
        ? null
        : (problemDetail(error) ?? 'Ça n’a pas marché. Réessaie.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/** A captain takes an invitation back. */
export function useCancelTeamInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teamId, playerId }: TeamPlayer) => {
      const { response } = await api.DELETE('/api/teams/{id}/invitations/{playerId}', {
        params: { path: { id: teamId, playerId } },
      });
      return response.ok || response.status === 404 ? null : 'Ça n’a pas marché. Réessaie.';
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/** Accepts an invitation (join the team), or declines it. Resolves with an error message, or null. */
export function useAnswerTeamInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teamId, accept }: { teamId: string; accept: boolean }) => {
      const params = { params: { path: { teamId } } };
      const { response } = accept
        ? await api.PUT('/api/me/team-invitations/{teamId}', params)
        : await api.DELETE('/api/me/team-invitations/{teamId}', params);
      if (response.ok) return null;
      return response.status === 404
        ? 'Cette invitation n’existe plus.'
        : 'Ta réponse n’a pas pu être envoyée. Réessaie.';
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}
