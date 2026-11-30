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
