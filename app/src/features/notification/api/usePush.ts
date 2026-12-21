import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { api } from '@/shared/api/client';

import { withDefaults, type PushCategory } from '../model/categories';
import { offersPush, pushSupport, type PushSupport } from '../model/pushSupport';
import { currentSubscription, pushEnvironment, subscribe } from './browserPush';

/** Cache keys of the notification feature. */
export const pushKeys = {
  all: ['push'] as const,
  publicKey: () => [...pushKeys.all, 'public-key'] as const,
  device: () => [...pushKeys.all, 'device'] as const,
  preferences: () => [...pushKeys.all, 'preferences'] as const,
};

/** The server's VAPID key; null when it sends no push (no key configured, 404). */
export function usePushPublicKey(enabled: boolean) {
  return useQuery({
    queryKey: pushKeys.publicKey(),
    enabled,
    // It only changes with a new deployment that cuts off every device anyway.
    staleTime: Infinity,
    queryFn: async (): Promise<string | null> => {
      const { data, response } = await api.GET('/api/push/public-key');
      if (response.status === 404) return null;
      if (!data?.publicKey) throw new Error(`Public key: ${response.status}`);
      return data.publicKey;
    },
  });
}

export type DevicePush = { support: PushSupport; on: boolean };

/**
 * What this browser offers, and whether pushes are on here: allowed and subscribed. Read again
 * when the player comes back to the tab, since they may have changed the permission in the
 * browser's settings meanwhile.
 */
export function useDevicePush() {
  return useQuery({
    queryKey: pushKeys.device(),
    queryFn: async (): Promise<DevicePush> => {
      const env = pushEnvironment();
      const support = pushSupport(env);
      if (support !== 'ready') return { support, on: false };
      const subscription = await currentSubscription();
      return { support, on: env.permission === 'granted' && subscription !== null };
    },
  });
}

/** Whether to offer turning pushes on for this device (#405); false until everything is known. */
export function usePushOffer(): boolean {
  const { data } = useDevicePush();
  const support = data?.support ?? 'hidden';
  const publicKey = usePushPublicKey(support === 'ready' || support === 'install-first');
  return offersPush(support, data?.on ?? false, !!publicKey.data);
}

/** How turning pushes on ended. */
export type TurnOnResult = 'on' | 'denied' | 'dismissed' | 'failed';

/** Sends this browser's subscription to the API; false if it refused it. */
async function register(subscription: PushSubscriptionJSON): Promise<boolean> {
  const { endpoint, keys } = subscription;
  if (!endpoint || !keys?.p256dh || !keys.auth) return false;
  const { response } = await api.POST('/api/me/push-subscriptions', {
    body: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
  });
  return response.ok;
}

/**
 * Turns pushes on for this device. The caller asks the permission itself, straight in the tap
 * (`askPermission`), and hands over its answer: a mutation starts a few promises later, too late
 * for Safari.
 */
export function useTurnPushOn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      permission,
      publicKey,
    }: {
      permission: Promise<NotificationPermission>;
      publicKey: string;
    }): Promise<TurnOnResult> => {
      const answer = await permission;
      if (answer === 'denied') return 'denied';
      if (answer !== 'granted') return 'dismissed';
      try {
        if (await register(await subscribe(publicKey))) return 'on';
      } catch {
        // No push service reachable, or the worker isn't active yet: same as a refusal below.
      }
      // Never leave the browser subscribed to pushes the API doesn't know about.
      await (await currentSubscription())?.unsubscribe().catch(() => undefined);
      return 'failed';
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: pushKeys.device() }),
  });
}

/**
 * Turns pushes off for this device: the browser forgets its subscription, then the API forgets
 * the device. Also run at logout, while the session still allows the call. Never throws, and does
 * nothing where pushes were not on.
 */
export async function turnPushOffHere(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  const { endpoint } = subscription;
  await subscription.unsubscribe().catch(() => undefined);
  await api
    .DELETE('/api/me/push-subscriptions', { params: { query: { endpoint } } })
    .catch(() => undefined);
}

export function useTurnPushOff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: turnPushOffHere,
    onSettled: () => queryClient.invalidateQueries({ queryKey: pushKeys.device() }),
  });
}

/**
 * Sends this device's subscription again once per app start (as the API asks): the browser may
 * have renewed it, and the API then learns the device is still in use.
 */
export function useRefreshPushDevice(enabled: boolean) {
  useEffect(() => {
    if (!enabled || pushSupport(pushEnvironment()) !== 'ready') return;
    if (pushEnvironment().permission !== 'granted') return;
    currentSubscription()
      .then((subscription) => (subscription ? register(subscription.toJSON()) : false))
      .catch(() => undefined);
  }, [enabled]);
}

/** Which categories the player wants, the same on all their devices. */
export function usePushPreferences(enabled: boolean) {
  return useQuery({
    queryKey: pushKeys.preferences(),
    enabled,
    queryFn: async () => {
      const { data, response } = await api.GET('/api/me/push-preferences');
      if (!data) throw new Error(`Push preferences: ${response.status}`);
      return withDefaults(data.categories);
    },
  });
}

/**
 * Turns one category on or off. The switch moves at once (optimistic update), and goes back if
 * the API refused or could not be reached; the caller says so.
 */
export function useSetPushCategory() {
  const queryClient = useQueryClient();
  const key = pushKeys.preferences();
  return useMutation({
    mutationFn: async ({ category, on }: { category: PushCategory; on: boolean }) => {
      const { data, response } = await api.PUT('/api/me/push-preferences', {
        body: { categories: { [category]: on } },
      });
      if (!data) throw new Error(`Push preferences: ${response.status}`);
      return withDefaults(data.categories);
    },
    onMutate: async ({ category, on }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<Record<PushCategory, boolean>>(key);
      if (before) queryClient.setQueryData(key, { ...before, [category]: on });
      return { before };
    },
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
    onError: (_error, _variables, context) => {
      if (context?.before) queryClient.setQueryData(key, context.before);
    },
  });
}

/** "M'envoyer un test": how many devices took the push, or null if the API refused. */
export function useSendTestPush() {
  return useMutation({
    mutationFn: async (): Promise<number | null> => {
      const { data } = await api.POST('/api/me/push-test');
      return data?.devices ?? null;
    },
  });
}
