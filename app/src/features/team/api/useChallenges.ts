import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fullHandle } from '@/features/player';
import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

import { teamKeys } from './useTeams';

export type Challenge = components['schemas']['ChallengeResponse'];
export type TeamSummary = components['schemas']['TeamSummaryResponse'];

const challengeKeys = {
  mine: () => [...teamKeys.all, 'challenges'] as const,
  byHandle: (handle: string) => [...teamKeys.all, 'handle', handle.toLowerCase()] as const,
};

/**
 * The teams a full handle leads to (US-53): the team "Les Bleus#X4K", then the teams of the
 * player "Hugo#K7Q". Asked only once the handle is complete: no search by a part of a name.
 */
export function useTeamsByHandle(text: string) {
  const handle = fullHandle(text);
  return {
    handle,
    ...useQuery({
      queryKey: challengeKeys.byHandle(handle ?? ''),
      enabled: handle !== null,
      staleTime: 30_000,
      queryFn: async () =>
        (await api.GET('/api/teams/by-handle', { params: { query: { handle: handle! } } })).data ??
        [],
    }),
  };
}

/**
 * The challenges of my teams (US-53): received and not answered yet, soonest first; and sent,
 * whatever became of them, until a week after the match.
 */
export function useChallenges(enabled = true) {
  return useQuery({
    queryKey: challengeKeys.mine(),
    enabled,
    queryFn: async () => (await api.GET('/api/me/challenges')).data ?? { received: [], sent: [] },
  });
}

type Send = {
  teamId: string;
  body: components['schemas']['SendChallengeRequest'];
};

/** A member of my team challenges another team. Resolves with an error message, or null. */
export function useSendChallenge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teamId, body }: Send) => {
      const { response, error } = await api.POST('/api/teams/{teamId}/challenges', {
        params: { path: { teamId } },
        body,
      });
      return response.ok ? null : (problemDetail(error) ?? 'Le défi n’a pas pu être envoyé.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: challengeKeys.mine() }),
  });
}

/**
 * Accepts a challenge my team received: the match is created. Resolves with its id, or with an
 * error message.
 */
export function useAcceptChallenge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<{ matchId: string } | { error: string }> => {
      const { data, response, error } = await api.PUT('/api/me/challenges/{id}', {
        params: { path: { id } },
      });
      if (response.ok && data?.matchId) return { matchId: data.matchId };
      return { error: problemDetail(error) ?? 'Le défi n’a pas pu être accepté.' };
    },
    // The new match shows in "Mes matchs" too.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

/**
 * Declines a challenge my team received, or takes back one it sent. Resolves with an error
 * message, or null.
 */
export function useDeclineChallenge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { response, error } = await api.DELETE('/api/me/challenges/{id}', {
        params: { path: { id } },
      });
      return response.ok || response.status === 404
        ? null
        : (problemDetail(error) ?? 'Ça n’a pas marché. Réessaie.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: challengeKeys.mine() }),
  });
}
