import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

import { matchKeys } from './useMyMatches';

type Raw = components['schemas']['OpponentRequestResponse'];
type Side = components['schemas']['SideResponse'];

/** A request with its match's fields filled (the generated type leaves them all optional). */
export type OpponentRequest = Omit<Raw, 'match'> & {
  match: NonNullable<Raw['match']> & {
    id: string;
    sideA: Side;
    sideB: Side;
    playersPerSide: number;
    maxSubstitutes: number;
  };
};

const filled = (request: Raw): OpponentRequest[] => {
  const match = request.match;
  if (!match?.id || !match.sideA || !match.sideB) return [];
  return [
    {
      ...request,
      match: {
        ...match,
        id: match.id,
        sideA: match.sideA,
        sideB: match.sideB,
        playersPerSide: match.playersPerSide ?? 5,
        maxSubstitutes: match.maxSubstitutes ?? 0,
      },
    },
  ];
};

const requestsKey = () => [...matchKeys.all, 'opponent-requests'] as const;

/**
 * #270: the matches a team I captain or manage was invited to as the opponent, to answer: tick
 * who played, or decline. Latest played first.
 */
export function useOpponentRequests(enabled = true) {
  return useQuery({
    queryKey: requestsKey(),
    enabled,
    queryFn: async () => ((await api.GET('/api/me/opponent-requests')).data ?? []).flatMap(filled),
  });
}

/**
 * Answers for the team: `playerIds` (the members who played) to accept, null to decline.
 * Resolves with an error message, or null.
 */
export function useAnswerOpponentRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, playerIds }: { matchId: string; playerIds: string[] | null }) => {
      const path = { params: { path: { matchId } } };
      const { response, error } = playerIds
        ? await api.POST('/api/matches/{matchId}/opponent/accept', {
            ...path,
            body: { playerIds },
          })
        : await api.POST('/api/matches/{matchId}/opponent/decline', path);
      if (response.ok) return null;
      if (response.status === 404) return 'Ce match n’existe plus.';
      return problemDetail(error) ?? 'Ta réponse n’a pas pu être envoyée. Réessaie.';
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKeys.all }),
  });
}
