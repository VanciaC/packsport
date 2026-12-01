import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import type { PlayingChanges } from '../model/playingDraft';

/**
 * Saves the "Sur le terrain" form (#138): position and atout of a sport, strong foot (US-03,
 * US-56) and what the card shows, one route each, only for what changed. Resolves with an
 * error message, or null once everything is saved and the data refetched, so the form shows
 * the saved values right away. The card, owned by another feature, shows them too: everything
 * is refetched, as after a new photo.
 */
export function useSavePlayingProfile(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: PlayingChanges): Promise<string | null> => {
      const path = { sportCode };
      const requests: (() => Promise<{ response: Response }>)[] = [];
      if (changes.position) {
        const positionCode = changes.position;
        requests.push(() =>
          api.PUT('/api/me/positions/{sportCode}', { params: { path }, body: { positionCode } }),
        );
      }
      if (changes.strongFoot) {
        const strongFoot = changes.strongFoot;
        requests.push(() => api.PUT('/api/me/strong-foot', { body: { strongFoot } }));
      }
      if (changes.atout) {
        const atoutCode = changes.atout;
        requests.push(() =>
          api.PUT('/api/me/atouts/{sportCode}', { params: { path }, body: { atoutCode } }),
        );
      }
      if (changes.display) {
        const body = changes.display;
        requests.push(() => api.PUT('/api/me/card-display', { body }));
      }
      // One after the other: the first refusal stops the rest, and the message says so.
      for (const request of requests) {
        const { response } = await request();
        if (!response.ok) return 'Tes modifications n’ont pas pu être enregistrées. Réessaie.';
      }
      return null;
    },
    // Awaited by mutateAsync: the form only clears its edits once the saved values are back.
    // Refetched after a refusal too: the parts sent before it were saved.
    onSettled: () => queryClient.invalidateQueries(),
  });
}
