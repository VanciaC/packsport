import { useMutation } from '@tanstack/react-query';

import type { MadeClaimLink } from '@/features/account';
import { api } from '@/shared/api/client';

/**
 * The match's creator makes the link a guest of the match uses to take back their profile
 * (US-52). A new one kills the one made before.
 */
export function useMatchGuestClaimLink(matchId: string) {
  return useMutation({
    mutationFn: async (guestId: string): Promise<MadeClaimLink> => {
      const { data, response } = await api.POST(
        '/api/matches/{matchId}/guests/{guestId}/claim-link',
        { params: { path: { matchId, guestId } } },
      );
      if (data?.token) return { token: data.token, expiresAt: data.expiresAt };
      return {
        error:
          response.status === 403
            ? 'Seul le créateur du match peut créer ce lien.'
            : 'Le lien n’a pas pu être créé. Réessaie.',
      };
    },
  });
}
