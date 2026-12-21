import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';

import { matchKeys } from './useMyMatches';

const sheetKey = (matchId: string) => [...matchKeys.all, 'sheet', matchId] as const;

/** One match as the API stores it (GET /api/matches/{id}): score and the stats entered. */
export function useMatch(matchId: string | undefined) {
  return useQuery({
    queryKey: sheetKey(matchId ?? ''),
    enabled: Boolean(matchId),
    queryFn: async () =>
      (await api.GET('/api/matches/{id}', { params: { path: { id: matchId! } } })).data ?? null,
  });
}

/** The API's refusal, in the player's words when it is a known rule. */
function refusal(status: number, detail: string | undefined, fallback: string): string {
  // #373: the stats stay open after validation, until the end of the rating window.
  if (status === 409 && detail?.includes('rating window')) {
    return 'La notation est finie : les stats de ce match ne changent plus.';
  }
  if (status === 409) return 'Ce match est validé : son score ne change plus.';
  if (status === 400 && detail?.includes('guest has no account')) {
    return 'Un invité n’a pas l’app : remplis ses stats toi-même.';
  }
  if (status === 400 && detail?.includes('Only a side referent')) {
    return 'Seul le référent de l’équipe, ou le créateur du match, peut saisir.';
  }
  // #269: the lineup is final at the validation.
  if (status === 400 && detail?.includes('Wait for the invited players')) {
    return 'Des joueurs invités n’ont pas encore répondu : attends leur réponse (2 jours au plus) ou annule leur invitation.';
  }
  if (status === 400 && detail?.includes('needed to validate')) {
    return 'Une équipe n’a plus assez de joueurs : ajoute un invité pour la compléter.';
  }
  if (status === 400 && detail) return detail;
  return fallback;
}

/**
 * Saves the work of a match sheet (US-15, US-17) and refetches everything: a score opens the
 * rating of the match (#128), stats feed the cards. Resolves with an error message, or null.
 */
function useSheetMutation<T>(run: (input: T) => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () => queryClient.invalidateQueries(),
  });
}

/** Enters or corrects the final score (PUT /api/matches/{id}/score), one period in football. */
export function useRecordScore(matchId: string) {
  return useSheetMutation(async ({ a, b }: { a: number; b: number }) => {
    const { response, error } = await api.PUT('/api/matches/{id}/score', {
      params: { path: { id: matchId } },
      body: { periods: [{ sideA: a, sideB: b }] },
    });
    return response.ok
      ? null
      : refusal(
          response.status,
          problemDetail(error),
          'Le score n’a pas pu être enregistré. Réessaie.',
        );
  });
}

/**
 * Enters the stats of several players, one request each, stopping at the first refusal. #373: a
 * null stat is "Je sais plus".
 */
export function useRecordStats(matchId: string) {
  return useSheetMutation(
    async (lines: readonly { playerId: string; stats: Record<string, number | null> }[]) => {
      for (const { playerId, stats } of lines) {
        const { response, error } = await api.PUT('/api/matches/{id}/players/{playerId}/stats', {
          params: { path: { id: matchId, playerId } },
          body: { stats: nullable(stats) },
        });
        if (!response.ok)
          return refusal(
            response.status,
            problemDetail(error),
            'Les stats n’ont pas pu être enregistrées. Réessaie.',
          );
      }
      return null;
    },
  );
}

/**
 * #350: the player declares their own stats (PUT /api/matches/{id}/my-stats); #373: null for a
 * stat they don't remember.
 */
export function useDeclareStats(matchId: string) {
  return useSheetMutation(async (stats: Record<string, number | null>) => {
    const { response, error } = await api.PUT('/api/matches/{id}/my-stats', {
      params: { path: { id: matchId } },
      body: { stats: nullable(stats) },
    });
    return response.ok
      ? null
      : refusal(
          response.status,
          problemDetail(error),
          'Tes stats n’ont pas pu être envoyées. Réessaie.',
        );
  });
}

/** #350: the manager of the player's side accepts their declaration, or turns it down. */
export function useAnswerDeclaration(matchId: string) {
  return useSheetMutation(async ({ playerId, accept }: { playerId: string; accept: boolean }) => {
    const path = { params: { path: { id: matchId, playerId } } };
    const { response, error } = accept
      ? await api.POST('/api/matches/{id}/players/{playerId}/stats/declaration/acceptance', path)
      : await api.DELETE('/api/matches/{id}/players/{playerId}/stats/declaration', path);
    return response.ok
      ? null
      : refusal(
          response.status,
          problemDetail(error),
          'Ta réponse n’a pas pu être envoyée. Réessaie.',
        );
  });
}

/**
 * #373: the manager of a side asks some of its players for their stats (POST
 * /api/matches/{id}/stat-requests), one with "Demander ses stats", the rest with "Demander aux N
 * joueurs restants".
 */
export function useAskStats(matchId: string) {
  return useSheetMutation(async (playerIds: readonly string[]) => {
    const { response, error } = await api.POST('/api/matches/{id}/stat-requests', {
      params: { path: { id: matchId } },
      body: { playerIds: [...playerIds] },
    });
    return response.ok
      ? null
      : refusal(
          response.status,
          problemDetail(error),
          'La demande n’a pas pu être envoyée. Réessaie.',
        );
  });
}

/**
 * #373: the player saw that the manager corrected their stats
 * (POST /api/matches/{id}/my-stats/correction/seen); only "Mes matchs" is refetched.
 */
export function useSeeStatCorrection(matchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.POST('/api/matches/{id}/my-stats/correction/seen', {
        params: { path: { id: matchId } },
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: matchKeys.mine() }),
  });
}

/** The player opened a match someone else put them in: "Inscrit à un match" goes away. */
export function useSeeAddition(matchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.POST('/api/matches/{id}/added/seen', { params: { path: { id: matchId } } });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: matchKeys.mine() }),
  });
}

/**
 * #394: "Marquer comme fait" on "Inscrit à un match" or "Tes stats ont été corrigées", from a news
 * panel: the same as opening the match, for any match.
 */
export function useSeeMatchNews() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, what }: { matchId: string; what: 'added' | 'corrected' }) => {
      const params = { params: { path: { id: matchId } } };
      await (what === 'added'
        ? api.POST('/api/matches/{id}/added/seen', params)
        : api.POST('/api/matches/{id}/my-stats/correction/seen', params));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: matchKeys.mine() }),
  });
}

/**
 * The API writes a stat nobody remembers as null (#373), which its schema does not say: the map
 * of numbers it declares is what the generated client accepts.
 */
function nullable(stats: Record<string, number | null>): Record<string, number> {
  return stats as Record<string, number>;
}

/**
 * The creator validates the match (POST /api/matches/{id}/validation, US-16): its score can't
 * change afterwards; the stats stay open during the rating window (#373).
 */
export function useValidateMatch(matchId: string) {
  return useSheetMutation(async (_: void) => {
    const { response, error } = await api.POST('/api/matches/{id}/validation', {
      params: { path: { id: matchId } },
    });
    return response.ok
      ? null
      : refusal(
          response.status,
          problemDetail(error),
          'Le match n’a pas pu être validé. Réessaie.',
        );
  });
}

/**
 * A player registered by a friend takes themselves out (POST /api/matches/{id}/withdrawal, #269),
 * until the match is validated.
 */
export function useWithdrawFromMatch(matchId: string) {
  return useSheetMutation(async (_: void) => {
    const { response } = await api.POST('/api/matches/{id}/withdrawal', {
      params: { path: { id: matchId } },
    });
    if (response.ok) return null;
    return response.status === 409
      ? 'Ce match est validé : on ne peut plus s’en retirer.'
      : 'Tu n’as pas pu te retirer du match. Réessaie.';
  });
}

/**
 * The creator deletes the match (DELETE /api/matches/{id}, US-16), with its players present,
 * their stats and the ratings given on it.
 */
export function useDeleteMatch(matchId: string) {
  return useSheetMutation(async (_: void) => {
    const { response } = await api.DELETE('/api/matches/{id}', {
      params: { path: { id: matchId } },
    });
    if (response.ok) return null;
    return response.status === 403
      ? 'Seul le créateur du match peut le supprimer.'
      : 'Le match n’a pas pu être supprimé. Réessaie.';
  });
}
