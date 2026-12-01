import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import type { Scores } from '../model/rateMatch';
import { ratingKeys } from './usePlayerCard';

const selfKeys = {
  history: (sportCode: string) => [...ratingKeys.all, 'self-assessments', 'me', sportCode] as const,
};

/**
 * The logged-in player's self-assessments in a sport (US-04), newest first: the latest one
 * fills the sliders when the player assesses again.
 */
export function useSelfAssessments(sportCode: string) {
  return useQuery({
    queryKey: selfKeys.history(sportCode),
    queryFn: async () =>
      (await api.GET('/api/me/self-assessments', { params: { query: { sportCode } } })).data ?? [],
  });
}

/**
 * Records a new self-assessment (POST: each one is kept for the history). Resolves with an
 * error message, or null once saved; the card's "ressenti" (US-30) is refetched.
 */
export function useSaveSelfAssessment(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ scores, comment }: { scores: Scores; comment: string }) => {
      const { response } = await api.POST('/api/me/self-assessments', {
        body: { sportCode, scores, comment: comment.trim() || undefined },
      });
      return response.ok ? null : 'Ton auto-évaluation n’a pas pu être enregistrée. Réessaie.';
    },
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries({ queryKey: ratingKeys.all });
    },
  });
}
