import { useMutation, useQueryClient } from '@tanstack/react-query';

import { accountKeys, useMe } from '@/features/account';
import { ratingKeys } from '@/features/rating';
import { api } from '@/shared/api/client';

/**
 * Saves the title of my card (US-56, #307), or takes it off with null. Picking one when I had
 * hidden it in "Réglages" shows it again: I just chose it to see it.
 */
export function useChangeCardTitle(sportCode: string) {
  const queryClient = useQueryClient();
  const me = useMe().data;
  return useMutation({
    // One after the other: two quick picks must be saved in their order.
    scope: { id: 'card-title' },
    mutationFn: async (atoutCode: string | null) => {
      const params = { path: { sportCode } };
      const { response } = atoutCode
        ? await api.PUT('/api/me/atouts/{sportCode}', { params, body: { atoutCode } })
        : await api.DELETE('/api/me/atouts/{sportCode}', { params });
      if (!response.ok) throw new Error(`Card title failed: ${response.status}`);
      if (atoutCode && me && !me.showAtout) {
        const { response: shown } = await api.PUT('/api/me/card-display', {
          body: {
            showAtout: true,
            showPosition: me.showPosition ?? true,
            showStrongFoot: me.showStrongFoot ?? true,
            showManOfTheMatch: me.showManOfTheMatch ?? true,
          },
        });
        if (!shown.ok) throw new Error(`Card display failed: ${shown.status}`);
      }
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: accountKeys.me() }),
        queryClient.invalidateQueries({ queryKey: ratingKeys.all }),
      ]),
  });
}
