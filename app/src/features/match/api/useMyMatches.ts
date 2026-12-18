import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';
import { problemDetail } from '@/shared/api/problem';

import { followUps } from '../model/followUps';

export type MyMatch = components['schemas']['MyMatchResponse'];
type CreateMatch = components['schemas']['CreatePickupMatchRequest'];

export const matchKeys = {
  all: ['match'] as const,
  mine: () => [...matchKeys.all, 'mine'] as const,
};

const fetchMine = async () => (await api.GET('/api/me/matches')).data ?? [];

/** "Mes matchs" (GET /api/me/matches): played in or created, latest first, players included. */
export function useMyMatches() {
  return useQuery({ queryKey: matchKeys.mine(), queryFn: fetchMine });
}

/** #349: the scores my team must answer and the stats to enter, from "Mes matchs". */
export function useMatchFollowUps(enabled = true) {
  return useQuery({ queryKey: matchKeys.mine(), queryFn: fetchMine, enabled, select: followUps });
}

/**
 * Creates a pickup match (POST /api/matches, US-13, US-19). Resolves with an error message,
 * or null once created; "Mes matchs" is refetched.
 */
export function useCreateMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateMatch): Promise<string | null> => {
      const { response, error } = await api.POST('/api/matches', { body });
      if (response.ok) return null;
      return response.status === 400
        ? (problemDetail(error) ?? 'Vérifie le match : une information n’a pas été acceptée.')
        : 'Le match n’a pas pu être créé. Réessaie.';
    },
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries({ queryKey: matchKeys.all });
    },
  });
}
