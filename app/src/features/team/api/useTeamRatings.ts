import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';

import { teamKeys } from './useTeams';

export type MatchTeamRatings = components['schemas']['MatchTeamRatingsResponse'];
export type TeamRatingSummary = components['schemas']['TeamRatingSummaryResponse'];

const matchKey = (matchId: string) => [...teamKeys.all, 'team-ratings', 'match', matchId] as const;
const teamKey = (teamId: string) => [...teamKeys.all, 'team-ratings', 'team', teamId] as const;

/** Both sides' collective ratings of a match (US-55), and what the player gave each. */
export function useMatchTeamRatings(matchId: string | undefined) {
  return useQuery({
    queryKey: matchKey(matchId ?? ''),
    enabled: Boolean(matchId),
    queryFn: async () =>
      (
        await api.GET('/api/matches/{matchId}/team-ratings', {
          params: { path: { matchId: matchId! } },
        })
      ).data ?? null,
  });
}

/**
 * Rates a side, or changes the rating (US-55). The answer is the match's ratings, put straight
 * in the cache. Resolves with an error message, or null.
 */
export function useRateTeam(matchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      side,
      scores,
    }: {
      side: 'A' | 'B';
      scores: Record<string, number>;
    }): Promise<string | null> => {
      const { data, response, error } = await api.PUT(
        '/api/matches/{matchId}/team-ratings/{side}',
        {
          params: { path: { matchId, side } },
          body: { scores },
        },
      );
      if (!response.ok || !data) {
        if (response.status === 409) return 'La note d’équipe est fermée pour ce match.';
        return problemDetail(error) ?? 'Ta note n’a pas pu être enregistrée. Réessaie.';
      }
      queryClient.setQueryData(matchKey(matchId), data);
      void queryClient.invalidateQueries({ queryKey: [...teamKeys.all, 'team-ratings', 'team'] });
      return null;
    },
  });
}

/** A team's collective ratings over the matches it played as a side (US-53, US-55). */
export function useTeamRatingSummary(teamId: string | undefined) {
  return useQuery({
    queryKey: teamKey(teamId ?? ''),
    enabled: Boolean(teamId),
    queryFn: async () =>
      (
        await api.GET('/api/teams/{teamId}/team-ratings', {
          params: { path: { teamId: teamId! } },
        })
      ).data ?? null,
  });
}
