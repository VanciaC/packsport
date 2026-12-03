import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, publicApi } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

/** Whose profile a guest's link takes back, and who sent it (US-52). */
export type GuestClaim = components['schemas']['GuestClaimPreview'];

const claimKey = (token: string) => ['account', 'guest-claim', token] as const;

/** The guest a link takes back, without an account. Null when the link no longer works. */
export function useGuestClaim(token: string | null | undefined) {
  return useQuery({
    queryKey: claimKey(token ?? ''),
    enabled: Boolean(token),
    retry: false,
    queryFn: async (): Promise<GuestClaim | null> => {
      const { data, response } = await publicApi.GET('/api/public/guest-claims/{token}', {
        params: { path: { token: token! } },
      });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Guest claim: ${response.status}`);
      return data ?? null;
    },
  });
}

/** The merge refused: the dates of the matches the guest and the player both played. */
type Refused = { error: string; sharedMatches?: string[] };

/**
 * A registered player takes back the guest's profile: their matches and ratings move to the
 * account. Resolves with null, or with what went wrong.
 */
export function useMergeGuest(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<Refused | null> => {
      const { response, error } = await api.POST('/api/me/guest-claims/{token}', {
        params: { path: { token } },
      });
      if (response.ok) return null;
      if (response.status === 404) {
        return {
          error: 'Ce lien ne marche plus. Demande un nouveau lien à celui qui te l’a envoyé.',
        };
      }
      if (response.status === 409) {
        // The 409's problem detail lists them; the OpenAPI does not describe errors yet.
        const shared = (error as { sharedMatches?: string[] } | undefined)?.sharedMatches ?? [];
        return {
          error:
            'Ton compte et cet invité ont joué le même match : ce sont sûrement deux personnes différentes. Rien n’a été modifié.',
          sharedMatches: shared,
        };
      }
      return { error: 'La récupération n’a pas marché. Réessaie.' };
    },
    // The card, the matches and the teams all change.
    onSuccess: (refused) => (refused ? undefined : queryClient.invalidateQueries()),
  });
}
