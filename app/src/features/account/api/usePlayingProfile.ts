import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import type { StrongFoot } from '../model/strongFoot';

/**
 * US-03: the strong foot and the favourite position, saved as soon as the player taps them
 * (PUT /api/me/strong-foot, PUT /api/me/positions/{sport}). Resolve with an error message, or
 * null once saved. The position shows on the card, owned by another feature: everything is
 * refetched, as after a new photo.
 */
export function useChangeStrongFoot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (strongFoot: StrongFoot) => {
      const { response } = await api.PUT('/api/me/strong-foot', { body: { strongFoot } });
      return response.ok ? null : 'Ton pied fort n’a pas pu être enregistré. Réessaie.';
    },
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries();
    },
  });
}

export function useChangePosition(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (positionCode: string) => {
      const { response } = await api.PUT('/api/me/positions/{sportCode}', {
        params: { path: { sportCode } },
        body: { positionCode },
      });
      return response.ok ? null : 'Ton poste n’a pas pu être enregistré. Réessaie.';
    },
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries();
    },
  });
}
