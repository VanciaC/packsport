import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isExpired, parseDraft, type MatchDraft } from '../model/draft';
import { clearDraftText, loadDraftText, saveDraftText } from '../model/draftStorage';
import type { NewMatchForm } from '../model/newMatch';
import { matchKeys } from './useMyMatches';

const draftKey = (playerId: string) => [...matchKeys.all, 'draft', playerId] as const;

/**
 * The player's "Enregistrer un match" draft on this device (#153), or null. An expired one is
 * deleted on the way, so it is never offered. Through TanStack Query, like the API data, so
 * "Mes matchs" and "Enregistrer un match" see the same draft.
 */
export function useMatchDraft(playerId: string | undefined) {
  return useQuery({
    queryKey: draftKey(playerId ?? ''),
    enabled: Boolean(playerId),
    staleTime: Infinity,
    queryFn: async (): Promise<MatchDraft | null> => {
      const draft = parseDraft(await loadDraftText(playerId!));
      if (draft && isExpired(draft)) {
        await clearDraftText(playerId!);
        return null;
      }
      return draft;
    },
  });
}

/** Saves the form as the draft (`form`), or deletes the draft (`null`). */
export function useWriteMatchDraft(playerId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (form: NewMatchForm | null): Promise<MatchDraft | null> => {
      if (!playerId) return null;
      if (form === null) {
        await clearDraftText(playerId);
        return null;
      }
      const draft: MatchDraft = { form, savedAt: new Date().toISOString() };
      await saveDraftText(playerId, JSON.stringify(draft));
      return draft;
    },
    onSuccess: (draft) => {
      if (playerId) queryClient.setQueryData(draftKey(playerId), draft);
    },
  });
}
