import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { MadeClaimLink } from '@/features/account';
import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

import { teamKeys } from './useTeams';

/** The team behind an invitation link, as anyone sees it (US-08). */
export type TeamLink = components['schemas']['TeamLinkResponse'];

const linkKey = (token: string) => [...teamKeys.all, 'link', token] as const;

/** The team a link leads to, without an account. Null when the link is unknown or turned off. */
export function useTeamLink(token: string | undefined) {
  return useQuery({
    queryKey: linkKey(token ?? ''),
    enabled: Boolean(token),
    retry: false,
    queryFn: async (): Promise<TeamLink | null> => {
      const { data, response } = await api.GET('/api/public/team-links/{token}', {
        params: { path: { token: token! } },
      });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Team link: ${response.status}`);
      return data ?? null;
    },
  });
}

/**
 * The logged-in player joins the team of a link, at once. Resolves with the team's id, or with an
 * error message.
 */
export function useJoinTeam(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<{ teamId: string } | { error: string }> => {
      const { data, response, error } = await api.POST('/api/team-links/{token}/join', {
        params: { path: { token } },
      });
      if (response.ok && data?.id) return { teamId: data.id };
      if (response.status === 404) return { error: 'Ce lien d’invitation ne marche plus.' };
      return { error: problemDetail(error) ?? 'Tu n’as pas pu rejoindre l’équipe. Réessaie.' };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/**
 * A captain makes the team's invitation link, or a new one: the old one stops working. Resolves
 * with an error message, or null.
 */
export function useRenewInviteLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (teamId: string) => {
      const { response, error } = await api.POST('/api/teams/{id}/invite-link', {
        params: { path: { id: teamId } },
      });
      return response.ok ? null : (problemDetail(error) ?? 'Le lien n’a pas pu être créé.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/** A captain turns the team's invitation link off. Resolves with an error message, or null. */
export function useDisableInviteLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (teamId: string) => {
      const { response, error } = await api.DELETE('/api/teams/{id}/invite-link', {
        params: { path: { id: teamId } },
      });
      return response.ok ? null : (problemDetail(error) ?? 'Ça n’a pas marché. Réessaie.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

/**
 * A captain makes the link a guest of the team uses to take back their profile (US-52). A new
 * one kills the one made before.
 */
export function useTeamGuestClaimLink(teamId: string) {
  return useMutation({
    mutationFn: async (guestId: string): Promise<MadeClaimLink> => {
      const { data, response } = await api.POST('/api/teams/{id}/guests/{guestId}/claim-link', {
        params: { path: { id: teamId, guestId } },
      });
      if (data?.token) return { token: data.token, expiresAt: data.expiresAt };
      return {
        error:
          response.status === 403
            ? 'Seul le capitaine peut créer ce lien.'
            : 'Le lien n’a pas pu être créé. Réessaie.',
      };
    },
  });
}
