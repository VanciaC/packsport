/**
 * What the browser offers for pushes (#381), read once by `browserPush`; kept as plain data so
 * the decision below is tested without a browser.
 */
export type PushEnvironment = {
  os: string;
  /** A development build: no service worker there (see `shared/pwa`), so no push either. */
  dev: boolean;
  serviceWorker: boolean;
  pushManager: boolean;
  notification: boolean;
  /** An iPhone or an iPad, whatever the browser: all of them use Safari's engine. */
  ios: boolean;
  /** Opened from the home screen, full screen, rather than in a browser tab. */
  standalone: boolean;
  permission: NotificationPermission | null;
};

/**
 * What the "Notifications sur cet appareil" section shows:
 * - `hidden`: the device can't receive Web Push (another platform, an old browser, a native
 *   build before #383, a development build);
 * - `install-first`: an iPhone in a Safari tab, where pushes only work once the app is on the
 *   home screen (iOS 16.4+), so the section explains how instead of a switch that would fail;
 * - `blocked`: the player refused once, and only the browser's settings can allow it again
 *   (a page may ask only once);
 * - `ready`: the switch works.
 */
export type PushSupport = 'hidden' | 'install-first' | 'blocked' | 'ready';

export function pushSupport(env: PushEnvironment): PushSupport {
  if (env.os !== 'web' || env.dev) return 'hidden';
  // Before the feature checks: Safari hides PushManager in a tab, yet the app installed on the
  // home screen has it.
  if (env.ios && !env.standalone) return 'install-first';
  if (!env.serviceWorker || !env.pushManager || !env.notification) return 'hidden';
  return env.permission === 'denied' ? 'blocked' : 'ready';
}

/**
 * Whether to offer turning pushes on (#405): the section of "Réglages" has something to do there
 * (the switch, or on an iPhone how to install the app), and they are not on yet. Not after a
 * refusal, which only the browser's settings can undo, nor while the server sends none.
 */
export function offersPush(support: PushSupport, on: boolean, serverSends: boolean): boolean {
  return serverSends && !on && (support === 'ready' || support === 'install-first');
}

/**
 * iPhone, iPod, or an iPad: since iPadOS 13 an iPad says it is a Mac, and only its touch screen
 * tells them apart.
 */
export function isIos(userAgent: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/**
 * The VAPID public key, base64url as the API gives it, in the bytes `pushManager.subscribe`
 * takes: Safari accepts no string there.
 */
export function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
