import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { Sex } from '@/shared/grammar';

import { ratingKeys } from './usePlayerCard';

/**
 * The matches the logged-in player can still rate (#128), latest first, each with its
 * teammates and what the player already gave them. Feeds the "Noter" screen and the count on
 * the tab bar.
 */
export function useMatchesToRate(enabled = true) {
  return useQuery({
    queryKey: ratingKeys.toRate(),
    enabled,
    queryFn: async () => (await api.GET('/api/me/matches-to-rate')).data ?? [],
  });
}

/**
 * Players left to rate over every open match: the count on the "Noter" entry. `enabled`:
 * false until the player is logged in, so no request goes out without a session.
 */
export function useLeftToRate(enabled = true): number {
  const { data } = useMatchesToRate(enabled);
  return (data ?? []).reduce((sum, match) => sum + (match.leftToRate ?? 0), 0);
}

/** A match whose teammates wait for my rating (#393): one row of "Du nouveau !" each. */
export type LeftToRate = { matchId: string; playedAt?: string; left: number; sexes: Sex[] };

/** The open matches with teammates left to rate, latest first, and who is left in each. */
export function useLeftToRateByMatch(enabled = true): LeftToRate[] {
  const { data } = useMatchesToRate(enabled);
  return (data ?? []).flatMap((match) =>
    match.matchId && (match.leftToRate ?? 0) > 0
      ? [
          {
            matchId: match.matchId,
            playedAt: match.playedAt,
            left: match.leftToRate ?? 0,
            sexes: (match.teammates ?? [])
              .filter((teammate) => teammate.given == null && !teammate.skipped)
              .map((teammate) => teammate.sex),
          },
        ]
      : [],
  );
}

export type SkipPlayer = { matchId: string; playerId: string };

/**
 * "Pas assez vu" (US-21): the player will not rate this teammate, and a rating already sent is
 * withdrawn. Rating them later takes the skip back. Resolves with an error message, or null.
 */
export function useSkipPlayer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, playerId }: SkipPlayer) => {
      const { response, error } = await api.PUT('/api/matches/{matchId}/ratings/{playerId}/skip', {
        params: { path: { matchId, playerId } },
      });
      if (response.ok) return null;
      if (response.status === 409) {
        return problemDetail(error) ?? 'Les notes de ce match sont fermées.';
      }
      return problemDetail(error) ?? 'Ton choix n’a pas pu être envoyé. Réessaie.';
    },
    // The count on the tab bar changes, and a withdrawn rating can change a card.
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries({ queryKey: ratingKeys.all });
    },
  });
}

export type RatePlayer = {
  matchId: string;
  playerId: string;
  scores: Record<string, number>;
  /** US-58: the rated player sees the rater's name; anonymous by default. */
  signed: boolean;
};

/**
 * Sends one teammate's rating (US-20), or replaces it while the window is open. Resolves with
 * an error message, or null, so the screen can keep the values and say what went wrong.
 */
export function useRatePlayer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, playerId, scores, signed }: RatePlayer) => {
      const { response, error } = await api.PUT('/api/matches/{matchId}/ratings/{playerId}', {
        params: { path: { matchId, playerId } },
        body: { scores, signed },
      });
      if (response.ok) return null;
      if (response.status === 409) {
        return problemDetail(error) ?? 'Les notes de ce match sont fermées.';
      }
      return problemDetail(error) ?? 'Ta note n’a pas pu être envoyée. Réessaie.';
    },
    // The count on the tab bar and the cards (once a category reaches three raters) change.
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries({ queryKey: ratingKeys.all });
    },
  });
}
