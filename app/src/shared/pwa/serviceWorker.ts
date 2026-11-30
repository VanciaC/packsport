import { Platform } from 'react-native';

/**
 * The service worker (public/sw.js) makes the web app installable and lets it open offline
 * (PWA, #120). Only in a production web build: in development Metro serves changing,
 * unhashed files, and a worker caching them would show stale code.
 */
export type Environment = { os: string; dev: boolean; supported: boolean };

export type Action = 'register' | 'unregister' | 'none';

export function serviceWorkerAction({ os, dev, supported }: Environment): Action {
  if (os !== 'web' || !supported) return 'none';
  // A worker left by a production build tried on the same port would otherwise serve the dev
  // server's pages from its cache.
  return dev ? 'unregister' : 'register';
}

/** Called once at startup by the root layout. Never throws: the app works without a worker. */
export function setUpServiceWorker() {
  const supported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const action = serviceWorkerAction({ os: Platform.OS, dev: __DEV__, supported });
  if (action === 'register') {
    // updateViaCache "none": the browser checks sw.js itself on each visit, bypassing the HTTP
    // cache, so a new deployment's worker is found right away.
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => undefined);
  } else if (action === 'unregister') {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((r) => r.unregister())))
      .catch(() => undefined);
  }
}
