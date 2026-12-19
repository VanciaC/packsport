import { Platform } from 'react-native';

import { isIos, keyBytes, type PushEnvironment } from '../model/pushSupport';

/**
 * The browser's side of Web Push (#381): its permission, and the subscription the service worker
 * (public/sw.js) holds. Each function is safe to call anywhere: on a phone build or in an old
 * browser, they answer "nothing" instead of throwing.
 */

const hasWindow = typeof window !== 'undefined' && typeof navigator !== 'undefined';

export function pushEnvironment(): PushEnvironment {
  if (Platform.OS !== 'web' || !hasWindow) {
    return {
      os: Platform.OS,
      dev: __DEV__,
      serviceWorker: false,
      pushManager: false,
      notification: false,
      ios: false,
      standalone: false,
      permission: null,
    };
  }
  const notification = 'Notification' in window;
  return {
    os: Platform.OS,
    dev: __DEV__,
    serviceWorker: 'serviceWorker' in navigator,
    pushManager: 'PushManager' in window,
    notification,
    ios: isIos(navigator.userAgent, navigator.maxTouchPoints ?? 0),
    standalone:
      window.matchMedia?.('(display-mode: standalone)').matches === true ||
      // Safari's own flag, from before display-mode existed.
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    permission: notification ? Notification.permission : null,
  };
}

/** The worker `shared/pwa` registered; null when there is none (yet). */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!hasWindow || !('serviceWorker' in navigator)) return null;
  // Not `serviceWorker.ready`: it never settles when no worker was registered.
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

/** The subscription of this browser, if pushes are on here. */
export async function currentSubscription(): Promise<PushSubscription | null> {
  try {
    const worker = await registration();
    return (await worker?.pushManager.getSubscription()) ?? null;
  } catch {
    return null;
  }
}

/**
 * Asks the permission. Must run straight from the tap: browsers ignore (Safari) or block
 * (Chrome, after a few) a request that no gesture started.
 */
export async function askPermission(): Promise<NotificationPermission> {
  return Notification.requestPermission();
}

/** Subscribes this browser with the server's key; what the API's registration takes. */
export async function subscribe(publicKey: string): Promise<PushSubscriptionJSON> {
  const worker = await registration();
  if (!worker) throw new Error('No service worker');
  const subscription = await worker.pushManager.subscribe({
    // Required by Chrome and Safari: every push must show something to the player.
    userVisibleOnly: true,
    applicationServerKey: keyBytes(publicKey),
  });
  return subscription.toJSON();
}
