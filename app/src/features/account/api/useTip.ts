import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

import { showsTip, type Tip } from '../model/tips';
import { accountKeys } from './queryKeys';
import { useMe } from './useMe';

type Me = components['schemas']['MeResponse'];

/**
 * Tells the API a tip was seen (#371). The cached player learns it first (optimistic update): the
 * tip closes at once, and the next one on the screen can show. Should the request fail, the tip
 * stays closed for this session and comes back next time, which is better than nagging now.
 */
export function useMarkTipSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (tip: Tip) => {
      await api.PUT('/api/me/tips/{tip}', { params: { path: { tip } } });
    },
    onMutate: (tip) => {
      queryClient.setQueryData<Me | null>(accountKeys.me(), (me) =>
        me && !me.seenTips?.includes(tip) ? { ...me, seenTips: [...(me.seenTips ?? []), tip] } : me,
      );
    },
  });
}

/**
 * A tip of the logged-in player: `visible` while not seen yet and once `after` is (the welcome
 * tour by default: no screen tip shows under it), `dismiss` closes it for good, on every device.
 */
export function useTip(tip: Tip, after: Tip | null = 'WELCOME') {
  const me = useMe();
  const { mutate } = useMarkTipSeen();
  const visible = showsTip(tip, me.data?.seenTips, after ?? undefined);
  const dismiss = useCallback(() => mutate(tip), [mutate, tip]);
  return { visible, dismiss };
}
