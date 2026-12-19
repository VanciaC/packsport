/*
 * Service worker of the PackSport web app (PWA, #120). Plain JavaScript served as is from
 * public/: Metro does not bundle it.
 *
 * What it caches, and what it never touches:
 * - The page (app shell): network first, so an online player always gets the latest
 *   deployment; the last copy is the fallback when offline or on a dead connection.
 * - Static files (JS bundles, CSS, fonts, icons): cache first. Their names carry a content hash
 *   (entry-3ec4….js), so a cached copy never goes stale: a new deployment brings new names.
 * - The API and anything else: not intercepted. Ratings, cards and tokens are never cached,
 *   so a player never sees old data or someone else's.
 *
 * It also shows the pushes the API sends (#381): `{title, body, url}`, and a tap opens the app
 * on `url`.
 */

// Bump when this file's caching rules change: activation then drops the old caches.
const VERSION = 'v1';
const SHELL_CACHE = `packsport-shell-${VERSION}`;
const STATIC_CACHE = `packsport-static-${VERSION}`;
// Old hashed bundles pile up after each deployment: keep the most recent ones only.
const STATIC_MAX_ENTRIES = 80;
const SHELL_KEY = '/';
const STATIC_PREFIXES = ['/_expo/static/', '/assets/', '/icons/'];
const STATIC_FILES = ['/favicon.ico', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  // Cache the shell right away, so the app opens offline after the first visit.
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.add(SHELL_KEY))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith('packsport-') && key !== SHELL_CACHE && key !== STATIC_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // The API lives on another origin (or under /api): the browser handles it, uncached.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstShell(request));
  } else if (isStatic(url.pathname)) {
    event.respondWith(cacheFirst(request));
  }
});

function isStatic(path) {
  return STATIC_FILES.includes(path) || STATIC_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/** Every route is the same single page (web output "single"): one cached copy serves them all. */
async function networkFirstShell(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(SHELL_KEY, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(SHELL_KEY);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    await trim(cache, STATIC_MAX_ENTRIES);
  }
  return response;
}

/** Drops the oldest entries: cache.keys() lists them in insertion order. */
async function trim(cache, max) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
}

const PUSH_ICON = '/icons/icon-192.png';

self.addEventListener('push', (event) => {
  const message = readPush(event);
  // Chrome and Safari require every push to show a notification (userVisibleOnly): even an
  // unreadable one shows something.
  event.waitUntil(
    self.registration.showNotification(message.title, {
      body: message.body,
      icon: PUSH_ICON,
      data: { url: message.url },
      // #382: a push with the tag of one still shown replaces it, and rings again.
      ...(message.tag ? { tag: message.tag, renotify: true } : {}),
    }),
  );
});

/** The API's `PushMessage`; a page of this app only, never another site. */
function readPush(event) {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    // Not JSON: fall back on the defaults below.
  }
  return {
    title: typeof message.title === 'string' ? message.title : 'PackSport',
    body: typeof message.body === 'string' ? message.body : '',
    url: appPath(message.url),
    tag: typeof message.tag === 'string' ? message.tag : null,
  };
}

function appPath(url) {
  if (typeof url !== 'string') return '/';
  const target = new URL(url, self.location.origin);
  return target.origin === self.location.origin ? target.pathname + target.search : '/';
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = appPath(event.notification.data && event.notification.data.url);
  event.waitUntil(openApp(path));
});

/** Brings an open window of the app to the front on that page, or opens one. */
async function openApp(path) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const open = windows.find((client) => new URL(client.url).origin === self.location.origin);
  if (!open) return self.clients.openWindow(path);
  const focused = await open.focus();
  // navigate() only works on a page this worker controls; otherwise the focused page stays.
  return focused.navigate(path).catch(() => focused);
}
