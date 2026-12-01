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

/** What the card shows (PUT /api/me/card-display); hiding something keeps the choice. */
export type CardDisplay = { showPosition: boolean; showStrongFoot: boolean; showAtout: boolean };

export function useChangeCardDisplay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (display: CardDisplay) => {
      const { response } = await api.PUT('/api/me/card-display', { body: display });
      return response.ok ? null : 'Ton choix n’a pas pu être enregistré. Réessaie.';
    },
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries();
    },
  });
}

/** US-56: the atout of the card in a sport (PUT /api/me/atouts/{sport}). */
export function useChangeAtout(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (atoutCode: string) => {
      const { response } = await api.PUT('/api/me/atouts/{sportCode}', {
        params: { path: { sportCode } },
        body: { atoutCode },
      });
      return response.ok ? null : 'Ton atout n’a pas pu être enregistré. Réessaie.';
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
