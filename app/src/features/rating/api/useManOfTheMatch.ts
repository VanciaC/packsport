import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';
import { problemDetail } from '@/shared/api/problem';

import { ratingKeys } from './usePlayerCard';

export type Ballot = components['schemas']['BallotResponse'];

const ballotKey = (matchId: string) => [...ratingKeys.all, 'man-of-the-match', matchId] as const;

/** The man-of-the-match vote of a match as the player sees it (US-25, #45). */
export function useManOfTheMatch(matchId: string | undefined) {
  return useQuery({
    queryKey: ballotKey(matchId ?? ''),
    enabled: Boolean(matchId),
    queryFn: async () =>
      (
        await api.GET('/api/matches/{matchId}/man-of-the-match', {
          params: { path: { matchId: matchId! } },
        })
      ).data ?? null,
  });
}

/** The API's refusal in the player's words. */
function refusal(status: number, detail: string | undefined): string {
  if (status === 409) return 'Le vote pour ce match est fermé.';
  if (detail?.includes('winning team'))
    return 'L’homme du match est un joueur de l’équipe gagnante.';
  return 'Ton vote n’a pas pu être enregistré. Réessaie.';
}

/**
 * Votes, or changes the vote (PUT /api/matches/{id}/man-of-the-match). The answer is the new
 * ballot, put straight in the cache so the votes move at once; the cards are refetched.
 */
export function useVoteManOfTheMatch(matchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (playerId: string): Promise<string | null> => {
      const { data, response, error } = await api.PUT('/api/matches/{matchId}/man-of-the-match', {
        params: { path: { matchId } },
        body: { playerId },
      });
      if (!response.ok || !data) return refusal(response.status, problemDetail(error));
      queryClient.setQueryData(ballotKey(matchId), data);
      void queryClient.invalidateQueries({ queryKey: [...ratingKeys.all, 'card'] });
      return null;
    },
  });
}
