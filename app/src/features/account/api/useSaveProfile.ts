import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import type { ProfileChanges } from '../model/profileDraft';

type Request = () => Promise<{ response: Response }>;

/** The message for a refused part: the handle taken (409) has its own. */
function refusal(status: number): string {
  if (status === 409) return 'Ce pseudo avec ce tag est déjà pris : choisis un autre tag.';
  if (status === 400) return 'Vérifie ce que tu as saisi : une valeur n’a pas été acceptée.';
  return 'Tes modifications n’ont pas pu être enregistrées. Réessaie.';
}

/**
 * Saves the "Mon profil" form (#138): identity (US-03), position and atout of a sport, strong
 * foot (US-03, US-56) and what the card shows, one route each, only for what changed. The
 * identity goes first: a taken handle stops everything before the rest is sent. Resolves with
 * an error message, or null once everything is saved and the data refetched, so the form shows
 * the saved values right away. The name and the card show in other features: everything is
 * refetched, as after a new photo.
 */
export function useSaveProfile(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: ProfileChanges): Promise<string | null> => {
      const path = { sportCode };
      const requests: Request[] = [];
      if (changes.identity) {
        const body = changes.identity;
        // An empty name is sent as is: the API takes a blank name as no name, as at sign-up.
        requests.push(() => api.PUT('/api/me/identity', { body }));
      }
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
      // One after the other: the first refusal stops the rest, and the message says why.
      for (const request of requests) {
        const { response } = await request();
        if (!response.ok) return refusal(response.status);
      }
      return null;
    },
    // Awaited by mutateAsync: the form only clears its edits once the saved values are back.
    // Refetched after a refusal too: the parts sent before it were saved.
    onSettled: () => queryClient.invalidateQueries(),
  });
}
